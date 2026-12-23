# Run The Tour redesign: build plan

Read from main at `6bcd5a4a0`, 2026-12-23. Line numbers are `golf/index.html` on that commit.
Live scores: `contact-phone-1.png`, `contact-phone-2.png`, `contact-desk.png` (same folder).

## 1. The design system: "the kit"

**Where it lives.** One marked block in `golf/index.html`: CSS `.tk-*`, helpers `tk*()` (both prefixes are unused today). Not a new file: the emoji and voice checks and the iOS patches read `index.html`. Big scene art goes in `golf/home/`. **The kit lands first, as its own pull request.** Later ones use it and never copy it.

**Tokens** (the mockups drifted, so these settle it)

| token | value |
|---|---|
| cream, gold, teal | `#F4E8D6`, `#F1D04A`, `#2fd3b8` |
| up, down, violet | `#41dea6`, `#ff9a7a`, `#b69bff` |
| soft text, line | cream at .72, cream at .14 |
| rarity | common `#b8c4bd`, rare `#4aa3ff`, epic `#c07bf5`, legendary gold |
| glass by room | course `rgba(6,18,12,.66)`, winter `rgba(8,20,42,.66)`, closet `rgba(24,13,7,.74)`, shop `rgba(4,26,18,.78)` |

**Season.** `tkSeason()` returns winter, harvest, halloween or summer. It maps `passThemeNow()`: frost and holiday are winter, null is summer. `passDressNow()` adds Christmas or New Year props. `decorLive()` only ever returns `spooky` and adds the hunt's props. Set `data-season` on `<body>`; CSS reads that. Accent colours come from `passAcc()` and `passAcc2()`. **Winter ends Feb 1 2027 and Season 4 has no theme, so every scene needs its summer version on day one.**

**Type.** Anton: hero number 84 phone / 132 desktop, title 46 / 72, panel title 30, button 28. Barlow Semi Condensed: body 15, row 14.5, label 11 with wide tracking (never under 11). Cinzel: golfer and item names only. No monospace numbers, no italics.

**Parts**

| part | rule |
|---|---|
| `tk-glass` | blur 16, 1px line, radius 22. At most 3 blurred panels a screen; inner tiles are flat fill |
| `tk-tile` | radius 16, icon, Anton title, one short line |
| `tk-chip` | 28 to 32 high to look at. If it taps, its hit area is 44 |
| `tk-go` | the one gold button: 64 high, radius 20, Anton, small line, dark arrow square. One a screen |
| `tk-buy` | the pass button. Red Christmas dress when `passXmas()`, else gold |
| `tk-btn` | second button: 48 high, dark glass, cream. Red only for a step that cannot be undone |
| `tk-stats`, `tk-lb`, `tk-seg` | stat strip, board row (your row gold), tabs (44 high) |
| `tk-x`, `tk-help` | close, back and "?": 44 x 44, clear of the notch. (Live `.p18help` is 40 and `.p18x` is 36.) |

**Icons.** `P18I` (`p18I`), `PPH_I` (`pphI`) and the draft's `P18D_I` are one style already: 24 box, stroke 2, round. Merge them into `TK_I` / `tkI(name)` and leave the old names as aliases. Pixel icons (`ic()`) stay for coins, packs, trophies and items only.

**Sheet.** `tkSheet({title, body, action})`, lifted from `p18Sheet`: bottom sheet on a phone, centred on desktop. Adds focus trap and Escape. It mounts in `#app` during the overlay pass so `render()` marks it `data-ovn`. Every confirm uses it.

**Scene.** `tkScene(place, season)` draws one fixed layer behind the screen: tee (home), range (draft), today's course (Play 18, results), clubhouse at night (done), winter lodge (Me), locker (closet), shop, mountain (pass), stadium (cups, brackets). Draw once, cache, no per-frame canvas. The round uses the real course.

**Golfer stage.** `tkStage(look, h)` wraps `pxFigureHTML(modeLook(...))`, which uses `g3dPic`. Never call `RTT_G3D.pic` directly. Height: 30 to 38% of a phone, 55 to 66% of a desktop. Feet on the ground, nothing over the face, aura kept. Career screens pass the age, so the hair greys.

