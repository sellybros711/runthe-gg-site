# Play the round, version 2: aim the circle

2026-12-25. A study only. No game code changed. This replaces the shot mechanic in version 1. Fairness, 6 key holes and the Career shape stand unless this note changes them.

**Play it:** open `try-it.html` on a phone or a computer. **See it:** `contact-1.jpg` (phone), `contact-2.jpg` (desktop).

## 1. One shot, step by step

Every shot starts ready. The game has picked a club and put the circle somewhere sensible.

| step | what you do | taps |
|---|---|---|
| Just hit it | Hold the gold button. Let go in the gold. | 1 |
| Aim | Tap the small map. The camera rises to a top down view. | 1 |
| | Drag the circle. The club changes to suit the distance. | 1 drag |
| Change club (if you want) | Arrows, or open the list | 1 or 2 |
| Pick a flight (if you want) | One pad of nine: draw, straight, fade by high, normal, low | 1 |
| Pick a spin (if you want) | Topspin, none, backspin | 1 |
| Set | Back behind the ball | 1 |
| Swing | Hold, let go in the gold | 1 |

A plain shot is 1 press. An aimed shot is 4 moves. A shot with everything is 7. You can also drag sideways behind the ball to nudge your line.

The circle sets direction **and** distance. A soft wedge is a circle dragged closer. No gesture sets power.

**What the top view shows**
- The gold zone, and the carry in yards.
- The curved path the ball will take.
- A white dot where the ball should stop, with a blue tail for the run or the spin back.
- A dashed line for the club's longest carry. If you pick the club yourself, the circle stays in that club's range.
- A warning before you swing: "Tree in the way" or "In the water".

The path already allows for the wind. You never do the sum. Wind changes how far you can reach, how big the zone is and how the ball bends.

## 2. The zone is your golfer

The zone is where a good swing lands. It is worked out from the ratings, the club, the lie and the wind.

| shot (wide x long, yards) | 62 | 92 | stat |
|---|---|---|---|
| Driver, full | 51 x 75, carries 242 | 46 x 70, carries 293 | Accuracy |
| 7-iron, 150 yds | 27 x 25 | 20 x 18 | Approach |
| Wedge, 90 yds | 16 x 15 | 12 x 11 | Approach |
| Bunker, 20 yds | 5.7 x 12, long tail short | 3.8 x 7.3 | Bunker |
| Chip, 20 yds | 3.8 x 6.7 | 2.4 x 4.1 | Short Game |

- **Rough:** 43% bigger for a 62, 28% for a 92. It leans short.
- **Into the wind:** longer. **Crosswind:** wider.
- The driver zone looks close in size, but the 92 golfer hits it 51 yards further.

## 3. Stats and clubs

| what | rule | 62 | 92 |
|---|---|---|---|
| Driver, total | The engine's own formula | 265 | 316 |
| 7-iron, total | The engine's club ladder, moved by Distance | 162 | 177 |
| Gold on the swing bar | The stat for that shot | 21% | 26% |
| Gold on a putt | Putting | 22% | 27% |
| Draw or fade bend, 150 yds | Accuracy with woods, Approach with irons | 8 yds | 14 yds |
| Zone gets wider with a shape | Same stat, and lopsided to the curve side | 57% | 19% |
| Backspin, 100 yd wedge, from the fairway | Approach | back 1 yd | back 5 to 6 yds |
| Same shot from the rough | Lie | runs 3 yds | runs 2 yds |
| Topspin, 7-iron | Approach | runs 10 yds | runs 14 yds |

**No new stat is needed.** The stat that hits the shot also shapes and spins it.

**Clubs.** The 13 clubs come from the game's own yardage ladder. The player's matched set and putter work through the stats, as today. +5 Approach on a set makes the zone smaller, the gold wider, the bend bigger and the spin stronger, all at once. In Career that is on top of the golfer. Past 99 it keeps helping at the engine's slower rate.

**Spin by club.** Bars show how much is on offer. A driver has no backspin. A wedge has the most. Rough and sand take most of it away. Putts have no spin, club or shape: you drag the circle to where the ball should stop, and read the arrows.

**Shapes that matter.** In one test spot, a 92 golfer's draw clears the trees and finds the green. The same draw from a 62 golfer clips them. That is ratings you can see.

## 4. The swing

Pull length no longer matters. Three ways to hit:

| option | feel | for | against |
|---|---|---|---|
| **A. Hold, let go in the gold** | Press, the needle sways, let go | One thumb, one press, close to Putt Putt | Only controls left and right |
| B. Tap, tap | Tap to start, tap in the gold | Good for hands that cannot hold | A little less like a swing |
| C. Three taps | Start, distance, direction | The most control | Slower on every shot, hardest to learn |

**I recommend A, with B as a setting.** Both are in the test file, behind the settings button.

- Middle of the gold: Pure, near the middle of the zone.
- Edge of the gold: near the edge of the zone.
- Early misses left. Late misses right. A miss also comes up a little short and loses spin.
- The golfer adds a small spread of his own, so two pure swings are never the same.
- Wait too long and the gold shrinks.

Good hands choose where in the zone the ball lands. Good ratings make the zone smaller and the gold wider.

## 5. Fairness, measured again

I ran a test player over the shapes of the 40 daily courses, next to the live sim. **Hands are a guess:** beginners 85 thousandths of a second off, ordinary 45, sharp 25. The test player used spin and pin aiming in the last column. It did not use draws and fades, and it did not hit trees in the air.

| golfer | sim, 18 holes | beginner | ordinary | sharp | sharp, using spin and aim |
|---|---|---|---|---|---|
| 62 | +5 | +17 | +8 | +4 | +3 |
| 80 | +1 | +8 | 0 | -3 | -5 |
| 92 | -1 | +2 | -4 | -7 | -8 |

- **The gap grew.** From ordinary to the best hands was about 3 strokes in version 1. It is now about 4.
- **Ratings matter more than in the sim.** From 62 to 92 is about 12 strokes with ordinary hands, against 6 in the sim. That is the price of a circle whose size you can see.
- **On 6 key holes** a 92 golfer scores about -2 with ordinary hands and -4 with the best hands and spin. The sim gives -1.
- **Beginners with a weak golfer suffer.** They need the easy swing, or a kinder zone. This is the first thing to tune.

So the separate **Played board** matters more now. Sharing one board would not be fair. Same daily plays, same coins, same streak, as before. The caps already in the game hold the coins.

**Cheating.** The server replay must now also hold club, circle, flight and spin. That is a few more numbers a shot. The approach from version 1 stands.

## 6. Time

Estimates. A shot you just hit takes about as long as before. An aimed shot adds 5 to 10 seconds.

| | version 1 | version 2 |
|---|---|---|
| 6 key holes | 5 min | about 7 min |
| All 18 | 14 min | about 20 min |

That makes 6 key holes the right default even more clearly.

## 7. Stages, revised

This is a bigger build. The aim view, club list, flight and spin add roughly one more medium piece of work, plus balance.

| # | what ships | size | main risk |
|---|---|---|---|
| **0** | **A private test of full holes with the aim circle. `try-it.html` is the first draft.** | Small | Feel, and speed on his phone |
| **1** | **Career moments: the closing approach and the putt, play or sim** | Large | Ball flight and green slopes |
| 2 | Full holes: 6 key holes in Play 18, the closing three in Career, the Played board, server replay | Very large | Balance and cheating |
| 3 | All 18, playoffs, more course looks | Large | Odd holes among 1,008 |

**The winning putt is no longer the right first stage.** A putt has no club, shape or spin, so it would not show what the owner asked for. Stage 1 should be the shot into 18, with the putt after it. It costs more than a putt alone. If a small first step matters most, the putt can still ship by itself.

**What the test taught me**
- Trees must be real obstacles, or shapes mean nothing. They also trapped the ball: about 1 spot in 4 in the woods had no way out. So a low straight shot of 75 yards or less now goes under the branches. There is always a way out.
- The game will need its own tree map for each hole, and the server must use the same one.
- The first suggested shot has to be good. Most shots will be hit without touching the map.

## 8. The pictures

Eleven screens at 390x844 and 1440x900. Ten are straight from the working test, with the test buttons hidden. Hole shapes are real. Trees, hills and slopes are mine. The golfer shown is a 92.

## 9. Questions for the owner

1. **Is this the shot?** Play it as a 62, then a 92. I say build on it if the circle feels right on your phone.
2. **Hold and let go, or tap, tap?** Both are in the test. I say hold, with tap as a setting.
3. **Should the path allow for the wind by itself?** I say yes. The other way is that you aim off for it, which is harder and more like real golf.
4. **Is it fine that ratings count for more when you play than when you sim?** I say yes, with its own board. If not, the circles get closer in size.
5. **Does stage 1 become the approach and putt on 18 in Career?** I say yes. The putt alone is faster but shows none of this.
