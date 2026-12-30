# Run The Pub: the craft update. The shared spec (owner approved)

THE ONE IDEA: make a drink, watch it get made, critics score it, it unlocks something, make a better one.
The game is for bar aficionados, bar goers and drinkers. It ships as ONE update. Rules 8 to 9, CONFIG.version 54 to 55.
All numbers are starting points and live in config.js. The rules agent tunes them by simulation and reports what it changed.

## 1. Combos count (the heart of it)
Today the pairing moves a score by only 0-3 of 40 and crew size decides nearly everything. After this, same crew, same drink otherwise:
great about +6, good +3, fine 0, odd about -6. Crew still matters. A handful of odd pairings (6-8, fixed list) are "secretly brilliant":
they score like great and open something rare. A flop costs the money only, never stars. No score falls under 4 of 40.
The top award (36 of 40) stays rare and reachable. Awards already won and scores already given never change.

## 2. The start
- Night 1 menu: Lager, Whiskey and Cola (NEW house drink, two step pour: whiskey, cola), Whiskey shot. Calm: first few guests order beer, the
  first mixed drink a few guests in. A goal line walks through it. Nights 1-4 stay about as long and as rich as now.
- Create your own drink opens on night 2. The first one is free. Then today's prices.
- Open at the start: spirits whiskey, vodka; mix-ins cola, soda, lemon, lime, syrup; flavors bright, sweet, spiced; glasses tall, rocks;
  garnishes lemon, lime, cherry; techniques build, shake. Up to 2 mix-ins; the cocktail station gives 3.
- Work: 2 nights for a simple drink (spirit + 1 mix-in), else 3. The count shows before paying. (Before, `originals.nights` was 3 for all.)
- The Mixers upgrade stops being the door. It gives the second rail spot and Rum and Cola's line, at a lower price.
  The cocktail station gives shaker lines, a third mix-in and the stemmed glasses.

## 3. Unlocks
- ONE pure function says what is open: `openOf(cfg, S)` returning { spirits, mixins, flavors, glasses, garnish, techniques }, as arrays.
  `whyNot` and the screens use only it. `nextOf(cfg, S)` returns the 3 closest things to open, each { kind, id, how, have, need }.
- CLASSICS: 15 to find. One free TEST MIX a night (command `testmix`, shop open, before opening or after close, one per night number).
  You pick a spirit and mix-ins that are open. Result: a classic found, or a word on the pairing (goes in the "What mixes well" notes).
  A classic is found by the test mix only, never by just tapping parts, and is not a created drink: no critics, no penalty.
  A found classic can be sold on its line once that line is open. The Orange Spritz has no base spirit, so it opens with aperol and bubbly.
- What each classic opens: Vodka Soda: gin, tonic. Whiskey Sour: bourbon, bitters. Moscow Mule: rum. Whiskey Ginger: gingerbeer. Gin and Tonic: dryverm.
  Old Fashioned: rye. Rum and Cola: triplesec. Daiquiri: tequila. Martini: sweetverm. Mojito: mint and garden. Manhattan: campari. Margarita: cranberry.
  Negroni: aperol, bubbly. Cosmopolitan: coffee, espresso. Espresso Martini: midnight. Ginger ale opens at Whiskey level 2.
  scratchpad/craft/tree.mjs checked this has no dead end for ingredients.
- LEVELS: each spirit, mix-in and flavor has level 1-5 from drinks finished with it (1 point, 2 at 26+, 3 at 31+; levels at 0,1,3,6,10).
  Each level adds a little to the points that ingredient gives. Levels also open the remaining flavors, glasses, garnishes and the techniques
  stir, muddle, flame. A SAFETY NET: whatever a classic opens also opens by levels, slower, so nobody is ever stuck. Prove it with a test.
- Every unlock is said in plain words where it happens. A page never shows a wall of locks: only what `nextOf` gives.
- Each unfound classic has a clue; each found one has a line of true bar lore (short, checked facts only; skip a disputed origin story).

## 4. Technique
build, shake, stir, muddle, flame. Picked in the maker. The right one for the parts (citrus shaken, all spirit stirred, long built, herbs muddled,
orange peel flamed) adds, the wrong one costs, and a critic says so in a line.