**Phone, one screen.** Scale unit `--u = min(100vw/390, (100dvh - nav - ad - safe areas)/844)`, floor .72, as the draft branch does. The gold button sits above the nav bar and `--sticky-ad-h`. Must fit 390x844, 375x667 and 360x640, with and without the ad. At 360x640 with the ad the unit hits its floor, so each screen names what it hides first (small lines, then the second row of tiles). Only a list inside a panel may scroll. Sideways (under 560 high): golfer left, panel right, short bar.

**Desktop.** Starts at 900 wide and 560 high (`ftDesk()`). The scene fills the window; panels zoom by `--ftk` (from 1440x900, max 1.75). No tab bar on desktop: today it covers Play.

**Help.** One "?" top right, four rows at most. Never opens by itself.

**Motion.** 150 to 250ms, move and fade only. One celebration a screen. Reduced motion shows the final state at once.

## 2. Coverage

A approved · O drawn, awaiting the owner · D being drawn · **N not covered** · X excluded.
D is the Head to Head agent's own list (`mock-h2h/work/dump.mjs`). No finished picture yet.

**Screens in `render()`**

| screen | state |
|---|---|
| title (being revised), protour, dailyround, dailyresult, me, setup (closet and new career) | O |
| putthub | X, live |
| draft, build | A for Play 18, O for Career |
| entry, qschool, season, summary, recap, offseason, careerend, circuitend, playoffwatch | O |
| dailyprev (dailyintro goes to it) | A, live |
| h2hhome, lobby, draft, play, preview, watch, result, board; rules | D |

**`S.overlay` values**

| overlay | state |
|---|---|
| tourpass | A |
| shop, packwheel, dailydone | O |
| record, account, leaderboard, courserecords, passport, challenges, menu, login, wheel, seasonlaunch, s1end, spookyszn, haunted, winter, puttpromo, arcadead, welcomepack, careerwall, whatsnew, rosterupdates, tournews, coinlog, about, feedback | D |
| tournament, holeshots, playercard, passclaim, passlevel, legchoice, packbatch, purchased, s1launch, confirmReset, confirmRetire, confirmSkip, confirmRest, privacy, terms | **N** |

### NOT COVERED: draw or decide these

1. **Career special weeks**: `scrTeamCup`, `scrCaptainOffer`, `scrCaptainPicks`, `scrCaptainPairs`, `scrBracket` (draw, group, knockout, knocked out), `scrSelectionScreen` (in, just missed, Olympics).
2. **Career news and choices**: `scrDispatch`, `scrFormatNews`, `scrTourNews`, `scrCouncilVote`, `scrLeagueNews`, `scrLeagueOffer`.
3. **Career pop-ups outside `S.overlay`**: `momentPopup`, `showDilemma`, `showExhResult`, `showStorylineModal`, `csPlay` (the TV cutscene), `firstModal`, `sponsorOfferPopup`, `selectionPopup`, `maybeLegendTokenPopup`.
4. **Celebrations**: `celebrateWin` (win, major), `celebratePlayoff`, `celebrateOlympicPodium`, `celebrateCourseRecord`, `h2hCelebrate`, `celebrateDropReward`.
5. **Season results tabs**: the front is drawn. Money, sponsors, stats, fame, awards, rewards and share are not. Nor are the stacked "Trait unlocked" cards.
6. **The round's other states**: a decision (`dailyround-decision`), the mulligan offer, quick play's score screen, reviewing a hole, the scorecard sheet, the Career final round, bracket and dilemma matches, sideways.
7. **Play 18 result, other outcomes**: a loss to the pros, a guest, plays 2 and 3, a new course record, and Spotlight's result (`scrSpotlightResult`).
8. **Shop corners**: shards, drops and collections, My Items, caddies, auras, a guest's shop, `confirmSpend`, `coinShortfall`, five pack opening, pick one of three, purchase complete (coins, pass).
9. **Tour Pass corners**: the signed out page, tier up, claimed summary, overtime past tier 60, the season's last days, the page out of winter dress.
10. **Home states**: guest, a new player with no career, welcome back card, season countdown, event pennant, gift waiting, ad banner up, sideways, 2000px wide.
11. **Me and hub states**: guest, no career, an empty closet page, golfer creator body choice (an older owner ask).
12. **All confirms** (reset, retire, skip, rest, spend) and **legal pages**.
13. **Small shared pieces**: loading splash, toasts and achievement toasts, "Finishing Google sign-in", empty boards, no connection, both error cards, guided tour (`startTour`), the site footer and nav bar.
14. **Outside the screens**: share cards (`drawShareCard`, the highlight reel), `how-to-play.html`, `og.png`, App Store pictures.
15. **One-off overlays** from the table: event leaderboard (`tournament`), `holeshots`, `playercard`, old `s1launch` (delete it?).

