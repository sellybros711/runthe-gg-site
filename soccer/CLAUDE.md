# Run The Pitch (the soccer draft game: a club side and a World Cup side)

The repo-wide rules are in the root CLAUDE.md. This file holds only what a change to `soccer/`
must obey. The why, the history and the full design live in the knowledge base.

## The knowledge base

`sellybros711/runthe-gg-kb`, folder `games/soccer/`. Start at `soccer-overview.md`, which lists
every note, and read `soccer-owner-rulings.md` before designing anything. In a cloud session it is
cloned at `/home/user/runthe-gg-kb`. If it is not there, attach it (add_repo) before a design task.
A small fix that only touches code can go ahead without it.

| task | read |
|---|---|
| Team OVR, the sim, the published odds | `soccer-sim.md` |
| accounts, the solo boards, the Daily, badges | `soccer-accounts-boards.md` |
| challenge links, the Online Friendly, the pool, computer squads | `soccer-online.md` |
| the club side, Club Draft, The Club Cup | `features/soccer-club-draft.md` |
| the player data | `soccer-data.md` (the data itself is the Rosters Agent's) |

## Commands

```
node soccer/check-db-reads.mjs                what a finished game reads; no poll while hidden (CI: soccer-checks)
node soccer/check-guest-daily.mjs             a guest's Daily: the Function, then the page (--quick: the Function only)
psql -d sdg -f supabase/test/soccer_daily_guest_test.sql    189, 192 and 196 against a real Postgres (createdb sdg first)
psql -d scs -f supabase/test/soccer_club_seasons_test.sql   191, the season board (createdb scs first)
node soccer/check-club.mjs                    the club side: names, squads, balance, the season's odds, a whole season (--quick, --names)
node scripts/check-dashes.mjs soccer/<file>    soccer/ is not in GUARDED yet: check what you touch
node scripts/check-cachebust.mjs               gameLogic.js and the assets the page pins
node scripts/check-adsense.mjs                 the Pitch's banner screens and slots
node scripts/check-home-games.mjs              the home page card
```

## Rules a change here must keep

**One file, one engine**

- The game is `soccer/index.html` (script, CSS and markup) and `gameLogic.js` at the root (`G`).
  `gameLogic.js` carries a `?v=` in the page. Change it and bump it, then
  `node scripts/check-cachebust.mjs --update`, in the same commit.
- The data loads at `?v=` + `DATA_VERSION`. `check-cachebust` skips a version built from a variable,
  so a change to `data/players_all.json` bumps `DATA_VERSION` by hand. The data is the Rosters
  Agent's.

**Two sides: a club side and a World Cup side** (the owner's call, 2026-11-26)

- **The front screen is "Pick your half"** (the owner's pick, 2026-12-10): the page is the pitch
  from above, the wordmark sits in the centre circle, and the Daily, the online modes, the boards
  and the guide run along the bottom as a scoreboard. Both halves are public (the owner's word,
  2026-12-10): the claret Club Season half and the teal World Cup half, each with its own Play
  (`#home-sides`, `btn-club`, `btn-start`). The game is named as a soccer game with two sides:
  "Club & Country" on the front screen, then the side being played. "World Cup" wording stays
  on the World Cup side.
- The front screen's blocks (the pitch, the Daily, the tiles, the board link) are separate children
  of `.hero`, because `pitchClear()` moves a block the bottom banner would cover, whole. Keep
  `#btn-start` inside the pitch and never wrap the scoreboard and the pitch in one block.
- A club draft is a normal draft whose state carries `gs.club`. The two sides share the draft,
  the reveal and the sim; ask `isClub()` where they differ. Never fork a second copy of the flow.
- **Club names, never brands, never crests.** A club shows as plain text and a three letter chip.
  A name that carries a company's brand shows as the city or the unbranded name: `NAMES` in
  `soccer/club.js`. `check-club` fails on a branded name (`--names` prints what every club is shown as).
- **One club across its eras, under the name of its time.** The data's `club_id` is the club; a
  decade shows the name most of its men carry then (Zenit Leningrad in the 1980s). Never merge a
  rename into one name in `NAMES`: that list is for brands and spelling pairs only.
- The club cup is **The Club Cup**. No club screen says "World Cup" except a man's own
  World Cups line; shared copy goes through `cw()`. The World Cup side's scoreboard says "WORLD CUP",
  never the governing body's name (the owner, 2026-12-05).
- **The club side plays a season** (the owner's call, 2026-11-26), not the World Cup run with
  clubs swapped in: a ten club league in three blocks of three, a transfer window after the first
  two (one spin: sign one man for the weakest in his position, or keep the XI), and The Club Cup
  for the top four. The rules and the league's own match model are in `soccer/club.js`
  (`SEASON`); the screen is `renderSeason()`. `check-club` holds the title odds by squad rating.
  Change the model, the bands or the pool and rerun it, and move any copy that quotes a chance.
- **The Club Cup is played on the live match screen, and the season's model still decides it.**
  `RTPClub.seasonCup` settles each tie first; `seasonCupMatch` turns that result into a match the
  screen plays (`seasonCupLive`). Never let the match screen simulate a cup tie itself: the
  table, the board and the title odds would stop agreeing with what the player watched. The
  season is posted once, by `seasonFinish`, after the last whistle.
- **Club ratings are for the club decade** (the owner's yes, 2026-12-23): a World Cup man is rated from
  the World Cup nearest his spell, with his career rating (`clubRating` in `soccer/club.js`), never his
  best World Cup anywhere. A World Cup man Wikidata has no spell for stays at the club he went to that
  World Cup from. So a club draft comes in below a World Cup one, and the league's `SEASON.bands` sit
  lower to match (the owner, 2026-12-23). `check-club` holds what a typical club draft wins (about
  10%). Change the ratings, the spin, the pool or the bands and rerun it.
- **Full squads only** (the owner, 2026-12-09). Once the pool holds `FULL_MIN` squads the club
  side's wheel, league and cup are the pool's clubs alone (`RTPClub.clubUnits`): no club known
  only from the men it sent to a World Cup. Under `FULL_MIN` (the pool missing or mostly failed)
  the World Cup squads stay in, so there is always a wheel.
- **One squad a club in a league, and a drafted man is tagged with his club** (the owner,
  2026-12-09). `seasonOpponents` never puts two decades of one club in a league. On the club side
  a pick shows the club and decade he was drafted from (`pickTag`), not a World Cup year.
- **The club pool** (`data/club_players.json`, the Rosters Agent's, refreshed monthly) is who else
  was at a club besides its World Cup men. Its squads replace the World Cup ones for the clubs and
  decades it lists (`buildPool`, `mergeUnits`). The file is one file (`{ clubs, players }`) or an
  index with one file per league (`leagues: { id: { name, file } }`, each file `{ league, players }`
  under `data/club_players/`); `poolLeagues` and `poolFromParts` read both, and a man in two
  league files is kept once. Load every file with `fetch(url, { cache: 'no-cache' })`
  and **no `?v=`** (the refresh cannot bump one), only for the club side, and never depend on it:
  with the file missing the club side plays on World Cup squads. A man who never went to a World
  Cup has an id the server does not know (`wd:` person key, `rated: 'rule'`).
- **The season board** (`supabase/191`): one post per finished season, an account as itself
  (`submit_club_season`), a guest through `/api/pitch-guest` under its generated name. It ranks
  season points, then goal difference, then the cup, then goals. The result is the page's word
  (as a draft's progress is); the server holds it to what a season can be and never takes points
  or a name from the page. The board's rows load only when the player opens it.

**Numbers a player reads**

- `how-to-play.html` publishes the trophy odds (86 a couple of percent, 90 one in five, 92 two in
  five, 99 over 80%). Retuning `winProbability`, `belowThresholdPenalty`, `earlyRoundPenalty` or
  `eliteBoost` rewrites those sentences in the same commit, measured with `testWinThreshold`.
- Team OVR is the official number after `applyLeadershipBonus`. Every board, share and link uses
  that one, never the base.

**Badges are two copies of one list**

- `ACHIEVEMENTS` in the page and `_my_metrics`, `_ach_level` and `_my_badges` in `supabase/19` agree.
  A badge change is a migration and a page change together. Bump `ACH_VERSION` when the set changes.

**The Daily Challenge is fair**

- The 11 spins come from the UTC date and the theme (`buildDailySequence`). No re-spins. The
  server keeps the first attempt of the day (`submit_daily`). Nothing on the page may let a later
  attempt replace it.
- **Guests play it, under a generated name** (the owner's call, 2026-11-26). A guest's result goes
  through `/api/pitch-guest` (a Function with the service role, `supabase/189`), never an anonymous
  sign-in. The page sends eleven ids and never a score. Guest days live in `soccer_daily_guest`
  (no foreign key), the board reads the `daily_board` view, and a sign-in moves the days onto the
  account (`claimGuestDaily`). A guest gets no streak, badge or profile, and enters no contest.
- The Daily's score is one function, `_soccer_squad_overall`. `submit_daily` and the guest path
  both call it. Change the formula there and in `G.computeResult` and `applyLeadershipBonus` together.

**The database**

- Read only what is shown or what changed. The history (`loadMyDrafts`) is read once a visit, when
  the profile shows it; a finished game is folded in (`foldMyDraft`), never reread. A rank is a
  count, never the board's rows. No poll talks to the server while the tab is hidden
  (`pollHidden`). `check-db-reads` holds all of it.
- The pool fills only while someone's page calls `soccer_wc_pool_state` (it adds the computer
  squads). A change to the polls keeps that true or moves the fill to the server.

- **A board view runs as the reader** (`security_invoker = true`, `supabase/191` and `192`), so
  Supabase's advisor has no "Security Definer View" to flag. The table under it carries a select
  policy and column grants for the board's columns only: never `user_id`, `guest` or an IP key.
  A new board column is a new column grant. Revoke the view down to select as well (Supabase's
  default privileges give browser roles ALL on a new view). Both SQL tests read the board as
  `anon` and try to read the ids and to write.
- **A browser never reads or filters on `user_id` in `daily_results`** (`supabase/196`, the
  owner's yes, 2026-12-05). The player's own Daily rows come from `my_daily_results()` and
  `my_daily_played()`, which answer only for `auth.uid()`. A new read of a player's own rows is
  a function, not a `user_id=eq.` filter.

**Online play**

- Both clients play the same match from a shared seed, in the canonical host then guest order
  (`withSeededRandom`). Never pass "me first": the sim is not symmetric.
- `profiles` is shared with every game. Change it only after checking the others.
