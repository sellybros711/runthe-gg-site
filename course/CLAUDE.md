# Run The Course: the rules a change must keep

The why behind each rule is in the knowledge base, `games/course/` (start at `course-overview.md`).
The site rules in the root `CLAUDE.md` apply too. `course/README.md` says how the game is built.

- **Unlisted until launch** (the owner, 2026-11-25). No link, nav entry, home page tile, sitemap entry,
  `games.json` entry or newsletter listing, and the page stays noindexed with no ad tag.
  `node course/check-posture.mjs`. Launching is one deliberate commit that flips `INDEXED` and
  `LINKED` in that file. The owner launches it, never the agent.
- **The sim is pure and deterministic.** `sim.js`, `shot.js`, `rng.js` and `bot.js` read no clock, no
  DOM and no `Math.random`, and decide with `+ - * /` and `sqrt` only. The server re-runs a filed
  shift with these files, so a change that breaks this breaks every save.
- **Every number is in `config.js`.** A number a player reads is interpolated from it. Bump
  `CONFIG.version` when one changes.
- **The server owns a signed in course.** Cash, stars and unlocks are written only by
  `functions/api/course` with the service role, from its own replay. Never trust a number from the page.
- **Saves send only what changed:** one shift, once, when it ends. No timer, no poll, nothing while
  the tab is hidden. A new database function that rewrites jsonb goes in `scripts/save-writes.json`.
- **The structure is the owner's** (2026-11-25; vault `games/course/course-structure.md`): a day of
  dawn, open, close and after hours; one pad a place, opening a card; a basic staff in training
  from day one and with every basic building, and you step in (2026-12-24, in place of "by hand first"); the shop and lessons
  need a hire; real-time waits held off. A change against it needs the owner.
- **Every player command is in `FILED`** (sim.js). The server's replay refuses any other, so a new command left out
  makes every day that uses it unsaveable (it happened, 2026-12-01). A test reads `applyCommand` and fails on a
  missing one, and replays a day with each kind. A refused day stays on the device and is sent again (store.js).
- **More progress is never overwritten by less without asking, and a replaced course is backed up first** (2026-12-02,
  after a refresh in another game replaced a device's many nights with an account's empty new one). `store.js` backs the
  device course up before any replacement by another or a smaller one, asks which to keep when the device is ahead, and
  You, Older courses restores a backup. `save.test.mjs` and `check-browser` hold it.
- **Players download the copies** (`*.js.min.js`), and the server replays with the sources. After any change to a script here: bump, `node course/build/min.mjs`,
  `check-cachebust --update`. Never edit a copy, and never turn on the tool's `minifySyntax` (it may change a sum). README, "What is served".
- **Buying is a command** (`buy`, `end`), valid only from the place's own pad, so the server's replay
  buys exactly what the player bought.
- **No guide opens by itself.** The goal line is part of the HUD.
- **Nothing in `golf/` is changed or loaded.** Money and ads are other agents' work.
- **One phase at a time.** Do not start a later phase without the owner asking.

```
node --test course/test/*.test.mjs
node course/headless.mjs --shifts 20
node course/check-posture.mjs
node course/test/check-browser.mjs
node course/test/check-evenings.mjs
node course/build/min.mjs
node scripts/check-dashes.mjs course functions/_course functions/api/course
node scripts/check-cachebust.mjs
```
