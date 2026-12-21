# 4th and What: the rules a change must keep

The why behind each rule is in the knowledge base, `games/4th-and-what/` (start at
`4th-and-what-overview.md`). The site rules in the root `CLAUDE.md` apply too.

- **Unlisted until launch.** No link, nav entry, home page tile, sitemap entry or newsletter
  listing, and the page stays noindexed with no ad tag. `node 4th-and-what/check-posture.mjs`.
  Launching is one deliberate commit that flips `INDEXED` and `LINKED` in that file.
- **The sim is pure and deterministic.** `engine.js`, `formations.js`, `config.js` and `rng.js`
  read no clock, no DOM and no `Math.random`, and decide with `+ - * /` and `sqrt` only (no
  `Math.pow`, `exp`, `sin`; `atan2` only turns a velocity into the picture's heading). Same seed, same play,
  same result on every device.
- **Players run exactly what was drawn.** The engine may decide when the QB throws, never where a
  receiver goes. The route and concept libraries (`routes.js`) only make drawn points.
- **The layout is the owner's template** (2026-10-31): Play, Studio, Learn, Playbooks, Test vs
  Defense, Print, on turf. Since 2026-11-14 (the launch plan, Phase 3) the top bar is Play, Daily and
  Coach; Coach is a hub of the five tools, and inside a tool a row under the top bar goes to the others.
  Signed in with saved plays, Call it's Yours card opens your playbook; a snap of one counts in its stats. The page opens on Home (the owner, 2026-11-01): the 4TH & WHAT banner over hundreds of plays rotating, which is the way into the daily: a card in its bottom right corner says the day's down, spot, teams and clock (the owner, 2026-11-06), never what really happened, then Go For It first (the owner, 2026-11-16: it starts or resumes a run), the Two-Minute Drill and "Head to Head" (each a full row under it, 2026-12-10), "Stop the Push", "Draw a play", "Playbook Builder" and "Daily Defense", then the site footer. **Play is the video game** (the owner, 2026-10-31): 4th and what? (since 2026-11-06 the owner's mockup: a night stadium, the field strip to spot the ball, a tile picks the distance, Play now goes), Call it (since 2026-11-13: the defense lines up and shows its look, three cards and Draw your own), snap it in the 3D stadium, then the result card (Run it back, Save play, Save card, Watch the film). Keep Play a game first. The Studio (since 2026-11-06, the owner's mockup) is the same night stadium: the play's setup in the command deck (formation, name, tag, star, save, level and hash), a searchable library, the tools above the glowing field (the owner, 2026-11-06), and one dock under it for field view, Save to playbook, Test vs Defense and Run play. The snap plays in the 3D stadium (`live3d.js`, the owner 2026-11-19: "Build it") on `FAW_LIVE.run`'s clock, so captions, sound, the measurement and the card are the same; a browser without WebGL gets the pixel stadium (`play.js`). It only draws the engine's frames. Its camera is All-22 (the owner, 2026-11-25: "I like the wider view better... that can see the full play develop"): high behind the offense, far enough back that all 22 men stay in the picture from the snap to the whistle (`ACROSS` yards of width on any screen), with no lean-ins. Near the goal line (the owner, 2026-12-10: "raise the goal line camera to show the end zone") it tilts up toward `GOAL.tilt` from their 30 and eases its aim back, in full by their 15, so the top of the picture stops `GOAL.past` yards beyond the end line: the end zone, not the stands. The width does not change. Its Coach view (stage 3, a toggle on the stage: on for a drawn play, off for a card, kept per kind in `faw_coach`) lays the routes, the reads and the coverage on the field; the coverage only fades in after the snap, never before (the look is the shell, never the call). Watch the film (stage 4, the owner's "Build it") replays the snap in the same stadium with its own clock (play, pause, scrub, half speed by default), a higher camera (`FILM`), every man's path drawn behind him and the ball's arc; it fires no game events. Its Breakdown link, and a browser without WebGL, open the 2D breakdown (`game.js`). The share video draws in its own world (`build('clip')`), so the film can open while it records. Share sends a video of the snap (`clip.js`, the owner 2026-11-06): it is recorded behind the result card, so the tap can hand the phone the file, and a browser that cannot record shares the line alone. Teams, team codes and player
  tracking are the next build, with their own SQL.
