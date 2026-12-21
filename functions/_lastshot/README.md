# Last Shot (live)

One possession. You are the coach. It starts in a timeout: draw a play, set when it goes (Go at,
on the clipboard: the handler holds till then), Run It, and your five run exactly what you drew
with 22.0 on the clock, down 1. Score in the last 4.9 to win. Score earlier and they get the ball
back, and a short cutaway shows their shot. A first visit finds a starter play already drawn (a
pin-down with O5 rolling after it, Go at 6.0, the Pin-down starter) with Run It pulsing; Clear gives a blank clipboard. Runs have a 2x toggle and
synthesized sound (`sound.js`, mute remembered); dead time plays at 4x.

**The run gets the room.** While a play runs and its card is up, the clipboard's rows and the mode
bars step aside (`.app.running`); the top bar and the scoreboard stay. The court's camera
(`court2d.js`) frames every body, the ball and the rim, as big as the stage allows (never smaller than
the whole court fit unless a man out past the sideline needs it, at most 2.2 times it), easing after
the action but never letting a man's ring off the side of the picture; with reduced motion it holds
one frame for the whole run. Past half court the floor goes on, mirrored. The clipboard never uses
it. **The card docks** after the ball has played out (a made winner holds GAME WINNER over the court
first): small, at the bottom, no veil, with the verdict, the score, the reason and the first row
(Run it again or Next level first). More opens the rest (anything a card marks `xtra`); Less,
Escape or a tap beside it docks it again. The Daily's filed card on a later visit opens whole.
Every control is at least 44 by 44 CSS px (check-browser walks home, the clipboard and a card).
**Undo and Clear** (2026-12-10): Clear takes the steps off and keeps the floor the coach set; with
no steps left it puts the spots back on the set. Undo right after brings back what Clear took, and
puts a dragged starting spot back. A dragged spot never lands on a teammate (`board.js MIN_APART`),
and defenders bunched at the tip are set apart before the first frame (`defense.js settle`).
Escape closes the sheet on top (Plays, Test it, How it works), and any screen change closes them all.

## The run view (the tactics board)

The play is drawn by `court2d.js` (2026-11-19, Phase 1 of the owner's "hybrid"; Phase 2, the 3D
shot cam, takes the release to the finish on a capable device, see below). A crisp top-down court: light maple boards toward the basket, the lane painted
navy, the LS centre logo and the wordmark behind each baseline (`courtArt`, shared with the 3D
floor), glossy number discs (the defense marked X) with shoulders, arms to where the pose has the
hands, a facing pointer and a stride bob on soft shadows (home navy and gold, away red), the ball
handler's ring breathing, short motion trails, a tail on the ball in the air, a ring off the hands at
the catch and at a screen's contact, swish rings on a make, the room lit gold round the edges for a
winner and dimmed for a losing miss, and confetti on a winner. Over it, the coaching layer, every piece read off the sim:

- the coach's routes, faint as drawn, glowing as each runner covers them (worked out once a run
  from the frames: each runner's routes in order, projected), screen bars that light when set, and
  pass lines where the ball actually went
- at a screen, the cutter's own man's path (the defender whose `m` was the cutter just before
  `result.screens[i].t`) in red, with a chip for `result.scheme`: FOUGHT OVER, WENT UNDER, SWITCHED,
  ZONE SITS
- from the pass to the shooter, a ring as wide as his space to the closest defender, that becomes
  the shot event's own `open` at the release, coloured on the sim's thresholds (6, 4, 2 ft)
- at the decision moment (`result.read`), a ring on every scoring option in the colour of how open
  the read saw him (green open, amber a hand up, red covered) with his option number, and a line
  from the man with the ball to the one he went to, chipped `READ: O5 OPEN` (`READ: O1 SHOOTS`
  when he kept it). Playback slows there.
- at the release, a read chip: the shot caption's word and its make chance (`HAND UP · 40%`, the
  same numbers as the readout)

## The options and the read (2026-11-26)

