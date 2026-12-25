# The golfer rule and the place map

Mockup guidance for Run The Tour, 2026-12-25. Course and player names in the pictures are placeholders.

## The golfer rule

**He is on screen when the screen is about him: how he looks, what he can do, or what he just did. Otherwise he is off.**

1. **On, full figure:** home, Me, closet, bag, trying an item on, Your Golfer (the draft and Your Creation), his own result, a trophy lifted, a new level or a retirement.
2. **On, playing:** the round itself and watching a match. He is the swing, not a portrait.
3. **Off:** every list, board, schedule, map, shelf, store, setting, rule, news item and confirm. No small copy of him in a corner either. His face chip in the top bar and in his own row is enough.
4. **One figure a screen.** Two only when the opponent is the point (Head to Head lobby, preview and result). Never the same golfer twice.
5. **When he is off, one thing in the place takes over and gets his space:** the scoreboard, the trophy, the pack, the map, the item. It must be part of the place, lit, and as big as he would have been. If nothing qualifies, the panel is too small or the place is wrong.

A pop-up never brings him in. It opens over the place it came from. If he was standing there, he stays, dimmed. If he was not, he does not appear.

Test: cover him with your hand. If the screen still says everything, take him off.

## Which place backs which screen

| Screen | Place | Golfer | What carries it |
|---|---|---|---|
| Home | First tee | Yes | Him, dressed, on the tee |
| Pro Tour hub | First tee | Yes | Him and his OVR |
| Play 18: start | Range | No | Today's course card |
| Play 18: draft, Your Creation | Range | Yes | Him, being built |
| Play 18: the round | The hole itself | Playing | The shot |
| Play 18: between holes | The hole itself | No | The word (Birdie) and the next hole |
| Play 18: result | Eighteenth | Yes | Him under the board, his score on it |
| Play 18: done for today | Eighteenth | No | The board and the countdown |
| Tour Pass | The mountain (approved) | On his ledge | The climb |
| Pass claim, pass level | The mountain | Only if the reward is worn | The reward |
| Me | Lounge | Yes | Him in front of his cups |
| Trophy Room, career wall, passport | Lounge | No | The case, his cups in it |
| Challenges, invite, wheel | Lounge | No | The list, the wheel |
| Closet | Locker room | Yes | Him on the round |
| Bag | Locker room | Yes | Him with the club in hand |
| Shop: featured | Pro shop | No | The item, large |
| Shop: try on | Locker room | Yes | Him, wearing it |
| Shop: packs, coins | Pro shop | No | The counter |
| Pack opening | Pro shop | No, until a worn item is tried on | The pack |
| Career: setup, entry, Q-School | Range | Yes on setup, no on the rest | Him, then the road in |
| Career: draft, build, off-season | Range | Yes | Him, being built |
| Career: season hub, schedule | Tour road | No | The map |
| Career: event live, playoff | The hole itself | Playing | The shot, the board |
| Career: event recap | Eighteenth | Only on a win | The board, or him with the cup |
| Career: season summary | Eighteenth | No | The board |
| Career end, circuit end | Lounge | Yes | Him and everything he won |
| Head to Head: home, board | Match tee | No | The gate, red against blue |
| Head to Head: lobby, preview | Match tee | Both | The two of them |
| Head to Head: draft, game plan | Match tee | Yes | Him on the red round |
| Head to Head: result | Match tee | Winner large, loser dimmed | Him, or the rival |
| Leaders, records, course records | Eighteenth | No | The scoreboard, top three on it |
| Player card (someone else) | Lounge | Theirs, not yours | That player |
| News, what's new, roster updates | Lounge | No | The headline |
| Account, sign in, settings, rules, about, privacy | Lounge, softened | No | The panel |
| Confirms, small pop-ups | Whatever is behind | As it was | The question |
| Purchase thanks | Pro shop | No | What was bought |

## Putting a panel on a place

- The place stays visible on at least a third of a desktop screen and in the top 30 percent of a phone.
- Panels sit on winter glass (navy, 84 percent or more) or summer glass (deep green, the same). Blur alone is not enough over snow.
- Words with no panel get a soft pool of shade shaped to them, not a full-screen veil.
- The gold button is the brightest gold on the screen. No cup, lamp or pack stands right behind it.
- Words that belong to the place go on it: the score and the top three are written on the scoreboard. `L.board` in each plate's json is its face.

## Weights and sharing

KB as WebP, quality 72 (82 in brackets). Desktop plates are 2400 x 1000, phone plates 780 x 1688, the same as the home.

| Place | Winter desktop | Winter phone | Summer desktop | Summer phone | Screens it serves |
|---|---|---|---|---|---|
| tee | 251 (352) | 72 (107) | 214 (318) | 83 (135) | Home, Pro Tour hub (built with the home redesign) |
| stadium | 251 (336) | 70 (96) | 227 (313) | 103 (153) | Results, leaders, records, recaps, summary |
| range | 222 (300) | 68 (93) | 194 (273) | 106 (156) | Every draft, build, off-season, Play 18 start |
| match | 270 (360) | 85 (115) | not made | not made | All of Head to Head |
| road | 229 (307) | 94 (127) | 218 (299) | 92 (127) | Career hub and schedule |
| lodge | 179 (241) | 84 (112) | 152 (203) | 70 (91) | Me, trophies, challenges, settings, news |
| locker | 126 (169) | 46 (61) | not made | not made | Closet, bag, try on |
| shop | 147 (199) | 65 (85) | not made | not made | Shop, packs, coins, purchase |

A whole season at quality 72 is 1675 KB for a desktop and 584 KB for a phone, if every place is opened. A player loads one size and one season only.

- Load a place when a screen near it opens, not at boot. Going from Leaders to a result costs nothing: same file.
- Show the kit's drawn land under the plate until it arrives, so no screen is ever empty. The kit's `TK_SCENES` already takes `{d, p}` addresses per season, and `tee`, `range`, `closet`, `lodge`, `shop` and `stadium` are place names it has. `road` and `match` are new.
- One plate, many crops. Each screen gives a scale and a nudge (Leaders zooms the board, the result slides the green up). No screen needs its own plate.

## What moves (separate layers over the still plate)

These are designed for, not built. Only the snow is drawn in the pictures, as a still.

| Place | Life |
|---|---|
| All, winter | Snow, bulbs blinking in two groups, lamp glow breathing |
| Eighteenth | Pin flag, flags along the stand, cameras flashing in the crowd, a cart crossing |
| Range | Balls arcing off the bays, the picker rolling across, pin flags |
| Match tee | Pennants, red and blue crowds bouncing in turn, gate lamps |
| Tour road | Balloons drifting, sails, lighthouse beam, town windows |
| Lounge | Fire, lamp flicker, snow past the window, a glint on one cup at a time |
| Locker room | Mirror bulbs chasing, a shirt swaying |
| Pro shop | A sheen across the packs, coins glinting, snow past the window |

Hold every one still for reduced motion, and move with transform and opacity only.
