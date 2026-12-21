/* THE FANTASY CHALLENGE DRAFT, in one file, because a page and a checker both play it.
 *
 * Six slots in a fixed order, a cap, and a wheel. Every spin offers a handful of men at the
 * slot being filled and you sign one of them. You get five whole lineups and submit one.
 *
 * NO SECOND COPY OF ANY OF THIS. The page draws the screen and this decides the football,
 * so a checker can play a real draft without a browser and the two can never come apart.
 * That is the rule the send curve in the baseball game had to be moved to module scope to
 * obey, after its sweep spent months measuring a hand-written duplicate of itself.
 *
 * ─── THE BOARDS ARE PER PLAYER AND THAT IS A DECISION WITH A COST ───────────────────
 *
 * Two entrants meet two different wheels. Recorded once here rather than argued again: with
 * a prize attached, part of the gap between first and fourth is who was offered whom. What
 * carries most of the weight against that is the FIVE, which is the whole reason the mode
 * has five chances rather than one: a bad wheel on chance two is a lineup you do not
 * submit, and five draws of the same distribution are far closer together than one.
 *
 * ─── WHY THE WHEEL ONLY REACHES SO FAR DOWN ─────────────────────────────────────────
 *
 * A uniform draw over a 400 man pool offers four men nobody has heard of and one starter,
 * every spin, and the decision is "take the only real player". DEPTH is how many men deep
 * the wheel reaches at the slot being filled, counted among the men this roster can still
 * AFFORD, so it tightens as the cap is spent and the last slot is drawn from whoever is
 * left in range rather than from the same forty names.
 *
 * ─── THE RESERVE FLOOR IS NOT OPTIONAL ──────────────────────────────────────────────
 *
 * A draft that spends so much on a quarterback that no tight end is affordable is a draft
 * that strands, and the way it strands is silent: the board comes up empty and the player
 * is looking at a screen with nothing on it and no way on. The hoops game has this written
 * up at length under a different name. So an offer is only made for a man this roster can
 * sign AND still fill every remaining slot after, which is what reserveAfter() is.
 */
