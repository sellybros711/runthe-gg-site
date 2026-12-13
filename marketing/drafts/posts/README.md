# Sample posts in the brand system (DRAFT, for the owner)

Five finished posts, built 2026-12-04 to the rewritten voice guide (`voice-guide.md`, PR 1240) and the
Broadcast frame (direction A) with the pixel wordmark as the sign off. **Nothing here is queued.**
Each one is for the owner to approve, change or kill. Rebuild every image and the clip with:

```
node scripts/marketing/brand/posts.mjs
```

Every number is in `DATA` at the top of that script with where it was read from. On the day a post
goes out the data is read again from the live game, and the series number is the next one.

## The five

| # | series | asset | link post? |
|---|---|---|---|
| 1 | The Daily Card | `daily-card-sportegories-136.png` | yes |
| 2 | Beat This | `beat-this-1-clip.mp4` (4:5, 16 s), still `beat-this-1.png` | yes |
| 3 | The Draft Room | `draft-room-1.png` | no |
| 4 | Daily Hole | `daily-hole-1.png` | yes |
| 5 | A season drop | `season-3-winter-wonderlinks.png` | no |

Three link posts, inside the cap of three a week. All five pass `publish.mjs --check` (no AI tells,
under 280 characters, one emoji at most, the clip caption at 20 words).

### 1. The Daily Card · Sportegories #136 (Fri Dec 4)

```
The Daily Card · Sportegories #136

Today's letter is P. Eight categories. Two minutes.
Two of the eight are rated hard.

Reply with how many you got out of 8. #SportsTrivia
https://runthe.gg/arcade/sportegories/?utm_source=x&utm_medium=social&utm_campaign=daily-card
```

The real board for Dec 4: letter P, the eight categories and their tiers, redrawn in the brand type.
136 is the game's own puzzle number. This post only works on its own day: the shot
(`shots/sportegories-data.mjs`) reads the next day's board in a minute.

### 2. Beat This #1 (clip)

```
Beat This #1 🏈

11-6. Team overall 90.8. Missed the playoffs by one win.

Get 12. Reply with your record. #NFL
https://runthe.gg/football/?utm_source=x&utm_medium=social&utm_campaign=beat-this
```

The clip opens on the result (the payoff first), then plays the real season week by week, then
closes on the card. The game screen is cut to the scoreboard and the season grid. The Skip button, the
ad band and the sign in box are left out.

### 3. The Draft Room #1

```
The Draft Room #1 🏈

$44.8M on Austin Ekeler. $4.9M on Bryan Gilmore.
Six players. $140M cap. 5-12.

Which one do you cut? #NFL
```

A real scripted run. Every salary and points per game is the game's own, and the six add to $139.4M
of the $140M cap. The card marks the most expensive player (blue) and the lowest scorer (red). That is
the argument: the obvious cut is not the only answer.

### 4. Daily Hole #1 (Fri Dec 4)

```
Daily Hole #1 ⛳

The North Pole. 38 ft and 2 in uphill.
Same hole for everybody today.

Reply with your strokes. #MiniGolf
https://runthe.gg/golf/?putt=daily&utm_source=x&utm_medium=social&utm_campaign=daily-hole
```

A crop of the real hole on Dec 4. Only the hole: the timer, the stroke counter and the tip line are
cut away. Like the Daily Card, it is only true on its day.

### 5. Run The Tour · Season 3

```
Run The Tour · Season 3 ❄️

Winter Wonderlinks is live. It runs to Feb 1.
A Snowman waits at the top of the track.

Reply with your score on today's course. #Golf
```

Winter Wonderlinks starts today (Dec 4) and runs to Feb 1, per the season table in `golf/index.html`.
The line under the title is the season's own launch line. The crop is the live home screen in its
winter look, with the HUD and the golfer panel cut away.

## Named series

One name, one frame, one caption shape, one day. The number counts up from #1 on the first post that
goes out, except where the game has its own number.

| series | what | day | number | ask | tag |
|---|---|---|---|---|---|
| **The Daily Card** | Today's board of one Arcade daily (Sportegories first, then Alma Mater, Career Path, the Crossword) | Mon, Thu | the game's puzzle number | `Reply with how many you got.` | `#SportsTrivia` |
| **The Draft Room** | A real roster with every salary, and one question | Tue | ours, from #1 | `Which one do you cut?` | `#NFL` or `#CollegeFootball` |
| **Beat This** | A real run's record as the number to beat (football, college, the Diamond in turn) | Wed, Sat | ours, from #1 | `Get N. Reply with your record.` | the sport's |
| **Daily Hole** | Putt Putt's hole of the day | Fri | ours, from #1 | `Reply with your strokes.` | `#MiniGolf` |
| **Sunday Board** | The week's top scores with public display names (the owner said yes) | Sun | ours, from #1 | `Beat it by Saturday.` | none |
| Drops | A season, a mode or a game the first time it is shown. Takes that day's slot. | as they come | the game's own (Season 3) | one | the sport's |

One post a day at 10am Pacific. Never two days running on the same game.

## Profile kit

| piece | file or text | status |
|---|---|---|
| Avatar | `assets/runthegames-social-avatar_1024.png` (the R mark) | keep as is |
| Header | `profile-x-header_1500x500.png`: the wordmark, one line, the five series names | new, to approve |
| Bio | `Free sports games in your browser. No download. A new daily puzzle and a new Daily Hole every day.` (99 characters) | to approve |
| Link | `runthe.gg` | keep |
| Pinned post | the Beat This #1 clip with the text below | to approve |

Pinned post text:

```
Run The Games 🏈

Free sports games in your browser. No download.
This run went 11-6 and missed the playoffs by one win.

Get 12. Reply with your record.
runthe.gg
```

The header leaves the bottom left empty because X lays the avatar over it on phones.

## What changed from the last samples

- Sentence case and full stops. The lowercase voice is gone.
- A title line with the series and its number, a blank line, the detail, a blank line, the ask.
- One hashtag that fits the game. One emoji at most.
- A finished frame on every image. No raw phone screenshots, no sign in buttons, ad bands or empty
  input boxes.
- No "I". The brand speaks as the brand.

## Still open

1. Approve, change or kill each of the five. Then the PR 1237 queue is replaced with the approved ones.
2. The header, the bio and the pinned post.
3. About 10 more screenshots of posts from accounts like ours (NYT Games, Sporcle, MLB The Show,
   Madden, EA College Football, Underdog, Golf Clash) to finish the research.
4. The X Analytics export (last 28 days) for the audit.