## 3. Build order

Size: S under 200 lines, M 200 to 500, L over 500. All go into `claude/golf-redesign` except 0.

| # | pull request | functions | checks that hold it | size | waits for |
|---|---|---|---|---|---|
| 0 | Play 18 draft and Your Creation, **to main now** (`claude/golf-play18-draft`, unfinished) | `scrDraftP18`, `scrBuildP18` | play18, play18-draft | M | - |
| 1 | The kit, plus a CI job for the layout checks | `tk*`, aliases, new `check-ui-kit` | all home and hub checks | M | 0 |
| 2 | The shell: top bar, nav, footer, confirms, legal | `header`, `footer`, `bottomNav`, `render` | home, protour-hub, safe-top, adsense | M | 1 |
| 3 | The round, all modes at once | `scrDailyRound`, `scrPlayoffWatch`, `scrH2HWatch`, `hvFull*`, `HV_FULL_SIZE`, `hvWatchDock` | tracer3d, golfer3d, water, spooky-hunt | L | 2 |
| 4 | Play 18 result, Spotlight, done for today | `scrDailyResult`, `scrSpotlightResult`, `overlayDailyDone` | play18, pass-curve, payouts | M | 2 |
| 5 | Home | `scrTitle`, `ftScene`, `ftTopBar`, `ftTodayBar`, `ftFitHome` | home, pass-theme, winter, haunted, spooky-hunt | L | 2, approval |
| 6 | Pro Tour hub | `scrProTour`, `ftProPlay` | protour-hub, pass-theme | S | 2 |
| 7 | Me, closet, bag, new career setup (one function) | `scrMe`, `scrSetup` | boosts, auras, golfer3d, pass-season | L | 2 |
| 8 | Shop, packs, purchase | `overlayShop`, `overlayPackWheel`, `overlayPackBatch`, `confirmSpend` | boosts, pass-season, pass-theme | L | 7 |
| 9 | Tour Pass, claim, tier up | `overlayTourPass`, `overlayPassClaim`, `overlayPassLevel` | pass-season, pass-theme, pass-curve | L | 2 |
| 10 | Every draft: Career, off-season, Head to Head | `scrDraft`, `scrBuild`, `scrOffseason`, `scrH2HDraft`, `dynRadar` | boosts, play18-draft | L | 2 |
| 11 | Career season, results and tabs, recap | `scrSeason`, `scrSummary` (825 lines), `scrRecap` | spooky-hunt, auras | L | 10 |
| 12 | Career start and end | `scrEntry`, `scrQSchool`, `scrCareerEnd`, `scrCircuitEnd` | golfer3d (age) | M | 10 |
| 13 | Special weeks and news | lists 1 and 2 above | none today: write one | L | 11, mockups |
| 14 | Career pop-ups and celebrations | lists 3 and 4 above | none today: write one | M | 1, mockups |
| 15 | Head to Head, the rest | home, lobby, play, preview, result, board | payouts | L | 3, mockups |
| 16 | Records, boards, Trophy Room, passport | `overlayLeaderboard*`, `overlayRecord`, `overlayCourseRecords` | auras, pass-theme, adsense | L | 2, mockups |
| 17 | Menu, sign in, wheel, events, news, how to play | the D list | winter, haunted, spooky-hunt, emoji | L | 2, mockups |
| 18 | Clean up: old CSS out, share cards, iOS, final gate | - | everything | M | all |

