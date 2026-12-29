# Run The Course (unlisted)

A golf course tycoon you play as a character on the property. You take over a run-down 3-hole
municipal course: mow the greens at dawn, check groups in at the counter, send them off tee 1, and
stand on a floor pad to spend cash. Golfers are simulated shot by shot on the holes. This is phase 1:
one playable shift, grey box. The whole game it grows into is in the knowledge base.

**Unlisted until launch** (the owner, 2026-11-25): a plain public folder at `runthe.gg/course`, no
tester gate, noindexed, linked from nowhere, off the home page and the newsletter list.
`check-posture.mjs` holds that. Launching is one deliberate commit that flips two flags in that file.

**The notes are in the vault** (`sellybros711/runthe-gg-kb`): start at `games/course/course-overview.md`.

## How it is built

| | |
|---|---|
| `config.js` | every number the game plays (shift, golfers, economy, stars, the shot model). Start here. Nothing else holds a tuning number |
| `map.js` | the property, laid out for 18 holes from day one: holes 1 to 6 open, 7 to 18 as locked plots, the back nine in the east field |
| `rng.js` | the seeded generator and the only maths the sim may use (`+ - * /` and `sqrt`, a summed-uniform normal, headings from a table) |
| `shot.js` | the shot model, and `playRounds()`: N rounds for a skill on a course with nobody there |
| `sim.js` | the simulation: one state object on a fixed tick, a command queue, the route graph, the watchdog, the economy, `replay()`, the goal line |
| `bot.js` | a player who only follows the goal line. The headless script, the tests and the browser check drive shifts with it |
| `render.js` | the renderer. three.js lives behind this one file: one static mesh, instanced golfers, no allocation in `draw()` |
| `grown.js` | what only a grown course has (the late builds, the ladders, the cart paths' ends), handed the renderer's tools by name. `render.js` fetches it after the start, or straight away for a course that needs it |
| `look.js` | the look pass: light and surface effects, each behind a switch; six of them ship on ("The look pass", below) |
| `crew.js` | the staff at work, for the renderer: where each hire goes, what they ride and hold. The sim says who is at a job, for which group or green and how far through (`crewWork`); this only draws it, on the sim's clock. Its head comment says what is true and what is only for the eye. An arm out, two hands carrying and a wave are baked frames of the people's sheets, and what is held goes where the hand is in them (`HANDS`). With all eighteen open there are two beverage carts and still one driver on the books. `test/crew.test.mjs` holds it |
| `guests.js` | the golfers using what the player built (2026-12-24), handed crew.js's walkers and hands: buyers at the shop's racks, pupils with their teacher, swings on the range, putts, chips, drinks at the 19th Hole, a car a group in the lot. A golfer is drawn away from their group only before the sim has it at the gate, between the counter and the tee (`teeIn` is the soonest the sim could send them), or once it has gone home. Its head comment says what is the sim's and what is only for the eye. `test/guests.test.mjs` holds it, on the stand-in renderer in `test/stage.mjs` |
| `art/people/`, `tools/bake-people.mjs` | the people, as picture sheets: one a head of hair under a kind of hat, 40 frames by 8 facings. The tool opens Run The Tour in a headless browser on a dev machine and draws its golfer, posed in memory (golf/ is never changed or served here). `node course/tools/bake-people.mjs [sheet]`, then bump `PEOPLE_V` in `render.js` |
| `land.js` | the land, for the renderer: rolling ground (`H(x, y)`, level shelves under tees, greens, pads and ponds), the painted rough, crisp turf (fairways, greens, sand, water, paths) and natural trees, bushes and rocks. Drawing only: the sim plays on its flat plan |
| `models/`, `build/models.mjs` | the art: four packs of Kenney's CC0 models (trees, cars, buildings, golf pieces), and the script that packs them from the kits. The game starts on coded shapes and swaps to the models when they land |
| `vendor/`, `build/three.mjs` | three.js 0.180.0 with what the game never uses left out: 525 KB at the start, not 720. A course file that uses a new `THREE.` name fails `test/vendor.test.mjs` until the script is run again |
| `*.js.min.js`, `build/min.mjs` | what a player downloads: a small copy of each script, made by the tool. Never edited by hand ("What is served", below) |
| `fonts/` | Lilita One and Nunito, each in two files split by `unicode-range` (index.html): `-start` has every character the game prints, `-more` the accents, fetched only if one shows. Nunito holds weights 700 to 900. Cut with fontTools from Google's latin files: a lighter weight or a new symbol needs a new cut |
| `art/front/` | the home screen's two pictures, a phone's and a wide screen's, as lossless WebP (a page loads one) |
| `input.js` | one thumb: drag for a joystick, tap to travel, WASD |
| `store.js` | where a course is kept: the device first, the account when signed in, a guest's shifts claimed on sign in |
| `sw.js`, `installed.js` | the installed app: offline, and how a new version arrives (below) |
| `analytics.js` | first party events to `/api/course/e`, off in the EU, the UK and Switzerland, inert under a browser driver |
| `main.js`, `index.html` | the loop, the HUD, the results card, the pages and their tab bar, the debug tools (`?debug`) |
| `functions/_course/`, `functions/api/course/[[path]].js` | the save route: who is asking, the replay, the database, the events |
| `supabase/187_course.sql`, `203_course_adopt.sql` | the course on the server. Only the service role reads or writes it |

## The shape of the game (agreed with the owner, 2026-11-25)

- **A day has four parts:** dawn (get the course ready), open (serve), close (the day's card), and
  **after hours** (no golfers and no clock: walk the property and spend, then end the day).
- **One pad a place.** Standing on a place's pad opens its card: build it, level what it holds, hire
  who runs it. Buying is a command from the card, and only from that pad. `economy.places`.
- **A basic job always has somebody** (2026-12-24, `economy.training.raw`). A new course starts with three people In training (the front desk,
  the first tee, the greens). Every station's building brings its own (`fill`, `newcomer`), and so does a station somebody leaves. In training is
  `crew[role].raw`; `runs(S, role)` is somebody who has the job in hand. Standing in a ring takes the job over at the player's own speed, and the
  line asks for that only when groups pile up (`raw.help`, `goalOf`). A hire works slower than the player (`staffSpeed`, `staffDelayS`).
- **An ad finds somebody better:** they start Trained and can go further. `raw.pot` is the ceiling on the people you start with, and `recruit.kinds`
  keeps the people on one list different.
- **Skilled jobs stand empty until you fill them.** The shop sells nothing without a Shop Attendant (`shopBy`, `economy.shop`). There are no lessons without
  a teacher (`pro`, `TEACH`): pupils are golfers of the day's sheet (`takeLessons`), and a poor golfer's pupils say so in their reviews.
  `lessonDeal` and `shopDeal` are what a card says before anybody is put there. `lessonsNow` and `shopNow` are for the picture, read only.
- **A clerk from before 2026-12-24 does both the desk and the shop** (`crew.clerk.both`, `toJobs`, marked by `rules`).
- **The first week's goal follows the tee sheet** (`economy.goal.week`), then the usual day.
- **The picture follows them** (`crew.js`, `guests.js`, through `setHelpers`). The racks are out in front only while somebody runs the shop, and the buyers are the groups in `shopNow`.
  They stand where `map.racks` says, and you walk round them (`racksOut` in sim.js, `test/racks.test.mjs`). A picture of somebody in a job wears what the course draws that job in (`wearOf` in render.js).
- **The bank is under the purse all day** (2026-12-25, `purse` in main.js): the purse is today against today's goal, the bank is everything you have. When the purse reads what you have to spend, the bank goes.
  The pupils are the golfers in `lessonsNow`, before their round where there is time and after it if not.
- The whole structure, its chapters and the build order are in the vault: `games/course/course-structure.md`.
- **The day's result has the whole screen** (2026-12-24, `#results`): the clubhouse behind it as the evening comes down, the day, its
  cash and one lesson on the front, everything else under The whole day, and Spend and Next day by the thumb. It closes by a choice only.
- **The shell** (2026-12-24, main.js PAGES). The one button on the play screen opens Your course, a page. A tab bar moves between
  Course, Build, Staff, Records and You, and is on the home screen too. It is never over the day or a place's card, no page opens by
  itself, and the day waits under every one. A person (from Staff) and the parts of You push in from the right and go back by the
  chevron, a swipe from the left edge, Escape or the browser's back: one step in the history for each page open.
- **Traffic wears the greens** (2026-12-22, `economy.turf`). Every golfer who holes out takes points off that green, and
  more past `rest` golfers a day. The greenskeeper cuts so many greens each dawn, the worst first, and mends one at a
  time by day. The Mower Shed is a finer cut, Irrigation a share less wear, the Maintenance Barn more greens a dawn and
  bigger mends. The cards read where the greens would settle from `greensAt`; the day card reads `result.greens`.
  **Shaggy greens cost** (2026-12-23): reviews (`rateGreens`), prestige (`prestige.greens`), and the next day some groups
  with a time do not show up (`shyOf`, `S.shy`), judged on how the greens closed last night (`S.word`).
- **Training is three steps** (2026-12-22, `economy.training`): `S.staff[role]` is 1 Trained, 2 Skilled, 3 Expert (In training is 1 with `crew[role].raw`). A save
  from the ten levels, or with a Marshal, is brought over once by `toSteps` (the page in `migrateCourse`, the server in
  `toCourse`), marked by `rules`, with the change paid back and `news` for the first morning.
- **Carts are a real fleet** (2026-12-22). The barn holds `golfers.fleet` carts and `upgrades.cart_barn.carts` more a
  level. A group rides only if enough are in when it checks in (`g.nc`, `S.cartsOut`), and hands them back at the shop.
  Riders clear the course sooner, so `sheetPlan` puts tee times closer together and more of them fit. The barn's card
  reads its numbers from `cartsAt`. The yard shows the carts that are in.
- **Busy or grand** (2026-12-22, `economy.prestige`). At a dear fee (`price.steps` `grand`) golfers pay `prestigeOf` on top,
  times how quiet the day is (`quietAt`, golfers over a green). Stars, looks, the Clubhouse, built up holes, the Lounge
  and the Championship Tees make prestige. At a cheap fee golfers `spend` more once they are here (food, practice, carts, the
  shop), so a course built for volume does best cheap and one built for prestige does best dear (2026-12-23).
- **Places built in steps** (`places.*.steps`): Food, Practice and the Tournament Grounds are one pad and one card each;
  every step is a pad in `economy.pads` with its own building on the land (`map.pads`, `map.late`). A job sits at one of
  them (`staff.*.at`). What a golfer spends there is `eachSpends`.
- **A hole has three steps** (`economy.holeSteps`): longer, harder (`trapsOf` is the sand the renderer draws and the shot
  model plays), then a green with a floor. A save from before (ten levels, more ladders, bent holes) comes over once in
  `toPlaces`; `bringForward` runs every such step, on the page and the server.
- **Signature holes** (2026-12-23, `economy.signature`): the late game's sink. From a Tour Stop, a hole with its three steps is
  rebuilt from its own pad after hours (`buy` kind `sig`), one at a time. `course.sig` is `{ own, ord, left }`. A closed hole stays in the
  round's plan and groups walk past it (`S.shut`, `goOn`), so no tee, path or sheet moves; `S.play` is the holes that can be played.
  `grown.js` draws the finished hole and the works. `balance.mjs signature` is the payback. A hole's name is kept on the course when it is
  bought (`sig.names`), so the list can change. One bought before version 47 has none kept and is read from the old list (`signature.was`).
- **A decision's money is a share of the usual day** (2026-12-23, `situations`, `payOf`): `cash` and `cost` in the list are shares of the
  same running average the goal is made from, so no choice wins the day alone and none is trivial late.
- **A tournament's money is a share of the usual day too** (2026-12-24, `tourney`, `championship`, `tourneyPay`): what it costs, what its field pays to enter, the crowd at
  the gates and the Championship's bonus. The card reads `tourneyPay` and the day pays it. `balance.mjs tourney` is each one's day beside a usual one.
- **After hours a card reads tomorrow** (2026-12-24, `tomorrowOf` in `sim.js`, `eve` and `withIt` in `main.js`): the night and the morning are run as they will be,
  with the purchase made first, so a figure on a card is the one the day will use. A test buys and plays the next day to hold it.
- **What a chapter opens** is read off the config (`opensAt`), and **why a day was lost** off the sim's counts in dollars (`lossOf`).
- **A replay is lean** (`startShift(..., true)`): it skips what is only for the eye, and a test steps it beside the day.
  It leaves a group asleep until something can happen to it (`doze`, `setOff`, `hurry`), and `coast` takes the ticks where
  the whole day only counts all at once. Each cache in `sim.js` says CACHE and what clears it. `replay(..., true)` as its
  last word (`plain`) turns every shortcut off: a test holds the two to the same day. Anything new that changes how long a
  group waits, who works, a level, a layout or a pad must go through `applyLevels`, `crewSet` or `padsOf`, as they do now.
- **What to spend on next**: `nextSpend` in `sim.js` is what can be bought and what is being saved for, and the bot takes the cheapest of it. The player is told one thing, `nextBest` in `sim.js`:
  the best of that by what it brings in a day for its price (`worthOf`, `economy.advice`). What the day's lesson asks for is put to it, and is the answer only when it earns its keep.
  The result, the evening line, the price that is lit, the place's card and the top of Build all show that one answer (`nextBest` in `main.js`), and nothing on the page picks for itself. When it is
  somebody to train or hire, they all send you to Staff. An ad is suggested only when the cash covers the ad, its cheapest hire, and anyone already on the way.
- **Something came up** does not stop the day. Its Decide button stays beside the line, the line keeps the job, and the day holds normal speed until it is answered.
- **Dawn asks for you** when cutting the greens your greenskeeper will not get to would keep a group from staying away tomorrow (`dawnLeft`, `wordOf`). The night only mentions uncut greens when it did.

## A day that can be won or lost (step 2, 2026-11-26)

- **Three kinds of group** (`golfers.types`): Regulars, Rush and Tourists. A kind multiplies a group's
  patience at the counter and on tee 1, its time on a hole, its tip and what it spends on extras, and
  weighs its review its own way. Out on the course everyone waits the same: that wait is not the
  player's to fix. Day 1 is all regulars.
- **The day's event** (`events`): from day 3 a day may be an outing (more groups), rain (rougher
  greens), a heat wave (snack sales up, shorter waits at the counter and tee) or a critic's visit
  (one group's review counts several times). Kinds and events are drawn from their own seed stream,
  so the tee sheet does not move.
- **Reviews you can read**: every group leaves a note in `S.notes` (stars and a reason code). The
  page turns the code into a sentence on the day's card. A service a group went without (cart keys,
  the snack) costs `stars.missPenalty`.
- **Won or lost** (2026-12-23, `economy.goal`): the goal is a share of the club's usual day (`take`, the running average the
  night keeps), a little more for every win in a row, and a loss starts that over. It does not look at tonight's
  purchases or the fee you picked: a good buy or the right fee is how you beat it. Meeting it pays `goalBonus` at the close.
  A sale, an outing and a tournament ask for their own share (`goal.on`) and do not bend the usual day.

