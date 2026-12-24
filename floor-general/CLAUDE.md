# Floor General: the rules a change must keep

A daily basketball IQ test. Five plays, you are the point guard, graded on the read. The why is in
the knowledge base, `games/floor-general/` (start at `floor-general-overview.md`). The site rules in
the root `CLAUDE.md` apply too.

| file | holds |
|---|---|
| `plays.js` | the playbook: every scenario, as data |
| `engine.js` | the day's deal, the grade, the save, and a play run tick by tick. No DOM |
| `court.js` | the only file that knows Run The Floor's painter |
| `ui.js` | the screens |

```
node floor-general/check-posture.mjs        unlisted, linked from nowhere
node floor-general/check-game.mjs --quick   the playbook, the deal, the grade, every option run
node floor-general/check-game.mjs           and a whole day in a browser at both sizes
```

- **Unlisted until launch.** No link, nav entry, home page tile, sitemap entry, `games.json` entry or
  newsletter listing, and the page stays noindexed with no ad tag. Launching is one deliberate commit
  that flips `INDEXED` and `LINKED` in `check-posture.mjs`. The owner launches it.
- **Graded on the read, never on the shot.** A best read that misses is still the best read.
- **The picture agrees with the grade.** `check-game` section 2 measures where ten men stand against
  what each option is graded. If a play fails it, fix the play. `sit: 1` is only for a read the clock
  or the score makes wrong.
- **Exactly one best read a play**, and nothing on the screen before the decision says which.
- **The court is borrowed, not copied.** `hoops/` files load by `/hoops/x.js?v=N`, at the number
  `hoops/index.html` asks for. When one moves there, move it here in the same commit.
- **Nothing in `hoops/` is changed for this game.** What it needs from the painter goes through
  `court.js`.
- **One run a day**, saved the moment an answer is given. Practice files nothing.
- **No real teams and no real people.** Two made up kits a day, and everybody but you is faceless.