The owner: "the game should know when someone is open to shoot", every play has more than one
scoring option, and the man who shoots is the open one, depending on what the defense does.

**The options** (`reads.js` `optionsOf`, pure): every man who ends the play where he can catch and
score, the drawn Shoot first as option 1, the rest ranked by design value (his open make rate for
the zone, what the points are worth in this game, how the play frees him). A label a coach would
say: `wing three off the pin-down`, `roll to the rim`, `spot-up, weak side`, `pull-up three`. A
play with no action (nobody but the man with the ball moves) has only his shot, so a one tap
shot stays one. The clipboard shows them on one line by the frames (`1 O2 · 2 O5 · 3 O3`), a tap
opens the full list over the foot of the clipboard (Escape or a run shuts it), and a numbered
badge sits where each one ends, orange for option 1. It follows the drawing.

**The read** (`sim.js` `readNow`): at the throw of the last pass, or the drawn shooter's own
release when no pass is drawn, the man with the ball looks ahead. For each option a copy of the
possession runs on with the ball going there, to the release, and the read takes that shot's
quality: so how open a man is comes from the real closeouts, every defender's own speed and lag,
a screen or switch still holding him, the help. Its value is the make chance times what the make
wins (their answer and overtime in, `winOf`), less the lane's risk (`laneRisk`, the same risk the
throw rolls). He keeps the call while it is at least `readStay` (0.9) of the best look and goes
to the best when the defense took it away; his man shoots on the catch. The look ahead draws
nothing and never touches the run, so a seed is still the same run anywhere (the Daily, Beat my
play). `result.read` carries every option's openness, make chance, risk and value, the pick and
why (`call`, `open`, `best`); a read off the call adds a caption (`They fought over. O2 covered.
O5 open.`) and leads the reason (`O2 was covered. O1 found O5.`). The word for the man he went past
is his ring's (`reads.js lookOf`, 2026-12-10): covered under 2 ft, a hand up under 4, late when he
could only get it off at the bail-out mark, and past 4 ft he was open and the other man was simply
the better look (`O2 open. O5 the better look.`). What the defense did on a screen is only said
when a screen was used. A man whose last job is a screen nobody used is not an option (he gets no
pass the coach did not draw) until a cut uses it or he moves after it.

**The coach's read order** (2026-12-10). The open options list has an up and a down button on every
line (44 by 44, nothing to drag) and Game order to put it back. The order is `play.reads`, a list
of player ids, so it saves wherever the play does: the free play, a level's kept play, a playbook,
the Daily's filed play (`daily.js cleanPlay`) and a Beat my play link (`r`, the player numbers,
only when the play has one). With an order the options are numbered in it, and the read is a
progression (`reads.js choose`): the man with the ball takes the first one whose value is at
least `readOrderStay` (0.75) of the best look. So the order matters, and a covered first read is
passed up. The run says how far down he went: the caption (`O5 covered. O2 was the second read.`),
the board's chip (`2ND READ: O2 OPEN`) and the reason. `result.read` carries `order` and `rank`.
A play with no `reads`, or with the game's own order, runs exactly as before: an old save, link or
Daily is untouched. The order is part of `playKey` and not of `shapeKey`, so a reordered starter is
still a starter in the Ladder. Clear drops it.

**The defense's answer** (tuned so the feel stays in `targets.test.mjs`): a cutter trailing his
man by `tagGap` draws a tag from the nearest helper (never off the SG or the screener), the low
man tags a roll before the pass, a second defender at the rim takes `crowdShare` off a finish,
and the 3-2's left wing sits a step nearer the elbow. The Pin-down starter rolls O5 after the pin
so it has a real second option: going under it is O2, over the top it is O5, a switch goes
either way. Its old shape still counts as a starter in the Ladder.

