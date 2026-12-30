# The drawn scenes: how to drive them (rules 9)

Late files, never in the start: `bar/making.js` (loaded by labpage.js), `bar/tally.js` (pure sums), `bar/session.js` (the making session and its tasting, loaded at the first session), `bar/awardsnight.js` (loaded when a trophy stands or an award is due).

Nothing of a drink in the works is drawn while the pub is serving: no meters, nobody at work, no points. `S.lw` is the only thing the scene plays.

## The session: what the page does
    send('craft')                      // or craft 'q'. LAB.craftNot says why not
    labp.session(then) || then()       // plays S.lw. `then` runs once, when it is over or skipped
- `labp.session` (labpage.js `session`) works out the rest: `way` from the drink, `best` from `LAB.bestSoFar(S.lab)`, the ink, who is on the crew, and the question.
- THE QUESTION is inside. At the end of the first part it shows the same question labpage has (`asked(k, p)`), waits, sends `advise` and plays on from the longer `S.lw`. Never open your own dialog for it. A skip stops at it too.
- `S.lw.last` set: the tasting follows in the same scene, then `then`. Open naming in `then` (`if (S.lw.last) openNaming()`). Nothing is said of the score.
- False: there is nothing to play (no `S.lw`, an `auto` one, or the scenes file is not here yet) and `then` was not called.
- `S.lw.auto`: the page must not play it.
- 15 to 25 s, the same session always plays the same. The question waits for as long as it takes, on top.
- Taps, "Skip" and the mute are its own. `document.body` has `mwOn` while it is up; `show.busy()` is true.

Below it, if you need it on made-up numbers:
    show.session({ lw, way, best, crew?, ink?, ask?(k) -> [title, line, [[key, label, small]]], advise?(k, answer) -> lw }, then)

## Awards Night
`show.closing(then)`: true when `S.result.awards` is there and not `{ none: 1 }`; false plays nothing. play.js calls it at the top of showResults. Shape as in api.md. `S.lab.tr` is the trophies that stand. A rival is looked up by name (12 known: drink, look, glass, losing line); an unknown name gets a spare set, the same one every time.

## fx (play.js hands each fx to labp.fx first; true means it was used)
`unlock` { kind, id } and `classic` { id, line? }. They wait for service to end and no scene, and become one card. Told once each: call `show.told(list)` with what a test mix already showed (`result.lab.open`), and it is not shown twice.

## Other calls
- `show.cards([{ kind: 'classic', id, line } | { kind: 'unlock', of: 'mixins', id }], done)`, `show.note({ small, head, line, art, ok }, done)`
- `show.play({ len, start, step(dt, t) -> movie, stop, tap? }, then)`: a scene of your own, with the dip to dark
- `show.busy()`; `classicArt(id)`; `trophyArt(n)` from awardsnight.js

## Join notes
- The note jar in labpage.js still fills by `S().lw.n`, which counted working nights before and counts sessions now. Look at what it should show.
- `lent.part(kind, id)` and lore: as before.
- Room is left beside `craft` for training: `show.session` takes any crew and any beats, nothing in it knows what a drink is but `way` and the ink.

## Harness
`/bar/?play&noopening&making` puts it on `window.__making`. `node bar/test/making-browser.mjs [390|844|1440]` drives everything.
