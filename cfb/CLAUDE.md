# College Football and Commissioner Mode

The repo-wide rules are in the root CLAUDE.md. This file holds only what a change to `cfb/` must
obey. The why, the history and the full design live in the knowledge base.

## The knowledge base

`sellybros711/runthe-gg-kb`, folder `games/cfb/`. Start at `cfb-overview.md`, and read
`cfb-owner-rulings.md` before designing anything. In a cloud session it is cloned at
`/home/user/runthe-gg-kb`. If it is not there, attach it (add_repo) before a design task. A small fix
that only touches code can go ahead without it.

| task | read |
|---|---|
| the Commish door, the free season, terms | `cfb-commish-access.md` |
| rulings, the docket, eras and frontiers | `cfb-commish-rules.md` |
| the standings, boards, settings sheets | `cfb-standings-settings.md` |
| the College Fantasy Challenge | `cfb-fantasy.md` (and `fantasy-*.md` in `games/football/`) |
| the CFP Bracket Challenge | `cfb-bracket-challenge.md` |

After a meaningful change, update the matching note by pull request on the knowledge base.

## Commands

```
node cfb/build/test/commish/test_clock.mjs       the page obeys the free season clock
node cfb/build/test/commish/test_longterm.mjs    a term, the ladder, both tiers (--seasons 12)
node cfb/build/test/commish/probe_longrun.mjs    30 runs of 50 seasons (--bold, --years 80 --runs 40)
node cfb/build/test/commish/test_standings.mjs   the standings screen, four states
node cfb/build/test/test_fantasy.mjs             the College Fantasy Challenge (--quick: no browser)
node cfb/build/test/test_fanpromo.mjs            the results screen's Fantasy card: open week, no lineup in
node cfb/build/test/test_analytics.mjs           GA on College Fantasy and Commish: consent first, the events, nothing personal
node cfb/build/test/test_chemistry.mjs           the links between two men: a transfer links at every school he played at
node cfb/build/test/test_playoff.mjs             the Playoff Fantasy's builders (no network)
node cfb/build/fantasy/playoff.mjs [--season Y]  a dry Playoff board (--write, --refresh, --check)
node cfb/build/test/test_bracket_challenge.mjs   the Bracket Challenge: data file = SQL, open, locked, the door (--quick)
```

The SQL suites (`supabase/test/commish_clock_test.sql`, `tenure_test.sql`, `cfb_fantasy_test.sql`,
`cfb_bracket_test.sql`)
run against a scratch Postgres; the order of files each needs is in the matching note.

## Rules a change here must keep

**Copy**

- **A school is singular.** `Oregon is 12-0`, never `Oregon are`. Two schools joined by "and" are
  plural, and so is a nickname (`the Ducks are`). Pronouns are left loose on purpose.

**Commissioner Mode**

- **The free season clock is the server's** (`supabase/104_commish_free_clock.sql`). A paying
  account is never written to that table.
- **It meters a SEASON, not a start**, checked at the top of `office()`, so quitting and retaking
  the job cannot replay season one.
- **It fails OPEN.** An unreachable clock lets the season through, on purpose.
- **Do not unify the daily allowances** of the football and college games. A Dynasty season and a
  Commissioner season are different units of play.
- **A term is not five seasons.** Its length is the verdict on the last term, and copy has to
  survive a renewal: never write a term length into a sentence.
- **The score board is scoped to a doctrine.** Tenure is the one global board.
- **A value is never bigger than the name above it** on a settings sheet.
- **A redirect back from Stripe lands on the host the buyer left from.**

**The College Fantasy Challenge**

- **Every event names its game and nothing about the player.** College Fantasy sends the NFL page's six
  `fantasy_*` events under `game_name` 'College Fantasy'; Commish sends six `commish_*` events through
  `cfbCommishEvent`. A new event goes in `test_analytics.mjs` and the vault note in the same PR.

