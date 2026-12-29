# Run The Rafters: Basketball GM Game

A prototype, unlisted. You run an expansion basketball club that joins the real league in an era
you pick. Its notes live in the knowledge base under `games/rafters/`.

## Rules a change must keep

- **Unlisted until the owner launches it.** `noindex,nofollow`, not in the sitemap, not on the home
  page, not in `games.json`, no ads.
- **Its own game.** Own name, art, words and layout. It imitates no other game's screens, sprites,
  fonts, characters or text.
- **Real players: facts only.** Name, position, seasons, ratings, jersey number, height and weight
  are data. Skin tone, hair, facial hair and gear are set by hand in `tools/looks-hand.txt`. The
  face is one generic face for everyone. No photos, no team or league logos. A look that is not
  known stays null and draws the neutral part. Never guess one for a real man.
- **The Decade Score is struck after season 10 and never changes after.** Play goes on without
  limit. After the last real season, invented rookies arrive.
- **Nothing opens by itself.** Every guide is behind a button. One sheet at a time.
- **Numbers in copy come from the engine.**
- **Say what a number is, right where it is.** A player reads the same everywhere: name, position and
  season, OVR (now), POT (could be), the four skills in their own colours, then the wage. Use the
  helpers in `ui.js` (`ovr`, `op`, `potB`, `bars`, `mini`, `dealOf`, `roomAfter`). A jersey number has a `#`.
- **Never show a future rating.** A card shows POT, a range until he is known. The true number is
  `m.pt` and only `X.pot(S, m)` may turn it into something to read. Growth is one model, stated at
  "HOW A PLAYER GROWS" in `sim.js`. Do not add a second one.
- **Every automatic five goes through `pickFive`** (`bestFive`, `mend`, `slotIn`). Nobody plays two
  steps out of position unless the roster forces it.
- **The cap is called the wage line.** A page with a wage on it takes the class `w` (this season) or
  `wn` (next season) and gets the strip under the top bar.
- **Never draw from a canvas that is written to again.** A phone may hold a `drawImage` back, and
  then it shows what the canvas holds later. One picture, one canvas, made once. A piece of a
  picture is drawn with `PPL.blit`, which stays inside it.
- **People on the street are to scale.** 20 scene pixels beside a door of 24 (`FOLK` and `MEN` in
  `home.js`). What they hold goes by the same share.
- **Files own one thing.** Rules: `sim.js`, `flow.js`, `ui.js`. Motion and drawing: `rig.js`,
  `motion.js`, `plays.js`, `court.js`, `people.js`, `home.js`, `world.js`. Looks data:
  `looks-data.js` is made by `node tools/build-looks.mjs`. Run it and `node tools/check-looks.mjs`
  after `data.js` changes, because ids rely on the order of men in `data.js`.

## Checks (run from `rafters/`)

```
node tools/check-looks.mjs     every man resolves, values in range
node tools/play.js             a scripted run by touch, ten seasons into season 11
node tools/jitter.mjs          motion numbers for practice and the big night
node tools/street.mjs <url>    everyone on the street: steady under resizes, hide and show, slow and fast screens
node tools/best-five.js        the Best five button against every five there is, and nobody left out of position
node tools/audit.js            bots: careless, sensible, youth, stars, fan. Titles and Decade Score
```

The scripts are not cache versioned yet. Add `?v=` and the record before this is linked from
anywhere.
