# Run The Bar: the rules a change must keep

The why behind each rule is in the knowledge base, `games/bar/` (start at `bar-overview.md`).
The site rules in the root `CLAUDE.md` apply too. `bar/README.md` says how the game is built.

- **Unlisted until launch** (the owner, 2026-11-30). No link, nav entry, home page tile, sitemap entry,
  `games.json` entry or newsletter listing, and the page stays noindexed with no ad tag.
  `node bar/check-posture.mjs`. Launching is one deliberate commit that flips `INDEXED` and `LINKED`
  in that file. The owner launches it, never the agent.
- **The sim is pure and deterministic.** `sim.js` and `rng.js` read no clock, no DOM and no
  `Math.random`, and decide with `+ - * /` and `sqrt` only. `replay()` must give the same night from
  the same bar and command log. A later phase has the server trust saves that way.
- **Every number is in `config.js`.** A number a player reads is interpolated from it. Bump
  `CONFIG.version` when one changes.
- **Nobody drives home drunk.** There is no outcome where a patron who needs a ride leaves without
  one: they wait at the door, and the night does not close until a cab comes. A test holds it.
- **Being a good bartender wins.** Water, a cab and cutting off a sloppy patron earn stars; serving
  one costs stars. Drunkenness is played warm and funny, never cruel.
- **Device saves only in phase 1** (the owner, 2026-11-30). No server code and no SQL yet.
- **Every upgrade is seen.** A bought upgrade is a thing in the room, and it rises in with dust.
- **No guide opens by itself.** The goal line is part of the HUD. How it works is behind the menu.
- **Nothing in another game's folder is changed or loaded.** Money and ads are other agents' work.
- **One phase at a time.** Do not start a later phase without the owner asking.

```
node --test bar/test/*.test.mjs
node bar/headless.mjs --nights 20
node bar/check-posture.mjs
node bar/test/check-browser.mjs
node scripts/check-dashes.mjs bar
node scripts/check-cachebust.mjs
```
