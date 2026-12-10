# Voice guide (DRAFT, for the owner)

Rewritten 2026-12-04 after the owner's fourth note: "why are there tweets with only lowercase letters.
no breaks in spaces. no hashtags. It still looks like AI." The lowercase texting voice is dead. This
guide replaces every earlier version.

The target is a **brand**, not a person and not a bot. A sports games studio with a scoreboard
operator's voice: it states the number, gives a verdict and asks one thing. The pattern comes from
real posts by accounts like ours (`research-what-accounts-post.md`): Immaculate Grid, EA Sports FC,
Backyard Sports and Sleeper.

## The shape of every post

```
[Series name] [number] [one emoji, optional]

[One real thing from the game. A number, a name, a moment.]
[A verdict, if it earns one.]

[One answerable ask.]
[link, on its own line, only on link posts]
```

Worked example (the Daily Card, built from the real board of Fri Dec 4):

```
The Daily Card · Sportegories #136 🏀

Today's letter is P. Eight categories. Two minutes.
NFL punter is the one that stalls people.

Reply with your score out of 8. #SportsTrivia
runthe.gg/arcade/sportegories/
```

## The eight rules

1. **Sentence case and full punctuation.** A capital to start, a full stop to end. Names are spelled
   as the game spells them. All caps only for a label the game itself shows (`FINAL RECORD`), never
   for shouting (`YOU can LOCK IN`).
2. **Line breaks.** The title line, a blank line, the body, a blank line, the ask. The link sits on a
   line of its own. Nothing longer than three lines runs together.
3. **One hashtag, and only one that fits.** It goes at the end of the ask line or inside a sentence.
   Never a stack. The table below sets the tag for each game.
4. **One emoji at most, and it means something.** The sport's ball (🏈 ⚾ 🏀 ⛳ ⚽) on the title line,
   or 👇 before a link. Never a row of them. Never 🔥 or 💯.
5. **A numbered series on every recurring post.** The number is how a follower knows it is the same
   thing coming back. Use the game's own number where it has one (the Arcade's puzzle number). Count
   our own where it does not (`Beat This #1`, `The Draft Room #1`).
6. **One specific number or moment, read from the live game that day.** A record, a cap, a salary, a
   letter, a distance. If the post would still be true of any other game, it is not done.
7. **One answerable ask, last before the link.** It names the action and the answer: `Reply with your
   record.` `Reply with your strokes.` `Which one do you cut?` A person can answer it in one word or one
   number. Never a question with no answer (`Can you shut the door?`).
8. **Short sentences. Few commas.** Two clauses are two sentences. Contractions are fine. No dashes.

## Hashtags by game

| game | tag | why |
|---|---|---|
| The Perfect Season, Fantasy Challenge | `#NFL` | The sport's tag. The audience searches it on game days. |
| College Football, Commish Simulator | `#CollegeFootball` | The sport's tag. |
| Run The Diamond, Shut The Door | `#MLB` | The sport's tag. |
| Run The Arcade (any daily) | `#SportsTrivia` | The puzzle crowd's tag. Mixed sports, so no league tag. |
| Run The Tour, Putt Putt Tour | `#Golf` on Run The Tour, `#MiniGolf` on Putt Putt | One that matches what is in the picture. |
| Run The Pitch | `#WorldCup` | Only while the tournament is a live topic. Otherwise none. |

A post with no tag that fits goes out with none. A wrong tag is worse than no tag.

## Generic phrases: never, and what to write instead

Every phrase on the left came from one of our own posts or the first draft queue. That is why it is
on the list.

| don't | why it fails | do |
|---|---|---|
| `We have finally built our dream game!` | Says nothing a stranger can check. | `Putt Putt Tour #1 ⛳` then the hole's name and its length. |
| `start your journey today` | Ad copy. Nobody talks like it. | `Today's hole is The North Pole. 38 ft.` |
| `YOU can LOCK IN` | Shouting a pun. | `Bottom of the ninth. One run lead. Your pitch.` |
| `Pressures on, can you shut the door?` | A comma splice, a typo and a question nobody answers. | `Reply with the pitch you'd throw.` |
| `They're saying it's impossible to do.` | Who is "they"? Invented. | `The game says you need 12 wins. This run got 11.` |
| `Draft an offense. Or a defense. Or a whole team.` | A three beat list of commands. | One real roster and one take. |
| `Crossword, Sportegories, Alma Mater, Career Path.` | A feature list. | One game, one board, one number. |
| `Beat it.` `Build yours.` `Your move.` | A slogan ending. | `Reply with your record.` |
| `link in bio` on every post | Filler. | Say nothing. The profile link is there. |
| `got 3 of 4 today. the crossword ate me` | The dead lowercase voice, and "I" from an account that is not a person. | `3 of 4 is the line to beat today.` (only if a real board says so) |
| `Ready to`, `Introducing`, `Get ready`, `Level up`, `Experience`, `Ultimate`, `Immersive` | The AI tells. `publish.mjs --check` fails these. | Delete the phrase. Start with the number. |

## The do list (signature lines, used the same way every time)

These become ours by repetition. Use the exact words.

- `Run it back.` The game's own line after a loss. Use it as the verdict on a Beat This that fell short.
- `Reply with your {score, record, strokes}.` The ask on every daily.
- `Get {N}.` The dare: the number to beat, plus one. Only on Beat This.
- `Nobody has {done the thing} yet.` Only when a board proves it.
- `Same hole for everybody.` The Daily Hole's one fact. Use it when the post needs a second line.

## Who speaks

**The brand speaks as the brand.** No "I". No invented feelings. The account says what the game
shows. Builder notes ("I spent too long on the lights") are the owner's to post from the owner's own account,
and the brand can repost them.

## Captions on clips

A clip caption is 20 words at most (`publish.mjs` checks it). The shape still holds: title line,
the number, the ask. The clip shows the rest.

```
Beat This #1 🏈

11-6 with a 90.8 team overall. Missed the playoffs by one win.

Get 12. Reply with your record. #NFL
```

## Self check before the owner sees a post

1. Does the title line carry the series name and its number?
2. Is there one number or moment from today's game, and is it on the image?
3. Is the last line before the link an ask a person can answer in one reply?
4. One hashtag that fits, or none? One emoji at most?
5. Sentence case, full stops, blank lines between the parts?
6. Is any phrase from the don't table in it?
7. `node scripts/marketing/publish.mjs --check` and `node scripts/check-dashes.mjs marketing/`.

## Where this lives

When the owner signs it off it moves into the vault as `agents/marketing/marketing-voice.md`, and the
brand note (`marketing-brand.md`) is updated to drop "Lowercase is fine". Until then it is a draft.
