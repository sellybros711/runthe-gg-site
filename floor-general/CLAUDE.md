# Floor General: the rules a change must keep

A daily basketball IQ test. Five plays, you are the point guard, graded on the read. The why is in
the knowledge base, `games/floor-general/` (start at `floor-general-overview.md`). The site rules in
the root `CLAUDE.md` apply too.

| file | holds |
|---|---|
| `plays.js` | the playbook: every scenario, as data |
| `engine.js` | the day's deal, the grade, the save, and a play run tick by tick. No DOM |
| `real.js` | the Film Room: real possessions from famous games, as data |
| `real-sources.json` | where every fact in `real.js` came from |
| `court.js` | the only file that knows Run The Floor's painter |
| `account.js` | whose record it is, the account's copy, and the board's two readers and one post |
| `ui.js` | the screens |
| `functions/_floor-general/` | the server: it grades a run for the board |
| `supabase/204_floor_general_board.sql` | the board's tables and functions. The owner runs it by hand |

```
node floor-general/check-posture.mjs        unlisted, linked from nowhere
node floor-general/check-game.mjs --quick   the playbook, the deal, the grade, every option run
node floor-general/check-game.mjs           and a whole day in a browser at both sizes, and the board
bash supabase/test/floor_general_board.sh   204 twice and its checks (needs a Postgres)
```

- **Unlisted until launch.** No link, nav entry, home page tile, sitemap entry, `games.json` entry or
  newsletter listing, and the page stays noindexed with no ad tag. Launching is one deliberate commit
  that flips `INDEXED` and `LINKED` in `check-posture.mjs`. The owner launches it.
- **Graded on the read, never on the shot.** A best read that misses is still the best read.
- **The picture agrees with the grade.** `check-game` section 2 measures where ten men stand against
  what each option is graded. If a play fails it, fix the play. `sit: 1` is only for a read the clock
  or the score makes wrong.
- **Exactly one best read a play**, and nothing on the screen before the decision says which.
- **No call is 0 on every play**, one where the read is to hold it too. `lateLine` in `engine.js` is
  the one line for it, so it has to be true on all of them.
- **One key a kind of choice.** Drive Q, Hold or Reset R, Shoot Space, Pass J, or the man's number.
- **A clock starts on the catch.** An inbounds waits on the brief's number, with the thrower out of
  bounds (`f.m`, past 25).
- **No time back.** A reload or the X comes back to the clock the read had already used.
- **The court is borrowed, not copied.** `hoops/` files load by `/hoops/x.js?v=N`, at the number
  `hoops/index.html` asks for. When one moves there, move it here in the same commit.
- **Nothing in `hoops/` is changed for this game.** What it needs from the painter goes through
  `court.js`.
- **The day is Eastern** (the owner, 2026-12-24). `dayOf`, `startOf` and `nextAt` in `engine.js`, and
  `floor_general_today()` in 204, are the only places that know it.
- **The server works out the score.** The page sends the options picked and nothing else. Never send a
  score, and never put speed on the board: only the page sees it, so anybody could fake it.
- **The server deals from the same `plays.js`.** Adding, removing or regrading a play changes the deal,
  so a run started before that deploy cannot post after it. Ship one just after midnight Eastern.
- **No email, account id or answer leaves the server.** The board gives a username and a score.
- **Nothing asks to sign in by itself.** Only a press opens the sheet.
- **One run a day**, saved the moment an answer is given. Practice files nothing.
- **No real teams and no real people in the day.** Two made up kits, and everybody but you is faceless.

## The Film Room

- **Every fact has a source that was read**: the date, the building, both scores, the clock, the man, his
  number, what he did and every number told after. `check-game` section 14 holds `real.js` to
  `real-sources.json`. Not sourced, not said. A spot on the floor that is ours is listed as ours.
- **A clock is `said` or `near`.** `near` is bracketed by its sources and the page says "about".
- **The grade is on the read.** When the famous choice was not the best one, say so, with respect.
- **Colours, a city, a number and names in words.** No logo, no wordmark, no photo, no likeness. The men
  stay the generic ones. A building named for a sponsor gets its city on the boards, not its name.
- **It never touches the day.** `deal` reads `plays.js` alone. No streak, no board, nothing sent.
- **Two marks a scenario: the best read, and history** (the call the real man made). History is
  `HISTORY` points in `engine.js`. It never moves a grade, and under a best read it replaces the speed
  points, so history and a lower grade is always under the slowest best read.
- **The first answer sets the grade and the points**, and what happened is told only after the grade. A
  replay can pick up a missing mark and never a point.