(function (root) {
  'use strict';

  /* THE ORDER IS THE ORDER THEY ARE FILLED IN, and it is the order a fantasy lineup is
     always written in, so the screen needs no second list to display it. */
  var SLOTS = ['QB', 'RB', 'RB', 'WR', 'WR', 'TE'];

  /*
   * THE PLAYOFF ROUNDS ADD A CAPTAIN (the owner's call, 2026-12-03). A round board (weeks 19
   * to 22) carries every man twice: once at his own position and once as `<id>@C`, position
   * CPT, at 1.5 times the price, scoring 1.5 times the points. Six men: a captain at any
   * position, then QB, RB, WR, WR, TE. Without him the Conference and Super Bowl boards, four
   * teams and two, would hand most entrants the same six.
   *
   * THE SLOTS ARE READ OFF THE POOL, never off a mode flag, so every function below that
   * takes a pool already knows which lineup it is filling, and a page holding two contests at
   * once (a round and the whole playoffs) cannot draft one with the other's slots.
   */
  var CPT_SLOTS = ['CPT', 'QB', 'RB', 'WR', 'WR', 'TE'];
  var CAPTAIN_X = 1.5;
  function slotsFor(pool) {
    if (pool) for (var i = 0; i < pool.length; i++) if (pool[i].position === 'CPT') return CPT_SLOTS;
    return SLOTS;
  }
  /* One man, whichever row he is drafted on. A captain and his own row are two ids and one
     player, so "already signed" asks this; 194_fantasy_captain_once.sql asks the same. */
  function baseId(id) { return String(id == null ? '' : id).split('@')[0]; }
  function takenHas(takenIds, id) {
    if (!takenIds) return false;
    var b = baseId(id);
    for (var i = 0; i < takenIds.length; i++) if (baseId(takenIds[i]) === b) return true;
    return false;
  }

  /* How many men a spin offers. Five is a decision on a phone. Three is a coin toss with a
     third option and eight is a list you scroll. */
  var DRAW = 5;

  /*
   * How far down the affordable men at a position the wheel reaches.
   *
   * A CEILING, NOT THE NUMBER, and the reason is that the four positions are four different
   * sizes. Week three of 2026 has 42 quarterbacks with a game to their name and 168 wide
   * receivers, so a flat 40 is the whole quarterback position and the top quarter of the
   * receivers. Driven, a quarterback board came up Caleb Williams, Jalen Hurts, Trevor
   * Lawrence, Kenny Pickett and Mason Rudolph: two of the five were men who will not take a
   * snap, and the board reads as junk rather than as a choice.
   *
   * So the depth is the smaller of this and HOW MANY OF THAT POSITION THE LEAGUE STARTS,
   * which is derived from two things the mode already knows: how many clubs are playing
   * this week, and how many of that position this lineup asks for. One quarterback a club
   * is 32; two receivers a club is 64, which this ceiling then cuts back to 40. No table to
   * keep in step, and a bye week narrows the wheel by itself.
   *
   * Measured at week three, rank 32 of the quarterbacks is Matthew Stafford, a starter who
   * missed a week, and rank 40 is a backup who threw four passes. The line lands between
   * them without anybody choosing where.
   */
  var DEPTH = 40;

  /*
   * THE CAP, AND IT IS THE CROSSOVER RATHER THAN A ROUND NUMBER.
   *
   *   node football/build/test/probe_cap.mjs
   *
   * Swept against two real strategies over 600 lineups a cell on a real week's board.
   * GREEDY takes the dearest man offered every time. BUDGET holds back a share of the cap
   * for each remaining slot. Projected points, and the gap between them:
   *
   *      cap    greedy   budget   budget-greedy   greedy spends
   *       70      41.2     46.0           +4.7            100%
   *       80      47.3     49.6           +2.2             99%
   *       90      52.2     52.6           +0.4             97%
   *       93      53.5     53.6           +0.1             96%
   *      100      56.0     55.3           -0.7             94%
   *      125      60.2     59.0           -1.3             81%
   *
   * Above the mid nineties the cap stops binding and spending everything as early as you
   * can is simply right. Below the eighties, holding money back is. They cross at 93 and are
   * inside half a point of each other from 90, which is the only band in the sweep where a
   * drafter has to look at the board rather than apply a rule.
   *
   * IT SHIPS AT THE ROUND NUMBER INSIDE THAT BAND rather than at the crossover itself. 90
   * against 93 is four tenths of a point on a lineup that scores fifty, and "$90M" is a
   * figure a player can hold in their head while they spend it.
   *
   * THE WHEEL IS WORTH 12.8 POINTS BEHIND BOTH OF THEM at that cap, which is the other half
   * of the answer: taking whatever the wheel offers scores 39.5. Drafting matters here.
   *
   * VALUE PER DOLLAR IS NOT A THIRD STRATEGY and the probe keeps a row to say so. The price
   * curve is convex on purpose, so points per million always picks the cheapest man on the
   * board and finishes 22 points behind.
   *
   * ─── AND THE CAP MOVED WITH THE PRICE, WHICH IT WAS ALWAYS GOING TO HAVE TO ──────
   *
   * Everything above was measured against a price built on `shrunkPPG`. `PRICE_PROJ_W` is 1
   * now, so the price is the projection, and `weekly-pool.mjs` had already written down that
   * a more accurate price against a CONVEX curve rewards spreading money and walks this band
   * upward. It does. Re-swept on the same week 3 board, 600 lineups a bot a cap:
   *
   *      cap     top   budget   random   top-random   budget-top   stranded
   *       90    69.5     73.9     64.7          4.8         +4.3      41/500
   *       95    72.2     75.7     65.4          6.8         +3.5       2/600
   *      100    75.3     77.3     65.9          9.5         +2.0           0
   *      105    78.2     78.8     66.1         12.1         +0.7           0
   *      108    79.8     79.9     66.2         13.5         +0.2           0
   *      110    80.8     80.4     66.2         14.5         -0.4           0
   *      112    81.6     81.1     66.4         15.3         -0.5           0
   *      118    84.0     82.5     66.4         17.5         -1.4           0
   *
   * AT $90M IT STRANDED, which is what forced this rather than any argument about balance.
   * 41 drafts in 500 could not fill a lineup: the board comes up with nothing signable and
   * the player is looking at a screen with no way on. The projection shrinks a thin sample
   * toward the POSITION LEVEL where `shrunkPPG` shrank it toward zero, so the cheap end of
   * the board lifts, the reserve floor lifts with it ($19.1M for a whole lineup), and a
   * drafter who spends early runs out of legal men. Nothing about that is tunable.
   *
   * IT SHIPS AT $110M, the round number inside the half-point band, which is 105 to 112 and
   * centres on 108. Same rule that picked 90 against a crossover of 93.
   *
   * AND DRAFTING IS WORTH WHAT IT WAS, which is the number to read before assuming a more
   * accurate price flattens the mode. Each pricing at ITS OWN crossover:
   *
   *      shrunkPPG at $100M      top-random 14.7
   *      the projection at $110M top-random 14.5
   *
   * The 4.8 at $90M was the wrong cap and not the pricing. Compared at a MATCHED cap the
   * projection does differentiate less (14.5 against 18.3 at 110), which is the honest cost
   * and is exactly what a fair price does: when every man is worth what he costs, any lineup
   * that spends the cap scores about the same. What is left to decide is what a reader knows
   * and the board does not.
   *
   * WHAT IT COSTS IS THAT WEEK 3 AND WEEK 4 ARE NOT COMPARABLE. The cap rides on each
   * published week row (`publish-week.mjs` writes it off this file), so nothing already out
   * there is repriced and week 3 keeps its $90M for ever. Two weeks under two caps is a real
   * loss and it is the price of changing the pricing at all.
   */
  var CAP_MUSD = 110;

  /*
   * A PLAYOFF ROUND'S CAP, which has to pay for a captain. He is one man at 1.5 times, so a
   * round lineup costs about half a man more than a week's. And on the Super Bowl board the
   * quarterback slot holds two men: with the best of them as captain the other one IS the
   * quarterback, and at $110M that pair plus the cheapest four left no room at all (2025's
   * board: $72M + $27.8M + $12M = $111.8M), so the best captain on the board could never be
   * signed. At $120M he can, with the cheapest four around him, which is the decision.
   */
  var CAP_CPT_MUSD = 120;

  /*
   * AND THE CAP A PLAYER ACTUALLY DRAFTS AGAINST IS THE WEEK'S, NEVER THIS CONSTANT.
   *
   * This one is what the NEXT week is built and published with. A week already on the
   * server was published with whatever this said on the day, `fantasy_weeks.cap_musd`
   * holds that number for ever, and `fantasy_submit` checks a lineup against the ROW. So
   * the moment this constant moves, every week already out there is a week whose server
   * cap and whose page cap disagree.
   *
   * IT HAPPENED, AND THE SHAPE OF IT IS WHY THIS FUNCTION EXISTS. Week 3 of 2026 was
   * published at $90M, with 414 prices, and this line went to 110 the next day. Nothing
   * threw: a lineup spending $95M drafted perfectly, looked legal on every screen, and was
   * refused by the server at the last press of five drafts. The one screen a player cannot
   * afford to meet a wall on is the one after all the work.
   *
   * WORSE THAN A REFUSAL, THE BOARD ITSELF MOVES. `boardFor` spends the cap through
   * `ceilingAt`, which decides the guaranteed signable seat and the reserve floor, so a
   * board drawn at 110 is not the board drawn at 90 with a different number over it. It is
   * a different board. Two readers on two deploys would have drafted different weeks.
   *
   * SO THE POOL CARRIES ITS OWN CAP and everything asks the pool. `weekly-pool.mjs` writes
   * it at build time, `publish-week.mjs` sends the POOL's cap to the server rather than
   * this constant, and the page reads it off the week it fetched. One answer, three
   * readers, and the constant is only ever the seed for the next build.
   *
   * THE FALLBACK IS FOR A POOL BUILT BEFORE THIS EXISTED and is deliberately the loud half
   * rather than the quiet one: `check-fantasy.mjs` asserts the live pool carries a cap, so
   * a week that lost it fails a check rather than silently drafting at whatever this says.
   */
  function capFor(week) {
    var c = week && week.cap_musd;
    return (c == null || !isFinite(Number(c))) ? CAP_MUSD : Number(c);
  }

  /*
   * How many whole lineups a player drafts before choosing one to submit.
   *
   * THIS IS THE DAMPER ON THE PER-PLAYER WHEEL, and it is worth more than it looks. Measured
   * at the shipped cap, the standard deviation of one draft against the best of five:
   *
   *      taking whatever is offered    6.76  ->  4.17
   *      drafting greedily             3.33  ->  1.01
   *
   * So two entrants who both draft well submit lineups within about a point of each other on
   * the projection, where a single draft each would have put them three apart. The boards
   * are per player, which means part of any gap between two entrants is who was offered
   * whom, and this is the term that makes that part small.
   */
  var CHANCES = 5;

  /* mulberry32. A named, stable generator rather than Math.random, because a chance has to
     REPLAY: a reload in the middle of a draft must come back to the same five men on the
     board, or the wheel is something a player can re-roll by pressing F5. */
  function rngOf(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* A fresh seed for one chance. This is the one place the per-player randomness enters. */
  function newSeed() {
    if (root.crypto && root.crypto.getRandomValues) {
      var a = new Uint32Array(1); root.crypto.getRandomValues(a); return a[0] >>> 0;
    }
    return (Math.random() * 4294967296) >>> 0;
  }

  /*
   * ─── WHO CANNOT BE SIGNED, AND WHY IT IS HERE RATHER THAN IN THE PAGE ─────────────
   *
   * A man ruled OUT or DOUBTFUL on the week's injury report is still DRAWN onto the board,
   * in red, because that is this week's news and it is the single most useful thing the
   * board can tell a drafter. What he cannot be is signed.
   *
   * That splits the pool two ways and the split has to be made HERE, because four separate
   * things ask a version of "can this man fill this slot": what greys a row, what refuses
   * the press, what the reserve floor promises the last slot will cost, and which man fills
   * the guaranteed signable seat. Written in the page, the board would offer a seat that
   * refuses the press, or worse, promise a $3.0M tight end who is on injured reserve and
   * strand the draft at the last slot with nothing legal on the board. That is the Full
   * Team glow's lesson: the picture and the rule read one function.
   *
   * A MAN WHO IS NOT ON A ROSTER AT ALL NEVER REACHES THIS FILE. The page leaves him out
   * of the pool, the same way a man whose club is idle was never in it: injured reserve is
   * not a designation to read, it is somebody who is not playing this week.
   */
  var hurt = function (m) {
    var s = m && m.inj && m.inj.st;
    return s === 'out' || s === 'doubtful';
  };

  var byPos = function (pool, pos) {
    var out = [];
    for (var i = 0; i < pool.length; i++) if (pool[i].position === pos) out.push(pool[i]);
    return out;
  };

  /* The cheapest man at a position, which is what a remaining slot is guaranteed to cost. */
  function cheapestAt(pool, pos, takenIds) {
    var men = byPos(pool, pos), lo = Infinity;
    for (var i = 0; i < men.length; i++) {
      /* A man already signed (his captain row included) cannot fill this slot too. */
      if (takenHas(takenIds, men[i].player_id)) continue;
      /* SKIPPED, because this number is a PROMISE that the last slot can be filled. A
         floor read off a man who cannot be signed is a draft that spends down to it and
         then finds nothing legal on the board, which is the stranded screen with no way
         on that `reserveAfter` exists to prevent. */
      if (hurt(men[i])) continue;
      if (men[i].price_musd < lo) lo = men[i].price_musd;
    }
    return lo === Infinity ? 0 : lo;
  }

  /* What the slots AFTER index i are guaranteed to cost between them.
     COMPUTED OFF THE POOL AND NOT OFF A CONSTANT, because the cheapest tight end in week
     three is not the cheapest tight end in week twelve, and a stale floor either strands a
     draft or hands back money that was never there. */
  function reserveAfter(pool, i, takenIds) {
    var t = 0, slots = slotsFor(pool);
    for (var k = i + 1; k < slots.length; k++) t += cheapestAt(pool, slots[k], takenIds);
    return t;
  }

  /* The dearest a man can be and still leave every remaining slot fillable. */
  function ceilingAt(pool, i, left, takenIds) {
    return left - reserveAfter(pool, i, takenIds);
  }

  /* Everybody at slot i who is not already signed, dearest first. */
  function atSlot(pool, i, takenIds) {
    var men = byPos(pool, slotsFor(pool)[i]), out = [];
    for (var k = 0; k < men.length; k++) {
      if (takenHas(takenIds, men[k].player_id)) continue;
      out.push(men[k]);
    }
    out.sort(function (a, b) { return b.price_musd - a.price_musd; });
    return out;
  }

  /* Everybody who could legally be signed into slot i with `left` million to spend. */
  function eligible(pool, i, left, takenIds) {
    var ceiling = ceilingAt(pool, i, left, takenIds);
    var men = atSlot(pool, i, takenIds), out = [];
    for (var k = 0; k < men.length; k++) {
      if (men[k].price_musd > ceiling + 1e-9) continue;
      if (hurt(men[k])) continue;
      out.push(men[k]);
    }
    return out;
  }

  /*
   * ONE SPIN. The DEPTH dearest men this roster can still afford at this slot, sampled
   * without replacement down to DRAW of them.
   *
   * DEAREST RATHER THAN A RANDOM SLICE OF THE WHOLE POSITION, and the two are not the same
   * game. Price is monotone in the projection, so the dearest affordable men ARE the best
   * affordable men: what the wheel offers is always a real choice between players worth
   * having, and what the cap does is decide how good that pool of forty is. Spend early and
   * the last spins reach further down, which is the whole tension.
   */
  /* How many clubs are on this board. The pool only holds men whose club is playing, so
     this is the week's own schedule read back out rather than a second copy of it. */
  function clubsIn(pool) {
    var seen = {}, n = 0;
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].team && !seen[pool[i].team]) { seen[pool[i].team] = 1; n++; }
    }
    return n || 32;
  }

  function depthFor(pool, pos) {
    var starts = 0, slots = slotsFor(pool);
    /* A captain can be anybody a club starts, so his reach is the whole lineup's. */
    if (pos === 'CPT') return Math.min(DEPTH, clubsIn(pool) * CPT_SLOTS.length);
    for (var i = 0; i < slots.length; i++) if (slots[i] === pos) starts++;
    return Math.min(DEPTH, clubsIn(pool) * starts);
  }

  /*
   * A BOARD SHOWS THE MEN YOU CANNOT AFFORD AS WELL AS THE ONES YOU CAN.
   *
   * It did not, and that is what a player meant by always having enough for the top men.
   * Drawn from the AFFORDABLE men only, every man on every board is one the reader can buy,
   * at every pick, by construction. So the cap decides the whole lineup and never once
   * appears on screen: it binds in the totals and is invisible in the moment, which reads
   * as a draft with no budget in it.
   *
   *   node football/build/test/probe_board.mjs
   *
   * Measured on the live week three board, greedy, 400 drafts: the cap gets through 97% of
   * itself, and the dearest man ever OFFERED at the first press is $24.4M against a $48M
   * ceiling and $90M to spend. Nothing was ever refused, so nothing was ever a decision.
   *
   * Drawn from the DEPTH dearest men at the slot instead, ignoring what is left, a board
   * holds something out of reach on 25.7% of presses and the takeable count runs 5.0, 5.0,
   * 4.9, 4.5, 3.6, 3.0 across the six picks. So there is still a real choice at the last
   * slot, which is the thing that had to be checked before doing this: a board of four grey
   * men and one signable one is the wheel picking the team.
   *
   * THE RESERVE FLOOR STAYS AND MOVES ONTO THE BOARD RATHER THAN OFF IT. Drawn with no
   * guarantee at all, a board can come up with nothing on it a roster can sign, which is
   * the empty screen with no way on that the floor exists to prevent: measured that way it
   * strands every single draft. So one seat is guaranteed signable, filled with the dearest
   * man in range when the draw produced none.
   *
   * NARROWING THE REACH WAS THE OTHER CANDIDATE AND IT IS WORSE. At a depth of 20 the
   * dearest man offered at the first press goes to $29.5M, and the takeable count at the
   * last two picks falls to 1.7 and 1.3. That buys the budget by taking the decision away.
   */
  function spin(pool, i, left, takenIds, rnd) {
    var can = eligible(pool, i, left, takenIds);
    /* Nothing signable at all is the stranded board, and it is still the same answer: the
       page says so rather than showing five men it will refuse. */
    if (!can.length) return [];
    var top = atSlot(pool, i, takenIds).slice(0, depthFor(pool, slotsFor(pool)[i]));
    var out = [];
    for (var n = 0; n < DRAW && top.length; n++) {
      out.push(top.splice(Math.floor(rnd() * top.length), 1)[0]);
    }
    /* The board reads in price order, which is the order a reader compares them in, and
       sorting BEFORE the swap is what makes the swap land on the cheapest man rather than
       on whoever the draw happened to pull last. */
    out.sort(function (a, b) { return b.price_musd - a.price_musd; });
    var ceiling = ceilingAt(pool, i, left, takenIds), any = false;
    for (var k = 0; k < out.length; k++) {
      if (out[k].price_musd <= ceiling + 1e-9) { any = true; break; }
    }
    /* The CHEAPEST drawn man is the one replaced, because he is the one closest to being
       the guarantee already, and the dearest in range is what goes in: a reader who cannot
       reach any of the five should be handed the best thing they CAN have, not the worst. */
    if (!any) out[out.length - 1] = can[0];
    return out;
  }

  /* A chance is a seed and the men signed so far. Everything else is derived, so there is
     nothing to keep in step and a reload rebuilds the boards rather than restoring them. */
  /* THE CAP IS AN ARGUMENT, because the board is derived from it: `left` reaches
     `ceilingAt`, which sets the guaranteed signable seat and the reserve floor. A caller
     that leaves it out gets the constant, which is right for a build and wrong for a page,
     and the page is what `check-fantasy.mjs` drives to make sure it passes the week's. */
  function boardFor(pool, chance, i, cap) {
    var rnd = rngOf(chance.seed + i * 0x9E3779B1);
    var left = (cap == null ? CAP_MUSD : cap) - spent(chance);
    var taken = chance.men.map(function (m) { return m.player_id; });
    return spin(pool, i, left, taken, rnd);
  }

  function spent(chance) {
    var t = 0;
    for (var i = 0; i < chance.men.length; i++) t += chance.men[i].price_musd;
    return Math.round(t * 10) / 10;
  }

  /* THE ONE NUMBER THIS MODE SHOWS. No overall, no rating, no grade: what the six men are
     projected to score between them in half PPR this week. */
  function projected(chance) {
    var t = 0;
    for (var i = 0; i < chance.men.length; i++) t += chance.men[i].proj;
    return Math.round(t * 10) / 10;
  }

  /* A chance knows how many men it needs from the pool it was drafted on; a caller without
     the pool gets the weekly six, which is every chance drafted before the captain. */
  var full = function (chance, pool) { return chance.men.length >= slotsFor(pool).length; };

  var api = {
    SLOTS: SLOTS, CPT_SLOTS: CPT_SLOTS, CAP_CPT_MUSD: CAP_CPT_MUSD, CAPTAIN_X: CAPTAIN_X, slotsFor: slotsFor,
    baseId: baseId, DRAW: DRAW, DEPTH: DEPTH, CAP_MUSD: CAP_MUSD, CHANCES: CHANCES,
    /* THE CAP THE WEEK WAS PUBLISHED WITH. Every screen and every bot asks this rather
       than CAP_MUSD, or the page drafts a week the server will not take. */
    capFor: capFor,
    rngOf: rngOf, newSeed: newSeed,
    cheapestAt: cheapestAt, reserveAfter: reserveAfter, eligible: eligible, spin: spin,
    clubsIn: clubsIn, depthFor: depthFor, ceilingAt: ceilingAt, atSlot: atSlot,
    /* WHETHER A MAN ON THE BOARD CAN BE SIGNED, which is now a question with two answers.
       One source for the page's grey rows, the click handler's refusal and every bot, so a
       board that LOOKS unaffordable and a press that is REFUSED can never come apart. That
       is the Full Team glow's lesson: the picture and the rule read one function. */
    canSign: function (pool, i, left, man, takenIds) {
      return !!man && !hurt(man) && !takenHas(takenIds, man.player_id)
        && man.price_musd <= ceilingAt(pool, i, left, takenIds) + 1e-9;
    },
    /* WHY a row is refused, because the two reasons want two different sentences and two
       different colours. A board that greyed an injured man with "over budget" on him
       would be telling the reader something false about their own cap. */
    hurt: hurt,
    boardFor: boardFor, spent: spent, projected: projected, full: full,
  };

  root.PS_FANTASY_DRAFT = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : this);
