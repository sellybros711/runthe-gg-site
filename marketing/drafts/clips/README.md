# Simple gameplay clips (DRAFT, for the owner)

The owner's ask (2026-12-24): "very simple clips of gameplay with captions that really sell the product to the
average person who wants to play a free game." Nothing here is queued.

Each clip is one real moment of the game, played as a guest from this repo, cropped to 4:5 on the action, with the
brand footer and a two second end card (the game, one line, the link). No title cards, no music, no scores to
explain. The caption says what the game is in plain words, that it is free, and where to play.

| clip | length | what happens |
|---|---|---|
| `2026-12-24-putt-ace.mp4` | 9.4 s | Hole 1 of Putt Putt Tour. A pull back, the ball banks off the wall and drops. Hole in one. |
| `2026-12-24-perfect-season.mp4` | 18.8 s | The Perfect Season: the year and team spin, a pick, then the season week by week to 13-4 and a wild card. |
| `2026-12-24-shut-the-door.mp4` | 16.2 s | Shut The Door's daily for Dec 24: Mariano Rivera, Game 7 of the 2001 World Series, up one in the ninth. Power, release, a painted 95 mph called strike, then two fouls in the broadcast view. |

## Captions

Video captions are 20 words at most (`publish.mjs --check`). One hashtag, one emoji at most, the link on its own line.

**Putt Putt Tour**

```
Hole in one on the first tee.

Free mini golf in your browser. A new hole every day. #MiniGolf
👇
https://runthe.gg/golf/?utm_source=x&utm_medium=social&utm_campaign=clip-putt
```

**The Perfect Season**

```
Draft real NFL players. Then play the season.

This one went 13-4.

Free in your browser. #NFL
https://runthe.gg/football/?utm_source=x&utm_medium=social&utm_campaign=clip-perfect-season
```

**Shut The Door**

```
You're Mariano Rivera. Game 7, 2001 World Series. Up one in the ninth.

One real save a day. Free. #MLB
https://runthe.gg/shut-the-door/?utm_source=x&utm_medium=social&utm_campaign=clip-shut-the-door
```

All three pass `publish.mjs --check` (20 words or fewer, one emoji at most, the video checks). To queue one, the
clip moves to `marketing/clips/` with its post.

## Facts behind the words

- Putt Putt: a guest plays hole 1 of the Tour and the Daily Hole without an account (`guestAsks` in
  `golf/putt/putt.js`), so the end card says "A new hole every day", not "No sign up".
- The Perfect Season: "Free, no download" and the $140M cap and 17 games are the page's own description.
- Shut The Door: "one real save situation a day", "Free, no download" is the page's own description. The
  scenario is that day's daily (`GAME 7 · 2001 WORLD SERIES` on its card), so the caption names it, not "today".
  The at bat after the clip's end went on to a single, so the clip ends on the 0-2 count.
- 13-4 is the record this take produced. Every take is a different season, so the caption is rewritten if the clip is re-shot.

## How they were made

```
node scripts/marketing/record.mjs putt-ace --out raw.mp4
node scripts/marketing/brand/clip.mjs --in raw.mp4 --out marketing/drafts/clips/2026-12-24-putt-ace.mp4 \
  --crop 108,330,864,1000 --from 0.5 --to 7.9 --game "PUTT PUTT TOUR" --line "Free mini golf in your browser.|A new hole every day." --url "RUNTHE.GG/GOLF"
node scripts/marketing/record.mjs football --out raw.mp4
node scripts/marketing/brand/clip.mjs --in raw.mp4 --out marketing/drafts/clips/2026-12-24-perfect-season.mp4 \
  --crop 0,130,1080,1250 --from 2,26 --to 8.6,36.2 --game "THE PERFECT SEASON" --line "Draft real NFL players.|Play the season. Free." --url "RUNTHE.GG/FOOTBALL"
```

```
node scripts/marketing/record-stepped.mjs shut-the-door --out raw.mp4 --max 75
node scripts/marketing/brand/clip.mjs --in raw.mp4 --out marketing/drafts/clips/2026-12-24-shut-the-door.mp4 \
  --crop 0,20,1080,1510 --from 0.3 --to 14.5 --game "SHUT THE DOOR" --line "You're the closer.|One real save a day. Free." --url "RUNTHE.GG/SHUT-THE-DOOR"
```

3D games (Shut The Door) are filmed with `record-stepped.mjs`, which moves the page's clock one frame at a time, so the
clip is smooth on a machine with no GPU.
