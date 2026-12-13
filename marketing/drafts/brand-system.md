# RunThe.GG social brand system (DRAFT, for the owner)

Drafts only. Nothing here posts. This replaces the "write like the owner" brief: the target is a brand
someone recognises before they read a word, that looks like a real sports games studio.
Supersedes the raw screenshot posts in `sample-week/` (those stay as a record of what not to ship).

**Built 2026-12-04:** direction A with B's wordmark as the sign off, for five posts and the X header.
See `posts/README.md` and `scripts/marketing/brand/posts.mjs`.

## What the brand already is

It already exists in the repo, so the system builds on it:

- **Logo:** the pixel "RUN THE GAMES" wordmark (white and green) and the R mark with a play button in it
  (`assets/wm-stacked.png`, `assets/runthegames-icon_512.png`, `assets/runthegames-social-avatar_1024.png`).
- **Colour:** navy `#0d1128` and `#0a1626`, green `#6EE84E`, cyan `#66D3DE`, red `#f85858`, ink `#f1f5fb`.
  The red, green and cyan bars under the wordmark are the brand's signature (three short stripes).
- **Type:** Anton for headlines and numbers, Archivo for everything else.
- **Profile kit, partly built:** an avatar (`runthegames-social-avatar_1024.png`) and an X header
  (`runthegames-x-banner_1500x500.png`) are already in `assets/`.

## The principle: a template, and the real moment inside it

Every post is a branded frame holding **one real thing from the game**, cropped to the moment: a
score, a record, a board. Never a raw phone screenshot. A viewer should know it is Run The Games from the
frame alone (colour, type, the stripes, the footer).

Rules for what goes inside a frame:
- Only the moment: the score, the letter, the roster. **No** sign in buttons, ad bands, error lines, empty
  input boxes, status bars or browser chrome.
- The data is real and read from the game. Where the game's own screen would carry clutter, the frame
  **redraws the same data in the brand type** (this is how the mockups below were made). Where the game's
  own art is the point (a hole, a first tee, a pitch), the frame holds a **crop** of the real capture.
- One idea per frame. Big numerals. Readable on a phone at thumbnail size.

## Three visual directions

All three show the same two real posts: the Daily Card (Sportegories, Thu Dec 3, letter D) and Beat This
(a Perfect Season run, 11-6, 90.8 overall). Overview: `brand/directions-overview.png`.

| | direction | feel | best at | watch out for |
|---|---|---|---|---|
| **A** | **Broadcast**: a scorebug bar up top (mark, series name, date), scoreboard tiles, a footer with the stripes | A sports network. The cleanest and the easiest to run for years: every format is the same bar with different tiles. | Stats, scores, rosters. | Least distinctive on its own. |
| **B** | **Arcade**: the pixel wordmark large on a grid floor, stepped pixel panels, a scanline | Most "Run The Games", because it uses the logo itself. | Brand recognition and games with pixel art (golf, putt). | Busier. The wordmark takes space at the top. |
| **C** | **Programme**: light paper background, huge Anton numerals, a navy header | A print sports programme. It stands out in a dark mode X feed. | Big numbers, headlines. | Light cards clash with the dark brand and the game screens. |

**My recommendation: A as the system, with B's pixel wordmark as the sign off on key posts** (the Sunday
board, the pinned post, the trailers). A is the one that stays readable and consistent across five series;
B is the one people will remember. C is a good alternate for one series (Sunday) if the owner wants a
change of pace. The owner picks.

![Daily Card: A, B, C](brand/directions-overview.png)

Individual files: `brand/a_broadcast-daily.png`, `a_broadcast-beat.png`, `b_arcade-daily.png`,
`b_arcade-beat.png`, `c_programme-daily.png`, `c_programme-beat.png` (1080x1350, the 4:5 X size).
Rebuild them with `node scripts/marketing/brand/cards.mjs`.

## Named series (the audience learns these)

Each series has one name, one frame, one caption pattern, one day. Names are short and a person can say
them. Every post in a series looks the same.

