# Run The Pub: the rules a change must keep

The why behind each rule is in the knowledge base, `games/bar/` (start at `bar-overview.md`).
The site rules in the root `CLAUDE.md` apply too. `bar/README.md` says how the game is built.

- **Unlisted until launch** (the owner, 2026-11-30). No link, nav entry, home page tile, sitemap entry,
  `games.json` entry or newsletter listing, and the page stays noindexed with no ad tag.
  `node bar/check-posture.mjs`. Launching is one deliberate commit that flips `INDEXED` and `LINKED`
  in that file. The owner launches it, never the agent.
- **The sim is pure and deterministic.** `sim.js` and `rng.js` read no clock, no DOM and no
  `Math.random`, and decide with `+ - * /` and `sqrt` only. `replay()` must give the same night from
  the same bar and command log. A later phase has the server trust saves that way.
- **Every number is in `config.js`.** A number a player reads is interpolated from it. Bump
  `CONFIG.version` when one changes.
- **Nobody drives home drunk.** There is no outcome where a patron who needs a ride leaves without
  one: they wait at the door, and the night does not close until a cab comes. A test holds it.
- **Being a good bartender wins.** Water, a cab and cutting off a sloppy patron earn stars; serving
  one costs stars. Drunkenness is played warm and funny, never cruel. Trouble is slapstick: kicking a
  troublemaker out or Security is the safe play; a fight can cost you (a lawsuit, a pushover name), and a
  kicked-out drunk still leaves in a cab.
- **Signed in, the server owns the bar** (the owner, 2026-12-01: "start on the server saves"). A night is
  filed as its command log; `functions/_bar/api.js` plays it again with `bar/sim.js` and keeps its own bar.
  The page's numbers are never trusted. Server code lives in `functions/_bar/` and `functions/api/bar/`,
  tables start with `bar_` (`supabase/193_bar.sql`), and SQL goes to the owner in chat before its PR merges.
- **A played night is never dropped** (the hub, 2026-12-01, after another game lost a day). Every command
  the page or the bot sends must be one the server's replay knows (`bar/test/server.test.mjs` holds it), a
  night is never refused for a version, and a refused night stays on the device and is sent again.
- **Every upgrade is seen.** A bought upgrade, piece, style or expansion is a thing in the room, and a
  new one rises in with dust.
- **The room is the bar's layout.** `buildMap(layout)` makes the room; decorating and expanding are sim
  commands after hours (`expand`, `style`, `place`, `hang`, `move`, `remove`, `rename`, `hire`), so a
  replay builds the same room. A layout change must keep an older saved bar loading (`upgradeBar`).
- **The pub you start with is the starter size, and the floor grows** (the owner, 2026-12-08: "we keep what we have as the
  starter size, and you can expand your grid"). The floor is 8 m across to start and each wall knocked out adds 4 (`expand`:
  `wide`, then `wide2`). The patio sits past the east wall and moves out with it, with what stands on it. A big room is
  not shrunk to fit the screen: the camera follows you through it (`MIN_PX` in `render.js`). Each new bay gets its lamps.
- **The rendered look** (the owner, 2026-12-02: "I want our game to have the same rendered 3d look to it", of
  the 3D pour mark). Everything shiny reflects the one studio in `bar/look.js`, the light the mark was rendered
  in: chrome taps with lacquered handles, a lacquered bar top, glass bottles and pints. Keep new pieces in it.