**Must move together**
- The round chrome (3): Play 18, Career, bracket, Head to Head and playoff share it.
- `scrSetup` is both the closet and a new career. `overlayShop` shares its item tiles and try on, so 7 then 8, same agent.
- `scrDraft` and `scrBuild` serve Play 18 and Career. `dynRadar` also draws the off-season and Head to Head.

**In parallel after 2.** Five lanes, one agent each: rounds (3, 4, 15) · home and pass (5, 6, 9) · wardrobe (7, 8) · career (10 to 14) · boards and pop-ups (16, 17).

**No fights in one file**
- PR 2 replaces the lists in `render()` (`NAV_HIDE`, the wide list, `KEEP_UNDER_SHEET`) with one table, a row a screen, all rows filled in. A lane then changes only its own row.
- Each screen keeps its CSS in its own `...StyleOnce()` beside its function, as `p18StyleOnce` does. No lane edits the old top stylesheet, `render()` or the kit. A kit change is its own small pull request.
- No moving old code. Dead CSS waits for 18.

**Staying current with main.** Merge `origin/main` in (never rebase) after every golf merge, and each Tuesday after the roster refresh lands by itself. Then `node scripts/rebump.mjs`, read the diff, `node scripts/check-cachebust.mjs`, commit. Lanes merge the integration branch daily.

## 4. Risks

| risk | how to hold it |
|---|---|
| **Layout checks do not run in CI.** home, protour-hub, play18, putthub, pass-theme, pass-season, pass-curve, winter, haunted, spooky-hunt, auras, water and emoji run only by hand | PR 1 adds a workflow for them, on pull requests |
| **Checks pin old selectors** (`.ft-door`, `.pt-gold`, `.tps-hero`, `.shop-bar`) | the same pull request updates the check. Never delete a rule |
| **The iOS build** lives on the `ios-app` branch, so nothing on main warns you. It wants 11 `$${x.usd.toFixed(2)}` and 5 `$'+x.usd.toFixed(2)` (true today), exactly one `function ftAd(where){`, `function gadWant(spot){`, viewport tag and `</body>` | PR 1 adds a site check for those counts. Write prices only in those two forms. PR 18 updates the script once |
| **App hooks**: Delete account and Restore attach to `#rec-signout` or `#au-out`; Google sign-in hides by `#au-google` | keep the ids |
| **Ads.** The 300x250 needs 150px clear of every control. One-screen pages have no room, so the results units drop out silently | ask the owner. The footer leaves game screens, so keep real Privacy and Terms links |
| **Slow phones**: full scenes plus blur | under 300KB of art a phone scene (home art is 3MB in all, so load one). Open in 1s at 4x slowdown. No timer behind a sheet |
| **Hidden hunt items and the gift caps** attach to old boxes (`seasonDecorPost`, `winterTrimPost`) | run spooky-hunt and winter in lanes 3, 5, 8, 9, 11, 16, 17 |
| **Mockup numbers are samples** | read the engine's |
| **`check-fullscreen.mjs` is named in the code but does not exist** | write it in PR 3: tee and pin never under the chrome |
| **One big merge** | the gate below, and a revert ready |

**Final gate**
1. Merge main, rebump. `node scripts/qa/run.mjs --tier full` (it has every golf check), plus dashes, cachebust, adsense and stripe. All green.
2. Click through every row in section 2 at 390x844, 375x667, 844x390 and 1440x900. Then spot check 360x640 and 2000x1100. As a guest, a new player, a career player and a pass owner. Ad on and off.
3. Repeat the home, pass, shop and closet with `?ptheme=none`, `harvest`, `halloween`, and `?dress=christmas`, `newyear`.
4. One full career, and one saved mid-season on main then resumed on the new build.
5. Build the iOS app. Time the ten heaviest screens at 4x slowdown.
6. Before and after pictures to the owner. He says merge.