| series | what it is | when | frame | caption pattern |
|---|---|---|---|---|
| **The Daily Card** | Today's puzzle, redrawn: the letter, the clock, the eight categories. For Sportegories first. Other dailies follow (Alma Mater, Career Path). | Mon to Fri | scorebug bar "THE DAILY CARD" + the game name | "Today's letter is D. Eight categories. Two minutes. Post your score." |
| **Beat This** | A real run's result as a number to beat. | Wed and Sat | bar "BEAT THIS" + record tiles + the six names | "11-6 and out. The game says you need 12. Get 13." |
| **The Draft Room** | A real roster and one take. | game days | bar "THE DRAFT ROOM" + roster tiles | "83.1 overall. 5-12. Find the weak link." |
| **Daily Hole** | Putt Putt's hole of the day. | daily, weekends first | a cropped capture of the real hole in the frame | "Today's Daily Hole: The North Pole. 42 feet, uphill. Post your strokes." |
| **Sunday Board** | The week's top scores, with public display names (the owner said yes). | Sun | bar "SUNDAY BOARD" + top five rows | "Top of the board this week: {name}, {score}. Beat it by Saturday." |

Rules: one series a day. The same frame every time, so a follower knows what they are looking at before
reading. A series is retired only by a decision, not drift.

## Brand voice: who Run The Games is

**A confident sports media voice that is in on the joke.** Think of a good scoreboard operator with a
sense of humour, not a person texting and not a brand trying to sound like a friend. It states the number,
gives the verdict, and dares you. It never explains itself.

- **Sentence case.** Capital at the start, full stops. Not all lowercase.
- **Short sentences. Few commas.** (The site's rule.) Contractions are fine ("don't", "you're").
- **The number is the headline.** Lead with it. "90.8 team overall. 11-6. Out."
- **A verdict, then a dare.** "Missed the playoffs by a win. Get 13."
- **Dry, not loud.** The game's own lines already do this: "Nobody found the end zone." "Run it back."
  "Nobody has entered this week. Being first is the prize."
- **Signature moves** (used the same way every time, so they become ours):
  - "Run it back." (the game's own phrase), as the sign off after a loss.
  - "Get 13." (the dare: the number to beat, plus one.)
  - "Nobody has {done the thing} yet." (a rare feat; only when true.)
  - "Post your {score, strokes, record}." (the one ask in a Daily post.)
- **No** hype words, no emoji walls, no hashtags except one live one, no "Ready to", no "Check out".
- **No "I".** The brand account speaks as the brand. The owner's own accounts say "I".

| don't | do |
|---|---|
| ready to test your sports knowledge?? 🏈🔥 | Today's letter is D. Eight categories. Two minutes. |
| we just launched an awesome new feature! | Snow's on the first tee. Through February. |
| lol this run was brutal | 83.1 overall. 5-12. Find the weak link. |
| Check out Run The Games, the ultimate sports sim | Free sports games you play in your browser. A new daily every day. |

## Profile kit

| piece | status | spec |
|---|---|---|
| Avatar | exists | `assets/runthegames-social-avatar_1024.png` (the R mark). Keep. |
| Header | exists, add a line | `assets/runthegames-x-banner_1500x500.png` says "Free simulation games you play right in your browser". Keep it, and consider a version with the five series names along the bottom. |
| Bio | to approve | "Free sports games in your browser. No download. A new daily puzzle and a new Daily Hole every day." Link: `runthe.gg`. (99 characters. The earlier "Draft it. Play it. Run it back." was a three beat list, which the voice guide now bans.) |
| Pinned post | to build | The best clip (the Shut The Door trailer or the Perfect Season Beat This clip) in the brand frame, with: "Free sports games you play in your browser. No download. Start with today's Daily Card." and the link. |
| Name | keep | "Run The Games" with the site handle. |

## Finished sizes at X

| use | size |
|---|---|
| Still (Daily Card, Draft Room, Sunday Board) | 1080x1350 (4:5) |
| Square alternative | 1080x1080 |
| Clip (Beat This) | 1080x1350 (4:5) or 1080x1920 (9:16) |
| Header | 1500x500 |
| Avatar | 1024x1024 |

## What happens next

1. The owner picks A, B or C (or a mix).
2. I build the chosen frame for all five series as code (`scripts/marketing/brand/`) so any post is one
   command, and wire it to the shots so the data and the crop are read from the game that morning.
3. I rebuild the five sample posts in the system, as finished 1080x1350 stills and a 4:5 clip with the
   frame around the real gameplay and no ads, sign in buttons or error lines.
4. Then the first queue, shown to the owner as an X preview first, as before.

## Open questions

1. A, B or C?
2. The bio above: approve or change?
3. Should the brand account ever say "I"? (My answer: no. Builder notes go out from the owner's own account.)