- **The daily is one real NFL 4th down a day** (the owner, 2026-11-01). `daily.js` picks it from
  `data/fourths.json` (built by `build/fourths.mjs` from nflverse play-by-play, CC-BY 4.0, credited
  on the page) on the Eastern day, the same for everybody. Every fact on its card is a field of
  that row; never type one by hand. Its intro is a big moment (the owner, 2026-11-06): the night
  stadium, the scoreboard, the down, the stakes, the ball on a strip of field, a glowing gold button. Make the call opens Call it (since 2026-11-13) with the day's look and the day's hand, the same for everybody; Draw your own is a card. The streak shows for everybody: the server's when signed in, else the device's days in a row (`streakOf`). The first snap is the day's, against the day's seed; every
  snap after it is practice and never posted. Save play stays on the card. The server is
  `supabase/162_fourth_and_what_daily.sql` (one row a player a day, the first post stands). Rebuild
  the data after a season and bump `fourths.json`'s `?v=` in `daily.js`. Never reshuffle the order
  once it is live: the day's play would change under people mid-streak.
- **Daily Defense is the engine's answer** (the owner, 2026-11-01: "It shows you a play and you
  pick what defense you think covers it the best"). `trivia.js`: one play a day from the concept
  pool at a distance from `data/defense.json` (built by `build/trivia.mjs`: only days with one or
  two clearly best calls). Your pick locks; then the play is snapped 100 times against each call
  with the day's seeds, and the fewest first downs given up is the best call. Never type an
  answer by hand. Never reorder live days. Kept on the device, no server.
- **Levels: High School, College, NFL** (the owner, 2026-11-01). `config.js` `LEVELS`: each is a
  patch on the NFL tuning (speeds, the QB's arm and accuracy, how fast the defense reads and
  closes, hands, tackling) plus its real hash marks. `SC.level` and `SC.hash` pick it; the engine
  plays it and `res.level` says which. Play has a Level and Hash picker (the level is kept on the
  device); a playbook has a level that Run it and Test use. A play's NFL numbers stay in `stats`,
  the others in `statsBy[level]` (`B.statsOf`). The daily 4th down and Daily Defense are always the
  NFL from the middle. The NFL patch is empty: never retune the NFL through a level. High school
  and college are sensible ranges, not exact data; say so in copy that quotes them.
- **The look is the snap** (the owner, 2026-11-13: play cards and a pre-snap read). The snap's seed is
  fixed before the snap (`FAW_FLOW.pending()`), and Call it and the draw screen show
  `FAW_ENGINE.look()` with it: the defense lined up and its shell, never the call or the blitz. The
  coverage is the first roll, the defense aligns to show it (`config.js` `shell`: two deep for cover 2,
  one deep for 1 and 3, nobody deep for 0), and a `shell.disguise` share of snaps shows another and
  rotates after the snap. The label is the men standing deep: a defense with one safety (short
  yardage, a heavy set) shows one deep whatever the shell, so the read can change with the card. The disguise and the hand (`calls.js` `deal`) each roll on their own stream
  off the seed, so they never move the play's dice. A run, a quick pass and a shot, never a run from
  Empty, a sneak only at 1 or 2.
- **Go For It is the main mode** (the owner, 2026-11-13). `goforit.js`: a run of 4th downs at the NFL
  from the middle, each through Call it with the run's own seed. Convert and go again from the spot,
  the distance by `LADDER` (how many converted); a touchdown restarts from your own 25; a stop is a
  new possession from your own 35; an interception costs `PICK` (2) stops. `STOPS` (3) stops end the run (the plan said one; measured, one
  stop ended 58% of runs on the first snap). The run and its next seed are kept on the device, so a
  reload resumes the same down against the same look. The best run is kept on the device too.
  **Today's run** (Phase 2): snap k of the day's run is seeded from the Eastern day and k (`dailySeed`), the
  same for everybody; the first run of the day that ends is posted (`supabase/169`, the first post
  stands) and the board shows on the card. Practice (any down, spot, level and hash) is the second button. A player's very first Go For It snap
  gets `calls.js` `FIRST` (QB Sneak, Mesh, Drive since 2026-11-26: the plan said two thirds or better
  at 4th and 1; measured at 1000 snaps, 78%, 70% and 72%, the comment there has the rest); the hand,
  never the snap.
