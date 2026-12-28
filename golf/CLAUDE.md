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
node golf/putt/solve.mjs --tour main        search every hole for the par it should carry (the best part of an hour)
node golf/putt/solve.mjs --tour members --only 3,7 --write    re-solve edited holes and record their routes
node golf/putt/ace.mjs <tour> <n>           build an ace for one hole, then verify it with robust()
node golf/putt/fair.mjs --tour main         how often each hole's route goes wet or out with a person's error
node golf/putt/trick.mjs --only <id> --write  record a trick shot gym's fewest strokes and fairest route (kind file and routes.json)
node golf/putt/build-cards.mjs              re-cut the home cards from the signature holes (then bump CARD_V)
node golf/check-golfer3d.mjs                every look, every aim, every shot (server on :8099)
node golf/check-tracer3d.mjs                every course draws, nothing the ball rests on moves (server on :8099)
node golf/check-boosts.mjs                  every boost from item to golfer, sim and screen; the frozen baseline (server on :8099)
node golf/check-kit.mjs                     the design kit's gallery: every part in every season, taps, contrast, the sheet; BASE=<url> also holds the live screens pixel for pixel (server on :8099)
node golf/check-home.mjs                    the home on the tee: the two big buttons, the Today sheet, the fit at every size, the view by season and world (server on :8099; ONLY="every phone" runs a part)
node golf/build-home-tee.mjs <what>         the home's pictures: a season's base, a world's corner and turning piece, the logos (then bump FTH_V)
node golf/check-protour-hub.mjs             the Pro Tour hub: one gold button, Career's big card, the rows and tools (server on :8099)
node golf/check-play18.mjs                  Play 18 on one screen: Tee off above the fold, the ? only on a tap, the plan, the streak, no dead space on a desktop (server on :8099)
node golf/check-putthub.mjs                 the Putt Putt hub (the app's home) on one screen: the world behind it, the tiles and Play (server on :8099)
node golf/check-play18-draft.mjs            Play 18's draft and Your Creation on one screen at every size, eight taps to Tee off, the course's own stars, Career untouched (server on :8099)
node golf/econ-sim.mjs                      a casual, regular and heavy player through a season, then their wins
```

## Rules a change here must keep

**The kit** (`.tk-*` and `tk*()` in `golf/index.html`, the block marked THE KIT)

- **New screens use the kit.** Its tokens, parts (`tkGo`, `tkTile`, `tkChip`, `tkTabs`), sheet (`tkSheet`), scene (`tkScene`), golfer
  (`tkStage`) and icons (`tkI`) are the only copy. A screen's own CSS is its layout, in its own `...StyleOnce()`. A change to the kit is its own pull request.
- One gold button (`tkGo`) a screen, and `tkBuy` for the pass. Three blurred panels (`.tk-glass`) at most. Tiles, tabs and numbers sit in one, never bare on a scene.
- A kit screen adds its `S.screen` to `TK_FULL`, uses `.tk-one` so it never scrolls to play, and names what a short phone drops with `.tk-hide1` and `.tk-hide2`.
- **Every scene has its summer version from day one.** `tkSeason()` is summer whenever no theme is on. A new season is a row in `TK_SEASONS` and its token block.
- Every pop-up and confirm is `tkSheet`, opened by a tap only.
- `?tkkit=1` opens the gallery. Never link it. A new part goes in it, so `check-kit.mjs` holds it.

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
| `build-home-plates.mjs <theme>` | the Putt Putt hub's picture of the world, then its theme in `FT_PLATES` and a bump of `FT_PLATE_V` |
| `build-home-tee.mjs corner <season> <d or p> <theme>` | the home's mini golf corner in every season: first a row in `SPINS` and `SLOTS` in `build-home-tee-scene.js`, then the theme and its colour in `FTH_WORLD` and a bump of `FTH_V`. A world without them shows the Clubhouse |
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
- **The home is one composition, measured** (`fthPlace`): the top row, the logo, the two big buttons, then the golfer in all that is
  left. A new thing on the home goes in the top row, the Today sheet or the row of notes, never floating on the scene. The big
  buttons open the hubs (the owner, 2026-12-25), one target each, and never start a round. Their small line says where he is.
- **The home's picture is a season base, a world's corner and its turning piece**, keyed by `tkSeason()`, `passDressNow()` and the
  world. A season with no row in `FTH_VIEW` is summer. Only the player's own are fetched, under 350 KB on a phone.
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
  A pull never turns the camera on its own. `golf/check-putt-camera.mjs` holds it.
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