## The day that runs itself (2026-12-23)

- Once the last group is off its first tee and nothing needs the player, the page runs the day `shift.fastSpeed` times as
  fast until the gates close (then `closeSpeed`, as before). `calm()` in `main.js` asks before every tick: your hands are off, no
  question is open, and the sim says nobody will need you (`handsFree` in `sim.js`, which reads and changes nothing).
- **With a hire at every station golfers can come to (`crewed`), it runs that fast from the gates opening.** With part of a crew it runs fast
  between your own jobs (2026-12-24): `jobIn` is the soonest a group could be at a station of yours, less your walk there, and within
  `shift.aheadS` of that the day is at normal speed. With nobody hired it waits for the last group to be off, so a new player is never rushed.
- **Dawn runs fast whenever a greenskeeper is hired** and no decision waits, whatever other jobs are open. But greens they will
  not get to (`dawnLeft` in `sim.js`: every one a trainee leaves, and a shaggy one once they are trained) are yours: the line sends you to the mower and dawn keeps its normal speed.
- **No tap leaves by accident** (2026-12-24): the day's result takes no press until it has been up `READ_MS`, and a second tap where a tap has just
  changed the screen reaches nothing (`swapped`). A tapped price steps you off the cart or the mower short of the pad (`travelling`).
- A job, an open decision, a touch on the course or walking about gives normal speed back at once. A job that is run by hand
  gives it back before it can start (`shift.aheadS`), so speed never costs a golfer.
