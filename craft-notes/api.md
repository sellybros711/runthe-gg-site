# Run The Pub, rules 9: the interface the screens build on

`LAB` is `bar/lab.js` (already lent to labpage.js as `R`). `S` is a night (`lent.S`) or a stored pub for the functions marked (pub too).
Send with `command(S, name, ...)`. A refused command changes nothing: ask the matching "why not" helper first.
Everything below is gated on `S.rules > 8`. A night on 8 or below plays as it did.

## THE SESSION (new, wins over anything older below it. Final shapes)
Nothing about a drink in the works happens in service. No `idea`, `thimble`, `inspired` or `ppoint` fx on rules 9, no `S.lw2`, no `result.lab.work`. A drink takes `LAB.nightsOf` (2 or 3) SESSIONS, one for each drink a night number:
one after close of night 5 is night 5's, one the next morning is night 6's. So a drink started after close can have its first session at once and its second in the morning.
- Command `craft`, and `craft 'q'` for the second drink: runs the session that is due. The whole of it is worked out at once, nothing depends on it being watched.
- `LAB.craftNot(S, CONFIG, q)` gives '' or: `shut` (not shop time, or rules 8) `none` (nothing there) `ask` (a session is waiting for its answer) `ready` (finished, name it) `done` (had this night's) `parts` (this page cannot read it).
- `S.lw` is the last session run, and is there until the night is over (a refresh plays it back too). Undefined before the first one:
  ```
  { id,                          the drink's id. S.lab.p or S.lab.q has it: find it by id
    n, of,                       this is session n of of
    last,                        1 on the final one, else 0. After it LAB.ready() is true: straight to naming
    aim,                         'taste' | 'looks' | 'kick' | 'twist', what the player aimed at
    pours,                       0 to 10, saved up perfect pours. They go in FIRST, one point each, all on `aim`
    beats: [{ who, stat, v, run?, hush?, sip? }],
    ask?,                        1 or 2 while it waits for an answer. Gone once answered
    asked?: { q, a, at },        once answered: question, answer (null if nobody did), and the index in beats of the first one after it
    from: { taste, looks, kick, twist }, to: { ... },     points before and after. While `ask` is there `to` is as far as it has got
    auto? }                      1 if it ran by itself at opening. Do not play it
  ```
  `from` + `pours` on `aim` + every beat's `v` = `to`, always.
  `who`: 'you', or a slot (`server`, `cook`...). `stat` one of the four. `v` is a whole number, 1 or more.
  `run`: Inspired! 3 to 5 ideas at once, `v` is all of them together with the one that set it off. At most one a session, sometimes none.
  `hush: 1`: they nearly had it and did not. `v` is that beat's ordinary points. Up to 2 a session, and never after a `run`. A session always has at least one `run` or `hush`.
  Hold the breath the same way before a `run` and before a `hush`: the player must not be able to tell.
  `sip: 1`: this one had a taste of it and said something. Three a session, near the end.
  6 to 15 beats and 3 sips. Nothing says how many are coming: do not show a count.
- THE QUESTION. Session 2 asks question 1, session 3 asks question 2. Session 1 never asks. It comes about halfway: `craft` leaves the beats up to there and `ask`. Send `advise`, `S.lw.ask`, answer: the rest is added to the
  SAME `S.lw.beats` from `S.lw.asked.at`, `to` is final. Answers are the keys of `LAB.ASKS[ask - 1]` (`push` `smooth` `leave`, then `dress` `odd` `simple`). `LAB.asking(S, CONFIG, q)` still gives the number, now only while a session waits.
  Leaving it (the sign, or Open tomorrow) finishes the session with no answer, which is a fine answer. `scrap` while it waits throws the drink and the session.
- THE LINE TO BEAT. `LAB.bestSoFar(S.lab)` gives `{ taste, looks, kick, twist, total }`, the most points any drink in the book has in each and altogether, or null with an empty book. Same points as `from` and `to`.
  `LAB.fillOf(points)` gives 0 to 1, how full to draw a glass. It never reaches 1.
- SAVED UP POURS. `S.pours` is how many are saved, 0 to `CONFIG.originals.pours` (10). Every perfect pour by you adds one, drink in the works or not, from night one. The next session takes them all, whichever drink. Kept from night to night.
- FORGOT IT. At the sign every session still due runs by itself with no answer. `S.auto` = `[{ id, n, of, last }]` (missing when there was none), the same in `result.lab.auto`, and one fx `worked` `{ id, n, of, last }` for each. Its text is the short
  line, for under a title like "Your new drink". play.js shows it as a toast already. `last: 1`: that drink is ready to be named after close.
- labpage.js has a plain `data-craft` button ("Work on it now") so the rules can be played before the scene is in. Replace it with the scene.
- A drink half made in an older pub carries on: the nights it has had count as sessions, and the next one is due the first morning.
- Careers: a night's worth of `craft` points for each night number with a session. They land at the next close, in `result.careers` as before.

## Commands
| command | arguments | when |
|---|---|---|
| `craft` | nothing, or `'q'` | shop open, one a night number for each drink. See The session |
| `testmix` | spirit, `'soda+lime'` (1 to 3 mix-ins joined with +) | shop open (before opening or after close), night 2 on, one a night number |
| `create` | `'c'`, spirit, flavor, `'lemon+syrup'`, `'glass:garnish:aim:technique'`, and `':h7'` after the technique for a No. 2 of `h7` | shop open, night 2 on. No technique given: the plain one for it is used |
| `advise` | `S.lw.ask`, answer | while a session waits for it. A third argument is ignored |
| `launch` | name, line, and `'q'` for the second one | as before. Rename: no line |
| `scrap` | nothing, or `'q'` | as before |
| `menu` | as before | a found classic goes on free, its unlock and intro waived, once its line is open |

## "Why not" words
- `LAB.whyNot(S, CONFIG, spirit, flavor, [mixins], glass, garnish, aim, technique, of)` gives '' or one of:
  `early` (before night 2) `busy` (no free hands for another) `spirit` `partner` `many` (2 without the cocktail station, 3 with it) `way` `glass` `garnish` `tech` `aim` `follow` (not a drink that can have a No. 2, or nothing in it is changed) `cash`.
- `LAB.mixNot(S, CONFIG, spirit, [mixins])` gives '' or `shut` `early` `done` (had tonight's) `spirit` `partner` `many`.
- `LAB.lineNot(S, CONFIG, mixinIds, glass, line)` as before: `closed` `rail` (three mix-ins, or a stemmed glass) `full`.

## What is open, and what is next (pub too)
- `LAB.openOf(CONFIG, S)` gives `{ spirits, mixins, flavors, glasses, garnish, techniques }`, arrays of ids. The only place that says.
- `LAB.nextOf(CONFIG, S, n = 3)` gives the closest `[{ kind, id, how, of, have, need, level? }]`. `kind` is a key of openOf.
  `how: 'level'`: `of` is the ingredient or flavor to use, `level` the level it needs, `have` of `need` points.
  `how: 'classic'`: `of` is a classic that could be mixed tonight. Show its clue, not its name. `how: 'station'`: buy the upgrade `of`.
- `LAB.pointsOf(CONFIG, S.lab)` gives `{ id: points }` for spirits, mix-ins and flavors. `LAB.levelAt(CONFIG, points)` gives 1 to 5. The thresholds are `CONFIG.originals.levels.at`.
- `LAB.TECHS` = build, shake, stir, muddle, flame. `LAB.techOf(tech, [mixins], garnish)`: 1 right, 0 no harm, -1 wrong. `LAB.plainTech(CONFIG, S, [mixins])`: the one it takes if nobody picks.

## Classics
- `LAB.classicsOf(CONFIG)`: the 15 ids. Found: `S.lab.cl` (may be missing). `LAB.mixable(CONFIG, S)`: unfound ones whose parts are all open now.
- `bar/lore.js` (late file) exports `CLASSICS[id] = { clue, lore }`. What each opens: `CONFIG.originals.unlock.classics[id]`, a list of `'kind:id'`.
- After a taken `testmix`: `S.mixed = { b, i, word, d?, open? }`. `word`: `classic` (new, `d` its id, `open` = `[{ kind, id }]` it opened), `hunch` (one of the secretly brilliant odd ones), `great` `good` `fine` `odd`. `d` alone with another word: a classic already found, or a classic not on the list.
- Both parts' pairings are now in the notebook (`LAB.knows`, `LAB.lineSays`).

## The work
- `S.lab.p` is the first in the works, `S.lab.q` the second. Same shape, plus `h` (technique). When p leaves, q becomes p. `LAB.benches(S, CONFIG)`: 1 or 2.
- `LAB.nightsOf(CONFIG, p)`: 2 or 3. Works with `{ i: [mixins] }` before it is paid for. `LAB.costFor(S, CONFIG)`: 0 for the very first.
- A drink in the book has `cut`, the id of the mix-in left out (`cut: 'lime'`), only when the crew's "keep it simple" took one out. Kept in the short form, in the next pub and in a pub moved in.
- `LAB.ready(S, CONFIG, 'q')` and `LAB.asking(S, CONFIG, 'q')` for the second. `S.lw` is the last session, see above.
- `LAB.wordOf(CONFIG, spirit, flavor, [mixins])` is the word it is judged by (a secret pair is `great`). `matchOf(...).word` is what the crew would say.
- Critics' reasons (`S.lc.y`, per critic) add `beat` and `short` (Hettie, a No. 2 against the first) and: `pair` `pairbad` (Hettie), `tech` `techbad` (Barnaby), `secret` (Iggy). `labpage.WHY` needs a line for each.

## fx
- `worked` `{ id, n, of, last }`, text is the line to show: a session that ran by itself at the sign.
- `unlock` `{ kind, id }` once for each thing opened (a test mix or the critics' night).
- `classic` `{ id }`, text is its name.

## The night's result
- `result.lab.auto` see The session, `result.lab.cards = { id, c }`, `result.lab.open = [{ kind, id }]` what the critics' scores opened.

## Config
`CONFIG.originals`: `simple` 2, `nights` 3, `from` 2, `hands` 4 (for two at once), `pair`, `tech`, `levels { at, give, add }`, `secret`, `unlock { start, stem, classics, levels }`. `CONFIG.calm.beers`: orders of beer before the first mixed drink on night one.

## Careers
- `promote` role, job: shop open, a job in `careerOf(S, CONFIG, role).can`. The same command starts a second trade and goes back to an old one. Free. They keep every point.
- From `sim.js`: `careerOf(S, CONFIG, role)` gives null (no career on rules 8) or `{ job, name, level, have, need, can: [job], known: [{ job, level }], stat, raise, spark, tips, both }`. `need` is null at the top (level 5). `can` holds everything they could switch to, a better or a hidden job only once it is open.
- `CONFIG.careers.jobs[job]` = `{ name, from?, does?, hidden? }`. Never show the name of one with `hidden` unless it is in `can` or `known`. `from` is what has to be topped out.
- `statsOf(S, CONFIG, role)` and `payOf(S, CONFIG, role)`: their ratings and wage as they are tonight, job and all. `crewStats` and `wageOf` are what they came with. Use the first two on screens.
- `result.careers` = `[{ role, job, level, opens: [job] }]` for whoever went up tonight. `S.career[role]` = `{ j, p: { job: points } }`.
- `role` is the slot (`server`, `server2`, `bartender`, `bartender2`, `security`, `cook`, `barback`). Points: `CONFIG.careers.shift` a shift, `craft` more for each night number with a session.
- What they do on the floor is still `V.job`. A better job changes how well, not where. Only `oneband` (`V.both`) serves and clears.

## Bartender's choice
- `S.bc` is there on a night that can have one (night 3 on, one of your own on the menu). `S.bc.log` = tonight's answers `[{ who, d, k, tip, hits, reg? }]`, also `result.lab.choice`.
- `asksNow(p)` from `sim.js`: this guest has left it to you and has nothing yet. `p.ch = { who, t, no?, best?, d? }`: `t` a flavor id, `no` one of `sweet` `strong` `long`, `best` the best answer in your book, `d` what you picked. `p.name` is a named guest from `CONFIG.originals.choice.who`, with a look of their own.
- `LAB.wishOf(p.ch)` is what they say: "Something smoky. Not too sweet. You pick." They wave first like anyone: show it once `p.taken`.
- Command `choice` patron id, drink id: any drink in `S.lab.d` for which `LAB.pickNot(S, cfg, id)` is '' (else `book`: cannot be read, or `station`: needs the cocktail station). Use `lent.ctx.cfg`, not `CONFIG`: your own drinks are only in the night's copy. It takes their order too. It can be changed until it is poured. Refused when the crew already have it.
- `LAB.fitOf(S, ctx.cfg, p.ch, id)`: 2 a fit (tips double its price), 1 close (a normal tip), 0 wrong (no tip). Do not show the number before they pick: the drink's flavor and parts are the clue.
- One off the menu is made at the rail, on a line `bc0` or `bc1` in `ctx.map.stations` (in the `rail` group, so `groupLines` and `wellOf` have it) until it is served.
- Until you pick, `p.want` is the best fit on the menu. Serving that answers them too. The crew leave them for `CONFIG.originals.choice.staffS` seconds, then pour it.
- `goalOf` gives `act: 'choice'` with `id` and `d` when it is the next thing.
- fx `choice` `{ id, who, d, fit, tip, hits, reg? }`, text is their name. `reg: 1`: that was the third hit and they are a regular now. `S.lab.ch[who]` is the hits, 1 to 3. A regular has `p.ch.reg`, comes every other night, has one of your own drinks first and tips a quarter more.

## A No. 2
- `LAB.canFollow(CONFIG, S.lab, d)`: this drink can have one (26 or more, no No. 2 yet, not one itself). Same spirit and flavor, different mix-ins. `LAB.followName(CONFIG, d.nm)` is a name that fits. `d.o` is the first one's id.
- Asked for by name `CONFIG.originals.follow.call` times more. Beating the first adds `follow.beat` to Hettie's score.

## Awards night
- Every `CONFIG.originals.awards.every` (28) nights, at close: `result.awards` = `{ id, nm, c, rivals: [{ name, c }] best first, won, pay, beat? }`, or `{ none: 1 }` with no drink scored in those 28 nights (a nudge, no scene). `pay` is already in the cash. `beat` is the number to beat, only on a loss. A tie is a win.
- `S.lab.tr` = the night numbers won, one trophy each (may be missing).

## The next pub
- A new pub on an account with others has `lab.from` drinks in its book already: scores, no counts, no awards, no `at` (never judged here, so no date to show). Their classics (`lab.cl`), levels and notebook come too. Its first created drink is still free. The server does it when the slot is first opened and on a reset. The page does nothing.

## Night one
Lager, whiskey shot, Whiskey and Cola on `mix0`. `tap1` (amber) opens on night 2 by itself. `mix0` needs no upgrade now. Mixers opens `mix1`.
A pub that had its mixers or cocktail station before rules 9 has `S.all = 1`: every spirit, mix-in, flavor and garnish is open.
