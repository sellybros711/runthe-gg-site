-- ---------------------------------------------------------------------------
-- launch_preflight.sql : is this database ready for the modes that are live?
--
-- Paste the whole file into the Supabase SQL editor and read the last column.
-- It READS ONLY: no table is written, no function is called, nothing is
-- created. Running it twice is the same as running it once.
--
-- WHY THIS FILE EXISTS
-- ---------------------------------------------------------------------------
-- Dynasty, Full Team and Commissioner Simulator are open to everybody. Two of
-- those three fail SILENTLY against a database that is missing a migration:
-- the mode plays perfectly, the player finishes a season, and the row is
-- refused on submit with nothing said to them. Nobody reports it because
-- nothing looks broken. The only way to know is to ask the catalog.
--
-- WHY IT ASKS THE CATALOG AND NEVER CALLS ANYTHING
-- ---------------------------------------------------------------------------
-- Postgres resolves a function call at PARSE time, so one missing function in
-- a query that calls them would fail the whole statement with "function does
-- not exist" and report nothing about any of the others. Every check below is a
-- catalog lookup or a constraint definition, so a database missing everything
-- still returns a full readable report rather than one error.
--
-- HOW TO READ IT
-- ---------------------------------------------------------------------------
-- ok = true      that migration is deployed
-- ok = false     it is not, and the `breaks` column says what that costs
--
-- Anything false in the first block is a mode losing player progress right
-- now. The last row is the summary.
--
-- NOT EVERY ROW COSTS A SEASON, and the `if_missing` column is what says which
-- do. The last block is decoration: its absence takes a mark off a leaderboard
-- and nothing else. It is still on the list, because a migration nobody can see
-- the absence of is a migration that never gets run, and reading one column is
-- cheaper than remembering which files matter.
-- ---------------------------------------------------------------------------

