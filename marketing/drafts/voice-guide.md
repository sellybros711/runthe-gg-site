# Voice guide (DRAFT, for the owner)

The goal: a post that reads like the guy who built the game typed it on his phone. The brand note
says so already ("casual, confident, hype saved for the big moments"). This guide makes it
checkable.

## The owner's own words

Taken from this project's notes and chats. These are the only voice samples I treat as real.

| his words | what it shows |
|---|---|
| "i'd rather just find ways to bring more users to the game" | Plain. Goes straight to the point. No setup. |
| "feel like they look like AI" | He judges by feel, in one short line. |
| "I need the video to be 4:5 not 5:4" | Exact about the thing, casual about the rest. |
| "Can we please remove the first clip ... and start with the next shot" | Asks for one specific change at a time. |
| "approve P1 and queue it" | Short orders. |
| "merge what's needed to get merged" | No ceremony. |
| "make the whole game dark" | Four words. |
| The game's own copy: "Nobody found the end zone." | Short and dry. |
| "Nobody drafted better." | A verdict, not a description. |
| "It's meant to be very hard, and almost nobody gets there first try." | Honest about difficulty. A brag with a straight face. |
| "Don't like the draw? Re-spin the year or the team for $5M, then $10M, then $15M." | A question, then the answer, in the game's own terms. |
| "Nobody has entered this week. Being first is the prize." | Spots the funny angle and says it flat. |
| "Nobody is calling this but you. Kickoff." | Hype saved for the moment, then one word. |

**What I take from them.** Short. Concrete. Dry more than loud. Contractions. Verdicts. A number
when there is one. Nobody over-explains. The hype is a single word at the right moment.

I do not have his posts on X (the app was set up to post only, and I cannot open x.com from here).
If he sends 10 to 20 of his own posts, texts or voice notes, this table gets better. That is the
fastest fix there is.

## What read as AI in the first batch, and why

1. **The same rhythm in every post.** Three short commands in a row ("Spin a nation. Draft a squad.
   Take them to the World Cup."). People do not write three-beat lists. Models do.
2. **Slogan endings.** "Beat it." "Build yours." "Chase a perfect season." Nobody ends a text that way.
3. **A feature list instead of a moment.** "Crossword, Sportegories, Alma Mater, Career Path."
4. **Nothing specific.** No real score, no name, no number from a run. A caption with no real thing in
   it is the clearest tell.
5. **"Link in bio" on every post.** A fill in line.

## Do and don't, side by side

| don't (the first batch) | do (the same idea, with a real thing in it) |
|---|---|
| Draft an offense. Or a defense. Or a whole team. Then try to win every game. | 17-0 with a $140M cap. the QB cost $9M. |
| Spin a year and a school. Build a roster on an NIL budget. Chase a perfect season. | 12-0 on $11M of NIL money. the whole thing rides on one running back |
| Four free sports puzzles every day. No account. Crossword, Sportegories, Alma Mater, Career Path. | got 3 of 4 today. the crossword ate me |
| Sportegories gives you one letter, 8 sports categories and two minutes to fill them. | today's letter is R. i got 6 of 8 and could not find a single R in baseball |
| Week 14's open. Lineups lock at the first kickoff, so don't leave it for sunday. | lineup's in for week 14. kicker's my captain. that's either genius or a mistake |
| New mini golf hole every day, and it's the same one for everybody. | today's hole is a sharp dogleg and i took a 6. what'd you shoot |
| Snow's on the first tee now. | added snow to the first tee. spent way too long on the lights |

(Every "do" line above is a **shape**, not a post. The numbers are placeholders. A real post is only
written from a real run.)

## The rules

**Do**
- Start with the thing: the score, the pick, the number. Not the game's name.
- Write one idea. Stop.
- Say a verdict. "That was a mistake." "Worth it."
- Use contractions, lowercase where it feels right, a fragment where a sentence would be stiff.
- Save one exclamation mark or one all caps word for a moment that earns it (a 17-0, a record).
- Ask a real question people can answer in one reply, or give a number to beat.
- Vary the shape from post to post: one long, one three words, one a question, one a plain number.
- Use "nobody" and "almost nobody" for rare feats, as the game does.

**Don't**
- No three part lists of commands or adjectives.
- No slogan to close ("Beat it.", "Build yours.", "Your move.").
- No list of game names or features.
- No "link in bio" as a fill in. Say where to go only when it matters.
- No hype words (the check list in `publish.mjs` and the brand note), and no stacks of emoji.
- No "I" or invented feelings unless the owner said them. The account is not a person it is not.
- No dashes. No headline with a colon.
- Never post a score, name or number that was not read from the game that day.

## Self check before any post goes in front of the owner

1. Is there one real thing in it (a score, a name, a roster)? If no, stop.
2. Does it end on a plain word, not a slogan?
3. Is it a different shape from yesterday's post and the one before?
4. Could a stranger have written it about any game? If yes, add what is only true of this one.
5. Read it aloud. If the owner would not say it at a bar, cut it.
6. `node scripts/marketing/publish.mjs --check` and `node scripts/check-dashes.mjs`.

## Where this lives

When the owner signs it off I move it, with the strategy, into the vault as
`agents/marketing/marketing-voice.md` and update the brand note. Until then it is a draft.