- It is the page's clock only. The ticks, the commands and the day's checksum are the same at any speed.

## Six holes to start, and the step to Public (2026-11-27, reworked 2026-11-30)

- **The start.** Holes 1 to 6 are open on day one (`MAP.openAtStart`, the owner, 2026-11-30). A round
  plays every open hole once (`roundPlan`): nobody plays a hole twice. `openStart` gives an older
  course the six, on the page and on the server, and refunds a hole 4 to 6 it had bought but not opened.
- **Layouts.** Holes 4, 5 and 6 each come in three layouts (`MAP.layouts`): short, classic and
  signature. Each keeps the hole's tee and has its own line, par and hazards (bunkers and water, in
  world units; `holeGeom` turns them into yards). `holesOf(map, layouts)` gives the holes as built,
  and the route, the shot model and the renderer all read that. What a style costs, pays and adds to
  a review is `CONFIG.economy.layouts`.
  They open on classic. After hours a hole's card rebuilds it to another layout (`buy` kind `layout`),
  for that layout's price; it clears the hole's own design.
- **Opening a hole.** Holes 7 to 9 are bought from their pads in order, mown clear, and open the next
  morning (`endShift` opens it). A hole waits for the one before it (`after`).
- **Public.** From the Clubhouse card, once nine holes are open and the stars are there
  (`CONFIG.economy.tiers`). It takes effect the next morning: higher fees, more bookings, a bigger
  goal, and League groups.
