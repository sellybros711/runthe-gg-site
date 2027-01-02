# Run The Tour and Putt Putt Tour

The repo-wide rules are in the root CLAUDE.md. This file holds only what a change to `golf/` must
obey. The why, the history and the full design live in the knowledge base.

## The knowledge base

`sellybros711/runthe-gg-kb`, folder `games/golf/`. Start at `golf-overview.md`, and read
`golf-owner-rulings.md` before designing anything. In a cloud session it is cloned at
`/home/user/runthe-gg-kb`. If it is not there, attach it (add_repo) before a design task. A small
fix that only touches code can go ahead without it.

| task | read |
|---|---|
| a new hole, par, stars, aces, the solver | `golf-putt-hole-design.md` |
| a new world | `golf-putt-worlds.md` |
| stars, lives, members, guests, the daily | `golf-putt-progression.md` |
| saves, sync, server lives | `golf-putt-accounts.md` |
| trails, chests, puzzles, finds, putters | `golf-putt-trails.md`, `golf-putt-trail-loot.md` |
| drawing holes and trails, render speed | `golf-putt-rendering.md` |
| the tracer, the 3D golfer | `golf-tour-tracer.md`, `golf-tour-golfer3d.md` |
| coins, packs, shards, items, boosts, ratings past 99 | `golf-tour-economy.md` (the Golf Economy Agent's) |

After a meaningful change, update the matching note by pull request on the knowledge base. Decisions
there are append-only: a changed decision is a new dated note that supersedes the old one.

## Commands

```
node golf/putt/check-putt.mjs               physics, real greens, both tours replayed under par, dailies, the page
node golf/putt/check-putt.mjs --quick       physics, the real greens and the page
node golf/check-putt-camera.mjs             the camera behind the ball: the default, a hole start to finish, every fallback, the setting (serves itself; --all every hole)
node golf/check-putt-aim.mjs                the aim line: the flat roll of the pull, straight, faded at its end, more of it for a better putter (serves itself)
node golf/check-putt-power.mjs              the pull: which curve is live, every hole at its full pull, the Daily Hole's day, a made up thumb (serves itself)
node golf/check-putt-slopes.mjs             every slope drawn smooth, every bridge down on its floor, the ball on both (serves itself, every hole, three minutes)
node golf/check-golf-sound.mjs               the ball's sounds: every recording credited and decoding, the band follows the pull, the cup, the rail, the water (serves itself)
node golf/putt/solve.mjs --tour main        search every hole for the par it should carry (the best part of an hour)
node golf/putt/solve.mjs --tour members --only 3,7 --write    re-solve edited holes and record their routes
node golf/putt/ace.mjs <tour> <n>           build an ace for one hole, then verify it with robust()
node golf/putt/fair.mjs --tour main         how often each hole's route goes wet or out with a person's error
node golf/putt/trick.mjs --only <id> --write  record a trick shot gym's fewest strokes and fairest route (kind file and routes.json)
node golf/putt/build-cards.mjs              re-cut the home cards from the signature holes (then bump CARD_V)
node golf/check-golfer3d.mjs                every look, every aim, every shot (server on :8099)
node golf/check-tracer3d.mjs                every course draws, nothing the ball rests on moves (server on :8099)
node golf/check-boosts.mjs                  every boost from item to golfer, sim and screen; the frozen baseline (server on :8099)
node golf/check-home.mjs                    the First Tee's doors, the Today bar and the pin sheet popover (server on :8099)
node golf/check-protour-hub.mjs             the Pro Tour hub: one gold button, Career's big card, the rows and tools (server on :8099)
node golf/check-play18.mjs                  Play 18 on one screen: Tee off above the fold, the ? only on a tap, the plan, the streak (server on :8099)
node golf/check-putthub.mjs                 the Putt Putt hub (the app's home) on one screen: the world behind it, the tiles and Play (server on :8099)
node golf/check-play18-draft.mjs            Play 18's draft and Your Creation on one screen at every size, eight taps to Tee off, the course's own stars, Career untouched (server on :8099)
node golf/econ-sim.mjs                      a casual, regular and heavy player through a season, then their wins
```

## Rules a change here must keep

**Holes**

- Every hole has an obstacle, a puzzle or a moving part. Par climbs world by world. A new world carries
  more set pieces a hole than the one before it. check-putt asserts all three.
- **There are no tunnels.** check-putt fails on one.
- Par is the solver's: the obvious route plus one, never under 3. Change a hole and run
  `solve.mjs --only N --write`, then write the par it prints into `LEVELS`. CI only replays `routes.json`.
- Three stars is two under par, or a `three` that is exactly par minus one. It must be makeable.
- Moving `PACE` re-times every moving hole: re-solve all of them with `--write`.
- Routes are recorded at full precision. Never round them.
- A Hallows Night, Monster Castle or The Frosty Hollow hole has at most two moving or wet pieces and par 3 (the signature 4).
  Monster Castle's and The Frosty Hollow's count takes in every moving or wet piece the engine has.
- Every hole stays under 34% wet or out in `fair.mjs`, and each tour's mean under 10%.
- **A ball never comes to rest on a ferry.** A moving deck grips the ball (`DECK_GRIP`), so a ball that lands on it
  rides. The deck pulls away gently and eases into the dock at its landing speed (`f.e`), so the ball slides ashore;
  a standing deck is carpet. A ferry hole's deck overlaps the land at each dock and its channel is walled on its long
  sides. Change the grip or the ease and re-solve every ferry hole with `--write`.
- **A skin name is global.** A second `snowman` in `SKIN` silently replaces the first everywhere.
- Never put a real course name on screen.

**Trail gyms and their kinds** (`golf/putt/gyms.js` the registry and its KINDS README, a kind a file in `golf/putt/gymkinds/`)

- **Every world's gyms are a different KIND of puzzle**: Pirate Cove `push`, the Clubhouse `trickshot`, the Schoolyard
  `lights`, Sky Islands `islands`, Candy Works `pipes`, Neon Arcade `lasers`, Ice Age `ice`, Dino Valley `mimic`, Canyon Mine `railyard`, Lost Temple `runes`, Volcano Island `rock`. check-putt
  fails a world with two kinds or a kind in two worlds.
- **One kind a file, one global a file.** `gymkinds/<id>.js` is one function wrapper publishing `RTT_GYMKIND_<ID>`, its gyms
  in the same file, touching nothing shared and never calling another kind. The registry finds kinds by that prefix, so
  there is no list to edit. A new kind is its file, its script tag in `golf/index.html` (after gyms.js, before trail.js),
  `check-cachebust --update`, and check-putt. `gymkinds/example.js` is the worked example and is not on the page.
- **The frame is one place** (trail.js): the room, the camera, the civilian, the docked panel, Undo, Restart, Leave, the
  vault and the pack are the same for every kind. A kind never pays, saves or draws outside its room.
- **A kind speaks for itself.** `hello` is the line said as he walks in (how it is played, never how it is solved), `unit`
  is the word the panel counts in (`step`, `slide`, `tap`, `stroke`), `tell` its one time lines and `tell.stuck` its line
  when Restart lights. The frame has no entry line or counter word of its own.
- **Nothing covers the board in a gym** (the owner, 2026-10-17). Every kind on the page is `calm:true`: while he is in the
  room nothing of the world's life (birds, motes, balloons, tumbleweeds, ships) is drawn over it, and the plan keeps every
  tree, landmark, rock and lamp off the room's whole rect on screen plus a margin (`screensGym`). Lines, messages and the
  controls go in the docked panel. check-putt measures every kind's gatekeeper at 390 x 844 and 1440 x 900.
- **A gym is hand designed, never random.** check-putt 5b solves every one, replays its proof, audits it and fails an
  unsolvable gym, a softlock or a stale `moves`/`proof`: change a layout and record both again from `solve()`.
- A change to a room that should not alter its picture (a refactor of the frame or a kind) is held pixel for pixel:
  pin the camera with the trail's `gymPin` and hash the room's pixels before and after.
- The civilian's three lines nudge, never solve: no step order, no positions.
- **A world with gyms carries none of the small trail puzzles** (`pzKind:'none'`); they live on only where there are no
  gyms (the Members Tour). A vault pays once (`st.gym`). No loot's beam crosses a gym's room on screen.
- **The trick shot kind** plays the real ball: putt.js's `simulate` knocks `C.targets` down only in order, and the cup's
  lid is on until the last is down. Change a room and run `trick.mjs --only <id> --write` (it records `moves`, `proof`
  and `trick:<id>`); `limit` is the fewest plus two. check-putt 5c holds every putt of the route to a birdie putt's room
  for error and under 34% for a person, and keeps him off every standing bottle and the cup at address. A room never
  costs a life.

**A new world, all in one commit**

| where | what |
|---|---|
| `putt.js` | a `THEMES` entry, its skins in `SKIN`, a `GLOW`, the `WORLDS` row, 18 `LEVELS`, 18 `TOUR_NAMES`, the `.wm-`, `.wt-` and `data-wt` CSS, `CARD_ART`, a `sigReward`/`worldReward` |
| `land.js`, `mapland.js` | `BUILD.<theme>`, `PAL` and `WORLD.<theme>` |
| `trail.js` | a `KIT`, its `LIFE`, a `BUILD` for each new landmark with its `LMSIZE` |
| `putt.js` again | a `GREETERS` host, three `TRINKETS` and a `TRINKET_COL`, a `DOOR_NAMES` entry and its CSS |
| `build-cards.mjs` | the signature hole the home card is cut from |
| `build-home-plates.mjs <theme>` | the First Tee's picture of the world, then its theme in `FT_PLATES` and a bump of `FT_PLATE_V` |
| `routes.json` | `solve.mjs --tour main --only <the 18> --write`, then each `par` set to what it prints |

**Code**

- **Every file is inside one function wrapper and publishes one global.** A bare top level `render()` in
  `hole3d.js` once replaced the site's own painter and froze the whole site.
- Every unlock check goes through `opened()`, never `tp.lv` directly.
- `pmerge` only adds, and every server call fails soft (null is no opinion).
- Putt Putt and the First Tee are live for everybody (2026-10-18). The launch switch (`PUTT_LIVE`, `ftLive()`) and
  the classic home are gone, so there is no kill switch: a fix ships as a fix. `puttOn()` only asks that putt.js
  loaded at the API this page expects. `PUTT_TESTERS` keeps the tester tools, with no localStorage override.
- **The First Tee is the home**: its hubs (`protour`, `putthub`, `me`) and its phone bar (Home, Pro Tour, Shop, the
  Pass, Putt Putt, Leaders, Me). The closet (`setup` with `setupEdit`) wears the Me page's dressing room
  (`ftClosetOn`, `body.ftcloset`); a new career's setup does not.
- The login gift on the First Tee waits to be claimed (`bag_login_pend`, `claimLoginGift`). Never pay it on sight there.
- **No guide or tour opens by itself** on the First Tee either: its guided tour starts from How to play only.
- `putt_lives_refill` carries its own copy of `PUTT_TESTERS`: keep the two lists in step.
- **A heart is three lives**: 9, or 18 with a Tour Pass, and every lost life comes back 24 hours after it went
  (`146_putt_lives_nine.sql`, `st.back`). Deploy 146 before the page that reads `back_at`.
- **A spare life fills a heart** whenever the hearts are below the max (`spareFill`). Signed in, only the server
  fills it (`putt_lives_spare`, `150_putt_lives_spares.sql`, keyed by the spare's id), cancelling the clock due
  back last. Deploy 150 before the page. Its SQL test runs in `putt-check.yml`.
- **Paid lives** (nine for $4.99, three for $2.99, `PUTT_LIVES_ENABLED`) sell through the site's own checkout, not
  `create-checkout`. The Store Agent owns them. They sell at any time and can go over the max: the extras are
  `putt_lives.extra` (151), lost before a heart, drawn as a red +N. The buttons are on the Out of Lives sheet, the
  Over par card and the Lives sheet the hearts open (`buyRow`, `wireBuy`, `livesSheet`). The switch, `LIVES_BUY`,
  `LIVES_EXTRA_MAX` and the server's `PUTT_LIVES` move together: `node scripts/stripe/check-putt-lives.mjs`.
  **Re-running 146 after 151 undoes 151.**
- **A themed hole is played from behind the ball** (`cam3d.js`, 2026-12-26). It is only how a hole is drawn and how a pull becomes a
  direction: nothing in it may touch `simulate`, and a putt lands where it always did. Classic (`hole3d.js`'s still) stays as the
  menu's setting and the fallback (no WebGL 2, a lost context, a device under `SLOW_FPS`), so a change to a hole's look goes in both.
  A pull never turns the camera on its own. Every other move it makes while a putt waits is a pan, timed by `PAN` in cam3d.js (the owner,
  2026-12-28: "much much faster"): half a circle in a third of a second, and a pull never waits for one.
  `golf/check-putt-camera.mjs` holds it.
- **The aim line is how far the putt rolls on flat carpet** (the owner, 2026-12-29: "the exact distance of the putt disregarding the slope",
  "with the fade at the end", "This is much better"). Dashes, straight, from the pull's own feet (`aimLevel`): it never runs `simulate` and
  never reads a slope, sand or water, which are his to judge. A better putter sees more of it (`AIM_SHOWN`, `trueSeen`), nobody less than a
  few feet, and only the Scope Putter's tip is whole. The Bank Shot Putter's comes off what stands still (`bankRoll`). Copy reads `aimSeen`.
  `?line=gauge|old` compare, and never on the scored Daily Hole. `golf/check-putt-aim.mjs` holds it.
- **A pull becomes feet in one place, `pullFt`** (putt.js): only the strike reads it. `POWER.sets` is how it is pulled and `POWER.live` the
  set players have (b). Every set has the same full pull, `MAX_FT`. `?power=a|b|c`, `?rel=0|1` and `?fine=0|1` compare. The Daily Hole takes
  the live set from the day `POWER.day`, whatever the address says, so no board is played on two. A change of the live set after that day
  has to come in at a day boundary of its own.
- **What a ball sounds like is a real recording** (the owner, 2026-12-31: "we need the sound effects to not be synthesized sounds").
  `golf/golfsound.js` plays `golf/sounds/*.mp3`: the strike by the pull (four bands), the cup by the ball's speed. No oscillator and no made
  up noise in either. A recording is CC0 with its line in `golf/sounds/CREDITS.md`, cut by `build.py`. **Read the page, not just its
  licence:** freesound's yukon456 golf sounds say CC0 and are cut from a PGA TOUR video. A new or changed mp3 bumps `V` in golfsound.js.
  `golf/check-golf-sound.mjs` holds it.
- **Where the camera stands is `STANDS` in cam3d.js** (the owner, 2026-12-29: "The camera angle is too low"). `?cam=low|high` compare.
- **A slope is drawn as a slope and a bridge lands on the floor** (the owner, 2026-12-29). What joins two heights (a ramp lane, a
  river down a level) is a piece with `z(x, y)` that `C.slopeAt` answers, never a room at a height between. A bridge's corners are read off
  the floor past each end (`deckZ`). The ball is drawn on what is drawn under it (`zAt`). `golf/check-putt-slopes.mjs` holds it.
- `LIGHT` in `hole3d.js` is copied from PXHD: change one and change both.
- **When the picture changes, bump the `?v=` of putt.js, trail.js or hole3d.js**, or a returning player
  sees the old cached trail. A renderer speedup must match the old render pixel for pixel: hash the
  pixels and the depth buffer before and after.
- `consolePass` never writes pure black. check-tracer3d refuses it.
- A screen claims the full screen tracer only through `hvFullSet(mode)`. Change a chip's height and
  change its row in `HV_FULL_SIZE`.
- `G3D_LIVE = false` is the 3D golfer's kill switch.
- **ICON is the tier for an overall of 100 and up** (`ovrIcon`, `ovrTier`): the player's own career golfer only. `check-boosts.mjs` holds it. Never give it to world golfers or the Daily.
- **The 3D menu golfer** (`RTT_G3D.pic`, `g3dPic` in index.html) draws the golfer and the hat, glasses, club and
  cleat tiles in the menus. It is everybody's (`g3dMenuOn`), and anything it cannot
  draw falls back to today's picture. Every menu change in `golfer3d.js` runs only while `MO` is set: the course
  golfer must stay the same pixel for pixel (hash its frames before and after).
- **One golfer in every mode.** A mode draws your golfer through `modeLook(look, kind)`: the equipped putter on
  every green and walk, and the career's age stamped on. An aura shows wherever the golfer is drawn (the
  `hvsw-glow` pulse, `host.aura()` on a canvas). `check-golfer3d.mjs` section 4 holds all of it.

**The roster**

- **Legend cards never change in a roster refresh** (the owner, 2026-10-27). Every card in `ROSTER` with
  `era: "leg"` or `tier: "legend"` (the peaks, the Primes and the present-day vets) stays byte for byte.
  The weekly refresh (`golf-rosters.yml`, `golf/roster/dg_refresh.py`) re-rates current cards only. Never pass
  `--rerate-legends`. `golf/roster/check_refresh.py` fails a refresh that moves one. A legend is edited by hand,
  only when the owner asks, in its own pull request.
- **The weekly refresh goes live by itself** (the owner, 2026-11-10). `golf-rosters.yml` merges its own pull
  request once every check in the job passes. A check that fails stops the job before it pushes, so a refresh
  that moves a legend or a rating wildly never goes live. Never weaken the gate to get a refresh through.

**Economy**

- **A boost in `golf/boosts-baseline.json` is never lowered, removed, moved or re-statted** (the owner,
  2026-10-16). New boosts are added; check-boosts fails on the rest. Never rewrite the baseline. The owner's
  own exceptions go in `RETIRED` in check-boosts, dated (2026-10-17: patterns carry no boost).
- **A new item gets the power its rarity buys** (the ladder in `golf-tour-economy.md`), on its slot's
  stats. A Tour Pass piece, a colour, a pattern or a free item carries none.
- **A career stat and overall may pass 99.** Never clamp the player's golfer back to 99 outside the
  Daily. A screen that shows a rating shows `buildPlayer()`'s, in three digits that fit.
- **Run check-boosts and econ-sim before and after** any change to an item, a price, a pack or a boost.