**The film room** (`film.js`, 2026-12-10). Every result card with a run behind it has one coaching
line under the reason: what the defense did and what beats it (`They switched it. A slip beats a
switch. Roll the screener to the rim.`). It is picked from the result alone (`how`, `shot`, `scheme`,
`screens`): the clock or the pass first (no shot, a heave, a lost pass, a make too early, a two
down 3), then the scheme, and a screen scheme only when a screen was used. `test/film.test.mjs`
holds every claim against the sim, each zone's soft spots included (measured, a spot-up at each
place). On a phone under 720 px tall it waits behind More.

Chips stay on the stage, clear of the caption and the readout, and clear of each other. Reduced
motion: one fixed box, no trails, no bob, a still confetti scatter. The floor is one texture built
while the coach draws (`warm()`); lines, routes and glows are paths (a glow is a wide faint stroke
under a thin one, never a shadow blur); discs, the ball and chips are sprites made once. Nothing
from Run The Floor's rig (`/hoops/baller.js`) is loaded any more; hoops still has it.

**The run view switch.** `run-view.js` is the one switch: `RUN_VIEW` names the renderer, and every
renderer gives `draw`, `drawAnswer`, `camStart(frames, { res, play })`, `redraw` and `view`.
`client.js` (timing, captions, the bleed, the banner, the card) does not change. `RUN_VIEW` is
`hybrid` since Phase 2; `board` is the tactics board alone.

## The 3D shot cam (Phase 2)

The hybrid (`shotcam.js`, 2026-11-22, rebuilt 2026-12-10 for the owner's "still a very retro look")
keeps the board for the play. `LEAD` game seconds before the release (the gather) the picture
dissolves to a 3D camera on a canvas of its own, laid over the court. It opens straight down on the
board's own framing and cranes down behind the shooter, so the cut is one move. The angle is picked
by the shot and the run's seed (same run, same look): a jumper opens over the shoulder, a finish at
the rim on a slash camera off the wing; in flight it stays, or cuts to the baseline corner or above
the glass (`anglesOf` in `shotcam3d.js`). A camera picks the side that sees the shooter clear of the
other nine, and goes up over two men on him. The first half second at the rim runs slow (longer and
slower for a buzzer beater). A made winner pulls back wide, or on a jumper goes to the hero, low,
with him in the top half over the card. The answer cutaway and anything after the span go back to
the board.

The scene is `shotcam3d.js`: an arena with two tiers of stands and an instanced crowd (it stands on
a make and bounces on a winner, with camera flashes), an LED ribbon, light banks and haze, the glossy
maple floor with the board's own paint (`courtArt` in `court2d.js`), the hoop with a net that
stretches on a make and sways on a miss, a game clock over the glass (the page's clock, followed the
moment it changes) with the red light at 0.0, the coach's routes, passes, screen bars and the open
space ring drawn on the floor as a telestrator (`planRun`, the board's own read), and the read chip
(`HAND UP · 40%`). The chip never sits on the shooter: under his feet if the band has room, else
beside him, else over his head; from above the glass or the baseline corner it docks top left. A man
under the lens with only his head in the picture steps out of it (never the shooter).

**The replay.** After a made winner a Replay button sits at the top right of the stage. A tap plays
the shot again, slower, from an angle the live run did not use. Never by itself.

**The ear** (`run-view.js`). Every renderer is wrapped with one that hears the frames go by and asks
`sound.js` (synthesized, one per page, one mute) for the crowd under the play (rising as the clock
runs down), a sneaker when a man plants, the pass and the catch, the dribble. The make, the miss, the
roar, the groan and the horn stay `client.js`'s.

**Nothing is invented.** Every body stands, faces and strides where the sim's frame has him. The
ball is the sim's own shot path and height (`fr.b[2]`, the arc over the line from the hands, riding
up that line to the rim), then plays out by `ballAfter` in `court2d.js`, the same path the board
draws. Make, miss, the rim rattle, the winner and the answer are all the result's.

**The players** are stylized figures built from primitives in `figures3d.js` (torso and jersey with
the number front and back, shorts, head, arms, legs), home navy and gold, away red, with procedural
poses: the shooter's jumper (the gather and the rise in the 3D since 2026-12-10, then the release,
follow through and landing), the contesting defender's close out with the hand up (as high as his
distance to the shooter allows: a man 8 ft off is a late, low reach, so a wide open shot never looks
contested), the sim's
run, slide, screen and catch codes, and an idle sway. **A real model replaces that one file**:
`build()` would clone a rigged GLB and `pose()` drive its bones from the same inputs. Nothing else
knows about limbs.

