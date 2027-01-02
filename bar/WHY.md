# Why the numbers and rules are what they are
The long comments of the files every player downloads, word for word. The first sentence stays in the code and ends `(WHY.md)`.
A pub's first load has a weight limit (`START_KB` in `bar/test/check-browser.mjs`), so a new long story goes here, not in the code. Each heading is
the line of code the words sit above.

## `config.js`

### `export const CONFIG = Object.freeze({`

Run The Pub: every number the game plays.

Nothing else in bar/ holds a tuning number. A number a player reads is
interpolated from here, never typed into copy. Bump `version` when one
changes, so a saved bar knows which rules it was played under.

Units: seconds of real time, the sim's metres (the room is about 8 by 14),
dollars, and buzz from 0 to 100.

### `rules: 8,`

THE RULES A NIGHT IS PLAYED BY. 2 is the living bar (the owner, 2026-12-29): counter service, guests who take a drink somewhere,
slower ordering, one floor shared with the staff. A night begun before it finishes on 1: `before` holds the numbers it had, and
sim.js keeps its rules. 3 is a price for each drink (2026-12-25), and a night begun on 2 finishes on the one setting a group. A night says which it is on in the first line of its log (`rules`), so the server plays the same ones. 7 is the shop before you open (2026-12-29). 8 is the recipe book: a finished drink is never let go of, and only one on the menu that night can win an award.

### `night: {`

A NIGHT. Open is untimed (fill the ice, flip the sign). Service runs the
clock from 6 PM to last call at 1:30 AM; last call runs to 2 AM; then the
lights come up and the bar empties. The close card, then after hours.

### `/* THE MENU. Each drink goes on a line: a 'tap', the 'shot' well or a 'rail' spo`

THE POUR. Hold to fill, let go in the band. Fill is 0 to 1 (1 is a full
glass with a good head); past `over` it runs down the side and stops.

### `drinks: {`

THE MENU. Each drink goes on a line: a `tap`, the `shot` well or a `rail` spot at the speed rail.
`cost` is the stock each pour uses (paid at close), `intro` is the first stocking when it goes on
the menu (switching back later is free), `likes` is how much more each crowd orders it, `tags` add
to the bar's vibe while it is on the menu, `unlock` is the checklist it needs.

### `oldfash: { name: 'Old Fashioned', recipe: [['bourbon', 4], ['syrup', 1], ['bitte`

COCKTAILS: a recipe at the cocktail station, one ingredient at a time, shaken or stirred (`how`).
`glass` is what it is served in. The Cocktail station opens two lines.

### `groups: {`

THE STATIONS (the owner, 2026-12-07): one button each. You walk to a station, then pick what to pour
there: a tap, a bottle, or a recipe and each thing that goes in it.

### `recipe: { line: 0.92, perfect: 0.92, good: 0.78, tip: { floor: 0.5, min: 0.3, ma`