- **Pro buys nothing in a prize contest: never a draft, a price, a board or a score.** Three
  drafts and one entry for everybody (the owner's call, 2026-12-05, matching the NFL page).
  `chancesAllowed()` is `Math.max(CHANCES_EACH, made)`, so a draft already made is never taken
  away. Pro is read only for the analytics tier. Never read `D.CHANCES` (shared, says five).
- ESPN is the only source. The week locks at the first slate kickoff. There is no results file:
  points live only in `cfb_fantasy_results`.
- **The results screen offers it only while entries are open.** From the week opening to its
  lock, to somebody with no lineup in (this browser's record, and signed in,
  `PS_CFB_AUTH.fantasyMyEntry`, which reads `cfb_fantasy_my_entry`). An inline card, never a sheet.
  `fantasyPromoPaint()` holds the rule, and every `show('s-over')` calls it.
- **`fantasyMyEntry` is in `auth.js` and needs `auth.js`'s version moved with it.** Three pages load
  `/cfb/auth.js`, so the `?v=` moves on all of them in one commit.
- **The week opens Monday, and the watchdog makes sure.** `cfb-fantasy-pool.yml` builds it at 11am
  Eastern. `cfb-fantasy-watchdog.yml` asks from Monday noon to Thursday whether the week is open,
  dispatches a catch up if not, and opens an issue from Tuesday. Never before Monday noon: on
  Sunday the next week already reads as next.
- **A scheduled or catch up build never rebuilds a live week**, because a price never moves once
  somebody has drafted. The guard reads the pointer from `origin/main`, not the checkout: a
  dispatched run checks out the commit main was on when it was queued.
- **Only starting quarterbacks are on the board, read off the box scores** (`roles.mjs`, the
  owner's call, 2026-11-12). There is no college depth chart: the starter led his team's passing
  in its latest game, and the season's regular starter stays unless he has played behind the
  new man (absent is not benched). The Monday build prices a starter on his starts. A man with
  three or more games is not discounted for games missed (the MISSED chip says it); under
  three he keeps the per team game discount, because the box lists only who touched the ball. Mid-week a backup is
  `{ st: 'off', roster: 'QB2' }` in the injury file, and no price moves.
- **Rosters are read with `limit=300`.** Plain, ESPN stops at 100 names alphabetically. A
  starter a short roster leaves out is still added from the store.
- **`next-week.mjs` is the week, and an unreadable scoreboard fails it.** ESPN answers null rather
  than throwing, which `nextWeek` alone reads as the season over, or as a later week.

**The Playoff Fantasy** (the owner's call, 2026-11-16)

- **One lineup, ridden through the bracket.** Six men from the twelve Playoff teams; a man scores
  in every game his team plays. It is week `PLAYOFF_WEEK` (100) to the server: one more week row,
  so no SQL. The page reads any week from 100 as "the Playoff", never "Week 100".
- **A swap closes at a man's FIRST Playoff game.** His `kick` is that game, and `kickoffsSQL` keeps
  a team's earliest game so a later round never reopens him. Nothing is ever banked.
- **Priced per game times expected games**: the first game off its line, later rounds an even
  chance, a bye team's quarterfinal at `BYE_P`.
- **The slate grows.** The injury job runs `playoff.mjs --refresh`, which adds each round as ESPN
  sets it and never touches a price. Final only once all `EXPECTED_GAMES` are on the board and over.
- **The live job watches each Playoff game, not the five weeks between** (`plan()`), and its cron
  covers every day of December and January.
- **The pointer carries `prev`, `kind`, `ends_at` and `next`.** The previous week is `prev`, never
  week minus one. The door reads its phase off them: week, waiting, playoff open, playoff live, off.
- **The shared lock day sheet runs for the Playoff with `label`**: from week 100 it reads "The Playoff", never "Week 100".

**The CFP Bracket Challenge** (`/cfb/bracket/`, the owner's call, 2026-12-08)

- **The server holds every rule** (`supabase/197_cfb_bracket.sql`). One bracket per free account
  (`is_full_account()`), editable until `locks_at`: 7pm ET on the first game's day, an hour before
  kickoff (the owner, 2026-12-09). Copy reads the time off the file, never typed. Points 1, 2, 4, 8.
  Ties go to the closer title game total, then the earlier bracket.
- **Graded by round, never by bowl.** A pick is right once its team won a game of that round,
  dead once it lost any game. The rows come from `cfb_fantasy_games` week 100, which the live job
  already writes. No feed of its own.
- **The prize settles itself** when the title game's final row lands (a trigger that never
  breaks the live job). A year of `cfb_premium` under the source `fantasy:cfb-bracket-<season>`,
  so no gold name and checkout still sells. A lifetime row is never touched. A field of one is void.
- **The data file is the SQL's row.** `cfb/data/bracket/bracket_<season>.json` draws the page and
  `current.json` names the season. `test_bracket_challenge.mjs` fails if they drift. A new season
  is a new SQL row and a new file, in one PR.
- **`rpc` is in `auth.js` (API_VERSION 4).** The page needs it, so it moves with auth.js's `?v=`.
- **Once a bracket is in, the page is You're in until the lock** (the owner, 2026-12-10: Save
  looked like nothing happened). The champion, Change my bracket, and who else is in, names only
  (`supabase/199_cfb_bracket_entrants.sql`, which selects no pick and goes quiet at the lock).
  No list from the server shows the count, never an empty field.
- **One ad unit, `college-bracket`, at the bottom under the rules** (the owner, 2026-12-09), a page
  zone like College Fantasy's. Never near the bracket or the enter button.

**On the clock** (`workers/clock`, shared with the NFL game)

- **The Monday build, the watchdog and the live scorer are started by the clock Worker**, each
  keeping its GitHub cron as the second net. The build is dispatched with `write` and `catchup`:
  without `write` a college build is a dry run. Every college workflow declares a `source` input.
- **The live scorer is woken off `kicks` on the pointer**, which `writePool` writes from the board's
  games. A pointer with no `kicks` wakes nothing; the GitHub cron still does.
