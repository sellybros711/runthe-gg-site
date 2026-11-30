# Run The Bar (unlisted)

A bar tycoon. Your uncle left you The Corner Tap, a hole-in-the-wall on the corner. Pour, serve, get
everyone home safe, then spend the night's take on the bar. This is phase 1: one playable night on a
phone, three upgrades, saves on the device. The whole game it grows into is in the knowledge base.

**Unlisted until launch** (the owner, 2026-11-30): a plain public folder at `runthe.gg/bar`, no tester
gate, noindexed, linked from nowhere, off the home page and the newsletter list. `check-posture.mjs`
holds that. Launching is one deliberate commit that flips two flags in that file.

**The notes are in the vault** (`sellybros711/runthe-gg-kb`): start at `games/bar/bar-overview.md`.

## How it is built

| | |
|---|---|
| `config.js` | every number the game plays: the night's clock, drinks and the pour, buzz, patrons, arrivals, rides, stars, the economy. Start here |
| `map.js` | the room in metres: the bar along the west side, the lane behind it, stools, stations, the door, the pads |
| `rng.js` | the seeded generator and the only maths the sim may use |
| `sim.js` | the simulation: one state object on a fixed tick, a command queue, patrons, the pour, buzz, rides, the goal line, `replay()` |
| `bot.js` | a player who only follows the goal line. The headless script, the tests and the browser check play nights with it |
| `render.js` | the renderer. three.js lives behind this one file: the room baked into a few meshes, pooled figures, practical light |
| `main.js`, `index.html` | the loop, the HUD, the overlays (station tiles, patrons' bubbles and buzz tags), the pour sheet, the cards |
| `store.js` | the bar on the device (one localStorage key) |

## A night

| part | what you do |
|---|---|
| Open | fill the ice, flip the sign. No clock |
| Service | 6 PM to 1:30 AM. Pour, serve, close tabs, handle the buzz |
| Last call | to 2 AM. Everyone seated orders one more |
| Closing | the lights come up. Tabs close, cabs come, the bar empties |
| The card | the night's take, tips, safe rides home, stars, the goal |
| After hours | no clock. Walk to a pad and buy. Then open tomorrow |

- **The pour:** tap a tap's tile and the bartender walks there. Hold the button; let go in the green
  band. Perfect pours tip best; past the band it runs over and is wasted.
- **Buzz:** chatty, loud, sloppy, done. Chatty and loud tip more; a loud patron wears on the stools
  next to them; sloppy spills. Water brings it down. The tag cuts them off.
- **Rides:** a patron who drove and is sloppy, or anyone who is done, leaves needing a ride. They wait
  by the door until you call a cab from the phone. The night does not close until they are home.
- **Stars:** each patron rates the night: waits, pours, safe rides, over-serving. Reputation brings
  more people in.
- **Upgrades:** the third tap (Dark beer), the jukebox (they stay for one more), the TV (more walk in).
  Each is a pad after hours, and rises into the room when bought.

## Scripts

```
node bar/test/serve.mjs                   play locally at http://localhost:8790/bar/ (?debug for the frame rate)
node --test bar/test/*.test.mjs           determinism, rides, water, the pour, buying, the goal
node bar/headless.mjs --nights 20         twenty nights with no renderer; every replay must match
node bar/check-posture.mjs                unlisted, linked from nowhere
node bar/test/check-browser.mjs           a whole night at 390x844 and 1440x900 in Chromium
```

A change to any module here is the edit, its `?v=` bump in every file that imports it, and
`node scripts/check-cachebust.mjs --update`, in one commit. Bump `CONFIG.version` when a number changes.
