# Ring Chasers: Basketball GM Game

A prototype, unlisted. You run an expansion basketball club that joins the real league in an era
you pick. Its notes live in the knowledge base under `games/ringchasers/`.

## Rules a change must keep

- **Unlisted until the owner launches it.** `noindex,nofollow`, not in the sitemap, not on the home
  page, not in `games.json`, no ads.
- **Its own game.** Own name, art, words and layout. It imitates no other game's screens, sprites,
  fonts, characters or text.
- **Real players: facts only.** Name, position, seasons, ratings, jersey number, height and weight
  are data. Skin tone, hair, facial hair and gear are set by hand in `tools/looks-hand.txt`. The
  face is one generic face for everyone. No photos, no team or league logos. What is not
  known stays null in the data. On the floor he then gets a haircut and a beard his era wore
  (`standIn` in `rig.js`), so nobody is bald for want of a look. Skin tone is never guessed.
  Add a look in `tools/looks-hand.txt`, then `node tools/hand-looks.mjs`.
- **One number a man, and never two of one on a club** (the owner's rule, `settle` in `records.js`). Two come in with the same one: the better man has it, and the other takes the next free one up. It is settled when he joins and is his as long as he is there, yours and every other club. `PPL.lookOf` is where every page gets it. `copy-truth` holds it at every step of a season.
- **The Decade Score is struck after season 10 and never changes after.** Play goes on without
  limit. After the last real season, invented rookies arrive.
- **The account is the site's own** (`account.js`): `arcade/auth.js`, its one sheet, `assets/cloudsave.js`. They are named in a `template` in `index.html` and load on a tap, or when somebody has signed in here before. Signed out, the game asks no server for anything.
  The phone is saved first and the account catches up. **No club is written over without his word**: `ACCOUNT.decide` is the one rule for it, and `two()` asks. No email is ever shown or logged.
- **The board of Decade Scores** (`decades.js`, `functions/_ringchasers/`, `supabase/205`): the page sends ten seasons and never a score. `decade-rule.js` is the one rule, for the page and the server. Change `seasonScore`, the playoffs or the fans in `sim.js`, and change it too (`tools/decades.mjs` says so).
  The server also loads `club-maker.js` and the files it requires, so they must stay free of anything only a page has. The owner runs 205 by hand. Until then the board says it is not open and scores wait on the phone.
- **Nothing opens by itself, but for two things.** One sheet at a time. A person with news ("You are the GM", below), and the first season
  (`guide.js`, the owner's call for this game only): one line at a time from the owner, the coach or the scout, at the moment it matters, with a ring on the thing it means, and a list that opens once a stretch, until he says Don't show again (`S.gd.shy`, back on in Settings).
  It stops nobody, it is never up with anything else, and it never covers what it points at. It is off after one tap ("No more tips", or Settings on your desk), for a club made after any club here finished a season, and for good when season one ends.
  `ITEMS` is the list. Something new a GM can do in his first year gets a row there: who says it, when, how the run says it was done, the way to it. A tick is never a tap. Run `node tools/guide.mjs`.
- **Numbers in copy come from the engine.**
- **Say what a number is, right where it is.** A player reads the same everywhere: name, position and
  season, OVR (now), "Could reach" (never the letters POT), the four skills in their own colours, then the wage. Use the
  helpers in `ui.js` (`ovr`, `potB`, `bars`, `mini`, `team8`). A jersey number has a `#`.
- **Never show a future rating.** A card shows what he could reach, a range until he is known (`UI.canBe`, the one place that says it: could reach, at his best, may retire soon). The true number is
  `m.pt` and only `X.pot(S, m)` may turn it into something to read. Growth is one model, `careers.js`. Do not add a second one.
- **One career for every man** (`careers.js`): growth, best years, aging, injuries and the end, yours and everybody else's. What really happened is where the league starts and a guide to what a man can be. It is never why he gets better, gets worse, moves or stops.
  A star says a year ahead that he stops (`S.last`). Only an injury costs him a long time. After a change run `node tools/world.mjs`, then `node tools/promises.js bands`.
- **A young real man's ceiling is a projection by a rule, never an opinion about one man** (`hope`, `RISE`, `ceil` in `sim.js`): his best season so far, a little over half of what he lost since, what men of his age in the past still added, and the run's own swing. `tools/ceil.mjs` fits it and holds it to 1998 to 2013. `GIVES` is how kind it is: what half of them added at most (`half`), what six in ten did (`most`) or 65 in a hundred (`kind`), the best of those in it. He chose `kind` (2027-01-01). Change it only with that table.
  No active man is given less than the rule before gave him (`before`, the owner's call). A man who missed the newest season is carried by a rule in `tools/make-data.js` (`on`), and nothing is said about why he was out. Two terms on top: a last season under half the games takes less from him (`sh`), and a man picked after 30 or not at all climbs less to 22 (`PASSED`). The league pays for it: an invented man whose best is under 82 has 2 points less to grow to, none from 86 up (`PAYBACK`), so men of 75 and up stay at 6.24 a club (`tools/world.mjs`, and never by a wider limit).
- **The league lives without you** (`clubs.js`): each club has a plan (`PLANS`) and a made up GM with a style (`STYLES`). It keeps, signs, trades and lets go by them. Never a real executive's name. A page asks `WORLD.clubs`, `club`, `moves`, `free`, `hurt`, `farewells`, `champs` and `deal`, and never reads the save.
  - **`tools/world.mjs` holds 50 seasons beside the real ones.** Its tolerances (`OK`) are what we think is close enough. Change the world to fit them, never them to fit the world.
- **The best lineup is the highest rated men** (the owner's call). Every automatic five goes through `pickFive` (`bestFive`, `mend`, `slotIn`): the highest sum of what each man is rated at his spot (`rated`). Tired legs and how they fit only choose between two as good as each other.
  A man with a higher number than a starter has a reason in a few words (`whySits`), on his card or one tap away.
- **The five stand as a half court offense does** (the owner's ask): the basket at the bottom of the roster page (`PARTS.half`), the point guard on top, the shooting guard on the left wing, the small forward on the right and a little lower, the power forward and the center on the blocks. The wings and the big men are turned in, toward the middle of the floor, and the point guard to us. Each has his NAME PLATE under his feet, in the middle of it (the owner's call: no large cards beside them): his name, a chip with his rating and his FIRST position, and his energy. What is wrong takes the place of the energy and is never dropped or cut (`Tired`, `Not a PG`, `-2 at PG`). Two plates never touch, and the basket shows between the two big men with floor on both sides of its glass. The icon of his role is ALWAYS on his right, tight against his body, on top of his plate and never past the end of it (the owner's call): TWO roles are TWO icons, the first role first, each with its own pips (`ROLE.mark`), beside each other where his plate is long enough and one over the other where it is not. Never one for a role he has not found. His page and Train show both too. His minutes take the left corner. The men are as large as the floor has room for (`stand`). The club's own logo is faint on the wood at half court, cut off by the bar. No other line than the baseline, the key and its circle, one three point arc and the basket (the owner's call).
- **One tap to a man's keys** (the owner's call). A tap picks him, grays who he cannot swap with, marks who he can, and puts `Train` and `His page` in the place of Trade, in his gold. A second tap opens his page, the floor lets go, a hold or a move drags him. Train opens the sheet where Game film is spent on one man, with practice as the free way. Names other tools and guides may point at: `data-train`, `data-his`, `data-min`, `data-side` (always Trade), `data-main`, `data-team`, `data-rest`, `data-add`.
  **Nobody covers anybody**, with the longest names too: no man over a man, no card over another man or card (`stand` in `ui.js`, one box for every man, `MAN`). `tools/drag.mjs` measures it at five sizes.
- **Two taps swap two men** (the owner's words). Tap one, and everybody he cannot swap with is gray. Tap a bright one and they swap. Dragging is the extra way. All ten are in view on every phone, with nothing to roll. After a change run `node tools/drag.mjs <url>`: real touches.
- **Nobody is worn out for no reason** (the owner's call). Normal minutes and an ordinary practice never wear a starter out. Full minutes for long, heavy practices and the playoffs do, and he is Tired first (`TIRED`, `WORN`).
- **A man plays only where he is listed** (`rotation.js`, the owner's call): `DRAFT.places`, main position first. What it costs is `DROP`. Anywhere else is an emergency, only when nobody healthy can play there (`LOST`), and the page says so. A hand moves men with `move`, never by writing `S.five`.
- **Ten men play**: five starters, two backup guards, two forwards, a big (`subs`). `S.sub` is what the player chose, and every hole fills itself. Other clubs play ten too. The rest of the roster does not play.
- **Minutes, not long absences** (the owner's call): `m.mn` is light, normal or full, and nothing is auto (light when worn out). It costs strength in `blend`, gives energy in `drain`, and is what the floor does (`sits`, `lineup` in `game.js`). The minutes that count are the ones he had when the games were played (`at.mins`).
  The cheap ways back are `EASY`: a night off (that game is played without him), no drills (he learns nothing), the trainer (money, one man a stretch for each level). After a change run `node tools/rotation.mjs`.
- **An injury always matters** (the owner's call): never a small one. The least is a stretch (`LONG` in `sim.js`, `HURT` in `careers.js`), at most one new one of yours a stretch, and tired men on full minutes get most of them.
  It is told once, on its own page (`FLOW.struck`), with the time out that is played (`hurtSay`, `backSay`) and one key to somebody else (`[data-replace]`, `FLOW.replace(m)`). Nobody tells it again as news. The tools hold it in `rotation.mjs`.
- **Practice builds who the team is.** Drills work at a way to play (`S.sys`, hidden, 0 to 10), the five hold it down (`caps`), and the best of them becomes the club's
  name (`S.id`, `look()` in `sim.js`): Runners, Bombers, The wall. A name has three steps, Forming, Well known, Feared. The player sees the name, the stripes, the team
  strengths and words. On screen it is the team's **identity** (the side is its second identity), never its "name": a new player reads that as the club's. Before there is one it says "No identity yet", in gray, and what is closest is hollow (`pillYet`). **Never a level, a bar with a number, or points a night, anywhere.** No per stretch targets, no grades.
- **Eight categories, one set for everything:** Shooting, Inside, Playmaking, Speed, Defense, Rebounds, Stamina, Clutch (`CATS` in `drills.js`, what each means in `MEANS`). A drill belongs to the one it builds
  the most (`cat`, and maybe a `minor`), a skill, a name and a man's best side each belong to one. Their colors are the `col` in `CATS` and nowhere else, their pictures come from the icon sheet, and a color never shows without its picture or its name.
- **What a step does is a rule on the floor.** The words are in `SYS` (`drills.js`) and are said of us and of a rival, so they never say you, we or they, the rule and its size are `PERK` in `game.js`, and nowhere else. A step changes a trip (a break, a
  kick to the corner, a turnover) and the trip says so (`b.pk`, `T.log`). Never pay a name in points. After a change to one run `node tools/perks.js`, and `SOLVE=1` to size them again.
- **Every point of a margin has a name.** `nights()` adds up the men, how drilled they are (`drilled`), the building and the bounces. That is `edge`. What a name did is counted in `at.log`: how many,
  and what they were worth against the same trips without it. A game it won is one won by no more than that (`swung`). A page says counts, never points.
- **Every club has a name too** (`SIM.who(S, team)`), each season, from its real men. A name has two that answer it (`ans`), and they take some of it.
- **One thing to change before a big night and in a series:** play our game, or stop their strength (`choice`, `away`, `COST`). It costs something real, homework makes it better, and it works less once seen.
- **Team OVR is `SIM.overall`**: the best ten, whole numbers, and what they play like on tired legs. Show it wherever two clubs are compared.
- **Every game is played by one set of odds.** `trip()` in `game.js` plays every trip of every game the club is in: the calendar, a series, the
  night you watch. `sim.js` hands it one number, points a night, and it only spends that. Who shoots, who is fouled and who makes his free throws moves points
  between men and minutes and never adds any. The one thing that does is a club's name (`PERK`). Never decide a result in `night.js`, `flow.js` or the booth. After a change to a shot, a set or a foul run `node tools/games.js`:
  simmed, close and watched have to agree, 12 points of edge in has to be about 12 out, and the year has to look like the year (`YEARS`).
- **How well a team runs something is asked in one place**, `SIM.runs(S, team, key)`, 0 to 1 (`SIM.runsAll` for all of it at once). The odds, how sharp a set looks and what the booth says all come from it.
- **Late fouls, timeouts and who is on the floor are rules, not theater.** They live in `game.js`: the bonus, five fouls and he sits, six and he is out, who gets fouled on purpose, when to hold the ball, two for one.
- **`night.js` makes it look like basketball and changes nothing.** A new set is a script in `RUN` with a place for all five men (`SPOT`). A new shot is an entry in `SHOT` and `GETS`, poses in `rig.js`,
  a clip in `motion.js`, and a way to finish. Then add it to `NIGHT` in `tools/jitter.mjs`. Nobody is ever set down somewhere: he walks, also on and off the bench.
- **There is one hoop** (`hoop.js`), and every floor uses it. Its sizes follow from the ball (`OPEN`: a rim is 1.9 balls across), and a shot is aimed at the very rim that is drawn. A shot goes up through `Hoop.shoot` with a kind (`swish`, `bank`, `rattle`, `slam`, `short`, `long`, `out`, `glass`),
  never a `fly` to somewhere near it. The game says made or missed, `way()` in `night.js` only picks the look. The net and the iron are springs that settle, and are still with reduced motion. Run `node tools/hoop.mjs <url>` after a change.
- **The officials show a call, they never make one** (`refs.js`). `game.js` says what happened, `night.js` tells it, and `C.on` turns it into a signal from the nearest of them. A signal is one still
  shape (`SHOW`, poses `ref...` in `rig.js`). Three of them since 1988 and in 1978, two before (`KITS.crewSize`). Stripes until 1995, grey after, never near either club's shirt (`tools/kits.mjs`).
- **A dead ball goes through an official's hands**: `inbound()`, `line()`, `jump()` in `night.js`, and `getBall()` for whoever fetches it. After a made basket it does not. After a timeout, and when the page
  opens, he is standing on the side with it (`G.fresh`). A held ball is one strip in four (`TIED`), still a turnover in the book, and thrown up again in every year: the arrow is the college rule.
- **They give way, players do not.** An official is not in `room()`. He dodges on his own (`dodge`) and is `heavy` .04, so he takes the whole of any push.
- **Nobody shares a spot.** `room()` leans two men apart before they meet and `apart()` in `motion.js` keeps them there. Two who belong together for a moment (a handoff, a jump) are `with_` each other.
  A man who goes up at another comes down `beside` him. `tools/bodies.mjs` holds it.
- **The floor is a true one**, 94 by 50 feet at `FT`, and both corners of the arc have room for a man. The camera shows the whole end being attacked at 390 and 375 wide. `tools/spacing.mjs` holds it.
- **The booth never makes a number up.** Every line is in `booth.js`, ours, with slots that the game fills. It names no level and no points a night: it talks basketball. What a way to play is called up there is `CALLED`, and what it says when a name shows on a trip is `SHOWS`.
  Two people a run, out of ten. No real broadcaster, no real catchphrase. A line stays up long enough to read, and at higher speed there are fewer lines, not faster ones.
- **What a man has done tonight is asked in one place, `box.js`.** The game knows how a trip ends before it is shown, so no page reads a man's line off the game. A trip is handed in when it is played (`took`), and each piece is let go
  when it happens on the floor: points when the ball goes in, a rebound when he has it. The scoreboard's fouls and timeouts come from there too. "On the court", the stat sheet and the cards a decision is made on are drawn there and nowhere else.
  The men add up to the score on every frame, and at the horn to the box the season's averages are made of (`X.tally`). No threes before `LINE_YEAR`. Run `node tools/box.mjs <url>` after a change.
- **A question from the bench is read in three seconds** (the owner: "I don't understand what the decision I'm making is, or what these icons mean"). On top where the game is ("Down 1, 26 seconds left. They have the ball."), then the question, then one row a choice: its name in words, the man, one short line of what it does, and the chance.
  The words are one table, `SAYS` in `sim.js`. No card without a row there, and no picture without its words, never the picture of an identity. A line says what the rule in `game.js` really does. What sets one card apart (`q.best`) is said only when it is a real difference. `node tools/box.mjs` holds every row at three widths.
- **A decision comes down over the panel** (`.pcall`), never over the booth. The odds are a bar and a word (`HOW`), and both come from `q.p`. No card reacts for its first half second. The stat sheet stops the game while it is open.
- **A call that works teaches the man** (`called` and `earned` in `sim.js`). A basket off a play you called pays in the skill that shot leans on, a stop pays Defense, a game winner pays again at the horn. It goes through the same door as a drill, once, when the night is closed.
  The number on the page is ten times what he gets (`PARTS.xp`): 1000 XP is one point, 100 in the engine. A call that fails costs nothing, and a night that is skipped earns nothing, because nobody called anything. `CALLED` is the size: about 40 XP a season for the whole club.
- **The floor tells the game clock, never the other way round** (`timer.js`). A trip takes as long to show as it takes, so the clock stands while nobody has the ball inside the lines, and it is on the right tenth exactly when the ball leaves the hand.
  A last ball is in the air when the horn goes. With no time to run the play, it goes up at once (`hurry` in `night.js`), and the game never starts a trip with less than `LEAST` left. Run `node tools/last.mjs <url>` after a change to a play, a shot or the clock.
- **A big moment is told once in full** (`mob.js`). A basket in the last `LATE` seconds that wins it: they lift the man who made it (flat on his back across their hands, his side to us, never standing: the owner's words), the bench runs out, the building stands, the other five walk off. `flow.js` says who won it (`wonBy`), from the trips and never from the page.
  No key is there before it has been seen (`o.land`), and it takes no tap for the first half second. `S.scn` remembers what has been told in full: after that it is shorter, never instant. Somebody who skips to the end is not made to watch. New poses go in `POSE` (`rig.js`), each a shape you can read at phone size.
- **The big nights are told on one stage** (`scenes.js`): the trophy and the Finals MVP before the page with the banner, the rings in front of the first big night at home after a title, and a ring for a man who won it here and comes back in another shirt.
  Nothing is decided there. `S.hall.won_` holds who was on each title team and who has his ring, `S.po.cer` says the trophy has been told. It is given when the scene has landed, so a kill in the middle begins it again. Hold it with `node tools/scenes.mjs <url>`.
  **The Finals MVP is counted, not voted** (`finalsMvp`, `awards.js`): from the box scores of those games (`n.box`), only a man of the club that won, only when you were in it. He is not one of the seven.
- **The bench is asked, never made to play, and it waits** (the owner's call). Nothing answers for him, however long he takes: the booth says that it waits. `B.ask()` says when: one timeout, and at most two questions at the end (who takes it, or foul or not). The odds on a foul question are the game played out from there many times.
- **A deciding night is watched**: the first game somebody can win the series in, and the last game there can be (`SIM.watched`). The score goes in the book the moment it is over.
- **All training is drills, or a session paid for in Game film.** Both feed the one growth model: `work()` for a drill, `FILM.work` for a session. No third way to train a man, and neither passes the best he could reach.
- **Practice has no timed input, and one speed** (the owner's call). Watch it or skip it. The men on the floor are the men the drill works (`PLAYS.worked`, which asks `SIM.inGroup`), filled up with others only when the drill takes more. A man on fire earns more by himself.
- **Before every drill the team huddles with the coach** (`huddle.js`, the owner's ask). The whistle, everybody in, he says what is next, hands in, and they run to where the drill starts, with no cut. A rest has a short one
  (they sit down) and the last one ends the day. How long is in that file and nowhere else: a drill is `DAY`, a huddle `TALK` by how many slots the day has (3.2 seconds for three, 2.6 for six), so four drills with no combo take about 40 seconds and six about a minute.
  A tap on the floor ends a huddle, once he has talked for a second. It only shows: what practice does is settled before the first whistle.
- **Work you pay film for is a drill with a goal** (`session.js`, `session.css`; the rules are in `film.js`). Ten reps. `MARK` says how many good ones each of the four results takes, `PUT` what each step of film costs and what it does to the chances, `SKILL_` and `ROLE_` what each result is worth. The average at the first step is what a session was always worth. The dice are the same for every step, so closing the sheet and opening it again rolls nothing new.
  - `FILM.work` settles and saves it the moment he starts, and `o.seq` is which reps he makes. What is watched is that list and nothing else. `S.solo` keeps it until it is left, and `FL.resume` opens it again from the first rep.
  - Every chance on the sheet comes from `FILM.drill`. What is not known (his ceiling) is a range, `+0 to 2`, and what came of it never says more than the range did.
  - The result is acted out first and said after, in one short line. The key says what it does, never how it went. Run `node tools/session.mjs <url>` after a change.
  - Studying a man and a second role are not work on the floor: no drill, one price.
- **A big moment lands before it can be tapped away** (the owner: "It's too easy to quickly tap through a lot of stuff that pops up"). A new combo (`BOARD.link`): the men who ran it are chained on the floor, its drills pop up, they shake, the chain closes link by link, and only then its name, what it helps and what it opens. A change of who we are (`BOARD.turn`): the old badge shakes and is the new one. All of it the first time, `QUICKER` after, never instant. `new-combo.mjs` holds it.
- **Dinner is the last thing of a day, and a swim the first or the last** (the owner's rule). `SIM.order` puts any list right and drops nothing, `practice` and `preview` always use it, and `PLACED` has the one line that says why. On the board they sit in the last slot with the empty ones before them (`slotOf`), and the day is run that way.
- **A tired man does less** (`worksOut`, which asks `rotation.js`): in a drill that takes effort a worn out man sits, a tired one does half for half the XP and half the energy. A practice with nothing in it is a day off (`DAYOFF`), and it asks first.
- **Running is speed or playmaking** (the owner's call), and it still builds a man whose role is stamina.
- **XP bars go both ways, and are true** (the owner's ask). `SIM.bars` is the only place they come from, `SIM.earn` the only way a skill gets better in a season, `PARTS.xpbar` the only drawing. From year `PRIME` a man who is due to lose something in the summer loses `EBB` of it a bit at a time after each practice, and the summer takes that much less, so a season costs him what it did before. A man at his best has a word in place of a bar. A list of men never shows more than one bar a man, his OVR, with a short line of what changed under it: every other bar is on his page, a tap away. The summer pages have none (the owner: they were "way too confusing").
- **XP is shown times ten** (the owner's call, and nothing else about it changed). The engine counts 100 to a point. Every number of XP a player reads goes through `PARTS.xp`. `tools/advice.mjs` finds one that does not.
- **No numbers come up in practice** (the owner: "too overwhelming"). One picture at a time comes up over a man and flies to its category (`token` in `flow.js`), and it carries all that is due. What each man got is on the report: his OVR beside his name, green when it rose, and the XP his bar moved by.
- **The coach has one idea before every practice** (`SIM.advice`, said by `ideaSays` in `board.js`): tired legs, an archetype one practice from mastered, a man one practice from a point, or a way of playing most clubs are better at. It is true, a whistle marks the drills that fit, and it is only an idea: no prize, no penalty, nothing put in the plan. Run `node tools/advice.mjs <url>` after a change to it or to what a drill is worth.
- **What you see in practice is what happened** (the owner's ask). `SIM.practice` settles it all before the first whistle: who takes part (`crew`: the ten who play first, up to `CREW`), every shot in the order it is taken (`form`), who is on fire or cold, and the XP (`step.xp`).
  The floor only shows it: a man on fire makes every shot, a cold one starts with misses, the bar at his feet ends where his skill is. Good and bad days even out, so shots do not speed up growth. Ask `Z.next` before a shot and tell `Z.rep` after it. Run `node tools/gym.mjs <url>` after a change.
- **A new combo comes up in its box the moment its last drill ends** (the owner's ask), before the huddle, one at a time. `BOARD.comboBox` draws it there and on the report, and nothing else does. One he knew is only called out.
  - **It sets a man on fire** in the next drill that trains a skill (`litDay` in `sim.js`, `q.lit`, one for every drill that finished one). When no such drill is left, he burns in the first one of the day, and nothing on the screen ever says why.
  - **The report leads with how many**, then every new combo at one size and every new drill by name. Only a combo he ran again is a short row. Run `node tools/new-combo.mjs` after a change.
- **What the coach says in a huddle is true** (`LINES`, `plan`): who leads, who is tired, how the last drill went, who comes next, who we are. No digit in a line. A combo he names was found before that day, and no line holds a combo's name by accident.
  Every drill has lines of its own: a new drill needs two or more. `S.hud` is what he has said, so he says what he has not said for longest. Run `node tools/huddle.mjs` after a change.
- **Nobody gives a clue about a combo** (the owner's call). Not the book, not the preview, not the coach, not a near miss. They are found by trying drills together. The book shows the
  ones found and a count of the rest. Enough of them are pairs a fan would try (the last lists of `C1`): run `node tools/combos.js` after a change.
- **What carries between runs:** combos found, known clashes, and a name that went into the walls (`rtr_combos`). Drills are learned again.
- **Every man has one role** (`roles.js`): eight basic ones, twenty a club has to find. He learns it by minutes, by drills of its category and by Game film. A level is only ever won at a practice or in the work sheet, where somebody can see it (`minutes` waits in `m.rw`, `train` counts it).
  - **Nobody gives a clue about a role that is not found.** Same rule as combos. A blank place and a count, nowhere a name, a word or a condition. `ROLES.need` is only asked for a found one, clubs you play only ever have basic roles, and the booth names a role only when one of your men has it. What was found stays known on this phone (`rtr_roles`).
  - **What a role does is a rule on the floor.** Its words are `do`, its rule is `e`, both in `roles.js`, and `game.js` asks for it (`kit`, `cover`, `odds`, `sum`, `show`). After a change run `SOLVE=1 node tools/roles.js`, then `EVEN=1 node tools/roles.js 3000`, then `node tools/games.js`. Clubs you play have roles too, so the year still scores like the year.
  - **The five need five things covered** (`WANTS`), and a role says which. That is what "how they fit" is made of (`chem`), and it is why five of one role is a bad five. Roles that go with an identity let the five take it further (`lift`, inside `caps`).
  - A role that needs a man's skill, height or age asks the game's own ratings. Never say more about a real man than that.
- **A free agent is on no club** (`market.js`, the only file that says who can be signed). A man under contract is never offered. Signing happens in two ways.
  - In the season: men on no club, OVR `LOW` or less. Made up men fill the list when the real ones run out, and it says so.
  - In the summer: men whose deals ended and were not kept. Each has a club that wants him and a day he chooses. `odds()` is the one sum, for the page and for the answer. The page shows a word and the reasons.
  - A star has to stay rare. `tools/market.mjs` counts it over ten summers. Change the market to fit it, never `EASY` to fit the market.
- **The summer is one page** (`offseason.js`): the steps, what is open, what is next. It is left only by Start season. `SIM.turn` turns the year when your own deals are settled, `SIM.bloom` shows what the summer did to your men after the market. `S.off` is there in between. A new stop goes in `FLOW.resume` and in `killed.mjs`.
- **Game film is the second thing to spend** (`film.js`). Earned, never bought, never sold, and spent on people only: your men, and your staff. `FILM.earn(S, reason, amount)` is the only way in and `EARN` is the one table of reasons. Half of what is left goes every summer. Late money cannot buy it: what staff and gym bring tops out (`steady`).
  - **It is always called Game film, or film for short.** The drill family with the key `film` is called Talk it over and its drills never say film, tape or study, or a player would think they cost it. What you do with a man and film is **Train**, on every key.
  - Its picture is the `film` icon: a strip of film with a ball in the frame. It stands on every price and every key that spends film, and the count is in the top bar beside the money.
  - The range on a key runs from the worst session of the least he could be to the best session of the most he could be, so the truth is always inside it, and it tells nothing the card does not.
- **The staff is trained with Game film** (`staff.js`, the owner's ask; its pages: `staff-page.js`, `staff.css`, and what is acted out: `staff-scene.js`). Three tiers, Novice, Proven and Elite, set the day he is hired: what he costs, where he starts, how far he can go. Five levels in each, one at a time, each dearer than the last (`COST`). A better tier can always go further.
  - Every rule asks `SIM.lvl(S, job)`, 0 to 3 with quarters. The best is as good as the best staff ever was here, and no better: above it a well run club wins more. What a page says he does is `STAFF.does`, the engine's own number.
  - **A level, a hire and a firing are acted out on the gym floor** (`STAFFSHOW.play`), never told in words alone: he works, his bar fills, the number moves, and then the words, few.
  - Seasons with you still help for free (`raised`). One from before there were tiers has no `l` and is worth what he always was (`OLD`). The film spent on him goes with him.
  - After a change run `node tools/staff.mjs`, and `balance` after a change to `COST`, `STARTS` or what a level does. Change the price to fit it, never the noise.
- **The staff grows too** (`retire`, `staff`): a man who retires with a role mastered may come back as an assistant and teach it, in his own look and a suit. An assistant with you long enough may ask for the head coach's chair.
- **There is always something left to earn** (`HONORS`): they count seasons, not stretches, and `strike()` gives them out once a year.
- **The practice screen stays compact** (approved as it is): small slots, one line of eight marks, one line from the coach, drill rows two to a row, small lockers (one row a kind on All, the last one
  says how many more). At least four drills can be seen at 375x667 before a thumb moves, on day one too.
- **The library is `drills.js`.** A drill needs a source, a mode for the gym floor (`MODE` in `flow.js`) and a picture in the little
  chalk language that `parts.js` draws. Most combos are in every run. `WILD` of the second list are picked by the seed.
- **Cash and the cap are two things and never look alike** (the owner's words). Cash is the coin and gold: what is in the bank. The cap is its own picture and green: a limit on what players are paid.
  Both are drawn in `money.js` and nowhere else: `MONEY.cap(S, { after, add, next, q, mini })`, `MONEY.cash(S, { cost, after, next })`, and `MONEY.both` for a sheet that asks (`DECIDE.open` has it, `UI.sure` takes `money`).
- **Dollars are real dollars of the season** (`pay.js`, the owner: "model it after a real salary cap"). `S.cash` and every pay are in thousands. The cap is the real one from 1984-85 to 2025-26, and runs on by a rule before and after.
  Pay is a share of that cap: the smallest deal 1 to 2%, a rookie 9% down to 1.9% by pick for four years, the largest 25 to 35% by seasons played, 4.5% at OVR 70. A three year deal goes up 5% of its first year each year.
  Any other amount is a constant in units of a cap of `PAY.BASE`, times `SIM.dear(S)`. Never compare `S.cash` with a bare number. `node tools/pay.mjs` holds the table, the shares, real rosters and old saves.
- **Every dollar goes through the books** (`books.js`): `BOOKS.put(S, kind, amount, name)` is the only way to move `S.cash`. The money page (a tap on the cash) is made of them, and `node tools/money.mjs` fails on a dollar that is not in them.
  The forecast (`BOOKS.ahead`) is the engine's own sums on the stretches that are left. It is held to what really comes.
- **It is payroll, the cap and cap space** (the owner's words). A page with a price on it takes the class `w` (this season) or
  `wn` (next season) and gets the strip under the top bar. `UI.capDraw(add)` shows it with a man you are only looking at. The roster says the cap space in its own bar, and the payroll is a tap away.
- **A trade goes through `trade.js`**, the only file that says what a man or a pick is worth, who is for sale, what a club says to an offer and what is legal. Yours, theirs and one between two other clubs ask the same `TRADE.see(S, D)`.
  - Money in there is a share of the cap, never an amount. A star has to stay rare: far more than he is worth (`STAR`, `DEAR`), and some are not for sale at all (`status`).
  - **Nobody says no to a gift** (`gift`). The star prices stop a star from being bought cheaply. They never stand in the way of a better man. A rule in the way is never a lack of interest: he likes it, and puts the rule right himself.
  - **You offer to find out.** Before it is sent, the page has facts only: pay, cap, team, and the rule in the way with its fix. Never a hint of what he thinks. `TRADE.offer` is his answer: yes, a changed trade he would take as it stands, or no and why. It costs patience (`S.talk`, saved), and he warns you once before he leaves until the next stretch. `TRADES.result(D, A)` is where a scene hooks in.
  - Change a number, then run `node tools/trade.mjs`. It adds up what each side gets by itself, so never make it ask `see` instead.
- **A big decision has one layout, `decide.js`**: the question, the man, what changes, the choice, the cap space, one main key. Sign, trade, release and keep are built on it. It is `UI.sure` inside, so it is the one question. `DECIDE.open({ at, view, fn, wire })`, and what `view` gives back is written at the top of the file.
  - The numbers come from `SIM.trial`: the act done to a copy of the club by the real rules. Never work out an after by hand. A wrapper round `SIM.sign`, `swap` or `waive` passes on every argument.
- **A position nobody can play can always be filled** (`gaps` and `fillers` in `sim.js`). Two made up men, far below a bench, for one year, over the cap too. With twelve men one is released in the same question. They bring nothing in a trade. With fewer than ten men (`START`) it is the same for each empty place on the bench (`short`), and the roster says "Add a man". `node tools/gaps.js` proves it.
- **A man out hurt can be replaced** (`outs`, `standIns`, `subOf`, `places`, `tooMany` in `sim.js`; `FLOW.replace(m)` opens it). One man for each man out (`q.for`), to the end of the season, never traded, free to release, gone in the summer. The hurt man takes no roster place while somebody plays for him. When he is back and there is one too many, the main key asks who goes, and practice waits for it. Count places with `SIM.places`, never `roster.length`. `node tools/replace.js` proves it.
- **Never draw from a canvas that is written to again.** A phone may hold a `drawImage` back, and
  then it shows what the canvas holds later. One picture, one canvas, made once. A piece of a
  picture is drawn with `PPL.blit`, which stays inside it.
- **People on the street are to scale.** 20 scene pixels beside a door of 24 (`FOLK` and `MEN` in
  `home.js`). What they hold goes by the same share.
- **Two clubs on one floor never look alike.** `kits.js` has every club's home (light), away and alternate, by year, and one
  picker, `KITS.tonight(host, guest, year)`. A game, a bench, a chip on the board or a card about a game wears what it says. Outside a
  game a man wears his home shirt. How far apart is far enough is `RULE`, in that file and nowhere else. Plain colors, no logos.
- **Pictures of men are painted by a worker** (`rig-worker.js`, the same `rig.js` on another core) and put on a canvas once. No worker, and they are made in idle time as before. A new pose needs nothing for it,
  but `rig.js` may use only `kits.js` and `people.js`, and no page. `tools/holds.mjs` says whether anybody stands stiff on a slow phone. The frame stepping tools switch the worker off (`clock.mjs`).
- **The head coach has one wardrobe**, `KITS.coat`, by the year. `PPL.bossOf` dresses him for the sideline and for when he talks. In the gym he wears the club's polo.
- **Anybody who talks moves his mouth** (`PPL.talk`, `PPL.lips`): three shapes painted on the one face, over the picture, so no pose needs a second picture.
- **What he wears is painted on him.** Every pixel of a man is asked where on his body it lies, and the cloth and the number are
  painted by that (`make` in `rig.js`). A new pose is a line in `POSE` and nothing else. Never lay a number on top of him.
- **A shirt covers him.** The neck ends just under the collarbone on every cut: a V, a round neck and a wishbone differ by their trim,
  never by depth. Straps are wide. From 1995 to 2014 a shirt hangs loose over the shorts, before and after it is tucked in (`ERAS`, `cloth`).
- **A cut is ours.** `CUTS` in `kits.js` is our own set and a club's pick is seeded. Never copy a real shirt's design. A number
  always lies on the plain shirt (`cloth` and `NUM`, held by `tools/kits.mjs`).
- **A man is drawn at the size he is shown** (`fineOf` for a stage, `real` in `ui.js` for a card), never stretched. `PPL.person` does
  the same for a coach or a fan.
- **A playoff crowd comes in the host's color** (`KITS.crowd`, the last argument of `COURT.arena`). Any other night it is mixed.
- **The arena is eight pieces** (`arena.js`, `S.house`), each with one small rule and one number. Its cost, its effect and the words for it are in that table and nowhere else. `S.arena` (0 to 2) is only the size, worked out from the upper deck. `arena-page.js` sells them, `stands.js` draws the building and the big board, `crowd.js` the people. Every place that draws an arena takes `house`. A piece may never be worth more than a man: run `node tools/bot.js` with `ARENA=0` and `ARENA=first` after a change.
- **The crowd and the board know what you know.** They hear of a shot from `O.saw` in `night.js`, when it goes up and when it is down, and never look at the result before. `node tools/arena.mjs <url>` holds that, the pieces and the old saves.
- **You are the GM. People in your club tell you what happened** (`voices.js`, the owner's ask): your head coach (practice and the
  court), the club owner (money and the town, one of four tempers per run) and your star (the room). The scout, the trainer and the
  writers, now and then. Our frame, our people, our words.
  - **A message needs a tap, a ticker does not.** A message comes up only on the club page and awards night. Never over a choice, a
    sheet or a watched game, never two without the player doing something between. `BUDGET` says how many. The rest goes in the log.
  - **Nobody from the club speaks while a game is on**, the horn and the title with it: the booth has the floor. A night you watch is
    saved at the horn, and the coach's line for it waits for the series page (`playing` and `GO.event` in `voices.js`).
  - **In the spring the coach talks after every night you watched**, and otherwise at most `BUDGET.series` times a round and `BUDGET.spring` in all. The rest goes in the log. What kind of night it was
    (`c.s.*`) comes before how the series stands.
  - **Every line is set off by a fact of the run and every number in it is a slot filled from the engine.** A line has no digit of its
    own. A new trigger is a row in `voices.js` (test, weight, wait, where) and its lines in `voices-lines.js`, three or more.
  - **The star is a real name with an athlete's voice.** Never a quote, never his real life, family or history.
  - **A tap past a question is not an answer.** He waits: the log and its key say so, and it is asked again from there (`later_`). When the stretch turns, it lapses.
  - **What you answer him does only what the button says** (`ASKS`, sizes in `EFFECT`). A promise is watched (`keep`) and he brings it
    up again. How you kept your word is `m.glad`, and it moves one thing: what he asks for when his deal is up (`GLAD` in `sim.js`).
  - **Two calls hook it in**, both in `ui.js`: `VOICES.screen` in `show()` and `VOICES.event` in `save()`. It reads the rest by comparing
    the run with what it saw last. What it remembers is `S.vox`, and a run without one starts one.
  - The look is `voices.css` and nothing else. `?voices=off` is for tools that film the street.
- **A club can be made** (`club-maker.js`, the owner's ask). A made one is a record of the same kind in `S.club`, so nothing may ask which of three it is.
  - **The first page deals three ready clubs and "Make your own", all four the same size and in view without scrolling** (`pool.js`, `start.js`, the owner's ask). Three others come every visit and on "Show me others". A new one goes in `POOL.ALL`, and `tools/logos.mjs` holds its name, colors and logo.
    **An emblem never wears the colors a real club has it in** (the owner: "too similar to Miami"). The table is `REAL` in that file: add a row before a new emblem goes in the pool.
    The three in `sim.js` (`CLUBS`) are for old saves, seeds and tools. They are not dealt, and they never change.
  - **Nothing reads a name off the page or a save but `MAKER.read`.** It keeps letters, digits, spaces, dots, hyphens and an apostrophe, so a name can never be anything but words in a template.
    A save's club goes through `MAKER.mend`. Test a key with `has`, never with `COLORS[k]`: a save can say `__proto__`.
  - **Colors come from the palette, two of them, and `MAKER.dress` makes the rest**: home white, away the main, third the second, the trims, the paint and the panels. A shade that does not pass is moved to the nearest one that does and the page
    says so. A color that cannot be is gray and says why. Never a free color. After a change to `COLORS` run `node tools/kits.mjs`.
    **Neon is the exception** (`GLOW`, the owner's ask for High Voltage): it is the home shirt itself with a dark number, and the second color is the road shirt, the floor and the panels.
  - **`mark` changes with anything you can see**, because every picture is kept under it. The arena of one of the three is in the keys of `home.js` beside it.
  - **A name that has to fit goes through `MAKER.fit`, `MAKER.sign`, `MAKER.board` or `MAKER.spoken`** (the strips of a court, the sign on the street, the scoreboard, the booth). On a page it may break (`club-maker.css`).
  - **A logo is a bare emblem, an extra or none, and a ribbon with its letters or its name or none** (`em ex tx`), in the club's two colors. Never a shape round it (the owner's call). All of it is
    `logos.js`. `LOGO.draw(club, px)` is the only painter, at the screen's own pixels, and `PARTS.crest` and `MAKER.badge` go through it. It has a light line round it everywhere but on the light panel of the arena's sign,
    and tiny it is the emblem alone. The art is the owner's and does not ship: `tools/logos.py <folder>` cuts it into `assets/logos/` and writes `logo-map.js`. Never edit those by hand.
    A page loads only the pieces it shows (`LOGO.need`), the maker loads them all. Its colors are `TINT`, not the shirt's. A real club has no logo.
    An old emblem goes through `OLD`: never drop a key. The names in `EMBLEM` are no real club's. After a change run `node tools/logos.mjs`.
  - **Nothing in the maker is painted inside a tap.** It goes through `PPL.slowly` in slices, onto the canvas already on the page. A man comes from the painters (`UI.sitIn`). It froze the owner's iPhone when every tap painted everything. `node tools/maker.mjs <url>` holds it.
  - **Later:** the arena and the letters whenever you like. Name and colors once in `DECADE` seasons, before the first practice, for `REBRAND` of the fans, and the owner has a word (`o.rebrand`).
    Who the club was is `S.was`. A page about an old year asks `MAKER.then(S, year)`, never `S.club`.
  - The filter knows English and a few words of three others, in rot13. It is a net with holes: say so, and add to it.
- **The promise to the town is all in `promises.js`**: the pool (`P`), the three that come up (`offers`), the chance, what it pays (`PAY`) and costs (`costFor`), what is counted (`tally`) and its pages. Every other file only calls it.
  - **The words about the chance are true.** They are off the card (`SHOWN` in `promises.js`) until `FIT` is made again on the rules of today. "Should be doable" is kept 65 to 85 times in 100, "Could go either way" 30 to 50, "A long shot" 10 to 25, by a hand that tries. A promise that lands in no band is not offered. The
    numbers behind it are the `FIT` line, made by `node tools/promises.js fit` and `cal`, never by hand. After a change to the odds, the money, the fans or how men grow, run the check and make it again if it fails.
  - **Three a season, each of another kind, none of them from last season.** One should be doable, one could go either way, one is about who you are. They are made once and saved (`S.vow.list`).
  - **A card says all four things before you pick**: what you promise, how hard it looks, what it pays, what breaking it costs. The exact rule is on the card you tapped and in Details. A promise with two halves says "Both."
  - **A prize is one thing, sized by how hard it is, and it never adds up for ever.** `CAP` is the most the town gives over any ten seasons. A first round pick is only for a long shot or a promise over three seasons, never before season
    three, and only after a promise kept the year before. The draft has one round: the big pick is the 6th in it, the late one the 18th (`GIFT`, `LATE`).
  - **What a kept promise turns on for a season is `S.perk`**, read with `perk(S, k)` in `sim.js` and written nowhere but in `promises.js`. What stays for good is `S.vow.got`, and it is for looking at, never for winning.
  - **A broken word always costs some fans**, more for a bolder one, and the town brings it up next year. Three kept in a row and it forgives half of one.
  - **A promise from an old save keeps its own prize** (`modern`).
  - **It is asked once, through `UI.sure`**, like every decision you cannot take back. Never a second question of its own.
  - **A promise pays in Game film only when film is its prize**, through `FILM.earn(S, 'promise', n)`. A kept promise on its own earns none.
  - **A promise that waits for the summer** (he stays here) is answered in the summer, man by man (`reveals.js`), and on the page after it.
- **Awards night is watched, never forced** (`awards.js`, the owner's ask). All seven are given every year, also in years when some did not exist in real life. A choice.
  - **The vote is the season.** `SCORE`, `office()` and `bench()` score everybody from ratings, points, wins and how much better he got. The best three are finalists, and `VOTERS` voters with an eye of their own (`EYE`) pick. Nobody wins who hardly played.
    It is decided once, in `give()`, when the season is closed. The show only tells it, so a skip, a tap or a reload changes nothing (`S.hall.now.at` is where the night stands).
  - **Executive of the Year can be yours, and is never a gift for a title.** Careless hands about never, sensible rarely, skilled 1 to 3 in ten years. The page says why, or who beat you. After a change to a weight run `node tools/awards.js`.
  - **The commissioner is made up** (`LEADER`, `HALL.boss`): bald, white, glasses, a suit, the same man all run, and older as it goes on. Never a real one's name, words or manner. The hall, the trophies and every line are ours. A line of his has no digit.
  - **Trophies and rings are the owner's art** (`trophies.js`): no league's trophy traced, no logo, no name. Cut at the size it is shown (`TROPHY.real`, `TROPHY.ring`), never stretched. A line that names one says what is on it.
    A title is a ring in the trophy room and on the title night. The ring box (`TROPHY.box`, `view`, `light`) is made and nothing opens it yet.
  - **Other clubs' coaches and executives are made up too.** The coach is the man on their sideline.
  - **What is won is small:** fans, a dearer next deal (`PRIZE` in `sim.js`), a more patient owner, a word from your people.
  - **The hall gets there by itself** (`hall.js`). The page says who sits and who won, and the chairs change in the dark. Never set a man down in the light.
- **Icons, identities, trophies and rings are never drawn in code.** They come from the owner's art, which does not ship: `tools/art.py <folder>` packs it into five sheets in `assets/` and writes `art-map.js`, and `art.js` cuts each picture
  for its exact size on the screen. Magenta in the art is the club's color. A picture on a page is `PARTS.ic`, `mark`, `chip` or `way`. A new sheet loads after the first page (`ART.later`), and only the icons are preloaded.
- **The share picture is our own town from across the street** (`tools/share.mjs`), with the name and the link inside the middle square a phone may cut it to, and the icons are the owner's ring (`tools/icons.py`). A new one gets a new `?v=` in `index.html`, and the manifest for an icon.
- **A record is a row in `REC`** (`records.js`), counted from games that were played. It is news only when a mark from an earlier season is passed, once a season, in the paper or on the page after the show. What cannot be counted is not in the book.
- **`records.js` stands in front of `sim.js`** (`door()`): it wraps `verdict`, `closeStretch`, `openPost`, `courtDone`, `nextStretch`, `closeSeason` and `turn`, and `sim.js` does not know it. What it keeps is `S.hall`, and a run without one starts one.
- **A number is retired for a man who has stopped**, wherever he played last, if he gave us `HERE` seasons or more and earned `BAR` points here (the owner's rule). `WALL` in `records.js` says what counts, `tally` what each thing brought him, and his page and the trophy room show it (`R.standing`, `road`).
  Before a home big night his shirt hangs over the circle, what he earned comes in one thing at a time (trophies on the floor, his lamps), and then it is asked, once (`SCENES.number`). Yes: he walks out in a suit and it goes up. One of yours who passes the bar while he plays is shown the same way, once (`SCENES.passed`). No limit to how many, never two on one night, and never on ring night. It hangs as a shirt, never a banner, only in your building. Who wears it that night keeps it while he is here, and nobody new gets it (`settle`). Only for your club. The man himself never speaks (a real player is given no words we made up): the club owner does, and he points and has a hand on his chest. Run `node tools/retired.js`, and `tools/scenes.mjs`.
- **The break** (after the second stretch) is one page: your men among the best `PICKS`. They lose `TOLL` energy, everybody else gets `REST`.
- **The schedule is drawn once, on the first day, and never moves** (`SIM.schedule`, `S.cal`; the owner's ask). Each stretch comes from its own dice (`drawStretch`). `openStretch` plays what is on the list. A save from before it keeps its open stretch, and only the ones not open yet are drawn.
  - `schedule.js` is the page: under League, a tap on the record in the top bar, and where "Play the games" plays the stretch out (`FLOW.ticker`). A result comes from the book or from the games already seen, never ahead of it. No canvas in a row.
  - The last big night is a club you met, not always one that beat you. A line that says "last time" asks `SIM.lastMet`, never `S.now.old`.
- **A moment lands before it can be left** (`pace.js`, the owner's ask: savored, not tapped through). Whatever pops up gets `PACE.hold(page or sheet, kind)`: the key that leaves it is not there until the moment has landed, and then does not
  react for a beat. In full the first time a save sees the kind, shorter after that, never under a second (`KINDS`; `S.mom` remembers, from the moment he leaves it and never before, so a phone that dies in the middle shows it in full again). `ALWAYS_FULL` in that file is the one switch for in full every time. A new kind needs a row in `KINDS` and one in
  `tools/pace.mjs`. Only the key waits: what he needs to know is readable at once. A moment with nothing moving is short. No new key that skips or speeds anything up.
- **No result is only words** (the owner's rule, 2027-01-02: "I never want the result of anything in the game to simply be words popping up as a little pop-up"). It is acted out first and said after, in `moments.js`. `MOMENT.play(kind, d)` has the whole screen, and
  `tick`, `fill` and `fly` are for a page that is a scene already. It reads nothing from the save and decides nothing: the thing is done and saved before the first frame. `moments-play.js` hands it the real men and numbers, `moments-rooms.js` has the rooms and the things in them.
  The person reacts before the words. A number that changed is seen changing. A title and one line. One bar a man. A key says what it does, never "Good". The floors and the crowd are the game's own (`court.js`), so a scene is never plainer than a big night.
  A picture of the owner's (`assets/things.webp`, cut by `tools/art.py`) goes in by its name. A thing with no picture yet is drawn in `DRAWN`. `?moments=off` is for the checks of everything else. A new kind needs a row in `tools/moments.mjs`.
- **What comes out one at a time has one pace** (`STEP` in `reveals.js`): the three writers, the show, the summer man by man, the order of the draft, the break. The biggest is last and is held a breath. The first time there is no Skip.
  After that it runs quicker and there is one, a second in. A tap goes on only when the one you look at has landed. Awards night keeps its Skip from the start. Speed and reduced motion count. Nothing is decided by watching. The order of the draft is the lottery's (`draft.js`).
- **The draft is four files with the rules, and one with the screens** (`draft-night.js`). `lottery.js`: the real rules by year, odds worked out and never sampled, one seeded draw kept in `S.lotto`. `draft.js`: who comes out, the mock, how a club picks. `scout.js`: the facts about a man, what the
  scouts know, the boards. `draft-data.js` (real picks, sure things, positions) is always there, `prospects.js` (born, school or club, last college season) comes with `SCOUT.load()`. Both are made by `node tools/build-prospects.mjs`. Run it after `data.js` changes.
  - **A sure thing goes first, always.** The list (`SURE` in that tool) is short: only men every club would have taken. Everybody else moves inside his tier (`TIERS`). After a change run `node tools/draft.mjs`.
  - **A real man's facts are real or missing.** Never fill one in. An invented man's line comes from what he is now, never from what he could be.
  - **The mock and the boards never use a true potential**, so no order gives a man away. What a man could reach is only told by `SCOUT.scout`, never exact.
  - **A man who really came over years after his draft** (Robinson, Jokic, Ginobili) can be drafted in his own class, and plays for whoever took him at once (`early`, `WAIT`).
  - **Before he is drafted a page says only what the scouts say**: ranges, never his OVR, his skills or where he really went. What a man really went at comes after the pick. Where there is no college line, the page leaves it out.
  - **Lottery night is every year**, also with no pick (then it says why). The odds come first, then the picks from last to first. `S.here.lot` is how many are turned over, so a killed app goes on from there.
  - **The draft board** is one sheet with every pick, first to last. A pick that was called shows the man and where he really went, one to come only who holds it. The night waits while it is open, and it saves nothing.
  - **How many you have at each position is `depth.js`, on every page that asks.** `DEPTH.strip(S, men)` is the five chips, `DEPTH.sheet(S, men, opts)` the roster behind them, `DEPTH.count(S, men)` the rule (in the file's head). `men` is who would be there after the choices made so far. No page counts positions its own way.
  - **Scouting trips** (`SCOUT.look`): a few a season, sent from a man's report, from the office door or before the lottery starts. A trip is saved at once.
  - Positions (`DRAFT.places`) are data, and the lineup rules ask for them. The owner's corrections go in `tools/positions-hand.mjs`.
- **One layout for every screen, in `wide.css` and `wide.js`.** `data-w` on `<html>` is the only switch: nothing for a phone, `tab` for a tablet held upright, `desk` for a wide window or a phone on its side (`data-flat`). A page is never written twice. Ask `WIDE.room()`, never `innerWidth`, for how wide a page is.
  - On `desk` the page's foot, and what a phone shows under the scene, stand in the column on the right. So the orange key is at its foot, not over the rooms.
  - **The saved spots** (`.saved`, `data-ad`) are empty boxes of a usual size. They show nothing, and there are none on a phone, in practice or in a night. `SPOTS` in `wide.js` draws their outline for us.
  - A scene is drawn in whole pixels of the screen (`fit`). The phone's Back closes a sheet, then leaves the page, and never the game by surprise.
- **The development team is `dev.js`, its page is `dev-page.js`.** Its name is the owner's: **Dev Squad** on a key, a chip or a tight line (`NAME` in `dev.js`), **Development squad** where it is explained or there is room (`LONG`). Neither is written anywhere else.
  - A man who is down stays in `S.roster` with `m.out = 1` and `m.dev`. So anything that reads `S.roster` has to skip `m.out`. Places go through `SIM.places`, pay through `DEV.pay`.
  - It is a trade, not a gift. It may not make a well run club win more titles: `node tools/dev.mjs balance` after a change to a number in it, to growth or to scouting.
  - The range on him (`SIM.pot`) only ever gets smaller. He goes only before the first practice, and comes back only halfway or in the summer.
  - Its small picture is drawn in code because the owner has no art for it yet. His art replaces it.
- **The focus player is `focus.js`, its pages are `focus-page.js`.** One man at a time. Game film goes into him by itself when a stretch closes, and a full bar raises what he could reach by one. It never raises what he is.
  - The price rises with the rating, his age and the points he has already had. +8 in all is the most, and hard to get: the owner's call. A page shows the price from the range it shows, so the price tells nothing more.
  - The other clubs keep the same rules (`F.clubs`). After a change to a number: `node tools/world.mjs` and `node tools/focus.mjs balance`.
- **Files own one thing.** Rules: `sim.js`. A trade: `trade.js`, and its pages: `trade-page.js`. Who may play where, the ten, minutes and energy: `rotation.js`. The real cap and what a man is paid: `pay.js`. Where the cash went and where it goes: `books.js`, its page and every cash and cap bar: `money.js` and `money.css`. A man's career: `careers.js`. The other clubs: `clubs.js`. The shell, the club, the roster, the gym and the league: `ui.js`. The way in (title, year, first draft): `start.js`. The office and its doors: `office.js`. How good the staff is and what a level costs: `staff.js`, its pages: `staff-page.js`, what happens to them: `staff-scene.js`. Practice, the nights and the spring: `flow.js`. After the last game: `yearend.js`. Awards night: `awards.js`, what the commissioner says: `awards-lines.js`, its hall: `hall.js`, every trophy in the game: `trophies.js`, its look: `awards.css`. The record book, the trophy room, retired numbers and the break: `records.js`. When a moment can be left: `pace.js` and `pace.css`. The first season: `guide.js` and `guide.css`. The pace of a reveal and the summer man by man: `reveals.js`. Lottery night, the board, a man's report, scouting trips and the draft: `draft-night.js` and `draft-night.css`. How many at each position: `depth.js` and `depth.css`. Painted places: `places.js`. The library: `drills.js`. What every part looks like: `parts.js` and `style.css`. The practice plan, the report, the night
  before a big one and what you know (who you are, the years, drills, combos): `board.js`. The huddles, the coach on the gym floor and his words there: `huddle.js`. The promise: `promises.js`. Who talks and when: `voices.js`, their words: `voices-lines.js`. Any club, man by man, from its OVR or the standings: `teams.js`. What they wear: `kits.js`.

**Stamp before every commit:** `node tools/stamp.mjs`. A phone holds a file for four hours, and the stamp in `index.html` gives each release new addresses. After a merge, run it again. `copy-check` fails on an old one.

**CI:** `.github/workflows/ringchasers-checks.yml` runs the words, stamp, uniforms, looks, posture, the draft, the world, every screen at two phone sizes and five others, and one season with its memory, only when the game changes.

**Pictures have a budget.** An iPhone gives a page about 400 MB of canvas and then draws every new one blank. Anything kept goes on a `PPL.shelf(pixels)`, a page's own canvases are given back when it goes (`PPL.wipe`), and `node -r ./tools/memory.js tools/play.js <url> 41 390x844 - 2022 3` must stay under its limit. Run it after a change to how anything is drawn or kept.

 A club of your own: `club-maker.js`. The ready ones: `pool.js`. The odds of every trip: `game.js`. Roles, what they do and how they open: `roles.js`. Game film: `film.js`. A man's session in the gym: `session.js`. Every page and sheet for both: `roles-page.js` and `roles.css`. Who goes where on the big night: `night.js`. The officials: `refs.js`. The two who call it: `booth.js`. Motion and drawing: `rig.js`,
  `motion.js`, `hoop.js` (the rim, the net and how a shot goes in), `plays.js`, `court.js`, `people.js`, `home.js`, `world.js`. Looks data:
  `looks-data.js` is made by `node tools/build-looks.mjs`. Run it and `node tools/check-looks.mjs`
  after `data.js` changes, because ids rely on the order of men in `data.js`.

## What it says: no text a new player could misread

The owner's rule, after day one said "No name yet" and he read it as the club having no name: "We can't have any misleading text like what we just fixed."

**Never wordy (the owner's call).** A card about a man is numbers: his stats a game (`29.8 PTS`) and his club's record (`53-29`). No sentence where a number, an icon or two words will do, and never a sentence that has to be read twice.
`copy-check` holds every line to a limit in words and sentences (`KINDS`): a page 13 and 2, a promise 15 and 3, a voice 14 and 2, the huddle 12 and 2, the booth 11 and one.
Only a line behind a details tap may explain (24 and 3). A line that is too long is cut. It does not go on `LONG` unless every word is a cost or a number he acts on.
Cut what a title, a label, an icon or a number beside it says already. Never cut a cost, a loss or "you cannot undo this", and never make a line vaguer to make it fit.

- **No text a new player could misread.** Read a line where it stands, as somebody who watches a game now and then and has read nothing. If it can mean something else there, it is wrong.
- **One word for one thing**, and never one word for two. The words are the glossary below (`GLOSSARY` in `tools/copy-check.mjs`, print it with `--glossary`). A new thing gets a row there first.
- **A button says what it does and what it costs.** One that is not to be had now says why. One that cannot be undone says so.
- **True in every case.** One and many, home and away, a win and a loss, before 1979, no identity, nobody on the bench. A chance or a guess says so ("about", "could"). `tools/copy-truth.mjs` plays seasons and holds the words beside them.
- **A number says of what**: OVR, energy, dollars, games, percent of what. A plus says if it is a total or a change.
- **A term is taught once, in place**, in a short line or a sheet. Never by a popup.

| Say | It is | Never |
|---|---|---|
| **OVR** | how good a man or a team is now, out of 100. A team: its best ten men | rating points, "a 67" |
| **could reach** | how good a man could get. A range until you know him. At his best: no higher than now. May retire soon: about to go | could be, POT, potential, near the end |
| **identity** | what practice makes a team: Runners, Clockwork, The wall. The second one is the second identity | name, play style, side |
| **Forming, Well known, Feared** | the three steps of an identity | Known for it, level |
| **team strengths** | the eight bars. In words: Weak, OK, Strong | team shape, Thin, Fine |
| **Shooting, Inside, Playmaking, Speed, Defense, Rebounds, Stamina, Clutch** | the eight, for a drill, a strength and a skill | Plays, Glass, Legs |
| **season, stretch** | a season has four stretches: one practice, about 20 games and a big night | month, period, spell, year one |
| **practice, drill, combo** | a practice is one session. Drills go in its slots. Drills that work together are a combo | session, day, click, trick |
| **XP** | what a man earns in a drill. 100 is one point of a skill | points, progress, experience |
| **clash** | two drills that cost each other half | fight |
| **big night** | the game at the end of a stretch that you watch | the big one |
| **playoffs** | after the season. The last round is The Finals | the spring (a voice may say it as the time of year) |
| **starters, bench** | who starts, and the five behind them. The rest: not playing | the five, second unit, depth |
| **energy** | what is left in one man, out of 100. Tired: under 58. Worn out: under 50 | legs, gas |
| **minutes** | how much a man plays: Auto, Light, Normal, Full | load, workload |
| **Best lineup** | the key that sets the best ten | best five, auto |
| **effort** | how hard a drill is | legs |
| **rookie, kid, veteran** | first season, first four seasons, the old ones | old hand, old head |
| **payroll, cap, cap space** | what players are paid, the most it should come to, and what is left under it | wages, wage line, wage room, salary, room |
| **deal** | a player's contract: a price a year and a number of years | contract. And never a trade |
| **trade, trade calls** | swapping men with a club, and the clubs that want to | deal, the phone |
| **patience** | how many poor offers their GM hears before he leaves the talks | mood (a player has that), interest |
| **release, leave, fire** | you let a player go now, a player goes when his deal ends, you let staff go | let go, walk, cut |
| **tickets, ticket money** | what the building brings in | the gate |
| **cash** | what is in the bank | money for one sum, funds |
| **league payment** | what the league pays every club each stretch, the same for all | TV money |
| **cap tax** | what a club over the cap pays in cash | luxury tax |
| **bills** | players, staff, upkeep and cap tax together | - |
| **fans, crowd** | the people who follow the club, and the ones in the building tonight | the town for a number |
| **club, team** | the business and its people, and the men on the floor | franchise, organization |
| **play our game, stop their strength** | the one choice before a big night and in a series | take theirs away, homework |
| **the promise** | one a season, to the town. Kept or broken. One over three seasons is a long promise. How hard: Should be doable, Could go either way, A long shot | goal, pledge, vow, a stretch |
| **Decade Score, season score** | the number after ten seasons, and what each season adds to it | the score, strike the score |
| **start over** | delete this club and begin again | new run, restart |
| **unlocked, unlock** | what you discover and what is counted: combos, archetypes, drills | found, find, discovered |
| **archetype** | what a man does on the court: Shooter, Stopper. He has one, and may learn a second. The word is written once, `ROLES.WORD` in `roles.js`: copy reads it from there, and the code and the save still say role | role, job, position, fit |
| **advanced archetype** | one nobody has at the start. It is unlocked, never hinted at | found, secret, hidden, class |
| **New to it, Knows it, Good at it, Mastered** | how well a man knows his archetype | level, rank, stars |
| **Novice, Proven, Elite** | how good somebody on your staff is, and how far film can take him: five levels in each | rookie, tier, stars. And never said of a player |
| **your focus, focus player** | the one man whose Game film goes by itself, to raise what he could reach | project, mentee, protege |
| **Game film** (film where space is tight) | what you spend on one man, or on your staff, to make him better. Earned, never bought | tape, video, points. And never a drill |

## How it looks: raised means tap, sunk means read

The owner picked it (direction D, `tools/ui-mock/d/`). Every screen is built from `parts.js` and THE PARTS in `style.css`. A new look is a change there, never on one page.

- **A key is raised** (`.k`): a light top edge, a fat bottom lip, and it presses down. What you only read is flat, or sits in a well. A flat strip in a list may open a sheet.
- **One orange key a screen** (`.go`, `PARTS.go`), always right above the rooms, saying what happens next. In a room with nothing of its own to do it is the club's next step (`UI.nextUp`, `foot`, `onward`).
  Cream (`.k`) is anything else you can do, club colored (`.k.quiet`, `place()`) a place to go, red (`.k.bad`) is for good.
- **Gold is chosen, or yours.** Gray is not now, and says why, in the small words on the key.
- **The bar on top** is the crest (the GM, his seasons, the settings), the record, the money and the date. **The rooms:** Club, Roster, Gym, League, Office. While something has to be finished they are gray and say so (`flow('lock')`).
  There are none before there is a club and while a floor is on (`flow(true)`).
- **Panels take the club's color** (`PARTS.wear`: `--mat`, `--mat2`, `--deep`, `--line`, `--mute`). Orange, gold and cream never change. `--fg`, `--mut`, `--okc`, `--badc`, `--hair` and `--well` follow the ground a thing is on, dark page or paper.
- **The overall is a patch** (`PARTS.ovp`) in the club's color, wherever two clubs are compared. Who a team is is a pill with stripes (`idp`), its shape is `strip`, `line8`, `rows8` or `duel`, always the eight in one order.
- **Type:** Graduate for a title, a big moment and a number sewn on. Bulbs only on a scoreboard. Everything you read or tap is Archivo, 13px or more. No pixel letters outside the art.
- **Calm.** One idea a screen, one choice at a time, the rest behind a tap in the one sheet (`UI.open`). A word that needs no answer is a `toast`.
- **No banners.** One goes up the night you win a title (`FLOW.champs`, the only page with one), and won ones hang on the beam on the club page (`beam`). It goes up on the court once, on ring night (`scenes.js`), and from then on it hangs there in every home game, in the same place and at the same size, with the retired shirts in a row under it (`RECORDS.hang`, the only place that says where). Small, left and right of the big board, never over it. With more of them they get smaller and closer. Not on awards night. The town's flags for them are titles too, not playoff years.
- **Motion is short and optional:** a press, a count (`PARTS.count`), a small pop on something won. Reduced motion turns all of it off. The orange key and the rooms never move when a page changes.
- What you can tap is 44px either way, if need be by a wider hold (`::after`) than it looks.
- **A first look is one tap, yes is the orange key.** The first draft, a signing, a hire, a trade and a deal all work so (in the rookie draft the tap opens his report, and the key is there): tap to look, and the key says who and what it costs.
- **What matters and cannot be taken back is asked once** (`UI.sure` in `ui.js`, the owner's ask). It takes the place of what is in the sheet, never a second sheet. `Go back`, a tap outside or Escape puts back the same page or sheet, choices and all.
  A tap in its first half second does nothing, so a double tap never goes through. The run is saved right after, so a reload does not take it back.
  - `UI.sure({ ask, rows, yes, fn })` (a trade, a signing and a release go through `DECIDE.open`, which calls it). `ask`: the question, naming the thing ("Release Sikma?"). `rows`: `[label, big words, small words, picture]`, what you get, what you give or pay, what is left after. Every number from the engine. `UI.face(kit, color)` is the picture of a man.
    `yes`: the action itself, never Yes or OK. `fn`: do it, and it closes the sheet itself (`shut()`). `bad: 1`: a good loss (fire, release, leave, delete), so the key is red. `undo`: the last line, if "You cannot undo this." is not enough. `say`: a line under the question.
  - **It has it:** a trade, a release, a hire, a firing, a signing, the deals that end (once, for all of them), the arena, the gym, a second role (the largest price in film there is, and he can never have another), a new name and colors, a draft pick, letting the office pick the rest of the first draft, a new club over a saved one, starting over.
  - **It does not, and should not:** anything cheap, frequent or that can be changed back (starters, drills, ticket price, the arena's name), what a big night is (tip off, the choice before it, a timeout), an answer to your star
    (pick one, read what it does, tell him), and a session of film with a player (pick it, then how much film on a sheet of its own, where the key says what it costs and what you keep. A quick second tap there buys nothing: `U.still(ms)`). Changing a role is free and can be changed back. A question on everything is a question nobody reads.
  - A new one goes in `tools/sure.mjs`, and the tools that play the game tap `#sheet [data-sure]`.
- **A trade is one picture** (`trade-page.js`), whoever began it: what you give and what you get as cards, a line from the coach, the cap and the cash, the lineup and the positions now and after. Every number is the club after it (`SIM.trial`). Done, the same sheet stays to read. An offer of your own (`TRADES.build`) changes nothing until that sheet says yes.
- **The end of a year is a few pages, one idea each** (`yearend.js`): the banner (only after a title, `FLOW.champs`), awards night (the show, then the seven on one page), what the season was worth, the Decade Score as a front page, lottery night, the draft, one man a page for the deals, free agency, the summer man by man, and then on one page. From the draft on the summer's own page holds it together.
- **A place is painted once** (`places.js`): the posters, the league's office, your office, the town hall, the awards stage. Men are put in front of it by the page.

## Checks (run from `ringchasers/`)

```
node tools/ui-check.mjs <url>  every screen at both phone sizes against the rules above: taps, the one orange key, type, colors, banners, the sides, stacked sheets, and drills in sight (add a size and `list` to watch it go, `club=City/Name/Arena` to play it with a long name)
node tools/wide.mjs <url> [folder]   every other screen: which layout a size gets, the saved spots, whole pixels, a decision by keyboard, the phone's Back, a tablet turned in a night, a phone on its side
node tools/sure.mjs <url> [WxH] [out.png]   every decision that cannot be taken back: the first tap changes nothing, Go back keeps your choices, a double tap does not go through, it is done once, and what it said is what happened
                               TAPS=3 GAP=150 CPU=6: every yes tapped three times, 150 ms apart, on a phone six times slower
node tools/killed.mjs <url> [WxH]   the page killed at 77 steps of a run, and each of them is there again. CPU=6 for a slow phone
node tools/killed.mjs <url> 390x844 stress [how many] [only these]   killed or put away at any moment while something goes on by itself: he comes back to what he had seen, and nothing was decided for him (`stress.mjs`)
node tools/oldsave-trust.mjs <url>   three saves from before, each in the middle of something, open as they were and play on
node tools/check-looks.mjs     every man resolves, values in range
node tools/draft.mjs           the draft: odds against the real tables in every era, the sure things first, how far a man goes from his real place, the same seed the same draft, an old save, what the scouts say
node tools/market.mjs          who is offered, whether every word about a chance is true, how often a good man can be had (`[summers]`)
node tools/staff.mjs [url] [WxH]   the staff: what a card says is what the engine does, a level is paid for once, old saves are worth what they were (`balance [runs]`, slow: titles with and without training)
node tools/trade.mjs           thousands of offers, greedy ones too: nobody gives a man away, rosters, pay and picks are legal (`[offers]`)
node tools/focus.mjs           the focus player: what his page says is what the stretch does, film, the stops, saves, the other clubs (`[runs]`, and `balance [runs]`, slow)
node tools/dev.mjs             the development team: who is down never plays, what its sheets say is what happens, saves (`[runs]`, and `balance [runs]`, slow: titles with and without it)
node tools/world.mjs           nine leagues of 50 seasons with nobody at the desk, beside the real figures: how good, how old, how long, who moves, who wins. An old save, a save's weight, a season's time (`[leagues a year] [seasons] [years ...]`)
node tools/build-careers.mjs   the ages in `careers.js`. Run it after `data.js` or `prospects.js` changes
node tools/games.js            the games simmed and watched, side by side: points, fouls, shots, sets, late fouls, and a point of edge
node tools/spacing.mjs <url>   room to play in: three men in 8 feet, both corners filled, and every spot on the floor and on the screen (run it at 390x844 and 375x667)
node tools/booth.mjs <url>     twenty nights of the booth: how many lines, repeats, time to read, and every line set in the strip with the longest names
node tools/decider.mjs <url>    a finals game seven by touch at both sizes, left in the middle and come back to, and a question left alone for half a minute is still there
node tools/court-sheet.mjs <url> <out.png>   a picture of every shot, every set, the line, the questions and a title
node tools/film.mjs <out.webm> <seconds> court|playoff|awards <url>   the last four minutes of a close night, a game seven and a title, or the whole show
node tools/names.mjs <url>     2000 names nobody sane would type, read, typed and shown on every page that prints a club: nothing past its box, nothing but words, no slur through (an hour on a slow machine)
node tools/logos.mjs           the logo kit: files and map agree, every emblem in every pair of colors stands clear of every ground it is on, old saves convert, suggested names are clean
node tools/kits.mjs            what every two clubs of every year wear against each other: far apart, clear of the floor, numbers that read. Prints the closest pair. And every pair of colors a made club can have, against every club of every year, with its panels
node tools/hoop.mjs <url>      every kind of shot at every hoop: made ones through the middle of the rim and drawn between its back and its front, misses never inside it, the sizes, no jump in the path, and the net still again
node tools/bodies.mjs <url>    does everybody have a spot of his own: players on players, officials on players, in a passing lane, or in front of the man with the name
node tools/huddle.mjs <url> [<url of the build before>]   the huddles: how long a day is for 3 to 6 drills, one speed, gains the same as before, how often a line comes back, and every line held to the run
node tools/new-combo.mjs <url> [folder]   a new combo in the gym: the box when it is found and never else, watched, skipped and run again the same, the man it lights, no name too soon, and the report with 1, 2 and 3
node tools/gym.mjs <url> [days] [list]   practice as it is seen: every shot, every man on fire and every XP held beside what was settled
node tools/session.mjs <url> [draws]   one man in the gym: every chance against the engine, every rep against what was drawn, paid once, and a phone that dies in the middle
node tools/advice.mjs <url> [runs]   the coach's idea is so and following it helps, no number comes up in the gym, and XP is ten times what the engine counts on every page
node tools/holds.mjs <url>     a phone four times slower, the first 20 seconds of a night: what a frame costs and who stood stiff (alone on the machine). `4 44 1984 practice` does it for a practice
node tools/refs-sheet.mjs <url> <out.png>   the officials: each crew, the jump, the handoff, a free throw, every signal, and the coach's wardrobe
node tools/number.mjs <url>    the number turns, leans and narrows with the shirt in every pose, all eight ways round, and no trim runs into it
node tools/shirt.mjs <url>     no bare chest on any cut in any time or pose, straps wide, and loose shirts that look loose beside today's
node tools/play.js             a scripted run by touch, ten seasons into season 11. The last word is the club: 0, 1, 2, or City/Name/Arena to make one
node tools/jitter.mjs          motion numbers for all eleven kinds of drill, a whole day of it, the huddles part by part (the jog in, the talk, hands, the break, a rest), and a night with every shot, set and whistle in it, and the name over the ball
node tools/street.mjs <url>    everyone on the street (`first`: the ten of a new club walking in): steady under resizes, hide and show, slow and fast screens
node tools/rotation.mjs        who may play where: nobody out of his list, ten play, old saves, the best lineup, what minutes and the ways back do
node tools/drag.mjs <url>      the roster by touch: all ten in view, tap two men to swap them, twenty drags a size, every way a drag can be cut short, and a list that rolls
node tools/ten.js              what the first ten are worth as the years go by
node tools/gaps.js [runs]      a position with nobody in it: always two men for it, what is said is what happens, and nobody gets better or richer on them
node tools/replace.js [runs]   a man for a man who is hurt: always two or more, one for each, gone in the summer, and nobody gets better or richer on it
node tools/best-five.js        the Best lineup key against every five there is, and nobody left out of position
node tools/audit.js            bots: how the roster is run and how the gym is run, apart. Titles, Decade Score, drills, combos, who they became and when, and the name switched off
node tools/retired.js [clubs] [seasons] [hand]   retired numbers over whole runs: nobody new gets one, his score is what the record book shows, never two on one night, old saves, and how often one goes up
node tools/awards.js           whole runs by the bots: who wins each award, how often it is yours, how often the GM wins his own, records broken and numbers retired. TIMELINE=1 prints one run's records, WHY=1 why the GM won
node tools/moments.mjs <url>   every result that is acted out, by its real keys: saved before it is told, no key before it lands, nothing cut, and again when the phone died in it
node tools/pace.mjs <url>      every moment that pops up, shown twice: a tap before it has landed does nothing, the key comes and works, the second time is shorter, and it is saved
node tools/guide.mjs <url> [folder]   the first season on three phones: every tip at its time and over nothing, every tick from the run, off and on, a phone that dies, old saves, and the end of it
node tools/frames.mjs <url>    what a frame costs, in real time, in every scene
node tools/show.mjs <url>      the show: its length at 1x, jumps in the walk ups, taps and Skip at any moment, a reload in the middle, reduced motion, and what a frame costs on a slow phone
node tools/perks.js            what each step of each name is worth in 1974, 1995 and 2019. SOLVE=1 sizes them. FEEL=1 counts what you would see
node tools/roles.js            what each role is worth when mastered, by year. SOLVE=1 sizes them, EVEN=1 keeps the year's points where they were, FEEL=1 counts what one man does before and after
node tools/role-book.js        how often each role is found and when, by an ordinary hand and one who chases them, who is made for what, and that no page names one nobody has found
node tools/clues.mjs <url>     does anything in the game name a role nobody has found: every page, sheet, line and call of the booth, over whole seasons
node tools/voices.mjs <url>    everybody who talks, 20 seasons from three start years: how much, who, what is never said, and every number checked against the run
node tools/account.mjs <url> [folder]   the account and the board against a made up server: a guest, signing in, a second phone, two clubs, no network, another account, the board before its SQL and after
node tools/decades.mjs [runs]  the rule of the board against whole decades by the bots, decades that were tampered with, and the server's answers
node tools/oldsave.mjs [url]   real saves from before real dollars (old-saves.json.gz): all their money moves, once, and nothing else does. On a phone too, and from an account
node tools/copy-check.mjs      no word that was misread before, one word for one thing, no slot nobody fills, nobody called he with no name before it. Fast: run it after every change to a word. --glossary prints the words
node tools/copy-truth.mjs      36 seasons in three eras, and every big night with the booth: is what it says what happened (add seasons and years to watch more)
node tools/same-night.mjs      a night or a run put down and opened again is the same one, trip by trip, and no club is ever short of men (`[seasons] [years]`)
node tools/copy-list.mjs       every string a player can read, with file and line
node tools/arena.mjs [url]     the arena's pieces do what they say, old saves lose nothing, and the crowd waits for the ball
node tools/promises.js [runs] [table|bands|variety|offers|power]   the promises: is each word about the chance true, does anything come back too soon, real cards, and the same seeds with and without them. `fit` and then `cal` make the chances again
node tools/combos.js           how fast combos are found with no clues, by an ordinary hand and by a hunter, and how long they last
```

The scripts are not cache versioned yet. Add `?v=` and the record before this is linked from
anywhere.