## 5. The making, watched
During service one crew member (or the player) works at the test corner. Points fly into four meters: Taste, Looks, Kick, Twist.
INSPIRED: now and then somebody has a burst (3 to 5 ideas at once). Better skill and higher job level: more often. Its own dice.
Each perfect pour by the player adds 1 point to the stat aimed at, up to 10 a night. After close: a short tasting, then the critics. Skippable by a tap.
Two drinks in the works at once from 4 hands. (`S.lab.p` stays the first; a second is `S.lab.q`.)
fx the page reads: `idea` (as today), `inspired` { who, stat, v, n }, `ppoint` { stat, v }, `unlock` { kind, id }, `classic` { id }.

## 6. Bartender's choice
From night 3 with at least one created drink on the menu. 1 or 2 guests a night ask for a style: a flavor, sometimes with "not too sweet" and the like.
The player picks any FINISHED drink from the whole recipe book whose parts the pub can pour. A fit: they tip double the drink's price.
Close: a normal tip. Wrong: no tip and a funny line, no star loss. Three hits with the same named guest makes them a regular.
Staff leave these to the player for a while, then pour the best fit from the menu, so nobody is stuck.

## 7. Crew careers
Each job has levels 1-5: 1 point a shift, 2 more a night working on a drink; about 12 nights to top out. A level gives a small stat gain and a small raise.
Topping out opens a better job for that person: Bartender to Mixologist, Cook to Chef, Server to Floor Lead, Barback to Cellar Hand, Door Host to Head of Door.
They may also learn a second job (level 1, keeping what they know). Two topped jobs on one person open a hidden job:
Bartender + Cook = Mad Mixologist (inspired far more often); Server + Door Host = The Host With The Most (tips); Barback + Bartender = One-Person Band (does both).
Hidden jobs are never listed before they open; a "???" with a hint is fine. The old one-step training becomes one level, and a trained hire keeps it.
Hired people start at the level their stats suggest. It must not break the money: compare nightly profit over 28 nights, before and after.

## 8. Big moments
- FOLLOW-UP: a drink at 26+ can get a "No. 2" (one follow-up each). Same family, at least one part changed. Guests call it more. Critics judge it against the first: beat it for a
  bonus, fall short for a dig.
- AWARDS NIGHT: every 28 nights, after close. Your best drink of those 28 nights against four made-up rival bars (own names, never real ones).
  Win: a trophy for the room and about half a night's takings. Lose: a funny line and a number to beat. A season with no drink: a warm nudge, no scene.
- NEXT PUB: a NEW pub on the same account starts with the recipe book, found classics and ingredient levels of the others. Done on the server when the slot is opened,
  from the other slots it already reads. Expect no SQL. If SQL is needed, stop and tell the lead.
- NO DEAD ENDS: when a drink is finished the last card shows what it opened and what is closest, with one button to start the next.

## Laws
- Rules 8 and older replay exactly as before (`old-nights7.json`, pattern of `old-nights6.json`). Old saves only gain: every ingredient a pub could use before stays
  open, its drinks and awards stay. Every command must be one the server replay knows. The sim is pure and deterministic, new dice are separate.
- A stored pub stays under 32,000 bytes. Keep the new fields small.
- Start weight never over: new pub 496 KB, owns everything 531 (four own drinks and all wall pieces is about 529 now). New screens and scenes are late files through bar/late.js.
- Nothing pops in. No guide opens by itself. Under 130 draw calls. All art drawn in code. Taps 44 px. Desktop words 15 px up. 390x844, 844x390, 1440x900.
- Player words: short, plain, funny and warm. Never "rung", never "Original(s)": the tab is "Your drinks". No em or en dashes anywhere, comments too.
- Original names only. Never name another studio's game in code or copy.
- 4 cores, 15 GB, shared by up to three agents: ONE browser at a time each. Independent quick checks run side by side. Measuring scripts about a minute unless the answer needs more. Never skip a check.
- Kill only your own processes by pid. No pkill, no killall. Touch only bar/, functions/_bar/, scripts/cachebust.json.
- After edits: node scripts/rebump.mjs, node scripts/check-cachebust.mjs --update. Commit to your branch, never push.
- Commit trailer exactly:
Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01C1qwsGSXNfc8bBmU8indU8