**When it runs.** The gate (asked once a page): WebGL2 on a real GPU (SwiftShader, llvmpipe and
other software renderers count as weak), `navigator.deviceMemory` at least 4 where it is reported,
`hardwareConcurrency` at least 4, and never with prefers-reduced-motion (asked again every run).
Otherwise the board draws the whole run. three.js is Shut The Door's vendored copy, imported by URL
(`/shut-the-door/3d/vendor/three-0.170.0/three.module.min.js`, about 690 KB, 170 KB gzipped, kept a
year by `_headers`), never a module of this bundle. `warm()` waits till the stage is on screen (the
clipboard), then in idle time fetches it, builds the scene a piece at a time, compiles every shader
and draws once, so the first cut does not hitch. Not ready by the release: the board keeps that
run. **The watchdog**: under 40 fps over the first half second after the cut, the run drops back to
the board (after two such runs the page stops trying); a lost context or a throw does the same.
Timing is the board's to the frame: the 3D only draws the frames `client.js` already asks for.

`window.__shotCam` says what happened (state, why, runs shown, dropped, the measured fps, the chip's
box). `window.__shotCamOpts = { software: true }` lets a software renderer through, for headless
checks; `{ off: true }` keeps the board.

## Start from a play, and Save this play

**Plays** on the clipboard opens a sheet of eight starters (`starters.js`: Pin-down, Floppy, Horns
Twist, Spain pick and roll, and since 2026-12-10 Elevator, Stagger, Veer and Curl), each with its
note and a small diagram. **Every starter has two men who really get the shot**: over 200 seeds the
less common shooter takes 15% or more (`test/starters.test.mjs`), and who it is follows the defense
the way the note says (Floppy: a switch and O3 slips; Horns Twist: fight over and O4 is alone at the
high post; Spain: the back screener pops for three). Each set is named the way a coach calls it (`elevator`, `stagger`, `curl to the rim`, the Spain big's `roll off the back screen`). Floppy, Horns Twist and Spain were redrawn for
that; their old shapes still count as starters in the Ladder (`LEGACY_STARTERS`). A tap puts its spots, steps
and Go at on the clipboard, in free play, the Daily (practice and the scored shot) and Draw yours,
but not in a Ladder level (below). A clipboard with steps asks "Replace your play?" inline first.
Undo right after puts the old play back. A starter's spots replace the day's set; the day's seed
is left alone.

Every result card but a playbook's has **Save this play**: the run's play goes into the first
playbook (or a new "My plays"), named from the coach's terminology, with its situation when it is
not the game's (clock, down, handler), and the run counted in its stats as edit mode counts one.
The button then reads "Saved · Open", which opens the play; a run saves once. Signed out it reads
"Sign in to save", and a tap goes to the Arcade's sign in (no popup).

## The Ladder

Line 3 of home's practice plan. 24 levels in four chapters (Down 1, Down 2, Zones, Down 3), each a situation
with its own clock, score, starting set and sometimes a defense the scout already told you about
("Scout: 2-3 zone", shown on the tile and above the clipboard, and the X's set up that way). A
level opens once the one before it is won; 1-1 is always open. Three stars a level: win, win with
a good look (the make chance, not the feet: the release chip's "Open look" is feet), and let it go
late. The result card lands the stars one at a time with the rules as a checklist, says New best,
and offers Next level, Run it again and Back to Ladder. Winning 4-6, the last level, adds one line:
"You cleared the Ladder." Three stars gets a party. Down 2 and down 3 bring overtime (a coin flip), which gets its own OVERTIME beat.

**A level runs only your own play** (the owner, 2026-11-23). In the playtest the unedited Pin-down
starter won 1-1 to 1-5 with no drawing, so a new player was never pushed to draw. In a level the
Plays sheet shows no starters ("No starters in the Ladder. Draw your own play."), and a play with a
starter's exact shape (`starters.js isStarter`, by `playKey`: spots, routes, Go at) keeps Run It
off with the hint "Make it yours. Change the starter or draw your own." One edit (a spot, a route,
the Go at) makes it the player's own, and it runs. A play kept for a level from before stays, and
waits for that one edit if it is a starter. Free play, the Daily, Beat my play and playbooks run
starters as before. No level's reference play (`test/levels.test.mjs`, `check-ladder.mjs`) is a
starter, and both assert it, so the ladder stays winnable.
Progress is `last_shot_ladder` in localStorage (best stars and a play per level with when it was
kept, the Daily's filed days, cleaned on read so garbage never breaks the page). Signed in, it is
also in the shared cloud saves, game `last_shot`, slot `ladder`: on load the two merge (per level the
best stars, the newer play; the days' union), and a change writes the cloud at most once per 30 s and
on page hide. A stale write is merged and sent again. Signed out it stays local.

## The Daily Last Shot

Line 2 of home's practice plan, an index card beside Play: "Daily Last Shot #N", today's title ("Down 2. 14 seconds. Horns."), the clock
to the next one (midnight Eastern). One situation a day for everybody (`daily.js`), on the Arcade
Lab's daily service as the external game `last-shot` (flag `arcade_last_shot`):
`/api/arcade/last-shot/today|start|run|leaderboard`. The clipboard has the day's spots, clock and
score and no scout. Practice (the Run It button) is random seeds, unlimited, never posted. Take
your shot asks "One shot. Ready?" inline, then the run is FILED FIRST and played after: the server
runs the play itself, and only then does the court show it, so a run that does not file has shown
nothing and the play stays with one line saying why. The card: the stars, the score text, "Today
they played: X", "#3 of 41 today", the top ten with you, the streak ("3 day streak · Best 5": consecutive Eastern days with a
filed shot, kept with the ladder and synced with it; no notifications), Share (`Last Shot #N`, the
squares, the score text, the game's link: no spoiler) and Beat my play. A second visit shows the
filed card; practice stays open. No gems on any Last Shot screen (the
server still pays them; the Arcade Lab stays tester only). Local state is `last_shot_daily` (`daily-ui.js`). `#daily` opens
it straight away (the Lab links there).

## Beat my play

Every result card but a playbook's has Beat my play: a link, `/last-shot#beat=<code>`
(`challenge.js`), with the run's situation, seed, play and the level's scout scheme. Opening one
shows "Their play: WON · 2 stars · 64% look", worked out from their play, never the link. Watch
their play runs it on its seed; Draw yours opens their spot blank, and Run It always uses their seed
and scheme. The card says You beat it or They still have it. A bad link says "That link didn't
work." Leaving clears the hash (`beat-ui.js`).

**It is live (the launch PR, 2026-11-18).** The page and its browser modules are plain static
files in `last-shot/` at the site root (`index.html` and `m/<name>.js`), served by Pages to anybody,
signed in or not, with no Function and no database. `build/pages.mjs` writes them from the sources
here, with the same BUILD as `pages.js`; never edit the folder by hand. A static file costs no
Function invocation, so a visit costs none until the player's first events (the free plan counts
100,000 a day, and a Function counts even when its answer is cached). Only two routes are Functions:
`functions/last-shot/e.js` (POST, the events) and `functions/last-shot/report.js`, both through
`route.js`. A route file wins for its own path only, so everything else under `/last-shot/` is an
asset. There is no root `_routes.json`: Pages builds one from `functions/`, and a hand written one
would decide every Function on the site. `_headers` keeps `/last-shot/m/*` a year (immutable; every
import carries `?b=BUILD`) and revalidates the page. `/last-shot` redirects to `/last-shot/` (Pages,
308). The source stays under `functions/`, which `_redirects` 404s. The page is indexable: a canonical
(`https://runthe.gg/last-shot/`), a description, the share card (og and twitter, the image at
`/assets/last-shot-og_1200x630.png`, built from the game's own court) and VideoGame JSON-LD, and it
is in `sitemap.xml`. The share lines link `https://runthe.gg/last-shot/`. Guests' events count by
their device id (`gate.js PUBLIC_EVENTS`). **The report stays admins only**: GET
`/last-shot/report` answers a row in `stumpire_testers` with role admin, and everybody else gets the
site's 404 page, exactly as Stumpire answers them. A path with no file under `/last-shot/` is Pages'
own 404 (the same `404.html`, status 404).
Not yet on the home page or the newsletter list (`check-posture.mjs` LINKED, a change of its own),
and no ad tag (ADS; `ads.js` says what turns on). The Daily needs the Lab flag `arcade_last_shot`
on public, or a guest's home has no Daily card (a 404 hides it).

**The notes are in the vault** (`sellybros711/runthe-gg-kb`): `games/last-shot/last-shot-overview.md`
starts there, with the rules, the sim, the shot quality formula and the defensive schemes. How the
gate worked while it was a tester game is `platform/platform-tester-gate.md`.

## My Playbooks

Home is a practice plan on the clipboard, four numbered lines in a fixed order for every player:
**Play** (line 1, the biggest, Start here for a new player), the Daily, the Ladder, and **My Playbooks**
(needs a Run The Games account). How it works is a sticky note on the sheet. A playbook play is drawn as a **storyboard**: Next frame opens a frame where everyone
ended, earlier frames show faintly, Play frame runs just that frame. Frames are presentation only:
the sim never reads them. Plays are named from the coach's terminology, tested against every
defense (switch, fight over, go under, and the 2-3, 1-3-1, 3-2 and match-up zones), and printed as
frames side by side.
Storage is the shared cloud saves (`/assets/cloudsave.js`, game `last_shot`), no new table.

## The tester round's events

`analytics.js` queues first party gameplay events (open, run, result and the moments between) and
posts them to `POST /last-shot/e` (`events.js`, behind the tester gate; `report.js` counts them at
`/last-shot/report`). No cookie of its own, nothing third party. A row carries the account and a
random device id the page keeps in `last_shot_device`.

**No events from the EU, the UK or Switzerland** (the owner, 2026-11-23). Guests there must consent
first, and the site has no consent banner, so for now they send none. Once a page load, before the
first send and before any device id exists, the page asks `GET /last-shot/e`, which answers
`{ on: true | false }` (no-store) by Cloudflare's `request.cf.country`. Off is the site's own GA4
consent region list (`events.js NO_EVENTS`, the EEA plus GB and CH; `test/events.test.mjs` holds it
equal to `404.html`'s). Off: the queue is dropped, no device id is made, a kept `last_shot_device`
(and `last_shot_seen`) is deleted, and the page stays silent. A probe that fails sends nothing that
page either. The server drops a batch from those countries too. The probe answers only a caller who
may post; anybody else gets the 404. No country at all (local dev, tests) counts as allowed; the dev
server fakes one with `?cc=DE`. This holds until a consent banner exists. 4th and What's own events
path (`functions/_faw`) is not covered by this.

Under a browser driver the page sends nothing, not even the probe, unless a check sets
`window.__lastShotAnalytics`.

## Where things are

| | |
|---|---|
| `scenario.js` | the one scenario object: score, clock, rosters, every tuning number. Start here |
| `playbook.js` | the play format, the order rule, screen names, what makes a play illegal |
| `sim.js` | the possession as a pure fixed-step sim (60 Hz, no DOM, no Math.random) |
| `motion.js`, `defense.js`, `shot.js` | how bodies move; man to man and the three screen schemes; shot quality (with the deep three: free to 3 ft past the arc, then the `deepFeet`/`deepShare` table in `scenario.js`, a heave from half court about 2%) |
| `reads.js` | the scoring options a drawing makes, the coach's read order, the lane risk, the read's choice and its words |
| `film.js` | the film room: one coaching line a run, from the result |
| `board.js` | the clipboard: Move, Screen, Pass, Shoot, Undo, Clear, Run It (pointer events) |
| `run-view.js`, `court2d.js`, `view.js` | the renderer switch and the frame tween; the live court (the tactics board and its coaching layer); feet to pixels, shared with the clipboard |
| `nav.js` | the phone's Back: one history entry per step into the game, out only from home; a tap beside a sheet closes it |
| `client.js`, `share.js`, `sound.js` | home, the page flow (the hold, the run, the answer cutaway), the result and the share line; the sounds |
| `starters.js` | the eight starter plays behind Plays (and the first run's play), and the old shapes that still count |
| `levels.js`, `ladder-ui.js` | the ladder's levels, sets and star rules; its storage, unlocks and screen |
| `daily.js`, `daily-ui.js` | the Daily's situation, score and replay (server and page); the API calls, the home card, the result card and board |
| `challenge.js`, `beat-ui.js` | Beat my play links (format, decode, result); the Challenge screen and the share |
| `cards.js` | the result card pieces shared by the level, daily and challenge cards |
| `book.js`, `book-ui.js` | playbooks: the model, the store (local first, cloud behind), the file; the screens |
| `names.js` | the terminology: names from the set and the actions, in the coach's words |
| `testit.js` | Test it: every defense, forced after the roll, the same every time |
| `diagram.js`, `export.js` | a play drawn the way a coach prints it; every print and export option |
| `web/play.html` -> `last-shot/`, `pages.js` | the static page and modules at the site root, and the same bytes as one bundle for the tests, both built by `build/pages.mjs` |
| `route.js`, `gate.js`, `db-supabase.js` | the two Function routes (`functions/last-shot/e.js`, `report.js`); the events and the admins only report (pure); the database calls |
| `check-posture.mjs` | live: indexable, in the sitemap, the folder in step, only the two routes are Functions, the report admins only, the same 404 as Stumpire |
| `analytics.js`, `events.js`, `report.js` | the events: the page's queue and probe; the route's cleaning and the country rule; the report |

## Scripts

```
node functions/_lastshot/build/pages.mjs          after editing web/play.html or any browser module (writes last-shot/ and pages.js)
node functions/_lastshot/build/dev-server.mjs     local play at /last-shot/ from the static folder (?as=nobody for a guest, ?cc=DE for a blocked country), the Daily in memory
node --test functions/_lastshot/test/*.test.mjs   the folder in step, the routes beside Stumpire's, the events, the sim, the three test plays
node functions/_lastshot/check-posture.mjs
node functions/_lastshot/test/check-browser.mjs   a whole play on a phone in Chromium
node functions/_lastshot/test/check-playbook.mjs  the storyboard and My Playbooks, phone and desktop, cloud in memory
node functions/_lastshot/test/check-ladder.mjs    the Ladder: unlocks, stars, plays kept, scout, no starter as is, down 2 and 3, overtime, garbage, the account's copy
node functions/_lastshot/test/check-daily.mjs     the Daily against the Lab's real handler in memory (test/fake-arcade.mjs)
node functions/_lastshot/test/check-beat.mjs      Beat my play links: watch, beat it or not, round trips, garbage, the hash
node functions/_lastshot/test/check-starters.mjs  Plays (the starters, replace, undo, a level's scout) and Save this play
node functions/_lastshot/test/check-analytics.mjs the round's events: every name, the beacon on hide, the probe (off sends nothing), inert under automation
node functions/_lastshot/test/check-shotcam.mjs   the 3D shot cam: the cut in the span only, the timing, the fallbacks, the watchdog
node functions/_lastshot/test/check-phone.mjs     360x640 and 390x844: the court 250 px in every mode, loading, the options line, the cards, storage blocked, Back, a phone on its side (SHOTS=dir)
```

The seed for any result is behind **Seed** on the result screen. The same seed and the same play
always give the same result.
