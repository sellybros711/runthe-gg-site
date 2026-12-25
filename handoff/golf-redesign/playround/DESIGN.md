# Play the round: a design study for Run The Tour

2026-12-25. A study only. No game code changed. Pictures: `contact-1.jpg` (phone), `contact-2.jpg` (desktop).

**Short answer: yes, it can be built, and the hard part is smaller than it looked.** The game already holds a real shape for all 1,008 holes on its 56 courses. I drew three of them in 3D behind the ball and played one tee to cup in a throwaway test. The 3D golf views in the mockups are that test, not paintings.

## 1. How it works today

| thing | today |
|---|---|
| A hole | Par and yards in the data. `hvGeom` then builds its shape in yards, the same way every time: bends, fairway edges, green, four pins, bunkers, ponds, creeks, sea. No hills and no green slopes. |
| A score | One roll a hole (`dSimHole`): your 8 stats, weighted for the hole and the course's favoured skills, plus plan, wind and luck. The shots you watch are written afterwards to fit that score. |
| Stats | Eight, 80 is tour average. Draft stats stop at 99. Career gear can pass 99, and the overall can read up to 112. |
| Clubs | One matched **set** plus one putter, not a bag of separate boosts. A set adds up to 5 to a stat. |
| Gear in Play 18 | **None.** Boosts count in Career only. |
| Time | About 2 minutes for a quick round. |
| Plays | 3 a day free, 1 for a guest, unlimited with the Tour Pass. Best score counts. |
| Pay | 60 coins, 100 more for beating the pros, up to 200 for the margin, 60 a bold birdie. |
| Career moment | Sunday, near the lead, at most 2 a season. The button says "Play every shot yourself". In truth you watch 18 holes and make about 6 calls. It pays 120, 200 or 350 coins. |

So the owner's idea also makes that button true.

## 2. The shot

| option | feel | skill | easy to pick up | cost |
|---|---|---|---|---|
| **A. Pull back, let go in the gold** | Same thumb move as Putt Putt | Distance, aim and timing | One gesture | Medium |
| B. Three tap meter | Classic golf game | Timing only | Tap, tap, tap | Small |
| C. Swipe down and up | Most like a swing | Very high | Hard on small phones, poor with a mouse | Large |

**I recommend A, for every shot.**

1. Drag sideways to aim. A gold ring shows where the ball should land.
2. Pull back anywhere. Further back hits it further. The yards count up as you pull.
3. A white needle sways. Let go in the gold and it is **Pure**. Let go early or late and it curves off line.

- **Short game:** the same move, with a shorter pull and a softer club.
- **Putting:** the pull is the pace. Arrows on the green show the fall.
- **Desktop:** mouse is the same. Keys: arrows aim and set power, hold and release Space.
- **Easy swing:** a setting with no needle. The aim is a score close to your golfer's average, for anyone who cannot or does not want to time it. Not modelled yet.

## 3. How stats and clubs matter

**The rule: stats buy forgiveness. Hands decide the rest.** The needle never lies, and nothing secretly changes a good swing.