- **Stop the Push** (the owner, 2026-12-05: "build it as shown", the redrawn mockup). You are the
  defense against the push at 4th and 1. Three beats, as the mockup: set your front (Shoot the A-gaps,
  Get low, Over the top), time the snap (the cadence plays, a hard count can draw you off, early is
  offside and their first down), hold the line (tap Drive!; your taps of the last half second push
  back against their surge), then the card (stops in a row, best, get off, why). A stop lines them up
  again; a conversion ends the streak. `push.js` is the rules, pure and seeded like the engine (no
  clock, no DOM, no `Math.random`): the look (a push, or the QB going over, told by the QB up on his
  toes), the count, the get off grades and the pile. `pushview.js` only feeds it time and taps.
  `live3d.js` `push()` draws it in its own world (`build('push')`) from push.js's `LINEUP` (the real
  push from the owner's top-down photos: tight splits, a tight end and a wing, the QB under center,
  three backs) with the camera high and near top down behind your defense (the owner, 2026-12-04:
  "the players look too jumbled"); without WebGL a flat top-down picture draws the same spots. Every
  number on it is push.js's. **Today's push** (v2, 2026-12-10): push k of the day's first streak is
  `push.js` `dailySeed(day, k)` on the Eastern day, the same for everybody; the first streak of the day
  that ends is today's, and every streak after it is practice with fresh seeds. The card's step says
  `Stop the Push · Today` or `· Practice`. Leaving a push of today's after Line up counts as their
  first down. Kept on the device (`faw_push`: the best, today's streak, the one in progress); no SQL,
  no board. Share on the card sends `push.js` `shareText` (the day or Practice and the streak, never
  the looks), share kind `push`. The Home card's sub line shows today's streak and the best once there
  is one. `test/push.test.mjs` holds the tune: a retune moves its bands on purpose. Events `push_open`
  and `push_end` (with `daily`).
- **The Two-Minute Drill** (the owner, 2026-12-10: "Yes 2 minute drill", on the mockup; the same day: "at
  the end of the drive, you should be able to go back and review every play and save them in one swoop or
  individually"). One drive against the clock: down 4, 1:47 left, your own 25, two timeouts, only a
  touchdown wins. `drive.js` is the rules, pure and seeded like `goforit.js` (no clock, no DOM, no
  `Math.random`), every number in its `CFG`: every down goes through Call it at its real down and distance
  (the normal hand; the engine's defense calls by down), first downs at 10 (`res.next`). The game clock is
  in tenths and burns the engine's own play time (`res.tEnd`); a tackle in bounds or a sack keeps it
  running, so `HURRY` seconds come off before the next snap with a card (the no huddle) and `HUDDLE` with
  your own play; out of bounds, an incompletion, a spike, a timeout and a score stop it. Spike it costs a
  down and `SPIKE` seconds (not on 4th down); two timeouts. A missed 4th down, a pick, a fumble, a safety or
  0:00 ends it; a runoff that takes the last of the clock means no snap. Win and the next drive is the next
  `LEVELS` row (less time, a bigger deficit, a longer field, fewer timeouts); lose and it starts over. Snap
  k is seeded from the drive's seed and k; the drive, every snap's play and seed, is kept on the device
  (`faw_drive`, the last finished one `faw_drive_last`, the best run of drives `faw_drive_best`), so a
  reload on `#drive` resumes the same look and the card can replay and save every snap. The snap plays in
  the stadium with the game clock running (`watch3d`'s `tick` and `stamp` hooks); without WebGL, the pixel
  stadium. The card: yards, snaps, clock used, every snap as a row (Film replays it from its seed, Save is
  the result card's Save play, signed out the sign in wall), Save all (one playbook, each play once, none
  already in it), Next drive, Watch the film, Share the drive. Its Call it draws the look in 3D (the owner, 2026-12-10: "yes"): `live3d.js` `lineup` in its own
  world, the snap's own first frame (the look, never the call), the offense only once a card is picked, at a
  height fixed by the width; without WebGL, the flat field. The teams are Them and You, never a real
  code. `test/drive.test.mjs` holds the clock rules and the tune (a first drive wins about a quarter with
  sensible calls). Events `drive_start` and `drive_end`.
- **Head to Head** (the owner, 2026-12-10: "build it as shown", the shootout mockup; "you pick a
  defensive play and your friend draws an offense play to try to beat it", "1 play back and forth
  (let's say from the 10), until someone gets a stop"). A shootout between two phones by link: the ball
  on the 10, 4th and goal, the NFL from the middle, a touchdown or nothing. Each round both sides snap
  once, on the same seed (`roundSeed`); who defends first alternates by round. The defender picks one
  of the seven calls (or Surprise me) and Show it or Disguise it (`engine.js` `opt.shell` forces the
  look; it moves no dice, `test/engine.test.mjs` proves it). The friend sees the look (shell and box),
  never the call, and draws in the Studio or picks a card; Test it first runs against every call,
  never the sent one alone. The side that scores when the other is stopped wins. `h2h.js` is the
  rules, pure: the link carries the seed, the names, the calls and the plays (the call lightly
  masked), and every result is replayed by the engine from them; a result in the link is never
  believed. No server, no account, no SQL: matches are kept on the device (`faw_h2h`) by id.
  `h2hview.js` is the screens; the link is `?h2h=`. Events `hth_send` and `hth_open` (no digits:
  `game_events` names are letters and underscores).
- **Your record and the moments** (the launch plan, Phase 2). `profile.js`, on the device (`faw_profile`):
  snaps, conversions, the longest 4th down converted, the best run, the signature play, and eight
  football moments, each earned once and read straight off the engine's result. No currencies, no pay
  to win, nothing locked behind them.
- **The launch events** (the owner, 2026-11-14: "use the Supabase table"). `events.js` batches a few
  named events (open, snap, run_start, run_end, share, save, daily_open, coach_open, push_open, push_end, drive_start, drive_end, hth_send, hth_open) to
  `/api/faw/e` (`functions/api/faw/e.js`, under /api so the game's folder keeps no Function), which keeps only `functions/_faw/events.js`'s
  whitelist and writes the shared `game_events` (supabase/170) through 171's capped `faw_events_add`.
  A row carries a device id, never anything personal. Each event also goes to the site's GA4 as `faw_<name>` (2026-11-16, from runthe.gg only; the
  tag and the consent defaults are the site's block in `index.html`, the same as every game's). It only sends from runthe.gg (never a preview, a
  dev server or a check). `faw_round_report` (171) gives the launch targets. A new event or prop goes in
  the whitelist in the same commit, or the collector drops it. The game's rows keep 120 days: every batch trims up to 200 older
  ones (`supabase/173`), so no cron job is needed.
- **The feel** (the owner, 2026-11-13: sound on by default, with mute). `feel.js` makes every sound with
  Web Audio (nothing to download) and starts on the Snap it tap; `faw_sound` keeps the choice. The 3D
  picture zooms and slides to follow the ball (`play.js`, `ui.zoom`), never past an edge. A spot within
  a yard of the sticks hides its caption for the measurement. The stamp's margin is the engine's spot
  against the line to gain (`A.marginText`). Presentation only: nothing here touches the sim.
- **Only Move moves a player** (the owner, 2026-10-31). No other tool, and no long press, ever
  changes where a man lines up.
- **A run is what was drawn** (the owner, 2026-11-01: "i ran a run play and the play didn't
  take place"). With Run, a drag from any player gives him the ball and the drag is his path; no
  QB tap first. The ball changes hands where the QB meets him (the mesh), or is pitched when the
  path takes him away. The carrier runs the path to its end, then the open field. Runs have their
  own tackle numbers (`runBroken`, `drive`) so they gain like real runs.
- **Count the box** (the owner, 2026-11-16: "make the read decide"). A run is blocked by count
  (`engine.js`, run blocking): the line and the drawn blocks take the box, and men over the count
  are free hitters. Every man in a run concept has a drawn block (`routes.js` `runBlocks`, not the
  sneak). Call it's hint reads the run card's box and the distance (`calls.js` `HINT`), and
  `test/calls.test.mjs` holds each hint to the card it names: a retune that breaks one rewrites it.
  **The surge** (the owner, 2026-11-26: "build the short yardage surge for 4th and 1"): on a run at
  `surge.at` (2) yards to go or fewer, not the sneak, the line drives held down linemen back, its
  blocks lose less, and a tackle near the line carries the back forward (`config.js` `surge`). The
  free hitter still comes free; he just meets a pile that is moving. Only short yardage: a base down
  carry spread must not move.
- **Every route is an option; the reads are the order he looks** (the owner, 2026-11-26: "you can put
  the first, 2nd, 3rd read but that doesn't mean the QB will always throw it to the 1st read").
  `res.options` is the reads (`play.targets`, up to three) then every other route runner. The QB looks
  at one at a time and throws to him when he is open and the throw is worth it (`value`: the catch's
  own chance, less for a catch short of the sticks, nothing `read.yac` yards short); he moves on when
  the route is done or the look runs out. With every look taken, or when the pocket goes, he throws
  to the best option if it is worth it, else to the last read if that ball is catchable (`read.dump`),
  else he is sacked (`sackShare`) or, on 4th down, throws it up to his best option (a throwaway loses
  the ball as surely). A pass can be sacked: never always dump it off. `throwInfo.look` and
  `throwInfo.board` (every option's separation at the throw) feed the Coach view and the card's options row.
- **Every number in copy comes from the engine** (the distance, the yards, the spot, the pocket
  time). Write the sentence without the number otherwise.
- **A retune is three things:** the change in `config.js`, `node 4th-and-what/build/tune.mjs 300`,
  and the new rates in the vault's `4th-and-what-formulas.md`. The engine test holds the rates
  within a band of real 4th down conversion. The targets are the NFL's, measured (the owner,
  2026-11-26: "retune to the real rates"): `build/real-rates.mjs` reads nflverse play by play, and
  `TARGET` in `tune.mjs` and the engine test is what it printed. Never type a target by hand.
- **Playbooks need a Run The Games account** (the owner's call, 2026-10-30). They live in the
  shared cloud saves (`ps_saves`, game `fourth_and_what`: slot `index` and one `b-<id>` a book),
  with a local copy for speed. No new table. A snap's stats are not an edit (2026-11-16): a snap of a saved play
  goes through `store.putStats` (on the device now, the book row at most once a minute, on page hide
  and at a run's end, never the index row); only a real edit uses `store.put`. `assets/cloudsave.js` signs in through the arcade's
  `RTG_AUTH`; it is shared by five games, so a change to it bumps its `?v=` on every page.
- **A name typed by hand is never changed.** Rules rename only plays whose name was never edited
  (`nameEdited`). Concepts beat single route words; the most exact route rule wins.
- **Any down, distance, spot, level and hash** in Play. 4th and 5 on the opponent's 40, the NFL, the
  middle of the field stays the default.
- **Test it forces each call** (`run(..., { call })`), still rolling the call first so the dice
  after it fall the same way. Results are stored per distance and flagged when the play changes.
- **Always dark** (the owner, 2026-11-06: "make the whole game dark"). No light theme and no theme
  button; the page ignores the suite's shared `runthegrid_theme` and never writes it.
- **No guide opens by itself.** How it works is behind the `?` button.
- **PXHD is borrowed, not copied** (`/setlist/pxhd.js`). Do not edit it from here; a change it
  needs goes to the agent that owns it.
- **Sibling scripts carry `?v=`**: bump it and run `node scripts/check-cachebust.mjs --update`.
- Never edit another game's files from here.
