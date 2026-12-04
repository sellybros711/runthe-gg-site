# Sample week (DRAFT, for the owner)

Five posts built from the five formats in `../content-strategy.md`, each with a real image or clip from
the live game. **Nothing here is queued and nothing can publish.** The hub renders these as X previews.

How the assets were made: `scripts/marketing/shoot.mjs` (stills) and `record.mjs` (clip) play the game from
this repo as a **guest, offline, driven by a script**. So the screens are the real game and the real
engine, and the lineups, records and the letter are what the game produced. They are not the owner's
account. Because a script played them, the captions say what the screen shows and use no "I".

| # | format | day it would post | asset | caption |
|---|---|---|---|---|
| 1 | Daily Card | the day of the board | `1-daily-card-sportegories.png`: today's letter D and its categories (Thu 12-03) | letter D today. NFL defensive lineman, a Pro Bowler who's played for the Bears, an MLB starter. two minutes for eight. what'd you get |
| 2 | Beat This (clip, 24 s) | any weekday | `2-beat-this-11-6.mp4` (poster `2-beat-this-11-6-poster.png`): the last pick, the season ticking by, the record | 90.8 team overall. $139M spent. 11-6 and out of the playoffs. you need 12 wins. go get 13 |
| 3 | Draft Take | game day | `3-draft-take-5-12.png`: the real roster with each player's stat line | Dalton at QB, Larry Johnson and Ekeler at RB, Cooper, Gilmore, Hooper. 83.1 overall. 5-12. one of these guys is the problem |
| 4 | Board and Builder (builder) | Sunday | `4-builder-winter-first-tee.png`: the First Tee in its winter look, taken with the clock set to Dec 5 | first tee's got snow and string lights now. through february. (the owner rewrites this in his own words: he built it, so "I" is his to say) |
| 5 | Daily Card | the day of the hole | `5-daily-hole-north-pole.png`: today's Daily Hole, The North Pole, 42 ft uphill (Thu 12-03) | today's daily hole is The North Pole. 42 feet, uphill. what'd you shoot |

Every number in a caption is on its image: 90.8, $139M, 11-6 and "you need 12 wins" (the game's own line), 83.1
and the six names, 42 ft. Post 2's run and post 3's run are different runs.

## Things to know before these go anywhere

- **No Fantasy post.** The Fantasy Challenge needs an account (a guest sees only a sign in wall), so I cannot
  show a real week board. The result screen carries the game's own Fantasy promo ("Entries lock Thu 8:15pm ET",
  "Top score this week wins 30 days of Pro") but it is the current week 13 card and shows no lineup. A real
  Fantasy asset needs the owner to share a screenshot of his own lineup, or a test account.
- **The clip shows a banner label.** The football page shows an "ADVERTISEMENT" band at the bottom during the
  draft and the season. I can crop it (a tighter frame) before a clip goes out. Not done yet.
- **Posts 1 and 5 change every day.** They are only real on the day. The shots (`shots/sportegories.mjs`,
  `putt-daily.mjs`) regenerate them in a minute.
- **The Sportegories wheel** never finished spinning in the offline recorder with motion on (it needs the
  reduced motion setting, which `shoot.mjs --still` sets). Worth a look by whoever owns the Arcade: it may
  only be the recorder's offline setup, or it may be a real hang.
- Captions are written to `../voice-guide.md`. The owner's own edit still beats mine.
