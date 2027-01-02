# Run The Pub (unlisted)

A pub game. Your uncle left you The Corner Tap, a hole-in-the-wall on the corner. Pour, serve, get
everyone home safe, then spend the night's take on the bar. Phase 1: a playable night on a phone, the
pour up close, three upgrades, and after hours a Decorate menu (styles, furniture, wall pieces, a
bigger room, the patio, a server). Saves on the device. The whole game is in the knowledge base.

**Unlisted until launch** (the owner, 2026-11-30): a plain public folder at `runthe.gg/bar`, no tester
gate, noindexed, linked from nowhere, off the home page and the newsletter list. `check-posture.mjs`
holds that. Launching is one deliberate commit that flips two flags in that file.

**The notes are in the vault** (`sellybros711/runthe-gg-kb`): start at `games/bar/bar-overview.md`.

## How it is built

| | |
|---|---|
| `config.js` | every number the game plays: the night's clock, drinks and the pour, buzz, patrons, arrivals, rides, stars, the economy. Start here |
| `map.js` | the room in metres, built from the bar's layout (`buildMap`): the bar, the lane, stools, stations, the door, pads, the floor grid, wall spots, the seats every table makes, and the placing rules (`canPlace`, `canHang`, `vibeOf`) |
| `rng.js` | the seeded generator and the only maths the sim may use |
| `sim.js` | the simulation: one state object on a fixed tick, a command queue, patrons, the pour, buzz, rides, the goal line, `replay()` |
| `tomorrow.js` | what the night card may say about tomorrow. Pure: it reads the night and the page draws it |
| `bot.js` | a player who only follows the goal line. The headless script, the tests and the browser check play nights with it |
| `people.js` | everyone you see: who they are from their look, the rig, every pose |
| `figure.js` | what a person is made of: the shapes, the painted cloth and faces, and the one shader that dresses them |
| `render.js` | the renderer: the camera (follows in a wide room, a drag pans), people as instanced parts (the whole crowd is nine draw calls), upgrades and pieces rising in, the placing ghost |
| `room.js` | the room and its fittings, built from the layout in its styles and baked into a few meshes |
| `props.js` | the bench: the shapes a piece is made of (eased boxes, turned profiles, bent bars, sawn boards), all into shared meshes |
| `art.js` | the painted sheet: every small picture on the furniture, in one texture |
| `pieces.js` | the furniture and the wall pieces, built on the bench |
| `outdoors.js` | what stands on the street and on your front (cars, benches, lamp posts, awnings, crates, kegs), built on the same bench |
| `pieces2.js`, `art2.js` | the twelve pieces with finishes (fireplace, piano, sofa, dog and the rest) and their half of the painted sheet. Loaded late |
| `acts.js` | the entertainment, seen and heard: who they are, how they play, the light, how the room takes it, the tunes. Loaded by the first night with an act |
| `living.js` | the living bar on the page: how a guest stands at the dartboard or the pool table, the one place that asks who the cast are to look at (`castArt`), the crew strip, the job picker and the bell. Comes with `play.js` |
| `WHY.md` | The long reasons behind the files every player downloads, kept out of what a player downloads |
| `cast.js` | the strangers and Ellie: their looks, the one thing each carries and its flat picture, and the late poses. Loaded late, by whoever draws them |
| `staff.js`, `book.js` | the Staff page with the hire screen, and the book of regulars and coasters. Loaded a little after the pub is up |
| `craftbot.js` | a player who makes drinks: test mixes, new drinks, names, a No. 2, better jobs, training the crew (`--train`). For the headless script only (`--craft`) |
| `lore.js` | the words of the craft: clues, classics and what the bartender's choice guests say. Loaded late |
| `lab.js` | the rules of Originals, the drinks a pub makes up. Plugged into `sim.js` on the page and the server. Loaded late, and waited for by a pub that has one |
| `labpage.js` | Your drinks on the page: the one next thing, the work and its questions, the name, the critics' cards, the tokens. Loaded late |
| `maker.js` | making a drink up close, step by step, the test mix, and the plain card for a classic found. Loaded late, on the first look at Your drinks |
| `menu.js` | the menu as it hangs in the pub, a chalkboard or a card in leather: a price for each drink, the special, the house drink, what each line pours. Loaded late |
| `piece.js`, `gift.js` | one piece's own page in the shop with the back wall's list, and what the gift panel shows. Loaded late too |
| `wardrobe.js` | the wardrobe shop, on the home's Look panel and the shop's Look page. Loaded late |
| `ready.js` | what the next view needs, made before it is shown: shaders asked for and shapes sent to the card in small steps, so the first pour does not freeze |
| `pov.js` | the pour up close: the set, the tap, the bottles, the glass, the rings, the guests across the bar and the tray |
| `liquid.js` | what is in the glass, a kind at a time: the stream, the surface, the foam, the bubbles, the ice, the small drinks on the tray and the paint a glass wears in the room. Loads late with `pov.js` |
| `sound.js` | every sound, synthesized with Web Audio (no files): the pour, glasses, the register, the bells, the crowd, the jukebox's band. Starts on the first tap; mute is in the menu |
| `main.js`, `index.html` | the boot, the account, the home screen and the loop, with the home's styles |
| `play.js`, `playstyle.js` | what a night needs: the HUD, the overlays (the signs over what glows, patrons' bubbles and buzz tags), what a tap on the room means, the pour sheet, the cards, the opening, the shop, and their styles. Loaded once the home is up |
| `touch.js` | the room as the controls: what can be tapped and where it stands, what needs you now, the outline and the light round it, how far a finger was from it. Loaded with `play.js` |
| `rail.js` | the old bar of station buttons and its styles. Loaded only for a player who turns Station buttons on in the menu |
| `guide.js` | the words of How it works. Loaded with `play.js` |
| `late.js` | how a script is asked for once the page is up: tried again, by a new address, until it comes |
| `three.min.js` | the parts of three.js the pub uses, cut from the vendored copy by `test/cut-three.mjs` |
| `names.js` | names the pub and the dog may not have |
| `store.js` | the bar on the device (one localStorage key) |

## A night

| part | what you do |
|---|---|
| Open | fill the ice, flip the sign. No clock |
| Service | 6 PM to 1:30 AM. Pour, serve, close tabs, handle the buzz |
| Last call | to 2 AM. Everyone seated orders one more |
| Closing | the lights come up. Tabs close, cabs come, the bar empties |
| The card | the night's take, tips, safe rides home, stars, the goal |
| After hours | no clock. Walk to a pad and buy. Then open tomorrow |

- **The pour:** tap a guest's order, or the taps, and the bartender walks there. Hold the button; let go in the green
  band. Perfect pours tip best; past the band it runs over and is wasted.
- **Buzz:** chatty, loud, sloppy, done. Chatty and loud tip more; a loud patron wears on the stools
  next to them; sloppy spills. Water brings it down. The tag cuts them off.
- **Rides:** a patron who drove and is sloppy, or anyone who is done, leaves needing a ride. They wait
  by the door until you call a cab from the phone. The night does not close until they are home.
- **Stars:** each patron rates the night: waits, pours, safe rides, over-serving. Reputation brings
  more people in.
- **Upgrades:** the third tap (Dark beer), the jukebox (they stay for one more), the TV (more walk in).
  Each is a pad after hours, and rises into the room when bought.
- **The tray:** you carry up to `player.tray` drinks, shown all through service at the bottom left (a spot per drink), in the close-up beside the glass, and in the bartender's hand. The goal line adds another order while the first
  has time to spare, so a round for a table is one trip.
- **Decorate (after hours):** every surface has styles (floor, walls, bar top, stools, neon, lamps); a
  style is bought once and switched back free. Seats (tables, booths, high-tops, picnic tables) and
  floor pieces go on a 1 m grid as a ghost, green where they fit; wall pieces hang on wall spots. A
  piece sells back for `sellBack`. Every non-default style and piece adds Vibe: a little more tip,
  walk-ins and patience, each capped (`vibe`). The sign over the bar can be renamed.
- **The room:** a longer bar (two more stools), knock out the east wall (four more metres), then the
  patio. Patrons at tables wait longer and nurse their drinks (`tables`); you walk drinks out to them.
- **The server (a hire):** runs the tables (pours, runs drinks, waters the sloppy, closes tabs) at
  `hires.server.speed` of you, for a nightly wage. With a server the goal line keeps you on the stools.
- **Feats:** counted across nights (`feats`). Each unlocks a style or a piece, free. The night's card says
  when one lands.

## Chapter 2: The Local (2026-11-30)

- **Chapters** (`chapters`): Chapter 2 opens once the third tap, the jukebox and the TV are in. Its pads
  and hires appear from then on, and the night's card says so.
- **Mixed drinks** (the Mixers pad): rum and cola, vodka soda. Two holds at the speed rail: the liquor
  (its own band, in the bottom third of a highball), then the mixer to the top. The worse hold sets the tip.
- **The kitchen** (the Kitchen pad): wings and fries. Fire tickets at the pass, they cook for
  `food.cookS`, grab them when they are up. Food sells and takes buzz off; after eating, drinks hit
  softer (`food.fedBuzz`). A sloppy patron gets fries fired for them by the goal line.
- **Hires** (`hires`): the Bartender works the stools like the Server works the tables; the Cook fires
  food as it is ordered. Food and rides are always yours.
- **Games**: dartboards and pool tables give patrons a chance of one more drink (`games`).
- **Rushes** (`arrive.rushes`): the after-work rush and the late crush, bigger every night, with banners.
- **Happy hour** (`happy`): set after hours in Decorate, Room. Cheaper drinks early, more walk in.
- **The stations** are the things in the room: tap the taps, the washer, the phone. What needs you glows (`touch.js`).

## Trouble (2026-11-30)

- **Trouble** (`trouble`): a sloppy patron may start it (more often for the party crowd and a bar known
  as a pushover, less with Security). A red Trouble bubble with a fuse. Left alone, it boils over into a
  brawl: money, broken glass, the nearest patrons walk, stars drop.
- **Your call**, when you walk up: kick them out (in a cab if they need one: trouble never ends in a
  drunk drive home), let them stay (it may boil over anyway), or fight.
- **The fight** stops the room: a timing meter and a SWING button. Two hits and they are down: walk them
  out (the bar cheers) or keep swinging (a lawsuit lands on the night's card). Two misses and you are
  knocked down for a few seconds, and the bar is a pushover for a while (`pushover`, carried across nights).
- **Security** (a Chapter 2 hire): stands by the door and walks trouble out; trouble starts less often.
- **A drink for you** (`me`): "Have one" costs the drink from the take. A little makes you good company
  (tips and patience up); too much and the room blurs, your pours wobble and you walk slower.

## The Week (2026-11-30)

- **Weekdays** (`week`): night 1 is a Monday. Each day has its own crowd (Monday quiet, Friday and
  Saturday packed) and the night's goal follows it.
- **Weekly events** (`events`, booked after hours in Decorate, Events, for tomorrow, paid then):
  Trivia Tuesday (after the first week), a watch party on a game night (with the TV), karaoke on
  Thursday (jukebox, Chapter 2). Each brings its own crowd and **moments**: a touchdown, a trivia round,
  a song, and everyone it moves orders at once.
- **Big nights** (`bigOrder`), one a week from Chapter 2 when the bar has what each needs: Playoff night
  (overtime runs long), a Bachelorette party (a group of six; get the bride home safe for a bonus), Super
  Bowl Sunday (needs staff), St. Patrick's Day (green beer, a dollar more, a line all night).
- New crowds: **Fans** (team jerseys, beer and wings) and the **Bachelorette party** (pink, shots).

## The vibe and what things need (2026-12-01)

- **The vibe** (`vibes`, `vibeProfile`): every style, piece and upgrade carries tags (sports, dive,
  lounge, pub, party). The mix is the bar's vibe, shown at the top of Decorate. It sets who walks in:
  a sports room pulls fans on game nights, a lounge pulls dates (who hate a loud room), a dive keeps
  the regulars.
- **Everything needs something** (`unlockInfo`, `needsOf`): events, big nights and hires list what they
  need as a checklist (TVs, seats, tables, a stage, taps, a hire, a chapter). A watch party needs TVs and
  seats; the Big Game needs more of both and staff. The sim refuses a booking or hire that misses one.
- New pieces: the **wall TV** (`tvwall`, counts as a TV) and the **stage** (karaoke needs one).

## The story (2026-12-01)

- **Cheers** (`asks`): up to three a night. One for the night's goal, one for each of two asks drawn
  from the open ones (serve so many drinks, a pour streak, nobody gives up waiting, and so on). The
  asks grow with the chapter. A chip at the top left fills as you go; a tap lists them.
- **Chapters open on cheers** (`chapters`, `nextChapter`): the next one needs what the room needs
  (the three upgrades for Chapter 2; seats, staff, TVs and the kitchen later), the cheers and at least
  a week in the chapter. Five chapters, then endless seasons that ask for more. Decorate, Events shows
  the checklist. An older save keeps the chapter its upgrades earned (`chapterByBuilt`).
- **The morning** (`story`): after you lock up, someone from the cast walks in the door, comes up to the
  bar across from you, and brings a problem (`story.visit`, drawn in `main.js`, never in the sim): Earl, Dot,
  Gus the beer guy, Mrs. Petrakis the landlord, Inspector Hale, Cousin Tommy, Ruth from the paper.
  Each choice shows what it costs and brings. Choices move cash and reputation, change tomorrow's
  crowd, tips, patience or goal, and some come back days later (`later`). A gamble reads what the
  story remembers (`flags`). Open tomorrow waits for an answer. The answer is a sim command (`pick`),
  so a replay plays the same story.

## The menu (2026-12-01)

- **Lines** (`menu`): three taps, the shot well and two spots on the speed rail. The Menu tab puts a
  drink on a line after hours (`menu` command). The third tap and the rail open with their upgrades.
- **Drinks unlock as you play** (`drinks[].unlock`): a pilsner with a TV, a wheat beer after a few
  nights, Gus's Gold once Gus trusts you (a story flag), an IPA, tequila and a whiskey ginger in
  Chapter 2, cider, a gin and tonic and a margarita in Chapter 3.
- **Each drink costs stock** (`cost`, paid at close, a line on the night's card) and its first stocking
  (`intro`). Switching back is free. Crowds lean toward what they like (`likes`), and what is on the
  menu adds to the vibe (`tags`). A tap handle in the room takes its drink's colour.

- **A price for each** (2026-12-25, `prices`): whole dollars either side of the listed price, tomorrow's special and one house drink with a
  name of yours, all on the menu itself (`menu.js`, commands `mark`, `marks`, `star`, `dub`). How guests take a price is `priceMood` in `sim.js`.

## Rent and the rival (2026-12-01)

- **Rent** (`rent`, `rentOf`): Mrs. Petrakis takes it at close every Sunday: a base, more each chapter,
  plus what the lease adds (her lease cards in Chapters 2 and 3). It is a line on the night's card, and
  Decorate, Events says what it is and when. Short after paying, and she is back the next morning
  (`rentShort`): pay late with a fee, or borrow from Tommy, who comes to collect.
- **The rival** (`rival`): Vince opens The Velvet across the street as a Chapter 2 beat. From then on it
  keeps a share of your crowd each night. When your reputation beats theirs the share shrinks; when it
  does not, it grows, and theirs keeps climbing. Vince's cards (free shots for your regulars, poaching
  your staff, an offer to buy you out) push it either way.

## The people and the look (2026-12-01)

- **People** (`people.js`, `figure.js`): smooth rounded bodies with the detail painted on in pixels, built in code (the owner,
  2026-12-07: "Let's try smooth maybe that will look good"). `people.js` is who they are and how they move. `figure.js` is
  what they are made of. Nothing loads.
  FAMILIES: head, hair (and hats), beard, glasses, torso, hips, limb, hand, shoe. Each is one instanced mesh for the whole
  room, so a crowd is nine draw calls whatever it wears. All the shapes of a family share one grid of points, and where
  each point goes is on a SHAPE SHEET, a texture of positions the vertex shader reads (`sheetAt`). A cap, an afro and a
  ponytail are the same mesh.
  THE SHAPES are functions of (u, v): `loft` (rings up an axis), `sweep` (a tube along a line), `cap` and `hatOn` (hair and
  hats off the head), `panel` (a lapel or a pocket laid on the body), `collar`, `roll`. The torso comes in two cuts, a
  broad one and a finer one. An elbow or a knee is a ball on the lower half of the limb. The upper half stops open there.
  WEIGHT (the owner, 2026-12-07: "weight variance"): a body shape is worked out twice, lean and heavy, and the shader
  slides each point between the two by the person's weight (about -0.3 lean to 1 heavy). `BUILDS` maps the player's build
  to a frame width and a weight. A guest's come from the look.
  THE PAINT: each family has a sheet of cells (`Tex`). A pixel is a fixed colour, or one of four the person brings (`slot`
  1 to 4) times a shade, with a little shine if it wants it. The alpha byte carries which. So one flannel dresses everyone.
  THE FACE is part of the head: the shader lays skin, blush, eyes, brows and a mouth over one another from small tiles, so
  brows can lift and tilt and the irises can look about (`feat` and `mood`). Every head is the same size.
  NEAR AND FAR: the same functions are read on a fine grid for a close look (portraits, the pour, the Look panel, the
  opening) and a coarse one for the room and the street. A person is about 20,000 triangles near and 5,500 far.
  THE SET: over thirty hairstyles and hats, thirty-five tops (0 to 13 as they were, 14 to 20 the daily gift's, 21 to 31 more for
  the crowd, 32 to 34 for regulars), four bottoms, four shoes, eight pairs of glasses, nine beards, four eye shapes, five brows,
  four noses, three jaws, earrings, freckles, lines, stubble. `MIX` deals the tops, so tees and shirts are common and a suit is rare. Staff in an
  apron wear `WORK`. A softer look (`femme`: a soft hairstyle and no beard) gets the lashes and is the only one dealt a dress
  or a skirt. A colour goes with its cloth (`CLOTH`): a suit is sober, a raincoat is yellow.
  `opts.outfit`, `opts.bottom`, `opts.shoe`, `opts.glasses` (a frame's name, or false), `opts.hat` and `opts.body` force one. The Look
  panel offers every piece it sells (`wardrobe` in `config.js`, `wearOpts` in `render.js`). A bar saved before a part existed gets
  its first option (`upgradeBar`).
  A shape or a painting is made the first time someone wears it. `warm` makes the rest a little at a time while the home is
  up. The shadow is thrown by one plain shape stood in for a head, a body and four limbs.
  THE MOTION: stride by distance walked, weight on one leg, breath, eyes that go before the head, sip, wave, cheer, drunk
  sway, hiccup, bubbles. `reach` bends the arm so a glass meets the mouth.
- **The close-up has no hands or arms** (`pov.js`). The pint stands on the drip tray under the spout, the tap handle pulls itself and the bottle tips itself.
- **The camera.** A phone held upright looks down the room from the door (47 degrees) and follows you across it.
  THE WIDE VIEW (the owner, 2026-12-07: "the bar scene should take up the width of the screen", and a phone turned
  sideways "should also have a horizontal layout"): on any landscape screen (`side` in `render.js`, aspect 1.15 or
  more) the camera stands on the customers' side and looks at the bar, so the room's 14 metres run across the screen
  and the bar is the back of the picture. The east wall faces away and is not drawn. `fitHud` (`main.js`) tells the
  renderer what the HUD covers (`inset`) and the room is fitted and centred in what is left (`setViewOffset`). The
  arrow keys turn with it. Decorate uses the front view (`front`), because it hangs things on the east wall. A
  sideways phone has its own HUD (the last `@media` block in `index.html`): a slim top bar, the stations in a column
  on the right, the home and Decorate as side panels.
- **Pop-ups** are dark pills and cards you can read over the room, and everything you tap gives a little.

## Server saves (2026-12-01)

- **Signed in** (the site's shared account), the bar lives on the server (`supabase/193_bar.sql`, table
  `bar_bars`, one row a filed night in `bar_nights`). When a night ends the page files its number, its
  command log and its checksum to `POST /api/bar/night`. The server plays the night again with `bar/sim.js`
  from the bar it has stored and keeps its own bar. The page's checksum is only compared.
- **Local first** (`store.js`): the bar and every unfiled night are in localStorage. A guest plays on the
  device; on sign in, an account that never played takes the guest's nights, each replayed. An older save
  (the bar only) moves over once as a claim (`/api/bar/claim`, inside `claim` limits). An account that
  already has a bar keeps it. Start over, signed in, asks the server (`/api/bar/reset`).
- **Never dropped**: a refused night stays on the device and is sent again; the bar plays on. A night is
  never refused for a version. After hours, idle ticks are skipped in the replay, so a night left open
  for hours still files quickly.
- The menu says who is playing and whether the bar is saved, with a Sign in button.

## The home and three pubs (2026-12-03)

- **The home** (`#home` in `index.html`, the HOME section of `main.js`) is the first screen. The 3D room
  stays behind it: the renderer's movie cast puts you by the bar in your full look (`homeUi()`), with a
  wider camera on desktop. It is one screen with no scrolling (the owner, 2026-12-04): the counters
  (cash, stars, cheers) and a gear up top, the logo plate (`icon.webp`), four round buttons down the sides
  (Look, Pubs, Learn, and the account), the pub's name on a hanging sign, and one green Play or Continue
  with the night's goal. Each side button opens a panel over the scene (`#hSheet`, one pane each:
  `#hYou`, `#hPubs`, `#hHow`, `#hMore`), shut by its close button, the dim, or Escape. Look is a part
  row and a three-wide tile grid; Pubs is the three slot rows; Learn is nine clips with a line each
  (`CLIPS` in `main.js`, `bar/howto/*.mp4`, a poster `.jpg` each); the gear's Settings holds sound, the account, start over,
  delete and more games. The house style is brass rims on warm walnut, Fraunces for names and titles,
  Figtree for the rest (Google Fonts). The frame loop holds the sim while it shows.
- **Slots**: `createStore({ slot })` keeps slot 1 on the old keys and adds `.s2`/`.s3` for the others. The
  API takes `slot` (query on GET, body on POST). `GET /api/bar/slots` lists what is in each slot without
  making anything; `POST /api/bar/drop` deletes one. SQL: `supabase/194_bar_slots.sql`. The slot in use is
  `rtbar.slot` on the device.
- **Recording the clips**: `node bar/howto/record.mjs` records them all from real play, and
  `node bar/howto/record.mjs pour usual` only those. It needs Playwright and an ffmpeg with libx264. It plays the same
  pub with no page first to find the night and the tick that has the moment, opens the page there, taps what a player
  would tap (a guest's bubble, or a lit thing in the room), and steps the clock a twelfth of a second a picture. Each clip is a 264x352 h264 mp4 of a few seconds
  whose end fades into its start. `--look DIR` keeps every frame uncropped, to check. Record again when the look of the
  game moves on, look at every clip, and bump `CLIP_V` in `main.js`.

## What you pour decides what you are (2026-12-03)

- **The lines.** `config.js` `menu.lines` maps each station to a line kind: tap, shot, rail, wine, rocks
  and shaker. `menu.needs` names the upgrade that opens a line (third tap, mixers, top shelf, wine fridge,
  cocktail station), and `menu.family` gives each line its kind of drink.
- **The drinks.** Beers, shots, rail mixed drinks, wines (house red and white up to champagne), spirits on
  the rocks or neat (`ice`), and cocktails. A cocktail names its two steps (`of`), how it is made (`how`:
  shake, stir or build) and its glass. Mixed drinks and cocktails follow a recipe (see below).
- **Who orders what.** Each crowd has `orders` weights over the kinds of drink on tonight
  (`drinkFamilies`), then picks a drink by `likes`. The wine crowd orders wine, the cocktail crowd orders
  cocktails, the regulars order beer.
- **The vibe.** Drink and upgrade tags set the vibe, so a wine list and the wine fridge read as a wine bar
  and draw the wine crowd (`vibes.walkIn`). A cocktail station does the same for the cocktail crowd. A new
  pub still reads as a dive.
- **Charcuterie.** The boards upgrade needs the kitchen, the wine fridge and some wine vibe (a checklist the
  buy command enforces). Then the wine crowd orders boards from the pass. A board cooks in its own `cookS`.
- **A direction is the player's.** The top shelf, wine fridge, cocktail station and boards carry `pick`, so
  the goal line never pushes them.
- **The pour.** Wine pours from a green bottle into a stemmed glass. A spirit pours into a rocks glass over a
  big cube. A shaken or stirred cocktail goes into the tin first, then the tin tips into a martini, coupe or
  rocks glass. A built one is topped from the gun. No hands.
- `bar/test/drinks.test.mjs` holds it.

## Recipes, glasses and real bottles (2026-12-03)

- **Recipes.** A mixed drink or cocktail has `recipe`: ingredients and parts (`config.js` `ingredients` has
  each one's name, colour, pour rate and bottle, gun or juice). One hold pours one ingredient, and the glass
  shows a line for each. `recipeScore` grades the ratio and the fill. `recipe.tip` turns that score into
  the tip: a sloppy drink still sells, a spot on one tips well. The pour view shows the recipe card.
- **Glasses.** Each glass kind has a rack (`glasses.racks`). A pour takes a clean glass. A guest sets the
  empty down when they finish. Visiting a seat picks empties up (`glasses.carry` at a time). The glass
  washer racks what is clean, takes your empties and runs a cycle (`glasses.washS`). Out of clean pints,
  you cannot pour a beer, and the goal line sends you to the washer. The Barback and trained hires run it
  too. Extra glassware adds a rack of each.
- **Bottles.** `bottles.js` builds real bottle shapes (lathe profiles per style, labels on a canvas atlas).
  `stockOf` decides what shows: the open bottle of each line at its well, the rest of your stock on the
  back bar, each at the level it is poured down to. Nothing shows that you do not stock. The pour view
  shows the same bottles on its back shelf.
- `bar/test/sim.test.mjs` holds the recipe score and the glass counts.

## Recruiting and buying glasses (2026-12-03)

- **Recruiting.** The Staff tab (after hours). For a role you can hire, Find lists the ads in `config.js`
  `recruit.ads`: each has a cost, a number of applicants and a rating range. `advertise` pays it and draws the
  applicants from the bar's seed, so a replay draws the same people. A new ad replaces the list. Each applicant
  rates 1-10 on the role's `stats` and asks a fee and wage that follow their average (`recruit.fee`,
  `recruit.wage`). `hire` with an index pays the fee and keeps them in `bar.crew`.
- **What a rating does.** `lean(cfg, st, k)` is 1 at `recruit.mid`, and moves by `recruit[k]` a point. Speed walks
  faster (or cooks faster). Skill pours better and thinks sooner (or earns a better tip on food). Charm earns
  tips, and for Security it calms the room. Each hire looks like their own person (`look`).
- **Glasses.** `glasses` buys `glasses.buy.n` of one kind for its `cost`, while `glassBuy[kind]` is under
  `glassSpace` (`buy.space`, plus `buy.perRoom` for every expansion). The sets you bought stand on a shelf over
  the washer.

## After hours, as an app (2026-12-03)

- **The sheet.** Icon tabs (the open one slides into view), a title for each tab, the cash as a chip, and a price
  pill on every row: buy, done (a check), can't afford, or locked (a padlock). Seats and decor are a grid of cards.
  The vibe meter sits at the bottom, except on Staff and Events. On a desktop the sheet is a panel on the right.
- **Pictures (`snap.js`).** A second, small offscreen renderer draws a thing once in the studio light and keeps it as an
  image. `<img data-snap="key">` is filled one per frame by `snap.fill(root)`, what is on screen first. The key says what:
  `p:` a person (their look, and the options people.js draws them with), `i:id:level` a piece to furnish with, on the floor
  or on a wall, `u:id` an upgrade (`drawUpgrade` in `render.js`), `l:id:level:styles` a piece at a level (`buildRoom` with
  `only`), `s:kind:id` a style on what wears it, `x:id` a bigger pub with the new part lit. Each is built by the room's own
  code and the camera backs off until all of it is in the picture, so a new one needs nothing here. The room's renderer is
  never touched. The browser check opens every page of the shop and fails on a blank, flat or cut off picture.
- **The hire screen (`#hire`).** Posting an ad opens it on the first applicant, one card at a time like a card you
  flip: name, role, wage, a 3D portrait with their average, a row for each rating, an overall bar, a line they say
  (`recruit.says`), their tags, the signing fee, and Hire. Swipe or the arrows move through them; a dot each.
  On a tall phone the portrait goes big on top. Staff on hand show as cards with their portrait in uniform.

## Scripts

```
node bar/test/serve.mjs                   play locally at http://localhost:8790/bar/ (?debug for the frame rate)
node --test bar/test/*.test.mjs           determinism, rides, water, the pour, buying, decorating, the story, server saves
node bar/headless.mjs --nights 20 --craft expert   who makes the drinks: random, careful (the usual), expert or none
node bar/headless.mjs --nights 20 --train          the crew are trained too, with money to spare
node bar/headless.mjs --nights 20         twenty nights with no renderer; every replay must match
node bar/check-posture.mjs                unlisted, linked from nowhere
node bar/test/check-browser.mjs           a whole night at 390x844 and 1440x900 in Chromium
node bar/test/making-browser.mjs 390      a drink made, watched, and Awards Night, at one size (390, 844 or 1440)
```

A change to any module here is the edit, its `?v=` bump in every file that imports it, and
`node scripts/check-cachebust.mjs --update`, in one commit. Bump `CONFIG.version` when a number changes.

## Stations and the pour panel

- One thing in the room a station (`thingsOf` in `touch.js`): Ice, Washer, Kitchen, Taps, Cocktails, Shots, Mixers, Water,
  Top shelf, Fridge, Phone, Sign. A pouring station is a group of lines (`config.js` `menu.groups`); a tap on it walks
  you to the line most owed (`lineFor`), and its sign counts the drinks still owed from it. `rail.js` is the same as buttons.
- To see what a tap at a spot does: `__bar.tapAt(x, y)`. Everything that can be tapped now, and where: `__bar.things()`.
- At a station the pour panel (`#pour`) shows the picks (every drink on that station's lines), and at a recipe
  station the recipe card and the well (every ingredient those recipes take). Commands: `line` picks another drink,
  `pour` holds (with the ingredient at a recipe station), `stop` lets go, `mix` serves a recipe, `leave` steps back.
- A recipe's score is in `recipeScore`: `parts` is `[ingredient, amount]` in any order, and anything that is not in
  the recipe counts against it. `ingTarget` is the level the picked ingredient's line sits at.
- The panel sits over the button on a tall screen and down the right on a wide one. `fitHud` measures what it leaves
  free and `pov.frame` stands the close-up camera back and slides the picture so the glass is in the middle of it.
- `icons.js` draws every drink, dish, ingredient and station. A drink added to config with no picture falls back to
  its glass in its colour.
- The tray carries `traySize(cfg, built)`: 3, plus one for each of `tray4`, `tray5`, `tray6`.