RECIPES (the owner, 2026-12-03: "drink recipes that you have to follow and the better you follow them
(ratio of ingredients) the more you get tipped"). A mixed drink or cocktail is poured one ingredient at a
time, each to its line in the glass. A drink's `recipe` is [ingredient, parts]. The score is the ratio's
match times how close the glass is to `line` (of a full pour). `perfect` and up counts as a perfect pour,
under `good` it is sent back as short. The tip is times `tip.min` at a score of `tip.floor` or less, up to
`tip.max` at 100%. `rate` is how much of the glass an ingredient pours each second: syrups and bitters
pour slow so a dash can be hit.

### `glasses: {`

GLASSWARE (the owner, 2026-12-03: "you should have a certain amount of glasses in stock, so you have to be
aware of how many clean ones you have left before having to go get the clean empties from the dishwasher").
A drink goes out in a clean glass from its rack. A guest sets the empty down when they finish it, and you
pick it up when you visit their seat (up to `carry` in your free hand). Empties go into the glass washer:
a cycle washes up to `cap` for `washS` seconds, then the clean rack waits for you to put it up. Every night
starts with every rack clean. The Extra glassware adds `more` to each rack. Water goes in a plastic cup.
BUYING GLASSES (the owner, 2026-12-03: "you should be able to buy more glasses to raise your capacity as you
expand your bar"). After hours, `buy` more of one kind, `n` at a time for its `cost`. The shelves hold `space`
sets of each kind, and every room you expand into holds `perRoom` more.

### `tip: { perfect: 1.5, short: 0.5, over: 0.7, spilled: 0.2, streakStep: 0.1, strea`

YOUR POUR IS YOUR TIP. The tip on a drink is times this for how it was poured, and
every perfect pour in a row adds streakStep more, up to streakMax (the owner, 2026-11-30).

### `food: { cookS: 9, tickets: 4, fedBuzz: 0.7, wasteCost: 3, cookSells: 2.2, cookTi`

THE KITCHEN. A ticket cooks for cookS. The pass holds `tickets` at once.
After a patron eats, every drink adds `fedBuzz` of its usual buzz.

### `/* TONIGHT'S PRICES (the owner, 2026-12-09: "I like 1 also"; 2026-12-10: one set`

HAPPY HOUR. Set after hours for tomorrow: drinks cost priceMul from `from` to `to` (minutes
after 6 PM), and `extra` more people walk in for it, times the night's arrivals.

### `prices: {`

A PRICE FOR EACH DRINK (the owner, 2026-12-25: "A price for each drink", and it tells you how guests take it). Each drink and plate has a listed price. You put
dollars on it or take them off, in whole dollars, for tomorrow. `range` is how far: `down` and `up` are shares of the listed price, because a dollar is a lot on a lager and
nothing on a champagne, and never closer than `over` dollars to what it costs to pour. The old Cheap (0.8) and Pricey (1.25) are inside it for every drink.
How it is felt (`biteOf`): the dollars as a share of the listed price, times `feel` (how much that crowd minds that kind of drink), divided by the root of how much they
like it when that is more than 1. `bite` turns that number b into a night: orders are 1 / (1 + orders x b) when dear and 1 - orders x b when cheap, tips the same way with
`tip`, `patience` is how long they wait, `stars` and `rounds` have a number for cheap and one for dear, and `crowd` is what the average price of the whole menu does to the
door. Tips are the lever: a pub that is full sells all it can pour, so losing orders or guests costs it nothing, and without the tips every price would only go up.
Measured with the auto-player, 80 nights a row: see `games/bar/` in the knowledge base. `draw` is how many times likelier the special is to be picked. It also pulls its
kind of drink by the same sum. `nameMax` is how long the house drink's name may be, short enough for a tap handle.

### `/* WHAT A GUEST SAYS ABOUT IT (WHY.md) */`

THE ROOM SAYS IT (the owner approved it as the follow-up to the menu): a steep price took orders away and nobody in the room said why. Now a guest who was just handed something steep
now and then says so in a speech bubble (`createGripes` in `book.js`). `steep` is where the menu's own words turn to "is steep" (`SAYS` in `menu.js`, and a test holds the two together):
there about three guests in ten who would have had it pick something else. `kind` is where they turn to "a fair price". `perNight` and `kindNight` are the most in one night,
`kindEvery` how many nights apart a kind word can come, `gapS` the seconds of service between two, `oneIn` and `kindIn` how few of those who feel it speak up, `waitS` the
sip they take first. Measured with the auto-player: one steep drink gets one or two lines a night, a whole steep menu two or three.
It is the page's and not the sim's, on purpose. It reads what the night keeps already, so there is no new state, no new number of rules, and an old night replays as it did.

### `/* what rules 1 and 2 had: one setting a group (WHY.md) */`

ONE SETTING A GROUP (the owner, 2026-12-09: "I like 1 also"; 2026-12-10: one setting "each" for beer, mixed drinks and food). It is what rules 1 and 2 play. A level changed
six things for its group: `price` (what a drink sells for, and so its tip), `orders` (how much guests lean to that group), `patience` (how long they wait for it), `crowd` (a
share more or fewer guests through the door), `stars` (what a guest who paid it adds to or takes off their rating) and `rounds` (how much more or less of the night's plan
each such drink uses up). Food was always paid for at its listed price whatever its setting: a mistake, and those nights keep it. The `price` shares are still used: they
are what "Cheap" and "Pricey" set a whole section to, and what an older pub's setting becomes, drink by drink.

### `gift: {`

THE DAILY GIFT (the owner's cozy plan: "a small coin amount based on your chapter each day and then a free happy hour
on the 7th day or something and maybe also a special clothing item each week"). Seven days, then round again.
cash     a day's cash, by the pub's chapter (Chapter 1 first; past the end, the last)
days     how many days a round takes. The last one brings the happy hour and the week's piece too
pieces   the week's pieces, in order: 'part:id' in `wardrobe`, each marked `gift` there so it cannot be bought. Add to
the end only. An account gets the first one it does not have
fullMul  once every piece is yours, the last day's cash is times this instead
zone     whose midnight a new day starts at. The database keeps it (supabase/202_bar_gift.sql); `zoneName` says it
most     no single gift is ever more than this (202 holds the same)
keep     how many happy hours on the house a pub can hold

### `early: [`

THE FIRST NIGHTS (the owner, 2026-12-11: "make the first few nights a little faster too? Maybe less people so
it's not so chaotic at first"). One row a night, from night 1. `crowd` is times the people who walk in, `len`
is times the length of service, `goal` is times the night's goal. After the last row a night is full size.

### `weather: { wet: [0.3, 0.15, 0.35, 0.5], coats: { rain: 0.6, snow: 0.85 }, hats: `

THE WEATHER (the owner, 2026-12-13: "the vibe of rainy day should feel different from a sunny day and winter should
have snowy days", and it changes what the crowd wears). `wet` is how often a night is wet in spring, summer,
autumn and winter: rain, or snow in winter. `coats` is the share of guests who come in dressed for it, `hats` the
share in a beanie when it snows. It changes how a night looks and sounds. It does not change who comes or what
they spend.

### `light: {`

THE LIGHT (the owner, 2026-12-22: golden hour "in the live game"). A night opens in golden hour at 6 PM and fades to
full night with the clock. Each stop is a minute after 6 PM, and the light eases from one to the next (`dusk.js`).
`sun` is how hard the low sun comes in and `low` how far down it is, `sky` the sky's cool light on the shaded side,
`fill` the light that is everywhere, `key` the share of the big warm light over the room, `lamps` the pub's own
lamps, `windows` how many neighbours have a light on. `golden`, `blue` and `night` are the street's hours and add up
to 1. From the last stop on it is night, and night is the weather's own light (`SKY` in render.js).
`weather` says how much of the sun and the sky's light gets through, and how far the evening is `pull`ed toward the
weather's own colours, and how `grey` the street is instead of golden. It changes how a night looks. It changes no rule.

### `vibes: {`

VIBE: what the room reads as decides who walks in. Every style, piece and upgrade carries
tags; the room's share of each tag shifts the crowd. A base crowd kind is times
(base + sum of share * weight); fans and date night walk in only when the room calls them,
`n` of them at a full share. `start` is the room as your uncle left it.

### `week: {`

THE WEEK. Night 1 is a Monday. Each day brings its own crowd (arrivals times `crowd`), and the
night's goal follows it (times goalBase + goalCrowd * crowd).

### `events: {`

EVENTS. A weekly event is booked after hours for tomorrow (on one of its `days`, once its
`unlock` is met) and paid for then. A big night comes on its own, one a week from Chapter 2 in
the order of `bigOrder`, when the bar has what it needs. An event brings extra `waves` (minutes
after 6 PM), may lift the night's `crowd` and `goal`, and its `moments` send people to the bar at
once. Unlocks: nights (run so far), built (an upgrade), chapter, hires (how many on staff),
seats (a table or booth for a big group).

### `acts: {`

ENTERTAINMENT (the owner, 2026-12-23: "I want to be able to hire entertainment", then yes to one-night bookings and a house act).
The pub piano and one guitar came first, then a DJ, a comic and a four piece band (the owner: "Let's do all of them, more acts first").
`kinds` is where each performs (`place`), what it needs besides (`seats`, `chapter`), and how much bigger an act it is than a
piano: `tip` times what they move in tips, `pay` times what they ask a night, and a `room` of their own where their week is not
everybody's: a DJ is for the weekend, a comic does better than most on a weekday. The one-night bookings are `events` with an
`act`. THE HOUSE ACT is `job`: found with an ad like any hire, with a talent and a charm, a fee once and a wage only on the nights they play. It keeps guests for one more by talent (`stay`, from a talent of 1 to
one of 10), inside the same cap as the games (`games.max`). A busy pub has no seat to spare, so what pays for an act is tips: `tip` is what a charm of 10 adds,
times `room`, how much a room that day of the week gives a player (Monday first). That is why the night matters. The numbers are from
pubs the headless player grew: a good act loses a little Sunday to Thursday and earns on Friday and Saturday. `pay` is the wage: a base, and
so much a point of each rating. `booked` is what the one-night acts are rated. The house act have the night off,
unpaid, when anything else is booked. A big night they play if it is one of their days. `photoAt` nights in, a framed photo of them goes on
the wall. `sets` are when they play, in minutes after 6 PM (looks and sound only). `who` is everyone there is to hire.

### `trouble: {`

TROUBLE. A sloppy patron may start trouble (a chance a second, more for the party crowd and
for a bar known as a pushover, less with Security on). It simmers for fuseS; if nobody deals
with it, a brawl breaks out. Walk over and choose: kick them out, let them stay (it may boil
over anyway), or fight: a timing meter, two hits to put them down, two misses and you are down.

### `me: { cost: 6, buzz: 25, decayPerS: 0.25, tip: 1.2, patience: 0.85, slowWalk: 0.`

A DRINK FOR YOU. It comes out of tonight's take. A little makes you better company (tips and
patience up); too much and the room blurs, your pours wobble and you walk slower.

### `games: { dart: 0, pool: 0, arcade: 0, pinball: 0, shuffle: 0, books: 0.05, max: `

GAMES. Each of these in the room gives every patron this much chance of staying for one more drink, up to `max` in all.
The ones a guest can play give none: they have a real job now (`fun`). A house act still counts under the same cap.

### `service: { perServer: 3, tableTip: 1.6, queue: 1, places: 6, windows: 3, gapM: 0`

COUNTER SERVICE (the owner, 2026-12-29: "they have to go up to the bar to order also and then sit down. That would make it more
realistic and less running around"). `places` is how many can stand at the bar to order, `gapM` apart, and `windows` how many at
the food window. With every place taken a guest at a table keeps their seat and looks again every `lookS`. A table sends one
up for all of it: whoever there has `roundS` of a drink left or less is in on the round. A guest on their way walks at `walk`,
and at `carry` with a full glass. At closing nobody sits over a drink for longer than `drinkUpS`. With no place free for `queue`
times their patience they go home. TABLE SERVICE comes with somebody on Tables: each looks after `perServer` guests asking at once,
and past that a table sends one up as before. A drink brought to a table by a hire tips `tableTip` times as much.

### `fun: { chance: 0.6, tip: 0.15, spots: {`

SOMETHING TO DO (the owner: "I also would love it if guests could grab a drink from the bar and then go play pool or darts"). A
guest handed a drink takes it to one of these `chance` of the time, if there is a spot free. `n` is how many at once, `s` how
long, `coin` what each puts in the slot. Their seat is kept. Playing adds `tip` to their tips.

### `share: { helpS: 8, idleS: 2.5, youS: 2, mineS: 20, tray: 5, bells: 3, pourTip: 1`

ONE FLOOR, SHARED WITH YOUR STAFF. Each hire has a part (`jobs`). A guest there who has waited `helpS` with nobody coming is
anybody's, and after `idleS` if you have nothing else to do. A hire with nothing to do takes yours after `youS`. A guest you
tapped is yours for `mineS`. `tray` is what a hire carries, `pourTip` what their pour is worth in tips (yours is `pour.tip.perfect`), and the bell holds `bells` guests for whoever is free next.

### `doorman: { days: [4, 5], tip: 0.2, wait: 1.5 },`

THE DOOR (the owner, 2026-12-29: "paid only for nights you tick"). `days` is what a new one is ticked for. A greeting is worth
`tip` on every tip that night at an average charm, and a party in line waits `wait` times as long.

### `chapters: [`

CHAPTERS. The next one opens at the end of a night once the bar has what it
`unlock`s with (the same checklist as events), `cheers` earned in this
chapter and `nights` played in it. Its upgrades and hires appear from then
on. After the last chapter come endless seasons, each asking for more.

### `rest: { awayS: 5, count: 3, beatS: 0.8 },`

STEPPING AWAY. The page stops the clock while it is out of sight. Away for `awayS` real seconds or more and the
welcome back card comes up. After its button the room counts in from `count`, `beatS` seconds a number, and then
the clock runs. The page reads this. The sim never does.

### `rent: { day: 6, base: 250, perChapter: 150, lateFee: 0.25 },`

RENT. Mrs. Petrakis takes it at close every `day` (6 is Sunday): `base`, plus `perChapter` for each
chapter past the first, plus whatever the lease has added. Short and she comes by in the morning.

### `rival: { name: 'The Velvet', pull: 0.12, min: 0.03, max: 0.32, grow: 0.015, shri`

THE RIVAL. The Velvet opens across the street in Chapter 2 (a story beat). Each night it keeps
`pull` of your crowd. When your reputation beats theirs the pull shrinks by `shrink`, and when it
does not it grows by `grow`, between `min` and `max`. Their reputation climbs by `repStep` a night.

### `asks: {`

CHEERS. Up to three a night: one for the night's goal and one for each of
the night's two asks. Two asks are drawn each night from the open ones.
Each asks for `base` plus `step` for every chapter or season past the first
(a `max` ask is "at most n" and does not grow).

### `story: {`

THE STORY. After you lock up, the morning brings someone with a problem.
Each card's choices change things: `cash`, `rep`, a `flag` the story
remembers, `tomorrow` (the next night's crowd, tips, patience, goal, extra
walk-ins), a `later` card that comes back for you, or a bonus `cheer`.
A choice with `test` checks the story's flags: `pass` if any is set, else
`fail`. Beats come in order at a chapter's start; other mornings draw from
the open cards, none twice within `cooldown` nights.

### `opening: {`

THE OPENING (the owner, 2026-12-03: "a movie of how you grew up around the bar and your uncle had it
and he asks you if you want it and you say yes"). It plays once, before the very first night, staged in
the room. Tap to move on, Skip to leave it. A scene with `ask` waits for your answer. `s` is how long a
scene holds; `shot` and `cast` are how main.js stages it; `lit` is the bar open, lights up.

### `cast: {`

who comes by in the morning: they walk in the door, up to the bar, and ask you themselves.
`shirt` and `pants` are how they look in the room (colours, not numbers anyone reads).

### `agent: { name: 'June', role: 'The hiring agent', shirt: 0x2c4a6e, pants: 0x23262`

THE HIRING AGENT (the owner, 2026-12-10): post an ad after hours and she walks in the next day, before you
open, and hands you the list. `hand` is what she says on the way in, `bye` and `none` on the way out.

### `dog: { who: 'dot', once: 1, chapter: 2, text: 'There is a dog at the door. Dot s`

THE DOG (the owner, 2026-12-22, saying yes to this card). It comes once from Chapter 2, on a morning with no beat of its
own, and it waits: turned away kindly, it is back in a few days. Taking it in opens it in the shop.

### `buzz: {`

BUZZ. Every drink adds its `buzz` times the patron's kind; water takes
some away. It wears off slowly. The stages are where the meter sits.

### `regulars: {`

THE REGULARS (the owner's cozy plan, 2026-12-13: "Regulars who remember", and "Sure" to the rewards). Eight people with
names, each with their own days, drink and stool. They always come on their `days` (0 is Monday). A visit earns up to
`served` + `perfect` + `care` points: a drink without giving up, a perfect pour from you, and nobody over-served,
rude or in trouble. Points are never taken away. `hearts` is the points each heart takes, all told.
What hearts bring: at `usualAt` they need no order taken and the usual is one tap; every heart past the first adds
`tipStep` to their tips; at `friendAt` they bring a friend (`friends` in all on one night, at most) and their coaster
goes on the board; at `keepAt` they leave a keepsake for the wall.
In `list`: `stool` is a place at the bar from the north end, 0 is stool one. `usual` is what they want, best first:
tonight's usual is the first one the pub pours. `look` is the number people.js draws them from (Earl, Dot and Ruth
keep the one the mornings use) and `wear` is what they always have on. `goes` is where they like to take a drink, and one who
`stays` never leaves their stool.

### `cast: {`

THE CAST (the owner, 2026-12-29: "I want as many characters as possible and we don't need everyone to get the same ones every
time"). Strangers with a habit each: no hearts and nothing to collect. Every pub draws its own from its seed: `first` of them
when it is made (`anyone` of those need nothing the pub has to own) and `perChapter` more as it grows. `show` is how many turn
up a night, by the seats the pub has. In `list`: `names` is each person's name tag, `kind` the crowd they are numbered as, and
the rest is the habit. `needs` a piece, an upgrade, or 'act', 'trivia'. `goes` where they take every drink. `slow` times a
drink, `calm` never tires of waiting, `near` is how fast people beside them lose patience, `plan` how many drinks, `tip` times
their tips, `gift` cash as they go, `from` and `to` when they come (minutes after 6 PM), `seat` where they like to sit.

### `/* The arrivals for a night: how many of each kind, and when (minutes after 6 PM`

COASTERS: one for every drink first poured perfectly, every regular who brings a friend, every big night you ran.
The list is worked out from the menu, the regulars and `bigOrder` (`coasterList` in sim.js), so it is always finite.

### `/* cost and wage are what an average hire asks; a recruit's own fee and wage fol`

HIRES. A hire runs part of the bar for you, a little slower than you.
Hired after hours, paid every night they work. The server takes the
tables (not the stools): pours, runs drinks, waters the sloppy, closes tabs.

### `hires: {`

cost and wage are what an average hire asks; a recruit's own fee and wage follow their ratings (`recruit`).
`stats` are the ratings that matter for the role, and `does` says what each one does for them.

### `server2: { name: 'Server', same: 'server', blurb: 'A second server. One cannot r`

A SECOND PAIR OF HANDS (the owner, 2026-12-10: "hiring one or more of them"). `same` names the job it doubles:
it opens once that job is filled, and one ad for the job can fill both from the same list.

### `recruit: {`

RECRUITING (the owner, 2026-12-03: "you pay recruiters to go out and look for hires, and they come back with a
list of employees that have different strengths and weaknesses... based on what you choose decides the level of
candidates"). After hours: pick a role and how to look. The ad is paid up front. It brings `n` applicants, each
rating from `lo` to `hi` (out of 10) on the role's stats. Hiring one pays their own fee on top. A rating of `mid`
is an average hire; each point above or below moves what it does by its rate here (speed, skill, charm). An
applicant's fee and wage scale with their average rating: cost * (fee[0] + fee[1] * avg). A new ad replaces the
list, and the list keeps until you hire from it.

### `train: {`

TRAINING (the owner, 2026-12-03: "maybe you can upgrade your staff so that they can handle tasks
autonomously"). Once, after hours: a trained hire is quicker, and the server and the bartender
also clear the seats they work.

### `bus: { slots: 1, stack: 3 }, // stack: this many glasses on a table somebody is `

BUSSING (the owner, 2026-12-03: "you have to clean up after the customers and bust the tables until
you hire more staff"). A guest who had something leaves empties. Nobody sits at a messy seat until
it is cleared: the empties go on a tray, one slot a seat, and into the glass washer.

### `cash: { reachM: 1.5 },`

CASH ON THE TABLE (the owner, 2026-12-09). A guest who is done leaves the money where they sat and goes.
It is picked up by walking within this many metres of it, or by clearing the seat.

### `wardrobe: {`

YOUR LOOK (the owner, 2026-12-03: "you should also be able to customize your character and maybe unlock items
and stuff like that"). Changed after hours with the `wear` command, in the Look tab. The first of each part is
what you start in. cost is paid once, then it is yours; unlock is a feat that hands it to you.

### `eyes: { brown: { name: 'Brown eyes', cost: 0, color: '#6b4423' }, dark: { name: `

the pieces a whole outfit needs (the owner, 2026-12-07). `frame` names the glasses people.js draws, `cut` the
legs (0 trousers, 1 jeans with a turn-up, 2 shorts, 3 a skirt) and `kind` the shoe (0 trainer, 1 boot, 2 smart).

### `items: {`

THINGS YOU PLACE. Floor pieces sit on a 1 m grid (w by d cells, turned
with rot); wall pieces hang on a wall spot. `seats` makes it a table.
`wall: true` floor pieces must touch a wall; `patio: true` only go outside.
`styles` are its finishes, the first one first: free to change once it is yours (the owner, 2026-12-22: "Free to swap once
you own"). `spot: 'back'` stands in the corner or against the back wall and `spot: 'door'` just inside the door, both off
the grid (`map.js` `spots`). `tall` closes the wall spots behind it. `patience` is everyone's, `soft` is whoever sits on it.
`pet` is never sold. `flag` waits for the story. What a game is worth is in `games`.

### `shelf: { name: 'Top shelf', blurb: 'Good bottles and a big cube of ice. Bourbon `

WHAT YOU POUR DECIDES WHAT YOU ARE (the owner, 2026-12-03). Each opens two lines on the menu. They are a
direction, not a must, so the goal line never pushes them (`pick`).

### `/* COMPLAINTS: a guest leaving says one line about the weakest thing in the pub.`

UPGRADES ARE A LONG GAME (the owner, 2026-12-09: "I want players to be able to upgrade everything in their bar and i want
it to be a satisfying visual upgrade each time", then, shown three levels a piece: "I want more than just 3
upgrades....I don't want people maxing out their upgrades quickly this is meant to be a long game").
Every piece climbs from level 1 to `max`. A level costs `base` times `grow` for every level already bought, rounded to
`round`. Each level above the first is worth `step` of the piece's effect (`fx`), so a full piece is worth
(max - 1) * step. Levels come in tiers: a tier's first level is a new material, the rest add its trim, and a tier
opens at its `chapter` so cash alone never buys the top early. A piece with `needs` shows once that is built.
`fx`: arrive (more walk in), patience (everyone waits longer), patStool and patTable (at the bar, at tables),
tip (all tips), tipStool and tipTable, wash (the washer runs faster), cook (the kitchen is faster).

### `complaints: { perNight: 3, gapS: 40, oneIn: 4, below: 6 },`

COMPLAINTS: a guest leaving says one line about the weakest thing in the pub. A hint, shown and nothing more.
`perNight` is the most in one night, `gapS` the seconds of service between two, `oneIn` how few leavers speak,
and a piece at level `below` or higher is never complained about.

### `tiers: [`

MOSTLY PRICE (the owner, 2026-12-09: "We could lock certain things behind chapters to help with the storyline but I
think most things should be price"). Nine levels are bought with cash alone. Only the last, Legend, waits for the
story: a pub is a legend when it is an institution.

### `menu: {`

the lines on the bar, and what each starts with. tap2 opens with the third tap, the rail with the mixers, and each of the others with its 
upgrade (`needs`). `family` is the kind of drink a line pours.

### `you: { of10: 6, cash: 6, drinks: 2 },`

"AND ONE FOR YOURSELF": of ten guests who had `drinks` or more and nothing to grumble about, `of10` leave you `cash`

### `saves: { slots: 3 },`

SAVES (the owner, 2026-12-03: "give each signed in user 3 save spaces"): a signed in player keeps up to this many pubs, each its own; a 
guest keeps one, on the device.

### `vibe: { tip: [0.008, 0.25], arrive: [0.006, 0.2], patience: [0.005, 0.15] },`

VIBE. Every non-default style and every piece of decor adds vibe. Vibe adds a little to tips, walk-ins and patience, each up to a cap.

### `expand: {`

THE ROOM. Bigger rooms, a longer bar, the patio. Bought after hours from the Decorate menu. `needs` must be built first.

### `wide2:  { name: 'Take the shop next door', blurb: 'Four more meters of floor aga`

the pub you start with is the starter size, and the floor grows as you buy it (the owner, 2026-12-08: "we keep what we have as the starter 
size, and you can expand your grid")

### `and stuff like that"). (WHY.md) */`

THE LOOK. One style per surface. The first in each list is what the bar came with. `unlock` names a feat: earn it and the style is free.

### `harborCap: { name: 'Harbor cap', gift: 1, cost: 0, color: '#27457a', hat: 'cap' `

`gift` is a piece from the daily gift (`CONFIG.gift.pieces`): never sold, and in the list only once it is yours. `hat` is the hat it is

### `oldwood:  { name: 'Old worn planks', cost: 0, vibe: 0, tags: { pub: 1, dive: 1 }`

the bar comes with worn old planks (the owner, 2026-12-03: "The checker floor is also very distracting maybe we can start with like a rustic 
old bar wooden floor and then you can upgrade from there")

### `const WEAR = { small: 40, good: 80, fine: 150, best: 250 };`

Run The Pub: every number the game plays.

Nothing else in bar/ holds a tuning number.

### `priceCools: 1,`

how much a price over the listed one puts off those who ask by name: 0 not at all, 1 as it does everyone else

### `simple: 2, from: 2, hands: 4, split: 0.75,`

WORD GETS AROUND. A rung: [the critics' total, sold, poured perfect by you, nights poured, no critic under, named every so many nights]

### `simple: 2, from: 2, hands: 4, split: 0.75,`

THE CRAFT (rules 9, WHY.md). `simple`: nights for a spirit and one mix-in. `from`: the first night you can make one. `hands`: how many for two at once

### `'staffS': how long the crew leave it to you. 'hits' make a regular of them, who then comes every 'every' night`

INSPIRED: the chance an idea is a run of them, by how good they are, and more for every job level. How many it is. Once a night a drink. And your perfect pours

### `choice: { from: 3, two: 0.5, at: [0.1, 0.45], tip: 2, book: 0.8, but: 0.5, butFrom: 3, staffS: 20, patience: 1`

BARTENDER'S CHOICE. `two`: how often a night has a second. `tip`: times the drink's price for a fit. `book`: how often what they ask for is in your book.
`staffS`: how long the crew leave it to you. `hits` make a regular of them, who then comes every `every` nights and tips `regular` times more

### `follow: { from: 26, call: 1.5, beat: 1 },`

A NO. 2: from what score a drink can have one, how much more it is asked for, and what beating the first is worth

### `awards: { every: 28, from: 25, more: 1, most: 4, roll: 9, pay: 0.5, bars: ['The Crooked Lantern', 'Mother Magp`

AWARDS NIGHT: every so many nights, against four bars that are made up. What they score: a floor, a bit more every season to a point, and a roll. `pay` of the night's takings for a win

### `pair: { great: 1.15, good: 0.5, fine: -0.15, odd: -1.45 }, tech: { good: [1.02, 0.4], bad: [0.92, -1] },`

what a pairing is worth to each critic, how much each level adds to the points, and the right or wrong technique [points, critic]

### `levels: [['mixins:gingerale', 'whiskey', 2], ['garnish:orange', 'lemon', 2], ['techniques:stir', 'syrup', 2], `

[what, of which ingredient or flavor, at what level]. The way round every classic, slower

### `careers: {`

CAREERS (rules 9, WHY.md). Points a shift, and more on a night there is a drink in the works. What each level adds to every stat, and to the wage.
`start`: how good somebody has to be to come in at level 2, and at 3. A better job asks for one topped job, a hidden one for two

## `sim.js`

### `import { badName } from './names.js?v=1';`

Run The Pub: the simulation.

One state object on a fixed tick (CONFIG.tickHz), a command queue, and
nothing else. It reads no clock, no DOM and no Math.random, and decides
with + - * / and sqrt only (rng.js says why). The same bar, config and
command log give the same night everywhere: replay() proves it, and a later
phase lets the server trust a filed night that way.

A NIGHT: open (fill the ice, flip the sign), service (6 PM to 1:30 AM),
last call (to 2 AM), closing (the lights come up and everyone heads out),
closed (the night's card), after hours (walk the empty bar, spend, and
decorate), done.

Every input is a command: goto, use, pour, stop, lockup, buy, end, and
after hours the decorating ones: expand, style, place, hang, move, remove,
rename, petname, act (the entertainment), and the hiring ones: advertise, hire, train, fire, and glasses. The page turns taps into commands; the bot turns the goal line
into them.

### `export function rulesIn(log, cfg) { const c = Array.isArray(log) && log.find(c =`

---------------------------------------------------------------- which rules
A pub carries the number of the rules its night is played by (`bar.rules`, `CONFIG.rules`), and a night says it too, in the first line
of its log: [0, 'rules', 2]. A log with no such line was begun before there was a number, so it is played to its end on 1: a night
half done on the day the rules change finishes as it began, on the page and on the server alike. The next one starts on the new ones.

### `const FREE = 9001;`

THE DARTBOARD every pub starts with (an older one with none is given one), on the first bit of wall with floor to throw from. Its
`uid` is out of the way of the pub's own count, so a night begun before it was there still finds its pieces by their numbers.

### `export function castOf(cfg, seed, n, have) {`

THE CAST this pub knows (`CONFIG.cast`): drawn from its own seed, so two pubs do not meet the same strangers. The first few include
enough who need nothing the pub has to own. More join a chapter at a time, and nobody leaves.

### `/* gift number 'n' (1 is the first ever) for a pub in this chapter, and an accou`

---------------------------------------------------------------- the daily gift
(the owner's cozy plan). The sim has no date. It is told of a gift by the `gift` command, and the server checks that command
against its own record before it plays the night (functions/_bar/api.js). `bar.gift.n` is the last gift banked in this pub, so
none is paid twice.

### `export function dueOn(cfg, night, regs) {`

WHO COMES ON A NIGHT, and who brings a friend. The day of the week and the hearts alone decide, so the night card can
say it the night before and it is always true: nothing bought, booked or picked in between changes it.

### `export function coasterList(cfg) {`

Every coaster there is, in the order the page shows them: a drink ('d:lager'), a regular ('r:dot'), a big night
('n:playoff'). A drink that only a story choice opens (`unlock.flag`) is `rare`: it counts once you have it or could.

### `export function handsOf(cfg, hires) { let n = 1; for (const k in hires || {}) if`

THE GOAL FOLLOWS YOUR STAFF (the owner, 2026-12-10). Seats count toward the goal only as far as there are hands to
serve them: you, and everyone hired who pours (`hands`), `perHand` seats each. Tables with nobody to work them do
not raise the goal.

### `export function weatherOf(cfg, night, seed) {`

THE WEATHER TONIGHT: 'clear', 'rain' or 'snow' (`config.js` `weather`). It comes from the night's number and the pub's
seed, so a night has the same weather every time it is opened, on any phone. The first night is always clear, and it
snows only in winter. Nothing in the sim reads it: the page dresses the night with it.

### `export function recipeScore(cfg, D, parts) {`

how close a recipe came: the ratio's match, times how close the glass is to its line. `parts` is what went
in, [ingredient, amount] each. Anything that is not in the recipe counts against the ratio in full.

### `export function groupOf(cfg, line) { for (const g in cfg.menu.groups) if (cfg.me`

THE STATIONS (config `menu.groups`; the owner, 2026-12-07: "each station should have a button, like taps,
Fridge, cocktail ... so then the user has to select which drink to pour or which ingredients to use").
A station is a group of lines. You walk to it, then pick what to pour there.

### `const gap = Math.min(a.gapS, svc * 0.8 / Math.max(1, S.arrivals.length)), endAt `

SPACED AT THE DOOR (the owner, 2026-12-08: "we should stagger guests more"): two parties never walk in on each other's
heels. Each waits `gapS` after the one before, less on a night so full that the gaps would not fit.

### `const castNeed = (S, ctx, need) => !need || (need === 'act' ? !!S.show : need ==`

WHO OF THE CAST COMES TONIGHT: a few of the pub's own strangers whose thing is here. Drawn apart from everybody else, so nobody
else's night moves for it. They come in place of as many of the after-work crowd, so the room is no fuller.

### `function canStand(map, x, y) {`

STEERING with the keys: where the bartender may stand. The counter is solid, the lane behind the bar ends
where the bar does, and the patio is only reached through its doorway.

### `export const lineSpot = (map, i) => [map.doorIn[0] - 0.7 - 0.5 * i, 0.6]; // alo`

THE LINE AT THE DOOR (the owner, 2026-12-09). A party with nowhere to sit waits just inside the door, one of them
holding the place, and is seated the moment the room has seats for all of them. They wait `door.waitS` and then
leave. The line holds `door.lineMax` parties: past that the door is turned away from, as it always was.

### `function orderNext(S, ctx, p) {`

TAKING AN ORDER (the owner, 2026-12-03: "you should have to take the person's order before seeing what
they want"). A patron ready to order waves you over; what they want shows only once you (or a hire who
works their seats) have been to take it. A regular having the same again needs no visit: the usual.

### `export function cashSeat(ctx, i) { const t = ctx.seats[i].table; if (!t) return `

CASH ON THE TABLE (the owner, 2026-12-09, picking it from a list of ideas). A guest who is done does not wait to be
settled up: they leave what they owe and the tip where they sat, and walk out by themselves. The money is yours when
you, or anyone on your staff, comes within reach of it (`cash.reachM`) or clears the seat. A table keeps one pile, in
its middle. What is still lying there when the last guest has gone is swept into the till, so none of it is lost.

### `function grumble(S, ctx, p) {`

COMPLAINTS ARE HINTS (the owner, 2026-12-09: "I just want you to be able to see and recognize complaints yourself as just
like tiny tips or hints", and 2026-12-10: "nightly but they don't have to be very frequent and it could just be a speech
bubble as someone is leaving"). A guest who has paid and is walking out sometimes says one line about the weakest thing
they met: the lowest piece near where they sat, or a thing the pub does not have. Nothing lights up and nothing is owed.
A few a night at most, well apart (`CONFIG.complaints`). No dice: who speaks comes from their id and the night.

### `export const happyOn = (promo) => !!(promo.happy || promo.treat);`

is there a happy hour: your own (`happy`, on until you turn it off), or one from the daily gift (`treat`, for one night).
A treat is on the house: the crowd comes and every drink still sells at its full price.

### `/* with somebody on Tables, a guest at a table is served where they sit */`

---------------------------------------------------------------- THE LIVING BAR (rules 2)
The owner, 2026-12-29: "I also would love it if guests could grab a drink from the bar and then go play pool or darts", "they have to go up to
the bar to order also and then sit down", "you should be able to assign one of your staff to buss tables". A guest keeps their seat (`seat`)
the whole visit, and may be away from it: at a place to order (`place`, an index in `ctx.places`) or at something to do (`spot`, in `ctx.fun`).
in     walking to their seat          up     on the way to the bar or the food window
want   asking, at the bar, at the window, on a stool, or at a table with table service
carry  walking off with a full glass (or a round)      play  at the dartboard, the pool table...      back  walking home with the empty
wait   sat down while a friend is up getting theirs    nap   sat down, asleep
settle, drink, rest, trouble, ride, cab and out are what they always were.

### `function order(S, ctx, p) {`

READY FOR ANOTHER. From a stool, or with table service, they ask where they sit. Anybody else needs a place at the bar, or at the food
window, and with none free they stay where they are (false) and look again soon.

### `if (f < po.over) {`

A RECIPE: each hold pours the ingredient you picked, as much as you hold for. It is not a drink until you
serve it (`mix`). Running over ends it.

### `if (A && A.at === from && grade !== 'spilled' && !short) {`

poured for a regular's usual (one tap, `use` 'u'): you walk it over. One that ran over or came up short (a call came in
and your hand let go) stays with you: pour again, and the best one goes.

### `function poured(S, ctx, grade, short) {`

COUNTER SERVICE: a glass is full. It is for whoever you were pouring for, else for whoever has waited longest for one of these. A single
drink you walk straight over. For a round you stay while there is more of it to pour here, then go on to the next station, then to them.

### `function tableToo(S, ctx, P, tbl, p) {`

ONE VISIT SERVES THE TABLE (the owner, 2026-12-08: "let the tables order all together so you don't need to take 4 peoples
orders"). Everyone else there who is waving gives their order, and whoever's drink is on the tray gets it.
A stool is its own seat: nothing here applies to it.

### `export const EMPTIES = 'empties';`

A seat a guest left is messy until somebody clears it (config `bus`). The empties take a tray slot each
and go into the sink. Nobody sits at a messy seat.

### `export const washerBusy = (S) => S.washer.t > 0;`

THE GLASS WASHER (config `glasses`). A visit puts a clean rack back up, drops the empties in its bin, and
starts a cycle when it is free. Shared by you, the barback and the hires.

### `function fireTickets(S, ctx) {`

At the pass: pick up whatever is ready (as the tray allows), then fire a
ticket for every food order not yet fired, and fries for anyone sloppy who
wants another drink. A ticket cooks for food.cookS; the pass holds
food.tickets. The cook hire fires as orders come in.

### `const isTable = (ctx, p) => p.seat >= 0 && ctx.seats[p.seat].kind !== 'stool';`

A hire works one part of the bar and nothing else: the server the tables,
the bartender the stools. Every think seconds, if idle, a hire takes up to a
tray of the most urgent drink orders there (a water for anyone sloppy),
pours each at its station a little slower than you, runs them out, and
closes tabs when there is nothing to pour. Food is yours (or the cook's).
A patron a hire has taken is claimed, so the goal line leaves them be.

### `function stepCrew(S, ctx, V) {`

YOUR STAFF ON ONE FLOOR WITH YOU. Each works their job first. A guest in nobody's hands who has waited is anybody's: yours when it is theirs
(`goalOf`), theirs when it is yours. The bell goes to whoever is free next. What somebody has in hand nobody else makes.

### `const round = (mine) => {`

a round they can make: the most urgent orders that still have a clean glass. An order with no glass waits for
the washer, and the rest of the room is served meanwhile (it used to stall the whole round, 2026-12-10).

### `const def = cfg.items[a], back = L.away.findIndex(o => o.id === a), map = buildM`

A BIG PIECE IN ITS SPOT (`map.js` `spots`): the corner, the back wall or by the door. Whatever stood there is put away, and
is still yours. A tall one moves along what hangs behind it. One that is put away comes back free.

### `case 'then': {`

A TAP WHILE YOU ARE ON YOUR WAY TO SOMEONE IS DONE NEXT, NOT LOST (the owner, 2026-12-14: input buffering). While
the task in hand is a guest or a table to clear, another tap waits its turn, up to `player.queue`. Anything else
(standing idle, at a station, walking to one) and it is a plain `use`. The page sends this for a tap; `use`
itself is unchanged, so an older night's log plays as it did.

### `if (cashNow(S) < u.cost) return false;`

bought from the shop's list, wherever you stand (the owner, 2026-12-10: "The pads on the floor are hard to press
accurately and hard to read. We need a new way of doing this"). The pad is only where the thing is built.

### `if (S.phase !== 'after' || S.adOut || S.actOut || !cfg.hires[a] || !slotFor(S, c`

RECRUITING (the owner, 2026-12-10: "if you put out an ad I want a hiring agent to come in the next day and
hand you the list"). After hours: pay for an ad for one job. One ad is out at a time. The list is drawn now,
so a replay draws the same people, and nobody sees it until the agent walks in tomorrow.

### `const h0 = cfg.hires[a]; if (!h0) return false;`

b: an applicant's place in the list. They take the job, or its second pair of hands, and come off the list;
the rest stay to be hired too. With the agent in (before you open) they start tonight. Without b (an older
page), an average hire at the role's price, after hours.

### `const A = cfg.recruit.ads[b], J = cfg.acts.job, morning = S.phase === 'open' && `

THE ENTERTAINMENT. `a` says what: 'ad' posts for a house act (`b` is where), 'hire' takes `b` off the list, 'days' ticks day `b`
on or off (`v`), 'pass' hands the list back, 'fire' lets them go. June's list never holds the door: it waits in the shop.

### `const top = cfg.gift.most, piece = w == null ? null : giftPiece(cfg, w), owns = `

THE DAILY GIFT: gift number `a` (0 is a piece alone, for another of your pubs), its cash, its happy hour and its piece.
Any time of the night: it goes in the safe, never in the take. A new piece goes straight on.

### `S.nextBig = bigNightOn(cfg, unlockInfo(cfg, S.no, S.built, S.hires, S.layout), S`

A BIG NIGHT ON THE CARD IS A PROMISE. If tomorrow's is on now, it is on: `endNight` books it, so selling the TV after
close does not call it off.

### `export function replay(bar, log, cfg, mapIgnored, maxTicks) {`

THE NIGHT AGAIN, from the bar it started from and its command log: the server's copy of what happened.
Before the sign is flipped and after the night's card, a tick where nobody moves changes nothing but
the clock, so an idle stretch is skipped to the next command. A player can leave Decorate open for an
hour and the night still replays, quickly and the same. Only a log that is out of order, or one that
never reaches the end of the night, is refused.

### `step(S, ctx);`

every tick is played, none skipped (the owner, 2026-12-11: "I finished the first day and closed out and when I went
back on it's making me restart"). A skipped stretch once lost a washer that was still running, the night no longer
matched and was thrown away. An empty room costs next to nothing to step.

### `export function chapNow(S) { const c = S.chap, r = S.result; return r ? { ...c, `

THE NEXT STEP (the owner, 2026-12-10: "make sure all of the upgrades and things you can do are organized and easy to
understand very quickly"; the auto-play showed the goal line going quiet after Chapter 2 with cash piling up). One thing
to do next, in order: what the next chapter asks for that money buys (its builds, seats, staff, TVs), then the nights
and cheers it asks for, then a level with spare cash. `text` is the goal line. `act` is what the auto-player does with
it, and `tab` is where a player finds it in Decorate. `afford` is false while it is being saved for.

### `function goalLive(S, ctx) {`

COUNTER SERVICE: the goal line on a living night. One guest at a time, and one tap each step: take it, pour it, hand it over. You are never
told to stand still while anybody waits: a guest of a hire's who has waited is yours too (`CONFIG.share`).

### `const st = nextStep(S, cfg);`

the one next step (nextStep): bought when it can be paid for and saved for when it cannot. An upgrade is bought
from the shop's list, wherever you stand.

### `export const LINES = Object.freeze({`

WHAT PATRONS SAY. Picked by id and stage, never by the generator, so a line can change without moving a single draw.

### `function settle(b, cfg) {`

what a pub on the new rules has: the board, its cast, the jobs its staff were given and the nights the door is ticked for

### `if (b.layout.styles.floor === 'checker' && !b.layout.owned.includes('floor:check`

the checker floor used to come with the bar: a bar still on it moves to the old planks and keeps the checker as its own, so switching back is free

### `b.act = tidyAct(cfg, b.act); if (!b.actOut || !Array.isArray(b.actOut.list)) b.a`

the house act, the ad out for one, and the list June brought: an older pub has none of it, and one this page cannot read is no act

### `{ const pr = {}; if (b.prices && typeof b.prices === 'object') for (const g in c`

one setting a group, from before each drink had its price: only what the game knows, and the menu gets the same dollars

### `{ const rg = {}, top = cfg.regulars.hearts[cfg.regulars.hearts.length - 1]; if (`

the regulars' points and the coasters: only ones the game knows, so an older bar has none and a broken one is mended

### `if (cfg.rules > 1) {`

the rules its night is on: a pub from before there was a number starts its next night on today's. On the old ones there is no board

### `export function heartsOf(cfg, pts) { let h = 0; for (const n of cfg.regulars.hea`

the regulars (the owner's cozy plan: "Regulars who remember"). `bar.regs` is a number a regular, the points of every visit so far.

### `export function usualOf(ctx, id) {`

what a regular calls the usual tonight: the first drink on their list the pub pours, else another of the same kind, else nothing and they order like anyone

### `export function menuOf(cfg, layout) { return { ...cfg.menu.start, ...(layout.men`

VIBE: what the room reads as. Every style, piece and upgrade carries tags; the shares of the tags decide the crowd (see CONFIG.vibes).

### `export function recipeOf(cfg, D) {`

RECIPES (config `recipe`): a mixed drink or cocktail is poured one ingredient at a time, each up to its line. recipeOf gives the steps: the 
ingredient, its share of the drink (r) and the level its line sits at (to).

### `export function ingTarget(cfg, D, parts, ing, lvl) {`

the level a hold of one ingredient should stop at: where the glass stands, plus what the recipe still wants of it. Null for something the recipe does not take.

### `function castAct(S, cfg) {`

who performs tonight: whoever is booked, else the house act on one of their nights. A wage is owed only for a night played

### `export function applicantsFor(cfg, seed, role, ad, k) {`

the applicants an ad brings: drawn from the bar's seed, the night and how many ads tonight, so a replay draws the same people

### `for (const d of onMenu(cfg, built, layout)) add(cfg.drinks[d] && cfg.drinks[d].t`

what you pour counts for more than a piece of decor (the owner, 2026-12-03: the type of bar "depends on what drinks you decide to sell")

### `export function unlockInfo(cfg, night, built, hires, layout, chapter, chap, flag`

what an unlock asks of the bar right now: nights run, upgrades, chapter, staff, TVs, seats, tables, a stage, taps, a vibe

### `export function eventsFor(cfg, info, night, chapter) {`

the weekly events, and whether each can be booked for a given night. `chapter` is the one the story is in: an act can wait for it

### `export function cardFor(cfg, bar) {`

THE MORNING'S CARD: one that came back for you first, then the chapter's beats in order, then any open card not seen lately. None when 
nothing fits: a quiet morning.

### `export function gamesChance(ctx, more) {`

The chance a patron stays for one more, from the games in the room (`CONFIG.games`) and the house act. One cap for all of it.

### `function zoneOf(map, x, y) {`

The zones in order: 0 the lane behind the bar, 1 the strip south of the bar, 2 the floor, 3 the patio. map.flap[z] joins zone z to zone z + 1.

### `const fams = drinkFamilies(ctx), O = K.orders || {};`

WHAT KIND OF DRINK (the owner, 2026-12-03: "the type of bar you are also depends on what drinks you decide to sell"): the kinds the bar 
pours tonight, each as much as this crowd leans to it, then a drink of that kind

### `export function biteOf(cfg, kind, d, n) { const D = cfg.drinks[d], F = cfg.price`

HOW A PRICE SITS WITH A CROWD: 0 at the listed price, more the dearer it is and the more they mind. What they love they mind less

### `export function priceGroupsOpen(cfg, built, layout) { const out = []; for (const`

the groups a pub sells from tonight: beer always, mixed drinks with any line that is not a tap, food with the kitchen

### `const served = (S, ctx, i) => ctx.seats[i].kind !== 'stool' && tableService(S) &`

somebody on Tables has only so many hands: past `perServer` guests asking at once, the next table sends one up to the bar instead

### `function roundFor(S, ctx, p, d) {`

who else is in on it: their friends at the table who are ready too, or for somebody who `treats`, whoever is near. One ticket, one tray

### `export function owes(ctx, p) {`

what this guest is still owed: every glass of a round not handed over yet, else their own (a water once they are sloppy)

### `function give(S, ctx, P, p) {`

HAND IT OVER. A single drink goes straight over the bar. A round goes over on a tray, and whoever came up for it walks it to the table

### `function thanks(S, ctx, p) {`

"And one for yourself" (`CONFIG.you`), and what some of the cast leave as they go. No dice: it comes from who they are and the night

### `const from = P.at, A = P.after;`

YOU STAY AT THE STATION (the owner, 2026-12-07: "you can pour as many fill your tray"). A full tray steps you back; so does any other move.

### `function handOver(S, ctx, P, p) {`

Hand something on the tray to a patron: their drink, or a water. Shared by the player and the server. True when the visit is done.

### `function pourInto(S, ctx, p, c, st, payer) {`

the drink is theirs: the price, the tip it earns, the glass, and what it does to them. `st` is the hire who poured it, `payer` whose round it is

### `if (S.rules) {`

counter service: the tray is for a round. The empties go in your arms, all there are at that table, unless you are loaded already

### `const busses = (ctx, V) => V.job ? V.job === 'buss' : V.role === 'barback' || ct`

every hire clears the seats they work (the owner, 2026-12-10: staff "automatically help you run the bar"). Training makes them quicker at it.

### `function planFood(S, ctx, V) {`

a hire's food run: a plate is up for one of their guests, or one of them ordered food and there is no cook to fire it

### `export const jobOf = (cfg, role) => (cfg.hires[role] && cfg.hires[role].same) ||`

the job an ad for this role fills next: the job itself, or its second pair of hands (`same`) once the first is filled

### `export const NAME_MAX = 18;`

A NAME A PLAYER TYPED: the pub's, and the dog's. Letters, digits and a little punctuation, one space at a time, `NAME_MAX` long

### `export const nameOk = (t) => !badName(t) && !badName(cleanName(t));`

and one we will not put up (`names.js`). Asked of what was typed and of what would be kept, so a mark taken out of the middle hides nothing

### `export const canBell = (S, ctx) => !!S.rules && S.staff.some(V => ctx.cfg.hires[`

who the bell is for: the longest wait that no hire has promised to go to. Nobody on staff who can pour, and there is no bell

### `if (S.rules && (task.k === 'p' || task.k === 'u') && !task.verb && !claim(S, ctx`

a guest whose drink a hire already has in hand: it is on its way, and nothing is poured twice. Any other of theirs is yours now

### `if (a !== 'treat' || !!b === !!S.promo.treat || (b && !S.gift.happy)) return fal`

one on the house, from the daily gift: held in `S.gift.happy`, spent for tomorrow alone, handed back if you change your mind

### `if (S.phase !== 'after' && !((name === 'wear' || name === 'rename') && S.phase =`

your look and the pub's name can also change on the home screen, before the night opens (the owner, 2026-12-03: a home page "where you 
can... customize your character")

### `if (S.phase !== 'after') return false;`

put a drink on a line: it must fit the line, be open, and not be on another line. The first time costs the stocking.

### `export function resume(bar, log, tick, cfg) {`

THE NIGHT UP TO NOW, for a page that was closed or refreshed part way through: the same night from the same bar and the commands so far, run 
to the tick it was left at. The bar is the one the night started from, as the page holds it.

### `understand very quickly"; the auto-play showed the goal line going quiet after C`

THE GOAL LINE: what to do next, in one short sentence, and where. The page shows the text; the bot does the act. Nothing else guides a new player.

### `{ const seen = [], space = glassSpace(cfg, L), seatsNow = info.seats;`

glasses: a rack smaller than the room runs dry mid-rush (the auto-play, 2026-12-10). Pints for every seat, half that of the others on the menu.

### `export const platesOf = (built) => !built.kitchen ? [] : built.boards ? ['wings'`

THE MENU'S OWN HAND (rules 3): `layout.board` is the dollars each drink is over or under its listed price (`marks`), tomorrow's special (`star`), and the one drink with a
name of yours (`own`: { d, n }). It is on the layout because the menu is part of the room, so it is copied, saved and replayed with it, and an older page carries it along
untouched. A mark on a drink this page does not know is kept.

### `import { badName } from './names.js?v=1';`

Run The Pub: the simulation.

One state object on a fixed tick (CONFIG.tickHz), a command queue, and
nothing else.

### `if (b.rules > 8 && !b.nine) { const had = b.built || {}; b.nine = 1; if (had.mixers || had.cocktails) b.all = `

RULES 9, once: a pub that could make its own already keeps every part it could use, and the drinks on its rail

### `function startCareer(cfg, crew, role, trained) { const st = crewStats(cfg, crew, role), v = Object.values(st),`

who starts where: by how good they are, and a level more for the training there was before this

### `export function careerOf(S, cfg, role) {`

everything there is to say about one of them: the job, its level, how far to the next, what they can switch to, and what it all adds

### `export function statsOf(S, cfg, role) { const st = crewStats(cfg, S.crew, role), c = careerOf(S, cfg, role); i`

somebody's stats and wage tonight, with what their job adds. The same as they came with on the rules before

### `function reopen(S, ctx) {`

THE SIGN GOES ROUND on a pub that was changed today: whoever was coming still comes, and only the difference is added or let go

### `if (p.ch && !p.ch.done) { const on = drinkFamilies(ctx).flatMap(f => f.drinks); if (!p.ch.reg) return p.ch.d |`

they leave it to you: until you pick, it is the nearest thing on the menu. One you made a regular of has one of yours

### `const SPARE = ['bc0', 'bc1'];`

the two lines at the rail for a drink that is not on the menu: there while somebody waits for it

### `case 'choice': {`

BARTENDER'S CHOICE: any finished drink in the book, on the menu or not. One that is not is made at the rail, on a line of its own till it is served

### `if (!shop && !((name === 'wear' || name === 'rename') && S.phase === 'open' && !S.iced)`

your look and the pub's name can also change on the home screen, before the night opens.

## `map.js`

### `export function defaultLayout() {`

Run The Pub: the room, in the sim's metres, built from the bar's layout.

x runs west to east, y runs south to north (0 to 14). The camera sits
south and looks north. The bar runs north to south along the west side:
the bartender's lane behind it, the stools in front, the floor to the
east. The way between the lane and the floor is the flap at the south end
of the bar, which moves south with a longer bar. The street door is in the
south wall, which the camera looks through.

buildMap(layout) is pure: the sim walks on it and the renderer draws it.
A layout is what the owner of the bar chose: a longer bar, a wider room,
the patio, a style for each surface, and the pieces placed on the floor's
1 m grid and on the wall spots. canPlace() and canHang() are the rules for
placing, and canSpot() for the spots off the grid; the sim asks them before a 'place', 'hang' or 'stand' command, and so does
the page before it shows a ghost as green.

### `stool5: 0, stool6: 0,`

the pub starts with four stools (the owner, 2026-12-10: "start with a few less barstools", six was "a little too
hectic for the first night"). The fifth and sixth are bought, and a bar saved before this keeps its six (`upgradeBar`).

### `items: [{ uid: 1, id: 'plant', gx: 7, gy: 11, rot: 0 }, { uid: 2, id: 'uncle', w`

the pub came with a tired palm and the photo of your uncle on the back wall. It reads as a dive
until you make it more: the crowd is tuned on that start

### `export function placeOf(map, def, it) {`

where a piece on the floor stands, on the grid or in a spot. A spot is against the wall, so a shallow piece keeps its back to it.
Null for what hangs, and for a spot this pub does not have (yet).

### `const spots = [{ id: 'corner', x: W - 1, name: 'The corner' }];`

THE CORNER AND THE BACK WALL (the owner, 2026-12-22: "I like having a main item in the corner and maybe a couple spots on the
back wall"). Each holds one big piece. The corner is the far one, so it moves out with the wall. A wall knocked out opens
one more, and the shop next door two more, so the biggest pub stands all four.

### `/* WHERE A GUEST STANDS TO ORDER: along the bar, one behind another down the cle`

---------------------------------------------------------------- COUNTER SERVICE (the owner, 2026-12-29: "People should have to go up to
the food window to order ... And maybe they have to go up to the bar to order also and then sit down")

### `export function funSpots(map, layout, cfg, built, seats) {`

WHERE A GUEST CAN GO WITH THEIR DRINK (`CONFIG.fun`): a spot to stand at each thing the pub has, kept only where there is floor for it.
`at` is what they face. A sofa's spots are its own two seats, for as long as nobody has them.

### `const CELL = 0.5, NX = 42, NY = 29;`

A GUEST WALKS ROUND THE FURNITURE. The floor is half metre squares, and each destination has one map of the way there from
everywhere, worked out the first time somebody heads for it. A square with furniture on it costs a lot, so it is only crossed
when there is no other way (a chair is on its table's square). Sums and comparisons only: the server walks the same way.

### `export function defaultLayout() {`

Run The Pub: the room, in the sim's metres, built from the bar's layout.

x runs west to east, y runs south to north (0 to 14).

### `stool5: 0, stool6: 0,`

the pub starts with four stools (the owner, 2026-12-10: "start with a few less barstools", six was "a little too
hectic for the first night").

### `const spots = [{ id: 'corner', x: W - 1, name: 'The corner' }];`

THE CORNER AND THE BACK WALL (the owner, 2026-12-22: "I like having a main item in the corner and maybe a couple spots on the
back wall").

### `const jukeX = !L.wide && (L.items || []).some(o => o.spot === 'corner') ? 5 : 7;`

in the smallest pub the corner is where the jukebox stands: it moves along under the TV when something takes the corner

### `flap: [[1.45, counter.y0 - 0.65], [3.3, counter.y0 - 0.65], [W + 0.2, 8.0]],`

the corners of the walk between the zones, in order: lane, south of the bar, the floor, the patio

### `ck0:    { x: 1.2, y: 8.4, label: 'Old Fashioned', drink: 'oldfash', needs: 'cocktails' },`

the cocktail station between the taps and the well, the top shelf and the wine fridge down the lane

### `export function canSpot(map, cfg, id, spot) {`

May this piece stand in this spot? null when it may. What is there already does not matter: the sim makes room.

### `export function shuffleWall(map, layout, cfg, def, spot) {`

what is on the wall behind a tall piece, and the free places it can move along to: [[item, wall, at]], or null when the walls
are full. The nearest place first, on the same wall if there is one.

### `stools, and then the food window at the north end. Each with where it is served from ('sx', 'sy'), behind the `

---------------------------------------------------------------- COUNTER SERVICE (the owner, 2026-12-29: "People should have to go up to
the food window to order ...

### `export function placesOf(map, cfg, built) {`

WHERE A GUEST STANDS TO ORDER: along the bar, one behind another down the clear length of it first, then the gaps between the
stools, and then the food window at the north end. Each with where it is served from (`sx`, `sy`), behind the bar.

### `export function funSpots(map, layout, cfg, built, seats) {`

WHERE A GUEST CAN GO WITH THEIR DRINK (`CONFIG.fun`): a spot to stand at each thing the pub has, kept only where there is floor for it.

## `render.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the renderer. three.js lives behind this file, room.js and pov.js.

The room and the decor are built from the layout (room.js) and rebuilt
only when it changes, which is after hours. People are one figure drawn
with instanced parts, so the whole crowd is about ten draw calls however
big the bar gets. A bought upgrade or a placed piece rises in with dust.

The camera sits south and looks north. In a room wider than the screen it
follows the bartender, and a drag pans it. At a tap or the speed rail it
swoops down into the pour (pov.js), and back out when the drink is poured.

THE RENDERED LOOK (the owner, 2026-12-02): the room and the close-up both reflect the studio in look.js,
the light the brand mark was rendered in. The room takes it softly, so the bar keeps its dim evening.

This file imports nothing from the game's rules: main.js hands it state.

### `export function drawUpgrade(id, map, cfg, lvOf, chromeMat) {`

AN UPGRADE'S OWN MODEL: a tap, a jukebox, a wine fridge. The room stands it up when it is bought (`placeUpgrades`), and the
shop takes its picture (`snap.js`). `g` holds what is drawn by itself, `b` and `m` the painted and the metal boxes, `at`
where it stands, and `anim` what moves.

### `const TX = 112, TY = 50, tvCan = document.createElement('canvas'); tvCan.width =`

THE GAME ON IT, in the wall TV's big pixels: the crowd, a striped field with its yard lines and posts, two teams in line
that break and run, the ball, a LIVE flag. Nine pictures a second. It says no score: any number would be made up

### `let pov = null, povComing = null; const told = new Map(), tell = (what, ...a) =>`

THE POUR UP CLOSE is its own file. Nobody can pour in the first second, so it is asked for once the pub is on screen (`main.js`).
Until then what it is told is kept, the last of each kind, and told to it when it comes.

### `const world = new THREE.Group(); world.scale.setScalar(K); scene.add(world);`

THE WORLD: everything in the room lives in one group at the world's scale (room.js, K). The lights and the camera
stay outside it, in the room's own metres.

### `const sun = new THREE.DirectionalLight(0xffb478, 0); sun.position.set(-20, 10, 2`

GOLDEN HOUR, for the street view (front.js). A low sun from the south-west that is dark while you play, and a sky
painted in the shader: bands of colour from a peach horizon up to deep blue, in big pixels with a dither between
the bands, a glow where the sun went down, clouds lit from below that drift, and the first stars. It is one
sphere round the camera, drawn only for the street view, so a night of play costs nothing for it.

### `const sunlight = createSunlight(scene), HOME_SUN = sun.color.clone(), HOME_FILL `

THE HOUR IN PLAY (`dusk.js`, `CONFIG.light`): golden hour as a night opens, dusk, the blue hour, night. It drives the
lights that are already here, by strength and colour only: a light switched on or off would build every shader again,
and a phone stalls. `sunlight.js` lets the sun in through the shopfront and lays the shade on the floor.

### `const ROOM_PIECES = new Set(['stools', 'bartop', 'taps', 'shelf', 'washer', 'doo`

THE UPGRADE MOMENT (the owner, 2026-12-09: "Let's build the upgrade moment fully"). A piece that gains a level is lifted
out of the room: the old one shakes where it stands, goes in a puff of dust, and the new one drops in, bounces and
sparkles. The room is built without that piece while it plays (`buildRoom`'s `skip` and `only`).

### `const settled = new THREE.Group(); world.add(settled);`

ONCE IT HAS RISEN, an upgrade's boxes join one mesh with everyone else's: two draw calls for all of them (the painted
and the metal), and not two each. While one rises it is drawn by itself, because it is being stretched. Each batch is
drawn in the room's own coordinates, so nothing has to be moved.

### `/* DRESSED FOR THE WEATHER (config 'weather'): on a wet night most guests come i`

BETWEEN TICKS (the owner, 2026-12-13: "smooth out all animations"). The sim moves people ten times a second. A
figure is drawn part way from where it stood last tick to where it stands now (`ui.alpha`, how far the page is
into the next tick), so it crosses the floor at an even pace on any screen. A jump (a new night, a seat swap) is
not glided. `where` gives the page the same spot, so a bubble rides its guest.

### `const COATS = { rain: [24, 24, 4, 24, 2, 23, 30], snow: [25, 26, 25, 7, 26, 21, `

DRESSED FOR THE WEATHER (config `weather`): on a wet night most guests come in a jacket, a hoodie or a sweater, in
long sleeves and trousers, and when it snows some keep a beanie on. The bride, the teams and a date keep their own
clothes. Which guests is by their look, so one guest is dressed the same all night.

### `const ISO_PITCH = 45 * Math.PI / 180, ISO_FOV = 12, MIN_PX = 44; // MIN_PX: a me`

THE CORNER VIEW (the owner, 2026-12-09: "Can I see how this game would look if it were at a 45 degree angle? Like an
isometric drawing", then picked it). One camera for every screen: it stands off the room's south-east corner and looks
down at the bar, through a long lens so the room reads as a drawing and nothing far away shrinks. The front wall and
the east wall face away from it, so they are not drawn and the room is open like a model. A room that fits is shown
whole. One that does not (an upright phone, the shop next door) is shown at a size where people still read, and the
camera follows you; a drag looks around.

### `let lastPx = 0, lastPy = 0;`

A DRAG LOOKS AROUND A ROOM BIGGER THAN THE SCREEN, to its edges and no further. The look is yours while you stand
still. Once you walk, the camera comes back to you.

### `const span = [0, 0, 0];`

where the camera aims along one screen axis. With no drag it is you, held inside the room; or the room's middle when
the room fits the screen. A drag adds to that, out to a little of the street and no further. [aim, lo, hi]

### `const atPour = !!P.at && !!ctx.map.stations[P.at].drink && ctx.map.stations[P.at`

THE POUR, up close. Swoop in when the bartender is at a tap or the rail; hold on the
finished drink a moment after letting go; swoop back out.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the renderer. three.js lives behind this file, room.js and pov.js.

The room and the decor are built from the layout (room.js) and rebuilt
only when it changes, which is after hours.

### `let map = null, room = null, decor = null, roomKey = '', decorKey = '', seats = [];`

---------------------------------------------------------------- the room, rebuilt from the layout

### `let lamp = null, lampComing = null; const loadLamp = () => (lampComing = lampComing || late('./lantern.js?v=12`

WHAT HANGS FOR THE AWARDS (lantern.js), for a pub that has won one. main.js has it here before the first look

### `let ghost = null, ghostKey = '';`

---------------------------------------------------------------- the placing ghost and the grid

## `main.js`

### `import { CONFIG, GAME } from './config.js?v=82';`

Run The Pub: the boot, the home screen and the loop.

The page opens on the home, so what is here is what the home needs: the pub and its account, the scene, and the panels. Everything a night
needs (the HUD, the chips, the cards, the shop) is `play.js`, asked for as the loading screen lifts. Play waits for it (`needPlay`).

The sim runs on a fixed tick; taps become commands, and render.js draws. Every number a player reads comes from the state or from CONFIG.

?debug shows the frame rate and draw calls. ?lite starts in the lighter look, ?shine never leaves the full one. ?play goes straight in.
window.__bar is for the checks.

### `const SLOT_KEY = 'rtbar.slot';`

THREE PUBS (the owner, 2026-12-03): signed in, a player keeps up to CONFIG.saves.slots pubs. The one in play is
remembered on this device; a guest always plays slot 1.

### `/* this, or not for longer than 'ms' of the page being awake. Counted in short s`

THE PIECES THAT COME LATER (`pieces2.js`). `lateIn` is done once this pub's are here: at once if it has none, or after `ms` if the
network will not give them up. NOTHING IS EVER SEEN TO TURN UP (the owner, 2026-12-24: "Everything needs to load smoothly and not look like a glitch
or buggy"): a pub that has any waits for them behind the loading screen. If they still have not come by then they are held (`holdNew`), and set out
as you go in or while the page is put away (`setOut`), never while you look at the street.

### `const atMost = (p, ms) => Promise.race([p, new Promise((ok) => { let n = ms / 10`

this, or not for longer than `ms` of the page being awake. Counted in short steps: a phone busy drawing the first room for seconds has not been waiting on
the network, and one long timer would give up the moment it was free, with the file already there

### `let play = null, playComing = null, setOutNow = false;`

WHAT A NIGHT NEEDS (`play.js`): the HUD, the chips, the cards, the shop, and its half of the styles (`playstyle.js`). Null until it is here. `needPlay` is done
when it is, however many tries that takes, so a tap that needs it waits and then goes ahead.

### `const authTag = $('authUi');`

THE SIGN-IN PANEL (`/arcade/auth-ui.js`, the site's own) is on nobody's screen until it is asked for, so it comes once the pub is up. Being
signed in is `auth.js`, which is here from the start. A tap that beats the panel waits for it.

### `if (m) { const r = resume(bar, m.log, m.tick, CONFIG); if (r) { S = r.S; ctx = r`

The night played again from its commands IS the night: it is what the server will play too. So it is taken whenever
it can be played to that tick, even when a number in the game changed since and the take lands a little different.
Only a log that cannot be played (out of order, or a night that ended) starts the night fresh.

### `function bankGifts() {`

THE DAILY GIFT GOES IN THE NIGHT, as a command, so the server plays it too (it checks each against its own record). What the
pub is owed comes from the store, and is owed until a filed night has it: a refresh, a night started over or another phone
puts it in again. On the home nothing steps the night, so one step takes it in. Returns the commands it sent.

### `let homeOn = !/[?&]play\b/.test(location.search), homeTab = null, wearPart = 'sh`

THE HOME SCREEN comes first (the owner, 2026-12-03: "a home page for this game before the game where you can see
your profile, customize your character, how to play gifs of gameplay with descriptions, a play button that changes
to a continue button if you have an active game going", and three save spaces). Your bartender stands behind the
bar at the top; under it, your pub and Play or Continue, your pubs, then You, How to play and Settings. The night
waits under it. Nothing on it opens by itself: How to play is a tab the player picks.

### `/* HOME_LOOK: the Look panel is open on a phone, so you stand in the top of the `

you behind the bar, facing the room, between two taps. A phone sees you above the card with a wide lens; a wide
screen keeps you right of the panel.

### `const homeFront = () => !HOME_SHOT && (homeTab !== 'you' || !setOutNow); // the `

THE HOME IS THE PUB FROM THE STREET, at golden hour (the owner, 2026-12-22: option 3, "maximum detail"). The camera
stands across the road off the east corner, so the front and the side both show, the sign hangs over the corner and
the sky fills the top of the screen. You stand by your own door. The room behind the glass is the one you built.
The Look panel still goes inside (`HOME_LOOK`, `HOME_FULL`), because you pick clothes by looking at yourself.
A wider pub pushes the camera back and along, so the whole front is still in the picture.

### `const CLIP_V = 12;`

THE HOW TO PLAY CLIPS, in the order a new player meets each thing. Recorded from the game by `howto/record.mjs`: a clip
named here is a job there. Record them again when the look of the game moves on, and bump CLIP_V.

### `let guestGifts = false, giftWait = false, giftWon = null, giftNote = '';`

THE DAILY GIFT (the owner's cozy plan): seven days on a shelf. The count goes up by one a gift and waits for you, so nothing here
says a day was missed. What is in one is `giftOf`, the sum the server does. Whether one is ready is the server's word.

### `const playing = () => !!(S.show || (S.event && CONFIG.events[S.event].host));`

THROUGH THE DOOR. Everything the first look inside can show is here before the home goes: the night's half of the page, this pub's own pieces, the pour's
close-up (a night picked up at a tap swoops straight in), whoever is playing, and the shop or the hiring list when that is what you walk into.

### `let movieShown = 0;`

WHETHER THE OPENING PLAYS is decided once a page load, and only once the bar is known: a guest's bar at once, a
signed in player's after the account answers. Only a brand new bar plays it: night 1, no further-on save set
aside on this phone, nothing done tonight yet. A device that is new to a player never plays it on an older bar.

### `import { CONFIG, GAME } from './config.js?v=117';`

Run The Pub: the boot, the home screen and the loop.

The page opens on the home, so what is here is what the home needs: the pub and its account, the scene, and the panels.

### `const auth = () => { const a = window.RTG_AUTH, s = a && a.state ? a.state() : null; return s && s.signedIn ? `

signed in through the site's shared account (/arcade/auth.js): the store files each night to the account

### `const SLOT_KEY = 'rtbar.slot';`

THREE PUBS (the owner, 2026-12-03): signed in, a player keeps up to CONFIG.saves.slots pubs.

### `let labHere = false, labComing = null;`

ORIGINALS (`lab.js`): a pub with a `lab` never begins a night before its rules are here. On a load that is behind the loading screen.

### `let lampHere = false; const lampIn = (b) => lampHere || !(b && b.lab && Array.isArray(b.lab.d) && b.lab.d.some`

and one that has won an award has what hangs for it here too (`lantern.js`), so it is there at the first look

### `const o = store.older(), ob = $('olderBtn');`

a bar further on than this one is still on this phone (an older save, or one set aside): offer it back

### `function took() {`

a night was filed (or kept): the server's bar is the bar, so a new night that has not started plays on it

### `let play = null, playComing = null, setOutNow = false;`

WHAT A NIGHT NEEDS (`play.js`): the HUD, the chips, the cards, the shop, and its half of the styles (`playstyle.js`).

### `store.sync().then((res) => Promise.all([lateIn(store.bar(), 5000), needLab(store.bar(), store)]).then(() => re`

the account's pub may have a piece whose model is not here yet: it comes first, so nothing pops in

### `const came = store.midArrived();`

or the account holds this night further on than this phone does (played on another phone): pick it up

### `addEventListener('pagehide', () => { keepMid(); store.sendMid(true); });`

and it goes to the account when the page comes to rest (store.sendMid): hidden, closed, or the night card up

### `if (m) { const r = resume(bar, m.log, m.tick, CONFIG); if (r) { S = r.S; ctx = r.ctx; back = true; } else stor`

The night played again from its commands IS the night: it is what the server will play too.

### `function bankGifts() {`

THE DAILY GIFT GOES IN THE NIGHT, as a command, so the server plays it too (it checks each against its own record).

### `let openingDecided = false, holdOpen = true;`

the first night holds still until the page knows whether the opening plays (decideOpening, below)

### `const HOME_LOOK = { at: [4.7, 10.3, 1.75], look: [1.3, 10.3, 0.2], fov: 56 };`

HOME_LOOK: the Look panel is open on a phone, so you stand in the top of the screen, over the panel

### `Promise.all([homeOn ? Promise.all([lateIn(bar, 9000), Promise.resolve().then(() => S.patrons.concat(S.line || `

(a night picked up with one of the cast in it can be seen through the glass: they are waited for too)

### `store.finish(end.bar, end.result, log, debugPlay).then(took).catch(() => {});`

keep the night, and file it to the account: the server's bar comes back and the next night plays on it

### `if (drawn < 2 && (drawn === 0 || lateOk) && ++drawn === 2) {`

the room is on screen: lift the loading screen (index.html #loading). Two frames, so the first slow one has landed.

## `room.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the room and everything placed in it, built from a layout.

Drawing only. buildRoom() makes the shell (floor, walls, the bar, the back
bar, the stations, stools, pendants, the neon, the door and the patio) in
the layout's styles; buildDecor() bakes every placed piece into three
meshes (matte, shiny and glowing), so a room full of decor is still a
handful of draw calls. Both are rebuilt when the layout changes, which only
happens after hours. Metal is chrome, the bar top and the vinyl are lacquered and the bottles are glass, and
all of it reflects the studio in look.js, the light the brand mark was rendered in.

Coordinates: the sim's x (west to east) and y (south to north) on the
floor; three's X = x - 4, Z = 7 - y, Y up.

### `let NEW = null, coming = null, held = false;`

THE PIECES THAT COME LATER (`pieces2.js`, with its own half of the painted sheet): a new pub has none, so it does not load them.
One that has any waits for them behind the loading screen (main.js). Everyone else gets them once the pub is up and quiet, or when
the shop opens. What has finishes (`styles`) is one of them.

### `export function fuse(list) {`

SEVERAL SHAPES IN ONE MESH, so a row of taps or lamps is one draw call and not one a piece. `list` is
[[geometry, matrix], ...]. A normal is turned but not made one long again: the card would not have done it either, so
the shading comes out the same as when each shape was a mesh of its own.

### `const K = w >= 512 ? 2 : w >= 128 ? 4 : 0;`

PIXEL ART (the owner, 2026-12-07: "Yes pixel"): every painted surface in the room (floor, walls, signs) is
shrunk to big pixels in a short palette and shown with hard edges, to match the people. Lettering (512 wide
and up) keeps more pixels so it still reads; tiny swatches are left alone.

### `const stand = (x, y, turn = 0, h = 0) => { for (const b of all) { b.go(x, y, tur`

stand at a spot with the painted, the metal and the glowing batch together. `facing east` is what the bar and the back
shelf do, so there x runs north along them and z comes out over the floor

### `const lb = lvOf('bartop'), btrim = lb >= 10 ? GD : BR, cy = (cn.y0 + cn.y1) / 2,`

EVERY LEVEL IS SEEN (`CONFIG.upgrade`): each of a piece's ten levels adds one thing you can point at, and keeps the rest.
The bar top: a scuffed narrow board, then the full top, a brass edge, an apron under the lip, panels on the front, an
arm rail, an inlay, corbels, a glow under the lip, and at the top all of its metal turns to gold.

### `stand(0.36, 10.55, EAST, 0.95); B.as(CLOTH); [0x2f7a80, 0xf0e8d8, 0xb8483a].forE`

the bottles on it are your stock (bottles.js, placed by render.js): a new pub's shelves are bare. What does live on the
counter below them is the bar's own: folded towels, the old radio, a jar of pickled eggs, a knife and a board

### `for (const y of map.patio ? [3.2, 12] : [5.5, 9.5]) { stand(W8 + 0.12, y, -Q); c`

the frames round the panes in the east wall. Flat, and facing in only: that wall is cut away while you play, and anything
with a back to it would hang in the air

### `const hang = (x, y, z, turn, id) => { const G = new THREE.Group(); G.rotation.y `

THE SIGNS BELONG TO THE BUILDING (the owner, 2026-12-09: "they need to be at the right perspective and angle to fit into
the scene"). Turned to the camera they read well but floated like stickers. So each lies on one of the room's own axes,
as every wall does: the name hangs out from the front wall on its bracket, the way a pub's sign hangs over the street,
and OPEN sits square in the wall over the door. They are big enough to read at that slant.

### `/* IT GROWS WITH ITS LEVEL, through the signs in the owner's photos. It starts a`

OPEN, over the door (the owner, 2026-12-09: "I want the open sign to look like a true open sign"): the neon sign every
bar has in its window. A black board in a frame, OPEN in red tube and a blue tube round it. The tubes are there, cold and
grey, when the pub is shut; flipping the sign lights them (`openSign` is the lit layer, faded in by the renderer).

### `const lo = lvOf('open');`

IT GROWS WITH ITS LEVEL, through the signs in the owner's photos. It starts as the boxed sign the owner approved, then:
a green box, an oval on chains, a double oval, an oval of LED dots, LED dots in two colours, a tall blade sign, a blade
with an arrow down to the door, a pink marquee ringed with bulbs, and at the top a bigger marquee with a third ring.

### `const LET = {`

the letters are bent tube, one line each, the way a real neon OPEN is made (the owner's reference photos, 2026-12-09).
No font: a font's outline closes up at this size. Each is drawn into the box it is given, so the word can run across
or stack down a blade.

### `const KEEPS = {`

---------------------------------------------------------------- what the regulars left, and the coaster board
(the owner's cozy plan: a keepsake "that hangs on your wall", and coasters "on a board on the wall"). Both hang by
themselves on the wall behind the bar, the one wall that is on every screen: the keepsakes in a row over the back
shelf, each over the stool of whoever left it, and the board in the corner past the shelf's end. Flat shapes on the
wall in one batch, so all of it is one draw call. `u` runs along the wall (right as you look at it), `v` is up.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the room and everything placed in it, built from a layout.

Drawing only. buildRoom() makes the shell (floor, walls, the bar, the back
bar, the stations, stools, pendants, the neon, the door and the patio) in
the layout's styles; buildDecor() bakes every placed piece into three
meshes (matte, shiny and glowing), so a room full of decor is still a
handful of draw calls.

## `street.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the street outside.

The owner, 2026-12-09: "I also want the bar to be sitting on an actual street with people walking and cars driving
by and other establishments around you that you can pan and see around your bar. It doesn't need to be very
expansive ... And the world around the bar can change with the seasons." Then: "let's make sure the focus is on the
bar and the scenery doesn't take up too much", and, of the first build: "the scenery needs to have the exact same
design treatment as the bar".

So it is a thin ring of scenery, made the way the room is made: walls painted with the pub's own bricks in big
pixels (`canvasTex`, `paintWall`), everything else in the pixel-board material the furniture uses (`pixelSurface`),
lit by warm lamps that leave pools of light, cars in the same lacquer as the bar top. A sidewalk and a road along
the front, two shops next door, flats behind, green across the road and past the east wall, and dark blocks further
off so the world never ends in a void. Nothing here is part of the game's rules: no state, no command, nothing the
sim reads. The season follows the night number and only changes how it is dressed.

### `const DRESS = {`

THE WEATHER is `weatherOf` in sim.js ('clear', 'rain' or 'snow', from the night and the pub's seed). Like the season
it only changes how the night is dressed here: rain streaks and a wet street, or snow falling.

### `const POOLS = [];`

THE STREET'S LIGHT IS PAINTED, NOT WORKED OUT. The first lit street used the room's own shading with four more lamps,
and it halved the frame rate: the ground fills the screen, and every pixel of it was paying for every light in the pub.
So street surfaces are unlit pixel boards (`pixelSurface` on a basic material) with the night worked into the colour:
a cool even fill, tops a little brighter than sides, and a warm pool under each lamp that fades with distance. It looks
the same and costs a few multiplies. `POOLS` is where the lamps stand, in the world's own metres.

### `export const STREET_LIGHT = { fill: { value: new THREE.Vector3(0.13, 0.16, 0.27)`

THE HOUR OUTSIDE. The street's fill light and how hard the lamps' pools show are two numbers every street surface
shares, so the same street can stand at night (the game) or at golden hour (the street view, `render.js`).

### `const windowsOn = (id) => 'mix(vec3(0.1, 0.11, 0.17), diffuseColor.rgb, smoothst`

THE NEIGHBOURS PUT THEIR LIGHTS ON one window at a time as it gets dark. `windows` is how far along that is, and at 1
(the home, and any night after dark) every window is as it was painted. Each window has its own number, `id`, and
comes on when `windows` passes it. Before that it is dark glass with a little of the sky in it.

### `const faceMat = (map, cols, shop) => {`

a painted front: what is lit on it is known by its colour (warm and bright), and which window it is by where it is:
`cols` is the first window's corner and the step to the next, in the painting's pixels. Below `shop` it is one shop,
its window, its door and its name, and a shop puts everything on at once and early.

### `const HASH = (v, a, b, c) => 'fract(sin(dot(${v}, vec2(${a}, ${b}))) * ${c})';`

EVERY SURFACE HAS ITS OWN GRAIN (the owner, 2026-12-14: "The surrounding scene has the same texture as the wood
flooring. This looks weird. The scenery needs its own textures"). The room's pixel boards are for wood. Out here the
same big pixels are laid differently for each thing: asphalt is a fine grit with the odd pale fleck, paving is square
slabs with dark joints, grass is blotches with tufts, a roof is courses of shingles, snow is soft drifts with a
sparkle, paintwork is nearly clean, leaves are clumps. `pxc` is the pixel on the face, `pxh` its own random number.

### `const face = (o) => canvasTex(512, 384, (g, w, h) => {`

A FRONT, painted the way the pub's walls are: its bricks, washed with the building's own colour, then its windows and its
name. The awning, the sign's frame, the door's and the sills stand out from it as shapes (`shopfront`). A window is a
sash in a pale frame under a stone lintel, with curtains, a lamp or a plant in it. A shop's window shows its shop.

### `const PIZZA = (box, g, w, h, r) => {`

what is in their windows. The slice house: pies on stands, a menu, lamps, the cook in a white hat. The book shop: shelves
to the ceiling, a table of new ones, a reader's chair and the cat

### `const art = sheet(canvasTex), paint = night({ vertexColors: true, map: art }, 30`

`Pl` is everything that is made and not laid (posts, benches, boxes, signs). It reads the painted sheet, and what each
thing is made of comes with its colour, as in the room (`props.js`). The cars' paint does too, for the taxi's sign.

### `const blobs = snow ? [] : [[-0.05, 2.25, 0, 0.92], [0.58, 2.0, 0.22, 0.62], [-0.`

THE CROWN is one shape: a few clumps, each lumpy, with what is buried inside another one left out. A clump is a little
darker underneath and each has its own shade, and the tree's own colour goes over it

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the street outside.

The owner, 2026-12-09: "I also want the bar to be sitting on an actual street with people walking and cars driving
by and other establishments around you that you can pan and see around your bar.

### `export const seasonOf = (cfg, night) => SEASONS[Math.floor((Math.max(1, night || 1) - 1) / cfg.season.nights) `

a season lasts as long as one of the game's own seasons (`config.js` `season.nights`); a new pub opens in spring

### `const DRESS = {`

THE WEATHER is `weatherOf` in sim.js ('clear', 'rain' or 'snow', from the night and the pub's seed).

### `export function setStreetHour(hour, k = 1) {`

`hour` is a name, or a mix of names and their shares ({ golden: 0.6, night: 0.4 }, adding up to 1)

### `const faceMat = (map, cols, shop) => {`

a painted front: what is lit on it is known by its colour (warm and bright), and which window it is by where it is:
`cols` is the first window's corner and the step to the next, in the painting's pixels.

### `const HASH = (v, a, b, c) => 'fract(sin(dot(${v}, vec2(${a}, ${b}))) * ${c})';`

EVERY SURFACE HAS ITS OWN GRAIN (the owner, 2026-12-14: "The surrounding scene has the same texture as the wood
flooring.

### `const face = (o) => canvasTex(512, 384, (g, w, h) => {`

A FRONT, painted the way the pub's walls are: its bricks, washed with the building's own colour, then its windows and its
name.

### `box(200, h * 0.38, 42, h * 0.32, '#4a6a8a'); box(208, h * 0.46, 26, h * 0.26, '#e8e0d0'); box(210, h * 0.35, 2`

the cook, in blue so he shows on a lit wall: a tall hat, a red scarf, a disc of dough turning on one hand

### `const parkTrees = (x1) => { const r = rnd(7), out = []; for (let x = -21; x < x1; x += 2.6 + r() * 1.6) out.pu`

where the park's trees stand (the same in every season, and for every size of pub), and the gap nearest the middle of a phone's home: its path goes there

### `Rd.box(X0 - 30, X1 + 26, -46, 52, -0.3, -0.1, ROAD);`

---- the ground: it runs on well past what a drag can reach, so the world never ends in a void ----

### `for (const y of [-4.15, -5.35, -6.6, -7.8]) flat(Rd, X0 - 30, X1 + 26, y - 0.22, y + 0.22, -0.097, dim(ROAD, 0`

the road is used: darker where the wheels run, covers, drains at the kerb, a stop line each side of the crossing

### `const shopfront = (x, y, hw, h, o) => {`

---- the neighbours: a roof and a body here; the faces you can see are painted brick, lit from inside ----

### `Pl.go(-3.2, -1.0); for (const t of [0, Math.PI]) Pl.push(0, 0, 0, 0, t).push(0, 0.8, 0.02, -0.24).bx(-0.26, 0.`

outside the slice house a board and empties by the wall, outside the book shop a cart of old ones, a tub by each door

### `const LF = snow ? [0xd5dde6, 0xe6ecf3, 0xf4f7fb] : [dim(D.leaf[0], 0.62), D.leaf[1], D.leaf[2]], hedge = (x, y`

the green: a path in, a low hedge along the paving, beds of flowers. All of it below the knee, so nothing hides the pub

### `const car = (color, o) => { const C = new Prop(900), L = new Prop(60); C.go(4, 7); L.go(4, 7); carModel(C, L, `

the car itself is `car` in outdoors.js, built round the room's own origin (4, 7), so the mesh's position is the car's

### `const spots = [[-12.2, -2.1, 1], [-5.0, -2.1, 1], [east + 6, 3, 1.1], [east + 7, 9.5, 1.3], [east + 5.6, 15, 1`

---- trees: instanced trunks and blobs of leaves in the pixel material, dressed for the season ----

### `const blobs = snow ? [] : [[-0.05, 2.25, 0, 0.92], [0.58, 2.0, 0.22, 0.62], [-0.5, 1.88, 0.3, 0.52]];`

THE CROWN is one shape: a few clumps, each lumpy, with what is buried inside another one left out.

### `const lp = []; for (const [x, y] of lamps) lp.push(W(x), 3.3, Zof(y));`

---- the lamps: a glow on every head, and a warm pool painted on the pavement under five of them (`POOLS`) ----

### `for (const [x, y] of [[-6.5, -1.6], [door + 2.5, -1.5]]) { const L = new THREE.PointLight(0xffcf90, 60, 13, 1.`

two real lamps, as the street has had since it was built: they light the people walking by, who are not painted

### `const trees = spots.map(([x, y, s]) => [x, y, s]), autos = () => [[cab.position.x, cab.position.z], ...cars.ma`

what stands out here and would throw a shadow, for `sunlight.js`: the trees, and the cars where they are now

## `front.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the front of the building, seen from the street.

The owner, 2026-12-22, of a golden hour scene another game made: "Option 3 and make no mistakes and I want maximum
detail". Option 3 was: a street view of the pub for the home screen, then that look in the live game.

The room is a cutaway: it has no south wall, no east face, no upper floor and no roof, because you play looking
down into it. From the street that reads as a stage set. This file is the rest of the building, shown only for the
street view (`render.js` hides it while you play): a brick front with real openings, so the room you built is what
shows through the glass; a painted timber shopfront with the pub's own name on the fascia; an upper floor with lit
windows; a cornice, a parapet, a roof and a chimney; the east side with an old painted sign; lamps, string lights,
flower boxes and baskets.

It is drawn the way the room is: boxes in the pixel board material, bricks painted on a canvas, glows as sprites.
No picture files. Nothing here is part of the game's rules.

Sizes are in the room's own units (`room.js` W, Zof; a wall is 3.4 high). The front wall stands at y = 0, the east
wall at x = map.w + 0.2, and the street is y < 0.

### `export const STEPS = { toplights: 0.14, fascia: 0.12, trade: 0.3, boxes: 0.3, ba`

THE FRONT IS YOUR PUB (the owner, 2026-12-22: "the bar exterior also matches your bar and I want it to resemble a much
dive-ier bar to start and it should change to reflect your bar as you upgrade"). `opt.grade` is 0 to 1: how far the
pub has come (its levels and its chapter, `frontGrade`). A new pub is a dive from the street: bare timber, a plywood
board with the name stencilled on, boarded top lights, a taped pane, one bare bulb, dark rooms upstairs, a bin and
crates on the pavement, a tag on the side wall. Each step up shows: paint, a real fascia, lamps, lit rooms, flower
boxes, string lights, barrels, a bench, baskets, gold lines, dentils and quoins, and at the top a ring of bulbs.
Two pieces answer for themselves: the Door and sign level paints the shopfront, the Lamps level hangs the lights.
The pub's vibe picks the paint and the neon in the window. `STEPS` is where each thing arrives.

### `const SILL = 0.72, HEAD = 2.34, LIGHT = 2.72, DH = 2.64; // the big panes, a tra`

WHERE THE FRONT IS OPEN: the door, then the big panes left and right of it, each [x0, x1, height0, height1]. The room
uses it too: it is where the low sun comes in (`sunlight.js`), so the light on the floor is this shopfront's.
`frontHoles` adds how many tall lights the bars cut each one into, and 0 for the door, which has no bars.

### `const F0 = 2.96, F1 = 3.52, ply = !has('fascia');`

THE FASCIA. A dive has a sheet of ply screwed over the old board, the name stencilled on in black and a strip of
lead above. Then a painted board the width of the front with the name in gold and a stone cornice, gold lines, dentils
under the cornice, and at the top a ring of bulbs round it.

### `const ob = right[0] || left[left.length - 1];`

OPEN HANGS IN THE WINDOW TO THE RIGHT OF THE DOOR (the owner, 2026-12-22: "Can we put the open sign in the window to
the right of the door"). This is that pane: its middle, and the room the sign has, a little inside the frame.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the front of the building, seen from the street.

The owner, 2026-12-22, of a golden hour scene another game made: "Option 3 and make no mistakes and I want maximum
detail".

### `export function frontGrade(cfg, layout, built, chapter) {`

how far a pub has come, 0 to 1: seven parts its levels (the pieces it has), three parts its chapter

### `function paintNeon(g, w, h, vibe) {`

the neon in the window, drawn for the pub's vibe: a mug, a ball, a coupe, a note, a wine glass, a martini

### `function paintRoom(g, w, h, seed, on) {`

a lit upstairs window from inside: curtains half drawn, a lamp, a pot plant or a cat on the sill

### `const SILL = 0.72, HEAD = 2.34, LIGHT = 2.72, DH = 2.64;   // the big panes, a transom at HEAD, then small top`

WHERE THE FRONT IS OPEN: the door, then the big panes left and right of it, each [x0, x1, height0, height1].

### `const bare = ld < 3;`

the shopfront's timber is bare and weathered until the Door and sign is painted (its level 3, as inside)

### `const timber = new Prop(1500), stone = new Prop(3000), metal = stone, glass = new Prop(100), lit = new Prop(20`

stone, iron and leaves share one batch: each batch is a draw call, and the street view has a budget

### `const D0 = dx - 0.78, D1 = dx + 0.78, { left, right, holes } = openings(map);`

the door bay is the room's own door (its frame, its mat, OPEN over it): the wall leaves it a clear opening

### `stone.box(X0 - 0.06, X1 + 0.06, YF - 0.1, YF, 0, 0.14, STONE_D, STONE);`

SHOPFRONT: a plinth, panelled risers under the glass, piers with capitals, glazing bars, a fascia with the name

### `if (!(right.length && idx === left.length)) for (let i = 1; i < tall; i++) { const x = a + (b - a) * i / tall;`

the window OPEN hangs in (the first to the right of the door) is one clear pane, so no bar crosses the sign

### `if (ll < 3) { const bx = D0 - 0.5; metal.box(bx - 0.006, bx + 0.006, YF - 0.3, YF - 0.288, F1 - 0.26, F1 + 0.0`

the Lamps level hangs them: one bare bulb on a flex to start, then a swan neck to every other bay, then to every bay

### `bx(a - 0.1, b + 0.1, h1, h1 + 0.2, 0.05, STONE, stone); if (has('keystones')) bx((a + b) / 2 - 0.08, (a + b) /`

a stone lintel with a keystone, a sill on two brackets, a white sash with one bar across and one down

### `stone.box(X1 - 0.02, X1 + 0.07, YF, YB, GROUND - 0.06, GROUND + 0.12, STONE);`

a band of stone between the floors, quoins up the street corner, the top cornice, the parapet and its coping

### `if (has('quoins')) for (let h = GROUND + 0.2, i = 0; h < TOP - 0.3; h += 0.4, i++) { const l = i % 2 ? 0.26 : `

quoins: long and short stones up the street corner, upstairs only (the shopfront has its own pier there)

### `stone.box(X0, X1, YF, YB, TOP + 0.1, TOP + 0.2, snow ? 0xe6ecf3 : 0x2c2a30);`

THE ROOF and the ceiling under it. The ceiling is what you see past the lamps when you look in at the window.

### `{ const a = 1.2, b = map.patio ? 5.7 : Math.min(YB - 5.2, 8.2), t = tex(canvasTex(512, 256, (g, w, h) => {`

---------------------------------------------------------------- the old painted sign on the east wall

### `if (G < 0.3) {`

a dive's side wall has been tagged, and somebody pasted bills by the corner. Paint and a scrub take them off.

### `for (const [k, xs] of [['baskets', [D0 - 0.42, D1 + 0.42]], ['allBaskets', [X0 + 0.22, X1 - 0.22]]]) if (has(k`

---------------------------------------------------------------- baskets, bulbs and the things on the pavement

### `const swag = (x0, x1, y0, y1, h, sag, n) => { for (let i = 0; i <= n; i++) { const t = i / n; bulbs.push([x0 +`

STRING LIGHTS: swags of bulbs along the cornice over the shopfront, and one line out to the lamp post

### `if (ll >= 4) for (let i = 0; i + 1 < posts.length; i++) swag(posts[i], posts[i + 1], YF - 0.34, YF - 0.34, F1 `

the Lamps level again: string lights from its level 4, and the line out to a post from its level 6

### `if (!has('barrels')) {`

out on the pavement: two barrels to stand a pint on, a bench under the long window, a bicycle against the pier

### `const bx = X0 + 0.9, by = YF - 0.55;`

a dive's pavement: a wheelie bin with its lid up, a stack of crates, an empty keg, weeds along the wall

### `const firstBay = left[0] || right[0];`

THE NEON IN THE WINDOW says what kind of place this is. A dive always has one; a smarter pub keeps it for its vibe.

### `const cols = Math.min(8, Math.max(1, rooms.length)), rowsN = Math.max(1, Math.ceil(rooms.length / cols));`

THE ROOMS UPSTAIRS: every window is one cell of one painted sheet, and all of them are one mesh

### `const hp = new Float32Array(glows.length * 3), hc = new Float32Array(glows.length * 3);`

every lamp's wash and every lit window's spill: one set of points, the strength of each in its colour

### `function update(time, lit01) {`

`lit` is 0 to 1: how much of the night's light is on (windows, lamps, bulbs). `time` moves what moves.

## `people.js`

### `import { U, HH, TH, FAMILIES, HATS, SOFT, TOPS, family, peopleMaterial, shapeAt,`

Run The Pub: the people.

Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
parts are drawn as instanced meshes: nine draw calls for the whole crowd, whatever they wear (`figure.js`).

THE RIG: hips, a torso, a neck and head, upper and lower arms with hands, thighs, shins and shoes, a hairstyle and
a face. Builds, heights, skin, hair, clothes and sleeves come from the person's `look` number, so a crowd is
varied and the same person always looks the same.

THE MOTION: the legs stride by the distance actually walked (no sliding feet), with knees that bend
on the swing, a bob and a counter-swing of the arms. The upper body does its own thing at the same
time: carry a tray while walking, pour, sip a drink, cheer. Standing still breathes and shifts its
weight; a drunk sways. A glass goes to the mouth because the arm is worked out from where the mouth is (`reach`).
All of it is drawing: the sim never reads any of it.

THE LOOK: smooth rounded bodies with the detail painted on in pixels (the owner, 2026-12-07), and since the furniture
was remodelled, clothes with real edges: collars, lapels, hems, hoods, fingers, locks of hair. What a person is made of
is `figure.js`. What a person WEARS is here (`put`, "who they are").
  Every head is the same size (the owner, 2026-12-03). The build and height are the body's.

### `const PATTERN = { plain: 0, collar: 1, check: 5, stripes: 3, hoodie: 2, jacket: `

the outfits, by number (`TOPS` in figure.js lists them). A crowd is dealt from MIX, so tees and shirts are common and a
suit is rare; a dress or a tank top goes to a softer look only, and the rest take one from EVERYDAY.

### `const KNOWN = {`

THE REGULARS, known across the room. `CONFIG.regulars` says what each wears; this is the one thing you would know them by.
They are found by the shirt and hair they always have on.

### `const cast = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -1], [0.92, -0`

THE SHADOW is thrown by one plain shape stood in for a head, a body and four limbs, never by the parts: nobody can tell
on the floor. It is there for the shadow and nothing else, so when its turn comes in the picture it has nobody to draw.

### `const rv = new THREE.Vector3(), r1 = new THREE.Vector3(), r2 = new THREE.Vector3`

A HAND TO A SPOT. Two lengths of arm and where the hand must be say how far the elbow bends. The elbow hangs down and a
little out. `k` is how much of the way there, from the pose the arm had. The spot is in the head's own space or the
chest's, so a glass meets the mouth whatever the head and the back are doing.

### `const h2 = Math.imul(look ^ (look >>> 15), 0x2c1b3c6d) >>> 0, h3 = Math.imul(h2 `

WHO THEY ARE: build, height, hair, clothes, from their look. `bit` is a few of its digits, `more` a few of the same
number stirred, for the small things.

### `const drunk = Math.max(0, Math.min(1, opts.drunk || 0));`

DRUNK, and it shows (the owner, 2026-12-04: "I also want the characters to get visibly drunk"). Warm and funny:
they lean and loll, hiccup, go red in the face, and bubbles pop over their head. `drunk` is 0 to 1.

### `if (opts.peer && !seated) head.rotation.y = Math.sin(t * 2.3 + look) * 0.75;`

GUESTS SETTLE IN (the owner, 2026-12-13: a cozy game; "guests settle in" from the cozy plan). Small gestures, each
0 to 1 as it plays: a look round on the way in, a scoot onto the seat, fingers tapping and a lean while they
wait, a glass raised when the drink lands, a laugh with a neighbour, a wave on the way out. Drawing only.

### `import { U, HH, TH, FAMILIES, HATS, SOFT, TOPS, family, peopleMaterial, shapeAt, paintAt, faceCell, sleeveOf, `

Run The Pub: the people.

Every person in the room (you, your staff, the patrons, the morning's visitor) is one posed rig whose
parts are drawn as instanced meshes: nine draw calls for the whole crowd, whatever they wear (`figure.js`).

THE RIG: hips, a torso, a neck and head, upper and lower arms with hands, thighs, shins and shoes, a hairstyle and
a face.

### `export const peopleReady = () => true;`

the people are drawn in code, so they are ready at once (snap.js asks before it draws a portrait)

### `export const POSES = {};`

MORE THINGS A BODY CAN DO, taught by cast.js when it arrives (`opts.pose`). `$` strikes one and eases in and out of it

### `const SKIN = [0xf2c9a1, 0xd9a47a, 0xa86f48, 0x7a4b2e, 0xf6d7b8, 0xe6b48c, 0xc48a5e, 0x8f5b3a, 0x5f3a26, 0xf0c4`

---------------------------------------------------------------- the wardrobe a crowd is dealt from

### `const IRIS = [0x6b4423, 0x2f86d6, 0x3fa05a, 0x4a2c16, 0xb9862f, 0x6b4423, 0x7f9bb0, 0x5fb7e6, 0x4a2c16, 0x7a8f`

EYE COLOUR: browns are the most common, as they are, and every one is bright enough to read at a pixel's size

### `const CALLERS = {`

WHO WALKS INTO THE STORY. `CONFIG.story` gives each a shirt and trousers and no more, and they are found by those.

### `const counts = new Map(), meshes = new Map();`

---------------------------------------------------------------- the instanced parts, one mesh a family

### `const cast = new THREE.InstancedMesh(new THREE.LatheGeometry([[0, -1], [0.92, -0.72], [0.92, 0.72], [0, 1]].ma`

THE SHADOW is thrown by one plain shape stood in for a head, a body and four limbs, never by the parts: nobody can tell
on the floor.

### `const O = () => new THREE.Object3D();`

---------------------------------------------------------------- the skeleton, reused for everyone

### `const mem = new Map();`

---------------------------------------------------------------- per person: where they are shown, and their stride

### `const basis = (m, along, side) => { r1.copy(along).normalize(); r2.copy(side).addScaledVector(r1, -side.dot(r1`

the arm as it is, a line to the hand and the elbow's side of it, turned onto the line it should be on

### `function put(key, x, y, yaw, mode, t, sway, look, opts, dt) {`

mode: 'stand' | 'walk' | 'sit' | 'head-down' | 'pour' | 'carry' | 'cheer'. opts: lift, shirt, pants,
apron, tray (how many in hand), sip (seated with a drink: lift it now and then), talk, wave (a hand up to order), size (a kid is smaller)

### `const femme = !!(K && K.her) || SOFT.has(hairStyle) && whiskers === 'clean', cut = femme ? 1 : 0;`

a softer look: lashes, a finer brow, a narrower frame, and the only ones a dress or a skirt is dealt to

### `const lean = Math.max(-1, Math.min(1, Math.sin(t * 0.42 + look) * 2.4)), shift = lean * 0.03 * (1 - w);`

the weight goes to one leg and rests there a while: that hip rises, the other knee gives, the feet stay put

### `const drunk = Math.max(0, Math.min(1, opts.drunk || 0));`

DRUNK, and it shows (the owner, 2026-12-04: "I also want the characters to get visibly drunk").

### `if (opts.peer && !seated) head.rotation.y = Math.sin(t * 2.3 + look) * 0.75;`

GUESTS SETTLE IN (the owner, 2026-12-13: a cozy game; "guests settle in" from the cozy plan).

### `const bt = (t * 0.27 + (look % 89) / 89) % 1;`

THE FACE: a blink now and then, and a look for what they are doing. Eyes: 0 open, 1 heavy, 2 shut, 3 happy.

### `let gx, gy; { const T = t * 0.55 + (look % 61) / 61, n = Math.floor(T), h = Math.sin(n * 12.9898 + (look % 97)`

THE EYES GO FIRST: they look at a thing a moment before the head comes round, and hold. A drunk's wander.

### `{ const act = opts.act || (opts.pose || s.pose) && POSES.$, f = act && act(rig, t, opts, s); if (f) { if (f.li`

somebody who plays, or who listens (acts.js): it has the last word on the pose, and may give a face

### `const arm = outfit === 16 ? CREAM : outfit === 19 ? under : shirt, bare = outfit === 12 || outfit === 9, sl = `

the sleeves: the top's own cloth, but a waistcoat shows its shirt and a raglan its trim. A shirt's are rolled at work.

### `const look = (on) => { near = on ? 1 : 0; };`

the close look or the room. The renderer says before it draws a frame (the home, the Look panel and the opening are close)

### `const all = () => FAMILIES.map(mesh);`

before anyone is seen (pov.js): a mesh for every family of parts, and the shapes and paintings one person will take, each given to `say`

## `pieces.js`

### `import { cellsOf } from './map.js?v=46';`

Run The Pub: the furniture and the things on the walls, each built the way the real one is.

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations". Every piece here is made on
the bench in `props.js` and paints from the sheet in `art.js`. `B` is painted and wooden things, `M` is polished
metal, `G` is what glows, and each is one mesh for the whole room however many pieces it holds. A piece stands on
its own middle (`go`), keeps the size of its place on the floor, and keeps the heights a guest and a glass use: a
seat at 0.5, a table at 0.8, a high top at 1.1. The front of a piece looks south, toward the street. Drawing only.

### `function pedestal(B, M, tl, h, tm, wide = 1) {`

the post and foot a table stands on. Level 1 is a square post on two crossed planks. A cast foot comes at 4, in brass
at 5, and a collar at 7

### `export const facing = (b) => b.some(i => { const P = b.P, a = i * 9; return (P[a`

THE EAST WALL IS CUT AWAY while you play, so what hangs on it is seen from behind. It keeps only what faces into the room:
an edge left over would hang in the air like a bent wire. What is lit stays whole, so a neon still shows through.

### `const made = new Map();`

ONE PLACED PIECE into the three batches. Each is worked out once and kept (its level and its turn are in its name), so
building the room again to move a chair only sets the finished pieces down.

### `import { cellsOf } from './map.js?v=65';`

Run The Pub: the furniture and the things on the walls, each built the way the real one is.

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations".

### `let tableLv = 1;`

the level of the tables being drawn (`CONFIG.upgrade.pieces.tables`), set by whoever builds the decor

### `function chair(p) {`

---------------------------------------------------------------- a chair, a table's foot, and what sits on a table

### `function chair(p) {`

A LADDER BACK CHAIR: splayed legs, stretchers, a scooped seat, two slats and a top rail. It faces out of its front

### `if (tl >= 7) for (const x of [-1, 1]) for (const z of [-1, 1]) { const o = a + 0.034, i = a - 0.075; M.bx(...(`

level 7 caps its corners in brass, over the collar on its post: the collar alone is under the top, out of sight

### `const VINYL = 0x9a2028, VINYL2 = 0xb02a32;`

ONE BOOTH BENCH, facing out of its front: a toe kick, a boxed seat, two sprung cushions, a buttoned back under a
rolled top, and shaped ends. Its outside is panelled, because you see it from behind

### `function palm(p) {`

THE PALM: a glazed pot in its saucer, a ringed trunk that leans, and fronds of separate leaves. One has had it

### `const dead = i === 7, a = i / F * TAU + 0.35, young = i % 3 === 0, len = young ? 0.42 : 0.6 + (i % 2) * 0.07, `

the frond's own bow: up and out, then over. Down each side of it a comb of narrow leaves, longest in the middle

### `function arcade(B, M, G) {`

THE ARCADE CABINET: painted sides with a lit edge, a shaded screen, a sloped panel with a stick and buttons, coin doors

### `function pool(B, M) {`

THE POOL TABLE: turned legs, a deep apron, cushions cut at the pockets, leather pockets with nets, sights in the rail,
a rack of balls set for the break, the cue ball, a cue laid down and the chalk

### `for (const s of [-1, 1]) {`

the rails, and the green cushions inside them, each cut at the ends to let a ball into the pocket

### `function popcorn(B, M, G) {`

THE POPCORN CART: two spoked wheels, a striped tub, a lit glass case with its kettle, a scalloped canopy and a handle

### `function firepit(B, M, G) {`

THE FIRE PIT: a ring of dressed stone under a flat cap, an iron bowl, crossed logs on a bed of embers, and the flames

### `function stage(B, M, G) {`

THE STAGE: a planked riser with a lit lip, a rug, a mic on its stand, an amp with its knobs, a guitar on a rest, a
wedge, and a goalpost of truss holding the lights and the neon bar

### `B.as(PLAIN); M.push(0.02, 0.356, 0.42); M.lathe([[0.13, 0], [0.13, 0.012], [0.03, 0.035], [0.013, 0.05]], 14, `

the mic: a weighted foot, a pole with its clutch, a boom and a grille you could eat an ice cream off

### `function disco(B, M, G) {`

THE MIRROR BALL: flat tiles, each its own tilt of the light, on a chain from a motor in the ceiling

### `function framed(B, M, y, w, h, col, { fw = 0.045, d = 0.05, wire = true, lip } = {}) {`

---------------------------------------------------------------- on the walls
Each hangs at its spot: x runs right as you look at it, y is its height, z comes off the wall.

### `export function wallSpot(map, it) { const pane = it.wall === 'e' && (map.patio ? [3.2, 12] : [5.5, 9.5]).some(`

where a piece hangs. Over a window it hangs off the frame: any closer to the wall and it would be behind the glass

### `{ const lay = (x, z0, z1, h, c) => B.quad([-x, h - 0.004, z1], [x, h - 0.004, z1], [x, h, z0], [-x, h, z0], c)`

THE THROW LINE, on the floor at a real one's distance: a rubber mat to stand on, and the line across it.

## `figure.js`

### `export const U = 0.02, HH = 24, TH = 26;`

Run The Pub: what a person is made of. The shapes, the paintings and the shader. `people.js` poses them.

A FAMILY is one kind of part: all the heads, all the hair and hats, all the limbs. Everyone in the room draws from the
same nine, one draw call each, whatever they wear.
  THE SHAPES of a family share one grid of points. Where each point goes is written on a SHAPE SHEET, a texture of
  positions the vertex shader reads, one stretch a shape. So a cap, an afro and a ponytail are one mesh and one call,
  and a new shape is a function here, never a new mesh.
  THE PAINT is pixel art on a PAINT SHEET, one cell a painting. A pixel is a fixed colour, or one of four colours the
  person brings (`slot` 1 to 4) times a shade.
  Both sheets are filled in the first time somebody wears the thing.
NEAR AND FAR. The same shape functions are read on a fine grid for a close look (the home, the Look panel, portraits, the
pour) and on a coarse one for the room, where a person is about 80 dots tall and there can be fifty.

A shape is a list of surfaces. A surface is f(u, v, heavy): u runs round to the right as you face it, v runs up, and it
gives [x, y, z, paint x, paint y, shade]. Units are 2 cm. x is their left, y up, z out of their front.

### `class Tex {`

---------------------------------------------------------------- pixels
A cell of a paint sheet. A pixel is a hex number (a fixed colour), [slot, shade, shine], or null (clear). Alpha says
which: 0 clear, 1 to 6 eighths a slot, 7 eighths a fixed colour that shines, full a fixed colour.

### `const HP = 2.3, JAWS = [[0.03, 0.015], [0.047, 0.012], [0.014, 0.012]];`

---------------------------------------------------------------- the head: 26 wide, 24 tall, 24 deep, round, with a jaw that
narrows. Every head is the same size (the owner, 2026-12-03). A face spot is (X, Y): X is units round from the nose.

### `const FW = 64, FHT = 40, EX = 6, EY = 11.3;`

---------------------------------------------------------------- the face, painted. A tile is 64 by 40 pixels, two a unit, X
-16 to 16 and Y 0 to 20. Slots: 1 skin, 2 iris, 3 hair, 4 lips, 6 the white of an eye (the iris shows through it, so
they can look about).

### `const HT = 96, hairY = (y) => (y >= 0 ? 8 + y / 24 * 31 : Math.max(1, 8 + y * 0.`

---------------------------------------------------------------- hair and hats. A shape is a cap that swells off the head and
two extra pieces (a bun, a tail, a brim). `line(deg, a)` is the hairline: how low the hair comes at that angle from the
front (0 the nose, 180 the back). `th(deg, y, a)` is how thick it is. `lock` is [how many locks round, how deep, how
they lean, how far their tips drop], so the hair breaks into locks with points, not one shell.
Paint is 96 round and 48 up. Slots: 1 the hair or the hat, 2 the hair under a hat, 3 skin, 4 a band or a flower.

### `const chin = (deg, top, th, long = 0) => (u, v) => {`

---------------------------------------------------------------- beards. Volume, shut round the jaw, with the mouth left clear.
0 full, 1 trimmed, 2 goatee, 3 long, 4 moustache, 5 handlebar, 6 walrus, 7 mutton chops, 8 pencil moustache

### `const HEM = [0, 1.5, 4, 7, 10, 13, 16, 18.5, 20.5, 22.2, 23.6, 24.6, 25.3];`

---------------------------------------------------------------- the body. The torso is 26 tall, then the neck. Its paint is
128 round: 0 to 55 up the body (two a unit), 56 to 63 the collar, 64 to 79 the flaps and the hood. `cut` 1 is a finer
frame: narrower shoulders, more waist.

### `const collar = (cut, { gap = 0, out = 1.4, tall = 1.8, point = 0, drop = 1.6, r `

a ring of cloth round the neck, shut at the back. v runs up the outside, over the top and down inside.
`gap` leaves the front open (degrees each side), `out` how far the fold falls, `point` how low its corners hang

### `export const TOPS = ['tee', 'shirt', 'hoodie', 'tee', 'jacket', 'shirt', 'tee', `

---------------------------------------------------------------- what the tops look like, by number.
0 a plain tee, 1 a button-up, 2 a hoodie, 3 a striped tee, 4 an open jacket over a tee, 5 a flannel, 6 a team jersey, 7 a knit
sweater over a collar, 8 a suit and tie, 9 a dress, 10 a polo, 11 a v-neck tee, 12 a tank top, 13 a blazer over a tee
Seven only you wear, from the daily gift (`CONFIG.gift.pieces`): 14 an argyle sweater, 15 a fair isle sweater, 16 a waistcoat
over a shirt, 17 a gingham shirt, 18 a cardigan over a tee, 19 a raglan, 20 a shirt with small flowers.
Then more for the crowd: 21 a turtleneck, 22 dungarees over a tee, 23 a denim jacket, 24 a raincoat, 25 a puffer, 26 a long coat and a
scarf, 27 a henley, 28 a gilet over a shirt, 29 a linen shirt, 30 a two colour jacket, 31 a wrap top.
And for the regulars: 32 a flannel with braces, 33 a cardigan and pearls, 34 a suit with an open collar and a medallion
Nothing a guest wears has a print on it (the owner, 2026-12-07).
Slots: 1 the cloth, 2 its second colour, 3 skin, 4 a third colour (a scarf, a lining, a tie).

### `/* a limb is eleven rings: a short list is filled in where its rings are furthes`

---------------------------------------------------------------- the limbs hang from a joint. A joint (an elbow, a knee) is a
ball on the LOWER half only, as wide as the limb. The upper half stops open there, so the two meet in a smooth line however
far it bends. Rings are [y, across, deep, forward]. Paint is 32 round and 32 up, two a unit, from `y0`.

### `const hand = (pose) => (near) => {`

---------------------------------------------------------------- hands. The thumb is to the front and the palm to the body. A pose
is how far the fingers curl and spread: 0 at rest, 1 round a glass, 2 open

### `export function peopleMaterial(THREE, q, spare) {`

---------------------------------------------------------------- one shader dresses everyone. `ins` is the weight, the shape, the
painting and how red the face is. `feat` is the face's four layers, and `mood` moves the brows and the eyes.

### `f = rep(f, '#include <map_fragment>', '`

a few samples inside the dot being drawn (four on a face, two on cloth): near, a pixel keeps its hard edge without a stair. Far off they settle into one
tone, so nothing crawls when they walk

### `class Tex {`

---------------------------------------------------------------- pixels
A cell of a paint sheet.

### `const sweep = (pts, paint, o = {}) => (u, v) => {`

a closed tube round a line of points: [x, y, z, r across, r deep] each. `face` turns the cross section

### `const loft = (rings, paint, heavy) => (u, v, f) => {`

RINGS up an axis: [y, across, deep, forward, squareness, shade]. Between two rings a steep step stays a step.

### `const HP = 2.3, JAWS = [[0.03, 0.015], [0.047, 0.012], [0.014, 0.012]];`

---------------------------------------------------------------- the head: 26 wide, 24 tall, 24 deep, round, with a jaw that
narrows.

### `const irisTile = faceTile((X, Y) => {`

the iris and its light. Both lights are on the same side of both eyes, as one lamp would put them

### `const skinTile = (k) => faceTile((X, Y) => {`

what the skin wears: 1 plain, 2 freckles, 3 lines of age, 4 stubble, 5 a beauty mark, 6 painted lids, 7 age and stubble

### `const hatOn = ({ rim, th, low, hair = 0.9, tall = 0 }) => (u, v) => {`

a hat: under its edge the lower part of the cap is hair (or skin), and above it the hat stands off it

### `const rims = (w, h, p, y, r, tilt = 0, lens = false, sag = 0) => {`

---------------------------------------------------------------- glasses, and what hangs from an ear.
0 square, 1 round, 2 shades, 3 aviators, 4 half moons low on the nose, 5 cat eye, 6 hoops, 7 studs, 8 round and tinted

### `const trunk = (cut, o) => {`

`o.pad` how thick the cloth is, `o.hem` how low it hangs, `o.flare` how wide it stands there, `o.puff` quilted rolls

### `const collar = (cut, { gap = 0, out = 1.4, tall = 1.8, point = 0, drop = 1.6, r = 0 }) => (u, v, f) => {`

a ring of cloth round the neck, shut at the back. v runs up the outside, over the top and down inside.

### `const panel = (cut, y0, y1, x0, x1, t, at, lean = 0) => (u, v, f) => { const k = v, y = mix(y0, y1, v) + lean `

a panel laid on the body: across `x0(k)` to `x1(k)` (units round from the middle) and up y0 to y1, standing `t` off it

### `const KINDS = {`

one a kind of cloth, each in two cuts: the body, the neck, a left and a right piece, and one more

### `const apronShape = (c, towel, over) => [`

the apron: a second body over the first. Its paint is clear where there is no cloth. A pocket and a bar towel stand off it.

### `export const TOPS = ['tee', 'shirt', 'hoodie', 'tee', 'jacket', 'shirt', 'tee', 'sweater', 'blazer', 'dress', `

---------------------------------------------------------------- what the tops look like, by number.
0 a plain tee, 1 a button-up, 2 a hoodie, 3 a striped tee, 4 an open jacket over a tee, 5 a flannel, 6 a team jersey, 7 a knit
sweater over a collar, 8 a suit and tie, 9 a dress, 10 a polo, 11 a v-neck tee, 12 a tank top, 13 a blazer over a tee
Seven only you wear, from the daily gift (`CONFIG.gift.pieces`): 14 an argyle sweater, 15 a fair isle sweater, 16 a waistcoat
over a shirt, 17 a gingham shirt, 18 a cardigan over a tee, 19 a raglan, 20 a shirt with small flowers.

### `const WOVEN = {`

cloth that is a pattern all over, on bodies and sleeves alike. They meet round the back (128 divides by each)

### `const F = (x0, y0, x1, y1, c) => t.box(44 + x0, y0, 44 + x1, y1, c), B = (x0, y0, x1, y1, c) => { for (let x =`

F paints the front in columns 0 to 39, the middle between 19 and 20. B the same on the back. R a ring all the way round

### `const skirt = (cut, long, wide, sit) => (u, v, f) => {`

---------------------------------------------------------------- below the belt. 0 trousers, 1 jeans, 2 shorts, 3 a skirt, 4 a skirt
sat down in, 5 a dress's skirt, 6 the same sat down in. Slots: 1 the cloth, 2 the belt or the top's own hem

### `const eleven = (R) => { R = R.slice(); while (R.length < 11) { let b = 0; for (let i = 1; i < R.length - 1; i+`

---------------------------------------------------------------- the limbs hang from a joint.

### `fore: FORE([[-9.8, 1.4, 1.4, 0, 2, 0.6], [-10, 2.35], [-8.3, 2.5], [-8.1, 2.15, 2.15, 0, 2, 0.75], [-6, 2.2], `

forearms: a sleeve to a cuff, a bare arm, a sleeve rolled to the elbow, quilted, loose to a ribbed cuff

### `shin: SHIN([[-11.4, 1.6, 1.6, 0, 2, 0.5], [-12.3, 3.3, 3.5, 0.2], [-11, 3.15, 3.3, 0.1], [-8, 3], [-4, 3.15], `

shins: trousers that break on the shoe, a turn-up, a bare leg in a sock, and a boot to the calf

### `const limbPaint = (y0, f) => (t) => t.box(0, 0, 31, 31, (x, j) => f(j / 2 + y0, x, j));`

sleeves and legs, painted. `rows` gives a pixel by its height in units (from the joint, up) and its column

### `const shoeRings = [`

---------------------------------------------------------------- shoes: a sole that stands out from the upper, a heel, a tongue.
0 a trainer, 1 a boot, 2 a smart shoe, 3 a high top. Slots: 1 the shoe, 2 its sole

### `const SHAPES = { limb: Object.keys(LIMBS), hips: HIPS.length }, LIMB_PAINT = Object.keys(LP);`

================================================================ the families: how fine the grids are (columns round, rows
up, for each surface), the shapes, and the paint sheet

### `const SHEET_W = 1024, made = new Map();`

---------------------------------------------------------------- the sheets, made once a page and shared by the room, the portraits
(snap.js) and the pour (pov.js)

### `const shape = (s) => {`

write one shape: where each point is, which way it faces, how the heavy body moves it, and its spot on the paint

### `export function peopleMaterial(THREE, q, spare) {`

---------------------------------------------------------------- one shader dresses everyone.

### `f = rep(f, '#include <map_fragment>', '`

a few samples inside the dot being drawn (four on a face, two on cloth): near, a pixel keeps its hard edge without a stair.

### `let warming = false;`

everything the room could need, made a little at a time while the home is up, so nobody new holds up a frame. Each sheet goes
to the card once, when it is whole.

## `props.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the prop maker's bench. The shapes furniture is made of, all going into the room's shared meshes.

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations". A piece used to be a few
plain boxes. Here are the parts a real one has: a box with its edges eased, a turned profile, a bent tube, a sawn
shape, a picture frame, and a painted face cut from one sheet of pixel art (`art.js`). Everything lands in a batch
with one material, so a carved chair costs the same draw calls as a crate: none of its own.

TWO WAYS TO PLACE THINGS. The old way (`box`, `cyl`, `rbox`) takes the sim's metres, for what is part of the
building. The new way is for a thing that stands or hangs on its own: `go(x, y, turn)` puts you at its middle, and
from there x runs right, y runs up and z comes out of its front, in the world's own scale. Drawing only.

### `export const K = 0.8;`

THE WORLD'S SCALE (the owner, 2026-12-08: "make the scale of everything smaller so we can fit more into the scene and
also space it out more", then "make people smaller and make sure everything is scaled properly"). The room keeps its
floor plan, and everything standing in it is K of its old size: people, furniture, the bar's height, the walls. The
renderer draws the whole world inside one group scaled by K, and W and Zof place things in that group so a spot on
the floor stays where the sim has it. So a height or a mesh's own size is scaled for free. A length along the floor
that passes through W and Zof is NOT scaled: that is right for the bar and the walls, and a thing that stands on its
own (a table, a chair, a door) is drawn around a pivot (`Prop.go`) so it shrinks toward its own middle.

### `export const WOOD = 0, PLAIN = 1, CROSS = 2, CLOTH = 3, STONE = 4;`

---------------------------------------------------------------- surfaces
What a colour is made of. The painted sheet sits at u 0 to 1; a plain colour carries its grain as a u below 0, which
the sheet reads as its white edge and `pixelSurface` (look.js) reads as which grain to paint.

### `tag(t) { this.cur = t || null; return this; }`

what follows belongs to one piece of the pub (`CONFIG.upgrade.pieces`); no argument ends it. `part` keeps only
the triangles a test passes, so the room can be built without one piece, or one piece built alone.

### `bx(x0, x1, y0, y1, z0, z1, col, o = {}) {`

A BOX WITH ITS EDGES EASED. `r` is how much, 0 for a plain one. A face keeps its own facing and only the eased edge
turns the light, so a small box reads as a made thing. `t` paints faces from the sheet: { top, front, back, east,
west }, in the box's own colour, or in `tc` for a picture that has colours of its own. No underside unless asked for.

### `lathe(prof, n, col, o = {}) {`

A TURNED SHAPE: [radius, height, colour] from the bottom up, round the y axis. A sharp step in the profile stays
sharp and a gentle one is smooth. `sx`, `sz` squash it, `a0`, `a1` cut a slice.

### `const TINY = 0.0011;`

A SHADOW NEEDS NO BUTTONS. A shadow is drawn from the light's side by drawing every shape a second time, into a picture
whose dots are a couple of centimetres across. A bead, a bevel or a coaster is lost in it and costs as much as a table.
So the big triangles of a mesh go first and the shadow is drawn from those alone. What you see is untouched.

### `export const K = 0.8;`

THE WORLD'S SCALE (the owner, 2026-12-08: "make the scale of everything smaller so we can fit more into the scene and
also space it out more", then "make people smaller and make sure everything is scaled properly").

### `export const WOOD = 0, PLAIN = 1, CROSS = 2, CLOTH = 3, STONE = 4;`

---------------------------------------------------------------- surfaces
What a colour is made of.

### `export class Prop {`

A BATCH: everything of one material, one mesh. It starts out standing in the building's own metres

### `tag(t) { this.cur = t || null; return this; }`

what follows belongs to one piece of the pub (`CONFIG.upgrade.pieces`); no argument ends it.

### `point(q, n, col) { this.v(q[0], q[1], q[2], n[0], n[1], n[2], colOf(col), -1 - this.kind, 0.5); return this; }`

one corner with a facing of its own, for a shape the bench has no name for: three make a triangle

### `go(x, y, turn = 0, h = 0) { this.st.length = 0; if (x == null) this.m.copy(ID); else this.m.makeRotationY(turn`

stand at a spot on the floor (or at height h), turned; no arguments goes back to the building's own metres

### `stamp(key, make) { let s = stamps.get(key); if (!s) { s = new Prop(200); s.foot = this.foot; make(s); stamps.s`

a part made once and set down many times: a chair, a stool, a ball. `key` names it, its colours and level and all

### `put(s) {`

what another batch made, set down here. It was made at the origin and its shade is in it already

### `tube(pts, r, col, n = 6, loop) {`

a round bar bent through these points, closed into a loop if asked. `r` is one radius or one a point

### `sawn(pts, z0, z1, col, o = {}) {`

a shape sawn from a board: its outline [x, y] seen from the front, and how thick. A painted front if asked.

### `pic(x0, x1, y0, y1, z, cell, col = 0xffffff) { const c = colOf(col), R = ART[cell]; for (const [i, j] of [[0, `

a picture facing out of the front, and one lying flat. `spin` turns it a quarter one way, -1 the other

### `mould(x, y, loops, col) {`

A PICTURE FRAME, or any moulding round a rectangle: [half width, half height, z] from the outside in

## `store.js`

### `import { newBar, upgradeBar, giftPiece } from './sim.js?v=91';`

Run The Pub: where a bar is kept.

SIGNED IN, THE SERVER OWNS THE BAR. When a night ends the page files it: its number, its command log and
its checksum. The server plays the night again with the same sim and keeps its own bar, so cash, stars and
unlocks are never the page's word. Nothing is sent on a timer, a frame or a poll, and a filed night is
never sent again.

LOCAL FIRST. The bar and every unfiled night are in localStorage, so a guest can play, a dropped
connection loses nothing, and a refresh mid-night starts that same night again.

A PLAYED NIGHT IS NEVER DROPPED (the hub, 2026-12-01, after another game lost one). A night the server
will not take stays on this device, the bar plays on, and it is sent again the next time the page opens.

A GUEST'S BAR GOES WITH THEM ON SIGN IN. Into an account that never played, the unfiled nights are filed
one by one and the server plays each. A bar from before its nights were kept (an older save, or more nights
than a device keeps) is moved over once as a claim. An account that already has a bar keeps it.

THREE PUBS (the owner, 2026-12-03). A store is one slot. Slot 1 keeps the old keys, so a pub saved before
slots came is slot 1; slots 2 and 3 add `.s2` and `.s3`. Only slot 1 ever looks at the oldest save (v1).

BEFORE THE NIGHT (`pre`): what the player changed on the home screen (their look, the pub's name) is a list
of commands for the night not yet opened, kept here with that night's number so a refresh keeps it. The page
sends them at the start of the night, so they are in its log and the server plays them too.

THE NIGHT IN PROGRESS (`mid`) is on this device, and beside the account's pub too (`sendMid`, `takeMid`), so a night
finished on one phone is there on another before it is opened tomorrow.

THE DAILY GIFT (`gift`) is the server's to give: whether one is ready, and what this pub is owed, come with the pub (`sync`)
and with the answer to opening one (`openGift`). What is owed is kept here too, so a refresh with no signal still has it. The
page puts it in the night (`owed`), and it is owed until a filed night has banked it.

Every storage call is wrapped: private windows and blocked storage throw, and the game must still play.

### `function backup(b) {`

A BAR IS NEVER REPLACED WITHOUT A COPY (the owner, 2026-12-02: a refresh after signing in "started over").
Before a bar gives way to another, the furthest one this device has seen is kept here.

### `function takeMid(m, b) {`

THE NIGHT IN PROGRESS FROM THE ACCOUNT (the owner, 2026-12-13: a finished night follows you to another phone). The
server hands it back with the pub. It is taken when it is for this pub's night and further on than what this
device holds. The page plays it again like its own.

### `mid() { let m = null; try { m = JSON.parse(get(MK)); } catch (e) { m = null; } c`

THE NIGHT IN PROGRESS, so a refresh or a closed tab picks up where it was: the commands so far and the tick, for the
night this slot's bar is on. Kept on this device only. A change to the game's numbers keeps it: the page plays the
commands again under today's numbers, as the server will.

### `sendMid(leaving) {`

SEND THE NIGHT IN PROGRESS TO THE ACCOUNT, at rest: the night card came up, or the tab was hidden. Never on a
timer, and never the same one twice. Only when the account's pub is this one, with nothing waiting to be filed.
`leaving` asks the browser to finish the send after the page has gone, when it is small enough to be allowed.

### `gift() { const s = who(); return gift && s && gift.uid === s.userId ? { n: gift.`

the gifts, for the home: null when none are offered (a guest, no signal yet, a database without them). `n` opened so far,
`ready` when today's is not: said by the server, or by its own countdown once a day has turned with the page open. The
server still has the last word when one is opened.

### `if (never && !d.debug && d.kept && d.start && d.start.night === 1 && d.start.see`

The account has a pub nobody ever played (a signed-in visit made it, from another seed), and this device is in
its own first night or has just played it. The account starts from this device's pub, so that night is not lost.

### `function backup(b) {`

A BAR IS NEVER REPLACED WITHOUT A COPY (the owner, 2026-12-02: a refresh after signing in "started over").

### `function takeMid(m, b) {`

THE NIGHT IN PROGRESS FROM THE ACCOUNT (the owner, 2026-12-13: a finished night follows you to another phone).

### `function takeGift(g, b) {`

what the server says of the gifts. One that knows of fewer than this device does is an old answer, come late.

### `backup(d.bar); d.queue = []; d.bar = clean(r.body.bar); write(); return 'server';`

the account is somewhere else (another tab, another phone): its bar wins, and these nights are not its

### `has() { return !!get(K) || (!!OK && !!get(OK)); },`

is anything kept for this slot on this device (a guest's slot 1 always has a pub; 2 and 3 only once made)

### `mid() { let m = null; try { m = JSON.parse(get(MK)); } catch (e) { m = null; } const b = read().bar; return m `

THE NIGHT IN PROGRESS, so a refresh or a closed tab picks up where it was: the commands so far and the tick, for the
night this slot's bar is on.

### `midArrived() { const c = midCame; midCame = false; return c; },`

did the account just hand this device a night in progress (asked once: the page starts the night again on it)

### `sendMid(leaving) {`

SEND THE NIGHT IN PROGRESS TO THE ACCOUNT, at rest: the night card came up, or the tab was hidden.

### `gift() { const s = who(); return gift && s && gift.uid === s.userId ? { n: gift.n, ready: gift.ready || Date.n`

the gifts, for the home: null when none are offered (a guest, no signal yet, a database without them).

### `owed(banked, owned) {`

what this pub is owed and has not had, as commands for the night: the gifts sent to it in order, then the pieces the
account has that this pub does not. `banked` and `owned` are the night's own.

### `openGift() {`

open today's. 'opened' it is in `owed` now, 'already' somebody opened it (another phone), 'moved' the pub is not the
account's any more, 'offline' nothing was opened that we know of: asking again is safe.

### `if (d.queue.length && d.queue[0].no === sb.night) return drain(d);`

this account's own copy: send what is waiting, or take the server's, unless this device is further on

### `if (never && !d.debug && d.kept && d.start && d.start.night === 1 && d.start.seed !== sb.seed && (d.queue.leng`

The account has a pub nobody ever played (a signed-in visit made it, from another seed), and this device is in
its own first night or has just played it.

### `older() { const d = read(), m = furthest(d); return m && m !== d.bar && m.night > d.bar.night ? brief(m) : nul`

an earlier bar this phone still holds that is further on than the one in play: the menu offers it back

### `if (!who() || !d.uid) { backup(d.bar); d.bar = clean(c.mineBar); d.queue = []; d.kept = false; d.conflict = nu`

keep this device's: signed in, the account's bar is replaced with it (the server checks it against the
game's limits); a guest just plays it here

## `outdoors.js`

### `import { WOOD, PLAIN, CROSS, STONE } from './props.js?v=45';`

Run The Pub: what stands on the street and at the pub's front, made on the same bench as the furniture (`props.js`).

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations", and of the street before it:
"the scenery needs to have the exact same design treatment as the bar". `street.js` puts these in its own unlit
batches and `front.js` in its lit ones, so nothing here has a material. Each is built facing the road, around where
`p` stands. `w` is the batch for wood, `s` the one for iron and stone: out on the street they are the same. The side
that faces away from the road is left off: no camera is ever behind it.

### `export function car(c, lamps, color, o = {}) {`

A CAR, x forward, y up, z the side to the kerb. Its side is one outline with the arches cut out of it and the edge rolled
over, the cabin another. `lamps` is the batch for what is lit. `far` drives the other way, so its other side is made.

### `import { WOOD, PLAIN, CROSS, STONE } from './props.js?v=56';`

Run The Pub: what stands on the street and at the pub's front, made on the same bench as the furniture (`props.js`).

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations", and of the street before it:
"the scenery needs to have the exact same design treatment as the bar".

### `export function basket(s, h, snow) {`

a hanging basket: a coir bowl on three chains, a mound of leaf, flowers and trailing ivy. `h` is the bracket's height

### `for (let i = 0; i < n; i++) {`

a row of clumps that spill over the front, not one hedge: snow lies on them in winter, flowers stand on them the rest of the year

### `export function swan(s, out = 0.5) { s.as(PLAIN).bx(-0.04, 0.04, 0.28, 0.38, 0, 0.02, IRON, { r: 0, off: 'back`

a swan neck lamp over a sign: a rose on the wall, a bent arm and an enamel shade. The bulb is the caller's

### `export function lampPost(s, H = 3.3) {`

A STREET LAMP: a fluted foot, a post with a collar, a scrolled arm each side of a four sided lantern

### `export const lanternPanes = (H = 3.3) => [0, 1, 2, 3].map(i => { const P = (r, y, k) => [Math.cos(Q / 2 + (i +`

the lantern's glass: four faces for the lit batch, [corner, corner, corner, corner] each, from the lamp's own foot

### `export function awning(s, x0, x1, y, out, drop, c1, c2) {`

A SHOP'S AWNING, from its wall out over the pavement: stripes, a scalloped hem, a pole and an arm at each end

### `const cab = [[-1.42, 0.98], [-1.02, 1.4], [-0.86, 1.47], [0.42, 1.47], [0.6, 1.41], [1.2, 0.98]]; rolled(c, ca`

the cabin: glass in a painted frame. The roof and its pillars are the colour, the rest is dark glass with the sky on it

### `export function rolled(p, pts, h, r, col, low) {`

an outline pushed out to `h` each side with its edge rolled over by `r`: the near side, the skin over the top, no far side

## `sunlight.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the low sun, coming in.

In play you look down into a room with its front wall left out, so a low sun would light every plank the same. Here it
comes in the way it does in a real pub: through the shopfront. `front.js` says where the door and the panes are, and
every lit surface asks one question of the sun light the scene already has: does the line from here to the sun pass
through an opening? So the panes lie across the floor in gold, climb over the bar and the tables, light whoever walks
through them, stretch as the sun goes down and are gone by dark.

WHAT IT COSTS. No light, no shadow map and no picture. The question is a few multiplies in the shader every lit
material already runs (`patchSun` adds it to three.js's own light loop once, before any material is made), and a
strength of 0 skips it, so the home, the after hours room and a night after dark pay nothing for it. Three things are
drawn, one draw call each: the soft shade under everything that stands on the floor (all night), and the beams and the
dust in them (only while the sun is up).

Everything here is in metres outside the world's scaled group: X = x - 4, Z = 7 - y, and a height is times K.

### `const uSun = new Float32Array(4); // strength, what still reaches a spot no pane`

Shared by every material. They are typed arrays on purpose: three.js copies a vector or a list for each material but
hands a typed array on as it is, so one write here reaches them all.

### `const MAX_SHADE = 320;`

THE SHADE ON THE FLOOR. A flat piece lies under everyone and everything with legs: a soft dark round where it meets the
floor, all night, and in the sun a long shadow away from it. The long one is only drawn where the sun gets in, by the
same sum, so it never darkens a floor that is already in shade. `kind` 0 is the round, 1 the long one, 2 a straight run
(the foot of a wall or of the bar), dark along one edge. Out on the street 3 is the round and 4 the long one: nothing
stands between the sun and the pavement there, so trees and people throw theirs whole.

### `const MOTES = 150, beams = new THREE.Group(); beams.visible = false; scene.add(b`

THE BEAMS: a few thin sheets leaning in from every pane, brightest at the glass. They are laid out in the shader, so
they lean lower as the sun does.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the low sun, coming in.

In play you look down into a room with its front wall left out, so a low sun would light every plank the same.

### `float bx = p.x - uRoom.y;`

the bar stands in the way: past its east face, a spot whose line to the sun drops under the bar top is in its shade

### `let patched = false;`

once, before the first material is made: the first directional light (`sun` in render.js) goes through the openings

### `float up = max(0.0, dot(geometryNormal, viewMatrix[1].xyz));`

a sun this low skims a floor and hardly lights it, so what faces up is given more: the gold lies on the planks

### `vec2 c = position.xz * 2.0, p; vHow = aHow;`

aAt: x, z, half width, half depth (a long one: how tall it is). aHow: kind, how dark, which edge (a run), nothing

### `deep(on) { uTop[3] = on ? 1 : 0; },`

the dark between things (look.js DEEP) is the room's own: nothing else drawn with the same surfaces has it

### `run(x0, x1, y0, y1, edge, dark) { put((x0 + x1) / 2 - 4, 7 - (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, 2, d`

a dark run along the floor from [x0, y0] to [x1, y1]; `edge` is the side it is darkest on: 'e', 'w', 's', 'n'

### `lite() { plain = true; beams.visible = false; },`

only the room asks where the sun gets in. The pour's close-up, the portraits and the street view never do.

## `art.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the painted sheet. Every small picture on the furniture: a dartboard, a worn table top, the buttons on
a booth, a speaker's cloth, the poster. All painted in code in big pixels, on ONE sheet, so a painted face costs no
draw call: a shape in a shared mesh just looks at its own corner of the sheet (`Prop.bx` and `Prop.pic` in `props.js`).

`art(name, w, h, paint)` adds a picture, w by h pixels. A pixel is about a centimetre and a half in the room. Shades
of grey are for things whose colour comes from the shape (a table top at each level), and everything else is in its
own colours. Nothing here says a price or a score: a number a player reads is the game's. The sheet itself is painted
once, the first time a room is built.

### `export function lower(tex, half) { const t = sheet(tex); t.image.getContext('2d'`

pictures that came later, painted on a canvas half as tall as the sheet, go in the bottom half. Everything already standing
looks at the top, so nothing is built again.

### `const WIDE = 512, HIGH = 512, MINE = 256, cells = [];`

the top half is painted here. The bottom half is white until the pieces in `pieces2.js` arrive with their own pictures (`lower`)

### `r: (x, y, a, c, col) => { x = Math.round(x); y = Math.round(y); a = x + Math.round(a); c = y + Math.round(c); `

what touches the picture's edge runs two pixels past it, so a far off face does not pick up its neighbour

### `const seat = (b, worn) => { b.all('#d4d4d4'); b.disc(16, 16, 15, '#e4e4e4'); for (const [x, y] of [[1, 0], [0,`

a stool's round seat from above: a stitched ring, seams to the button, and a shine where it is sat on. Worn has a patch

### `{`

where each picture sits: tallest first in rows. The left edge of the sheet is white, for everything that is not painted.

### `export function sheet(tex) {`

the sheet. `tex` is `canvasTex`, so it is shrunk to the room's big pixels and short palette like every painted surface

### `export function lower(tex, half) { const t = sheet(tex); t.image.getContext('2d').drawImage(half, 0, MINE); t.`

pictures that came later, painted on a canvas half as tall as the sheet, go in the bottom half.

## `look.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the rendered look (the owner, 2026-12-02, of the 3D pour mark: "I want our game to have the
same rendered 3d look to it").

Everything shiny in the game reflects one small studio: a soft box overhead, a warm card on the right, a pink
neon wall on the left and an amber glow low behind. It is the same studio the brand mark was rendered in, so
chrome, lacquer, glass and beer catch the same pink and amber light in the room, up close and in the logo.

The studio is made once per renderer and turned into a prefiltered environment map. The shared materials are
here so the room, the close-up and the decor all read as one set. Drawing only.

### `let lite = /[?&]lite\b/.test(typeof location !== 'undefined' ? location.search :`

ONLY WHAT SHINES REFLECTS. The studio is given to metal, lacquer and glass one material at a time, never to the
whole scene, so the floor, the walls and the people (most of the screen) cost what they did before. `k` scales
the reflection: the room takes it softly, the close-up at full strength.
LITE (a phone that cannot keep up, or ?lite): no reflections and no clear coat anywhere, the look of before.

### `export function pixelSurface(mat, size = 14) {`

PIXEL SURFACES (the owner, 2026-12-07: "Yes pixel", of the room painted in big pixels to match the people).
Furniture is built from plain coloured boxes, so its pixels are painted in the shader: the surface is cut
into 7 cm squares in the room's own space, each a touch lighter or darker, in rows like boards, a few
steps of the same hue. The light, the shadows and the shine on top stay rendered.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: the rendered look (the owner, 2026-12-02, of the 3D pour mark: "I want our game to have the
same rendered 3d look to it").

Everything shiny in the game reflects one small studio: a soft box overhead, a warm card on the right, a pink
neon wall on the left and an amber glow low behind.

### `export function bare(m) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey `

the same material with no shine, for its shader to be made ahead (ready.js). `clone` leaves the shader's own changes behind, so they are handed over

### `export const fades = (m) => !!(m && (m.userData.shine || m.userData.relief));`

what changes when the shine goes: a surface that reflects, and one whose relief is worked out in its shader

### `export function asLite(f) { const was = lite; lite = true; try { return f(); } finally { lite = was; } }`

for as long as `f` runs a shader asked for is the plain one: the surfaces ask `isLite` as theirs is made

### `export function goLite(...roots) {`

turn lite on for good: every material already shining is stripped, and everything built after starts stripped

### `export function handleGeometry(segs = 28) {`

A TAP HANDLE: tapered, rounded at the top, with a gold band near the top and one at the collar. Height 1, foot at 0.

### `export function pixelSurface(mat, size = 14) {`

PIXEL SURFACES (the owner, 2026-12-07: "Yes pixel", of the room painted in big pixels to match the people).

### `float pxk = floor(-vMapUv.x - 0.5);`

furniture made on the bench (props.js): a u below 0 names the grain, and a painted face has none of its own

### `diffuseColor.rgb *= mix(pxt, 0.95, smoothstep(0.7, 1.6, max(fwidth(pxu.x), fwidth(pxu.y)) * 38.0));`

far off a square is smaller than a dot on the screen: let it settle into its middle tone, so it never crawls

## `bottles.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: real bottles, and the bottles your bar actually has.

The owner, 2026-12-03: "The bottles on the bar and around the scene don't look realistic at all. I want them
to look like real alcohol bottles and what is in stock should actually reflect what you have in stock."

SHAPES. Every bottle is turned from a profile the way a glassblower's would be: a square whiskey with short
shoulders, a round bourbon under red wax, a tall slim vodka, a hexagonal gin, a squat rum, a tequila that
tapers to a cork, a liqueur, a cognac decanter, a Bordeaux wine bottle under its foil and a heavy sparkling
bottle. Each has its glass, the liquid inside to its level, a label with its name and a cap.

STOCK. stockOf() reads the bar: what each open line pours tonight, the ingredients its recipes use, and
everything else you have stocked. The open bottle of each sits where it is poured (the shot well, the
speed rail, the cocktail station, the top shelf, the wine fridge) and goes down as you pour it; the full
spares stand on the back bar. A new pub has one whiskey. Its shelves fill as you stock them.

Drawing only: the levels come from the sim's count of what was poured tonight (S.used).

### `export function stockOf(cfg, map, built, layout, used) {`

What the bar has, tonight: { key: { name, color, style, where, at, used } }. `where` is the station the open
bottle stands at (null when it is only stocked), `at` its line's y.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: real bottles, and the bottles your bar actually has.

The owner, 2026-12-03: "The bottles on the bar and around the scene don't look realistic at all.

### `export const STYLES = {`

a profile is [radius, height] from the base up, for a bottle one unit tall; `seg` is how many sides it
is turned with (4 is square, 6 is hexagonal), `top` is where the glass ends and the cap begins, `body` is
where the shoulder starts (the liquid's full line), `cap` is [radius, height, colour], `h` its real height

### `const SAME = { shot: 'whiskey', tequila: 'tequila', bourbon: 'bourbon', rye: 'rye', prosecco: 'bubbly' };`

a drink or an ingredient's bottle: its shape, and the stock key it shares (the bourbon on the rocks and the
bourbon in an Old Fashioned are one bottle)

### `const geoCache = new Map(), LOW = 11;`

`low` is for the room: a bottle there is a dozen dots tall, and twelve sides look as round as twenty four. The pour is up
close and keeps them all.

### `function parts(style, low) {`

the glass, the liquid at a level (0 to 1 of the body), the cap, and the label, for one style, one unit tall

### `const [l0, l1] = s.label, rAt = s.p.find(q => q[1] >= (l0 + l1) / 2)[0];`

the label: a flat panel on a square or six sided bottle, a curved band on a round one, facing +x

### `function drawLabel(g, x, y, w, h, b) {`

the label art: a name on the style's label colours, with a band and a rule, drawn into one cell

### `function pushGeo(acc, geo, m, col, cell) {`

push one geometry's triangles, placed by a matrix, into merged arrays with a colour (and the label's cell)

### `const paints = new Map();`

what they are made of. Every bottle that stands alone shares one lot: the pour keeps thirty of them

### `export function createBottleSet(env, low, one) {`

A set of bottles drawn as four meshes (glass, liquid, caps, labels), whatever how many there are.
set(list) takes [{ style, name, color, red, level, x, y, z, yaw, s }] in world units and rebuilds.

### `export function oneBottle(env) {`

One bottle as its own group, for the pour view: the same glass, liquid, cap and label, with its own
small label, so it can tip. Its base sits at y 0.

## `sound.js`

### `const KEY = 'rtbar.mute';`

Run The Pub: the sound, made in the browser. No audio files.

Web Audio only, started on the first tap (browsers block sound before a
gesture). Everything is synthesized: the pour is filtered noise, a serve
is two glass pings, the register rings, the last call bell, the kitchen's
bell, a crowd murmur that rises with the room, and a little bar band from
the jukebox once it is bought. Mute lives in the menu and is remembered on
the device.

This file imports nothing from the game; main.js tells it what happened.

## `render.js`

## `main.js`

### `let ward = null, wardComing = null, rackIn = null, homeRack = null, wardSlow = f`

THE WARDROBE (wardrobe.js), after the room's own pieces when both are wanted at once. It is asked for a little after the pub is up, with its first rack's pictures, so Look opens on them. The shop has the same one.

## `room.js`

## `street.js`

### `const gate = parkGate(map.w); {`

THE PARK ACROSS THE ROAD fills the bottom of a phone's home, so it has a shape there: a path in from the kerb between two of the trees, and a
bench beside it. In winter the path is swept, the snow lies in drifts along it and somebody has walked across. In autumn the leaves lie where they fell.

## `front.js`

## `people.js`

### `const SEASONAL = {`

AND THEY DRESS FOR THE SEASON (the owner, 2026-12-29). What is above is what they wear in spring. Summer, autumn and winter each say [the shirt, the trousers,
what else is not the same]. The hair, the face and the one thing you know them by stay: Earl's red, Big Al's cap and his orange, Sully's yellow.

### `const dressed = new Map();`

what a regular wears in a season: `wear` as CONFIG.regulars has it, changed. The same object every time it is asked, so nothing is made in the middle of a night

## `pieces.js`

### `{ const lay = (x, z0, z1, h, c) => B.quad([-x, h - 0.004, z1], [x, h - 0.004, z1`

THE THROW LINE, on the floor at a real one's distance: a rubber mat to stand on, and the line across it. It falls a hair toward the room, so it
is kept on the east wall too, where only what faces in is drawn (`facing`)

## `figure.js`

## `props.js`

## `store.js`

## `outdoors.js`

## `sunlight.js`

## `art.js`

## `look.js`

## `bottles.js`

## `sound.js`

## `config.js` (more)

### `wardrobe: {`

WHAT THE WARDROBE SHOP SELLS (the owner, 2026-12-29: "Let's do all of them"). Four prices, the `WEAR` at the top of this file. `i` is the number of
the shape in figure.js. `hat` marks a hat (it is the `hair` part, so a haircut takes it off) and `coat` what goes under Coats. What the regulars
are known by is not for sale: the braces, the pearls, the trucker's cap, the red flower, the great afro.

## `liquid.js`

THE LOOK OF A DRINK. Before this the drink was one coloured shape cut flat by a plane, with a second for the head and a flat disc on top. Now one shape is drawn once
and its shader does the rest, from what is known at each spot: how far up it is, how far round, how square on to you.

### The surface

`rise(q)` is the whole shape of it, shared by the disc and by the side of the drink so they always meet. A tilt (the slosh), a bob (up in the middle, down at the
glass), small rings running out from the stream, and the hole the stream makes with a collar round it. The slosh and the bob are weights on springs, worked out
exactly for any length of frame, so a phone at 20 frames a second sees the same rocking as one at 60. Water rings for about a second, a syrup hardly at all.

It must never make the green rings a guess. The tilt and the bob add up to nothing over the whole surface, and at the glass the two together are held to `WALL`
(0.009, where a pint's rings are drawn about 0.06 tall and its band is about 0.15). Close to a line the kicks are halved.

The rings on a wine glass and a shot were as tall as what was in them. They are drawn at about a third of that there (`THIN_RINGS` in `pov.js`), in the same places.

### The head

Beaten up by the stream, by how far it falls: the first of a pour is the hardest and makes the most. Let go, and it thins to what that beer keeps, over its own time.
Real foam sinks at the top as well. Here only its underside moves: the top of the head is what the game grades, so it stays put. Its bubbles are cells of two sizes
painted in the shader, bigger where it has had time to settle. There is a little lace on the glass above it.

### The bubbles

One flat dot each, turned to you, all in one call. A lager's come off the same few points in the glass every time and swell and speed up as they climb. Prosecco has
three points, finer and faster. A mixer's sit on the glass and on the ice, grow, and let go when they like, a lot at first and then fewer. A stout's go down the glass
while the drink clears from the bottom (the cascade, mostly paint, with small dots over it). Wine and spirits have only the air the stream drags under. The drink is
drawn solid to the depth buffer, so a bubble gives the depth of the glass in front of it and fades by how much drink is in between.

### Mixing

Drinks mix the way they do: each part takes its share of the light away, so the colours are multiplied and not averaged. That is why a rum and cola is brown now and was
orange. The colour going in curls down through what is there, and a syrup lies on the bottom for a couple of seconds.

### The stream

One tube laid along its fall in the shader. It thins as it speeds up (the same drink passes every point, so faster is thinner), and it beads at both ends: the front
as it first runs down, the tail when you let go. Then a few drops off the tap. A bottle is on its way up already, so it leaves one.

### In the room

Every glass in the room is one mesh, and how full a glass was used to be how tall it was drawn. `roomGlass` stretches it back and lowers the drink in it instead. It costs
no draw call. It comes with the pour, so it is put on when its shader is ready and no glass is out.

## `relief.js` (relief and light)

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: relief. What a surface feels like, worked out from its own painting: which way every dot of it leans, how dull it
is and how deep it lies. And the floor's own shade and wear, worked out from what stands on it. (WHY.md)

### `export function reliefOf(can, deep = 1) {`

A PAINTING'S RELIEF: r and g lean, b is how dull, a is how deep. A thin dark line (mortar, a joint, a nail) is a groove, what lies
between is a little rounded, and the paint's own light and dark is a fine grain on top.

### `near(L, A, Math.max); near(A, B, Math.min);`

the picture with its thin dark lines closed up: the lightest near by, then the darkest of those

### `const E = blur(G.slice(), w, h, 1, true)`

a line one dot wide would glitter as the light catches it: its edges are eased first

### `export function reliefed(mat, tex, ground) {`

A FLOOR OR A WALL WITH ITS RELIEF. `ground` is the floor's shade and wear, null for a floor on its own. With none it is a wall, dark where it meets the floor and in its corners.
LITE keeps the shade and drops the rest.

### `export function createGround() {`

THE FLOOR'S SHADE AND WEAR, one small picture for the whole floor: r is the light left under and beside what stands there, g how much it
is walked on. It is worked out again when something moves, and eases over.

How it got here. The owner sent a video of rendering terms (normal mapping, roughness maps, occlusion and the rest) and said "I'd like to use them", then
"Go let's build it" (2026-12-24). The room is still painted in big pixels. The relief is worked out from the same painting BEFORE it is shrunk, so the light
runs along finer edges than the paint does. One picture holds the lean, the dullness and the depth, so it is one read in the shader and one small picture a
floor or a wall: 256 by 256 for a floor, 256 by 128 for a wall. A line one dot wide glitters as the light catches it, so its edges are eased.

What it mended without being asked: every lamp used to lie on the floor as a white ball. A smooth floor shows a lamp that way. Boards do not.

### `function set(wide, K, geos, walks, calm) {`

The shade is the real outline of what stands there, a cell of 8 cm at a time, in three layers: what touches the floor is dark close in, a seat is softer and
a table top softest and widest. A side that comes down to the floor is a line on it. Wear is counted along the ways people walk (the door, the bar, every seat,
the lane behind the bar), so a new table wears a new path. It is worked out only when something moves, and eases over in half a second.
A true occlusion pass was not built: it draws the scene's depth again for every frame, and this already puts everything on the floor.

## `halo.js` (relief and light)

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: glow and haze. Every soft light in the room, in one draw call, whatever the pub has lit.

A glow is still made with `glow()` where the lamp is made. This finds them, takes them off the camera and draws them all at once. (WHY.md)

A glow is still made with `glow()`, or `spill()` for one that lies on a wall. Each was a sprite and a draw call. `gather` finds them after anything is built,
takes them off the camera (layer 9) and draws the lot as one set of flat pieces, so a new lamp or sign costs nothing. The street's lamps are their own points.
A glow here is steady. A pulse means "tap me" and belongs to the page.

REAL BLOOM WAS TRIED ON PAPER AND LEFT OUT. A blurred copy of the bright parts was laid over a finished picture of the room on a wide screen: next to the glows
it could hardly be told apart, and it would cost a second full picture a frame and the smooth edges. So phones and computers get the same.

THE HAZE is a cone of lit air under each lamp, thicker late and thickest on an act night. Three wide sheets of drifting smoke over the whole room were built and cut:
faint enough to read through they could not be seen, and each one is painted over the whole screen of a phone. The shafts of the low sun are `sunlight.js`.

## `look.js` (relief and light)

### `export function backlit(mat, k, y0, y1) {`

LIGHT THROUGH A THING: beer in a glass, whiskey in a bottle, a lampshade over its bulb. Its own colour, brighter toward the foot (`y0` to `y1`, in the shape's own
metres) and where it is thickest. What has no colour of its own hardly glows.

### `const CUT = (k) => ``

the bench's things in relief: each board leans its own way and has an edge, cloth is woven, stone is chipped, and a painted face is cut as it is painted. (WHY.md)

### `const DEEP = ``

AND THE DARK BETWEEN THINGS: under the bar's lip, along the foot of whatever stands, and deep in the back shelf. In the room only (\`uTop.w\`)

### `const DENTS = (k) => ``

a varnished top is old: it has sunk a little here and there, and wet glasses have stood on it

### `export function prints(mat) {`

Polished metal has been touched: it is duller in soft blotches, so a rail shines here and not there.

### `mat.userData.old`, `mat.userData.cut`

`old` is how dented and ringed a varnished top is: all of it on the first bar top and less with each level (`room.js`). `cut` is how deep the boards are cut: a painted
shopfront is planed, so its boards hardly show.

## `figure.js` (relief and light)

### `export const RIM = new Float32Array([0.12]);`

how strong the warm edge on people is (figure.js). One number everybody shares: more of it the darker the room

## `pov.js` (relief and light)

### `function boarded(mat) {`

The bar top in the pour was one plain brown. Up close it is boards now, with grain in big pixels, rings where glasses stood and the shade of the mat and the
tray. It is worked out in the shader, so there is no picture to make as you step up to a tap.

### `function throwLight() {`

The pool swings with the slosh (`liquid.js`) and hurries while you pour.

Caustics: the light that comes through a glass lands on the counter as a soft pool, brightest a little way out, with slow ripples in it. The back bar's lamps are behind the drink, so
it falls toward you, where it can be seen. It has the drink's colour and grows with the pour. A dark stout lets little of it through.

It was drawn at first as a real one is, a web that draws to a point and opens again. With its bright rims that read as a bow tie lying on the bar. So nothing in it has an edge now: across, along and
at the glass it only fades, and the ripples are smooth waves. Sharp creases in a soft pool look like flames.

## `sim.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `moan_stools: ['These stools are hard on the back.', 'My stool wobbled all night.`

what a guest says on the way out about the weakest thing in the pub (`grumble`): a hint, never an order

### `const olds = new WeakMap();`

the numbers of those rules: today's, with what was different then put back (`CONFIG.before`)

### `export function upgradeBar(bar, cfg) {`

An older bar gains what a newer one has, so a saved bar always loads.

### `if (b.adOut === undefined) b.adOut = null;`

the ad that is out, and the list the hiring agent brings for it in the morning

### `if (!b.chap || typeof b.chap !== 'object') b.chap = { n: chapterByBuilt(cfg, b.b`

the story arrived after the first bars were saved: an older bar keeps the chapter it had earned

### `{ const g = b.gift && typeof b.gift === 'object' ? b.gift : {}, int = (v, top) =`

the daily gifts: the number of the last one banked here, and the happy hours on the house still to use

### `export function giftOf(cfg, chapter, n, have) {`

gift number `n` (1 is the first ever) for a pub in this chapter, and an account that has these pieces already

### `export const usualUp = (p) => !!p && !!p.who && p.knows && p.state === 'want' &&`

they know you, and they are waiting on the usual: no order to take, and one tap fetches it (`use` 'u')

### `function befriend(S, ctx, p) {`

A VISIT IS OVER, and it went as it went: up to three points, once a visit, and never any taken away

### `export function coastersFor(cfg, have, flags) { return coasterList(cfg).filter(c`

the ones this pub can collect: a rare one only when it is in hand, or the story has opened it

### `if (ctx.rules > 1) { ctx.places = placesOf(map, cfg, ctx.built); ctx.fun = funSp`

counter service: where they order, where they can take a drink, and the way there round the furniture

### `export function earlyOf(cfg, night) { return (cfg.early || [])[night - 1] || { c`

THE FIRST NIGHTS run smaller and shorter (`config.js` `early`): what this night is times, all 1 once past them

### `export function menuOf(cfg, layout) { return { ...cfg.menu.start, ...(layout.men`

THE MENU: what each line pours (the start, changed by the bar), and whether a line is open yet

### `export function recipeOf(cfg, D) {`

a drink poured in two holds: the spirit, then the rest (a mixed drink, a cocktail)

### `export function nextIng(cfg, D, parts) { const rec = recipeOf(cfg, D); if (!rec)`

the recipe's next ingredient that is not in the glass yet, or null when they all are

### `export function pourRate(cfg, D, ing) { return D.recipe ? cfg.ingredients[ing].r`

how much of the glass a hold pours each second: a recipe's ingredient, or the drink's own pour

### `export function wellOf(ctx, g) {`

everything on hand at a recipe station: each ingredient its drinks take, in the order they come up

### `export function traySize(cfg, built) { let n = cfg.player.tray; for (const id in`

THE TRAY: how many drinks it carries, with the bigger trays bought (config `economy.upgrades`, `tray`)

### `const STEM = { rocks: 'rocks', tall: 'tall', mug: 'mug', martini: 'stem', coupe:`

GLASSWARE (config `glasses`): the rack a drink goes out from, and how many a rack holds

### `export function glassSpace(cfg, layout) { let n = cfg.glasses.buy.space; for (co`

how many sets of each glass the shelves hold: more with every room you expand into

### `function tidyAct(cfg, a) {`

THE HOUSE ACT (`CONFIG.acts`): { id: who, st: { talent, charm }, wage, days: [0 to 6], n: nights played, photo }

### `export function actPlace(cfg, layout, kind) {`

is what this kind of act needs in the pub: the piano or the stage, and for a band the seats?

### `export const actNeeds = (cfg, kind, info) => { const k = cfg.acts.kinds[kind]; r`

the same as a checklist, for the page: the place, the chapter and the seats this kind of act asks for

### `export function actOff(cfg, act, layout, day, event) {`

why the house act is not on, on a night with this day and event, or null when they play

### `export function actsFor(cfg, seed, ad, k, layout, not, chapter) {`

the acts an ad brings: only ones this pub has a place for and is far enough along for, and nobody twice

### `export function crewStats(cfg, crew, role) { const c = crew && crew[role], out =`

RECRUITING: a hire's ratings, and what a rating does. An average hire (no ratings saved) rates mid on everything.

### `export function needsOf(cfg, u, info) {`

the checklist an unlock asks for: each line, and whether the bar has it

### `export function bigNightOn(cfg, info, night) {`

the big night on a given night, if any: one a week from Chapter 2, in bigOrder

### `export function tri(x) { const f = x - Math.floor(x); return f < 0.5 ? f * 2 : 2`

a triangle wave, 0 to 1 and back, one cycle per unit: the fight meter and the wobble use it

### `export function chapterByBuilt(cfg, built) {`

The chapter by what is built: the rule before the story. Only an older saved bar uses it, once.

### `export const levelOf = (chap) => chap.n + (chap.season || 0);`

THE STORY'S CLOCK. The level sets how hard the asks are: the chapter, plus a step for every season after the last.

### `export function nextChapter(cfg, chap) {`

what the next chapter (or season) needs: the room, the cheers, the nights. null at none.

### `export function rentOf(cfg, bar) { return cfg.rent.base + cfg.rent.perChapter *`

RENT: what Mrs. Petrakis takes each week, and whether tonight is the night

### `export function asksFor(cfg, bar) {`

THE ASKS: two a night, drawn from the open ones by the night's own seed, so a replay draws the same two.

### `const once = ids.find(id => C[id].once && bar.seen[id] === undefined && !bar.fla`

something that comes once, on the first morning with nothing else to tell

### `function itemMul(ctx, key) { let m = 1; const had = {}; for (const it of ctx.lay`

what the pieces in the room do for everyone (`patience` on an item): once each, however many there are

### `if (bar.rules > 1) {`

THE LIVING BAR: who stands at each place to order, who is at each thing to do, and what your staff are on

### `const ck = bar.hires.cook ? crewStats(cfg, bar.crew, 'cook') : null;`

the cook has no body: their speed cooks faster, their skill earns a better tip on the food

### `S.used = {};`

what was poured from each bottle tonight (a drink, or a recipe's ingredients): the bottles on the bar go down by it

### `S.asks = asksFor(cfg, bar); S.card = cardFor(cfg, bar); S.picked = null; S.said`

THE STORY: tonight's two asks, the morning's card (shown once you lock up), and what this morning's choice did to tonight

### `S.regs = { ...bar.regs }; S.met = []; S.coasters = bar.coasters.slice(); S.newCo`

THE REGULARS' points and the coasters so far, and what tonight adds to them

### `const info = unlockInfo(cfg, bar.night - 1, bar.built, bar.hires, bar.layout);`

THE WEEK: the day, and the night's event (a big night, or what was booked)

### `{ const e = S.event && cfg.events[S.event]; if (e && e.act && !actPlace(cfg, bar`

an act booked for a piano, a stage or a room of seats that has gone since: the booking is off, and the money comes back

### `if (EV && EV.waves && EV.waves.some(w => w.kind === 'bach')) {`

a big party has a reservation: their table is held until they walk in

### `for (const role of Object.keys(cfg.hires)) if (S.hires[role]) clockIn(S, cfg, ro`

the hires who work tonight: the server on the tables, the bartender on the stools; the cook has no body here

### `S.act = bar.act ? JSON.parse(JSON.stringify(bar.act)) : null; S.actOut = null; S`

THE ENTERTAINMENT: the house act, the list June brings for one, and who plays tonight

### `const a = cfg.arrive;`

THE ARRIVALS. Drawn once, up front, so the door list never moves with what the player does.

### `const prof = vibeProfile(cfg, bar.built, bar.layout);`

the room's vibe shifts the crowd: more regulars in a dive, more of the party crowd in a party spot

### `const due = dueOn(cfg, bar.night, S.regs);`

the regulars whose day it is are among the regulars who come, and they always come. A friend is one more.

### `for (const kind in cfg.vibes.walkIn) { const w = cfg.vibes.walkIn[kind]; waves.p`

and some only walk in when the room calls them: fans to a sports bar, couples to a lounge

### `if (T.walkIn) for (const kind in T.walkIn) waves.push({ kind, n: T.walkIn[kind],`

a morning's choice can send people tonight: a fixed count, through the evening

### `export function pieceLevel(layout, id) { return Math.max(1, ((layout && layout.l`

LEVELS (`config.js` `upgrade`): what a piece is at, what the next one costs, and what all of them are worth

### `export function levelBlock(cfg, layout, built, chapter, id) {`

why the next level cannot be bought yet, or null when it can (cash aside)

### `if (x > c.x0 - m && x < c.x1 + m && y > c.y0 - m) return false;`

the counter runs to the back wall: the only way round it is past its south end

### `if (canStand(map, nx, ny)) { P.x = nx; P.y = ny; }`

straight on if the way is clear, else slide along whatever is in the way

### `function findSeats(S, ctx, n, kind) {`

A group of n wants a whole table to itself; a single takes a stool first.

### `const out = [], kept = []; for (const a of S.arrivals) if (a.who) kept.push(cfgS`

people leave a regular's stool for them while they are still due and there is another seat

### `function ownSeat(S, ctx, who, pal) {`

a regular's own stool, when the pub has it and it is free and clean; a friend sits beside whoever brought them

### `if (idx.length < n && kind !== 'bach') { joinLine(S, ctx, kind, n, who, pal, cas`

no room for all of them: they wait at the door. The booked party is the one that sits as it can.

### `if (S.line.length >= D.lineMax && !who && !pal && !cast) { S.turned += n; fx(S,`

a regular and the friend they bring are never turned away at the door: they wait, however long the line

### `const own = ownSeat(S, ctx, e.who, e.pal), idx = own >= 0 ? [own] : e.cast && ca`

first in the line that fits: a pair is not kept out by the four ahead of them

### `if (who) {`

ONE OF THE REGULARS: their name, their look, and what they call the usual tonight. With a heart they know you.

### `const own = S.rules > 2, like = (d) => { const l = ctx.cfg.drinks[d].likes; retu`

which line, then which drink on it: each crowd leans toward what it likes

### `const pull = (d) => own ? like(d) * priceMood(S, ctx.cfg, p.kind, d).orders * (S`

what its price and being the special do to it (rules 3), and what they do to a whole kind of drink

### `export function drinkFamilies(ctx) {`

the kinds of drink on tonight, in line order, each with its drinks (taps first, so a crowd with no lean orders beer)

### `const tbl = ctx.seats[p.seat].table;`

A TABLE ORDERS ITS ROUND TOGETHER: whoever there is nearly done drinks up and orders with you

### `p.pat = p.patMax * priceMood(S, ctx.cfg, p.kind, p.want).patience;`

at a cheap price they wait longer for it; at a dear one they want it fast

### `p.taken = p.kind === 'regular' && (p.want === p.lastDrink || (!!p.knows && p.wan`

a regular who knows you needs no visit for the usual, not even for the first one

### `return p.drinks + (p.purse || 0) < p.plan;`

the purse: a dear drink uses up more of the night's plan, a cheap one less

### `const done = S.moaned || [], pool = [];`

the lowest pieces they met, the ones they sat at counted twice; never the same subject twice in a night

### `function tipMore(S, ctx, p, c, st) { const V = S.staff.find(o => o.job === 'door`

a greeting at the door is worth a little on every tip, and the critic pays for what was in the glass

### `export function priceGroup(cfg, d) { const D = cfg.drinks[d]; return !D || D.kin`

TONIGHT'S PRICES: the group a drink is priced with, and the level that group is set to

### `export function markRange(cfg, d) { const D = cfg.drinks[d], R = cfg.prices.rang`

how far a price can go, in dollars, never below what it costs to pour and `over` more

### `function pricey(cfg, built, layout) { const on = onMenu(cfg, built, layout).conc`

how much more than listed the whole menu is, as a share: word gets round

### `function felt(S, cfg, p, d) { const m = priceMood(S, cfg, p.kind, d); p.priceSta`

what they thought of the price, on their way to a rating. The dearest thing they had is what they remember

### `function platePrice(S, cfg, p, d) { if (!(S.rules > 2)) return [cfg.drinks[d].pr`

a plate, its price and what is tipped on: on the old rules it was the listed price whatever the setting said

### `function payTab(S, ctx, p) {`

someone who storms out, is thrown out or is caught in a brawl pays what they owe at once, and no tip

### `export function standAt(ctx, p) {`

where you stand to serve them, or null while they are on their feet and away

### `function letPlace(S, p) { if (p.place >= 0) { if (S.places[p.place] === p.id) S.`

they give up the place or the spot they had, and whoever they were ordering for is let go

### `function comeIn(S, ctx, got) {`

a party through the door: each to their seat, and one of them straight to the bar for all of it

### `function pickFun(S, ctx, p) {`

WITH A DRINK IN HAND: off to something to do, if there is a free spot for them, else to their seat

### `const party = (S, ctx, p) => { const t = p.place < 0 && p.seat >= 0 && ctx.seats`

the same for one visit: at a table with table service, everybody there whose order is in

### `function canGive(S, ctx, P, p) {`

is there something on the tray to walk over now: all of it, or as much as the tray holds

### `function giveUp(S, ctx, p) {`

a guest who has waited too long goes, and so does everybody they were ordering for

### `function stepGuest(S, ctx, p) {`

one tick of a guest. False for what the older rules still do for everyone (trouble, the ride home, the way out)

### `if (p.state !== 'want' || !p.taken || canGive(S, ctx, S.player, p)) return at;`

their order is in and it is not in your hand: to where it is poured, or to the kitchen for a plate

### `if (task.k === 'u') { if (!usualUp(p) || p.seat < 0) return null; if (bestOf(S.p`

THE USUAL, in one tap: straight to them when it is on the tray, else to where it is poured

### `S.streak = grade === 'perfect' ? S.streak + 1 : 0;`

the tip this drink will earn: its grade, and the streak of perfect pours behind it

### `const g = P.glass || null; P.glass = null;`

it goes out in the clean glass taken from its rack when the pour began

### `if ((grade === 'spilled' || short) && !full) { P.after = { id: t.id, at: from };`

one that ran over or came up short stays with you: pour again, and the best one goes

### `const inHand = (S, ctx, p) => S.staff.some(V => V.claimed.includes(p.id) && (V.p`

a hire has it poured, or is pouring it: it is on its way and nobody should make another

### `function takeOver(S, p) {`

"I have this one": whoever had them down for a visit crosses them off, with the glasses they had not started on

### `const T = P.task, on = T && can.find(x => x[1].k === T.k && x[1].id === T.id && (`

on your way to somebody already: it stays them. The nearer of two who have waited as long goes first, and the tap for one can be by the seat of the other. So each step toward
one made the other the nearer, and the goal line went back and forth between the two, every tick, for as long as 17 seconds. Whoever follows it stood still (2027-01-01: in 75 of 320 ordinary nights
of the auto-player, and it lost a guest his drink on a slow CI machine)

### `function meet(S, ctx, id) {`

one tap on a guest is whatever comes next with them: take the order, go and pour it, hand it over

A hello to somebody who leaves it to you hands them nothing, whatever is on your tray. Until you pick, their `want` is the best fit on the menu, so a glass carried for somebody else
used to be given to them in the same tick, and was their answer before you had been asked (2027-01-01, found on a slow CI machine). Nobody else's hello at their table does it either.

### `function nextQueued(S, ctx) {`

what was tapped to do next (`then`): start on the first that can still be done, once the hands are free

### `if (bestOf(P.tray, p.want) >= 0) {`

it was on the tray when you set off, or it is now: hand it over. Else you are at the tap: pour it.

### `const sloppy = STAGE_N[stageOf(cfg, p.buzz)] >= STAGE_N.sloppy;`

the tray already holds it (or a water for a sloppy one): hand it straight over

what to hand over: their drink if they are not sloppy, else a water if there is one, else their drink

### `const plate = p.fired ? bestOf(P.tray, p.fired) : P.tray.findIndex(c => isFood(c`

a sloppy patron gets food if it is on the tray (it sells and it sobers), else a water

### `const mood = felt(S, cfg, p, c.d); p.purse = (p.purse || 0) + mood.rounds;`

what they thought of the price: a dear drink costs a little of their rating, a cheap one earns a little

### `export function dirty(S, ctx, i) {`

does this seat want a visit: somebody left it messy, or the glasses are piling up on a table still in use

### `const tbl = ctx.seats[i].table, gs = [];`

a table is cleared in one go: every messy seat at it, for the one trip

### `function letGo(P) { if (P.glass) { P.dirty.push(P.glass); P.glass = null; } }`

stepping away from a pour half made: its glass goes in with the empties

### `function collect(S, ctx, V, i) {`

empties picked up at a seat (and the rest of its table) while you are there, as your free hand allows

### `export function glassesOut(S, g) {`

where the empties are: a rack's glasses in your hands, on the tray, in the bin or the washer, or on a seat

### `function planBus(S, ctx, V) {`

plan a bussing run for a hire: the messy seats they work, nearest first, as the tray allows, then the washer

### `function planGlass(S, ctx, V, only) {`

the barback's glass run: put up a clean rack, start the washer, or pick up the empties on the seats

### `const runsTo = (ctx, V, p) => covers(ctx, V, p) || V.job === 'buss' && p.seat >=`

a plate for a table is run out by whoever has the tables, or by whoever is bussing

### `if (!buss && round(p => !covers(ctx, V, p) && !mine(p) && S.tick - p.since > G.y`

their own part is quiet: whoever has waited at the bar, or in another hire's seats

### `for (const p of S.patrons) if (p.state === 'want' && !p.taken && covers(ctx, V,`

they take the orders in their part of the bar the moment they look up

### `else if (planBus(S, ctx, V) || planGlass(S, ctx, V, true)) return;`

nothing to pour: clear the seats, fetch the empties and work the washer

### `else if (round(p => p.seat >= 0 && S.staff.some(o => o !== V && covers(ctx, o, p`

their own part is quiet: a hand for another hire who is behind (never your seats: you may be pouring for them)

### `const st = map.stations.pass;`

at the pass: the plates that are up for their guests, and every order not yet fired

### `const g = glassFor(cfg, cfg.drinks[j.d]);`

no clean glass for it: a trip to the washer first, and if there is still none, the round is off

### `V.pour = { d: j.d, g, t: pourTime(cfg, j.d, { speed: pourOf(ctx, V) }) };`

skill pours: how fast a drink is made is the hire's skill, how fast they walk is their speed

### `function walkOut(S, ctx, p, line) {`

out the door, in a cab if they need one: trouble never ends in a drunk drive home

### `if (!S.patrons.some(q => q !== p && q.seat >= 0)) {`

nobody else in the bar: there is nobody to brawl with (the owner, 2026-12-03). They grumble and walk out.

### `function stepSecurity(S, ctx, V) {`

Security: stands by the door; when trouble starts, walks over and walks them out

### `function clockIn(S, cfg, role) {`

a hire starts work: their wage is owed tonight, and if the job has a body it is on the floor

### `export function canHire(S, cfg, role) {`

a role you can hire for now: not on staff, its chapter reached, what it needs built, its checklist met

### `export const agentIn = (S) => S.phase === 'open' && !!S.applicants && !!S.applic`

the hiring agent is in with a list: nothing opens until you have hired or sent them off

### `export function ownsWear(S, cfg, part, id) {`

your look: a part of the wardrobe is yours if it is free, a feat handed it to you, or you bought it

### `export const finishOk = (def, f) => !!(def && def.styles && Object.prototype.has`

FINISHES (`styles` on an item): a piece with none of its own, or one this page does not know, wears the first

### `function wearFin(L, def, it, back, fin) { const f = fin != null ? fin : back >=`

a piece on its way into the room: from the back room in what it wore, or in the finish picked for it

### `if (a === 'wide2' && L.patio) { const edge = buildMap(L).w; for (const it of L.i`

the patio sits past the east wall, so when that wall moves the patio and what stands on it move with it

### `if (levelBlock(cfg, L, S.built, S.chapter, a)) return false;`

one level of one piece: paid for, and the piece in the room is a new one (`fx` 'leveled')

### `const it = L.items.find(o => o.uid === a), def = it && cfg.items[it.id];`

put a piece away: it leaves the room and stays yours. What comes one to a pub, and the photos of your acts.

### `const it = L.items.find(o => o.uid === a), n = cleanName(b); if (!it || !cfg.ite`

what the dog is called: cleaned as the pub's own name is. Nothing left after that, and it has no name

### `function claim(S, ctx, id) {`

a tap on a guest is "I have this one". False, and a word over their head, when a hire has it poured already

### `if (S.phase === 'done' || S.fight) return false;`

the keys: a direction held, or none. Steering drops a pour and any walk that was under way.

### `const pours = last && last.k === 'u' && !(usualUp(patronById(S, last.id)) && bes`

on the way to pour a usual is on the way to a station, like any other

### `if (!P.stage && g && !P.glass && S.clean[g] <= 0) return false;`

a drink needs a clean glass: none left in its rack and the pour does not start

### `let ing = null;`

a recipe pours the ingredient picked (with none named, the recipe's next one)

### `case 'line': {`

pick another drink at the station you stand at: the next tap, the other bottle, the other recipe

### `case 'job': {`

THE CREW STRIP: put a hire on a job, any time. Whatever they had promised and not poured is anybody's again

### `if (was && !tableService(S)) for (const p of S.patrons) if (p.state === 'want' &`

the last one off Tables: whoever was asking from a chair goes up to the bar with it

### `case 'bell': {`

THE BELL: whoever is free next takes the guest who has waited longest on you

### `case 'door': {`

THE DOOR is ticked for a night, or not: day `a` (0 is Monday) on or off

### `const G = cfg.glasses.racks[a];`

more of one glass, while the shelves have room (more with every room you expand into)

### `S.fight = null; S.fightsLost++; P.stun = T.stunS;`

you lose: knocked down, and the word is out that this bar is a pushover

### `if (S.phase !== 'after' || !cfg.prices.groups[a] || !(cfg.prices.levels[b] || {}`

as a page from before the menu had its own prices sends it: a group of drinks, cheap, fair or dear

### `const B = S.layout.board; if (S.phase !== 'after' || (a || null) === B.star || a`

tonight's special: one at a time, something you sell. Nothing named takes it down

### `const B = S.layout.board, n = cleanName(b, cfg.prices.nameMax).trim(), had = B.o`

the house drink: one, with a name of yours. No name gives it back its own

### `if (S.phase === 'service') for (const m of S.moments) if (!m.done && now >= m.at`

the night's moments: a touchdown, a trivia round, a song: everybody it moves orders at once

### `if (S.show && S.show.house) S.act.n++;`

a night the house act played counts, and enough of them put their photo on the wall. With no place free it waits for one

### `r.met = S.met.map(m => ({ ...m })); r.coasters = S.newCoasters.slice();`

the regulars you looked after tonight, their points before and after, and the coasters won

### `S.newFeats = featsFor(statsAfter(S.stats0, r, cfg), cfg, S.feats);`

FEATS: counted across nights; a new one unlocks its look at once, for after hours tonight

### `const won = r.cheers + S.cheerBonus;`

THE STORY'S CLOCK: tonight's cheers count toward the chapter; the next one opens when the bar has all it asks

### `next.rentAdj = (bar.rentAdj || 0) + S.rentAdd;`

RENT: the lease remembers; short after paying, and she is back in the morning

### `if (next.flags.rivalOpen) {`

THE RIVAL: a better bar than theirs wins people back; a worse one loses them

### `export function replay(bar, log, cfg, mapIgnored, maxTicks) {`

Re-run a night from its bar and command log. Same rules, same answer.

### `export function midSum(S) { return [S.tick, S.phase, Math.round(S.take * 100), S`

a few numbers of a night in progress: a resumed night must land on the same ones, or it is not the same night

### `export function idle(S) {`

nothing in the room can change this tick: no one is in, nobody walks, nothing wears off

### `let best = null, bd = 0.9, info = null;`

the nearest pad still for sale: not built, open in this chapter, its checklist met

### `function freeSpot(cfg, map, L, id) {`

a free spot for a floor piece: one with an aisle around it first, then any

### `const lowName = (n) => (n === n.toUpperCase() ? n : n.toLowerCase());`

a name inside a sentence: lower case, but a name that is all capitals (TV) stays as it is

### `const keep = S.adOut ? cfg.hires[S.adOut.role].cost : 0;`

an ad is out: the agent brings the list in the morning, so the price of that hire is kept back tonight

### `const tail = (o) => (o.cost != null && cash < o.cost ? (keep && have >= o.cost ?`

`line` is the step alone, for a card that already says "do this next"

### `const stool = ['stool5', 'stool6', 'barExt'].find(id => !L[id]);`

the stools the pub did not come with: cheap, and the first way to seat more

### `for (const id of upgradeList(cfg)) {`

a pad that can be paid for now: the next thing to pour or play, in the order they open

### `const seat = (lead) => {`

seats: a stool while there is one to add, then a four-top where one fits, then a bigger floor

### `const pourer = ['server', 'bartender', 'server2', 'bartender2'].find(r => canHir`

staff before more seats: a room one person cannot serve loses its stars (the auto-play, 2026-12-10)

someone who pours comes first: a server as soon as there are tables for one, then whoever else can be hired

### `const stretched = info.seats > handsOf(cfg, S.hires) * cfg.economy.goal.perHand;`

more seats than the hands you have can serve (the same sum the goal uses): the next pair of hands comes first

### `const adOut = !!S.adOut || !!S.actOut;`

an ad is out: the agent brings the list in the morning, so tonight there is nothing more to do about staff

### `let pool = own.length ? own : wants.filter(p => S.tick - p.since > G.idleS * hz)`

nobody of your own: whoever is quietly waiting on a hire, and then one a hire has promised and not started on

### `const act = (p) => {`

the order that has waited longest, unless one nearly as urgent is much closer

### `const d2 = (i) => dist(P.x, P.y, ctx.seats[i].serve[0], ctx.seats[i].serve[1]),`

the tables. Somebody at the door wants that seat; else they wait for a quiet moment

### `if (agentIn(S)) {`

the hiring agent is in: the cheapest applicant you can pay for, while a job is open, then the list goes back

### `const mine = (p) => p.seat >= 0 && p.state === 'want' && p.taken && !isFood(cfg,`

what is still owed from this station: this drink first, then another of its lines, else step back

### `const hired = (p) => S.staff.some(V => covers(ctx, V, p));`

a hire's part of the bar is theirs (drinks, food and tabs); rides are always yours

### `if (S.fight) {`

TROUBLE comes first: a fight in progress, a choice to make, someone starting it

### `const owed = (w) => (isFood(cfg, w.want) ? w.want : ok(w) ? w.want : w.fired &&`

what a patron should get from the tray: their order, or their plate, or a water

### `const rackName = (g) => cfg.glasses.racks[g].name;`

OUT OF A GLASS: put a clean rack up, run the washer, or pick up the empties where they are

### `if (room && calm) for (const w of wants) { if (targets.includes(w)) continue; co`

room on the tray, and someone else waiting who is not in a hurry yet: make theirs too

### `const messy = [];`

BUSSING: a full tray of empties goes to the sink; a messy seat nobody else clears is yours

### `const can = wants.filter(w => action(w));`

the most urgent order that can be acted on, unless one nearly as urgent is much closer

### `if (messy.length && room && (!want || want.pat > cfg.player.trayWaitS)) return c`

a messy seat while the door has guests waiting to sit beats a calm order

## `config.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `const WEAR = { small: 40, good: 80, fine: 150, best: 250 };`

the four prices in the wardrobe shop (`wardrobe`): a small thing, a good one, a fine one, the best

### `rumcoke: { name: 'Rum and Cola', recipe: [['rum', 1], ['cola', 3]], price: 7, bu`

MIXED: a recipe at the speed rail (`recipe`, see RECIPES below): the liquor, then the mixer.

### `housered:   { name: 'House Red', short: 'Red', price: 8, fillS: 1.4, buzz: 15, k`

WINE: one hold at the wine fridge, from the bottle into a wine glass. The Wine fridge opens two lines.

### `bourbon: { name: 'Bourbon on the Rocks', short: 'Bourbon', price: 9, fillS: 1.0,`

THE TOP SHELF: one hold into a rocks glass, over a big cube (`ice`) or neat. The Top shelf opens two lines.

### `wings: { name: 'Wings', price: 9, buzz: -10, kind: 'food', cost: 0, color: '#c05`

FOOD: fired at the kitchen pass, picked up when it is ready. It sells, and it slows the buzz.

### `charcuterie: { name: 'Charcuterie', price: 18, buzz: -12, kind: 'food', cost: 0,`

a board is put together, not cooked (cookS), once the bar has the Charcuterie boards

### `says: [{ from: 1.2, text: 'The room fills up' }, { from: 0.9, text: 'A steady cr`

what the night card calls tomorrow: the word for a day whose crowd is at least `from`

### `jobs: {`

THE JOBS you can give a hire, from the crew strip. The first in a hire's own `jobs` is what they do until you say

### `claim: { maxNight: 400, maxCash: 1000000, maxBytes: 30000 },`

CLAIM: the limits a bar kept on a device must sit inside to move into an account (functions/_bar/api.js)

### `lease: { who: 'land', beat: 1, chapter: 2, text: 'Mrs. Petrakis says the lease i`

RENT: the lease, and a short week. Only drawn when its `flag` is set.

### `regular:   { label: 'Regular', patience: 1.4, buzz: 0.8, drinks: [3, 4], tip: 1.`

`orders`: how much each crowd leans to each kind of drink the bar has on (CONFIG.menu.family)

### `arrive: {`

The arrivals for a night: how many of each kind, and when (minutes after 6 PM).

### `rushes: [`

RUSHES: waves on top of the steady flow, bigger every night. `from` and `to` are minutes after 6 PM.

### `door: { waitS: 30, lineMax: 4 },`

THE LINE AT THE DOOR: how long a party with no seats waits (seconds), and how many parties the line holds

### `ride: { cabS: 6, safeHomeStars: 1 },`

GETTING HOME. A patron leaves needing a ride when they drove and are sloppy or worse, or when anyone is done. The cab comes in `cabS`.

### `tables: { patience: 1.8, drinkS: 1.8, tip: 1.1, roundS: 6 },   // roundS: a tabl`

TABLE SERVICE. A patron at a table, booth or high-top waits longer, nurses each drink, and tips a little more for the walk.

### `says: {`

what an applicant says on their card: by what they are best at, or by how keen they are

### `tray4: { name: 'Bigger tray', blurb: 'Carries 4 drinks.', cost: 350, order: 11,`

BIGGER TRAYS (the owner, 2026-12-07: "upgrade your tray up to 6 drinks"): each carries one more (`tray`)

## Originals (the ground)

### `rules: 8,`

4 and 5 are Originals, the drinks a pub makes up (the owner's yes to the design, 2026-12-25). A night begun on 3 finishes on 3: whatever the pub has made is ignored whole, the
classic under it pours, and the work waits. A pub with no `lab` plays the same night on 3, 4 and 5, to the checksum. 4 was the ground alone, live for a few days: a drink of your own could pour, and nothing
worked on one. 5 is making them. They are two numbers so that a page left open from those days still agrees with the server.

### `let LAB = null;` (`sim.js`)

`sim.js` and `config.js` are in every player's first load, and the server needs them whole. What only a pub with a drink of its own needs is `lab.js`, which plugs in here:
as the server starts, and on the page through `late.js`. A pub with a `lab` on rules 4 or 5 and nothing plugged in is an error on purpose. Played quietly without its
drinks, the night would not be the one the server plays, and a night kept part way through would come back as another one.

### `export function cfgFor(cfgIn, rules, bar) {`

Nearly every part of the game asks one question of a drink: `cfg.drinks[id]`. So an Original is a row there, and grading, glasses, prices, tips, buzz, hires, crowds and
the auto-player work as they are. `base` is the shared config the copy was made from, so a copy handed in again is made afresh from it. Rows marked `own` in what is
handed in are left out: the page keeps some on its own table to draw with.

### `export function houseOf(cfg, L) {` (`map.js`)

Which line pours which Original. Only one this table of drinks knows, on its own kind of line, and on one line only. With a table that has none (an older night, another
pub) the answer is nothing, so the same layout reads right everywhere.

### `let labHere = false, labComing = null;` (`main.js`)

The wait is a plain `await` at the top of the boot, before the first night is made. It has no end on purpose: `lab.js` is as much a part of that pub's night as `sim.js` is.
Everywhere else a pub comes in (the account's, another slot, one brought back) it is asked for before `begin`.

### `function showOwn(from) {` (`main.js`)

Half the page reads `CONFIG.drinks` for a name, a picture or a glass, and the renderer was made with it. So tonight's Originals are put there with a colour, each part taking
its share of the light away as in the pour, and taken out again before the next night's rules are read.

## Originals (making one)

### `originals: {` (`config.js`)

What a project costs by chapter, how many nights it takes, how many ideas a night ([with nobody but you, more for each hire, at most]), how many thimbles, how many of your own can be on the menu, and
the rush after the critics: a share of all orders for each point of the total over the first number, up to the third, times the fourth each night.

### `priceCools: 0,` (`config.js`)

As the design was written, a guest who asks for your drink by name does not look at the price. Measured, the dearest price then always paid best for a drink people keep asking for, which is so for nothing
else on the menu. The owner's ruling (2026-12-25): fewer ask for it by name when it is priced over its listed price. 0 is the old way, 1 is the same sum as every other order (`biteOf`), more is
stronger. Two weeks a pub, 24 pubs in Chapter 5, a 37 of 40 that one order in nine asks for all along, kept a night, give or take $9. At 0: listed $1,761, $4 over $1,783, $8 over $1,808. At 1: $1,761,
$1,748, $1,722. At 2: $1,761, $1,727, $1,707. So 1 is enough, and at 2 even a little over costs too much.

### `function thimble(S, ctx) {` (`lab.js`)

Three strangers a night, of different sorts when they are in. Taken at random they were nearly all after-work people in a young pub, and every first drink came out all Twist.

### `export function judge(cfg, lab, d, lc, mark) {` (`lab.js`)

Four people who want different things. Points become 0 to 10 on a curve that never quite gets there, each critic takes their share of the four, then what they like and do not like, the glass they
were handed, and a mood settled the day the work began, so opening the night again changes nothing. The first drink ever is taken warmly: Hettie gives one more, and nobody gives below three.

### `/* `ui.mix` is an Original being made` (`render.js`)

Making one is the pour's own close look, so what you see is what you will pour. The draft is a drink called `h0` on the page's table while the panel is up, and gone after. `going` is the way back out:
the glass stays as it was while the camera leaves.

### `const JAR = [0.42, 7.02];` (`render.js`)

The jar fills as the ideas land and has the drink's colour. It is one of the room's own glasses, so it costs no draw call. The rest of the corner is in the mixers' own batches and settles with them.

## `lab.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `let T = null;`

what sim.js lends, so this file imports nothing: its dice, its money and its names. Asked for as it is plugged in

### `export const WAYS = {`

THE EIGHT DIRECTIONS: who loves it, and what it makes the pub read as

### `export const SPIRITS = {`

THE SPIRITS: what a pour costs, how it takes each direction in that order (2 a natural, 1 good, 0 neither, -2 fights), old friends and bad blood

### `export const PARTNERS = {`

THE PARTNERS: what it is in a glass, its cost, its parts against 3 of spirit, what it lifts and what it fights. `as` is a second thing it is. One that is not here cannot be in an Original (yet)

### `export const WORDS = [['great', 5, [1.35, 1.15, 1.1, 1.1]], ['good', 3, [1.15, 1`

the word for how it all goes together, from a sum of at least that, and what it does to the four stats

### `export const PRICES = [[0, 12, 9], [20, 13, 10], [26, 14, 11], [31, 15, 12], [36`

the listed price goes by the critics' total: [at least, on a cocktail line, on the rail]. Before they have been in it is the first row

### `export const IDEA = { base: 2, per: 0.8, you: 5, aim: 0.2, trained: 1.1, rushed:`

AN IDEA: 2 and 0.8 for each point of whoever had it, times everything below. `aim` is how much likelier the stat you aimed at is than 1 in 5

### `export const ASKS = [{ push: [0.85, 1, 1.6, 1], smooth: [1.3, 1, 0.7, 1], leave:`

THE TWO SMALL QUESTIONS: what each answer does to the four stats from then on

### `export const CRITICS = [['hettie', [0.55, 0.15, 0.1, 0.2]], ['barnaby', [0.35, 0`

THE FOUR CRITICS, in the order of their cards, and how much each cares for taste, looks, kick and twist

### `export const KEEP = 24, SOLD_MOST = 60, NIGHT_MOST = 400;   // points one stat c`

up to rules 7 the best this many were kept (since then every one is), and no night sells more of one than this (a moved pub is held to both)

### `export function readable(cfg, d) {`

can this game pour it? One it cannot read (made by a newer page) is kept as it is and not poured

### `export function howOf(i) { const is = (r) => i.some(p => PARTNERS[p[0]] && PARTN`

built over ice when it is long, shaken with a sour or espresso, else stirred

### `export function rowOf(cfg, d) {`

A DRINK AS A ROW OF `CONFIG.drinks`: from here on it is a drink like any other, and grading, glasses, tips, buzz, hires and crowds work as they are. `own` marks it: the coasters leave it out, and it can only be put on a line through `layout.house`

### `export function rows(cfg, lab) { const out = {}; for (const d of tidy(lab).d) if`

every one this pub has that can be poured, by id: what `cfgFor` lays into the night's own copy of the drinks

### `export function tidy(lab) {`

A LAB AS IT WAS SAVED, mended. Nothing is ever dropped for being strange: a drink from a newer page stays as it is, and so does any field this one does not know. What is not a drink at all, or has a number another one has, goes

### `export function matchOf(b, t, ids) {`

spirit `b`, direction `t` and the partners: how each line of it stands, the balance, the sum and the word

### `export const forRail = (ids, g) => g === 'tall' && ids.length <= 2 && ids.some(i`

a long drink the rail can pour: two partners at most, one of them a soft drink or a juice, in a tall glass

### `export function recipeOf(p) {`

THE RECIPE a project comes to, with what you answered in it: [[ingredient, parts], ...], in the order it is poured

### `export function classicOf(cfg, ids) { for (const d in cfg.drinks) { const D = cf`

the drink the game sells that is this one by another name, or nothing

### `const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', ING = [...Object.keys(SPIRI`

THE NOTEBOOK: a spirit or a partner against a direction, and a spirit against a partner. Two letters a line, so an ingredient's place here never moves: add to the end

### `export const lineSays = (a, b) => (SPIRITS[a] ? WAYS[b] ? SPIRITS[a][1][WAY.inde`

what a line says once it is known: more than nothing is a lift, less is a clash

### `export const costOf = (cfg, chapter) => { const C = cfg.originals.cost; return C`

the commands, after hours. True when it is done

### `export function whyNot(S, cfg, b, t, ids, g, r, a) {`

why this cannot be started, as a short key the page has words for, or nothing

### `export const unnamed = (S) => { const d = S.lab && S.lab.d[S.lab.d.length - 1];`

the newest, still to be tried by the critics: its name can change once more

### `if (S.rules < 8 && L.d.length >= KEEP) { const low = L.d.filter(o => !Object.values(S.layout.ho`

the shelf is full, on rules 7 and before: the one that scored the least, and is not pouring, makes room. Since rules 8 the recipe book is for good

### `export function begin(S, ctx, bar) {`

a night with it. Its dice are its own, from the pub, the night and the drink

### `if (!d.c) { const g = { rng: T.mixSeed(bar.seed, 104729 + +d.id.slice(1)) }; S.l`

LAUNCH NIGHT: four glasses go out by post. Their moods were settled the day the work began

### `export function hypeOf(cfg, d, night) { const [from, per, top, keep] = cfg.origi`

how many order it by name, as a share, on this night: a rush after the critics, and a little less each night

### `export function callOf(S, cfg, kind) { const over = Math.max(0, S.layout.board.m`

and tonight, for this guest: `priceCools` is how much asking over the listed price puts them off it: 1 is the sum every other order goes by

### `function thimble(S, ctx) {`

a thimble for a stranger: they say what they think, and it goes in the jar. Three of different sorts, when they are in. It adds no buzz and earns no tip

### `export function judge(cfg, lab, d, lc, mark) {`

THE FOUR SCORES. `y` is why, a few keys a critic for the page to put in words

### `export function close(S, ctx) {`

LAST CALL FOR IT: a night's work is done, and the cards come in. What it gives is part of the night's result, so the server and the page have to agree on it

### The top of `lab.js`

Run The Pub: ORIGINALS, the drinks a pub made up itself. Rules, one file, and both sides run it: the page and the server.

`sim.js` has to stay small for the first load and whole for the server, so what only a pub with a `lab` needs is here and plugs in (`plugLab`). The server
plugs it in as it starts. The page asks for it through late.js, and a pub with a `lab` never begins a night before it has come (`needLab` in main.js).
It is as pure as the sim: no clock, no DOM, no dice of its own, sums and comparisons only. It imports nothing.

`bar.lab` is { n: drinks ever started, d: [a drink, ...] } and `layout.house` is { a line: a drink's id }. A drink is
  { id: 'h3', nm: its name, k: 'c' (a cocktail), l: 'rail' when it is a long one for the speed rail, b: the spirit, t: the direction, i: [[ingredient, parts], ...],
    g: the glass, r: the garnish, z: 1 kick pushed, -1 smoothed out, x: [points for taste, looks, kick, twist], c: [the four critics' scores], at: their night, sold, pf }
`p` is the one being worked on: { id, k, b, t, i: [partners], g, r, a: the stat aimed at, n: nights worked, x, d: [the two answers], paid }. `book` is what is known, two
letters a line.
An Original is never in `layout.menu`: a page from before this would look there, find a drink it has never heard of and stop.

## `render.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `const shirtOf = (p) => p.kind === 'fans' ? ((p.look >>> 4) & 1 ? 0x1f4a8a : 0xc0`

a patron's shirt for the night: team colours for the fans, white for the bride, pink for her party

### `const outfitOf = (p) => p.kind === 'fans' ? ((p.look >>> 6) % 3 ? 6 : 0) : p.bri`

and what it is: a team jersey on most of the fans, a dress on the bride. Everyone else is dealt one by people.js.

### `export const wellOfLine = (w, cn) => ({ shot: [cn.x0 + 0.2, 0.98, 0.15], rail: [`

where a line's open bottles stand: [x, base height, spacing]. The wine fridge has two shelves.

### `b.go(x, y); m.go(x, y);`

THE JUKEBOX: a round shouldered cabinet with a tube of light bent over it (the tube is what changes colour), a record on the deck under the dome, the song cards, a row of keys and the coin slot

### `{ const jl = lvOf('jukebox'), jt = jl >= 10 ? 0xffc83d : jl >= 6 ? 0xc99a4a : 0x`

its levels: a kick plate, pipes, a grille, a plinth, brass, speakers, a brighter glow, a topper, and gold

### `{ const kl = lvOf('pass'), kt = kl >= 10 ? 0xffc83d : kl >= 6 ? 0xc99a4a : 0xc7c`

its levels: a steel sill, a ticket rail, tickets, a third heat lamp, brass, a hood, plates, trim on the hood, gold

### `const s = S.rocks0, y0 = s.y - 0.55, y1 = s.y + 0.55;`

THE TOP SHELF: a lit glass shelf on the back wall behind the lane, good bottles, a rocks glass and a bucket of big cubes

### `b.go(cn.x0 + 0.22, s.y, EAST, 1.1); m.go(cn.x0 + 0.22, s.y, EAST, 1.1);`

on the bar: a little tray with rocks glasses upside down on a cloth, and the bucket of big cubes with its tongs

### `const s = S.wine0, y0 = s.y - 0.5, y1 = s.y + 0.5;`

THE WINE FRIDGE: a glass-front cold case under the bar, racked bottles, stemware hung upside down above

### `const y = S.wash.y;`

EXTRA GLASSWARE: racks of clean glasses stacked on the back counter by the washer, upside down

### `const n = id === 'tray4' ? 0 : id === 'tray5' ? 1 : 2, y = S.shot.y + 0.5;`

A BIGGER TRAY: each one bought is another on the stack on the back counter by the shots, a size up

### `b.go(x, 14.18); m.go(x, 14.18); const vl = lvOf('tv'), vt = vl >= 10 ? 0xffc83d`

THE TV, on an arm off the wall: a thin bezel, a chin with its badge and its standby light, vents and a lead

### `if (vl >= 2) m.mould(0, 2.45, [[TW + 0.03, 0.6, 0.09], [TW + 0.03, 0.6, 0.155],`

its levels: a trim bar, a sound bar, a wooden surround, pennants, a brass top, a shelf with a trophy, more trophies, banners, and gold

### `let prep = null, prepComing = null, bareWant = false, hiddenKey = 0;`

what the next view needs is made ready a little at a time (ready.js): the pour, what is hidden in the room, and the look with no shine

### `const hemi = new THREE.HemisphereLight(0x8a6a58, 0x20140f, 0.55); scene.add(hemi`

the fill light is the weather's: warm on a clear night, cooler and lower when it rains so the lamps do the work, a pale cold light when it snows

### `const SKY = { clear: [0x8a6a58, 0.55, 0xffc48a, 1, 0x120c0b], rain: [0x58607a, 0`

[the fill's colour and strength, the big warm light's colour and share, the dark beyond the street]

### `const skyFill = new THREE.DirectionalLight(0xb4acd8, 0); skyFill.position.set(22`

and the sky's own cool light on what the sun does not reach, so the shaded side is blue brick and not a black wall

### `const BOUGHT = { jukebox: 'jukebox', tv: 'tv', pass: 'kitchen' };`

the tables are in the decor and these three are bought upgrades, so each is lifted out of where it is drawn

### `was.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(was);`

a long piece (the row of stools, the bar top) gets its dust and its stars along its whole length

### `const HANG_WAIT = 2.4;   // after the card up top that says what it is (main.js`

WHAT THE REGULARS LEFT and the coaster board (`buildMemory` in room.js): one mesh, built again only when there is something new on the wall. A keepsake that has just come drops onto its nail on its own first.

### `function shadeOf(L) {`

what stands still on the floor and how much shade it makes: [x, y, how wide, how tall, how dark], in metres

### `function lightRoom(H, time) {`

the lights for this minute of this night. The weather still reads: rain lets no sun in and dulls the sky, snow pales it.

### `sunlight.sun(sunK, H.low, 0.09, H.sunC, calm ? 0 : time, sharp * 2);`

a little of it reaches every south face whatever the panes do, so the shaded side of a guest still has a warm edge

### `const JAR = [0.42, 7.02];`

THE TEST CORNER, on the back counter once there are mixers: a tin tray, two jars, the notebook and its pencil. What is being made stands in the first jar, drawn with the room's own glasses (`ui.jar`)

### `let spotLines = null, spotKey = '';`

the spots along the back wall and by the door, drawn on the floor while a big piece is being picked

### `bill: part(new THREE.BoxGeometry(0.36, 0.014, 0.18), new THREE.MeshStandardMater`

cash left where a guest sat: a fan of notes and a few coins (drawn bigger than life, to read on a phone)

### `function putCash(x, y, z, amt, seed) {`

a pile of cash on a bar or a table: more notes for more money, each turned a little, and three coins beside them

### `const regWear = (who) => seasonWear(cfg.regulars.list[who].wear, seasonOf(cfg, t`

a regular dresses for the season: it is the night's number, so tonight they look the same however often it is opened

### `const passer = (look) => { const w = street.season === 'winter' ? 'snow' : weath`

whoever walks by outside is out in it: a coat and trousers in the rain, and all winter, when the ground is white on a clear night too

### `let ns = 0; const sA = new THREE.Vector3(), sB = new THREE.Vector3(), sQ = new T`

STICKS: a box a time, any size and colour, in one call that is only made when there is one: a plate, a napkin left behind, a mat on a kept stool

### `function mucky(x, y, z, i) { const a = i * 1.7; sQ.setFromAxisAngle(UP, a); putB`

a seat somebody left: a screwed up napkin, crumbs and a ring or two, so it reads across the room

### `const SEE_STREET = 3.5;   // how far past the room a drag can look, in metres on`

what the room covers on the screen, in metres along R and U, and how much of that the screen shows

### `const doing = { wx: 'clear', full: 0, open: false, greet: null, game: null }, he`

WHAT IS GOING ON, for the pieces that show it (`pieces2.js`): the weather, how full it is, whether the pub is open, when the dog last heard somebody it knows, and which table has a board game out. Worked out from the night. Nothing in the sim reads it.

### `const STAGE_DRUNK = { fresh: 0, chatty: 0.2, loud: 0.5, sloppy: 0.85, done: 1 };`

how drunk a stage looks, 0 to 1 (people.js draws it: a flushed face, heavy lids, hiccups, bubbles over the head)

### `const bottleSet = createBottleSet(env, true); world.add(bottleSet.group);`

THE STOCK (bottles.js) The open bottle of everything you pour stands where it is poured and goes down as you pour it; the full spares stand on the back bar, near their station. Rebuilt only when the stock or a level changes.

### `const slots = [];`

the back bar's two shelves, a slot every 16 cm; each spare takes the free slot nearest its station

### `const glassShelf = new THREE.Group(); world.add(glassShelf);`

BOUGHT GLASSES (the owner, 2026-12-03: "buy more glasses to raise your capacity"): every set you buy stands on the open shelf over the washer, upside down, a row per kind. One shelf plank, one instanced draw for the glass.

### `let facade = null, frontOpt = null;`

THE FRONT OF THE BUILDING (front.js): built the first time the street view asks for it, shown only then

### `if (canvas.clientWidth !== sizedW || canvas.clientHeight !== sizedH) resize();`

a phone that is turned can fire its resize before the page has its new shape, or not at all, and the picture was then drawn for the old shape and stretched to the new one. So the canvas is measured every frame.

### `weather = weatherOf(cfg, S.no, S.seed);`

THE STREET OUTSIDE: built for this room's width and this season, and built again when either changes

### `{ const fr = !!(ui && ui.movie && ui.movie.front), cutNow = !!(ui && ui.movie &&`

the street view stands at golden hour: the sun comes up to strength, the street warms, the sky shows

### `const H = hour, e = dusk > 0.5 ? 0 : (1 - H.night) * (1 - ((cfg.light.weather[we`

the evening's own light over the weather's: all of it at 6 PM on a clear night, none of it by dark

### `const mv = ui && ui.movie;`

THE OPENING (main.js): a scene of the bar's past and present with its own cast, in place of the night

### `if (S.mess) for (let i = 0; i < S.mess.length; i++) {`

BUSSING: a seat a guest left keeps their empties, two glasses on the bar or the table, until cleared

### `const at = p.place >= 0 ? ctx.places && ctx.places[p.place] : p.spot >= 0 ? ctx.`

away from their seat: on the way somewhere, asking at the bar, or at something to do with a drink in hand

### `let g = gest.get(p.id);`

THE SMALL GESTURES (people.js "guests settle in"): what this guest is doing now against a moment ago

### `if (seated && weather === 'snow' && fireAt && p.state !== 'want' && Math.hypot(x`

a cold night by the fire: whoever sits near it and has a hand free holds them out to it (looks only: the weather changes no number)

### `if (p.state === 'drink' || p.state === 'rest') {`

whoever sits beside them: the next stool, or anyone at their table. They turn to each other and laugh together.

### `if (S.cashN) for (let i = 0; i < S.cash.length; i++) {`

CASH ON THE TABLE: what a guest left when they went, on the bar by their stool or in the middle of their table

### `{ const inside = !(ui && ui.movie), on = S.show || S.booking || S.event && cfg.e`

whoever plays tonight. Asked for as soon as you are in the pub, so their things are on the stage before the doors open

### `room.openSign.visible = room.openGlow.visible = m0.opacity > 0.002; }`

light that adds nothing is not drawn: the sign while the pub is shut, and the headlights between two cars

### `if (!u.piv.visible && prep && !(ui && ui.settle) && (built || (ui && ui.spot ===`

a thing with a lamp of its own is got ready while its card is up, and comes in when the room is ready for the light (ready.js `brighter`)

### `function povGuests(S, d) {`

who sits across the bar in the close-up: the ones waiting on this drink first, then anyone else waiting

### `const cameIn = away && !mv; away = !!mv; if (mv) povBlend = povHold = 0;`

the home, the Look panel and the opening have their own camera: a glass left under the tap waits, and is there again in the first frame back in

### `if (pov && hiddenKey !== hiddenDone && !prep.busy('room')) { hiddenDone = hidden`

THE POUR IS READY BEFORE THE CAMERA GOES (ready.js). At a station that is not, you stand there, the room and its buttons stay, and the work is hurried

### `const swoop = !calm && povBlend > 0 && povBlend < 0.5 ? Math.min(1, povBlend * 2`

a shot can ask for a wider lens (the home screen's portrait of you); back to the room's lens after

the room is drawn through the long lens; the opening's shots and the swoop into a pour use a normal one

### `const [a, l] = [mv.cam.at, mv.cam.look], k = mv.cut ? 1 : Math.min(1, frameDt *`

the opening's camera: placed by the scene in the room's metres [x, y, height], easing from shot to shot

### `const lk = new THREE.Vector3(WX(l[0]), l[2] * K, WZ(l[1])), ps = new THREE.Vecto`

people are K of their old size, so the camera stands K of its old distance from what it looks at: the same picture

### `const ing = pd.recipe ? (P.pouring ? P.ing : ui && ui.ing) || null : null;`

a recipe: the ingredient being poured, or the one picked on the panel, and the level its line sits at

### `povShown: () => shown, dip: () => there < 2, waiting: () => waitAt >= 0, prep: (`

the pour is what is on the screen: the room's buttons go with the frame that draws it, never before. `dip` is the dark between the two views, `waiting` says you are at a station whose close-up is still being made ready

### `light: () => ({ golden: hour.golden, blue: hour.blue, night: hour.night, lamps:`

the hour in play, for the checks: how much of it is golden, blue and night, and what the lights are at. `panes` is how hard the sun comes in through the shopfront

### `frontOn: () => !!(facade && facade.group.visible), dusk: () => dusk, frontOpt: (`

is the building's front up (the street view), and how far golden hour is on (0 while you play)

### `lite() { sunlight.lite(); halos.lite(); bareWant = true; loadPrep(); renderer.se`

A PHONE THAT CANNOT KEEP UP: no reflections, no clear coat, and fewer pixels. For good, this visit.

### `pan(dxPixels, dyPixels) {`

a drag moves the look by what the finger moved, across and up the screen, from where the camera is

### `look(x, y) {`

look at a spot in the room (trouble starting, a guest waiting off the edge): it holds until you walk

## `room.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `export const holdNew = (on) => { held = !!on; };`

`held`: they are here and not set out yet. While the home is up nothing in the room changes behind the glass (main.js `goIn`)

### `function boardGeometry(w, h, d) { const g = new THREE.BoxGeometry(w, h, d); g.cl`

a signboard: a plain edge and a painted front and back, in two draw calls (a box asks for one a side)

### `const turned = (p, n) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(..`

A TAP on the bar: a chrome column and arm, a nozzle over the drip line, and a lacquered handle in the drink's colour with a gold band. Used for the two starting taps and the third.

### `export function tapRow(taps, chromeMat, lv = 2) {`

a few towers at once, [[x, y, colour], ...]: all their metal is one mesh and all their bands another, and each handle is its own, for its own colour

### `oldwood: (g, w, h, r) => {`

worn old planks: long boards of uneven tone, staggered seams, grain, a knot here and there, nail heads

### `export const patch = (kind, id, m = kind === 'floor' ? 2 : 3) => new THREE.Mesh(`

a square of a floor or a wall on its own, for its picture in the shop (`snap.js`): the paint the room wears

### `export function buildRoom(map, layout, cfg, opt = {}) {`

`opt` is for the upgrade moment (`render.js` `leveled`): `skip` builds the room without one piece, `only` returns that piece alone, and `lv` overrides a piece's level, so the old one can stand in the room while the new one is on its way.

### `const lf = lvOf('floor');`

the floor: dull and scuffed, then clean, polished, skirting boards, a runner at the door, a dark border, a brass line in it, a runner along the bar, a medallion, and gold in the border

### `const frail = lb >= 3 ? BR : 0x8a6c3e;`

the foot rail on its brackets, a ball at each end. It is tarnished until the bar top is looked after

### `{ const h = 1.1, my = (S.tap0.y + S.tap1.y) / 2; B.go(2.66, my, EAST).mat(-0.5,`

WHAT STANDS ON IT: a mat at the taps, a coaster at every stool, and between the stools a bowl of nuts, napkins in a chrome holder, a card in its stand and a jar for tips. Nothing here is stock

### `map.stools.forEach((y, i) => B.go(cn.x1 + 0.01, y).disc(0, 1.103, 0, 0.108, 0x14`

they are made to be read from the game's own camera, where a hand's width is three dots: a size up, in strong colours, each on a dark ring so it stands off the wood

### `const ls = lvOf('shelf'), strim = ls >= 10 ? GD : BR, board = ls >= 2 ? 0x6a4226`

the back shelf: two rough boards, then a mirror, brackets, end pillars, a cornice, a brass frame, more pillars, lights under the boards, a crown, and gold

### `const lt = lvOf('taps'), tcol = lt >= 10 ? GD : lt >= 6 ? BR : 0xc7ccd1, ttop =`

the taps: dull steel, then chrome, a brass rim on the tray, a taller tower, a rail joining them, brass, a badge on the rail, taller again, the badge lit, and gold

### `const rail = (y, half, col = 0x5a5f64) => { stand(cn.x0 + 0.2, y, EAST, 1.1); co`

THE SPEED RAIL at the shot well: a dark channel in the top with a steel lip round it, the bottles standing in it

### `const lw = lvOf('washer'), wy = S.wash.y, ww = (lw >= 5 ? 0.38 : 0.3) / K, wtrim`

the glass washer: a dull box, then bright steel and a rack, a window, a green light, a wider machine, brass, a second light and a panel, a taller machine with a lid, a lit window, and gold

### `stand(cn.x0 + 0.29, S.sink.y, EAST, 1.1);`

THE SINK: a rolled steel edge round the basin, a swan neck tap with its two handles, a sponge and a brush

### `stand(cn.x0 + 0.34, S.phone.y, -Q, 1.1); B.as(PLAIN);`

THE TILL: an old brass faced register, its keys to you and its sale flag up to the room, the drawer under it

### `stand(cn.x0 + 0.28, 3.45, 0, 1.1); B.lathe([[0.13, 0], [0.13, 0.02], [0.11, 0.03`

THE BELL on the end of the bar, for your crew (touch.js `BELL_Y`): a brass dome on a dark foot with a button on top

### `const spec = layout.board && layout.board.star;`

TONIGHT'S SPECIAL (`layout.board.star`): a slate tent on the bar, and the board out front says it too

### `const lst = lvOf('stools'), smet = lst >= 10 ? GD : lst >= 8 ? BR : 0xc7ccd1, sr`

the stools: a wooden post and a thin seat, then chrome, a foot plate, a padded seat, brass on the plate, a back rest, a trim ring, a brass post, a taller back, and gold with a button on the seat

### `const ld = lvOf('door'), dtrim = ld >= 10 ? GD : BR, dcol = ld >= 3 ? 0x1f4230 :`

the door and its sign: a bare frame and a plain board, then a gold border on the sign, a green frame and a red mat with a brass sill, a lamp on the sign, a header board, lanterns, a finer sign, planters, a wide frame with kick plates, and gold

### `{ const sg = S.sign; stand(sg.x, sg.y - 0.15); B.foot = true;`

THE SIDEWALK BOARD: two slates in timber leaning on each other, hinged at the top, a chain between them

### `const fence = (x, y, turn, L) => {`

THE FENCE: pointed pickets on two rails, a capped post every fourth, a flower box on the long side

### `const ll = lvOf('lamps'), ltrim = ll >= 10 ? GD : BR, lampWide = ll >= 5 ? 1.25`

the lamps: a bare bulb on a cord, then a small shade, a full one, a brass cap and chain, a wider shade, a second tier, a globe, a brass rim, a brighter light, and gold hung with crystal

### `const signTex = temp(canvasTex(512, 240, (g, w, h) => {`

THE PUB SIGN (the owner, 2026-12-03: "a little bit more of a pub feel"): the name painted in gold on a dark green board, hung from an iron bracket by the door, the way a pub's name hangs over its street

### `const words = name.split(' '); let lines = [name];`

THE NAME FITS THE BOARD (the owner, 2026-12-09: "The name gets cut off on the bar sign"): a long name breaks into two lines at the space nearest its middle, and the letters shrink until the widest line is inside the gold border

### `{ const curl = new THREE.TorusGeometry(0.11, 0.014, 5, 14, Math.PI * 1.5), knob`

a scroll of iron under the arm at each end, a ball on its tip, and eyes where the chain meets the board

### `const dark = openArt(false);`

unlit on purpose: a shiny black board picks up the studio's reflections and goes grey. An oval is cut out of its board.

### `{ const L = new THREE.PointLight(0xffb878, 5, 5.5, 1.4); L.position.set(W(map.do`

a lamp inside the door, over where the line waits: the lamps over the bar do not reach this far

### `export const painted = (o) => pixelSurface(new THREE.MeshStandardMaterial({ vert`

THE THREE SURFACES everything in the room is made of: painted (the sheet in `art.js`, with the grain in the shader), polished metal, and what glows. One of each a mesh, whatever stands in it.

### `export function buildMemory(map, cfg, mem, only) {`

`mem` is { keeps: [regular ids], coasters: [colours or null, one a coaster there is] }; `only` builds one keepsake alone

### `q.slab(-0.37, 0.37, -0.34, 0.34, 0, 0.045, 0x3a2014); q.bevel(0.37, 0.34, 0.045,`

a frame with a bevel and a gilt slip, a felt mount, its brass plate engraved, hung by a wire from a nail

### `const q = pen(13.68, 2.42), n = mem.coasters.length, cols = 7, rows = Math.ceil(`

the board: cork in a wood frame, a place for every coaster there is, the ones you have in their colours

## Word gets around (Originals, stage 2)

The owner's yes of 2026-12-25: a ladder of four rungs, the top one named once every 28 nights, a brass lantern that never goes out, modest money (about 9% more a night with
two national drinks), up to four on the menu. Rules 6, `CONFIG.version` 51. No SQL and no new command: a drink climbs at last call, from what is on it already.

### `fame:` (`config.js`)

A rung is [the critics' total, sold, poured perfect by you, nights on the menu, no critic under, named every so many nights]. The design asked for 20, 26, 31 and 36 of 40, counting on
levels, better bottles and guest makers, which are not built. Measured without them (24 tries a crew, the best answers, a great match, the right glass and garnish): five hires at 5 score 31
in the middle, at 8 they score 33, at 10 they score 34, and 36 came up 3 times in 24. So the rungs are 20, 25, 29 and 33. If a later stage adds levels, move them back up.

`pf` counts only what YOU pour perfectly, not a hire's: it is the one thing on the ladder a crew cannot do for you. About 1.5 a night gets there in time.

`call` is the share of orders that go straight to it. `most` is the cap on all of a pub's together. `ease` is [nights before it starts, a step every so many nights, how much a step, never under this share].

`price` is [shaker, rail] for each rung. THE MONEY. A late pub (Chapter 5, eight pubs grown by the auto-player at a person's pace, 14 nights each, against Manhattan, Old Fashioned, Margarita
and Gin and Tonic) with the price going by the score, as stage 1 had it, and up to four on the menu: four drinks at 37 with no fame at all were worth 25% more a night, four at 27 were worth 15%, and two
nationals (the design's 11% each, capped at 18%) 25%. Nearly all of it was the $16 against a $12 classic. So a drink made since stage 2 lists as a classic does and earns its dollar with the state list. The same pubs then: four at 17 with no rung
+4%, four at 37 with no rung +4%, four of the city's best +6%, one national +6%, two nationals +9.3%, four nationals +11.8%. Moving any of `call`, `price` or `most` means running that again.

### `before: { menu: 1, fame: null }` (`config.js`)

What a night on rules 4 or 5 had instead, put back by `cfgFor`: one on the menu, and the price by the score. An older page's night is played so here too, whatever the pub holds.

### `w` on a drink (`lab.js`)

Made since stage 2: its price goes by its rung. One from stage 1 has none and keeps the price its score gave it, whatever it climbs to. No player's price fell.

### THE LADDER (`lab.js`)

`f` is its rung, `fa` the night it got there, `on` the nights it was on the menu. They are not on a drink that has none, so a pub from stage 1 needs nothing done to it, and its nights count from the first
one on rules 6. The lists go from the top down, so a drink cannot climb two on one night, and each rung is told. `asksOf` is read by the rules and printed by the page, so the page cannot promise what the
rules do not keep. A tie on score goes to the one that sold more. A spirit wins the top once: seven to win, and room for seven plates under the lantern.

### `standOf` and the call (`lab.js`)

More guests are no prize in a late pub, which turns away fifty a night. So fame moves the orders of guests already in. One roll an order however many could be asked for, and the roll is only made with a drink
that has a call: a pub with one Original and no rung plays the same night on 5 and 6, to the checksum (`fame.test.mjs`).

### Two waiting for the critics

With four on the menu, two can be unjudged on one night. The critics judge one a night. The other keeps its line and is judged the night after.

### `lantern.js`

WHAT HANGS FOR THE AWARDS: a clipping, a plaque, the blue ribbon on it and THE NEVER-OUT LANTERN. Its own file, for a pub that has won any of them: about 4 KB behind the loading screen (`lampIn` in `main.js`), and nothing for anybody else. `labpage.js` asks for it too, long before a win
can need it. No lamp in it (`PointLight`): the number of lamps is in every shader, and one more on the night of the win would stop the room while all of them were made again. What it throws on the wall and
in the air are glows, which the room draws in one call for all of them. It is about twice as big as a real one and hangs out from the wall, to be read on a phone.

It is up when `fa` is an earlier night. On the night itself it waits for `ui.lamp`: the page says 0 until the night card, the story and the shop are off the room, then 1, and it drops onto its hook and lights.
With reduced motion it is simply there, lit. A plate hangs under it for each win.

THE CLIPPING AND THE PLAQUE (the owner: "a framed clipping and plaque in the room for the lower awards"). A drink that is a Neighborhood favorite puts the clipping up, Best in the city the plaque. One of each
for the pub, however many drinks win: the wall has room for that and no more, and with no name on them a second would say nothing new. The Originals page says which drink has what. A name was not painted
because it could not be read: the page of the clipping is about 25 dots wide on a phone. So it has a headline's shape and a picture of a drink.

They are flat, painted and close to a keepsake in size, and stand in its row. The row over the back shelf is ten even places now, not eight: the regulars keep theirs from the third on, and the first two, at the
kitchen end, wait for these. That end is on a phone's screen from the opening on, and the wall there never moves when a wall is knocked out or the bar gets longer. Every other wall place is one a player
can hang something on, or off a phone's screen. The lantern hangs in the gap between the fifth and sixth keepsake (`keepAt(map, 4.5)`), at both lengths of the bar.

The plaque is painted brass, not polished: a flat polished face at that height only mirrors the dark.

THE RIBBON (the owner: "Blue ribbon on the plaque") is what State pick puts up: a rosette and two tails on the plaque's bottom corner, clear of the cup. It is a mesh of its own, so it can drop onto a plaque
that has been up for a while. It is never drawn without the plaque. A pub has one, however many drinks get that far. It weighs about half a KB as sent.

### `stepSays` (`play.js`)

A line follows its guest (the owner, 2026-12-29: "It should always remain over the person who said it"). Before that it was put once and stood still, so a drag of the view left it over somebody else.

Its place is kept as so far from the guest's face (`L.o`). Each frame that is added to where the face is now and held inside the screen, so the line moves with the guest exactly and nothing lags. A new place is
looked for when the old one lies on something, and four times a second, but a place that is only a little better (`SAY_STAY`, and more for one further off) is left alone, or lines would hop about. Going from one place to the next eases.

Of two lines the older keeps its place, and the ground between a line and its guest (`L.way`) is closed to a newer one, or the tail would point into somebody else's words. The tail ends at the guest's own chip,
which is over their head already, and stops short of anybody else's. A line said by somebody off the screen is not shown, and one whose guest goes off it fades early: at the edge it would have nobody to point at.

Two at once is the most (`SAY_MOST`). With three up the last had to go below its guest or far off to a side, on a long thin tail. The third waits in one place (`sayNext`), not a queue: a line is about something that just happened,
so after `SAY_WAIT` it is dropped. The faces of the guests near by are counted too: a tail that would cross one, or a long one from below, costs a place 60 dots.

### `hangs` (`lab.js`)

For the clipping, the plaque and its ribbon: -1 not won, 0 won tonight and never before, 1 up already. A drink climbs one award a night, so one at the second award had the first on an earlier night. It is worked out from
`f` and `fa`, which every pub with an award has, so an older save has all it won up on its next load. Nothing new is saved and no rule reads it.

### `labIn`, `lampIn` (`main.js`)

What hangs for an award has to be there at the first look, so it comes with the rules, wherever a pub comes in.

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: WHAT HANGS FOR THE AWARDS. A clipping, a brass plaque, the blue ribbon on it, and THE NEVER-OUT, the lantern a nationally recognized drink brings home. Drawing only.

### `const OUT = 0.8, TOP = 3.12;`

the lantern hangs between the fifth and the sixth of the regulars' keepsakes, whatever length the bar is

### `const FLAT = [(B) => {`

THE CLIPPING AND THE PLAQUE, one mesh each, in the two places the keepsakes leave free at the kitchen end (`keepAt`). No name on them: a phone could not read it

### `B.push(0, 0, 0, 0, 0, 0.035).sawn([[-0.35, -0.3], [-0.1, -0.285], [0.12, -0.3], [0.345, -0.29], [0.352, 0.05],`

the page, cut out by hand and not quite straight: a name across the top, a headline you could read from the street, a picture of the drink, and small print

### `const arch = (w, h, r, z0, z1, c, side) => B.sawn([[-w, -h], [w, -h], [w, h - r], [w * 0.8, h - r * 0.42], [w `

an arched plate on a walnut board, four studs, and cut into it a cup and two lines. Painted brass: polished, a flat face up here only mirrors the dark

### `const ring = (r, z0, z1, c, side) => B.sawn(Array.from({ length: 16 }, (_, k) => [Math.cos(k / 16 * TAU) * r, `

THE RIBBON, on the plaque's bottom corner, clear of the cup: two tails with a notch cut in each, a pleated rosette over them, and a cream button

### `for (const b of [M, G]) b.push(0, TOP - 1.1, OUT, 0, 0, 0, 1.22);`

the lantern, twice as big as life so a phone sees it: a stepped foot, a gallery, six posts, a crown with its chimney, a ring

### `const X = W(-0.2) + OUT, Z = Zof(y), at = (o, x, h, was) => { o.position.set(x, h, Z); o.userData.was = was; g`

what it throws: a hot heart, a wide glow, and a pool on the wall. They join the room's own glows, one call for all of them

### `sync(S, map, time, say, calm) {`

asked every frame. `say` is the page's: 0 while a win tonight has not been shown yet, and a time to light from once it has. Answers true when something was built

### `const up = S.lab ? hangs(S.lab, S.no) : [-1, -1, -1]; if (flatKey !== map.counter.y0) { flat.forEach(bin); fla`

the flat ones: up for good, or tonight once the page has told of it. The ribbon is pinned to the plaque, so without one there is none

## `lab.js` (the short ones)

What each line is for, word for word as it stood over it. The code says only `(WHY.md)` there.

### `const TASTER = { regular: 0, date: 1, wine: 1, fans: 2, party: 2, bach: 2, after`

what a stranger's thimble adds to, by who they are

### `export const totalOf = (d) => (Array.isArray(d.c) && d.c.length === 4 && d.c.eve`

the critics' total out of 40, 0 before they have been in

### `const bal = sour > 1 || long > 1 || sweet > 2 || bitter > 2 ? -2 : sour && !swee`

the worst of these that is true, and only that one

### `export function dressOf(d) { const ids = d.i.map(p => Array.isArray(p) ? p[0] :`

how many of the glass and the garnish are right for it: 0, 1 or 2

### `export function asked(S, cfg, kind, roll) { for (const C of [].concat(S.call)) {`

one roll an order, however many they could ask for

### `export function asksOf(cfg, lab, d, k) {`

what a rung asks of a drink: [what, how far it is, how far it has to be]

### `export const listOn = (cfg, k, night) => { const n = cfg.originals.fame.rungs[k`

the next night its list comes out, tonight counted

### `export function callsOf(cfg, on, night) { const out = on.map(d => ({ id: d.id, r`

the calls of all that are on the menu, together under the cap

### `function climb(S, cfg) {`

who climbs tonight: one rung a drink, and one drink a list

### `export function tick(S, ctx) {`

every tick of service. They are spread evenly through it

### `function crowdOf(S, ctx) {`

HOW MANY A PUB BRINGS IN, a row for each reason: the three kinds that come every night, the rushes, a happy hour, the walk-ins of a
vibe, an event's waves and what a story brought. It was part of `startNight` until rules 7. The order of the rows is the order the
dice are rolled in, so a row is never moved: an older night would come out different. `k` is the row's name and is on each arrival as `by`.

### `export const shopNow = (S) => S.phase === 'after' || S.phase === 'open' && S.rules > 6;`

THE SHOP IS OPEN after close, and before the sign is flipped (the owner, 2026-12-29: "I want to be able to see the tabs before I open the
bar as well"). Somebody who comes back the next day lands before opening with cash in hand, and there was nothing to do with it until that
night was over. The line is the sign and not the ice: the ice is a chore behind the bar, no guest has seen the room yet, and a
player who fills it first would be locked out for no reason they could see. A night begun on 6 or below keeps its shop shut.

### `function refit(S, ctx) {`

BOUGHT BEFORE YOU OPEN. The room is made again from what the pub is now, with the same function a night starts with, so there is one
way a crew, a rack or a seat comes to be. It costs about a quarter of a millisecond. `S.early` says that `reopen` has work to do.

### `function reopen(S, ctx) {`

THE SIGN GOES ROUND on a pub that was changed today. Two ways were open. Beginning the night again from the same seed gives
exactly the list the evening before would have, but one more guest moves every roll after it, so everybody who was coming
would come at another time. Leaving the list alone would have let you put prices up after a cheap menu had filled the door. So each reason is
counted again, as many as the evening before would have brought, and only the difference is added or let go. The last on the list go
first, and nobody with a name. New ones have dice of their own and are spaced at the door with the rest, so a full evening can move
somebody back a little. Never forward.
The goal is not worked out again. It was on the home and on the plaque already, and hiring from June's list before opening never moved it either.

## `main.js` (the short ones)

### `step(S, ctx); if (S.layout.me[k] === id && early) store.addPre(['wear', k, id]);`

nothing steps the night on the home (`frame`), so the change takes its own step, before the night and after close alike. Without it a tap
after close sat in the queue and nothing happened. Before the night opens it is also kept for it,
and in the middle of one it is in the night: a tenth of a second goes by, and the night is kept at once. No banner for it when you go back in

### `function theRest() {`

WHAT THE HOME DID WITHOUT, once the loading screen is gone and nothing is in the way of the first look: what Play waits for, then this pub's own
pieces if they had not come, the pour's close-up, the pictures, and last the pages of the shop

### `holdNew(true);`

THE LOADING SCREEN LIFTS ON A FINISHED PICTURE: the street with this pub's own pieces in it, and the lettering in its own faces (they come from
elsewhere, so not for long). Straight into a night, it waits for the night's own things too.

### `const HOME_FULL = { at: [1.6, 10.3, 2.3], look: [6, 10.3, -0.45], fov: 60 }, HOM`

HOME_FULL: a part of the look that is below the bar top (a build, a top, legs, shoes, an apron) is picked out on
the open floor, head to toe, seen from behind the bar where the light is, so you can see what you are choosing

### `let homeOn = !/[?&]play\b/.test(location.search), homeTab = null, rack = 'tops',`

THE HOME SCREEN comes first (the owner, 2026-12-03: "a home page for this game before the game where you can see
your profile, customize your character, how to play gifs of gameplay with descriptions, a play button that changes
to a continue button if you have an active game going", and three save spaces).

### `function wait(el, done) { el.classList.add('press'); el.setAttribute('aria-busy'`

A BUTTON WHOSE CODE IS STILL ON ITS WAY is down at once (`press`), and past a third of a second it breathes (`wait`). Then what was asked for happens

### `let movieShown = 0;`

WHETHER THE OPENING PLAYS is decided once a page load, and only once the bar is known: a guest's bar at once, a
signed in player's after the account answers.

### `bar = end.bar; store.dropMid(); begin(); play.turned(end.result.chapterUp);`

the night just done is not one to go back into: what was kept of it goes first, or `begin` would play its commands on tomorrow

### `const sheet = homeTab && (homeTab !== 'you' || wardUp() || wardSlow) && H_SHEETS`

the Look panel is up once its first rack of clothes is. Until then the camera is on you, and after a moment it says so.

### `async function askGuestGifts() {`

a guest has no record to count on, so gifts come with an account. The home only says so where there are gifts to open.

### `const authTag = $('authUi');`

THE SIGN-IN PANEL (`/arcade/auth-ui.js`, the site's own) is on nobody's screen until it is asked for, so it comes once the pub is up.

### `const SLOW_FPS = 28, SLOW_FOR = 3;`

A PHONE THAT CANNOT KEEP UP drops the shine (render.js lite): three slow seconds in a row while the bar is open

### `const homeFront = () => !HOME_SHOT && (homeTab !== 'you' || !setOutNow);   // th`

THE HOME IS THE PUB FROM THE STREET, at golden hour (the owner, 2026-12-22: option 3, "maximum detail").

### `const snap = (() => {`

The studio (snap.js) is asked for with the first picture somebody opens, not at the start. A key names a picture.

### `const tint = (r) => { const R = r.reduce((a, p) => a + p[1], 0); return '#' + [1`

tonight's Originals on the page's own table of drinks, with a colour mixed from what is in them. No rule reads these.

## `street.js` (the short ones)

### `export const STREET_HOURS = { night: [[0.13, 0.16, 0.27], 0.5, [1, 1, 1]], dusk:`

an hour is [the fill, how hard the pools show, the painted fronts' tint]. 'night' is play after dark and 'dusk' is the
home's golden hour: leave both as they are. 'golden' and 'blue' are the evening a night of play opens in,
and 'grey' is golden hour with the sun behind the clouds.

### `const shopfront = (x, y, hw, h, o) => {`

THE SHOP'S FRONT, standing out from its painting: pilasters, a cornice, the sign in its frame under two lamps, an awning,
the window's bars, the door's frame and step. `at` turns a spot in the painting into one on the wall

### `const roofKit = (x0, x1, y0, y1, h, seed) => {`

ON THE ROOFS, which is most of what you see of a neighbour: a parapet with its coping, a chimney, a cooler, vents, a
hatch with a light under it, a tank on legs on the tall ones

### `const gate = parkGate(map.w); {`

THE PARK ACROSS THE ROAD fills the bottom of a phone's home, so it has a shape there: a path in from the kerb between two of the trees, and a
bench beside it.

## `front.js` (the short ones)

### `{ const w = 1.15; for (let y = YF + 0.1, i = 0; y < YB - 0.2; y += w, i++) { con`

THE FELT on it, which a phone's home looks straight down on: strips laid side by side, each lapped over the last, with a few
patches, a cooler with its fan, two vents and the hatch you come up by. Snow lies in drifts and leaves the kit showing

### `export const STEPS = { toplights: 0.14, fascia: 0.12, trade: 0.3, boxes: 0.3, ba`

THE FRONT IS YOUR PUB (the owner, 2026-12-22: "the bar exterior also matches your bar and I want it to resemble a much
dive-ier bar to start and it should change to reflect your bar as you upgrade").

### `class Bricks {`

BRICK: flat pieces of wall that share one painted texture, laid by where they stand so the courses line up across
every piece. `face` is 's' (the street front), 'e' or 'w'.

### `const ob = right[0] || left[left.length - 1];`

OPEN HANGS IN THE WINDOW TO THE RIGHT OF THE DOOR (the owner, 2026-12-22: "Can we put the open sign in the window to
the right of the door").

## `lab.js`

### `let T = null;`

Run The Pub: ORIGINALS, the drinks a pub made up itself. Rules, one file, and both sides run it: the page and the server. Pure as the sim. It imports nothing.

### `export function pointsOf(cfg, lab) { const P = {}; for (const d of lab && lab.d || []) { const n = POINTS(cfg,`

the points each spirit, mix-in and flavor has, from the drinks that were judged. Nothing else is kept, so nothing can be made up

### `export function nextOf(cfg, S, n = 3) {`

THE CLOSEST THINGS TO OPEN: by a level, by a classic you could find tonight, or by the cocktail station

### `export function techOf(h, ids, r) { if (!h) return 0; const own = howOf(ids.map(id => [id])); return h === own`

THE RIGHT TECHNIQUE: 1 right, 0 no harm, -1 wrong. A drink from before there was one is neither

### `export const canFollow = (cfg, lab, d) => !!cfg.originals.follow && !!d && !d.o && totalOf(d) >= cfg.originals`

A NO. 2: the same spirit and flavor as one that scored, with something in it changed. One each, and never of a No. 2

### `const BUTS = { sweet: 'Not too sweet.', strong: 'Not too strong.', long: 'Nothing tall.' };`

BARTENDER'S CHOICE (rules 9, WHY.md): who comes in tonight and leaves it to you, on dice of their own. And the ones you made regulars of

### `export const hangs = (lab, night) => [1, 2, 3].map(k => { const on = lab.d.filter(d => rungOf(d) >= k); return`

WHAT HANGS IN THE ROOM: the clipping, the plaque and its ribbon. -1 not won, 0 won tonight, 1 won before

### `export function awards(S, cfg, take) {`

AWARDS NIGHT: your best of the season against four bars that are made up, on dice of their own

## `dusk.js`

### `import { minutesIn } from './sim.js?v=134';`

Run The Pub: the hour of the night, as light.

A night opens at golden hour at 6 PM and fades to full night as the clock runs. This file says how far along that is:
`minuteOf` reads the sim's clock and `lightAt` turns a minute into the numbers the renderer lights the room with. The
curve itself is `CONFIG.light`. Drawing only: it reads the night and changes nothing, and nothing in sim.js may read
it. It has no three.js in it, so a test can hold the curve (`test/light.test.mjs`).

### `export function minuteOf(S, cfg) {`

minutes after opening. Before the sign flips it is 6 PM. Once the bar has closed there is no minute: it is night.

### `export function lightAt(cfg, min) {`

the light at a minute: every number eased from one stop of the curve to the next. Colours come back as [r, g, b].

## `art2.js`

### `import { ART, brush, lower } from './art.js?v=47';`

Run The Pub: the bottom half of the painted sheet, for the pieces in `pieces2.js`. Made as `art.js` is, and painted when they
arrive, so a pub with none of them never loads it. Every name, title and picture is made up.

### `art('zfret', 84, 26, (b) => {`

the front board: a frame, a fretwork scroll either side and an inlaid lyre. Grey, so the wood's colour comes through

### `art('zhills', 56, 32, (b) => {`

the picture over the mantel: the hills behind the town, a lane, and the pub at the end of it with its lamp lit

### `art('zlane', 96, 24, (b) => {`

half the lane, from its middle to its end. The bands are the board's own: one, two, three, and the hanger

### `export const PINS = {`

---------------------------------------------------------------- pinball: four tables that never were, one painter

### `art('zfield_' + id, 34, 62, (b) => {`

the field, its drain at the bottom: rollover lanes, ramps, arrows, targets, and the picture in the middle

### `art('zspine', 8, 24, (b) => { b.all('#e4e4e4'); b.r(0, 0, 1, 24, '#ffffff'); b.r(7, 0, 1, 24, '#9a9a9a'); for `

---------------------------------------------------------------- the bookshelf: spines in grey, and four games nobody else has

### `art('zweave', 16, 12, (b) => { b.all('#7a7a7a'); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { con`

---------------------------------------------------------------- the basket, the heater, the glass

### `{`

where each picture sits: the same packing as the first sheet, and the same white edge for what is not painted

## `pieces2.js`

### `import * as THREE from './three.min.js?v=1';`

Run The Pub: twelve more pieces, each in several finishes (the owner, 2026-12-22: "I want all 12. I want to give players as
much opportunity to customize their bar as we can"). Made as `pieces.js` is, into the room's own three batches, plus `L`, light
lying on the floor. Loaded only when a pub has one or somebody opens the shop (`loadNew` in room.js).

A FINISH IS A ROW OF NUMBERS. One model reads it, so a new finish is a line here and its name in `CONFIG.items`, never a new model.
WHAT MOVES COSTS NO DRAW CALL. It is a run of corners in those meshes with a pose for the time (`moves`). Drawing only.

### `export const NEW_PIECES = {`

`h` is how tall it stands, for its shade. The rest of a piece is in `CONFIG.items`, and its finishes are named there.

### `const both = (c, f) => { for (const k of 'BMGL') f(c[k]); };`

`c` is what a model is handed: the four batches, the finish `s`, and the lists of what moves and what glows. A pose and a gain are
handed the time and `I`, what is going on in the pub (`tick`): empty for a picture in the shop

### `const moving = (c, pose, make) => c.moves.push({ runs: runs(c, make), pose });`

what `make` draws is held by `pose(m, t)`, which sets `m`, a matrix in the piece's own metres, for a time in seconds

### `function tiled(p, x0, x1, y0, y1, z, cell, w, h, col = 0xffffff) {`

a face covered with a picture laid again and again, cut where it runs out. It faces out of the front.

### `function quilted(p, x0, x1, y0, y1, nx, ny, deep, col, stud) {`

DEEP BUTTONING: a cushion of diamonds, each swelling between four buttons. In the front's own plane, x0 to x1 and y0 to y1.

### `const MAKE = {`

---------------------------------------------------------------- the models. The front of each faces the street (z out), and it stands on its own middle

### `const pane = (col, pts, up = 0) => { pts.up = up; return [col, pts]; };`

THE GLASS DRAWINGS: [colour, corners], x to X and y to Y either side of the middle. `up` lays a pane over the ones before it

### `const kept = new Map();`

---------------------------------------------------------------- one piece, then a room of them

### `export function piece(id, style, east) {`

a piece in a finish, worked out once: its four batches at the middle of the floor, and what moves in it. On the east wall, which is
cut away in play, it keeps the faces that look into the room (`facing`)

### `export function addNew(all, map, items, cfg) {`

The pieces here that stand in the pub, set down in the room's own batches (`all`: B, M, G). Gives back what is left to do once
those are meshes: `floor`, a mesh of the light they lay on it, `bind` to say which meshes they went in, and `tick(time, hour, I)`,
which moves what moves. `hour` is the light's own numbers (dusk.js). `map` null is a picture in the shop: the piece alone.

### `for (const n of 'BMG') { const q = mesh[n] && mesh[n].userData.order; if (q) { went[n] = new Uint32Array(q.len`

a mesh that casts a thin shadow has its triangles in another order (`thinShadow`): find where each moving corner went, and the
few stretches of the mesh they lie in

## `late.js`

### `const got = new Map(), WAITS = [250, 1500, 1500, 1500];`

Run The Pub: a script the page asks for once it is up. `late('./x.js?v=N')` gives the module, however many tries it takes.

A BROWSER REMEMBERS A MODULE THAT FAILED TO LOAD. Asked for again by the same address, many never go back to the network: the first answer
stands for as long as the page is open. So each new try goes by a new address (`&try=1`), which is the same file to the server. A module's own
`import` lines cannot do that, so a late file gets another late file through here as well (`await late(...)` at its top), never with
`import ... from`. What the page already has (sim.js, room.js) is imported as usual. `bar/test/start.test.mjs` holds both.

It is asked for once: everyone who wants the same file gets the same module.

### `const got = new Map(), WAITS = [250, 1500, 1500, 1500];`

A dropped file is mostly a blip, so the first go again is almost at once. After that it gives the network time (ms)

## The craft (rules 9)

The owner approved one large update to the drinks a pub makes. It is one set of rules: `S.rules` 9 and `CONFIG.version` 55. The notes below say what each part is for and what was
measured. `bar/test/craft.test.mjs` holds every rule, `bar/headless.mjs --craft random|careful|expert|none` plays them (`craftbot.js`).

### What rules 2 to 8 had instead

`was8` in `config.js` takes a row out with a null, so an older night never meets the new code. Anything new in `sim.js` or `lab.js` asks for its row, or for `S.rules > 8`.
`old-nights.json` to `old-nights6.json` hold every one to the checksum.

### What is open

`openOf` is the one place that says it, for the page, the rules and the server. A thing opens three ways: with the cocktail station, by finding a classic, or by a level of something you
already pour. The levels go round every classic, slower, so a pub that never finds one still opens everything. A test plays that player. `nextOf` is the few nearest, for a hint.

### The free test mix

One a night number, so a refresh cannot buy another. Nothing is bought and nothing is spent. It tells the word of the pair and finds a classic, and the notebook keeps it. Over 28 nights a
player who reads the clues finds 12 of the classics, and one who guesses finds one or two.

### The right technique

Juice, cream and egg are shaken, spirits are stirred, gas is built. Right is a small lift and wrong a small dent, because the pairing is meant to be the big sum: about 6 points of 40 for a
great one, 3 for a good one, nothing for a fine one and 6 down for an odd one.

### The session

The owner, 2026-12-29: "it would be awesome to be able to watch it and make it suspenseful and enjoyable watch", "for there to be a way for this to not interrupt the daily gameplay", "create drinks in
the evenings or in the nights after you close, after hours, and in the morning before you open". So nothing about a drink in the works happens while the pub serves. `craft` runs a session: one a
drink a night number, so one after close and one the next morning. All of it is worked out at once and left in `S.lw`, so watching, speeding it up and skipping it come out the same. The question is
half way through, and what follows is worked out from the answer. A session nobody ran runs by itself as the sign goes round, with no answer.

It moved when, not how strong. What a night gave was ideas, three tasters and up to ten perfect pours, three nights running. Pours are now saved up, ten at most, and a drink meets them about twice
and not three times, so the scores fell by about 1.3 of 40. One more idea a session (6, 2 and 15 for 5, 2 and 14) put them back: a great drink 29 and a good one 25.1 (24 seeds, two kinds of player), where they had been 28.6 and
25.4. A drink takes about two evenings and not four, so a player who makes them back to back made 7 in 28 nights and not 5 (11 since the prices came down, see "What a drink costs").

### Inspired, and the held breath

A run of three to five ideas at once, seldom, once a session. The chance goes by how good they are and by their job. A roll that was near it is a `hush`, two at most, and a session with neither has
its nearest one marked. So there is always a moment to hold your breath for, and it does not say how it ends. Never one after the run: that would give it away. With four hands or more there
can be two in the works, each at three quarters.

### What a drink costs

25, 50, 120, 200 and 260 dollars by chapter. Rules 5 to 8 had 60, 120, 200, 260 and 300 (`was8`). Making drinks is the heart of the game, so somebody who makes them must never fall behind somebody
who makes none, and they did. Chapter 2 is the one chapter that waits on money: 26 seats and two hires. Every later one waits on its seven nights. A drink took about two evenings by then and not four, so
an auto-player made four or five of them in chapter 2, 540 dollars of the 5,400 it earned there, and only one can be on the menu in that chapter. The tables came later, and with them every chapter after.
At the lower prices, 48 seeds of 28 nights, in the order no drinks, random, careful, expert:

| | none | random | careful | expert |
|---|---|---|---|---|
| chapter 3, before | 13.9 | 14.2 | 14.4 | 13.8 |
| chapter 3, now | 13.9 | 13.5 | 13.6 | 13.4 |
| chapter 5 by night 28, before | 32 | 25 | 20 | 26 |
| chapter 5 by night 28, now | 32 | 37 | 36 | 39 |
| profit a night, nights 22 to 28, now | 1162 | 1326 | 1312 | 1316 |

They make 11 to 13 drinks in 28 nights, up from 7 or 8.

### Careers

A level is a little of every stat and a little on the wage. It was planned as 0.2 and 3%. At 0.15 and 6% a night's profit over nights 22 to 28 is 6% over
the old game for a pub that makes nothing (1172 for 1102, 24 seeds) and 16% over for one that makes drinks (1273). The old game was measured with no drinks made. What somebody could do when they were hired is not paid for twice: only levels above the ones they came with count. Never more than two points on a stat.
A pub moved into an account can have no more points than its nights could have given.

### Training

The owner, on the restart: "I want to model staff training after game dev story". One training a person a day, on the clock the test mix has: after close, or before opening. It is `train` role, activity. The
one-step training of rules 8 (`CONFIG.train`) is gone from rules 9, and whoever had it keeps its lift and its level.

What it gives is whole points on speed, skill and charm, the three there are, kept beside their job (`career[role].t`) and not on the ratings they came with, because those say where a career starts. Three
points at most on a skill. The luck has dice of its own, one set for each person, activity and day, so loading the page again gives the same. `S.tr` is the last one, for the page to play. It adds
two points toward the next level of their job.

The price goes up by half for every level and by 180% of the first price for every training they have had. At half the rise a crew that trained every day was at the top of everything by night 21 and earned 19% more.
A whole crew at the top of all of it earns 24% more. The auto-player trains with money to spare (`--train`): a third of what it has at most, a sixth while it saves for the next chapter.
Over 48 seeds of 28 nights, profit a night over nights 22 to 28, and chapter 5 by night 28:

| | none | random | careful | expert |
|---|---|---|---|---|
| nobody trained | 1162 · 32 | 1326 · 37 | 1312 · 36 | 1316 · 39 |
| trained | 1231 · 30 | 1406 · 15 | 1435 · 35 | 1441 · 35 |

About 14 trainings each, 9% more by the last week, and the chapters on the same nights. `random` trains whoever it can pay for at once.

Bought with every dollar there was, in chapter 2, training put the tables off by more than a night. That is the choice it is meant to be.

### Bartender's choice

Who comes, when and what they ask for are on dice of their own, so the night is the same night without them. If you do not pick, the crew do, or the nearest thing on the menu is poured. A
drink from the book that is not on the menu can be poured for them, and it counts as sold.

### A No. 2, and awards night

A No. 2 is the same spirit and flavor with something in it changed, one each, and never of a No. 2. The awards are your best of the last 28 nights against four bars that are made up. They
started so low that a drink of 30 won every time (60 of 60), so they score 25 and up to 9 more, and a point more every season up to four. Over 28 nights 7 pubs of 24 won theirs. Over 70 nights with an expert it was 11 of 18.

### The next pub

`functions/_bar/carry.js`. A new pub on an account with others starts with their drinks (the best 100, because a stored pub has 32,000 bytes), what they found and what they had opened. No
counts, no awards. The first one it puts on its menu is free. Only a pub on night 1 that has filed nothing and claimed nothing is given it. Starting a pub over takes from the other pubs only.