with
-- `prokind = 'f'` IS WHAT MAKES THIS FILE RUNNABLE AT ALL, and without it this
-- whole report was one error line against every database it was written for.
--
-- `pg_get_functiondef` RAISES on an aggregate ("min is an aggregate function")
-- and on a window function. `pg_proc` holds all four kinds, so an unfiltered
-- walk of `public` evaluates that call over whatever else is in there. Installing
-- the citext extension puts `min(citext)` and `max(citext)` in public, and
-- `10_accounts.sql` needs citext because an account's `username` is one. So every
-- Supabase project this was meant to be pasted into answered with a single
-- ERROR and not one row of the table below.
--
-- THAT IS THIS FILE'S OWN HEADER ARGUMENT ARRIVING FROM A SIDE IT DID NOT
-- EXPECT. It asks the catalog rather than calling anything, precisely so one
-- missing piece cannot take the whole report down, and then took the whole
-- report down on a catalog function raising over a row nothing was asking about.
-- Found by running it against a scratch database built from the real fixture.
--
-- Nothing below asks about an aggregate, a window function or a procedure, so
-- restricting to plain functions costs nothing.
proc as (
  select p.proname as name,
         pg_get_function_identity_arguments(p.oid) as args,
         pg_get_functiondef(p.oid) as body
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f'
),
con as (
  select c.conname as name, pg_get_constraintdef(c.oid) as def
  from pg_constraint c
  join pg_namespace n on n.oid = c.connamespace
  where n.nspname = 'public'
),
-- EVERY TABLE ANY ROW BELOW ASKS ABOUT HAS TO BE ON THIS LIST, and that is a
-- trap rather than a convenience. `has_table` reads like a general helper and
-- is an allowlist: a check that names a table missing from it finds nothing,
-- reads false against a database where the table is sitting right there, and
-- says NO for ever. A preflight row that can only ever say NO is worse than no
-- row at all, because it tells a correctly deployed database it is broken and
-- everybody learns to ignore the column. Caught the first time a row was added
-- after this list was written: rtf_runs existed and the report said it did not.
has_table as (
  select t as name from unnest(array[
    'ps_daily_attempts','ps_dynasty_day','premium_unlocks','ps_saves',
    'commish_free_clock','ps_runs','profiles',
    'fantasy_weeks','fantasy_prices','fantasy_results','fantasy_entries',
    'nfl_games','fantasy_prizes',
    'rtf_runs','rtd_runs','rtf_plays','rtd_mode_plays','premium_subscriptions',
    'rtd_profiles','rtd_career','rtf_profiles',
    'cfb_fantasy_weeks','cfb_fantasy_entries','cfb_fantasy_prizes','rtf_careers',
    'sportegories_rulings','stumpire_rulings',
    'shutdoor_outings','shutdoor_streaks','putt_daily','ad_rewards','ps_dynasty_best'
  ]) as t
  where to_regclass('public.' || t) is not null
),
-- NEITHER OF THESE TWO IS AN ALLOWLIST, which is the whole reason they are shaped this
-- way. `col` and `trg` ask the catalog for everything in the schema and let the row below
-- do the filtering, so a check naming a column or a trigger that nobody thought to add to
-- a list up here cannot quietly read false for ever. That is the trap the block above
-- carries, stated as a warning, arriving at two new helpers.
col as (
  select c.relname as tbl, a.attname as name
  from pg_attribute a
  join pg_class c on c.oid = a.attrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and a.attnum > 0 and not a.attisdropped
),
trg as (
  select t.tgname as name, c.relname as tbl
  from pg_trigger t
  join pg_class c on c.oid = t.tgrelid
  join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not t.tgisinternal
),
-- AN INDEX CAN FAIL ON ITS OWN WHERE THE TABLE BESIDE IT CANNOT, which is the
-- only reason this third helper exists. A unique index is refused outright by
-- data that already breaks it, so a file pasted into the SQL editor statement by
-- statement can leave the table committed and the index raised, and `if not
-- exists` does not help: it skips on a name that is taken, never on a duplicate
-- row. Applied through `--single-transaction` the whole file rolls back and the
-- table is missing too, which the block above already catches. Pasted by hand it
-- is the 114 trigger all over again, an object whose absence is invisible from
-- every side. Like `col` and `trg` and unlike `has_table`, it asks the catalog
-- for everything and lets the row do the filtering.
idx as (
  select i.relname as name, t.relname as tbl
  from pg_index x
  join pg_class i on i.oid = x.indexrelid
  join pg_class t on t.oid = x.indrelid
  join pg_namespace n on n.oid = i.relnamespace
  where n.nspname = 'public'
),
check_rows(sort, migration, what, breaks, ok) as (
  values
  -- ---- the two that lose a finished season -------------------------------
  (1, '97_football_gauntlet_mode',
      'ps_football_modes() lists every recordable mode',
      'Dynasty and Full Team seasons are REJECTED on submit. The mode plays, the season vanishes.',
      (select count(*) > 0 from proc where name = 'ps_football_modes')
      and (select count(*) > 0 from con
           where name = 'ps_runs_run_mode_ck' and def like '%ps_football_modes%')),

  (2, '93_football_fullteam_mode',
      'ps_runs accepts a fullteam run',
      'Every Full Team season is refused by the check constraint.',
      (select count(*) > 0 from con where name = 'ps_runs_run_mode_ck')),

  -- ---- the free allowance, which decides who is metered -------------------
  (3, '99_daily_attempts',
      'ps_daily_attempts, the day ledger',
      'No daily limit exists at all. Every mode is unlimited for everybody, free or paid.',
      (select count(*) > 0 from has_table where name = 'ps_daily_attempts')),

  (4, '100_daily_grace_reasons',
      'ps_attempt_grace takes a reason',
      'A granted extra run cannot be recorded with why it was granted.',
      (select count(*) > 0 from proc
       where name = 'ps_attempt_grace' and args like '%,%')),

  (5, '101_dynasty_seasons',
      'ps_day_unit, so Dynasty is metered in SEASONS',
      'Dynasty falls back to one RUN a day: a player gets one season, not three, and the page says so.',
      (select count(*) > 0 from proc where name = 'ps_day_unit')),

  (6, '102_dynasty_rolling_day',
      'ps_dynasty_day, the per account 24 hour clock',
      'The dynasty day resets at a shared midnight, so when you sit down decides your budget.',
      (select count(*) > 0 from has_table where name = 'ps_dynasty_day')),

  (7, '102 ambiguity fix',
      'ps_attempt_spend increments a QUALIFIED column',
      'Every dynasty kickoff throws server side. It is caught and fails open, so the budget never counts down and nothing is reported.',
      (select count(*) > 0 from proc
       where name = 'ps_attempt_spend' and body like '%d.used + 1%')),

  (8, '105_fullteam_daily',
      'the ledger accepts mode = full',
      'Full Team is never metered: a free account plays it without limit and the bundle sells nothing there.',
      (select count(*) > 0 from con
       where name = 'ps_daily_attempts_mode_ck' and def like '%full%')),

  (9, '104_commish_free_clock',
      'commish_free_clock and its functions',
      'The clock FAILS OPEN, so Commissioner is unlimited for free accounts. Seasons given away, none lost.',
      (select count(*) > 0 from has_table where name = 'commish_free_clock')
      and (select count(*) > 0 from proc where name = 'commish_clock_state')
      and (select count(*) > 0 from proc where name = 'commish_is_pro')),

  -- ---- what the money depends on -----------------------------------------
  (10, '101_premium_bundles',
      'premium_unlocks and premium_products()',
      'NOTHING a buyer pays for is recorded or readable. Every purchase is lost.',
      (select count(*) > 0 from has_table where name = 'premium_unlocks')
      and (select count(*) > 0 from proc where name = 'premium_products')),

  (11, '103_runtour_bundle_redeem',
      'runtour_redeem_bundle()',
      'A Run The Bundle buyer never receives their coins or pack in Run The Tour.',
      (select count(*) > 0 from proc where name = 'runtour_redeem_bundle')),

  (12, '103_cloud_saves',
      'ps_saves, a run kept against the account',
      'A run in progress lives only in that browser. Clearing site data loses a dynasty.',
      (select count(*) > 0 from has_table where name = 'ps_saves')),

  -- ---- decoration, and it is on the list so its absence is a row rather than a report ----
  (13, '107_board_pro_and_live',
      'display_pro, dynasty_over and ps_dynasty_end',
      'The leaderboard loses two marks and NOTHING ELSE: no gold on a paid name, no LIVE on a running dynasty. The board is the board it was.',
      (select count(*) > 0 from proc where name = 'ps_dynasty_end')
      and (select count(*) > 0 from proc where name = 'ps_is_pro')),

  (14, '108_dynasty_slot',
      'dynasty_slot, and dynasty_current on the board',
      'The LIVE badge over-counts: an account can wear one on every run it played inside 48 hours, and there are only two slots. Decoration, and it was reported by a player.',
      (select count(*) > 0 from proc
        where name = 'ps_dynasty_tag' and args like '%text%')),

  -- ---- the chain that is not live yet, and the one that fails CLOSED -----
  -- Everything above fails OPEN or loses a mark. Fantasy Challenge refuses, by
  -- design: there is a prize on it, so a week the server has never heard of
  -- takes no entries rather than waving everybody through. Loud rather than
  -- silent, and only testers can reach it while FANTASY_LIVE is false.
  --
  -- IT IS SEVEN FILES AND THEY ARE SEVEN ROWS, because the ways they go missing are
  -- not the same failure at different sizes. One of them refuses every lineup
  -- and says so. Three of them leave a screen that renders perfectly and is
  -- quietly a week behind, or empty, or silent about who is in. A single row
  -- reading "the fantasy layer" would answer NO to all seven and say which of
  -- those is happening about none of them.
  --
  -- The order they are listed in is the order they must be applied in. 110
  -- restates two of 109's functions, 111 and 112 each restate 110's board, and
  -- 113 restates 109's submit, so the LAST file to touch a thing is the one
  -- that wins. `.github/workflows/fantasy-sql.yml` runs all seven in that order
  -- inside one transaction, which is why a half applied chain is not a state
  -- this report expects to meet.
  (15, '109_fantasy_challenge',
      'the weekly challenge can take an entry at all',
      'Fantasy Challenge refuses every lineup. A tester drafts five times and is told the week is not open. Nothing is lost, and nothing can be entered.',
      (select count(*) > 0 from proc where name = 'fantasy_submit')
      and (select count(*) > 0 from proc where name = 'fantasy_standings')
      and (select count(*) = 4 from has_table
            where name in ('fantasy_weeks','fantasy_prices','fantasy_results',
                           'fantasy_entries'))),

  -- Asked of `fantasy_mark_results` and of the column that makes the two clocks
  -- honest, never of `fantasy_board`, which 111 and 112 both restate: its mere
  -- presence says nothing about which of the three wrote it.
  (16, '110_fantasy_live',
      'the board can move while the games are on',
      'The board is correct and frozen: a score lands and nothing writes it, so the screen shows the same standings all afternoon and cannot say when it last moved. A frozen feed and a quiet Sunday are the same picture.',
      (select count(*) > 0 from proc where name = 'fantasy_mark_results')
      and (select count(*) > 0 from col
            where tbl = 'fantasy_weeks' and name = 'results_sig')),

  -- THE SECOND HALF IS THE ONE ORDERING HAZARD IN THE CHAIN. 110 has a copy of
  -- `fantasy_board` with no `games` key in it, so 111 applied BEFORE 110 leaves
  -- the tables and the writer in place above a board that never answers with a
  -- scoreboard. Both halves of that are invisible from the page, which draws the
  -- slate off the pool either way and simply shows no scores.
  (17, '111_nfl_scores',
      'nfl_games, and the board answers with a scoreboard',
      'The live screen draws the sixteen games off the pool and no score ever appears on any of them, for ever. It reads as a Sunday on which nothing has kicked off.',
      (select count(*) > 0 from has_table where name = 'nfl_games')
      and (select count(*) > 0 from proc where name = 'nfl_put_games')
      and (select count(*) > 0 from proc
            where name = 'fantasy_board' and body like '%''games''%')),

  (18, '112_fantasy_entrants',
      'who is in, before the lock',
      'Before the first kickoff the board can say how many have entered and never who. The page falls back to the count, correctly, so nothing looks broken and the screen somebody opens after submitting is emptier than it should be.',
      (select count(*) > 0 from proc where name = 'fantasy_entrants')
      and (select count(*) > 0 from proc
            where name = 'fantasy_board' and body like '%''entrants''%')),

  -- THE LOUDEST ROW HERE AND THE ONLY ONE THAT HAS ALREADY BITTEN. `profiles`
  -- has no `display_name`: an account's name is `username`. Asked of the body
  -- rather than of the function's existence, because 109 declares it too and
  -- the broken read is inside a function that is present, granted and correct
  -- in every other respect.
  (19, '113_fantasy_submit_username',
      'fantasy_submit reads profiles.username',
      'EVERY ENTRY RAISES. Not one lineup can be recorded, and the player is shown a column name under the submit button. Reported once already as "nothing happens when I press submit".',
      (select count(*) > 0 from proc
        where name = 'fantasy_submit' and body like '%p.username%')),

  -- The trigger is asked for separately from the function it calls. They are two
  -- objects and only one of them is `create or replace`, so a database can hold a
  -- perfectly good `fantasy_settle_week` that nothing ever fires.
  (20, '114_fantasy_prizes',
      'the top three are filed, and a reader is told where they came',
      'The week scores and settles nobody. No placement popup for any entrant, no winner recorded, and nothing for the minting script to read. The competition runs and pays no one.',
      (select count(*) > 0 from has_table where name = 'fantasy_prizes')
      and (select count(*) > 0 from proc where name = 'fantasy_settle_week')
      and (select count(*) > 0 from proc where name = 'fantasy_my_result')
      and (select count(*) > 0 from proc where name = 'fantasy_my_wins')
      and (select count(*) > 0 from trg
            where name = 'fantasy_settle_on_scored' and tbl = 'fantasy_weeks')),

  -- Asked of the body, the way 113's row is: 115 restates a function 114 already
  -- declares, so its presence says nothing about which of the two wrote it.
  (21, '115_fantasy_result_when_ready',
      'nobody is told the result until the winner has a code',
      'The result popup opens the moment a week is scored, before the code is made. A winner who looks in that gap is told they won with no code on the sheet, and the sheet only opens by itself once.',
      (select count(*) > 0 from proc
        where name = 'fantasy_my_result' and body like '%promo_state%')),

  -- AND THE ONE THAT LOOKS EXACTLY LIKE A BAD NETWORK DAY. Run The Floor's
  -- board fails soft on purpose, the way every board on this site does: an
  -- unreachable server costs a list and never a run. That is right, and it is
  -- what makes this migration's absence unreportable. Every call in board.js
  -- resolves to null, the screen says the board is not reachable, and it says
  -- that for ever, on every device, while the game plays perfectly. There is
  -- no state in which a player can tell the two apart, so the only way to know
  -- is to ask here.
  --
  -- 108 TWICE IS NOT A TYPO. This migration and 108_dynasty_slot were written
  -- for two different games in the same week and share a number. They touch
  -- nothing in common, so the collision costs nothing but a second look.
  (22, '108_hoops_leaderboard',
      'rtf_runs, and a Run The Floor season can be filed at all',
      'The Run The Floor board never loads, for everybody, for ever, and it is indistinguishable from a network that is down. The game plays, the run records in the career, the badges light, and the one thing missing is the list. Nobody reports it.',
      (select count(*) > 0 from has_table where name = 'rtf_runs')
      and (select count(*) > 0 from proc where name = 'rtf_submit_run')
      and (select count(*) > 0 from proc where name = 'rtf_board_modes')
      -- AND THE VERSION THAT RANKS A RING FIRST. The first cut of 108 ranked
      -- on the regular season alone, and a database holding it plays and
      -- files perfectly while the board puts a champion 98th. record_score
      -- only exists in the version that fixed it.
      and (select count(*) > 0 from col where tbl = 'rtf_runs' and name = 'record_score')),

  -- AND THE SAME SHAPE ONE GAME ALONG, for a game that is now LINKED FROM THE
  -- HOME PAGE, which is what makes this row the one most worth reading. Run The
  -- Diamond's board fails soft exactly as Run The Floor's does: every call in
  -- `baseball/board.js` resolves to null, the screen says the board is not
  -- reachable, and it says it on every device for ever while twelve modes play
  -- perfectly, the career records and every badge lights. There is no state a
  -- player can tell an undeployed migration and a dead network apart from, so
  -- asking here is the only way to know.
  (23, '97_baseball_leaderboard',
      'rtd_runs, and a Run The Diamond season can be filed at all',
      'The Run The Diamond board never loads, for everybody, for ever, and it is indistinguishable from a network that is down. Nobody reports it, because nothing looks broken.',
      (select count(*) > 0 from has_table where name = 'rtd_runs')
      and (select count(*) > 0 from proc where name = 'rtd_submit_run')
      and (select count(*) > 0 from proc where name = 'rtd_claim_run')),

  -- ITS OWN ROW BECAUSE IT IS ITS OWN FAILURE, which is the seven fantasy rows'
  -- argument arriving inside one file. The row above is the board not existing.
  -- This is the board existing and the daily quietly not being a competition:
  -- one partial unique index is the whole of the rule that a browser files one
  -- result per puzzle, so without it the same person can submit the same day
  -- repeatedly and every copy ranks. The board draws, the scores are real, and
  -- the only symptom is a daily leaderboard whose top is one player several
  -- times over. Folded into the row above it would answer NO about the board
  -- when the board is fine.
  (24, '97 daily-once index',
      'rtd_runs_daily_once, so the daily takes one result per browser',
      'The daily is scored and not policed: one browser can file the same puzzle again and again and every attempt ranks. The board renders perfectly and its top is one player repeated.',
      (select count(*) > 0 from idx
        where name = 'rtd_runs_daily_once' and tbl = 'rtd_runs')),

  -- A THIRD ROW, because an early copy of 97 is a board that exists and a daily
  -- that is refused every evening. That copy checked a daily against the UTC
  -- date while the page names it by the Eastern one, so from 8pm Eastern (7pm in
  -- winter) to midnight every daily was refused as backdated. Row 23 answers yes
  -- to that database, because every object it asks for is there. What tells the
  -- two apart is whether the submit reads rtd_board_day(), which only the fixed
  -- copy has, so this asks the function's BODY rather than its existence.
  (25, '97 daily on the Eastern day',
      'rtd_submit_run reads rtd_board_day(), so an evening daily is accepted',
      'Every daily finished between 8pm and midnight Eastern is refused as backdated and never reaches the board. It looks like a quiet evening. Re-run 97, which is safe over an existing copy.',
      (select count(*) > 0 from proc where name = 'rtd_board_day')
      and (select count(*) > 0 from proc
            where name = 'rtd_submit_run' and body like '%rtd_board_day(%')),

  -- RUN THE FLOOR'S OTHER THREE MODES, and the same silence as row 22. Fix
  -- History, Six Passes and Conquest play entirely in the browser, keep their
  -- results on the device, and file to rtf_plays through board.js, which fails
  -- soft. Against a database without 116 every mode plays, every result screen
  -- draws, and the one thing missing is a place and a leaderboard, which reads
  -- exactly like a network that is down. The one-a-day index is in the same
  -- row rather than its own, because 116 creates it in the same file and the
  -- table is new, so nothing already in it can refuse the index.
  (26, '116_hoops_modes',
      'rtf_plays, so Fix History, Six Passes and Conquest have leaderboards',
      'The three new modes play and never reach a board: no place on the result screen and an empty leaderboard, for everybody. It looks like a bad network day.',
      (select count(*) > 0 from has_table where name = 'rtf_plays')
      and (select count(*) > 0 from proc where name = 'rtf_submit_fix')
      and (select count(*) > 0 from proc where name = 'rtf_submit_passes')
      and (select count(*) > 0 from proc where name = 'rtf_submit_conquest')
      and (select count(*) > 0 from proc where name = 'rtf_claim_play')
      and (select count(*) > 0 from idx
            where name = 'rtf_plays_daily_one_idx' and tbl = 'rtf_plays')),

  -- FIX HISTORY AS A TRADE. The page files a trade through rtf_submit_trade,
  -- which 116 does not have, and board.js fails soft, so against a database on
  -- 116 alone every trade plays, the result screen draws, and nothing reaches
  -- the board. The leaderboard itself still reads: board.js asks for the new
  -- columns and falls back without them. So this row is its own rather than a
  -- clause on 26, because 26 answering yes is exactly the state it misses.
  (27, '117_hoops_trade',
      'rtf_submit_trade and the trade columns, so a Fix History trade reaches the board',
      'Fix History plays and no trade is ever filed: no place on the result screen, and today''s board holds only players on a page cached from before the trade finder. It looks like a quiet day.',
      (select count(*) > 0 from proc where name = 'rtf_submit_trade')
      and (select count(*) > 0 from col where tbl = 'rtf_plays' and name = 'fix_ins')
      and (select count(*) > 0 from col where tbl = 'rtf_plays' and name = 'fix_outs')
      and (select count(*) > 0 from col where tbl = 'rtf_plays' and name = 'fix_with')),

  -- FIX HISTORY AS A SEASON of trade windows. Same shape as row 27 one step
  -- on: the page files through rtf_submit_fix_season, which 117 does not have,
  -- and a database on 117 plays every window and files nothing.
  (28, '118_hoops_fix_season',
      'rtf_submit_fix_season and fix_trades, so a season of Fix History trades reaches the board',
      'Fix History plays all four windows and no result is ever filed: no place on the result screen and no row on today''s board. It looks like a quiet day.',
      (select count(*) > 0 from proc where name = 'rtf_submit_fix_season')
      and (select count(*) > 0 from col where tbl = 'rtf_plays' and name = 'fix_trades')),

  -- A MAN RULED OUT CAN BE SWAPPED BEFORE HIS GAME. The page offers the swap
  -- off the injury file and the server decides it off fantasy_out and each
  -- man's kickoff, so without this file the button is there and every press
  -- is refused with a sentence about a missing function. Asked of the columns
  -- and the table through `col`, which asks the catalog for everything,
  -- rather than through `has_table`, which is an allowlist.
  (29, '119_fantasy_swap',
      'fantasy_swap, the out list and each man''s kickoff',
      'An entrant holding a man who is ruled out is offered a swap the server cannot make. Every press is refused, and the man scores nothing.',
      (select count(*) > 0 from proc where name = 'fantasy_swap')
      and (select count(*) > 0 from col where tbl = 'fantasy_out' and name = 'player_id')
      and (select count(*) > 0 from col where tbl = 'fantasy_prices' and name = 'kick')
      and (select count(*) > 0 from col where tbl = 'fantasy_entries' and name = 'swaps')),

  -- THE WINNER GETS 30 DAYS OF PRO, paid by the settle itself. Asked of the
  -- settle's BODY rather than of the grant function existing, because re-running
  -- 114 on its own puts back a settle that pays nobody while the grant function
  -- sits there unused, and that database would answer yes to an existence check.
  (30, '120_fantasy_pro_pass',
      'the winner of the week gets 30 days of Pro the moment the week is final',
      'The week settles and first place is never paid. Every entrant''s result popup waits on a prize that nothing will write, so nobody is told how the week went.',
      (select count(*) > 0 from proc where name = 'fantasy_grant_pass')
      and (select count(*) > 0 from proc
            where name = 'fantasy_settle_week' and body like '%fantasy_grant_pass%')
      and (select count(*) > 0 from proc
            where name = 'fantasy_my_result' and body like '%granted%')
      and (select count(*) > 0 from col where tbl = 'fantasy_prizes' and name = 'pass_until')),

  -- RUN THE DIAMOND PRO. Two halves that fail differently, asked in one row
  -- because neither is any use without the other. Without the constraint every
  -- paid Pro checkout 500s in the webhook and Stripe retries it. Without the
  -- meter the six modes stay unlimited for everybody, because the page fails
  -- open, so nothing is sold at all.
  (31, '121_baseball_pro',
      'rtd_premium is a product the webhook may grant, and the six extra modes are metered once a day',
      'A paid Pro checkout is refused by the table and retried by Stripe until this runs. The daily limit does nothing, so every account plays the extra modes without end.',
      (select count(*) > 0 from con
        where name = 'premium_unlocks_product_ck' and def like '%rtd_premium%')
      and (select count(*) > 0 from has_table where name = 'rtd_mode_plays')
      and (select count(*) > 0 from proc where name = 'rtd_mode_spend')
      and (select count(*) > 0 from proc where name = 'rtd_mode_state')),

  -- THE RELEASE NEWSLETTER. Both of its failures look like a working page: the
  -- profile checkbox removes itself on any error, and the home page email box
  -- answers a server error with a polite "try again". Asked of the table and the
  -- five functions, because a guest signup needs a different one from a tick.
  (32, '121_newsletter',
      'the release newsletter list, the profile checkbox and the home page signup',
      'The newsletter checkbox quietly disappears from every profile, and the home page email box refuses every address with "Something went wrong". Nobody gets on the list.',
      (select count(*) > 0 from col where tbl = 'newsletter_subscribers' and name = 'unsub_token')
      and (select count(*) > 0 from col where tbl = 'newsletter_issues' and name = 'commit_sha')
      and (select count(*) = 5 from proc where name in
            ('newsletter_status','newsletter_set','newsletter_guest_request','newsletter_confirm','newsletter_unsubscribe'))),

  -- THE KEY IS THE RULE. 121 keyed the meter on (user, day), one play a day
  -- across all six modes. 122 widens it to (user, mode, day), one of each.
  (33, '122_baseball_pro_per_mode',
      'a free account gets one play of each extra mode a day, not one in total',
      'The meter keeps 121''s rule: one play a day across all six modes. The page says one of each, so the second mode a player opens is refused with a sheet that says it is still free.',
      (select count(*) > 0 from con
        where name = 'rtd_mode_plays_pkey' and def = 'PRIMARY KEY (user_id, mode, day)')),

  -- RUN THE FLOOR PRO. One object, and its absence is loud only to Stripe: every
  -- paid checkout 500s in the webhook and is retried, and the buyer lands back on
  -- the page to a screen still offering them Pro.
  (34, '123_hoops_pro',
      'rtf_premium is a product the webhook may grant',
      'A paid Run The Floor Pro checkout is refused by the table and retried by Stripe until this runs. The buyer is charged and sees no Pro.',
      (select count(*) > 0 from con
        where name = 'premium_unlocks_product_ck' and def like '%rtf_premium%')),

  -- PERFECT SEASON AND RUN THE BUNDLE YEARLY. Its absence is safe on its own: the
  -- server asks premium_yearly_ready() before it sells a plan, so the store goes on
  -- selling the one-time bundles. What this row is for is the day the switch is on,
  -- when a NO here means the store is still one-time and nobody can say why. The
  -- lifetime guard is asked of the trigger, because the functions can be restated
  -- by a later file and the trigger is the half nobody would think to check. And
  -- the Fantasy prize is asked of its BODY, because re-running 120 on its own puts
  -- back a prize that stacks on a paid plan's end rather than on its own.
  (35, '124_premium_yearly',
      'yearly plans are recorded, and a lifetime row cannot be given an end date',
      'The store keeps selling the one-time bundles even with the yearly switch on. If only 120 was re-run after it, a Fantasy prize won during a paid plan is added to the plan''s end and a refund takes the prize with it.',
      (select count(*) > 0 from has_table where name = 'premium_subscriptions')
      and (select count(*) > 0 from col where tbl = 'premium_unlocks' and name = 'sub_until')
      and (select count(*) > 0 from col where tbl = 'premium_unlocks' and name = 'grant_until')
      and (select count(*) > 0 from proc where name = 'premium_sub_apply')
      and (select count(*) > 0 from proc where name = 'premium_grant_bundle')
      and (select count(*) > 0 from proc where name = 'premium_yearly_ready')
      and (select count(*) > 0 from trg
            where name = 'premium_unlocks_keep_lifetime_trg' and tbl = 'premium_unlocks')
      and (select count(*) > 0 from proc
            where name = 'fantasy_grant_pass' and body like '%grant_until%')),
  -- TWO FOLLOW-UPS TO 124, asked of the BODY and of the function. The cap is asked of
  -- grid_submit_run's body because re-running 85 (or any earlier grid file) on its
  -- own puts back the version that reads the Arcade Card table alone, and that
  -- database would answer yes to an existence check.
  (36, '125_arcade_cap_and_bonus_refund',
      'a bundle''s Arcade year lifts the ranked cap, and a refunded yearly Run The Bundle gives back its bonus',
      'A Run The Bundle buyer is refused their fifth ranked arcade score of the day. And every full refund or chargeback of a yearly plan fails in the webhook and is retried by Stripe until this runs (the plan''s access is still taken back on each try).',
      (select count(*) > 0 from proc
        where name = 'grid_submit_run' and body like '%arcade_card_active%')
      and (select count(*) > 0 from proc where name = 'premium_reclaim_bonus')),

  -- WHAT EACH MAN DID, beside his points on the live board. Display only: the writer
  -- asks for the column before it writes, so a database without this keeps scoring.
  (37, '126_fantasy_results_line',
      'each man''s stat line under his name in a lineup on the live board',
      'The live board shows every man''s points and nothing about how he got them. Nothing is scored wrong.',
      (select count(*) > 0 from col where tbl = 'fantasy_results' and name = 'line')),

  -- RUN THE DIAMOND PROFILES. Its absence is soft by design: the page keeps every
  -- season and every choice in the browser until the server can take them, and
  -- sends them the first time it can. What is lost without it is exactly what this
  -- file exists to stop losing: a cleared browser, a second phone, a private
  -- window, each of which is an empty trophy case with nothing said. The rung is
  -- asked of the function's arguments, because an early copy of 127 had none and
  -- a board then draws every other player's circle at the bottom rung.
  (38, '127_baseball_profiles',
      'a baseball profile and career are kept on the account, not only in the browser',
      'Seasons, badges and the profile circle live only in the browser that played them. Clearing site data or changing phones empties the trophy case.',
      (select count(*) > 0 from has_table where name = 'rtd_profiles')
      and (select count(*) > 0 from has_table where name = 'rtd_career')
      and (select count(*) > 0 from col where tbl = 'rtd_profiles' and name = 'rung')
      and (select count(*) > 0 from proc where name = 'rtd_career_merge')
      and (select count(*) > 0 from proc where name = 'rtd_set_profile' and body like '%p_rung%')),

  -- THE BALLPARK LADDER. 127's constraint lists thirteen parks and the shelf has
  -- twenty seven, so without 128 a park chosen from the new ones is refused by the
  -- server in silence: it works on the device and is gone on the next phone.
  (39, '128_baseball_parks',
      'every ballpark on the shelf can be saved to the account',
      'Choosing a Little League, minor league, seasonal or hidden park works on this device only. The server refuses it and the next device opens on another park.',
      (select count(*) > 0 from con where name = 'rtd_profiles_park_ck' and def like '%sandlot%' and def like '%golden%')),

  -- RUN THE FLOOR PROFILES. Soft by design like 127: the page keeps the jersey,
  -- the arena, the camera and the door choices in the browser until the server
  -- can take them and sends them the first time it can. Without it they follow
  -- nobody to a second phone, and a cleared browser loses them.
  (40, '129_hoops_profiles',
      'a hoops jersey, arena and camera are kept on the account, not only in the browser',
      'The jersey, the chosen arena, the camera and the last club and decade live only in the browser that set them.',
      (select count(*) > 0 from has_table where name = 'rtf_profiles')
      and (select count(*) > 0 from col where tbl = 'rtf_profiles' and name = 'guide_seen')
      and (select count(*) > 0 from proc where name = 'rtf_set_profile')),

  -- THE COLLEGE FANTASY CHALLENGE, a competition of its own with its own tables. Asked
  -- of the tables, the submit, the swap AND the settle trigger, because the trigger is the
  -- one object whose absence is invisible from every side (114's finding): the week plays,
  -- the board draws, and nobody is ever paid.
  (41, '128_cfb_fantasy',
      'the college Fantasy Challenge: the week, the entries, the swap and the prize',
      'The college page drafts and then refuses every lineup. Without the trigger alone, a finished week settles nobody and first place is never paid.',
      (select count(*) > 0 from has_table where name = 'cfb_fantasy_weeks')
      and (select count(*) > 0 from has_table where name = 'cfb_fantasy_entries')
      and (select count(*) > 0 from has_table where name = 'cfb_fantasy_prizes')
      and (select count(*) > 0 from proc where name = 'cfb_fantasy_submit')
      and (select count(*) > 0 from proc where name = 'cfb_fantasy_swap')
      and (select count(*) > 0 from trg where name = 'cfb_fantasy_settle_on_scored')),

  -- RUN THE FLOOR'S CAREER BOARD. It fails soft like every board here: a
  -- career plays to the Hall card and the badges light, and the board says it
  -- is not reachable, which looks exactly like a bad network day.
  (42, '130_hoops_careers',
      'a finished hoops Career goes on the Career board',
      'Every Career plays and retires. The Career board stays empty and the Hall card says the board is not set up.',
      (select count(*) > 0 from has_table where name = 'rtf_careers')
      and (select count(*) > 0 from proc where name = 'rtf_submit_career')
      and (select count(*) > 0 from proc where name = 'rtf_career_score')
      and (select count(*) > 0 from proc where name = 'rtf_claim_career')),

  -- THE ARCADE'S BOARD NAMES. Without it an account with no username is still
  -- filed with no name, and every board prints "Player" for it, so a board of
  -- new sign-ups reads as six copies of one person. Nothing throws.
  (43, '131_arcade_generated_names',
      'an unnamed account gets a generated name on the arcade boards',
      'Unnamed accounts all show as "Player" and cannot find their own row.',
      (select count(*) > 0 from proc where name = 'arcade_generated_name')
      and (select count(*) > 0 from trg where name = 'grid_runs_fill_name')),

  -- SIX PASSES EASY MODE. Without it a normal chain still files, and a chain
  -- solved in easy mode is refused, so it never reaches the board at all.
  (44, '134_hoops_passes_easy',
      'a Six Passes chain played in easy mode is filed with its extra pass',
      'Chains that used easy mode do not reach the Six Passes board.',
      (select count(*) > 0 from proc where name = 'rtf_submit_passes' and args like '%p_easy%')),

  -- SPORTEGORIES CHALLENGES. They rule live either way, so a missing table is
  -- silent: a won challenge scores for the player who made it and is
  -- forgotten, and the next card marks the same answer wrong again.
  (50, '135_sportegories_rulings',
      'a won Sportegories challenge is remembered for every later card',
      'Challenges still rule, but nothing is remembered. The same answer is marked wrong again tomorrow.',
      (select count(*) > 0 from has_table where name = 'sportegories_rulings')
      and (select count(*) > 0 from trg where name = 'sportegories_rulings_keep_admin')),

  -- STUMPIRE CHALLENGES. Without it a challenge is still ruled live, but the
  -- ruling is not remembered, so the same player strikes again the next time
  -- the prompt is dealt.
  (51, '136_stumpire_rulings',
      'a won Stumpire challenge is remembered for the next slate',
      'Challenges still rule, but nothing is remembered. The same answer strikes again next time.',
      (select count(*) > 0 from has_table where name = 'stumpire_rulings')
      and (select count(*) > 0 from trg where name = 'stumpire_rulings_keep_admin')),

  -- PUTT PUTT LIVES ON SERVER TIME. Without it the page falls back to lives kept in
  -- the Tour record, which a cleared browser or a wound clock can refill. Nothing throws.
  (52, '138_putt_lives',
      'Putt Putt Tour lives are kept on the server, on its clock',
      'Lives still work, kept on the device. Clearing site data can refill them.',
      (select count(*) > 0 from col where tbl = 'putt_lives' and name = 'refill_at')
      and (select count(*) > 0 from proc where name = 'putt_lives_state')
      and (select count(*) > 0 from proc where name = 'putt_lives_spend')
      and (select count(*) > 0 from proc where name = 'putt_lives_refill')),

  -- WHAT A RUN THE FLOOR PLAYER WEARS, on the public profile. Soft: the closet
  -- works on the device and on the account's shelf (103) without it; what is
  -- missing is other players' screens drawing him dressed. Re-running 129 after
  -- 139 takes the wider writer away, so this row asks for its argument.
  (53, '139_hoops_wardrobe',
      'what a hoops player wears is on the profile other players read',
      'His closet still works and follows the account. Other players see him in the plain uniform.',
      (select count(*) > 0 from col where tbl = 'rtf_profiles' and name = 'wear_street')
      and (select count(*) > 0 from col where tbl = 'rtf_profiles' and name = 'wear_court')
      and (select count(*) > 0 from proc where name = 'rtf_set_profile' and body like '%p_wear_street%')),

  -- THE PLAYER CARD. Soft, twice over: without it a loadout naming an idle, a
  -- nameplate or a backdrop is refused by 139's narrower check (the page sends
  -- it again without them), and other players see the plain jersey on a board
  -- row instead of the player, and cannot open his card.
  (54, '140_hoops_card',
      'a hoops player card (who he is, his nameplate and backdrop) is on the profile',
      'Board rows show the jersey, not the player, and nobody can open his card. His idle and card items stay on the device.',
      (select count(*) > 0 from col where tbl = 'rtf_profiles' and name = 'player')
      and (select count(*) > 0 from proc where name = 'rtf_player_ok')
      and (select count(*) > 0 from proc where name = 'rtf_set_profile' and body like '%p_player%')),

  -- RUN THE FLOOR'S PAID COINS, shipped dark. Not needed while BUCKETS_ENABLED
  -- is false. Once it is on, a bucket paid for against a database without this
  -- is a webhook answering 500 and Stripe retrying, with the buyer's coins late.
  (55, '141_hoops_wallet',
      'bought Run The Floor coins are kept on the server',
      'Needed before the coin buckets go on sale: a paid bucket cannot be filed, and the page reads no bought coins.',
      (select count(*) > 0 from col where tbl = 'rtf_coin_buys' and name = 'session_id')
      and (select count(*) > 0 from col where tbl = 'rtf_coin_spends' and name = 'key')
      and (select count(*) > 0 from proc where name = 'rtf_coin_buy')
      and (select count(*) > 0 from proc where name = 'rtf_wallet_state')
      and (select count(*) > 0 from proc where name = 'rtf_wallet_spend')),

  -- THE FLOOR PASS AS A PRODUCT, shipped dark. Not needed while
  -- PASS_PAID_ENABLED is false. Once it is on, a paid pass against a database
  -- without it is refused by the product constraint and the webhook answers 500.
  (56, '142_hoops_pass',
      'the Floor Pass premium lane can be granted as a product',
      'Needed before the Floor Pass goes on sale: a paid pass cannot be written to premium_unlocks.',
      (select count(*) > 0 from con where name = 'premium_unlocks_product_ck' and def like '%rtf_pass%')),

  -- 103's ps_save_put raised "column reference slot is ambiguous" on every call,
  -- so row 12 read yes over a shelf nothing could write to. Asked of the BODY,
  -- because the broken function and the fixed one have the same name.
  (57, '143_ps_save_put_fix',
      'ps_save_put can actually write a save',
      'NO run is kept against the account in ANY game. Every save is in one browser only.',
      (select count(*) > 0 from proc where name = 'ps_save_put' and body like '%ps_saves_pkey%')),

  -- 101 wrote a read-own policy and no grant, so every browser read was refused
  -- with 42501 and row 10 still read yes. Asked of the table's ACL rather than
  -- with has_table_privilege(), which RAISES on a missing table or role and would
  -- take this whole report down, the thing the header says nothing here may do.
  -- PUBLIC (grantee 0) counts too, since authenticated is a member of it.
  (58, '144_premium_unlocks_grant',
      'authenticated has SELECT on premium_unlocks',
      'Receipts read empty and Run The Tour never delivers a bundle buyer''s packs. Postgres logs 42501 all day.',
      (select count(*) > 0
       from pg_class c
       join pg_namespace n on n.oid = c.relnamespace
       cross join lateral aclexplode(c.relacl) a
       where n.nspname = 'public' and c.relname = 'premium_unlocks'
         and a.privilege_type = 'SELECT'
         and (a.grantee = 0
              or a.grantee = (select oid from pg_roles where rolname = 'authenticated')))),

  -- NINE PUTT PUTT LIVES, EACH ON ITS OWN CLOCK. Without it the page reads the
  -- 138 answer as a heart a life and one clock for them all. Nothing throws.
  (59, '146_putt_lives_nine',
      'Putt Putt lives are three hearts of three, each life back 24 hours after it went',
      'Lives still work on 138: three a heart, and none come back until all are gone.',
      (select count(*) > 0 from col where tbl = 'putt_lives' and name = 'back_at')
      and (select count(*) > 0 from proc where name = 'putt_lives_state' and body like '%back_at%')),
  -- PUTT PUTT LIVES FOR SALE (nine for $4.99, three for $2.99), shipped dark.
  -- Without it a paid session 500s in the webhook and Stripe retries until it runs.
  (60, '149_putt_lives_buy',
      'Bought Putt Putt lives are filed once a checkout session and handed back on the server',
      'A paid lives checkout is charged and the webhook fails until this runs.',
      (select count(*) > 0 from col where tbl = 'putt_lives_buys' and name = 'given')
      and (select count(*) > 0 from proc where name = 'putt_lives_buy')
      -- and the webhook may call it: without this a paid buy 500s with "permission denied"
      and (not exists (select 1 from pg_roles where rolname = 'service_role')
           or has_function_privilege('service_role', 'public.putt_lives_buy(text, uuid, int)', 'execute'))),
  -- SPARE LIVES FILL THE HEARTS. Without it a signed in player's spares are never
  -- spent: they wait as +N and come out only from the out of lives sheet. Nothing throws.
  (61, '150_putt_lives_spares',
      'A Putt Putt spare life fills a heart on the server, once a spare',
      'Spares do not fill the hearts. They wait until the player is out of lives.',
      (select count(*) > 0 from col where tbl = 'putt_lives_spares' and name = 'spare_id')
      and (select count(*) > 0 from proc where name = 'putt_lives_spare')),
  -- PUTT PUTT LIVES OVER THE MAX. Without it the checkout cannot read `extra`
  -- and answers 503 to every lives buy, so nothing is sold it could not deliver.
  (62, '151_putt_lives_extra',
      'Bought Putt Putt lives can go over the max, and are lost first',
      'Every Putt Putt lives checkout answers try again, and nothing sells.',
      (select count(*) > 0 from col where tbl = 'putt_lives' and name = 'extra')
      and (select count(*) > 0 from proc where name = 'putt_lives_spend' and body like '%extra%')),
  -- A REFUNDED LIVES BUY TAKES ITS LIVES BACK. Without it the webhook 500s on that refund
  -- and Stripe retries for three days; nothing else is touched.
  (63, '152_putt_lives_refund',
      'A refunded or charged-back Putt Putt lives buy takes its lives back, once',
      'A lives refund is retried by Stripe and the lives stay until this runs.',
      (select count(*) > 0 from col where tbl = 'putt_lives_buys' and name = 'reclaimed')
      and (select count(*) > 0 from proc where name = 'putt_lives_reclaim')
      and (not exists (select 1 from pg_roles where rolname = 'service_role')
           or has_function_privilege('service_role', 'public.putt_lives_reclaim(text)', 'execute'))),
  -- SHUT THE DOOR'S DAILY, signed in. Without it the outing plays and finishes
  -- and the submit is refused: no streak, no board row, nothing said.
  (64, '153_shut_the_door',
      'Shut The Door keeps a signed in daily outing, the doors shut streak and the day''s board',
      'A signed in daily is played and never recorded. The streak and the board stay empty.',
      (select count(*) > 0 from has_table where name = 'shutdoor_outings')
      and (select count(*) > 0 from has_table where name = 'shutdoor_streaks')
      and (select count(*) > 0 from proc where name = 'shutdoor_submit')
      and (select count(*) > 0 from proc where name = 'shutdoor_board')
      and (select count(*) > 0 from proc where name = 'shutdoor_my_stats')),
  -- THE PUTT PUTT DAILY HOLE BOARD. Without it the Daily Hole plays and pays, and the
  -- round is never posted: the board stays empty and nothing is said.
  (65, '148_putt_daily_board',
      'A signed in player''s first Daily Hole round of the day posts to the Putt Putt board',
      'The Daily Hole board is empty for everybody. Rounds play and pay, and none is posted.',
      (select count(*) > 0 from has_table where name = 'putt_daily')
      and (select count(*) > 0 from proc where name = 'putt_daily_submit')
      and (select count(*) > 0 from proc where name = 'putt_daily_board')),
  -- THE DYNASTY WAIT ENDS WHEN IT SAYS. Asked of the body, because 154 restates a
  -- function 105 already created and the name alone reads yes on either.
  (66, '154_dynasty_day_end_lapsed',
      'a Dynasty wait that has run out is never started again',
      'A free player whose countdown reaches zero can be locked out for another 24 hours by reopening their finished season.',
      (select count(*) > 0 from proc
        where name = 'ps_attempt_day_end' and body like '%v_lapsed%')),
  -- REWARDED VIDEOS. Asked of arcade_spend_game's body too, because re-running 91
  -- after 158 puts back a cap that ignores the ad plays.
  (67, '158_ad_rewards',
      'A watched video pays a Putt Putt life or an arcade play, three a day, testers only until the switch',
      'The watch-a-video button gets no code and pays nothing. An arcade play paid by a video is refused by the game.',
      (select count(*) > 0 from has_table where name = 'ad_rewards')
      and (select count(*) > 0 from proc where name = 'ad_reward_issue')
      and (select count(*) > 0 from proc where name = 'ad_reward_claim')
      and (select count(*) > 0 from proc
            where name = 'arcade_spend_game' and body like '%arcade_game_cap%')),
  -- THE DYNASTY BOARD READS ITS OWN TABLE. Without it the board still works, and every
  -- read scans the whole dynasty history: the Disk IO outage of 2026-11-12.
  (68, '168_dynasty_board_table',
      'the Dynasty board reads one row per dynasty, kept by a trigger',
      'Nothing looks wrong. Every Dynasty board read scans every dynasty season, and enough of them run the database out of its Disk IO budget.',
      (select count(*) > 0 from has_table where name = 'ps_dynasty_best')
      and (select count(*) > 0 from proc where name = 'ps_dynasty_best_refresh')),
  -- SHUT THE DOOR PRO. Two halves, and either missing is quiet: without the product the
  -- webhook 500s on every paid checkout (Stripe retries, nobody gets Pro), and without the
  -- gate (160 re-run after 181 puts PRO_LIVE back to false) a paid row opens nothing.
  (69, '181_shut_the_door_pro',
      'a Shut The Door Pro row is a product the webhook may grant, and the gate honours it',
      'A paid Shut The Door Pro checkout is refused by the table and retried by Stripe, or it lands and the archive, the extra Survivor runs and Diamond stay locked. Run 181 (again).',
      (select count(*) > 0 from con
        where name = 'premium_unlocks_product_ck' and def like '%std_premium%')
      and (select count(*) > 0 from proc
            where name = 'shutdoor_is_pro' and body like '%PRO_LIVE constant boolean := true%')),

  -- THE NFL PLAYOFFS (weeks 19 to 22 and 100). A round's captain is his own row,
  -- '<id>@C', so without 194 a lineup can name one man twice and score him 2.5x.
  (70, '194_fantasy_captain_once',
      'a playoff lineup cannot name its captain twice',
      'A round lineup can hold a man as captain and again in his own slot, and he scores two and a half times. Run 194 before the Wild Card board opens.',
      (select count(*) > 0 from proc where name = 'fantasy_captain_once')
      and (select count(*) > 0 from trg
            where name = 'fantasy_entries_captain_once' and tbl = 'fantasy_entries')),

  -- Asked of the grant's BODY: re-running 124 or 120 on its own puts back a grant
  -- that pays the whole playoffs 30 days of Pro, and the page promises a year.
  (71, '195_fantasy_playoff_bundle',
      'the whole playoffs winner gets a year of Run The Bundle',
      'The whole playoffs winner is paid 30 days of Pro, not the year of Run The Bundle the page promises. Run 195 (again) before the Super Bowl settles.',
      (select count(*) > 0 from proc
        where name = 'fantasy_grant_pass' and body like '%arcade_card_year%'))
)
-- The summary has to come LAST, and a UNION can only be ordered by an output
-- column, so the sort key is carried through a subquery rather than sorted on
-- the migration name. Ordering by the name alone put the summary first, where
-- it reads as a heading.
select migration, what, deployed, if_missing from (
  select 1 as block, sort,
         migration,
         what,
         case when ok then 'yes' else 'NO' end as deployed,
         case when ok then '' else breaks end as if_missing
  from check_rows
  union all
  select 2, 0,
         '',
         '',
         case when (select bool_and(ok) from check_rows)
              then 'ALL PRESENT' else 'SOMETHING IS MISSING' end,
         case when (select bool_and(ok) from check_rows) then 'safe to be live'
              else (select string_agg(migration, ', ' order by sort)
                    from check_rows where not ok) || ' need running' end
) z
order by block, sort;