| stat | what the player feels | 62 | 92 |
|---|---|---|---|
| Distance | Driver yards (the engine's own formula) | 265 | 316 |
| Accuracy | Gold zone with driver and woods | 15% of the bar | 27% |
| | The golfer's own spread off the tee | 4.1 degrees | 2.3 |
| Approach | Gold zone with irons | 15% | 27% |
| | How far off your power can be and still count as exact | 3.4% | 4.0% |
| Short Game | Average chip leave, good swing | 12 ft | 6 ft |
| Scrambling | Distance kept from the rough | 92% | 94% |
| | Extra spread from the rough | 41% | 32% |
| Bunker | Distance kept from sand | 88% | 90% |
| | Extra spread from sand | 54% | 43% |
| Putting | Gold zone with the putter | 17% | 29% |
| Composure | Gold zone kept on the last holes under pressure | 67% | 100% |

Driver yards are the live engine's. The rest are my proposed tuning, fed by the same ratings.

**Clubs**

| slot | effect |
|---|---|
| Driver to lob wedge, 13 clubs | The game's own yardage ladder. A tour average golfer hits driver 295, 3-wood 262, 7-iron 171, sand wedge 82. A longer hitter gains on every club. |
| Club set | Its boost goes into the stat, then into the table above. +5 Distance is about 8 more yards. +5 Approach makes the gold about 2 points wider. |
| Putter | Its Putting boost, plus the aim line it already has in Putt Putt: 5, 7, 9 or 11 ft. |
| Ball, cleats, hats, eyewear, caddie | Through the stat they boost. No new powers. |

Career gear past 99 keeps helping, at the engine's own slower rate past 92. No boost is lowered or moved.

**Course favourites:** the shapes already carry them (narrow fairways, small greens, more sand). Later stages can add deeper bunkers or faster greens to match.

**Worked example: a 432 yard par 4, ordinary hands**

| | 62 golfer | 92 golfer |
|---|---|---|
| Average drive | 260 yds | 314 yds |
| Drive finds fairway or first cut | 70% | 83% |
| What is left | 172 yds, 5-iron | 118 yds, wedge |
| Finds the green from there | 87% | 98% |
| Average first putt | 30 ft | 23 ft |

On the very same 150 yard shot over water, the green comes 70% against 76% of the time, and the water 18% against 13%. One shot is a small edge. Over 18 holes it is about 9 strokes.

## 4. Fairness and pay

I ran a test player with three levels of hands over the shapes of all 40 daily courses, next to the live sim. **The hands are guesses until real thumbs try it.**

| golfer | sim, 18 holes | beginner | ordinary | sharp |
|---|---|---|---|---|
| 62 | +5.1 | +10.8 | +6.8 | +3.5 |
| 80 | +1.3 | +4.9 | +1.0 | -2.2 |
| 92 | -1.3 | +1.7 | -2.2 | -5.2 |

With only the 6 key holes played, a sharp player gains about 1 to 1.5 strokes on the sim. A beginner loses about the same. Ordinary hands land within about half a stroke of the sim. That is a fair trade.

**My call**

| | shared or separate |
|---|---|
| Daily plays, streak, Beat the pros, coins, Tour Rep, Pass XP | **Shared.** Same play, same pay. The caps already in place hold it. |
| Leaderboard and course records | **Separate.** A new Played board beside today's. |

- Sharp players would push everyone who sims off one shared board. Then playing is a chore.
- Today's board and records stay as they are. Nobody loses a place.
- No extra coins for playing. The reward is a better score and your own board.
- Pass holders keep unlimited plays, played or simmed. Leaving mid round resumes on the same ball.

**Cheating.** Today's server does not check a sim score. It takes the number the phone sends and only stops scores that are too low for the golfer's overall. I read this in the SQL history, not the live database. So a played round is no easier to fake than today, but a skill board attracts more of it. It needs:

1. A start ticket from the server that fixes pin, wind and luck.
2. A shot log: club, aim, power, needle and time for each shot.
3. A replay of that log by the same code on the server, at least for the top of the board, before a score shows there.
4. Limits on impossible hands: every needle dead centre, shots too fast.

This stops typed in scores. It cannot stop a good bot.

**One trap.** The server's floor for a 62 golfer is -1. Sharp hands beat that now and then, and the server would quietly change the score. The Played board needs its own floor, or a player reads a number the board does not show.

## 5. Round length

| choice | time (estimate) |
|---|---|
| One shot | 10 to 20 seconds |
| Closing three holes | about 3 minutes |
| **6 key holes, the default** | about 5 minutes |
| All 18 | about 14 minutes |

- The game already picks 6 key holes on every course. Those are the ones you play.
- The other 12 are simmed by the same engine, with the same luck a simmed round would have had. Your plan still steers them.
- Your played holes count exactly as you played them. Nothing is evened out after.
- The card marks played holes in gold and shows both parts: "You played 6: -3. Simmed 12: -2."

## 6. Career

- **Each event:** Play it or Sim it, on the season screen. The pick stays for next week.
- **Play it:** Thursday to Saturday sim. You take over on 16, 17 and 18 on Sunday. Miss the cut and there is nothing to play.
- **A moment:** one shot that decides it. A putt to win or force a playoff. An approach over water on 18. A playoff hole.
- **How often:** as today, up to 2 a season, and only near the lead. Majors keep their own option.
- **Honest stakes:** the sim stops before your shot. The field's scores are already in. The result is only what you do. Sim it uses your golfer's odds.
- **Pay:** what a moment pays today: 120, 200 or 350.
- **Auto play:** never stops for the weekly choice. It always sims. A moment still pauses it, as today, with a new "always sim moments" setting.
- **Gear:** counts in full, as Career does now.
- **Watching the full final round** stays for anyone who likes it.

## 7. What it needs

| piece | have | missing |
|---|---|---|
| Hole shapes | All 1,008 | Hills, tree positions, tee boxes, a look for each kind of course |
| 3D view | Camera B in the Putt Putt test | A golf course version. Putt Putt draws tiny holes in feet. A golf hole is 100 times the ground, so it needs its own lighter ground and trees. My test did this in about 100 lines. |
| Greens | Putt Putt's code has real green physics: speed, slope, break | Slopes for 1,008 greens, made by rule and checked |
| Ball flight | Wind numbers | Flight, bounce, roll, spin, lies. A working rough model exists. |
| Golfer | All looks, swings and clubs, from behind | Nothing for stage 1 |

**Phone speed is not known.** My test ran at about 20 frames a second on a machine with no graphics chip, at half sharpness. A phone has one, but it must be tried. **Size:** the new view should be small. It loads only when you tap Play it. **iPhone app:** it bundles the same files, so it should follow, but it needs its own test and an app update.

### Stages

| # | what ships | size | main risk |
|---|---|---|---|
| 0 | A private test link: one hole, on the owner's phone | Small | It does not feel good, or it is slow |
| **1** | **The winning putt: Career moments on the 18th green, play or sim** | Medium | Green slopes that look unfair |
| 2 | Approaches, chips and bunkers: moments from 200 yards in | Large | Ball flight feel |
| 3 | Full holes: 6 key holes in Play 18, the closing three in Career, the Played board and server replay | Very large | Balance and cheating |
| 4 | All 18, playoffs, more course looks | Large | Odd holes among 1,008 |

**Ship stage 1 first.** It uses what is most ready: the green physics, camera B and the Putt Putt thumb move. It is the most dramatic shot in golf. It touches no board and no daily score. If it falls flat, little is lost.

The Play 18 half of the idea arrives at stage 3. That is the honest cost of doing it well.

**Biggest risks:** feel, phone speed, sharp players running away from the sim, and holes that were drawn to be looked at from above, not played. Every hole needs a bot check like Putt Putt's, for blocked tee shots and greens nobody can hold.

**Timing:** build it after the redesign merges. Both change the round screen.

## 8. Mockups

Nine screens, each at 390x844 and 1440x900: the Play 18 choice, a tee shot, the ball in the air, an approach, a putt, between holes, the result, a Career event and a Career moment.

- The 3D views use real hole shapes and the real golfer art. The trees, slopes and light are my test's.
- Names, scores and records are samples. Driver 316, 9-iron 146 and the gold zones are a 92 golfer's numbers. The coins, Pass XP and Tour Rep follow the live rules for the sample score.

## 9. Questions for the owner

1. **Is "pull back, let go in the gold" the swing?** I say yes. Try the test link before saying so.
2. **Is stage 1 the winning putt in Career, with Play 18 later?** I say yes. The other way is to wait and launch it all at once.
3. **Do played rounds get their own board, with the same coins and streak?** I say yes.
4. **In Play 18, should your own clubs add their boosts when you play?** I say no. Your clubs show in your hands and your drafted stats do the work. Boosts there would let bought gear climb a daily board. In Career they count in full.
5. **Is 6 key holes the default, with all 18 as a choice?** I say yes.
6. **In Career, does Play it mean the last three holes on Sunday?** I say yes. More would make a 20 event season very long.