- **The pour is up close** (the owner, 2026-11-30): at a tap or the speed rail the camera drops to the
  glass from the bartender's eyes. No pop-up glass at the bottom.
  No hands or arms in it (the owner, 2026-12-03: "I don't want these type of hands to be in the game", and "minimize
  the amount of arms and hands in this view as much as we can"). The pint stands on the drip tray under the spout,
  the tap handle pulls itself, the bottle tips itself. The tray shows real
  glasses: a pint with its head, a shot, a tall glass with ice, the empties, a basket of food.
- **The people are smooth, with pixel detail painted on, built in code** (the owner, 2026-12-07: "Let's try smooth
  maybe that will look good", after the characters built from cubes on 2026-12-05). Everyone is built in
  `figure.js` and posed in `people.js`: smooth rounded bodies, and small pixel-art textures painted in code for the face, hair and clothes
  (eyes that blink, brows and a mouth that show what they are doing, collars, buttons, laces). Nothing a guest wears has a print (the owner, 2026-12-07: "I don't like the beer shirts
  that the customers wear"). This style is settled (2026-12-07: "This style is settled upon"). A new look is
  painted pixels and a shape on a shared sheet, never a new mesh, so customization stays cheap. Nothing is a box (the owner, 2026-12-05: "I don't
  want them to have block heads. Or blocky bodies", "Round the limbs a bit more"). They keep a 3D rendered look and
  feel (2026-12-05). Still true from before
  (2026-12-03): "Every character in the game should be unique, and have the same head size". Friendly faces, never
  a wide stare (2026-12-04: "a little scary"). The look sets the build, height, hair, skin, eyes and clothes. The
  rig's joints make every pose. Nothing loads.
  A guest gets visibly drunk (the owner, 2026-12-04: "I also want the characters to get visibly drunk"): each stage
  adds flush, heavy lids, a lean, a hiccup, then bubbles over the head (`STAGE_DRUNK` in `render.js`, `opts.drunk`
  in `people.js`). Warm and funny, never cruel.
- **The room is painted in big pixels** (the owner, 2026-12-07: "Yes pixel", of the room next to the pixel people). The
  floor, walls and signs are shrunk to big pixels in a short palette with hard edges (`canvasTex` in `room.js`), and
  furniture gets pixel boards painted in the shader (`pixelSurface` in `look.js`). Light, shadow, chrome and glass stay
  rendered. A new painted surface goes through `canvasTex`; a new piece of furniture is made on the bench (see "How a piece is
  made") and goes in the room's shared meshes.
- **What a thing needs is shown and enforced** (the owner, 2026-12-01). An event, big night or hire with
  a requirement lists it as a checklist, and the sim refuses it when one is missed. The bar's design
  (tags on every piece) sets its vibe, and the vibe sets the crowd.
- **One big game, told as a story** (the owner, 2026-12-01). Chapters open on cheers earned and nights
  played, never on buying alone, and run on in seasons. The morning card is a sim command (`pick`), its
  cards and effects live in `config.js` (`story`), and every choice shows what it does before you pick.
- **What you pour decides what you are** (the owner, 2026-12-03: "the type of bar you are also depends on what
  drinks you decide to sell. Which also impacts your crowd"). Every drink fits a line (`menu.lines`), each line
  opens with its upgrade, drink tags feed the vibe, and each crowd orders by its `orders` weights. A wine list
  draws the wine crowd, cocktails the cocktail crowd. Charcuterie waits on the kitchen and the wine fridge.
  A new pub still reads as a dive. `bar/test/drinks.test.mjs` holds it.
- **Pour it right, in a clean glass** (the owner, 2026-12-03: "drink recipes that you have to follow and the better
  you follow them (ratio of ingredients) the more you get tipped", and "a certain amount of glasses in stock").
  Mixed drinks and cocktails follow `recipe`, and the tip follows the score. Every pour takes a clean glass, the
  empties go to the glass washer, and the goal line says when you are about to run out. The bottles on the bar
  are real bottle shapes and show exactly your stock (the owner: "what is in stock should actually reflect what
  you have in stock"). `bar/test/sim.test.mjs` holds it.
- **You recruit your staff** (the owner, 2026-12-03: "you pay recruiters to go out and look for hires, and they come back
  with a list of employees that have different strengths and weaknesses"). After hours you pay for an ad (`advertise`):
  a better ad brings more and better applicants (`recruit.ads`). Each has their own ratings, fee and wage, and hiring one
  (`hire` with their place in the list) pays the fee on top. Ratings change how the hire plays (`lean`), and an older
  hire with no ratings is an average one. `bar/test/sim.test.mjs` holds it.
- **The hiring agent brings the list the next day** (the owner, 2026-12-10: "if you put out an ad I want a hiring agent
  to come in the next day and hand you the list of potential hires and then it will pop up on the screen, pause the
  time of your game until you close the pop up by either hiring one or more of them or declining"). `advertise` pays
  and stores the ad on the bar (`adOut`, one at a time, its list drawn then so a replay matches). `startNight` turns it
  into `S.applicants` with `agent: true`. While `agentIn(S)` the sign will not flip. She walks in (`stepAgent` in
  play.js), the hire screen opens by itself, and it closes by hiring or by Decline or Done (`dismiss`). `hire` takes
  an applicant off the list and leaves the rest, and before opening the new hire is on the floor and on the wage bill
  that same night (`clockIn`). The auto-player hires the cheapest it can pay for, then dismisses. A list saved by an
  older pub (no `agent` flag) is still read after hours from the Staff tab.
- **The goal follows your staff** (the owner, 2026-12-10, after the auto-play showed a bigger pub made nights worse).
  Seats raise the night's goal only as far as there are hands to serve them: you and every hire who pours
  (`handsOf`), `economy.goal.perHand` seats each (`goalOfNight`). The next step uses the same sum: more seats than
  hands can serve means the next pair of hands comes before anything else, someone who pours is always the first
  hire, and a rack smaller than the room is topped up (`glasses` step).
- **Every drink and plate has its own price** (the owner, 2026-12-25: "A price for each drink"; it was one setting a group until then). See "The menu
  is a thing from the pub".
- **A job can have a second pair of hands** (`server2`, `bartender2`, each with `same`). It opens once the first is
  filled, one ad for the job fills either (`slotFor`), and it shares the first's uniform and training. A new slot is a
  full entry in `CONFIG.hires` and `CONFIG.train`, because saves and the server check hires by their key.
- **After hours feels like an app** (the owner, 2026-12-03, of Game Dev Story's hire screen: "this is a good layout and
  I like it", in "our own 3D rendered graphical style", and "anything else that isn't the actual gameplay ... so it
  feels like a real app"). Hiring is one applicant card at a time with a 3D portrait (`#hire`). Pictures of people
  and pieces come from `snap.js`, never a second copy of a model. Every price is a pill that shows its state.
  The night's card, the morning card, the pad card and the menu are sheets in the same style (`.card.sheet`): a
  grab handle, a small amber line over a big title, tiles and pills, the speaker's or your portrait.
- **You buy glasses as you grow** (the owner, 2026-12-03: "buy more glasses to raise your capacity as you expand your
  bar"). `glasses` buys a set of one kind while the shelves have room. Every room you expand into adds room. What
  you bought stands on the shelf over the washer.
- **The menu is part of the layout** (`layout.menu`, `layout.stocked`), changed by the `menu` command after
  hours, so a replay pours the same drinks. Stations find their drink through the map, never by a fixed id.
- **THE LIVING BAR CHANGED THE RULES OF A NIGHT** (the owner, 2026-12-29). See its section below. Where the bullets on orders, bussing, the tray, a hire's
  part of the bar, table stops and cash differ from it, they are the rules of a night begun before it (`rules` 1), which `sim.js` still plays.
- **You take the order** (the owner, 2026-12-03: "you should have to take the person's order before seeing
  what they want"). A guest ready to order waves (`waving(p)`); their drink shows only once you, or a hire who
  works their seats, have been to them (`p.taken`). A regular having the same again orders the usual.
- **You bus the seats** (the owner, 2026-12-03: "you have to clean up after the customers and bust the tables
  until you hire more staff"). A guest who had something leaves empties (`S.mess`); nobody sits there until they
  are cleared to the glass washer. A Barback clears everything, and a server or bartender clears the seats they work.
- **A hire runs their part of the bar with no help** (the owner, 2026-12-10: "the staff need to be truly helpful and
  automatically help you run the bar and how good they are at certain tasks will determine how fast they get things
  done"). In the seats they work a hire takes the orders, pours a round from the orders that still have a clean glass
  (never stalls on a glass that is out), carries plates from the pass (`planFood`), clears the seats, brings back the
  empties and runs the washer. Speed is how fast they walk (`speedOf`), skill is how fast they pour and think
  (`pourOf`), charm is their tips. Training (`train`) makes them quicker at all of it. The cook fires an order the
  moment it is taken, with nothing on the pass or not. The goal line never sends you into a hire's seats.
- **The home comes first** (the owner, 2026-12-03: "a home page for this game before the game"). The page opens
  on the home: the pub from the street with you at the door (since 2026-12-22, see below), the counters, the pub's name on a sign, Play (Continue once a pub has a night
  behind it), and round buttons for Look, Pubs, Learn and the account, each opening a panel over the scene. It
  is one screen with no scrolling, in brass on walnut with a green Play (the owner, 2026-12-04: Pint Pop's
  layout, "not how childish it looks", "Green play"). The night and the opening wait under it until Play. `?play` skips it
  for checks. The How to play clips in `bar/howto/` are recorded from real play: no hands, no mock-ups. They
  play only while on screen, and nothing on the home opens a guide. `node bar/howto/record.mjs` records them again.
- **Three pubs an account** (the owner, 2026-12-03: "give each signed in user 3 save spaces"). `config.js`
  `saves.slots`. Slot 1 keeps the old keys and 193's functions, so an older page still works; slots 2 and 3
  use 194's `bar_slot_*` functions and `.s2`/`.s3` keys. A guest has one pub. Deleting a pub asks first.
  Wardrobe and the pub's name can change on the home before the ice is in (`wear`, `rename`), and those
  commands are kept (`store.addPre`) so the server's replay matches.
  You see yourself while you pick (the owner, 2026-12-04: "you can't see your character when customizing"): on a
  phone the Look panel takes the lower half and the camera frames you above it (`HOME_LOOK`). A part below the bar
  top (build, top, legs, shoes, apron) is picked out on the open floor, head to toe (`HOME_FULL`).
- **The room is seen from its corner, at 45 degrees** (the owner, 2026-12-09: "Can I see how this game would look if it
  were at a 45 degree angle? Like an isometric drawing", then picked that view over the straight-on one). One camera for
  every screen (`frameCam` in `render.js`): off the south-east corner, looking down at the bar through a long lens. The
  front wall and the east wall face away and are not drawn. Do not bring back a second view for landscape. A room that
  fits is shown whole; otherwise a metre of floor is never smaller than `MIN_PX` and the camera follows you. Decorate
  steps round to the south-west corner so the east wall can be dressed (`front`). The opening's shots and the swoop into
  a pour keep a normal lens. It looks down from 45 degrees (`ISO_PITCH`; the owner, 2026-12-09: "the camera feels a little too low to
  the ground"). A landscape screen still gets its own HUD layout (the owner, 2026-12-07: "a full screen
  desktop feel"). Every screen must work at 844x390 as well as 390x844 and 1440x900.
- **The pub sits on a street, and the street is small** (the owner, 2026-12-09: "sitting on an actual street with people
  walking and cars driving by and other establishments around you that you can pan and see around your bar ... the world
  around the bar can change with the seasons", then "let's make sure the focus is on the bar and the scenery doesn't take
  up too much"). `street.js` draws a thin ring: your sidewalk and a road along the front, shops next door, flats behind,
  green across the road and past the east wall. It is scenery only: no state, no command, nothing the sim reads. Nothing
  tall stands between the camera and the room. It gets the room's own treatment (the owner, 2026-12-09: "the scenery needs to have the exact same design treatment as the
  bar"): walls in the pub's bricks through `canvasTex` (`paintWall`), everything else in `pixelSurface`. Its light is painted, not worked out (`night` in `street.js`): unlit pixel boards with
  the night's fill and a warm pool under each lamp in the colour. A street lit by the room's own shading halved the frame
  rate, because the ground fills the screen. Two real lamps light the people walking by. Keep street surfaces unlit.
  The ground runs past what a drag can reach, so no void shows.
  The season follows the night number (`seasonOf`, a season every `season.nights`) and only changes how it is dressed. A
  drag looks `SEE_STREET` metres past the room and no further.
- **One station, one tap, and you pick what to pour** (a thing in the room since 2026-12-24, see "The room is what you tap") (the owner, 2026-12-07: "Instead of each drink having a button, each
  station should have a button, like taps, Fridge, cocktail ... so then the user has to select which drink to pour or
  which ingredients to use", inspired by a pizzeria game where you build each order by hand). A station is a group of
  lines (`menu.groups`). At the taps every beer on tap is a pick, and you pour until the tray is full or you step back.
  At a recipe station you see every ingredient on hand (`wellOf`), pick each one, hold, then serve (`mix`): a wrong
  ingredient costs the score. The tray grows with the bigger trays, up to 6 (`traySize`). Every drink, dish and
  ingredient has its own picture in `icons.js` ("very clear and visually identifiable"): a new one gets a picture too.
- **The HUD is pub fittings** (the owner, 2026-12-07: the top pills should be "much more on theme with the game and look a lot
  less generic", "a little visual counter for glasses ... a little icon and then a number next to it for each one", and "I
  don't like how the tray is currently visualized"). The top bar is walnut plaques on a brass rail: a pub clock with hands,
  the take as a pint that fills to the goal, the stars on a brass medal. Events and cheers are chalkboards. The tray is a
  bar tray seen from above with a ring for every drink it holds. A kind of glass running low shows its glass
  and a number (`glassArt` in `icons.js`) over the washer in the room (2026-12-24, see "The room is what you tap"). Where a sum is too long for the screen the plaques give up a picture at a time (dial, medal, pint), never a word (`fitTop` in `play.js`). A new HUD piece is a thing from a pub, never a blurred pill.
- **Everything in the room is one scale, and it is small** (the owner, 2026-12-08: "make the scale of everything smaller so we
  can fit more into the scene and also space it out more so it doesn't feel overwhelming", then "make people smaller and make
  sure everything is scaled properly"). `K` in `props.js` is the size of everything standing in the room. The floor plan is the
  sim's and does not change. The renderer draws the world in one group scaled by `K`. A new piece that stands on its own is
  drawn around a pivot (`Prop.go`), and a guest sits where the shrunken chair is (`seat.mid`). Never size one thing by hand.
  On screen, a bubble is a 34 px chip inside its 44 px tap.
- **The page stays put, and a chip stays where it is placed** (the owner, 2026-12-08: "Clear still flies around the screen",
  and "I double tapped a few times and the game scrolled out of screen and I can't get it back"). The body is fixed. The
  second tap of a quick pair is sent on as a plain click, a pinch is refused, and a page that moved is put back (`play.js`).
  An element placed by its own `transform` (the Clear chip) never takes an animation of `transform`: pulse what is inside it.
- **After hours, and before you open, everything is bought from the shop** (the owner, 2026-12-10: "The pads on the floor are hard to press
  accurately and hard to read. We need a new way of doing this"). Nothing to buy lies on the floor and no badge hangs
  over the room. Five tabs open one sheet: Build, Levels, Furnish, Staff, Menu (`TABS` in `play.js`; where they stand is under "The room is
  what you tap"; a tab with more than one page shows them as chips, `#decoSub`). A row for an upgrade or a level closes the shop, turns
  the camera to the spot (`renderer.look`) and opens the card there, with Buy and Back to shop. The pad in `map.js` is
  only where the thing is built: `buy` in `sim.js` no longer asks where you stand. Keep these true:
  - Every row is at least 44 px tall and says its price. What you can pay for comes first, then what to save for.
  - A picked upgrade shows a "goes here" tag and its outline on the floor (`ui.spot`), clear of the card.
  - A level bought hides its card for a moment so the upgrade is seen, then the card is back for the next level.
  - The next step line is a button after hours. It names the tab, opens it and rings the row (`deco.show(tab, row)`).
  - The camera steps round only on the Furnish pages (`deco.front`).
  - Every row has a picture of the thing itself, made by `snap.js` from the room's own code: pieces for the floor and the
    walls, upgrades, levels, styles, your clothes. A drink shows its own art. Only a skin, hair or eye colour is a plain chip.
- **A night in progress is kept** (the owner, 2026-12-08: "if you refresh mid day I don't want it to restart you"). The page
  keeps the night's command log and tick on the device every few seconds and when it is hidden (`store.keepMid`). On load,
  `resume` in `sim.js` plays the same night to that tick, every tick, and the page takes what it gets. The home says
  Continue, with Start night over beside it. It works only because the sim is deterministic, so that rule now guards this too.
  A kept night is never thrown away for a number (the owner, 2026-12-11: "I finished the first day and closed out and when I
  went back on it's making me restart"): not for `midSum`, not for a change of `CONFIG.version`. Only a log that cannot be
  played starts the night fresh. `idle` in `sim.js` lets the SERVER jump a quiet stretch, so anything that finishes by itself
  (the washer) must be in it. A test plays both ways and compares.
- **A long room is looked along by dragging** (the owner, 2026-12-08: "it should be pannable ... so you can see the entire bar").
  The drag moves the look across and up the screen. It reaches the room's edges, starts from a bubble as well
  as the floor, and the camera comes back to you once you walk (`pan` in `render.js`). A guest waiting off any edge is
  counted on an edge chip, and a tap on it looks right at them (`look`). Trouble pulls the look to it.
- **A table is one stop, and one chip** (the owner, 2026-12-08: "let the tables order all together so you don't need to take 4
  peoples orders", and "so many buttons crowding the screen"). In the sim a visit to anyone at a table takes every order
  there, hands over every drink on the tray that someone there is owed and (`bus`) clears every messy
  seat. Tablemates nearly done drink up and order the round together (`tables.roundS`). On screen a table shows one chip:
  a hand and the drinks owed with counts. A stool guest ready to order shows a hand and no words, and a
  name tag is hidden beside a bubble until the drink shows on them. Parties are spaced at the door (`arrive.gapS`).
  Do not add a bubble a guest at a table again.
- **No two chips overlap** (the owner, 2026-12-09: "The biggest issue I have with the game right now is that the buttons to
  interact with each guest are overlapping. We need to solve this"). A guest at the bar wears their chip over their own head,
  and it is the picture alone: a hand, or the drink, with the face. Words stay only for a ride home and for trouble. Every
  chip over the room is listed each frame (`chips` in `play.js`) and `spread` pushes apart any two that touch, with the CSS
  `translate` property. A new chip over the room joins that list. The browser check counts overlaps and wants none.
- **What a guest says can be read** (the owner, 2026-12-28: "speech bubbles drawn on top of the hand and drink chips"). It is on the screen in full, over every chip, and takes no tap.
  IT STAYS OVER WHO SAID IT (the owner, 2026-12-29: "It should always remain over the person who said it"): `stepSays` in `play.js` places it every frame, after the room is drawn, as they walk and as the view moves,
  clear of the lines already up, their own chip, their face and what is fixed to the screen (`SAY_FIXED`: a new fixed thing joins it). ITS TAIL POINTS AT THEM (the owner: "a small tail on a guest's line pointing at
  who said it"), one shape with the bubble, and short of anything that is tapped or read. Transforms only: the screen is measured four times a second, never each frame. When they go off the screen the line fades.
  TWO GUESTS TALK AT ONCE AND NO MORE (the owner's yes, 2026-12-29): one more waits for a place, up to `SAY_WAIT` (3 s), then shows over its guest or is dropped. Only one waits, never a queue. A new line goes through `floatAt(..., 'say', id)`.
- **A full bar has a line at the door** (the owner, 2026-12-09, picking it from a list of ideas: "4,5, and 2 for sure"). A
  party with nowhere to sit waits inside the door (`S.line`, `joinLine`, `stepLine`; `config.js` `door`) and is no longer
  turned away on the spot. One figure holds each party's place (`lineSpot`, along the front wall and clear of the sidewalk
  sign). They sit the moment enough seats are free and clean, so clearing a table moves the line. They leave after
  `door.waitS`, a line of `door.lineMax` parties turns the next one away, and last call sends the line home; each of those
  counts as turned away. The booked party still sits as it can. The chalk chip says how many are waiting, and the lamp
  inside the door is there so the line can be seen. A party in line takes no tap and has no bubble.
- **Cash is left on the table** (the owner, 2026-12-09, picking it from a list of ideas: "4,5, and 2 for sure"). A guest who
  is done does not wait to be settled up. They leave what they owe and the tip where they sat (`settleUp`, `S.cash`) and walk
  out by themselves. There is no `tab` state, no tab bubble and no tab stop: do not bring one back. The money counts toward
  the take when you or anyone on your staff comes within `cash.reachM` of it (`stepCash`), or when the seat is cleared
  (`bus`). A table keeps one pile, in its middle (`cashSeat`). What is still lying there when the last guest has gone is
  swept into the till in `close`, so none is lost. The Clear chip turns gold and shows the sum while cash is under it: no
  second chip. Someone who storms out, is thrown out or is caught in a brawl still pays at once, with no tip (`payTab`).
- **Patience is a face, not a ring** (the owner, 2026-12-09, picking it from a list of ideas: "4,5, and 2 for sure"). Every
  guest bubble, every table chip and the door chip carries a little face (`moodFace`, `moodOf` in `play.js`): happy, flat,
  frowning, fuming. It is the share of patience left, and a table or the line shows its least patient guest. The bubble's
  ring takes the mood's colour and no longer drains. The face is drawn by the page from what the sim already keeps: it adds
  no state and no command. A guest at a table still has no bubble of their own, so the face is on the table's chip.
- **Everything levels up, and every level is seen** (the owner, 2026-12-09: "upgrade everything in their bar", "I don't
  want people maxing out their upgrades quickly this is meant to be a long game", "10 levels is good", "most things should
  be price"). Thirteen pieces (`CONFIG.upgrade.pieces`) have ten levels each, bought after hours with the `level` command.
  Nine levels cost cash alone. Only Legend, the tenth, waits for the last chapter. Keep these true:
  - Each level adds one thing you can point at in the room and keeps the rest (`lvOf` in `room.js`, `room.lvOf` in
    `render.js`, `setTableLevel` for tables). A new level with no new look is a bug.
  - Level 1 of the OPEN sign is the boxed neon sign the owner approved. The ladder above it follows the owner's photos.
  - No star hangs over the room. A level is picked from its row in the shop's Levels tab. Only the picked piece wears its
    star, and a tap on the room closes the card.
  - Buying closes the card and plays the moment in the room (`leveled` in `render.js`): the old piece shakes, dust, the
    new one drops and bounces, stars, the till, a cheer. The room is built without the piece while it plays (`buildRoom`
    `skip` and `only`), so tag new geometry with `tag(id)` or `padd(id, ...)`.
  - All thirteen but the floor do it: the tables are lifted out of the decor, the jukebox, TV and pass out of the bought
    upgrades. The new model is never seen before the dust. A light is never copied for it.
  - The moment stays under 150 draw calls. Prices and steps come from `CONFIG.upgrade`, never from copy.
- **Complaints are hints, said on the way out** (the owner, 2026-12-09: "I just want you to be able to see and recognize
  complaints yourself as just like tiny tips or hints", and 2026-12-10: "nightly but they don't have to be very frequent
  and it could just be a speech bubble as someone is leaving"). A guest who has paid sometimes says one line about the
  lowest piece they met, or a thing the pub lacks (`grumble` in `sim.js`, `CONFIG.complaints`). Keep these true: a few a
  night at most, well apart, never the same subject twice in a night. It is only a speech bubble: nothing lights up,
  nothing is owed, no stars are lost. A piece at Fine or better is never complained about. No dice: who speaks comes from
  their id and the night.
- **No guide opens by itself.** The goal line is part of the HUD. How it works is behind the menu.
- **The name is Run The Pub** (the owner, 2026-12-03: "I want the game to be run the pub and I don't want to
  use bar tycoon"). Never "tycoon" in its name or copy. The place is a pub in player copy; the counter is still
  the bar. The folder, the URL `/bar` and the server's `bar_` names stay.
- **A little more pub, not a theme** (the owner, 2026-12-03: "I don't want to go full pub theme, but I want it to
  have a little bit more of a pub feel"). A new pub starts with warm amber neon and the old plank floor, and its
  name hangs on a painted sign by the door. It still reads as a dive at the start (the crowd is tuned on that).
- **The signs can be read, and they belong to the building** (the owner, 2026-12-09: "The name gets cut off on the bar sign
  and I want the open sign to look like a true open sign", then "they need to be at the right perspective and angle to fit
  into the scene"). The name board breaks a long name into two lines and shrinks the letters to fit inside its border. It
  hangs out from the front wall on a bracket, as a pub's sign hangs over the street. OPEN is a neon sign square in the wall
  over the door: a black board, red tube letters, a blue tube round it, cold and grey when shut. Both lie on the room's own
  axes. Never turn a thing in the room to face the camera: it reads as a sticker. Make it bigger instead.
- **The opening** (the owner, 2026-12-03): a short movie before the very first night (you grew up in the bar,
  Uncle Ray hands it to you). It is story, not a guide: once per device, Skip always there, the night waits
  under it, a bar further on never shows it. Its script is `config.js` `story.opening`; play.js stages it.
- **Nothing in another game's folder is changed or loaded**, except the site's shared account
  (`/arcade/auth.js` and `auth-ui.js`, the sign-in every game uses). Money and ads are other agents' work.
- **One phase at a time.** Do not start a later phase without the owner asking.

```
node --test bar/test/*.test.mjs
node bar/headless.mjs --nights 20
node bar/check-posture.mjs
node bar/test/check-browser.mjs
node bar/test/making-browser.mjs
node scripts/check-dashes.mjs bar
node scripts/check-cachebust.mjs
```

## The living bar

The owner, 2026-12-29: "People should have to go up to the food window to order I think. And maybe they have to go up to the bar to order also and then sit
down. That would make it more realistic and less running around", "I also would love it if guests could grab a drink from the bar and then go play pool or
darts", "Tables need to be cleaned and glasses need to be collected but you should be able to assign one of you staff to buss tables". Held by
`bar/test/living.test.mjs`. Keep true:

- TWO SETS OF RULES, ONE `sim.js`. A night says which it is on in the first line of its log (`[0, 'rules', 2]`), and a log with no such line was begun
  before there was one and is played on 1, on the page and on the server. `CONFIG.before` holds the numbers that changed, `cfgFor` puts them back, `S.rules`
  is unset on an old night. `bar/test/old-nights.json` was played by the old game: `rules.test.mjs` wants every one the same to the checksum. RULES 3 (2026-12-25) are
  a price for each drink, held the same way by `old-nights2.json` and `menu.test.mjs`. A change to what a night does needs the next number and this again. Never change
  what 1 to 6 does to a night already played. RULES 4, 5 and 6 are Originals (`old-nights3.json` and `lab.test.mjs`, `old-nights4.json` and `fame.test.mjs`). RULES 7 (2026-12-29) are the shop before you open (`old-nights5.json` and `early.test.mjs`). RULES 8 are the recipe book (`old-nights6.json` and `recipes.test.mjs`). `begin` in `main.js` puts a night not begun yet on today's rules.
- COUNTER SERVICE. A guest keeps `seat` all visit and may be away from it: `place` at the bar or the food window (`placesOf` in `map.js`), `spot` at something
  to do (`funSpots`). A stool orders from the stool. A table sends ONE up for a `round`. `standAt` is the only place that says where you serve somebody.
- ONE TAP IS WHATEVER COMES NEXT with that guest (`meet`): take it, go and pour it, hand it over. A single drink is walked over by itself when it is poured.
- THE TRAY IS FOR A ROUND, and for the server. Empties go in your arms (`player.dirty`), never on the tray. It slides away when there is no round (`trayaway`).
- A SERVER IS TABLE SERVICE. Nobody is served at a table with nobody on Tables. Past `service.perServer` guests asking, the next table sends one up.
- ONE FLOOR. `claimed` is what a hire has promised, `mine` what you tapped. What a hire has poured is never made twice (`inHand`). `goalOf` never tells you to stand
  still while somebody has waited. A hire's job is `V.job` (`CONFIG.jobs`), set by the `job` command, kept as `bar.jobs`. The bell is `bell`. The door's nights
  are `bar.door`, ticked with `door`.
- GUESTS WALK ROUND THE FURNITURE (`createWays`): half metre squares and one map a destination, sums and comparisons only.
- THE CAST (`CONFIG.cast`) is twenty five strangers by fixed ids, each pub's own from its seed (`castOf`, `bar.cast`). No hearts, nothing to collect. Mabel is the
  one guest who minds the weather. Jordan's betting is talk: the player never bets.
- THE CAST COMES WITH THE NIGHT (`cast.js`, asked for by `living.js`, and Play waits for it). `createTroupe` in `living.js` is the one place that draws them, and
  everybody in a big pose. Without it a stranger is not drawn at all, never drawn as somebody else first. A night picked up with one of them in it waits for them
  behind the loading screen too, because they can be seen through the glass.
- A POSE IS DRAWING ONLY. The rules clear a seat the moment a hire gets there. The page gives it a wipe and then has them hurry along the way they really went
  (`staff` in `createTroupe`), so no rule waits on a picture.
- A tap on a stranger's name says one line about them (`ABOUT` in `cast.js`) above Cut off. Their small picture is on their bubble until their first drink.
- The numbers were set by the auto-player at quick hands and at a person's pace (0.8 seconds to look). Every hire that pours has to earn its wage as a first
  hire. Measure both before moving one.

## The loading screen is in the page, not in a script

The owner, 2026-12-10: a black page while the game loads "looks broken". `#loading` in `index.html` is markup and CSS only, so
the pint pours before any script has arrived. `main.js` adds `body.ready` after the room's second drawn frame and removes
the cover. Keep it script free, and keep the lift tied to a drawn frame, not to a timer.

## A pub from a newer page

A page can stay open past a deploy, so it can load a pub with a piece, a finish or a kind of spot it has never heard of. Keep
true: it skips what it does not know (`cfg.items[it.id]` can be nothing: ask before you read it), never drops it from the save,
and never sells or moves it. `bar/test/newer.test.mjs` holds it.

## A new pub opens with four stools

The owner, 2026-12-10: six stools was "a little too hectic for the first night". The fifth and sixth are bought after hours
(`CONFIG.expand.stool5`, `stool6`), and the longer bar waits for the sixth. A bar saved before this has no `stool5` field,
and `upgradeBar` gives it both, so it keeps its six. The eight stools keep their order in `buildMap`: an older replay
seats guests by index.

## The first nights are smaller and shorter

The owner's call (2026-12-11): "make the first few nights a little faster too? Maybe less people so it's not so
chaotic at first", and Chapter 1 takes four nights. `early` in `config.js` has one row a night from night 1: times the
crowd, times the length of service, times the goal. `earlyOf` in `sim.js` reads it. Keep true:

- A night's length is `S.serviceS`, never `cfg.night.serviceS`. Arrivals, the clock and last call all follow it.
- A test that scripts night 1 must not assume a full-length night or a busy door.
- The auto-player opens Chapter 2 after night 4 in most pubs and never later than night 5 (a test holds it). A price
  or crowd change that breaks this needs the owner.

## The night in progress follows the account

The owner's call (2026-12-13): a finished night follows you to another phone. A night is filed only at Open tomorrow,
so until then it is the command log and tick in `rtbar.mid`. Signed in, that also goes to the account (`store.sendMid`,
`POST /api/bar/mid`, table `bar_mids`, SQL 201) and comes back with `state` (`store.takeMid`). Keep true:

- It is sent at rest only: the night card comes up, the page is hidden or closed. Never on a timer. Never the same
  one twice. A test reads `main.js` for this.
- The server keeps it and never trusts it. It is only a log the page plays again, and the night is still played on
  the server when it is filed.
- The furthest tick wins, on the device and on the server. It is handed out only while the pub is on that night and
  has that seed.
- A database without 201 must change nothing: the load works and the night stays on the device.

## Leaving stops the night, and coming back is gentle (`rest`)

The owner's cozy plan (2026-12-22): "Auto pause. The night stops by itself when you leave the app", and "Welcome back card.
The night, the time, who is waiting, your take against the goal. Then a three count before the clock runs". `rest` in
`play.js` is the pause: `away` while the page is hidden, `card` while the card is up, `count` for 3, 2, 1. Keep true:

- The pause is the page not stepping the sim. No command starts or ends it, nothing in `sim.js` knows of it, and a replay
  matches. The one thing sent is letting go of a held pour or key, as a lifted finger would.
- `rest` is not `paused`. `paused` belongs to the cards a player opens, and closing one must never end a rest.
- The card comes up after `CONFIG.rest.awayS` seconds away (read off the wall clock, because a sleeping phone stops
  `performance.now`), on Continue into a night under way, and from Pause in the menu. Only in service or last call. Never
  before the sign is flipped, after hours, over the night card, over another card or for the auto-player on Continue.
- It is not a guide. Every number on it is read from the state as it opens, and its line is `goalOf`.
- The night never runs until the count is done. Leaving during the count puts the card back. A tap
  at any moment skips it, with no dead time at the start.
  Reduced motion goes straight on from the button.
- Keeping and sending the night (`keepMid`, `store.sendMid`) has its own listener, and it runs first.
- The sound sleeps while the page is hidden.
- On a sideways phone the card docks right like `#padCard`, and the count sits in the gap of the top bar.
  Elsewhere the count sits on the open floor, below the guests at the bar. A guest at a table can still be under it for a moment.

## People are drawn between ticks

The owner's call (2026-12-13): "smooth out all animations". The sim moves people ten times a second. `glide` in
`render.js` draws a figure part way from last tick's spot to this one (`ui.alpha` from `main.js`). Keep true:

- A figure the sim moves takes `glide: true` in `putFigure`. One the page moves each frame (the visitor, the street,
  the opening movie) does not.
- Anything in the page that sits on a person (a bubble, a ring) asks `renderer.where` for the spot. `p.x` alone lags
  or leads the body.
- The camera follows the glided bartender, not `P.x`.
- This is drawing only. Nothing in the sim reads it.

## The small moments are drawing only (`juice.js`)

The owner's call (2026-12-13): a cozy phone game, "smooth out all animations", softer screens and juice on every
serve. Coins hop to the till, a glass slides to its guest, a perfect pour sparkles and sings, the goal has its moment,
the night card counts up. Keep true:

- Nothing in `juice.js` is read by the sim, and no effect changes a number. The night card holds every word from the
  start: only how it arrives is staged, and a tap shows the rest.
- A phone set to reduced motion gets the end state at once.
- Each piece is placed with `left` and `top`, so its animation owns `transform`.
- A serve or a tab that lands behind the pour view is held (`fxLater`) and shown as the room comes back.
- The buzz is Android only. Nothing may depend on it.

## A tap on the way to a guest is done next (`then`)

The owner's call (2026-12-14): input buffering. The page sends `then` for a tap on a guest, a table to clear or a
station. While the task in hand is a guest or a table, the tap waits its turn (`player.queue`, up to
`CONFIG.player.queue`). Otherwise it is a plain `use`. Keep true:

- `use` itself is unchanged, and the auto-player sends only `use`, so an older night's log plays as it did.
- A walk of your own (`goto`, `steer`), a plain `use`, a fight, a card or a station in hand clears what was waiting.
- A queued task whose guest has gone is skipped. A queued guest shows a dashed ring (`.bub.queued`).

## Impact frames are for the big moments only

The owner's call (2026-12-14): yes to impact frames, used gently. `impact(ms, px)` in `play.js` holds the room still
for a beat and nudges the picture. It is called for the goal met, a new chapter and a punch. Never for a serve, a
pour or a tab: this is a cozy game. The sim is only stepped a beat late. Reduced motion gets neither.

## The home is the pub from the street, at golden hour

The owner's call (2026-12-22), of another game's golden hour scene: "Option 3 and make no mistakes and I want maximum
detail". Option 3 was a street view for the home, then that look in the live game. `front.js` is the rest of the
building the cutaway room leaves out: a brick front with real openings, a timber shopfront with the pub's name on the
fascia, an upper floor, a cornice, a roof and a chimney, the east side, lamps, string lights, baskets. Keep true:

- It is up only for the street view (`ui.movie.front`, `homeFront` in `main.js`). While you play, in the Look panel and
  in the opening it is hidden. The Look panel and the opening stay at night. Play has its own light (the next section).
- The room behind the glass is the live room. Never paint a picture of an interior on the shopfront's glass.
- Golden hour is a low sun and a sky fill (`sun`, `skyFill` in `render.js`), the street's shared
  fill (`setStreetHour` in `street.js`), and a sky painted in one shader in big pixels. No picture files.
- The front follows the pub: its name, its width (`map.w`), a patio's way out, snow in winter. `frontKey` says when
  to build it again. The two room signs move for the street view and go back (`room.nameG`, `room.openG`).
- OPEN hangs in the window to the right of the door (the owner, 2026-12-22: "Can we put the open sign in the window to
  the right of the door"). It is the room's own sign at its own level, moved behind that pane and sized to it
  (`openSpot`). That pane has no upright bar, the tubes draw after the glass, and you stand to the left of the door so
  nothing covers it. In play the sign is still over the door: the cutaway room has no window.
- THE FRONT IS YOUR PUB (the owner, 2026-12-22: "the bar exterior also matches your bar and I want it to resemble a
  much dive-ier bar to start and it should change to reflect your bar as you upgrade"). `frontGrade` is 0 to 1 from the
  pub's levels and its chapter, and `STEPS` in `front.js` says where each thing arrives. A new pub is a dive: bare
  timber, a ply board with the name stencilled on, boarded top lights, a taped pane, one bare bulb, dark rooms, a bin
  and crates, a tag on the side wall. The Door and sign level paints the shopfront (level 3, as inside) and the Lamps
  level hangs the lights. The vibe picks the paint (`PAINTS`) and the neon in the window (`paintNeon`). A new thing on
  the front gets a step. Never show a smart front on a pub that has not earned it.
- The front costs about 14 draw calls (stone, iron and leaves share a batch, upstairs windows are one sheet, glows are
  one set of points), and the sky one. Measured on a wide screen: 84 for a new pub, 94 mid, 106 for the widest at
  level 10 and 115 with that one furnished and staffed.
- The Look panel goes inside, because you pick clothes by looking at yourself.
- A PUB LEFT WITH A GLASS UNDER THE TAP still has the street for its home and you in its Look panel: the pour is never drawn while the page has its own camera (`ui.movie`).
  It is there again in the first frame back in.

## The next view is ready before you are taken to it

The owner, 2026-12-24, on a phone: "When I go to pour the screen freezes like this sometimes before jumping to the pour screen. We need to smooth out these
transitions so it doesn't feel glitchy". The first pour built some thirty shaders in one frame, with the room's buttons already gone. Keep true
(`bar/test/view-switch.mjs`, run by the browser check):

- THE ROOM'S BUTTONS, SIGNS AND LIGHT GO IN THE FRAME THAT DRAWS THE POUR (`renderer.povShown`), never on a timer or part way through the move. The same on the way back.
- `ready.js` MAKES IT READY AHEAD: small steps, about a tenth of a frame while you play, one new shader or first draw a frame. `pov.js` `prep` lists what the pour needs. A new
  glass, bottle, material or thing for the tray goes in the set (or in `stuff`) so `prep` finds it. The check counts shaders during the move and wants none.
- NOTHING IN THE POUR IS BUILT WHEN IT IS PICKED. Each glass, bottle and small drink is made once, kept, and shown. A guest's parts are made as they come in (`meet`).
- Not ready is not a freeze: you stand at the station, everything stays, the station you are at stays lit and breathes (`stepWait`, and its button with the station buttons on), and the work is hurried (`waiting`).
- The change is one move: the camera drops as the room goes dark (`#dip`, faded by the browser), and the other view comes up out of it. Reduced motion keeps the fade and drops the camera move.
- `#pour` fades and never slides. Its title is placed by the screen, and a parent with a `transform` carries it to the wrong end.
- THE SAME GOES FOR ANYTHING NEW IN THE ROOM: a pictures' renderer waits for its shaders (`made` in `snap.js`), the shine comes off all at once when its plain twins are made (`lite`),
  and a bought thing with a lamp in it is let in when the room's shaders for one lamp more are there (`brighter`). `lite` looks again for anything new (the pour's file, a new bottle) before the shine
  goes. One shader taken in is something done, so a slow phone is waited for and not sent into a pour that is half made. Knocking out a wall still builds them at once.

## What is in the glass

The owner, 2026-12-24: "The beer and other liquids need more liquid physicis and realistic bubble characteristics". `liquid.js`, held by `bar/test/liquid.test.mjs`. Keep true:

- THE LEVEL IS THE SIM'S. `uLvl` is exactly the fill. Every wave goes up as much as it goes down, and at the glass, where the rings are, none stands more than
  `WALL` off it. Half that inside the band. The top of a beer's head is its level: when a head thins it thins from below.
- Drawing only. It is told how full the glass is and gives nothing back. Every number in it is a look, so none is in `config.js`.
- A KIND IS A ROW in `HOW` or a line in `howOf`. A new drink works without one. A new mixer with gas goes in `FIZZY`, a thick bottle in `THICK`.
- NO CLIPPING PLANES in the pour. The drink is cut at its level in its own shader. A plane there makes another shader of everything drawn after it.
- One call each for the side, the top, the stream, the bubbles, the drops and the ice. Foam is painted on the side and the top, never a mesh of its own.
- A BUBBLE NEVER JUMPS AND NEVER GOES OUT LIKE A LIGHT: it starts from nothing and ends by bursting. The test follows every one of them.
- A glass in the room wears `roomGlass` once its shader is made. A beer says it has a head by 2 (a dark one 4) added to its red. Anything new that reads `DRINK_COL` has to know that.

## Under 150 draw calls, whatever the pub

The widest pub at level 10 had crept to 173 in play and 201 on a full night. Measured now at 1440x900: 66 for a new pub, 87
for the widest at level 10, 97 at most over a whole night with it furnished and staffed, and 132 at
the height of an upgrade moment. Phones are lower. The browser check loads a late pub, busy and on the home, and fails past
130. Keep true:

- One material, one mesh. Shapes that stay put and share a material go through `fuse` in `room.js` (taps, lamps, stools,
  signs, walls), not a mesh each. A box with a painted face is a `boardGeometry`: a plain box with six materials is six calls.
- An upgrade is drawn alone only while it rises. Then its two batches join everyone else's (`settleUpgrades`), so its boxes
  go in `b` and `m` in `drawUpgrade`. Anything put straight in `g` costs a call for good.
- Everyone is nine draw calls, one a family of parts (`FAMILY` in `figure.js`): all the heads, all the hair and hats, all the
  limbs. A new outfit, hairstyle or shoe is a shape and a painting on its family's sheets and costs nothing.
- Light that adds nothing (`opacity` 0) is hidden, not drawn. Hide the glow, never the lamp: a light that goes off builds
  the shaders again.
- The page is weighed in the same check: every file of ours asked for until the loading screen is gone, gzipped as it is sent, under
  496 KB for a new pub (`START_KB`, 478 now) and 531 for one that owns any of the twelve pieces (`FULL_KB`, 513 now, and 529 with four drinks of its own in the book). The dartboard every pub has is not one of them. See "What the home waits for".
- `window.__bar.info().calls` is what counts. `census()` says which part of the scene to look in.

## What the home waits for

The owner, 2026-12-24, of the start weight: "trim as much as we can and then let's keep building". It was 603 KB for a new pub and 639 for one
that owns everything. Keep true:

- `main.js` is the boot, the account, the home and the loop. EVERYTHING A NIGHT NEEDS IS `play.js` (the HUD, the chips, the keys, the cards, the opening, the
  shop) with its half of the styles, `playstyle.js`. It is asked for as the loading screen goes. New code for a night goes there. `hub` is what main.js lends it.
- A TAP THAT NEEDS IT WAITS FOR IT (`needPlay`), and goes ahead however many tries that takes. Never a button that does nothing. `?play` waits behind the loading screen.
- A LATE FILE COMES THROUGH `late.js`, never by `import()` or an `import` line in another late file. Many browsers remember that an address failed for as long as
  the page is open, so a second try has to go by a new one. CI's older Chromium does, and the first retry here hung for good on it (2026-12-24).
- A part of the page the home does not show is marked `data-play` in `index.html`. It is out of sight until its styles are in.
- NOTHING IS EVER SEEN TO TURN UP (the owner, 2026-12-24: "Everything needs to load smoothly and not look like a glitch or buggy"). A pub that owns any of the
  twelve pieces has them behind the loading screen (`lateIn`). If the network will not give them up they are held (`holdNew` in `room.js`) and set out as you go in or
  while the page is put away (`setOut`), never while you look. `goingIn` is all the first look inside can show: the night, the pieces, the pour, the act, the shop.
- A BUTTON WHOSE CODE IS STILL COMING goes through `wait`: down at once, and past a third of a second it breathes (Play turns a ring and says One moment). Then it goes straight in.
- A wait with an end to it is `atMost`, counted in short steps. One long timer gives up the moment a phone is done drawing the first room, with the file already there.
- A picture made by `snap.js` leaves its place as it will be and comes up softly. The faces the next cards show are taken ahead (`warm`, `faces`).
- `three.min.js` is the vendored three.js with the parts the pub does not use left out, not a line changed. Every file here imports that one. Using a part for the
  first time means running `bar/test/cut-three.mjs` (needs `bun`, fetches nothing) and bumping it: `bar/test/start.test.mjs` says so. It is not a build step.
- The sign-in panel (`/arcade/auth-ui.js`) comes late too (`authPanel`). `auth.js` does not: who is signed in decides which pub this is.
- `sim.js` and `config.js` stay whole. The server plays nights with the same two files. So the long comments of everything in the start are in `WHY.md`: the first
  sentence stays in the code and ends `(WHY.md)`, the rest is there under the line it belongs to. A new long story goes there. In `sim.js` and `config.js` a comment past
  about 75 characters is there whole (2026-12-25), and the code keeps its name or only `(WHY.md)`.

## Names we will not put up

The owner, 2026-12-24, asked for a bad word filter on pub names and the dog's: "Yes please". The list and the matching are `names.js`, asked by `nameOk` in
`sim.js`, so the page and the server give one answer. Keep true (`bar/test/names.test.mjs`):

- A name is refused where the command is applied: the old one stays, and a log that carries one still replays. The page asks first and says so in one line.
- Slurs and strong profanity are held back, through the usual dodges. Words a pub sign has always had (cock, ass, hell, damn) pass. Whole words, so Scunthorpe is fine.
- A pub moved into an account has its names asked about too (`claimable`). One already saved is never renamed on load.
- The list is in that one file. It is never shown, and no copy quotes it.

## How a piece is made

The owner, 2026-12-22: "We need alot more detail and refined furniture and decorations". Every piece, fitting and bought
upgrade was a few plain boxes. Now each is built from the parts a real one has. The next piece must match. Keep true:

- Four files. `props.js` is the bench: a batch (`Prop`) that makes boxes with eased edges (`bx`), turned shapes (`lathe`),
  bent bars (`tube`, `rod`, `hoop`), sawn shapes (`sawn`), frames (`mould`) and leaves. `art.js` is one sheet of pixel art with
  every small picture on it. `pieces.js` is the furniture and the wall pieces. `outdoors.js` is what stands in the street and on
  your front, called by `street.js` and `front.js`: `bench(w, s)` takes the batches it goes in. The building's own fittings
  stay in `room.js` and the bought upgrades in `drawUpgrade` (`render.js`).
- DETAIL COSTS NO DRAW CALL. Everything goes in the three batches a room has already: `B` painted, `M` metal, `G` glowing. A
  painted face points at its own corner of the sheet (`t: { front: 'dart' }`, `pic`, `mat`). Never give a piece its own
  material, texture or mesh.
- Shape for the outline, paint for the surface. Anything that shows against the floor at phone size is shape: a chair's
  back, a foot ring, a pocket. Stitching, joints, wear, labels and lettering are painted. A phone shows about 40 dots a metre,
  so a part thinner than 2 cm is only for the close look. Give it a strong colour or leave it out.
- Say what a thing is made of (`as(WOOD)`, `CROSS` for wood standing up, `PLAIN`, `CLOTH`, `STONE`). That picks its grain.
- Stand it at its middle with `go(x, y, turn)` and build it facing south. Inside, x is right, y is up, z comes out of the front.
  Seats stay at 0.5, tables at 0.8, a high top and the bar at 1.1: a guest and a glass stand there.
- Humble first. A level 1 piece is worn, patched and wooden, and each level still adds its one thing (`lvOf`). Never put a
  higher level's part (brass, a cast foot, panels) on a lower one.
- Nothing painted says a price, a score or a stock. A bottle is drawn only by `bottles.js`, so it is always one you have. The
  wine fridge is hollow for that reason.
- The wall on the east is cut away while you play. What hangs there keeps only the faces
  that look into the room (`facing`), and its lit parts. Over a window it hangs off the frame.
- Pieces used more than once are made once: `stamp` for a chair or a stool, and `drawPiece` keeps every finished piece.
- The shop takes its pictures from the same models, framed to fit. A long flex or a tall rod makes the whole picture small.
- A SHADOW IS DRAWN FROM THE BIG TRIANGLES ONLY (`thinShadow` in `props.js`): it sorts a mesh once and leaves the beads and
  bevels out of the shadow. A new batch that casts one goes through it. A bottle in the room has 11 sides, in the pour 24.
- A piece is a few hundred to 1500 triangles (the pool table is 2300). They are drawn twice, once for the shadow. The late
  pub, furnished and staffed, draws 174,000 with six guests in and about 400,000 with fifty: people are most of it. Setting out the
  biggest room takes about 30 ms on the check's machine.

## How a person is made

The owner, 2026-12-22, of the furniture pass: "I would love to apply this detail to the characters as well". `people.js` is who
somebody is and how they move. `figure.js` is what they are made of. The style is still the settled one: smooth
bodies, painted pixels, every head one size, no prints on a guest. Keep true:

- A NEW LOOK COSTS NO DRAW CALL. A shape goes in its family's list and a painting in its sheet. Never give anyone a mesh, a
  material or a texture of their own. All of a family's shapes share one grid, so a shape may leave a surface out (null) and
  can never add one.
- NEAR AND FAR ARE ONE SHAPE. The same function is read on a fine and a coarse grid, so a shape has to read in the
  coarse one: a lock, a hem or a brim needs three columns of it. Do not make a second model. `people.near` is
  for the Look panel, the opening, portraits and the pour. The room, the street and the home's front take the coarse one.
- The room is seen from above, 30 to 100 dots a person. Hair, hats, collars, shoulders and big blocks of cloth are what tell people
  apart there. Fine lines near a crown or down a sleeve crawl or read as dirt.
- A person is about 5,500 triangles in the room. There can be fifty-five of them. Count before adding to a coarse grid.
- A surface runs u to the right as you face it and v up, or it is lit from behind. Mirror one with `mir`.
- Paint has four slots and `inkAt` reads them. The slots mean something else in each family: read the note over it.
- The numbers of the tops (`TOPS`) are used by saves' clothes (`PATTERN`), regulars and `COATS` in `render.js`. Add to the end.
  0 to 13 and 21 to 31 may be dealt to a guest. 14 to 20 are the gift's and only you wear them. 32 to 34 are regulars'.
- Cloth over cloth needs room: an apron over a jacket is the thick one (`THICK`), a coat sat down in stops at the lap
  (`coatSit`), a skirt sat down in goes over the knees.
- THE EIGHT REGULARS ARE KNOWN ACROSS THE ROOM by one thing each (`KNOWN` in `people.js`): a red flower, yellow oilskins, a
  trucker's cap and an orange gilet. They are found by the shirt in `CONFIG.regulars`, so changing that shirt means
  changing the key. The people of the story are found the same way (`CALLERS`), by the shirt in `CONFIG.story`.
- Who a guest is comes from `look` alone, with no dice and no clock. A hat for the weather goes over the hair they have
  (`opts.hat`). It never changes who they are.
- Eyes are mostly iris, with one light on the same side of both. More white is a stare. Drunk is warm: lids, a flush, a big smile.
- A glass meets a mouth because `reach` works the arm out. A new gesture with a hand somewhere real uses it.

### The cast

`cast.js` is the strangers and Ellie: who each is to look at, the one thing they carry, its small flat picture, and the poses past the everyday ones.
Names and three looks are the owner's: Coby has medium length brown hair parted in the middle (hair 33), Ellie is a blonde girl, Jordan has short hair
(34), a beard and glasses. `bar/test/cast.test.mjs` holds them. Keep true:

- IT LOADS LATE and nothing on the first screen imports it. `castOf(id)` gives a member or null. `createCast(world)` draws them: `begin`, `put`, `end`.
- A BODY COSTS WHAT ANY BODY DOES. What they carry is one mesh, one call (Gus, Jordan and Ellie have two). A pose's own thing (a cue, a plate) is one more, however many
  of them are out.
- `opts.pose` is apart from the mode. The body stands, walks or sits by its mode, and the pose has the last word on the arms. `carry` and `cheer` are
  old modes too, and those are untouched. Loading `cast.js` fills `POSES` in `people.js`; without it a pose is the everyday one.
- Nobody snaps into a pose. `strike` eases in, across and out, and what a hand held goes down as a pose wants both hands. A new pose must loop.
- `wear.known` is the brush the regulars have (`KNOWN`). `her: 1` is the softer look for a hairstyle that is not in `SOFT`.
- Anything they hold is far bigger than life, so it reads on a phone. Hats tip back, or the room only sees the hat.

## A night opens at golden hour and fades with the clock

The owner's call (2026-12-22): golden hour as a street view for the home, "then that look in the live game". The pub is
open 6 PM to 2 AM, so a night starts in low sun at 6, goes red and long by 7:30, is blue by 8 and is night from about 9.
The curve is `CONFIG.light`, `dusk.js` reads the sim's clock against it, and `lightRoom` in `render.js` sets the lights.
Keep true:

- Drawing only. Nothing in `sim.js` reads the light (`bar/test/light.test.mjs`). It follows the clock on the wall, so a
  short first night gets the whole evening too. Before the sign flips it is 6 PM. Closed and after hours are night.
- No light is added, removed or switched on and off. That builds every shader again and stalls a phone. The hour only
  changes the strength and colour of the lights already there.
- THE SUN COMES IN THROUGH THE SHOPFRONT (`sunlight.js`). The panes and the door that light the floor are the ones on the
  home's front (`frontHoles` in `front.js`), so a change to the shopfront moves the light with it. Every lit material
  works it out in its own shader (`patchSun`, which must run before the first material is made). A strength of 0 skips
  it: the home, the pour, the portraits and a room after dark never ask.
- The numbers every material shares are typed arrays. three.js copies a vector or a plain list for each material, and
  then one write would not reach them.
- What stands on the floor has a soft shade under it (one draw call, all night) and a long shadow while the sun is in.
  A new piece gets its height in `shadeOf`. The beams and the dust are two more draw calls, only while the sun is up.
- The street has named hours (`STREET_HOURS`). 'night' is play after dark and 'dusk' is the home: leave those two alone.
  The neighbours' windows come on one at a time (`windows`), and at 1 they are as painted.
- The weather still reads. Rain lets no sun in and turns the street grey, snow pales it (`CONFIG.light.weather`).
- The home, the Look panel and the opening take nothing from this. The browser check holds the home's numbers.

## Relief, wear, shade and glow

The owner, 2026-12-24, of a list of rendering terms (normal and roughness maps, occlusion, rim light, bloom, light through things, haze, caustics): "I'd like to use
them". Drawing only. The story is in `WHY.md`. Keep true:

- A FLOOR OR A WALL IS `hewn` (`room.js`): its relief is worked out from its own painting (`reliefOf` in `relief.js`). A new floor or wall gets one with nothing to add: paint its joints dark.
  Furniture is cut in the shader (`pixelSurface`), and a painted face is raised by its own light and dark. No new picture for either.
- WHAT STANDS ON THE FLOOR DARKENS IT (`createGround`), in its real outline, and the ways people walk are worn. Say `footing = true` in `render.js` after building something that stands there.
- A GLOW IS `glow()` OR `spill()`, in the room and in upgrades, and `halo.js` draws them all in one call. It never pulses: a pulse means "tap me".
- MEASURED with all of it in: 92 draw calls for the widest pub on a busy night at 1440x900 and 101 for its home (it was 119), because every glow is one call now.
- NO PASS OVER THE WHOLE SCREEN, on a phone or a computer. Real bloom was compared and could hardly be told from the glows.
- `lite` drops the relief, the prints, the light through things and the haze, and keeps the shade and the glows. A new effect asks `isLite()` in its shader and puts it in its cache key.
- In the pour (`pov.js`) the light through the glass falls toward you and takes the drink's colour.

## Outside, every surface has its own grain

The owner's call (2026-12-14): "The surrounding scene has the same texture as the wood flooring. This looks weird.
The scenery needs its own textures to make each element feel natural". The pixel boards are for wood. In `street.js`
each kind of surface is its own batch with its own grain (`GRAIN`): asphalt, paving, grass, roof, snow, paintwork,
leaf, plain. Keep true:

- A new thing on the street goes in the batch of what it is made of. Only wood (`as(WOOD)`: a bench's slats) uses the boards.
- A grain is a few lines in the shader over the same big pixels, not a picture file. Everything is still drawn in code.
- One batch a kind is one draw call. The whole scene stays under 150.
- What stands outside is made like the furniture ("How a piece is made") and joins `Pl`, the street's painted batch, which
  shares the room's art sheet. It is unlit: give the parts their own light and dark colours.
- The bottom of a phone's home is the park across the road. Its path runs between the two trees nearest the middle of that view (`parkGate`), with a bench,
  drifts and footprints in winter and fallen leaves in autumn. Nothing tall goes there.
- The street pays its own way. When it was detailed (2026-12-22) the triangles came out of bottles, bulbs and tree crowns, and
  no view went up. A new thing outside finds its own saving.

## The twelve pieces: spots, finishes and the dog

The owner, 2026-12-22: "I want all 12. I want to give players as much opportunity to customize their bar as we can", then "I like
having a main item in the corner and maybe a couple spots on the back wall", and of finishes "Free to swap once you own". The models
are `pieces2.js`, their half of the painted sheet `art2.js`, the rows `CONFIG.items` (the ones with `styles`). Keep true:

- THE SPOTS are `spots` in `map.js`: the corner, one more along the back wall when a wall goes out, two more for the shop next door, and
  one by the door for the coat stand. A big piece (`spot: 'back'`) stands in a spot and never on the grid. The corner is the far one, so
  what stands there moves out with the wall. In the smallest pub the jukebox moves along under the TV when the corner is taken.
- What leaves a spot is PUT AWAY (`layout.away`), never lost and never sold. Bringing it back is free, in the finish it had. The
  commands are `stand`, `stow`, `restyle`, and `move` to swap two. (`finish` is another command: a night with a card up.)
- A `tall` piece closes the wall spots behind it. What hangs there moves along by itself (`shuffleWall`). With nowhere to go, the piece is not sold.
- A FINISH IS FREE, always. It is `fin` on the item. None, or one the page does not know, is drawn as the first and kept as it is.
  A new one is a row of numbers in `NEW_PIECES` and its name in `CONFIG.items`, never a new model. The browser check wants them all to look different.
- THE DOG is taken in, not sold: `pet`. One breed for good, no number, no money back, and nothing bad ever happens to it. Its card
  (`story.cards.dog`, `once`) comes on the first quiet morning from Chapter 2, and again in a few days if told not yet. A tap on it is the page's own.
- What they do is small and inside the caps there were: `games` (all games together stop at `max`; since the living bar the ones a guest can play give no
  chance of one more, because they are played), `patience` on the piano, `soft` on the sofa.
- What guests do with them is drawing (`goingOn` in `render.js`): hands held out to the fire on a snowy night, a board game lent to a table,
  more coats on a wet night, the dog's head up for a regular. The weather still changes no number.
- WHAT MOVES IN A PIECE IS A RUN OF CORNERS in the room's own meshes (`moves`, `glows`), so all twelve cost one draw call, the light on the
  floor. `thinShadow` puts a mesh's triangles in another order: `bind` finds them again through `userData.order`.
- THEY LOAD LATE for a pub with none. A pub that has one waits for them behind the loading screen (see "What the home waits for"). A piece whose model is not here is skipped, never a crash.

## The entertainment: one night booked, or an act of your own

The owner, 2026-12-23: "I want to be able to hire entertainment", then yes to both a one-night booking and a house act, for a pub pianist
and one guitar, and later a DJ, a comic and a four piece band ("Let's do all of them, more acts first"). Numbers are `CONFIG.acts` and the two `events` with an `act`. `bar/test/acts.test.mjs` holds each rule. Keep true:

- THE SIM KNOWS WHO IS ON AND NO MORE (`S.show`: who, whose, what they keep and tip). Where they sit, what they play and how the room
  takes it is drawing (`acts.js`), worked out from the pub's clock, so a page that comes back finds them where they should be.
- A one-night act is an event: booked and paid the night before, one booking a night, never on a big night. No piano or no stage left on the night: the money comes back.
- THE HOUSE ACT (`act` command, `bar.act`) is found with an ad and June's list. A fee once, a wage only for a night they play. They have
  the night off, unpaid, when anything else is booked. They play a big night if it is one of their days. They are no hand behind the bar and count as no hire.
- TALENT keeps guests for one more under the SAME cap as the games (`games.max`). CHARM adds to tips, more on a busy day (`acts.room`). An act
  loses a little on a slow weekday and earns on Friday and Saturday (the owner's rule): changing a number here means measuring that again.
- `photoAt` nights in, a framed photo of them (`frame`, `given`) takes a free place on the wall. Full wall: it waits. It is never sold and never on sale.
  It can be put away and hung again for nothing (`stow`, then `hang` with who is in it), and stays yours when the act goes.
- AN ACT CAN ASK FOR MORE THAN A PLACE (`seats`, `chapter` on its kind, the same as `unlock` on its event: a test compares them). The row
  shows it as a checklist, the job page shows it before an ad is paid for, and an ad never brings one the pub cannot have. A band whose
  seats have been sold does not play: a booking is paid back, a house act is not owed.
- A NEW ACT is a row in `who`, a `kind`, an event, a rating in `booked`, a finish on `frame`, and in `acts.js` a look, who stands where
  (`CAST`), what stands on the stage (`SET`), a pose and a sound (`PLAY`). The hands are posed from the same bars the sound plays.
  The band is seven draw calls: the drums, two sticks, a bass, a guitar, a microphone and the light. The players cost none.
- An act this page does not know is skipped: no show, no hire, and its place in June's list kept, so the numbers sent still point at the right one.
- NOBODY IS EVER BOOED. A weak act gets a few polite claps. Nobody sings or says words, and there are no sound files: the singer has an oh and an ah, the comic a murmur.
- Trivia's host is Ellie (the owner, 2026-12-29). She is free and is looks only (`host` on the event). She changes no number.
- THE DOG'S NAME (`petname`, `called`) goes through `cleanName`, the same as the pub's. Nothing left of it is no name.
- It loads late: `acts.js` on the first night with an act, `staff.js`, `book.js` and `piece.js` a little after
  the pub is up, `gift.js` with its panel.

## The menu is a thing from the pub

The owner, 2026-12-25: "I want to have a legit interactive stylized menu where you can adjust the things you sell plus their prices". Asked, the owner said: the look
"Both, by pub type", "A price for each drink", and yes to all four of taking drinks off and on, food with its prices, a special, and a house drink you name. `menu.js`
draws it, the rules are in `sim.js` ("THE MENU'S OWN HAND"), the numbers `CONFIG.prices`. `bar/test/menu.test.mjs` holds it. Keep true:

- IT IS THE MENU, NOT A FORM ABOUT ONE. A dive, a sports bar and a party spot have a chalkboard in a wooden frame. A pub, a lounge, a wine bar and a cocktail bar have
  a card in a leather folder (`LOOKS`). It is dressed as it is opened (`dress`), stays so while it is read, and a new look says why in one line, once.
- THE CHALK HAND is drawn in strokes in `menu.js` (`LETTERS`): no font, so it is the same on every phone and a price is written before your eyes. A character it does not
  have needs strokes. Every word is there for a screen reader too. The slate, the paper, the leather and the wood are painted once each on a small canvas.
- EVERYTHING ABOUT ONE ITEM OPENS UNDER ITS LINE, on the menu itself. What a line pours is changed there: a line always pours something, so off means something else on.
- `layout.board` IS ALL OF IT: `marks` (dollars over or under the listed price), `star` (tomorrow's special), `own` ({ d, n }, the one house drink). Commands, after hours:
  `mark` (a drink, whole dollars), `marks` (a section, a level), `star`, `dub`. `price` is what an older page sends and still sets a group. It holds from night to night.
- A PRICE IS FELT AS A SHARE OF THE LISTED ONE (`biteOf`), times how much that crowd minds that kind of drink (`feel`), less for what they love. From that one number come
  orders, tips, patience, stars and rounds (`priceMood`), and nothing jumps. At the listed price every one of them is exactly what it was before.
- NO SETTING WINS. Listed is a fine menu. The cheapest and the dearest both lose. Moving a number in `bite` or `feel` means running both kinds of pub again: early and late.
- WHAT THE GUESTS SAY about a price on the menu is worked out with the same `biteOf` the night uses. Never write a line that is not.
- THE ROOM SAYS A PRICE IS STEEP (`createGripes` in `book.js`, numbers `CONFIG.prices.talk`, `bar/test/gripes.test.mjs`). Words only: it reads the night and never touches it, so nothing in `sim.js`
  knows of it. A few a night at most, one a guest, never while anybody else is talking, and never about a price a happy hour has taken back down. Warm, never mean. The eight regulars have their own lines.
  The night card names the one grumbled about most in the same box as the guests with no seat (`#resLost`).
- THE HOUSE NAME IS THE PAGE'S (`christen` in `play.js`): it is put on `CONFIG.drinks` here, so every label has it. No rule reads a name. It goes through `nameOk` where the
  command is applied and in `claimable`, like the pub's own.
- The special is seen in the room: a slate tent on the bar and the board out front (`room.js`). No draw call.
- It loads late with the Staff page, and is there before the tab can be opened.
- No real brands on it, or anywhere (the red bitter and the orange aperitif had real names until 2026-12-25). The ids are old and stay, saves use them.

## Originals: a drink a pub made up

The owner approved the design on 2026-12-25 (drinks you create, in stages, cocktails first). Stage 1 is a cocktail of your own, start to finish. `lab.js` has the rules,
`labpage.js` draws it, the numbers a player reads are `CONFIG.originals`, `bar/test/lab.test.mjs`, `fame.test.mjs` and `originals.mjs` hold it. Stage 2 is the ladder of fame. Keep true:

- AN ORIGINAL IS A ROW in the night's OWN copy of `drinks` (`cfgFor(cfg, rules, bar)`), marked `own`. Never in the shared `CONFIG`: the server plays many pubs in one process.
- IT IS NEVER IN `layout.menu`. An older page would find a drink it has never heard of and stop. It is in `layout.house`, laid over the line by `layHouse` (`map.js`).
- `lab.js` IS RULES, one file for the page and the server, plugged into `sim.js` (`plugLab`), which lends it what it needs. It imports nothing. The server plugs it in as it starts.
- A PUB WITH A `lab` NEVER BEGINS A NIGHT WITHOUT IT. The page waits (`needLab`) wherever a pub comes in, and for a kept night with a `create` in it. `cfgFor` throws if somebody forgets.
- RULES. A night on 3 or below ignores `lab` and `layout.house` whole, and carries both through. 4 was a few days of the ground alone: one pours and nothing else. 5 is stage 1. A pub
  with no `lab` plays the same night on all of them. 6 is stage 2, the ladder: what 4 and 5 had instead is `originals.before`, put back by `cfgFor`. The recipe book is 8. THE CRAFT is 9 (2026-12-29, `craft.test.mjs`, WHY.md "The craft"). The next change to a night takes 10.
- `openOf` IS THE ONLY PLACE THAT SAYS WHAT IS OPEN, by level, by classic or with the cocktail station. Nothing a pub needs waits on a classic: levels go round every one.
- WHAT A HIRE DOES GOES THROUGH `statsOf` AND WHAT THEY COST THROUGH `payOf` (careers, `CONFIG.careers`). `claimable` caps levels, classics and careers by the nights a pub has.
- TRAINING IS WHOLE POINTS KEPT ON `career[role].t`, never on the ratings they came with (`CONFIG.training`, WHY.md). One a person a day, shop open only. `trainNot` says why not, `trainList` is the only list.
- DRINKS NEVER HOLD A PUB BACK (`CONFIG.originals.cost`, WHY.md). Chapter 2 waits on money. Change a price there and run no drinks against careful over 48 seeds.
- THE COMMANDS are `testmix`, `promote`, `train` (role, activity), `choice`, `create`, `advise`, `launch` (named again once, before the critics), `scrap`, and the menu's own `menu`, `mark`, `marks`, `star`. `dub` never takes one.
- THE WORK HAS ITS OWN DICE (`S.lw`), from the pub, the night and the drink. A night with a project is the same night to the dollar. Only the call rate rolls the night's dice.
- THE WORK IS A SESSION AND NEVER HAPPENS IN A NIGHT (the owner, 2026-12-29: "a way for this to not interrupt the daily gameplay"). `craft` runs it while the shop is open, one for each drink a night number, 2 or 3 to a
  drink. All of it is `S.lw`, worked out at once, for the page to play. The question waits inside it, and no answer is a fine answer. One nobody ran runs by itself at the sign (`opening`), so nobody loses one.
  Rules 5 to 8 still work through the night.
- THE TABLES NEVER CHANGE AND ARE THE SAME IN EVERY PUB. An odd mix is said before money moves, and is a real choice (Taste down, Twist up). No dice decide a word.
- THE FOUR CRITICS judge the first four glasses of it handed over on launch night (stage 4 brings them in). A low line is about the glass, never about the player. Every score says why.
- UP TO FOUR OF YOUR OWN ON THE MENU (`originals.menu`, and `menuBy` a chapter: 1, 1, 2, 3, 4), in the rules (`capOf`) and on the page. Each is listed under Your drinks, never twice, and the rest are in the recipe book. It is
  named where it is made: the menu never offers to.
- THE RECIPE BOOK (the owner, 2026-12-29: "After you make a drink, it should go into your recipe book. And you should be able to pull from your recipe book to put drinks onto the
  menu"). It is `lab.d`: every drink that was named and launched, for good, with no limit. Off the menu it keeps its counts, its awards and its price. How many are on the menu is still `capOf`, "so
  choosing from the book matters". Nothing may ever take one out of `lab.d`. `lab.book` is something else: the pairs that were tried, which are the book's back pages (What mixes well).
- ONLY A DRINK ON THE MENU THAT NIGHT CAN WIN (rules 8). Before that one in the cellar could.
- A PLAYER NEVER READS "ORIGINAL" (the owner, 2026-12-29): the tab is "Your drinks". Code names stay. `originals.mjs` reads the pages for it.
- A drink's page says what the crew's advice did to its parts, from the saved drink alone (`z`, the parts, and `cut` for the part left out). What the drink does not say is not guessed at.
- THE BOOK'S PAGE is `recipes.js`, a view of the Originals page. `labpage.js` asks for it the first time that page is looked at, never sooner: it is in no start. It sends the menu's own `menu` command and no
  other. A line is never empty: one of yours that comes off gives its line back to a classic (`under`). A swap from the rail to the cocktails is two commands in one tick.
- THE DATABASE TAKES 32,000 BYTES A PUB (`bar_bars_bar_ck`), and a drink in full is about 560 of them. `functions/_bar/shelf.js` writes the ones off the menu small on the way in and whole on the way out, so
  nothing else ever sees it. It has room for about 190 drinks in a pub that owns everything, more in the rest. New words and new parts of a drink go at the END of its lists.
- A PRICE OVER THE LISTED ONE COOLS THE CALL (the owner, 2026-12-25): fewer ask for it by name, by `originals.priceCools` times the sum every other order goes by. 1 makes the listed price, or a
  little over, the sensible spot. At 0 the dearest price was always the best one. Moving it means measuring that again. Asking less than listed brings nobody extra by name.
- THE LADDER (`originals.fame`, the owner's four rungs): Neighborhood favorite, Best in the city, State pick, Nationally recognized. A rung asks for the critics' total, how many sold, perfect
  pours by YOU, nights on the menu, and high up no critic under a number. `asksOf` is the only list of them: the rules climb by it and the page prints it. One rung a night, never lost.
- A STATE PICK is named every 7 nights and a national one every 28, one drink each, the best score. A spirit wins the top once, so there are seven to win and seven plates.
- FAME IS PEOPLE ASKING FOR IT BY NAME, all of a pub's together under `fame.most`, and one roll an order. It eases after three weeks, to half. THE MONEY IS THE OWNER'S: about 9% more a night with two
  national drinks, four of them never over 12%, and four with no rung about level with four classics. Moving `call`, `price` or `most` means measuring that again (WHY.md, "Word gets around").
- THE LISTED PRICE OF A DRINK MADE SINCE STAGE 2 (`w`) GOES BY ITS RUNG, not its score. One from stage 1 keeps the price its score gave it. Nobody's price fell.
- THE NEVER-OUT LANTERN (`lantern.js`) is the top rung in the room: drawing only, its own late file, no light of its own (a lamp more is a new shader for the whole room), two draw calls. A pub that has
  won any award has the file before the first look (`lampIn` in `main.js`), so nothing pops in. One with none does not wait for it. The night it wins it stays down until the night card has gone (`ui.lamp`), then drops onto its hook and lights.
- THE FIRST TWO AWARDS ARE ON THE WALL (the owner: "a framed clipping and plaque in the room for the lower awards"): a framed clipping, then a brass plaque, in the same file (`lantern.js`), one draw
  call each. ONE OF EACH FOR THE PUB, however many drinks win. `hangs` in `lab.js` is the only rule, read from the awards already saved. Same timing as the lantern: never before the card has been read.
  They have the two places at the kitchen end of the keepsakes' row (`keepAt`), which stay free. No name is on them: a phone cannot read one there, so do not paint one.
- STATE PICK IS A BLUE RIBBON ON THE PLAQUE (the owner: "Blue ribbon on the plaque"): the third thing `hangs` answers for, same file, same timing, one draw call. Never drawn without the plaque.
- WHAT YOU DESIGNED IS WHAT YOU POUR: the draft is seen in the pour's own set (`ui.mix`), with the same colour and the same garnish (`TRIM` in `pov.js`). A new garnish is a shape there and a row
  in `GARNISH`. No shader is made on the way in.
- The page's own table of drinks gets tonight's rows and a mixed colour (`showOwn` in `main.js`), cleared before the rules read it. No rule reads those.
- A drink or a project this page cannot read is kept and not poured, never dropped. An ingredient's place in `ING` is its letter in the notebook: add to the end.
- The test corner is part of the mixers in the room and glows only while the shop is open, when something waits. In a night nothing of a drink in the works shows: no jar, no glow, no sign. A tap on the corner says "We make our own drinks here after hours." and nothing else (`choice-browser.mjs`).

## The shop before you open

The owner, 2026-12-29: "I want to be able to see the tabs before I open the bar as well." The same five tabs, the same sheet and the same commands as after close, up to the
moment the sign is flipped. Held by `bar/test/early.test.mjs` and `early-browser.mjs`. Keep true:

- `shopNow(S)` IS THE ONLY PLACE THAT SAYS WHEN: after close, or phase 'open' on rules 7 and up. A new shop command asks it. The page's `shopOn()` adds "and June is not standing there". Filling the
  ice locks nothing. The first thing a guest sees is the sign, so that is the line.
- BOUGHT BEFORE OPENING IS BOUGHT THE EVENING BEFORE. After each command `refit` makes the room, the seats, the glasses, the crew, the act and the menu again, by the same `fitOut` a night starts
  with. A command that changes none of those goes in `STILL`. Anything new that `startNight` works out from the pub goes in `fitOut` or `crowdOf`, never beside them.
- WHAT THE NIGHT HAD SETTLED STAYS: the event or big night, the weather, the goal, the asks, the card, June's visit, who of the cast is due. Every one of them was on a screen already.
- WHOEVER WAS COMING STILL COMES (`reopen`, as the sign goes round). `crowdOf` counts how many each reason brings, and only the difference is added or let go, on dice of its own. The night's own
  dice never move, and a night with nothing bought is the night it was on rules 6.
- FOR TOMORROW WHENEVER YOU ASK: an ad (June comes the next day) and a booking. The page says so. What asks for nights counts the ones behind you (`played`).
- An act booked for tonight with its piano or stage gone is paid back at the sign, not before, so moving a piano costs nothing. A booking that a big night takes over is paid back at close.
- It is kept as a night in progress is (`keepMid`), so a refresh and another phone have it. When the account's pub comes in and is the very same pub (`flat` in `main.js`), nothing begins again
  and an open shop stays open.
- The plaque is the goal, and your cash while you shop. A tab whose file is still coming waits by itself (`wait`): Play never waits for the shop's pages.

## Bartender's choice, and who works here

Held by `choice.test.mjs`, `choice-browser.mjs` and `crew-browser.mjs`. Keep true:

- BARTENDER'S CHOICE (`choice.js`): what they said stays over their head till you pick. Until then NOTHING gives the answer away: no lit station, no count (`yours` in `touch.js`), and the picker never
  sorts by fit or says one. The picker is small and beside them, and the night goes on behind it. What cannot be made says why.
- THE STAFF TAB IS THE STAFF BUTTON (the owner, 2026-12-31: "pull up all of your staff and view it very clearly and easily with no confusing language"). It opens on one list of everybody, you first
  (`crewpage.js`). Hiring is under it. A row opens that person's page, and so does a tap on them in the room while the shop is open, never in a night. The crew stay in the room after close for that
  (`crewAt` in `render.js`).
- WORDS ON THOSE PAGES ARE A BAR REGULAR'S: skills, level, job, pay. Never stats, ratings, shifts or slots. Every number has its label, and a thing that cannot be done says why.
- A HIDDEN JOB IS NEVER NAMED before it is open. "There's more to this one" is all.
- TRAINING (the owner: "I want to model staff training after game dev story") is on a person's page: pick one thing, pay, watch, and the numbers pop. The page shows `trainList` and `S.tr` and works out nothing.

## The weather dresses the night and changes no rule

The owner's call (2026-12-13): "the vibe of rainy day should feel different from a sunny day and winter should have
snowy days", and it changes what the crowd wears. `weatherOf(cfg, night, seed)` in `sim.js` gives 'clear', 'rain' or
'snow' from the night and its seed. Rates and clothing shares are `CONFIG.weather`. Keep true:

- Nothing in the sim calls it but Mabel Rainey, one of the cast (a test counts). Who comes and what they spend do not change with it. The owner was
  asked whether rain should bring fewer people and has not said so.
- The same night has the same weather on every phone and every reload. Night 1 is clear. It snows only in winter.
- Rain: streaks outside (never inside the walls), a darker street, a lower cooler light so the lamps do the work, a
  soft rain sound, a "Rain tonight" chip. Snow: flakes, a pale light, a hushed room, a chip.
- Guests come in dressed for it (`dressFor` in `render.js`). Passers-by wear a coat in the rain and all winter (`passer`). The bride, the teams and a date keep their own clothes.

## Guests settle in, and it is drawing only

The owner's cozy plan (2026-12-13). A guest looks round on the way in, scoots onto the seat, taps and leans while
waiting, raises the glass when the drink lands (a whole table joins), turns to a neighbour and laughs with them, and
waves on the way out. A few happy guests a night say goodnight. Keep true:

- `render.js` works each gesture out from the guest's state against a moment ago (`gest`), and `people.js` poses it.
  The sim knows nothing of it, and no gesture changes a number.
- The goodnight lines are the page's (`BYE` in `play.js`), at most `BYE_MAX` a night, and never over a guest's own
  complaint.
- A thanks that would land behind the pour view waits until the room is back.

## Regulars who remember, coasters, and tomorrow on the night card

The owner's cozy plan (2026-12-13), "Reasons to come back": eight named regulars with a usual and a stool, coasters to
collect, and tomorrow on the night card. Of the rewards the owner said "Sure". Everything is in `CONFIG.regulars` and
`sim.js` ("the regulars"). `bar/test/regulars.test.mjs` holds each rule here. Keep true:

- POINTS NEVER GO DOWN. A visit earns up to three: served, a perfect pour from you, looked after. A bad visit earns less
  or none. `befriend` runs once a visit, as they leave, or when the cab comes for one who needs a ride.
- Who comes is the day of the week (`days`) and nothing else, so it is the same in every pub and the night card can say it.
  They are among the regulars who were coming anyway. Only the friend is an extra guest, `friends` a night at most.
  A regular and their friend are never turned away at the door.
- They take their own stool. Others leave it free while there is another seat. No stool, or taken: any seat.
- THE USUAL IS ONE TAP (`use` or `then` with 'u'). You walk to where it is poured, you pour it, and it is walked over.
  The pour is always yours: never skip it. A stranger still has their order taken. The auto-player does not send it.
- `usualOf` always finds something the pub pours. The first drink on a regular's list is a wish the book shows.
- Keepsakes and the coaster board hang by themselves over the back shelf (`buildMemory` in `room.js`), the one wall that is
  on a phone while you work. All of it is one mesh and one draw call: a new one is alone only while it drops. A new keepsake needs a shape in `KEEPS` and the same
  thing in `KEEP` (`icons.js`).
- The coaster list is worked out (`coasterList`), never typed: every drink on a line, every regular, every big night. A
  new drink needs its own picture and adds a coaster. A drink only a story choice opens counts once the story opens it.
- TOMORROW NEVER LIES (`tomorrow.js`). It says only what holds whatever is done after close. A big night on the card is
  booked by the card (`S.nextBig`), so selling the TV does not call it off. One the pub is not ready for is shown as what
  it still needs. A new line on it needs a check in the test that plays the next night.
- A new heart or coaster shows on a small card up top (`toast`, `stepToast` in `play.js`). It keeps its own time and waits
  while `rest` is set, a card is open or the page is hidden, so nothing pops over the welcome back card or its count. A new
  keepsake waits too (`ui.held`). Neither ever runs the clock.
- A one tap pour that came up short or ran over is not walked over. It stays with you to pour again.
- The bar keeps two small fields, `regs` (points by id) and `coasters` (ids). `upgradeBar` drops what it does not know.
- A regular wears the same clothes everywhere on one night: in the room, on the cards, and when Earl, Dot or Ruth come by in
  the morning. The season dresses them (below). The weather does not.

## The regulars dress for the season

The owner, 2026-12-29: "Let's do all of them", of the regulars dressed for the season. `bar/test/wardrobe.test.mjs` holds it. Keep true:

- `wear` in `CONFIG.regulars` with `KNOWN` in `people.js` is what they have on in spring. `SEASONAL` beside it says what is not the same in summer, autumn and
  winter. Lighter in summer, a coat and scarf in winter. Drawing only, and nothing in the sim knows.
- THEY STAY THEMSELVES: the hair, the face and the one thing they are known by are the same all year. Eight colours in every season.
- `seasonWear(wear, seasonOf(cfg, night))` is the only way to ask, everywhere one is drawn. The night's number decides, so tomorrow's faces on
  the night card are dressed for tomorrow. Nothing is made in the middle of a night: the same season gives the same object.

## A gift a day, and it waits for you

The owner's cozy plan: "a weekly cycle of daily rewards that is a small coin amount based on your chapter each day and then a
free happy hour on the 7th day or something and maybe also a special clothing item each week". Numbers and pieces are
`CONFIG.gift`, the sum is `giftOf` in `sim.js`, SQL 202, `bar/test/gift.test.mjs` holds each rule. Keep true:

- NEVER A STREAK. The count goes up by one a gift and waits. No copy says a day was missed, no countdown, nothing runs out. The
  dot on the button is all that says one is ready. Nothing opens by itself.
- The date is the database's (midnight in New York, as `bar_nights.server_day`). The page's clock only lights the dot when a day
  turns with the page open. What is in a gift is worked out on the server from the pub it has stored.
- THE CASH IS NEVER ADDED TO THE STORED BAR. That would change a night the page is part way through. The record (`bar_gifts`) says
  what a pub is owed, the page puts it in the night with the `gift` command (`bankGifts`), and it is owed until a filed night
  has banked it (`bar.gift.n`). So it is paid once, and a refresh or a night started over pays it again.
- The server takes a gift it has no record of out of the log (`honest`) and plays the rest. A night is never refused for one. If
  the record cannot be read the night waits and is sent again: taking a real gift out would undo what was bought with it.
- One count an account, whichever pub is open. The cash and the happy hour go to the pub on the home, and the button names it.
  A piece is yours in every pub: a pub without it gets it with number 0, which pays nothing and does not put it on.
- A gift piece has `gift: 1` in the wardrobe, is never sold, and is painted pixels on the shared
  sheets (outfits 14 and up, never dealt to a guest). In Look it says so once it is yours. Before that it hangs last, marked Gift, and only
  where gifts are given (`lent.gifts`), so a page with no gifts never promises one. Add new pieces to the END of `gift.pieces`. When an account has them
  all, the last day pays double and the panel says so. Never hand one out twice.
- The happy hour on the house (`promo.treat`) is one night: the crowd of a happy hour with drinks at full price. Your own happy
  hour (`promo.happy`) is free to turn on but sells cheaper, so full price is what makes this one a gift.
- A guest has no record, so gifts come with an account. The home asks `GET /api/bar/gift` before it says so.
- A database without 202 offers nothing and changes nothing else.

## The wardrobe shop

The owner said yes to selling the rest of the hair, hats, tops, coats and glasses in the Look panel (2026-12-29). `wardrobe.js` draws it, on the home and
on the shop's Look page, `CONFIG.wardrobe` has the pieces and the four prices (`WEAR`), and `bar/test/wardrobe.test.mjs` holds each rule. Keep true:

- THE COMMAND IS `wear`, as it was. It takes the price the first time and puts the piece on, and it is free for good after. A feat's piece and a gift's are never sold.
- WHAT IS YOURS GOES ON AT ANY HOUR (the owner, 2026-12-25), in the middle of a night too. Buying waits: before you open, or after close. It changes how you look and
  no rule, so it needed no new `S.rules`: no older log holds a `wear` the sim had taken mid-night.
- A RACK IS UP ONLY ONCE EVERY PICTURE ON IT IS MADE AND READ. Until then the rack before it stays. Putting something on changes words, never a
  picture. `snap.ready` makes pictures by name, and the first rack's are made while the home is idle.
- It loads late and costs the start nothing but its rows in `config.js`. New pieces are rows there: a number for a shape in `figure.js`, or a name in `PATTERN`.
- A hat is a row of the `hair` part with `hat`, so a gift's cap in an older pub is still what it was. A haircut takes the hat off.
- What the regulars are known by is not for sale: tops 32 to 34, the trucker's cap, the red flower and the great afro.

## One next step, and the goal line, the chapter card and the auto-player all read it

The owner, 2026-12-10: upgrades and things to do must be "organized and easy to understand very quickly". `nextStep` in
`sim.js` names the one thing to do next: a stool, an upgrade that can be paid for, what the next chapter asks for (staff before
more seats), then the nights and cheers, then a level with spare cash. The after hours goal line is its `text`, the
chapter card shows its `line`, and `bot.js` acts on its `act`. A new thing a chapter can ask for gets a step here, with a
command the game accepts (`bar/test/nextstep.test.mjs` follows every step). A price in a step comes from `CONFIG`.

The chapter card (`#chapCard`) opens from the menu, the night's card and the home screen: only by a button. The night's
card shows the guests who found no seat (`r.turned`).

## The room is what you tap

The owner, 2026-12-24: "all had glowing pulsing borders when you had to click them", "You should be able to click on the different parts", "just get rid of the
buttons as much as we can", "We need less static visuals like the text and buttons at the bottom". Held by `bar/test/touch.test.mjs` and the browser check. Keep true:

- `touch.js` HAS ALL OF IT. `thingsOf` says what can be tapped and the box it stands in. `needs` says what wants you, from the night alone: 2 is the next step
  (the goal line's own), 1 is worth a trip, 0 is only a count. Nothing needed, nothing glows. A new station or thing to act on gets a row in both.
- THE LIGHT IS ONE DRAW CALL for the whole room. A thing's outline is found from what is really built in its box, so a new level is outlined as it is. Never a mesh a glow.
- A TAP GOES TO THE NEAREST THING THAT MAKES SENSE (`pickAt` in `play.js`): right on a thing wins, then what wants you reaches further. A guest's bubble is a button
  over the room and always wins. What wants you is 44 px or more on every screen. A quiet station under a crowd's bubbles can be less.
- A SIGN over a thing has its name while it is the next step or new to you, and after that only its count. Signs give way to bubbles, names and other lit things (`spread`).
- The next step off the screen has an arrow at the edge (`.wayto`). A tap on it goes there and does it.
- The goal line is up for a pub's first four nights (`LEARN`). After that it comes when you are stuck, or for the `?`. After hours it is as it was.
- HAVE ONE is on the till, and the first tap only asks. The bell is the brass one on the end of the bar. The glasses are counted over the washer once a kind runs low.
- The bar of station buttons is `rail.js`: the menu's "Station buttons" switch, off, and not asked for until it is on. Both ways send the same commands.
- THE FIVE TABS ARE THERE BEFORE YOU OPEN TOO (since 2026-12-29, see "The shop before you open"). THE FIVE TABS ARE THE WAY INTO THE SHOP (the owner, 2026-12-25: "I feel like the 5 tabs should be at the bottom of the screen always but menu should be locked until
  after hours", then "After hours only"). After close `#decoTabs` stands at the bottom, over the home indicator, and the sheet opens on top of it. In a night there is
  nothing of it and no padlock. A tab swaps the sheet and never closes it. The open tab, Done or a pull on the sheet's top closes it.
  - `--dock` is what the board takes from the bottom. The sheet, Open tomorrow, the goal line, the placing bar and an upgrade's card stand on it: a new thing at the bottom
    after hours does too. On a sideways phone it is a column on the right, `--side` wide, so it takes no height.
    There the sheet reaches the top, so after hours the stars hang beside the cash (from the lock up, never moved as a sheet opens) and `--sheet` leaves the plaques room.
  - Open tomorrow is the one amber button. The goal line is dark so the two are not mistaken.
  - Build and Levels count what the cash in hand buys (`deco.count`). The other three have no number because the game does not count them. Never guess one.
  - Copy that sends somebody to the shop names the tab: "It is in Build.", "Go to Staff." (`where` in `nextStep`; `play.js` sets that last sentence on its own line).