- **Saving needs no SQL.** The chosen layouts and the tier ride in `state` (jsonb). The server's
  `toCourse` opens a hole from its unlock and reads its par from its layout.

## Staff for the Public chapter (2026-11-28)

- **Two starting tees.** A public course sends groups off the first tee and the 4th, beside the
  clubhouse (`route.starts`). Check in picks the tee with fewer groups
  heading for it. Each tee has its own send off ring (`sendoff`, `sendoff2`), queue and gap. The
  Starter hire covers both. Measured: the walk offs after Public were nearly all on tee 1, which can
  only send a group every `teeGapS`. More holes do not change that; a second tee does.
- **The Beverage Cart** (built once Public) is a station that follows a group: its ring is where that group is.
  Drinks lower a group's wait out on the course and earn. Once a hole. Numbers: `economy.bev*`. (The Marshal went
  2026-12-22: an Expert Starter keeps the slow groups moving.)

## Design mode (2026-11-29)

- After hours, an open hole's card has **Design**. The camera goes to the hole and a tap places a
  bunker, trees or water. `designCheck` holds the rules (near the line, clear of the tee and green,
  clear of everything else, within the hole's points), and the page asks it before each placement.
- Save sends one `design` command (hole, a short string), valid only after hours on an open hole,
  so the server's replay builds exactly what the player built. The design is saved in the course's
  state jsonb (`designs`), so no SQL.
- From the next morning golfers play it: the shot model has the hazards, the hole takes a little
  longer (`kinds.*.slow`), and the design part of every review rises (`kinds.*.design`, `variety`).
  A hole gets more points as it levels up. Test rounds on the panel are `playRounds` on the hole.

## The look (2026-11-30, the owner's direction)

The owner asked for a true video game look, not a filter: light that follows the clock, better assets and
a better layout, in the manner of arcade idle games (chunky matching people, strong light and shadow, pads
marked on the ground with a picture and a price). What is built so far, all in `render.js`:

- **The sun follows the clock** (`daylight`, keyed by hour in `SKY`): east at dawn, high at midday, west at
  dusk. **After hours it is evening** (2026-12-24, `dusk`, 0 to 1 over `DUSK_S`): the last key of `SKY`, the warm panes
  in the painted buildings lit in their own shader, and the lamps and doors (`LAMPS`) as lights that only add, in the bits' one draw call.
  No picture and no pass was added. Nothing pulses. Colour, strength and the sky's fill come from the hour. Real
  shadow maps (soft), sized to what the camera sees; 2048 px on a sharp screen, 1024 otherwise.
- **A perspective camera**, 43 degrees up, looking north, so fronts of buildings and people show.
- **One figure for everyone** (`figure`): instanced parts, seven draw calls for the whole property, walking,
  riding, a full swing and a putt. The old kit characters and their 740 KB pack are no longer loaded.
- **The clubhouse** is built in code to face the camera (gable end south), and still grows with its level.
- **Pads are ground markings** (`buildPads`): a dashed tile with a picture and the cheapest price.

- **All 18 holes on the map** (the owner, 2026-11-30): holes 10 to 18 are in `MAP.holes`, locked plots in the
  east field. The back nine starts by the snack shack and finishes south of the clubhouse. The road runs along
  the south edge (`map.road.y`). A course saved with nine holes gains the other nine, closed (`addHoles`, on the
  page in `migrateCourse` and on the server in `toCourse`). The back nine opens with the Semi-Private chapter.
- **A paved plaza** in front of the clubhouse: the counter, the queue, the cart and the barn sit on it.

Still to do: the holes, greens, trees and water in the new style, the menus, and animation when you build and earn. Frame rate on a real phone is
the owner's to confirm: shadows cost a second pass.

## The look pass (2026-12-24: six of the eleven are on, the owner's pick)

Eleven light and surface effects in `look.js`, each behind a switch, translated from the graphics words the owner sent. Off, a switch's lines are not in
the shaders at all, and the frame is the same to the last bit. They are not a player setting.

| Switch | What it does |
|---|---|
| `ground` | tufts, drier drifts and the lie of the hills in the rough, grain along the mowing, raked sand and beach, wet sand, damp banks, worn path edges |
| `contact` | darker ground where a wall, a trunk, a hedge or a bunker's lip meets it |
| `shadows` | long at dawn and dusk and short at midday, an edge that never crawls as the camera pans, and a shadow under every person (they had none) |
| `walls` | a painted wall the low sun has come round to is lit, and the one it has left is in shade. Worked out from the picture's depth sheet: no new picture |
| `rim` | one warm pixel down the sunny side of people, carts and pictures, when the sun is low |
| `water` | a net of light on the shallows, and warm sparks when the sun is low. Held still for a player who asked for less motion |
| `mist` | flat wisps along the holes at dawn, gone by 8:30 |
| `glow` | light spilling from lit windows and wider rings round the lamps, after hours |
| `backlight` | the far edge of a tree's crown lets the low sun through |
| `grade` | the colours lean a little at dawn and dusk. From 9:30 to 4:30 it does nothing at all |
| `haze` | three flat bands over the far edge of the Map |

- **What ships** (the owner's pick, 2026-12-24; `SHIPPED` in look.js): `ground`, `contact`, `shadows`, `water`, `backlight` and `grade` are on for everybody. `walls`, `mist`, `glow` and `rim` wait for a real phone's frame times, and `haze` is not wanted.
- **A device that draws in software** (no graphics chip behind the canvas: a test machine, a very old phone) gets none of them unless the address asks. Each is paid for per dot there, and the day itself slows down. `softDraw` and `lookAsked` in look.js; `look.test.mjs` holds the rule.
- **Try them:** `?look=all`, `?look=none`, or a list such as `?look=ground,shadows` (a list is exactly what is on). From the console, `__course.fx.set('ground', true)`, `__course.fx.all(true)`, `__course.fx.all(false)`.
- **What they cost, on a real phone:** `await __course.fx.cost()` draws the frame that is up again and again, each effect off and on by turns, and
  answers in milliseconds a frame. `cost(['ground', 'ground+shadows'], 60)` measures one, or some together.
- **One small map of the property** (`LOOK.mask`, 1024 across, made on the device) says what stands near, how near the water is, where feet wear and which way the land slopes. It
  is made again when the course is built on, and only if `ground`, `contact` or `water` is on.
- The tone curve named in the video (ACES) was already in the renderer, for the land. The painted pictures are shown as painted and do not go through it.

## The rules the code keeps

- **The sim is pure and deterministic.** Same seed, config and command log give the same shift in
  Node, on the server and in every browser. It reads no clock and no DOM, and never calls
  `Math.random`, `sin`, `cos`, `pow`, `exp`, `log` or `hypot` (engines can disagree in the last bit).
- **Every input is a command** (`dir`, `goto`, `exit`), stamped with its tick. Nothing else changes state.
- **Golfers walk a graph made from the hole list.** A group holds a tee until the hole ahead is
  clear. A watchdog moves on any group that has not advanced in `shift.watchdogS` and counts it.
- **The server owns a signed in course.** The page files a shift's command log once, when the shift
  ends. The server re-runs it with this same `sim.js` and keeps its own numbers. Nothing is sent on a
  timer, a frame or a poll. A day played with a debug tool is never saved.
- **A lost answer settles itself** (2026-12-24). A filed day whose answer never arrived is sent again and refused by its number, and the
  refusal says whether the account has that very day (`filed`: same number, same checksum, read from `course_shifts`). The page drops it from
  the queue and files the next. Another day under that number is a real difference: the player is asked, and the one let go is backed up.
- **A guest plays on the device.** Unfiled shifts are kept in order (up to 30) and filed after sign
  in when the account has no course yet. An account that already has a course keeps it.
- **No guide opens by itself.** The goal line is part of the HUD. How it works is behind a button.

## The first save in a fresh server (2026-12-24)

- **A warm replay is 1 to 4 ms of CPU. The first one in a server that has just started is not.** `course/tools/cold.mjs` times it, in a
  fresh process every time: in Node, part by part, and in Cloudflare's own open source runtime (`--workerd`) through the real save route.
  On a busy four core machine, median and 95th percentile of 30, in ms of CPU on the main thread:

| The day | Node, replay | Node, whole request | workerd, whole request | workerd, the same save again |
|---|---|---|---|---|
| early (day 5, 6 holes) | 27 / 31 | 31 / 35 | 32 / 40 | 10 / 14 |
| mid (day 60, 18 holes) | 57 / 65 | 61 / 69 | 69 / 86 | 36 / 42 |
| late (day 200, a tournament) | 67 / 85 | 70 / 90 | 93 / 110 | 45 / 54 |

- **Where it goes.** Nothing big is built at load or by `makeCtx` (about 1 ms). About 10 to 15 ms is the engine compiling some 250 functions
  the first time each runs: half of an early day. The rest is the day itself run before the optimiser has finished with it, 10 to 20
  times slower than warm, and spread evenly over the sim. There is no hot spot: taking out a third of a late day's whole ticks did
  not move the cold number, so that change was not kept.
- **It does not fit the Workers free plan's 10 ms.** Even the second save does not. A request that is stopped answers 503 and
  the page keeps the day and sends it again (`store.js`), so nothing is lost. `test/cold.test.mjs` only fails when the first replay about doubles.
- **What transfers from here:** the engine, the bundle, and the shares. What does not: Cloudflare's machines, its newer engine, and how
  strictly it holds the limit. Loading the bundle is counted apart from the request there.

## What is served (2026-12-24)

`index.html` loads `main.js.min.js`, and each copy asks for the other copies. They are the sources with the comments, the spaces and the long local names gone.
The start is 1.25 MB, not 1.73 MB, and 393 KB on the wire, not 520 KB. The server, the tests and the tools import the sources.

```
npm install --prefix ~/.cache/course-build esbuild@0.25.12     once a machine
node course/build/min.mjs                                      after any change to a script here
```

- **Versions are written where they always were:** in the source's own import, and in `index.html` for `main.js`. The copies carry the same numbers.
- **The sim cannot change.** The tool's rewriting of expressions is off: no sum is folded, nothing is put in, moved or dropped. `test/min.test.mjs` plays the same
  days with both and compares all of each day.
- **A stale copy fails twice.** Its first line says which bytes of its source it was made from, and `check-cachebust` fails (and will not record) when they are not the source's now.
  `min.test.mjs` makes every copy again and compares the bytes. CI has the tool. Without it that one test is skipped and says so.
- **They sit beside the sources, named `main.js.min.js`,** because `installed.js` looks for `./name.js?v=` in the page's own folder and for a page script that starts `main.js`.
- **Working on the game:** `node course/test/serve.mjs 8788 src` serves the sources, so an edit shows on a reload.
- **An error from a player's phone:** `node course/build/min.mjs --where main.js:14:37318` prints the source line. There are no source maps to keep (they would add about 1 MB to every build), and
  the answer is only right on the commit that was served.
- **After a merge:** `node scripts/rebump.mjs` moves the versions, makes the copies again and records. A conflict inside a copy is not one: it is made from the merged source.
- `index.html` is still served as it is written.

## Installed on a phone (2026-12-24)

`sw.js` is the service worker, under `/course/` only. `installed.js` is the page's half: `main.js` fetches it after the game is
playable, and if any of it fails the game plays as it did before.

- **What is kept is what the page asked for.** There is no list to maintain. Once a day is open (a card over it or not) and nothing new has been asked for in 5
  seconds, the page stores each file it used, one at a time, by its exact address (`?v=` included). Scripts that a script may ask for
  later (`import('./x.js?v=1')`), and the ones it needs at once, are read out of the scripts themselves. Art a session never showed is not kept.
- **The page itself is stored last**, when every file is in and the server still names the same scripts. So what opens offline is one
  whole version, never half of two. A deploy that lands half way through leaves the last whole one:
  nothing the kept page uses is removed or written over until the new page goes in. A page is never stored while a script of it is missing.
  A failed try is made again after 30 seconds, then further and further apart.
- **The worker only answers.** A file with a version (`?v=`, or the hash in the name of a `vendor/` file): the cache by exact address, else the network. The page, and files with no version:
  the network first, the cache when there is none, after 4 seconds, or when the server is down. Never `/api/`, another site, or a
  request marked `no-store`.
- **A deploy needs nothing special.** Bump `?v=` as always. The next launch asks the network for the page, and the page names the new files. An
  installed game left open looks when the player comes back (every ten minutes at most) and loads the new version only on the home screen, with nothing
  open. An open day never changes under the player. The same thing brings sign in back after an offline launch.
- **Offline:** the course opens, plays and saves on the device. Finished days wait and are sent once when the network is back.
  Sign in, the account and anything never shown before do not work, and You says so.

**The off switch.** If the worker ever has to go: in `course/sw.js` set `const VERSION = 0;` and deploy. At the next launch online each phone
fetches it, deletes every `rtc-app-` cache and removes the worker. No other file has to change, and the game plays as a plain page. To
throw the caches away and keep the worker, set `VERSION` to a number not used before (that is also how to turn it back on). **Never delete `sw.js`**: a phone
that finds nothing there keeps the worker it has. `_headers` serves it `no-store`, and the page registers it past the browser's cache.

`test/check-installed.mjs` holds all of this. `check-browser.mjs` runs it last. Every other section runs with workers blocked.

## Scripts

```
node course/build/min.mjs                      make the copies a player downloads, after any change to a script
node course/test/serve.mjs                    play locally at http://localhost:8788/course/ (?debug for the tools)
node --test course/test/*.test.mjs            shot model, routing, economy, save and load, the save route
node course/tools/balance.mjs wins            is every choice real? won days by stage (also: fees, bot, greens). --set tries a number, --dir another copy
node course/tools/cold.mjs                    the first replay in a fresh server, part by part (also --workerd, --dir another copy)
node course/headless.mjs --shifts 20          twenty shifts with no renderer; exits 1 on a stuck group
node course/check-posture.mjs                 unlisted, linked from nowhere
node course/test/check-browser.mjs            a whole shift at 390x844 and 1440x900 in Chromium
node scripts/check-dashes.mjs course functions/_course functions/api/course
```

A change to any module here is the edit, its `?v=` bump in every file that imports it, `node course/build/min.mjs`, and
`node scripts/check-cachebust.mjs --update`, in one commit. Bump `CONFIG.version` when a number changes.
