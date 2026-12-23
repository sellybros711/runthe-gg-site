/* Run The Pub: every number the game plays.
 *
 * Nothing else in bar/ holds a tuning number. A number a player reads is
 * interpolated from here, never typed into copy. Bump `version` when one
 * changes, so a saved bar knows which rules it was played under.
 *
 * Units: seconds of real time, the sim's metres (the room is about 8 by 14),
 * dollars, and buzz from 0 to 100. */
export const CONFIG = Object.freeze({
  version: 45,
  tickHz: 10,

  /* A NIGHT. Open is untimed (fill the ice, flip the sign). Service runs the
     clock from 6 PM to last call at 1:30 AM; last call runs to 2 AM; then the
     lights come up and the bar empties. The close card, then after hours. */
  night: {
    openMin: 18 * 60,          // 6 PM, in minutes after midnight
    lastCallMin: 25 * 60 + 30, // 1:30 AM
    closeMin: 26 * 60,         // 2 AM
    serviceS: 210,             // 6 PM to 1:30 AM, in real seconds
    lastCallS: 30,             // 1:30 to 2 AM
    watchdogS: 90,             // a patron who has not moved on in this long is walked out and counted
  },

  player: { speed: 4.6, reach: 0.35, tray: 3, trayWaitS: 9, queue: 3 }, // queue: taps held to do next, after the one you are on (the `then` command). tray: drinks you carry at once; the goal line adds one more while the first order has trayWaitS to spare

  /* THE POUR. Hold to fill, let go in the band. Fill is 0 to 1 (1 is a full
     glass with a good head); past `over` it runs down the side and stops. */
  /* THE MENU. Each drink goes on a line: a `tap`, the `shot` well or a `rail` spot at the speed rail.
     `cost` is the stock each pour uses (paid at close), `intro` is the first stocking when it goes on
     the menu (switching back later is free), `likes` is how much more each crowd orders it, `tags` add
     to the bar's vibe while it is on the menu, `unlock` is the checklist it needs. */
  drinks: {
    lager: { name: 'Lager', price: 5, fillS: 1.6, buzz: 14, kind: 'beer', line: 'tap', cost: 1, tap: 0, color: '#f2c14e', likes: { regular: 1.5 }, tags: { sports: 1 } },
    amber: { name: 'Amber', price: 6, fillS: 1.7, buzz: 15, kind: 'beer', line: 'tap', cost: 1.2, tap: 1, color: '#d9782d' },
    dark:  { name: 'Dark', price: 7, fillS: 2.1, buzz: 17, kind: 'beer', line: 'tap', cost: 1.5, tap: 2, color: '#4a2a18', likes: { regular: 1.2 }, tags: { pub: 1 } },
    pils:  { name: 'Pilsner', price: 5, fillS: 1.5, buzz: 13, kind: 'beer', line: 'tap', cost: 1, intro: 60, color: '#f7dc6f', likes: { fans: 2, regular: 1.3 }, tags: { sports: 2 }, unlock: { built: 'tv' } },
    wheat: { name: 'Wheat', price: 6, fillS: 1.7, buzz: 14, kind: 'beer', line: 'tap', cost: 1.3, intro: 80, color: '#f5d98a', likes: { date: 1.5, afterwork: 1.3 }, tags: { pub: 1, lounge: 1 }, unlock: { nights: 5 } },
    gusgold: { name: "Gus's Gold", price: 7, fillS: 1.7, buzz: 15, kind: 'beer', line: 'tap', cost: 1.2, intro: 50, color: '#f0b840', likes: { regular: 2 }, tags: { dive: 2 }, unlock: { flag: 'gusFriend' } },
    ipa:   { name: 'IPA', price: 7, fillS: 1.8, buzz: 17, kind: 'beer', line: 'tap', cost: 1.8, intro: 120, color: '#e0a030', likes: { afterwork: 2, fans: 1.3 }, tags: { pub: 2 }, unlock: { chapter: 2 } },
    cider: { name: 'Cider', price: 7, fillS: 1.6, buzz: 15, kind: 'beer', line: 'tap', cost: 1.6, intro: 150, color: '#e8c25a', likes: { date: 2, bach: 1.5 }, tags: { lounge: 1, party: 1 }, unlock: { chapter: 3 } },
    light: { name: 'Light Beer', price: 4, fillS: 1.5, buzz: 11, kind: 'beer', line: 'tap', cost: 0.8, intro: 60, color: '#f7e8a0', likes: { fans: 2.5, party: 1.3 }, tags: { sports: 2 }, unlock: { nights: 3 } },
    stout: { name: 'Stout', price: 7, fillS: 2.3, buzz: 17, kind: 'beer', line: 'tap', cost: 1.6, intro: 90, color: '#1e120c', likes: { regular: 2, fans: 1.2 }, tags: { pub: 3 }, unlock: { nights: 4 } },
    sour:  { name: 'Sour Ale', price: 8, fillS: 1.7, buzz: 15, kind: 'beer', line: 'tap', cost: 1.8, intro: 150, color: '#e87a5a', likes: { cocktail: 1.5, date: 1.3, afterwork: 1.2 }, tags: { pub: 1, cocktail: 1 }, unlock: { chapter: 2 } },
    shot:  { name: 'Whiskey', price: 6, fillS: 1.1, buzz: 21, kind: 'shot', line: 'shot', cost: 1.2, color: '#c98a3a', likes: { regular: 1.5 } },
    tequila: { name: 'Tequila', price: 7, fillS: 1.1, buzz: 22, kind: 'shot', line: 'shot', cost: 1.6, intro: 100, color: '#efe3b0', likes: { bach: 3, party: 2 }, tags: { party: 2 }, unlock: { chapter: 2 } },
    cinnamon: { name: 'Cinnamon Whiskey', short: 'Cinnamon', price: 6, fillS: 1.1, buzz: 21, kind: 'shot', line: 'shot', cost: 1.1, intro: 80, color: '#d05020', likes: { party: 3, bach: 2, fans: 1.5 }, tags: { party: 2, dive: 1 }, unlock: { nights: 6 } },
    water: { name: 'Water', price: 0, fillS: 0.5, buzz: -20, kind: 'water', cost: 0, color: '#bfe6ff' },
    /* MIXED: a recipe at the speed rail (`recipe`, see RECIPES below): the liquor, then the mixer. */
    rumcoke: { name: 'Rum and Cola', recipe: [['rum', 1], ['cola', 3]], price: 7, buzz: 18, kind: 'mixed', line: 'rail', cost: 1.5, mix: 0, color: '#4a2214', likes: { party: 1.3 } },
    vodsoda: { name: 'Vodka Soda', recipe: [['vodka', 1], ['soda', 3]], price: 7, buzz: 18, kind: 'mixed', line: 'rail', cost: 1.5, mix: 1, color: '#e4f2ee', likes: { date: 1.3, bach: 1.5 } },
    whiskeyginger: { name: 'Whiskey Ginger', recipe: [['whiskey', 1], ['gingerale', 3]], price: 8, buzz: 18, kind: 'mixed', line: 'rail', cost: 2, intro: 120, color: '#c9893a', likes: { regular: 2, afterwork: 1.3 }, tags: { dive: 1, pub: 1 }, unlock: { chapter: 2 } },
    gintonic: { name: 'Gin and Tonic', recipe: [['gin', 1], ['tonic', 3]], price: 8, buzz: 18, kind: 'mixed', line: 'rail', cost: 2, intro: 150, color: '#eaf4ea', likes: { date: 2, afterwork: 1.5 }, tags: { lounge: 2 }, unlock: { chapter: 3 } },
    margarita: { name: 'Margarita', recipe: [['tequila', 2], ['triplesec', 1], ['lime', 1]], price: 9, buzz: 19, kind: 'mixed', line: 'rail', cost: 2.4, intro: 180, color: '#cfe08a', likes: { bach: 3, party: 2, date: 1.3 }, tags: { party: 2 }, unlock: { chapter: 3 } },
    /* WINE: one hold at the wine fridge, from the bottle into a wine glass. The Wine fridge opens two lines. */
    housered:   { name: 'House Red', short: 'Red', price: 8, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.6, color: '#6e1a2a', likes: { wine: 1.2, date: 1.3 }, tags: { wine: 2 } },
    housewhite: { name: 'House White', short: 'White', price: 8, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.6, color: '#e8dc96', likes: { wine: 1.2, afterwork: 1.3 }, tags: { wine: 2 } },
    rose:       { name: 'Ros\u00e9', price: 9, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.8, intro: 80, color: '#f2a0a8', likes: { bach: 2, date: 1.5 }, tags: { wine: 2, party: 1 } },
    prosecco:   { name: 'Prosecco', price: 10, fillS: 1.2, buzz: 15, kind: 'wine', line: 'wine', cost: 2, intro: 120, color: '#f3e6a8', fizz: true, likes: { bach: 3, party: 1.5, wine: 1.2 }, tags: { wine: 1, party: 1 }, unlock: { nights: 4 } },
    pinot:      { name: 'Pinot Noir', short: 'Pinot', price: 11, fillS: 1.5, buzz: 16, kind: 'wine', line: 'wine', cost: 2.4, intro: 150, color: '#7a2030', likes: { wine: 2, date: 1.5 }, tags: { wine: 3, lounge: 1 }, unlock: { vibe: { wine: 0.15 } } },
    chard:      { name: 'Chardonnay', short: 'Chard', price: 10, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 2.2, intro: 140, color: '#f0d478', likes: { wine: 2, afterwork: 1.3 }, tags: { wine: 2, lounge: 1 }, unlock: { nights: 6 } },
    sauv:       { name: 'Sauvignon Blanc', short: 'Sauv Blanc', price: 10, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 2.2, intro: 140, color: '#ecebb0', likes: { wine: 2, date: 1.3 }, tags: { wine: 3 }, unlock: { vibe: { wine: 0.15 } } },
    cab:        { name: 'Cabernet', price: 12, fillS: 1.5, buzz: 17, kind: 'wine', line: 'wine', cost: 2.8, intro: 180, color: '#4e0f1e', likes: { wine: 2.5, regular: 1.1 }, tags: { wine: 3 }, unlock: { vibe: { wine: 0.2 } } },
    champagne:  { name: 'Champagne', short: 'Bubbly', price: 16, fillS: 1.2, buzz: 15, kind: 'wine', line: 'wine', cost: 4, intro: 300, color: '#f6e9b8', fizz: true, likes: { bach: 3, wine: 1.5, date: 1.5 }, tags: { wine: 2, lounge: 2, party: 1 }, unlock: { chapter: 2 } },
    /* THE TOP SHELF: one hold into a rocks glass, over a big cube (`ice`) or neat. The Top shelf opens two lines. */
    bourbon: { name: 'Bourbon on the Rocks', short: 'Bourbon', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2, ice: true, color: '#b8702a', likes: { regular: 1.5, afterwork: 1.3 }, tags: { pub: 1, lounge: 1 } },
    scotch:  { name: 'Scotch, Neat', short: 'Scotch', price: 11, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2.6, color: '#c98a3a', likes: { regular: 1.3, cocktail: 1.2 }, tags: { lounge: 2 } },
    irish:   { name: 'Irish Whiskey on the Rocks', short: 'Irish', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2, intro: 90, ice: true, color: '#c68a3a', likes: { regular: 2, fans: 1.3 }, tags: { pub: 2 }, unlock: { nights: 3 } },
    rye:     { name: 'Rye on the Rocks', short: 'Rye', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2.2, intro: 100, ice: true, color: '#a8642a', likes: { afterwork: 1.5, cocktail: 1.3 }, tags: { pub: 1, cocktail: 1 }, unlock: { nights: 5 } },
    mezcal:  { name: 'Mezcal, Neat', short: 'Mezcal', price: 11, fillS: 1.0, buzz: 21, kind: 'rocks', line: 'rocks', cost: 2.8, intro: 150, color: '#e8ddb8', likes: { cocktail: 2, party: 1.3 }, tags: { cocktail: 2 }, unlock: { chapter: 2 } },
    cognac:  { name: 'Cognac', price: 14, fillS: 1.0, buzz: 19, kind: 'rocks', line: 'rocks', cost: 3.4, intro: 220, color: '#9a4a1a', likes: { wine: 1.3, date: 1.5 }, tags: { lounge: 3 }, unlock: { vibe: { lounge: 0.2 } } },
    /* COCKTAILS: a recipe at the cocktail station, one ingredient at a time, shaken or stirred (`how`).
       `glass` is what it is served in. The Cocktail station opens two lines. */
    oldfash:   { name: 'Old Fashioned', recipe: [['bourbon', 4], ['syrup', 1], ['bitters', 0.5]], how: 'stir', glass: 'rocks', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, color: '#b0602a', likes: { cocktail: 2, regular: 1.3, afterwork: 1.3 }, tags: { cocktail: 2 } },
    martini:   { name: 'Martini', recipe: [['gin', 5], ['dryverm', 1]], how: 'stir', glass: 'martini', price: 12, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.4, color: '#eef2e4', likes: { cocktail: 2, date: 1.5 }, tags: { cocktail: 2 } },
    mojito:    { name: 'Mojito', recipe: [['rum', 2], ['lime', 1], ['syrup', 1], ['soda', 3]], how: 'build', glass: 'tall', price: 11, buzz: 19, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#cfe8b0', likes: { cocktail: 1.5, bach: 2, party: 1.5 }, tags: { cocktail: 1, party: 1 } },
    mule:      { name: 'Moscow Mule', short: 'Mule', recipe: [['vodka', 2], ['lime', 0.5], ['gingerbeer', 4]], how: 'build', glass: 'mug', price: 11, buzz: 19, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#e8d8a8', likes: { afterwork: 1.5, fans: 1.3, cocktail: 1.3 }, tags: { cocktail: 1, pub: 1 } },
    daiquiri:  { name: 'Daiquiri', recipe: [['rum', 4], ['lime', 2], ['syrup', 1]], how: 'shake', glass: 'coupe', price: 11, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#eaf0c8', likes: { cocktail: 1.5, date: 1.3 }, tags: { cocktail: 2 } },
    cosmo:     { name: 'Cosmopolitan', short: 'Cosmo', recipe: [['vodka', 3], ['triplesec', 1], ['cranberry', 2], ['lime', 1]], how: 'shake', glass: 'martini', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, intro: 140, color: '#e0506a', likes: { bach: 3, date: 1.5 }, tags: { cocktail: 2, party: 1 } },
    spritz:    { name: 'Aperol Spritz', short: 'Spritz', recipe: [['aperol', 2], ['bubbly', 3], ['soda', 1]], how: 'build', glass: 'wine', price: 11, buzz: 16, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 140, color: '#f07a2a', likes: { wine: 2, date: 2, bach: 1.5 }, tags: { cocktail: 1, wine: 1 } },
    sour2:     { name: 'Whiskey Sour', short: 'Sour', recipe: [['whiskey', 4], ['lemon', 2], ['syrup', 1]], how: 'shake', glass: 'rocks', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, intro: 150, color: '#e8c070', likes: { cocktail: 2, regular: 1.3 }, tags: { cocktail: 2, pub: 1 } },
    negroni:   { name: 'Negroni', recipe: [['gin', 1], ['campari', 1], ['sweetverm', 1]], how: 'stir', glass: 'rocks', price: 12, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.6, intro: 160, color: '#c0302a', likes: { cocktail: 2.5, wine: 1.3 }, tags: { cocktail: 3 }, unlock: { vibe: { cocktail: 0.15 } } },
    espresso:  { name: 'Espresso Martini', short: 'Espresso', recipe: [['vodka', 2], ['coffee', 1], ['espresso', 2]], how: 'shake', glass: 'martini', price: 13, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.8, intro: 180, color: '#3a2216', likes: { cocktail: 2.5, party: 2, bach: 1.5 }, tags: { cocktail: 2, party: 1 }, unlock: { nights: 10 } },
    manhattan: { name: 'Manhattan', recipe: [['rye', 4], ['sweetverm', 2], ['bitters', 0.5]], how: 'stir', glass: 'coupe', price: 13, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.8, intro: 200, color: '#7a2a1a', likes: { cocktail: 2, regular: 1.2 }, tags: { cocktail: 2, lounge: 2 }, unlock: { vibe: { cocktail: 0.2 } } },
    /* FOOD: fired at the kitchen pass, picked up when it is ready. It sells, and it slows the buzz. */
    wings: { name: 'Wings', price: 9, buzz: -10, kind: 'food', cost: 0, color: '#c0502a' },
    fries: { name: 'Fries', price: 5, buzz: -8, kind: 'food', cost: 0, color: '#e8b84a' },
    /* a board is put together, not cooked (cookS), once the bar has the Charcuterie boards */
    charcuterie: { name: 'Charcuterie', price: 18, buzz: -12, kind: 'food', cost: 0, cookS: 5, color: '#c87850', likes: { wine: 4, date: 2.5, cocktail: 1.5 } },
  },
  /* the lines on the bar, and what each starts with. tap2 opens with the third tap, the rail with the mixers,
     and each of the others with its upgrade (`needs`). `family` is the kind of drink a line pours. */
  menu: {
    lines: { tap0: 'tap', tap1: 'tap', tap2: 'tap', shot: 'shot', mix0: 'rail', mix1: 'rail', wine0: 'wine', wine1: 'wine', rocks0: 'rocks', rocks1: 'rocks', ck0: 'shaker', ck1: 'shaker' },
    start: { tap0: 'lager', tap1: 'amber', tap2: 'dark', shot: 'shot', mix0: 'rumcoke', mix1: 'vodsoda', wine0: 'housered', wine1: 'housewhite', rocks0: 'bourbon', rocks1: 'scotch', ck0: 'oldfash', ck1: 'martini' },
    needs: { tap2: 'tap3', mix0: 'mixers', mix1: 'mixers', wine0: 'wine', wine1: 'wine', rocks0: 'shelf', rocks1: 'shelf', ck0: 'cocktails', ck1: 'cocktails' },
    family: { tap: 'beer', shot: 'shot', rail: 'mixed', wine: 'wine', rocks: 'rocks', shaker: 'cocktail' },
    flags: { gusFriend: 'Gus has to trust you' },
    /* THE STATIONS (the owner, 2026-12-07): one button each. You walk to a station, then pick what to pour
       there: a tap, a bottle, or a recipe and each thing that goes in it. */
    groups: {
      taps:      { name: 'Taps', lines: ['tap0', 'tap1', 'tap2'] },
      cocktails: { name: 'Cocktails', lines: ['ck0', 'ck1'] },
      shots:     { name: 'Shots', lines: ['shot'] },
      rail:      { name: 'Mixers', lines: ['mix0', 'mix1'] },
      shelf:     { name: 'Top shelf', lines: ['rocks0', 'rocks1'] },
      fridge:    { name: 'Fridge', lines: ['wine0', 'wine1'] },
    },
  },
  /* RECIPES (the owner, 2026-12-03: "drink recipes that you have to follow and the better you follow them
     (ratio of ingredients) the more you get tipped"). A mixed drink or cocktail is poured one ingredient at a
     time, each to its line in the glass. A drink's `recipe` is [ingredient, parts]. The score is the ratio's
     match times how close the glass is to `line` (of a full pour). `perfect` and up counts as a perfect pour,
     under `good` it is sent back as short. The tip is times `tip.min` at a score of `tip.floor` or less, up to
     `tip.max` at 100%. `rate` is how much of the glass an ingredient pours each second: syrups and bitters
     pour slow so a dash can be hit. */
  recipe: { line: 0.92, perfect: 0.92, good: 0.78, tip: { floor: 0.5, min: 0.3, max: 1.6 } },
  ingredients: {
    rum:        { name: 'Rum', color: '#c98a3a', rate: 0.32, bottle: 'rum' },
    vodka:      { name: 'Vodka', color: '#f2f2ec', rate: 0.32, bottle: 'vodka' },
    whiskey:    { name: 'Whiskey', color: '#c98a3a', rate: 0.32, bottle: 'whiskey' },
    gin:        { name: 'Gin', color: '#f4f6ee', rate: 0.32, bottle: 'gin' },
    tequila:    { name: 'Tequila', color: '#efe3b0', rate: 0.32, bottle: 'tequila' },
    bourbon:    { name: 'Bourbon', color: '#b8702a', rate: 0.3, bottle: 'bourbon' },
    rye:        { name: 'Rye', color: '#a8642a', rate: 0.3, bottle: 'bourbon' },
    triplesec:  { name: 'Triple sec', color: '#f6e7c0', rate: 0.25, bottle: 'liqueur' },
    dryverm:    { name: 'Dry vermouth', color: '#eae6c8', rate: 0.22, bottle: 'vermouth' },
    sweetverm:  { name: 'Sweet vermouth', color: '#6a1a12', rate: 0.24, bottle: 'vermouth' },
    campari:    { name: 'Campari', color: '#c0202a', rate: 0.25, bottle: 'liqueur' },
    aperol:     { name: 'Aperol', color: '#f06a1a', rate: 0.3, bottle: 'liqueur' },
    coffee:     { name: 'Coffee liqueur', color: '#2a160c', rate: 0.25, bottle: 'liqueur' },
    bubbly:     { name: 'Prosecco', color: '#f3e6a8', rate: 0.4, bottle: 'wine' },
    cola:       { name: 'Cola', color: '#3a1a10', rate: 0.45, gun: true },
    soda:       { name: 'Soda', color: '#e4f2ee', rate: 0.45, gun: true },
    tonic:      { name: 'Tonic', color: '#eaf4ea', rate: 0.45, gun: true },
    gingerale:  { name: 'Ginger ale', color: '#e8c47a', rate: 0.45, gun: true },
    gingerbeer: { name: 'Ginger beer', color: '#e0c890', rate: 0.42, gun: true },
    lime:       { name: 'Lime', color: '#cfe08a', rate: 0.2, juice: true },
    lemon:      { name: 'Lemon', color: '#f2e27a', rate: 0.2, juice: true },
    cranberry:  { name: 'Cranberry', color: '#c0283a', rate: 0.28, juice: true },
    espresso:   { name: 'Espresso', color: '#2a160c', rate: 0.28, juice: true },
    syrup:      { name: 'Syrup', color: '#f6f0dc', rate: 0.14, juice: true },
    bitters:    { name: 'Bitters', color: '#5a1a10', rate: 0.08, juice: true },
  },
  /* GLASSWARE (the owner, 2026-12-03: "you should have a certain amount of glasses in stock, so you have to be
     aware of how many clean ones you have left before having to go get the clean empties from the dishwasher").
     A drink goes out in a clean glass from its rack. A guest sets the empty down when they finish it, and you
     pick it up when you visit their seat (up to `carry` in your free hand). Empties go into the glass washer:
     a cycle washes up to `cap` for `washS` seconds, then the clean rack waits for you to put it up. Every night
     starts with every rack clean. The Extra glassware adds `more` to each rack. Water goes in a plastic cup.
     BUYING GLASSES (the owner, 2026-12-03: "you should be able to buy more glasses to raise your capacity as you
     expand your bar"). After hours, `buy` more of one kind, `n` at a time for its `cost`. The shelves hold `space`
     sets of each kind, and every room you expand into holds `perRoom` more. */
  glasses: {
    racks: { pint: { name: 'pints', one: 'Pints', n: 12, cost: 30 }, shot: { name: 'shot glasses', one: 'Shot glasses', n: 10, cost: 20 },
      tall: { name: 'tall glasses', one: 'Tall glasses', n: 8, cost: 25 }, rocks: { name: 'rocks glasses', one: 'Rocks glasses', n: 8, cost: 30 },
      stem: { name: 'stemware', one: 'Stemware', n: 8, cost: 40 }, mug: { name: 'copper mugs', one: 'Copper mugs', n: 6, cost: 45 } },
    carry: 8, cap: 24, washS: 14, more: 6,
    buy: { n: 4, space: 2, perRoom: 2 },
  },

  pour: {
    good: 0.82,     // the band starts here
    full: 1.0,      // and ends here
    over: 1.12,     // the glass runs over and the pour stops
    short: 0.7,     // under this it is sent back
    q: { perfect: 1, short: 0.6, over: 0.75, spilled: 0.35 },
    /* YOUR POUR IS YOUR TIP. The tip on a drink is times this for how it was poured, and
       every perfect pour in a row adds streakStep more, up to streakMax (the owner, 2026-11-30). */
    tip: { perfect: 1.5, short: 0.5, over: 0.7, spilled: 0.2, streakStep: 0.1, streakMax: 0.6 },
    wasteCost: 2,   // what a poured drink nobody drinks costs, in stock
  },

  /* THE KITCHEN. A ticket cooks for cookS. The pass holds `tickets` at once.
     After a patron eats, every drink adds `fedBuzz` of its usual buzz. */
  food: { cookS: 9, tickets: 4, fedBuzz: 0.7, wasteCost: 3 },

  /* HAPPY HOUR. Set after hours for tomorrow: drinks cost priceMul from `from` to `to` (minutes
     after 6 PM), and `extra` more people walk in for it, times the night's arrivals. */
  /* TONIGHT'S PRICES (the owner, 2026-12-09: "I like 1 also"; 2026-12-10: one setting "each" for beer, mixed drinks
     and food). Set after hours, for tomorrow. A level changes four things for its group: `price` (what a drink
     sells for, and so its tip), `orders` (how much guests lean to that group), `patience` (how long they wait for
     it), `crowd` (a share more or fewer guests through the door) `stars` (what a guest who paid it adds to
     or takes off their rating) and `rounds` (how much more or less of the night's plan each such drink uses up:
     at 0.5 a guest who came for three has two). Mixed drinks is everything poured that is not
     a beer: shots, wine, the shelf and cocktails too. */
  prices: {
    groups: { beer: { name: 'Beer' }, mixed: { name: 'Mixed drinks' }, food: { name: 'Food' } },
    levels: {
      cheap: { name: 'Cheap', price: 0.8, orders: 1.35, patience: 1.15, crowd: 0.1, stars: 0.3, rounds: -0.25, blurb: 'Happier guests. They wait longer and stay for one more.' },
      fair:  { name: 'Fair', price: 1, orders: 1, patience: 1, crowd: 0, stars: 0, rounds: 0, blurb: 'The listed price.' },
      dear:  { name: 'Pricey', price: 1.25, orders: 0.7, patience: 0.85, crowd: -0.1, stars: -0.6, rounds: 0.5, blurb: 'More a drink. They leave sooner and rate you lower.' },
    },
  },
  happy: { from: 0, to: 120, priceMul: 0.6, extra: 6, kind: 'afterwork', group: [1, 3] },

  /* THE DAILY GIFT (the owner's cozy plan: "a small coin amount based on your chapter each day and then a free happy hour
     on the 7th day or something and maybe also a special clothing item each week"). Seven days, then round again.
       cash     a day's cash, by the pub's chapter (Chapter 1 first; past the end, the last)
       days     how many days a round takes. The last one brings the happy hour and the week's piece too
       pieces   the week's pieces, in order: 'part:id' in `wardrobe`, each marked `gift` there so it cannot be bought. Add to
                the end only. An account gets the first one it does not have
       fullMul  once every piece is yours, the last day's cash is times this instead
       zone     whose midnight a new day starts at. The database keeps it (supabase/202_bar_gift.sql); `zoneName` says it
       most     no single gift is ever more than this (202 holds the same)
       keep     how many happy hours on the house a pub can hold */
  gift: {
    cash: [20, 40, 60, 80, 100], days: 7, fullMul: 2, zone: 'America/New_York', zoneName: 'New York time', most: 1000, keep: 99,
    pieces: ['shirt:argyle', 'hair:harborCap', 'apron:barn', 'shirt:fairIsle', 'shoes:cherry', 'shirt:plumVest', 'bottom:rust', 'shirt:gingham', 'hair:mustardBeanie', 'apron:indigo',
      'shirt:oatCardigan', 'shoes:oxblood', 'shirt:garden', 'bottom:forest', 'hair:wineCap', 'shirt:raglan', 'apron:mustard', 'shirt:berryArgyle', 'shoes:sand', 'shirt:midnightIsle',
      'hair:pineBeanie', 'shirt:tweedVest', 'bottom:plum', 'shirt:picnic', 'apron:copper', 'shirt:eveningGarden'],
  },

  /* THE FIRST NIGHTS (the owner, 2026-12-11: "make the first few nights a little faster too? Maybe less people so
     it's not so chaotic at first"). One row a night, from night 1. `crowd` is times the people who walk in, `len`
     is times the length of service, `goal` is times the night's goal. After the last row a night is full size. */
  early: [
    { crowd: 0.5, len: 0.7, goal: 0.65 },
    { crowd: 0.65, len: 0.8, goal: 0.8 },
    { crowd: 0.8, len: 0.9, goal: 0.9 },
  ],

  /* THE WEATHER (the owner, 2026-12-13: "the vibe of rainy day should feel different from a sunny day and winter should
     have snowy days", and it changes what the crowd wears). `wet` is how often a night is wet in spring, summer,
     autumn and winter: rain, or snow in winter. `coats` is the share of guests who come in dressed for it, `hats` the
     share in a beanie when it snows. It changes how a night looks and sounds. It does not change who comes or what
     they spend. */
  weather: { wet: [0.3, 0.15, 0.35, 0.5], coats: { rain: 0.6, snow: 0.85 }, hats: 0.35 },

  /* THE LIGHT (the owner, 2026-12-22: golden hour "in the live game"). A night opens in golden hour at 6 PM and fades to
     full night with the clock. Each stop is a minute after 6 PM, and the light eases from one to the next (`dusk.js`).
     `sun` is how hard the low sun comes in and `low` how far down it is, `sky` the sky's cool light on the shaded side,
     `fill` the light that is everywhere, `key` the share of the big warm light over the room, `lamps` the pub's own
     lamps, `windows` how many neighbours have a light on. `golden`, `blue` and `night` are the street's hours and add up
     to 1. From the last stop on it is night, and night is the weather's own light (`SKY` in render.js).
     `weather` says how much of the sun and the sky's light gets through, and how far the evening is `pull`ed toward the
     weather's own colours, and how `grey` the street is instead of golden. It changes how a night looks. It changes no rule. */
  light: {
    stops: [
      { at: 0,   sun: 1,    low: 0,    sunC: 0xffb066, sky: 1.0,  skyC: 0xa9b4ec, fillC: 0xb7a6d6, fill: 2.9,  keyC: 0xffd2a8, key: 0.3,  lamps: 0.25, windows: 0.1, golden: 1,    blue: 0,    night: 0 },
      { at: 45,  sun: 0.95, low: 0.45, sunC: 0xff9c4c, sky: 0.95, skyC: 0xa6a8e6, fillC: 0xb89cc8, fill: 2.4,  keyC: 0xffc898, key: 0.32, lamps: 0.3 , windows: 0.3, golden: 0.95, blue: 0.05, night: 0 },
      { at: 90,  sun: 0.6,  low: 0.9,  sunC: 0xff7038, sky: 0.8,  skyC: 0x9690dc, fillC: 0xa884b4, fill: 1.5,  keyC: 0xffbc88, key: 0.36, lamps: 0.55, windows: 0.6, golden: 0.55, blue: 0.4,  night: 0.05 },
      { at: 112, sun: 0,    low: 1,    sunC: 0xff5a34, sky: 0.8,  skyC: 0x6c84ec, fillC: 0x6a74c8, fill: 1.35, keyC: 0xffbc88, key: 0.28, lamps: 0.8,  windows: 0.8, golden: 0.12, blue: 0.8,  night: 0.08 },
      { at: 150, sun: 0,    low: 1,    sunC: 0xff5a34, sky: 0.6,  skyC: 0x5c78dc, fillC: 0x6070b8, fill: 1.05, keyC: 0xffc08a, key: 0.5,  lamps: 1,    windows: 0.95, golden: 0,   blue: 0.55, night: 0.45 },
      { at: 195, sun: 0,    low: 1,    sunC: 0xff5a34, sky: 0,    skyC: 0x5c78dc, fillC: 0x8a6a58, fill: 0.55, keyC: 0xffc48a, key: 1,    lamps: 1,    windows: 1,   golden: 0,    blue: 0,    night: 1 },
    ],
    weather: { clear: { sun: 1, sky: 1, pull: 0, grey: 0 }, rain: { sun: 0, sky: 0.8, pull: 0.3, grey: 0.9 }, snow: { sun: 0.4, sky: 0.9, pull: 0.4, grey: 0.5 } },
  },

  /* VIBE: what the room reads as decides who walks in. Every style, piece and upgrade carries
     tags; the room's share of each tag shifts the crowd. A base crowd kind is times
     (base + sum of share * weight); fans and date night walk in only when the room calls them,
     `n` of them at a full share. `start` is the room as your uncle left it. */
  vibes: {
    names: { sports: 'Sports bar', dive: 'Dive', lounge: 'Lounge', pub: 'Pub', party: 'Party spot', wine: 'Wine bar', cocktail: 'Cocktail bar' },
    start: { dive: 4, pub: 2 },
    menuWeight: 1,   // a drink on the menu adds its tags this many times
    crowd: {
      regular:   { base: 0.3, dive: 1.0, pub: 0.6 },
      afterwork: { base: 0.85, pub: 0.6, sports: 0.4 },
      party:     { base: 0.75, party: 1.6, dive: 0.2, wine: -1.2 },   // a wine bar draws fewer of the party crowd
    },
    walkIn: { fans: { tag: 'sports', n: 10, from: 30, to: 330, group: [2, 4] }, date: { tag: 'lounge', n: 10, from: 30, to: 300, group: [2, 2] },
      wine: { tag: 'wine', n: 30, from: 20, to: 300, group: [2, 4] }, cocktail: { tag: 'cocktail', n: 30, from: 60, to: 360, group: [2, 4] } },
  },

  /* THE WEEK. Night 1 is a Monday. Each day brings its own crowd (arrivals times `crowd`), and the
     night's goal follows it (times goalBase + goalCrowd * crowd). */
  week: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    crowd: [0.75, 0.8, 0.85, 0.95, 1.25, 1.35, 0.9],
    goalBase: 0.55, goalCrowd: 0.45,
    /* what the night card calls tomorrow: the word for a day whose crowd is at least `from` */
    says: [{ from: 1.2, text: 'The room fills up' }, { from: 0.9, text: 'A steady crowd' }, { from: 0, text: 'An easy one' }],
  },

  /* EVENTS. A weekly event is booked after hours for tomorrow (on one of its `days`, once its
     `unlock` is met) and paid for then. A big night comes on its own, one a week from Chapter 2 in
     the order of `bigOrder`, when the bar has what it needs. An event brings extra `waves` (minutes
     after 6 PM), may lift the night's `crowd` and `goal`, and its `moments` send people to the bar at
     once. Unlocks: nights (run so far), built (an upgrade), chapter, hires (how many on staff),
     seats (a table or booth for a big group). */
  events: {
    trivia:    { name: 'Trivia Tuesday', host: 'Quizmaster Pim', days: [1], cost: 40, unlock: { nights: 7, tables: 3 }, blurb: 'Regulars come in teams and stay for every round. Quizmaster Pim asks the questions.',
                 waves: [{ kind: 'regular', n: 6, from: 50, to: 110, group: [2, 4] }], stay: 1,
                 moments: [{ at: 150, text: 'Trivia, round two!', kinds: ['regular'] }, { at: 270, text: 'Final round!', kinds: ['regular'] }] },
    watch:     { name: 'Watch party', days: [0, 3, 6], cost: 20, unlock: { tvs: 2, seats: 12 }, blurb: 'The game is on. Fans pack in, and every score sends them to the bar.',
                 waves: [{ kind: 'fans', n: 8, from: 40, to: 140, group: [2, 4] }],
                 moments: [{ at: 180, text: 'TOUCHDOWN!', kinds: ['fans'] }, { at: 280, text: 'Field goal!', kinds: ['fans'] }, { at: 360, text: 'They won it!', kinds: ['fans'] }] },
    karaoke:   { name: 'Karaoke night', days: [3], cost: 60, unlock: { built: 'jukebox', stage: 1 }, blurb: 'The loud ones take the mic. The crowd buys rounds.',
                 waves: [{ kind: 'party', n: 6, from: 150, to: 300, group: [2, 3] }],
                 moments: [{ at: 220, text: 'Someone is singing!', kinds: null }, { at: 330, text: 'Encore!', kinds: null }] },
    gloria:    { name: 'Gloria Vance', act: 'gloria', days: [0, 1, 2, 3, 4, 5, 6], cost: 60, unlock: { chapter: 2, piano: 1 }, blurb: 'Plays the pub piano, all the old ones. Couples and regulars come for her.',
                 waves: [{ kind: 'regular', n: 2, from: 30, to: 150, group: [1, 2] }, { kind: 'date', n: 2, from: 60, to: 200, group: [2, 2] }],
                 moments: [{ at: 105, text: 'Gloria takes a bow!', kinds: ['date'] }, { at: 230, text: 'One more, Gloria!', kinds: ['regular', 'date'] }] },
    teddy:     { name: 'Teddy Marsh', act: 'teddy', days: [0, 1, 2, 3, 4, 5, 6], cost: 70, unlock: { chapter: 2, stage: 1 }, blurb: 'One guitar and a stool. Regulars and the after-work folks stay to listen.',
                 waves: [{ kind: 'regular', n: 2, from: 30, to: 150, group: [1, 2] }, { kind: 'afterwork', n: 1, from: 20, to: 120, group: [2, 2] }],
                 moments: [{ at: 105, text: 'Teddy tips his hat!', kinds: ['afterwork'] }, { at: 230, text: 'Encore for Teddy!', kinds: ['regular', 'afterwork'] }] },
    playoff:   { name: 'Playoff night', big: true, day: 3, unlock: { chapter: 2, tvs: 2, seats: 16 }, blurb: 'Win or go home. Overtime runs past last call.',
                 waves: [{ kind: 'fans', n: 12, from: 30, to: 150, group: [2, 4] }], crowd: 1.1, goal: 1.3, overtimeS: 30,
                 moments: [{ at: 200, text: 'TOUCHDOWN!', kinds: ['fans'] }, { at: 330, text: 'OVERTIME!', kinds: ['fans'] }] },
    bach:      { name: 'Bachelorette party', big: true, day: 5, unlock: { chapter: 2, table: 4 }, blurb: 'A big group, a lot of shots. Get the bride home safe.',
                 waves: [{ kind: 'bach', n: 6, from: 30, to: 31, group: [6, 6] }], goal: 1.2, brideBonus: 100,
                 moments: [{ at: 240, text: 'Shots for the bride!', kinds: ['bach'] }] },
    superbowl: { name: 'Super Bowl Sunday', big: true, day: 6, unlock: { chapter: 2, tvs: 3, seats: 24, hires: 1 }, blurb: 'The biggest game of the year. Everybody comes.',
                 waves: [{ kind: 'fans', n: 18, from: 0, to: 120, group: [2, 4] }], crowd: 1.3, goal: 1.6,
                 moments: [{ at: 150, text: 'Kickoff!', kinds: ['fans'] }, { at: 240, text: 'Halftime!', kinds: null }, { at: 360, text: 'TOUCHDOWN!', kinds: ['fans'] }] },
    stpat:     { name: "St. Patrick's Day", big: true, day: 4, unlock: { chapter: 2, built: 'kitchen', taps: 3, vibe: { pub: 0.25 } }, blurb: 'Green beer. The doors open early and the line never ends.',
                 waves: [{ kind: 'party', n: 10, from: 0, to: 390, group: [2, 4] }, { kind: 'afterwork', n: 8, from: 0, to: 120, group: [2, 4] }], crowd: 1.3, goal: 1.5, green: true, beerUp: 1,
                 moments: [{ at: 210, text: 'Everybody is Irish tonight!', kinds: null }] },
  },
  bigOrder: ['playoff', 'bach', 'superbowl', 'stpat'],

  /* ENTERTAINMENT (the owner, 2026-12-23: "I want to be able to hire entertainment", then yes to one-night bookings and a house act).
     Two acts for now, the pub piano and one guitar. `kinds` is where each performs and what must be there. The two one-night
     bookings are `events` with an `act`. THE HOUSE ACT is `job`: found with an ad like any hire, with a talent and a charm, a
     fee once and a wage only on the nights they play. It keeps guests for one more by talent (`stay`, from a talent of 1 to
     one of 10), inside the same cap as the games (`games.max`). A busy pub has no seat to spare, so what pays for an act is tips: `tip` is what a charm of 10 adds,
     times `room`, how much a room that day of the week gives a player (Monday first). That is why the night matters. The numbers are from
     pubs the headless player grew: a good act loses a little Sunday to Thursday and earns on Friday and Saturday. `pay` is the wage: a base, and
     so much a point of each rating. `booked` is what the one-night acts are rated. The house act have the night off,
     unpaid, when anything else is booked. A big night they play if it is one of their days. `photoAt` nights in, a framed photo of them goes on
     the wall. `sets` are when they play, in minutes after 6 PM (looks and sound only). `who` is everyone there is to hire. */
  acts: {
    kinds: { piano: { name: 'Pub piano', place: 'piano', need: 'Needs the piano in the pub.' }, guitar: { name: 'One guitar', place: 'stage', need: 'Needs a stage.' } },
    job: { name: 'House act', blurb: 'Plays the nights you pick. Paid only for those.', cost: 60, stats: ['talent', 'charm'], pay: { base: 5, talent: 1, charm: 4.5 }, does: { talent: 'keeps guests for one more', charm: 'brings bigger tips' }, chapter: 2 },
    stay: [0.1, 0.2], tip: 0.35, room: [0.5, 0.55, 0.6, 0.75, 1.5, 1.5, 0.7], booked: { gloria: { talent: 9, charm: 9 }, teddy: { talent: 8, charm: 10 } }, days: [4, 5], photoAt: 10,
    sets: [[45, 110], [165, 235], [300, 365]],
    who: {
      gloria: { name: 'Gloria Vance', kind: 'piano' }, otto: { name: 'Otto Finch', kind: 'piano' }, mabel: { name: 'Mabel Crisp', kind: 'piano' }, linus: { name: 'Linus Pell', kind: 'piano' },
      teddy: { name: 'Teddy Marsh', kind: 'guitar' }, josie: { name: 'Josie Quill', kind: 'guitar' }, wes: { name: 'Wes Tolley', kind: 'guitar' }, nan: { name: 'Nan Birch', kind: 'guitar' },
    },
  },

  /* TROUBLE. A sloppy patron may start trouble (a chance a second, more for the party crowd and
     for a bar known as a pushover, less with Security on). It simmers for fuseS; if nobody deals
     with it, a brawl breaks out. Walk over and choose: kick them out, let them stay (it may boil
     over anyway), or fight: a timing meter, two hits to put them down, two misses and you are down. */
  trouble: {
    chancePerS: 0.012, kind: { regular: 0.5, afterwork: 1, party: 2 },
    fuseS: 20, stayBrawl: 0.6,
    brawlCost: 60, brawlWaste: 3, brawlLeave: 2, brawlStars: -1.5,
    pushoverMul: 0.35, pushoverDecay: 0.5, pushoverMax: 3, securityMul: 0.4, nearM: 2.5, nearPatience: 1.5,
    fight: { periodS: 1.1, zone: 0.26, hitsToWin: 2, missesToLose: 2, stunS: 6, lawsuit: 350, cheerStars: 0.5 },
  },

  /* A DRINK FOR YOU. It comes out of tonight's take. A little makes you better company (tips and
     patience up); too much and the room blurs, your pours wobble and you walk slower. */
  me: { cost: 6, buzz: 25, decayPerS: 0.25, tip: 1.2, patience: 0.85, slowWalk: 0.85, wobble: 0.45 },

  /* GAMES. Each of these in the room gives every patron this much chance of
     staying for one more drink, up to `max` in all. */
  games: { dart: 0.15, pool: 0.3, arcade: 0.1, pinball: 0.1, shuffle: 0.2, books: 0.05, max: 0.5 },

  /* CHAPTERS. The next one opens at the end of a night once the bar has what it
     `unlock`s with (the same checklist as events), `cheers` earned in this
     chapter and `nights` played in it. Its upgrades and hires appear from then
     on. After the last chapter come endless seasons, each asking for more. */
  chapters: [
    { n: 1, name: 'The Hole-in-the-Wall' },
    { n: 2, name: 'The Local', unlock: { builds: ['tap3', 'jukebox', 'tv'] }, cheers: 8, nights: 4 },
    { n: 3, name: 'The Spot', unlock: { seats: 26, hires: 2 }, cheers: 13, nights: 7 },
    { n: 4, name: 'The Place to Be', unlock: { seats: 32, tvs: 3, built: 'kitchen' }, cheers: 15, nights: 7 },
    { n: 5, name: 'The Institution', unlock: { seats: 38, hires: 3 }, cheers: 17, nights: 7 },
  ],
  season: { cheers: 17, step: 1, nights: 7 },

  /* CLAIM: the limits a bar kept on a device must sit inside to move into an account (functions/_bar/api.js) */
  claim: { maxNight: 400, maxCash: 1000000, maxBytes: 30000 },
  /* SAVES (the owner, 2026-12-03: "give each signed in user 3 save spaces"): a signed in player keeps up to
     this many pubs, each its own; a guest keeps one, on the device. */
  saves: { slots: 3 },

  /* STEPPING AWAY. The page stops the clock while it is out of sight. Away for `awayS` real seconds or more and the
     welcome back card comes up. After its button the room counts in from `count`, `beatS` seconds a number, and then
     the clock runs. The page reads this. The sim never does. */
  rest: { awayS: 5, count: 3, beatS: 0.8 },

  /* RENT. Mrs. Petrakis takes it at close every `day` (6 is Sunday): `base`, plus `perChapter` for each
     chapter past the first, plus whatever the lease has added. Short and she comes by in the morning. */
  rent: { day: 6, base: 250, perChapter: 150, lateFee: 0.25 },

  /* THE RIVAL. The Velvet opens across the street in Chapter 2 (a story beat). Each night it keeps
     `pull` of your crowd. When your reputation beats theirs the pull shrinks by `shrink`, and when it
     does not it grows by `grow`, between `min` and `max`. Their reputation climbs by `repStep` a night. */
  rival: { name: 'The Velvet', pull: 0.12, min: 0.03, max: 0.32, grow: 0.015, shrink: 0.02, rep: 3.9, repStep: 0.015, repMax: 4.7 },

  /* CHEERS. Up to three a night: one for the night's goal and one for each of
     the night's two asks. Two asks are drawn each night from the open ones.
     Each asks for `base` plus `step` for every chapter or season past the first
     (a `max` ask is "at most n" and does not grow). */
  asks: {
    drinks:  { text: 'Serve {n} drinks', stat: 'served', base: 22, step: 6 },
    perfect: { text: '{n} perfect pours', stat: 'perfect', base: 6, step: 3 },
    streak:  { text: 'A pour streak of {n}', stat: 'bestStreak', base: 4, step: 1 },
    tips:    { text: '{n} in tips', stat: 'tips', money: true, base: 30, step: 15 },
    rides:   { text: '{n} safe rides home', stat: 'safe', base: 2, step: 1 },
    waters:  { text: 'Pour {n} waters', stat: 'waters', base: 2, step: 1 },
    noWalk:  { text: 'Nobody gives up waiting', stat: 'gaveUp', max: true, base: 0 },
    noOver:  { text: 'Nobody served past sloppy', stat: 'overServed', max: true, base: 0 },
    food:    { text: 'Sell {n} plates', stat: 'food', base: 4, step: 2, built: 'kitchen' },
    noBrawl: { text: 'No brawls', stat: 'brawls', max: true, base: 0, chapter: 2 },
  },

  /* THE STORY. After you lock up, the morning brings someone with a problem.
     Each card's choices change things: `cash`, `rep`, a `flag` the story
     remembers, `tomorrow` (the next night's crowd, tips, patience, goal, extra
     walk-ins), a `later` card that comes back for you, or a bonus `cheer`.
     A choice with `test` checks the story's flags: `pass` if any is set, else
     `fail`. Beats come in order at a chapter's start; other mornings draw from
     the open cards, none twice within `cooldown` nights. */
  story: {
    cooldown: 8,
    walkIn: { from: 30, to: 300, group: [2, 3] },   // when a morning's extra walk-ins come (minutes after 6 PM)
    /* THE OPENING (the owner, 2026-12-03: "a movie of how you grew up around the bar and your uncle had it
       and he asks you if you want it and you say yes"). It plays once, before the very first night, staged in
       the room. Tap to move on, Skip to leave it. A scene with `ask` waits for your answer. `s` is how long a
       scene holds; `shot` and `cast` are how main.js stages it; `lit` is the bar open, lights up. */
    opening: {
      uncle: { name: 'Uncle Ray', shirt: 0x7a2a22, pants: 0x34404e, young: 0x3a2618, old: 0xc8c8c8 },
      scenes: [
        { s: 4.5, shot: 'wide', cast: 'past', lit: true, text: 'You grew up in this pub.' },
        { s: 4.5, shot: 'stools', cast: 'past', lit: true, text: 'Homework on stool two. Earl helped with the math. Badly.' },
        { s: 4.5, shot: 'taps', cast: 'pour', lit: true, text: 'Uncle Ray taught you to pour before you could drink.' },
        { s: 3, shot: 'wide', cast: 'alone', card: true, text: 'Twenty years later.' },
        { s: 5, shot: 'door', cast: 'walkin', text: 'You stop by after close. Ray is on stool one.' },
        { s: 4.5, shot: 'talk', cast: 'talk', who: 'ray', text: 'Forty years, kid. My knees are done.' },
        { shot: 'talk', cast: 'talk', who: 'ray', text: 'This place needs somebody who loves it. You want it?', ask: 'Yes' },
        { s: 4, shot: 'talk', cast: 'yes', who: 'ray', text: "Then it's yours. Earl's tab comes with it." },
        { s: 2.6, shot: 'wide', cast: 'none', card: true, text: 'Your first night.' },
      ],
    },
    /* who comes by in the morning: they walk in the door, up to the bar, and ask you themselves.
       `shirt` and `pants` are how they look in the room (colours, not numbers anyone reads). */
    cast: {
      earl:  { name: 'Earl', role: 'On stool one since forever', shirt: 0x8a2b22, pants: 0x3a3a44 },
      dot:   { name: 'Dot', role: 'A regular since before you were born', shirt: 0xb59ad6, pants: 0x5a4a6a },
      gus:   { name: 'Gus', role: 'The beer guy', shirt: 0x2f5a3a, pants: 0x2a2a2a },
      land:  { name: 'Mrs. Petrakis', role: 'Your landlord', shirt: 0x1c1c1c, pants: 0x1c1c1c },
      hale:  { name: 'Inspector Hale', role: 'The health department', shirt: 0xe8e8e8, pants: 0x30353d },
      tommy: { name: 'Cousin Tommy', role: 'Family. Unfortunately.', shirt: 0xe07a2a, pants: 0x34507a },
      ruth:  { name: 'Ruth', role: 'Runs the neighborhood paper', shirt: 0x2f8a8a, pants: 0x4a3a2a },
      vince: { name: 'Vince', role: 'Owns The Velvet, across the street', shirt: 0x5a1a6a, pants: 0x111111 },
      /* THE HIRING AGENT (the owner, 2026-12-10): post an ad after hours and she walks in the next day, before you
         open, and hands you the list. `hand` is what she says on the way in, `bye` and `none` on the way out. */
      agent: { name: 'June', role: 'The hiring agent', shirt: 0x2c4a6e, pants: 0x23262e,
        hand: 'Here is who answered your ad.', bye: 'Good pick. They start tonight.', none: 'No hard feelings. Post again any time.' },
    },
    visit: { speed: 1.7, sayS: 3.5 },   // how fast they walk in, and how long their answer stays up
    cards: {
      /* THE DOG (the owner, 2026-12-22, saying yes to this card). It comes once from Chapter 2, on a morning with no beat of its
         own, and it waits: turned away kindly, it is back in a few days. Taking it in opens it in the shop. */
      dog: { who: 'dot', once: 1, chapter: 2, text: 'There is a dog at the door. Dot says it followed her here. It seems to like the place.',
        choices: [
          { label: 'Let it stay', say: 'A tail thumps. Now it needs a basket.', flag: 'dog', opens: 'dog' },
          { label: 'Not just yet', say: 'Dot will feed it for a few days. It will be back.', later: { card: 'dog', in: 3 } },
        ] },
      /* chapter 1 */
      earlTab: { who: 'earl', beat: 1, text: 'Earl says your uncle let him run a tab. For twenty years.',
        choices: [
          { label: 'Earl drinks on a tab', say: 'Earl raises a glass to you.', flag: 'earlTab', tomorrow: { kinds: { regular: 2 } }, later: { card: 'earlPays', in: 5 } },
          { label: 'Cash only, Earl', say: 'Earl grumbles. He tells his friends.', rep: -0.1, tomorrow: { kinds: { regular: -1 } } },
        ] },
      gusKegs: { who: 'gus', beat: 1, text: 'Gus has a pallet of kegs he cannot explain. Half price.',
        choices: [
          { label: 'Take the kegs', say: 'Cheap beer. Nobody asks.', cash: 120, flag: 'hotKegs', later: { card: 'haleKegs', in: 4 } },
          { label: 'No thanks, Gus', say: 'Gus nods. He respects that.', rep: 0.05, flag: 'gusFriend' },
        ] },
      leak: { who: 'land', beat: 1, text: 'The roof leaks over the tables. Mrs. Petrakis says that is your problem.',
        choices: [
          { label: 'Fix it right', say: 'Dry as a bone.', cash: -150, flag: 'roofFixed' },
          { label: 'Put a bucket under it', say: 'Drip. Drip. Drip.', tomorrow: { tips: 0.9 }, flag: 'leak', later: { card: 'leakWorse', in: 5 } },
        ] },
      dotBday: { who: 'dot', text: 'Dot turns eighty this week. She wants to spend it here.',
        choices: [
          { label: 'Throw her a party', say: 'The whole block shows up for Dot.', cash: -60, rep: 0.1, tomorrow: { kinds: { regular: 4 } } },
          { label: 'A card and a free drink', say: 'Dot cries a little. The good kind.', rep: 0.03 },
        ] },
      tommyShift: { who: 'tommy', text: 'Cousin Tommy needs cash. He swears he can work the door.',
        choices: [
          { label: 'Give Tommy a night', say: 'Tommy brings every friend he has.', cash: -40, tomorrow: { crowd: 1.15, patience: 0.95 } },
          { label: 'Not tonight, Tommy', say: 'Tommy tells your aunt.', rep: -0.02 },
        ] },
      paper: { who: 'ruth', text: 'Ruth from the paper wants to write about the pub. She asks what makes it special.',
        choices: [
          { label: 'The regulars', say: 'Ruth loves it. So do the regulars.', tomorrow: { kinds: { regular: 3 } }, rep: 0.05 },
          { label: 'The cheap drinks', say: 'A line forms. They are thirsty.', tomorrow: { crowd: 1.2, tips: 0.9 } },
          { label: 'Nothing yet', say: 'Ruth writes three sentences. One is about the smell.', rep: -0.05 },
        ] },
      darts: { who: 'dot', text: 'The darts league lost its bar. Dot says they need a new home.',
        choices: [
          { label: 'Welcome them', say: 'Darts fly. Nobody gets hurt. Yet.', tomorrow: { kinds: { regular: 3 } }, rep: 0.03 },
          { label: 'No room', say: 'They go to the bowling alley.', rep: -0.02 },
        ] },
      ring: { who: 'tommy', text: 'Tommy found an engagement ring in the bathroom.',
        choices: [
          { label: 'Keep it safe behind the bar', say: 'It sits in the register. You check it twice an hour.', later: { card: 'ringBack', in: 2 } },
          { label: 'Tommy should hold it', say: 'Tommy loses it in a day. You pay for it.', cash: -120 },
        ] },
      chili: { who: 'land', text: 'Mrs. Petrakis judges the block chili cookoff. She wants your entry.',
        choices: [
          { label: 'Enter Gus\'s family recipe', test: ['gusFriend'], pass: { say: 'First place. Mrs. Petrakis almost smiles.', rep: 0.1, cheer: 1 }, fail: { say: 'Gus will not share it with you. You enter canned chili.', rep: -0.03 } },
          { label: 'Sit this one out', say: 'Next year.' },
        ] },
      puppies: { who: 'earl', text: 'Earl\'s dog had puppies. He wants to bring them by.',
        choices: [
          { label: 'Puppies at the bar', say: 'Nobody has ever been this happy.', tomorrow: { crowd: 1.1, tips: 1.1 } },
          { label: 'Health code, Earl', say: 'Earl shows you pictures instead.', test: ['honest', 'clean'], pass: { say: 'Hale hears about it. Hale approves.', rep: 0.05 }, fail: { say: 'Earl shows you pictures instead.' } },
        ] },
      band: { who: 'ruth', chapter: 2, text: 'A local band wants to play for tips. They are loud. They are okay.',
        choices: [
          { label: 'Let them play', say: 'Their friends all come. Their friends drink.', tomorrow: { walkIn: { party: 6 }, patience: 0.95 } },
          { label: 'Jukebox only', say: 'The jukebox does not ask for a cut.' },
        ] },
      /* RENT: the lease, and a short week. Only drawn when its `flag` is set. */
      lease: { who: 'land', beat: 1, chapter: 2, text: 'Mrs. Petrakis says the lease is up. The rent goes up with it.',
        choices: [
          { label: 'Sign it', say: 'She almost smiles. Almost.', rentUp: 100 },
          { label: 'Ask for a better deal', test: ['roofFixed', 'honest'], pass: { say: 'You kept the place up. She meets you halfway.', rentUp: 50 }, fail: { say: 'She does not like being asked.', rentUp: 150, rep: -0.03 } },
        ] },
      leaseThree: { who: 'land', beat: 1, chapter: 3, text: 'Mrs. Petrakis has seen the crowds. She has a new lease.',
        choices: [
          { label: 'Sign it', say: 'Business is business.', rentUp: 150 },
          { label: 'Sign for three years', say: 'More now. Steady after.', rentUp: 200, flag: 'longLease' },
        ] },
      /* THE RIVAL: Vince and The Velvet */
      velvet: { who: 'vince', beat: 2, chapter: 2, text: 'Vince opened The Velvet across the street. Velvet ropes. Sixteen dollar cocktails. He came to say hi.',
        choices: [
          { label: 'Buy him a beer', say: 'Vince drinks it. He says it is cute in here.', flag: 'rivalOpen', rival: -0.02, cash: -5 },
          { label: 'Tell him to get out', say: 'He laughs all the way across the street.', flag: 'rivalOpen', rival: 0.02, rep: 0.02 },
        ] },
      poach: { who: 'vince', chapter: 2, flag: 'rivalOpen', text: 'Vince is handing out free shot cards to your regulars on the sidewalk.',
        choices: [
          { label: 'A free round for the regulars', say: 'They stay. They remember.', cash: -80, rival: -0.04, tomorrow: { kinds: { regular: 2 } } },
          { label: 'Let them go', say: 'A few go. A few come back.', rival: 0.03 },
        ] },
      vinceHire: { who: 'vince', chapter: 3, flag: 'rivalOpen', text: 'Vince tried to hire away your staff. They told you about it.',
        choices: [
          { label: 'Give them a raise', say: 'They stay. Vince sulks.', cash: -150, rival: -0.03 },
          { label: 'Wish them luck', test: ['team', 'clean'], pass: { say: 'They stay anyway. They like it here.', rival: -0.02 }, fail: { say: 'Nobody leaves. Everybody asks for more.', tomorrow: { patience: 0.9 } } },
        ] },
      vinceOffer: { who: 'vince', chapter: 4, flag: 'rivalOpen', text: 'Vince wants to buy you out. He says it nicely. Twice.',
        choices: [
          { label: 'Not for sale', say: 'The whole bar hears you say it.', rep: 0.08, tomorrow: { kinds: { regular: 3 } } },
          { label: 'Throw him out', say: 'Earl holds the door.', rival: -0.04, rep: 0.03 },
        ] },
      /* follow ups: a choice comes back */
      rentShort: { who: 'land', follow: true, text: 'Mrs. Petrakis came for the rent. You are short.',
        choices: [
          { label: 'Pay what you have, the rest late', say: 'She writes it in a little book. With a fee.', late: true },
          { label: 'Borrow from Tommy', say: 'Tommy pays her. Tommy will remember.', cash: 300, later: { card: 'tommyCollects', in: 5 } },
        ] },
      tommyCollects: { who: 'tommy', follow: true, text: 'Tommy wants his money back. With a little extra.',
        choices: [
          { label: 'Pay him back', say: 'Square. Tommy hugs you too long.', cash: -340 },
          { label: 'Give him shifts instead', say: 'Tommy works the door. Tommy loves the door.', tomorrow: { crowd: 1.1, patience: 0.9 }, cash: -150 },
        ] },
      ringBack: { who: 'tommy', follow: true, text: 'A shaking guy asks about a ring. It was his grandmother\'s.',
        choices: [ { label: 'Hand it over', say: 'He proposes at the bar. She says yes. Everyone cheers.', cash: 100, rep: 0.05 } ] },
      earlPays: { who: 'earl', follow: true, text: 'Earl slaps an envelope on the bar. His tab. Every cent.',
        choices: [ { label: 'Thanks, Earl', say: 'Earl was good for it. Told you.', cash: 90, rep: 0.05 } ] },
      haleKegs: { who: 'hale', follow: true, text: 'Inspector Hale wants to know where your kegs came from.',
        choices: [
          { label: 'Tell the truth', say: 'A fine. But Hale trusts you now.', cash: -150, flag: 'honest' },
          { label: 'Talk your way out', test: ['honest', 'roofFixed'], pass: { say: 'Hale lets it go. This time.', rep: -0.05 }, fail: { say: 'Hale does not buy it. A bigger fine.', cash: -300, rep: -0.15 } },
        ] },
      leakWorse: { who: 'land', follow: true, text: 'The bucket overflowed. The ceiling tile came down on a table.',
        choices: [
          { label: 'Fix it now', say: 'Fixed. It cost more now.', cash: -300, flag: 'roofFixed' },
          { label: 'Comp their drinks', say: 'They laugh about it. Mostly.', cash: -80, rep: -0.1 },
        ] },
      /* chapter 2 */
      league: { who: 'earl', beat: 2, chapter: 2, text: 'The softball league wants a sponsor. Earl plays second base.',
        choices: [
          { label: 'Sponsor the team', say: 'Your name is on twelve shirts.', cash: -150, flag: 'team', later: { card: 'leagueWin', in: 6 } },
          { label: 'Pass', say: 'Earl plays for the funeral home now.', tomorrow: { kinds: { regular: -1 } } },
        ] },
      haleVisit: { who: 'hale', beat: 2, chapter: 2, text: 'Inspector Hale is coming tomorrow. Surprise.',
        choices: [
          { label: 'Deep clean tonight', say: 'You scrub until the sun comes up.', cash: -100, flag: 'clean', rep: 0.05 },
          { label: 'Wing it', test: ['clean', 'roofFixed'], pass: { say: 'Hale finds nothing. Hale seems disappointed.', rep: 0.1 }, fail: { say: 'Hale finds plenty. A fine and a sign in the window.', cash: -200, rep: -0.15 } },
        ] },
      leagueWin: { who: 'earl', follow: true, text: 'Your team won the league. They want to celebrate here.',
        choices: [
          { label: 'First round is on you', say: 'The trophy sits behind the bar now.', cash: -80, rep: 0.1, tomorrow: { kinds: { regular: 4 } }, cheer: 1 },
          { label: 'Congrats, team', say: 'They celebrate. Somewhere else.', rep: -0.05 },
        ] },
      rehearsal: { who: 'ruth', chapter: 2, text: 'A couple met at your pub. They want their rehearsal dinner here.',
        choices: [
          { label: 'Say yes', say: 'There are speeches. Somebody cries.', tomorrow: { walkIn: { date: 6 }, goal: 1.1 } },
          { label: 'We are not that kind of place', say: 'They book the steakhouse.', rep: -0.03 },
        ] },
      viral: { who: 'tommy', chapter: 2, text: 'Tommy filmed Earl dancing. Half the city has seen it.',
        choices: [
          { label: 'Lean into it', say: 'Strangers ask for the Earl special.', tomorrow: { crowd: 1.35, patience: 0.9 } },
          { label: 'Make Tommy take it down', say: 'Earl thanks you. Quietly.', rep: 0.05, tomorrow: { kinds: { regular: 2 } } },
        ] },
      cooler: { who: 'gus', chapter: 2, text: 'The keg cooler is dying. Gus knows a guy.',
        choices: [
          { label: 'New cooler', say: 'Cold beer. Cold bill.', cash: -250 },
          { label: 'Gus\'s guy', test: ['gusFriend'], pass: { say: 'Gus\'s guy is good. Gus is a friend.', cash: -60 }, fail: { say: 'Gus\'s guy is not good. Warm beer all night.', cash: -60, tomorrow: { tips: 0.8 } } },
        ] },
      /* chapter 3 and on: bigger asks */
      bus: { who: 'tommy', chapter: 3, text: 'A tour bus broke down out front. Forty thirsty people.',
        choices: [
          { label: 'Open early for them', say: 'Forty people. One of you.', tomorrow: { walkIn: { party: 10 }, patience: 0.9, goal: 1.15 } },
          { label: 'Point them down the street', say: 'They wave from the bus.', rep: -0.02 },
        ] },
      raise: { who: 'dot', chapter: 3, text: 'Dot says your staff are tired. A bonus would go a long way.',
        choices: [
          { label: 'Pay a bonus', say: 'Everybody moves a little faster.', cash: -150, tomorrow: { patience: 1.1 } },
          { label: 'Maybe next month', say: 'Nobody says anything. That is worse.', tomorrow: { tips: 0.9 } },
        ] },
      critic: { who: 'ruth', chapter: 3, text: 'Ruth says a big food and drink writer is coming tomorrow.',
        choices: [
          { label: 'Get ready', say: 'Every glass is polished. Twice.', cash: -80, tomorrow: { tips: 1.15, goal: 1.1 } },
          { label: 'Treat them like anyone', say: 'That is the pub they come for.', rep: 0.05 },
        ] },
      blackout: { who: 'land', chapter: 4, text: 'The block lost power. Mrs. Petrakis has candles.',
        choices: [
          { label: 'Candles and cash only', say: 'The best night anybody remembers.', tomorrow: { crowd: 0.85, tips: 1.25 } },
          { label: 'Rent a generator', say: 'The only lights on the street.', cash: -200, tomorrow: { crowd: 1.25 } },
        ] },
      reunion: { who: 'earl', chapter: 4, text: 'Earl\'s class is having its reunion. Fifty years.',
        choices: [
          { label: 'Host it', say: 'Old songs. Old stories. New tabs.', tomorrow: { kinds: { regular: 6 }, goal: 1.1 }, rep: 0.05 },
          { label: 'Too busy', say: 'Earl understands. He says so twice.', rep: -0.05 },
        ] },
      offer: { who: 'gus', chapter: 5, text: 'Gus says a chain wants to buy your pub. Big money.',
        choices: [
          { label: 'Not for sale', say: 'The regulars hear about it. They stay late.', rep: 0.1, tomorrow: { kinds: { regular: 3 } } },
          { label: 'Hear them out', say: 'You listen. You say no. Word gets around.', rep: -0.05, cash: 100 },
        ] },
    },
  },

  /* BUZZ. Every drink adds its `buzz` times the patron's kind; water takes
     some away. It wears off slowly. The stages are where the meter sits. */
  buzz: {
    decayPerS: 0.06,
    chatty: 22, loud: 48, sloppy: 70, done: 90,
    tip: { fresh: 1, chatty: 1.15, loud: 1.3, sloppy: 0.8, done: 0.6 },
    loudAnnoys: 1.25,     // a loud patron drains the patience of the stools either side this much faster
    sloppySpill: 0.22,    // the chance a sloppy patron knocks the drink over as it lands
    waterRestS: 10,       // after a water, this long before the next order
  },

  /* WHO COMES IN. Each kind multiplies the base numbers. */
  patrons: {
    patienceS: 38,        // how long an order waits before they give up (the owner, 2026-11-30: 24 was too fast)
    settleS: [2, 4],      // sat down to first order
    drinkS: [13, 19],     // one drink, start to finish
    tipRate: 0.2,         // of the tab, at a perfect pour and fresh
    kinds: {
      /* `orders`: how much each crowd leans to each kind of drink the bar has on (CONFIG.menu.family) */
      regular:   { label: 'Regular', patience: 1.4, buzz: 0.8, drinks: [3, 4], tip: 1.2, food: 0.15, drove: 0.5, orders: { beer: 0.9, mixed: 0.1, rocks: 0.3, wine: 0.05, cocktail: 0.05 } },
      afterwork: { label: 'After work', patience: 1.0, buzz: 1.0, drinks: [2, 3], tip: 1.0, food: 0.25, drove: 0.6, orders: { beer: 0.63, shot: 0.07, mixed: 0.3, rocks: 0.2, wine: 0.25, cocktail: 0.3 } },
      date:      { label: 'Date night', patience: 1.3, buzz: 0.7, drinks: [2, 3], tip: 1.5, food: 0.3, drove: 0.6, hatesLoud: 2, orders: { beer: 0.3, mixed: 0.7, rocks: 0.1, wine: 1, cocktail: 1 } },
      fans:      { label: 'Fans', patience: 1.0, buzz: 1.1, drinks: [3, 5], tip: 1.1, food: 0.35, drove: 0.5, orders: { beer: 0.8, shot: 0.15, mixed: 0.05, rocks: 0.1, cocktail: 0.05 } },
      bach:      { label: 'Bachelorette party', patience: 0.9, buzz: 1.4, drinks: [4, 6], tip: 1.6, food: 0.1, drove: 0, orders: { beer: 0.28, shot: 0.42, mixed: 0.3, wine: 0.5, cocktail: 0.8 } },
      party:     { label: 'Party crowd', patience: 0.8, buzz: 1.35, drinks: [4, 5], tip: 1.4, food: 0.2, drove: 0.4, orders: { beer: 0.42, shot: 0.28, mixed: 0.3, cocktail: 0.3, wine: 0.05 } },
      /* they walk in when the menu calls them: a wine list, a cocktail menu */
      wine:      { label: 'Wine crowd', patience: 1.5, buzz: 0.6, drinks: [2, 3], tip: 1.5, food: 0.45, drove: 0.6, hatesLoud: 1.5, orders: { wine: 4, cocktail: 0.6, rocks: 0.3, beer: 0.3 } },
      cocktail:  { label: 'Cocktail crowd', patience: 1.1, buzz: 1.0, drinks: [2, 4], tip: 1.6, food: 0.2, drove: 0.4, orders: { cocktail: 4, rocks: 1, mixed: 0.6, wine: 0.4, beer: 0.3, shot: 0.2 } },
    },
  },

  /* THE REGULARS (the owner's cozy plan, 2026-12-13: "Regulars who remember", and "Sure" to the rewards). Eight people with
     names, each with their own days, drink and stool. They always come on their `days` (0 is Monday). A visit earns up to
     `served` + `perfect` + `care` points: a drink without giving up, a perfect pour from you, and nobody over-served,
     rude or in trouble. Points are never taken away. `hearts` is the points each heart takes, all told.
     What hearts bring: at `usualAt` they need no order taken and the usual is one tap; every heart past the first adds
     `tipStep` to their tips; at `friendAt` they bring a friend (`friends` in all on one night, at most) and their coaster
     goes on the board; at `keepAt` they leave a keepsake for the wall.
     In `list`: `stool` is a place at the bar from the north end, 0 is stool one. `usual` is what they want, best first:
     tonight's usual is the first one the pub pours. `look` is the number people.js draws them from (Earl, Dot and Ruth
     keep the one the mornings use) and `wear` is what they always have on. */
  regulars: {
    points: { served: 1, perfect: 1, care: 1 },
    hearts: [2, 5, 9, 14, 21],
    usualAt: 1, tipStep: 0.1, friendAt: 3, friends: 2, keepAt: 4,
    list: {
      earl:    { name: 'Earl', about: 'On stool one since forever.', stool: 0, days: [0, 2, 4, 6], usual: ['lager'], keep: { id: 'glove', name: 'His old ball glove' },
                 look: 9570397, wear: { shirt: 0x8a2b22, pants: 0x3a3a44, body: 'broad', hair: 0, hairColor: 0xc2c0ba, skin: 0xf2c9a1, face: 'beard', glasses: false, outfit: 5 } },
      dot:     { name: 'Dot', about: 'Eighty, and still the best darts in the room.', stool: 1, days: [0, 3, 5], usual: ['housered', 'amber'], keep: { id: 'dart', name: 'Her lucky dart' },
                 look: 308194, wear: { shirt: 0xb59ad6, pants: 0x5a4a6a, body: 'slim', hair: 2, hairColor: 0xd8d6d2, skin: 0xf6d7b8, face: 'clean', glasses: 'glassesRound', outfit: 7 } },
      bigal:   { name: 'Big Al', about: 'Drives a truck. Laughs like one.', stool: 2, days: [1, 4, 5], usual: ['stout', 'dark', 'lager'], keep: { id: 'plate', name: 'The plate off his first truck' },
                 look: 77120, wear: { shirt: 0x3a5a8a, pants: 0x2c3a55, body: 'heavy', hair: 3, hairColor: 0x5a3a22, skin: 0xd9a47a, face: 'beard', glasses: false, outfit: 1 } },
      marisol: { name: 'Marisol', about: 'Plays guitar on the corner. Tips in coins.', stool: 3, days: [1, 3, 4], usual: ['margarita', 'vodsoda', 'lager'], keep: { id: 'guitar', name: 'Her first guitar' },
                 look: 51877, wear: { shirt: 0xe0604a, pants: 0x2f4f7f, body: 'medium', hair: 1, hairColor: 0x2b1d14, skin: 0xd9a47a, face: 'clean', glasses: false, outfit: 4 } },
      sully:   { name: 'Sully', about: 'Fishes all morning. Tells you about it all night.', stool: 4, days: [2, 5, 6], usual: ['ipa', 'amber'], keep: { id: 'wheel', name: 'The wheel off his old boat' },
                 look: 640233, wear: { shirt: 0x24476a, pants: 0x3a3a3a, body: 'medium', hair: 11, hairColor: 0xa04a22, skin: 0xf2c9a1, face: 'beard', glasses: false, outfit: 7 } },
      hank:    { name: 'Hank', about: 'Says he is retired. Nobody knows from what.', stool: 5, days: [1, 3, 6], usual: ['bourbon', 'shot'], keep: { id: 'shoe', name: 'A lucky horseshoe' },
                 look: 90411, wear: { shirt: 0x4f7a3a, pants: 0x5b4a36, body: 'broad', hair: 12, hairColor: 0x9a9a9a, skin: 0xf2c9a1, face: 'stache', glasses: false, outfit: 10 } },
      ruth:    { name: 'Ruth', about: 'Runs the neighborhood paper. Misses nothing.', stool: 6, days: [2, 4], usual: ['martini', 'gintonic', 'amber'], keep: { id: 'page', name: 'Your front page' },
                 look: 9976958, wear: { shirt: 0x2f8a8a, pants: 0x4a3a2a, body: 'medium', hair: 7, hairColor: 0x2b1d14, skin: 0x7a4b2e, face: 'clean', glasses: 'glasses', outfit: 13 } },
      otis:    { name: 'Otis', about: 'Had one hit record. Will hum it for you.', stool: 7, days: [5, 6], usual: ['oldfash', 'whiskeyginger', 'dark', 'amber'], keep: { id: 'record', name: 'His gold record' },
                 look: 233719, wear: { shirt: 0x6a3a6a, pants: 0x2a2430, body: 'slim', hair: 10, hairColor: 0x8a8884, skin: 0xa86f48, face: 'stache', glasses: false, outfit: 8 } },
    },
  },
  /* COASTERS: one for every drink first poured perfectly, every regular who brings a friend, every big night you ran.
     The list is worked out from the menu, the regulars and `bigOrder` (`coasterList` in sim.js), so it is always finite. */

  /* The arrivals for a night: how many of each kind, and when (minutes after 6 PM). */
  arrive: {
    regular:   { n: 4, nPerNight: 0.1, from: 0, to: 360 },
    afterwork: { n: 7, nPerNight: 0.2, from: 0, to: 150, group: [2, 3] },
    party:     { n: 6, nPerNight: 0.3, from: 180, to: 390, group: [1, 3] },
    gapS: 7,               // the least time between two parties at the door, in seconds
    seatMul: [1, 0],       // arrivals times (a + b * seats / 6). Demand already tops six stools, so more seats seat more of it
    repMul: [0.85, 0.05], // arrivals times (a + b * reputation stars)
    /* RUSHES: waves on top of the steady flow, bigger every night. `from` and `to` are minutes after 6 PM. */
    rushes: [
      { name: 'After-work rush', kind: 'afterwork', from: 20, to: 75, n: 3, nPerNight: 0.35, group: [2, 3] },
      { name: 'The late crush', kind: 'party', from: 270, to: 330, n: 4, nPerNight: 0.45, group: [2, 4] },
    ],
  },

  /* THE LINE AT THE DOOR: how long a party with no seats waits (seconds), and how many parties the line holds */
  door: { waitS: 30, lineMax: 4 },

  /* GETTING HOME. A patron leaves needing a ride when they drove and are
     sloppy or worse, or when anyone is done. The cab comes in `cabS`. */
  ride: { cabS: 6, safeHomeStars: 1 },

  /* What one patron thinks of the night, 1 to 5 stars. */
  stars: {
    start: 4, gaveUp: -1.5, overServed: -1.5, safeHome: 1, perfectAvg: 0.9, perfectBonus: 0.5,
    shortPours: -0.5, water: 0.25, min: 1, max: 5,
    repKeep: 0.7,         // reputation = this much of last night's plus the rest of tonight's
    repStart: 3,
  },

  /* TABLE SERVICE. A patron at a table, booth or high-top waits longer,
     nurses each drink, and tips a little more for the walk. */
  tables: { patience: 1.8, drinkS: 1.5, tip: 1.2, roundS: 6 },   // roundS: a tablemate this close to done drinks up and orders with the table

  /* VIBE. Every non-default style and every piece of decor adds vibe. Vibe
     adds a little to tips, walk-ins and patience, each up to a cap. */
  vibe: { tip: [0.008, 0.25], arrive: [0.006, 0.2], patience: [0.005, 0.15] },

  /* THE ROOM. Bigger rooms, a longer bar, the patio. Bought after hours from
     the Decorate menu. `needs` must be built first. */
  expand: {
    stool5: { name: 'Fifth stool', blurb: 'One more seat at the bar.', cost: 120 },
    stool6: { name: 'Sixth stool', blurb: 'One more seat at the bar.', cost: 160, needs: 'stool5' },
    barExt: { name: 'Longer bar', blurb: 'The bar runs further. Two more stools.', cost: 800, needs: 'stool6' },
    wide:   { name: 'Knock out the wall', blurb: 'Four more meters of floor to the east.', cost: 1200 },
    patio:  { name: 'Back patio', blurb: 'A courtyard out the side, string lights and all.', cost: 2000, needs: 'wide' },
    /* the pub you start with is the starter size, and the floor grows as you buy it (the owner, 2026-12-08: "we keep what
       we have as the starter size, and you can expand your grid") */
    wide2:  { name: 'Take the shop next door', blurb: 'Four more meters of floor again.', cost: 3500, needs: 'wide' },
  },

  /* HIRES. A hire runs part of the bar for you, a little slower than you.
     Hired after hours, paid every night they work. The server takes the
     tables (not the stools): pours, runs drinks, waters the sloppy, closes tabs. */
  /* cost and wage are what an average hire asks; a recruit's own fee and wage follow their ratings (`recruit`).
     `stats` are the ratings that matter for the role, and `does` says what each one does for them. */
  hires: {
    server:    { name: 'Server', blurb: 'Runs the tables: orders, drinks, food, empties.', cost: 300, wage: 50, speed: 0.8, pourQ: 0.9, think: 0.6, works: 'tables', unlock: { tables: 2 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    bartender: { name: 'Bartender', blurb: 'Runs the stools: orders, drinks, food, empties.', cost: 600, wage: 70, speed: 0.8, pourQ: 0.9, think: 0.6, works: 'stools', chapter: 2, unlock: { stools: 8 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    security:  { name: 'Security', blurb: 'Walks trouble out the door. Fewer fights start.', cost: 700, wage: 60, speed: 0.9, works: 'trouble', chapter: 2,
      stats: ['speed', 'charm'], does: { speed: 'gets there', charm: 'calms the room' } },
    cook:      { name: 'Cook', blurb: 'Fires the food the moment it is ordered.', cost: 500, wage: 40, needs: 'kitchen', chapter: 2,
      stats: ['speed', 'skill'], does: { speed: 'cooks fast', skill: 'food tips' } },
    barback:   { name: 'Barback', blurb: 'Clears the empties and runs the glass washer.', cost: 250, wage: 25, speed: 0.85, think: 1.0, works: 'mess',
      stats: ['speed', 'skill'], does: { speed: 'walks', skill: 'thinks ahead' } },
    /* A SECOND PAIR OF HANDS (the owner, 2026-12-10: "hiring one or more of them"). `same` names the job it doubles:
       it opens once that job is filled, and one ad for the job can fill both from the same list. */
    server2:   { name: 'Server', same: 'server', blurb: 'A second server. One cannot run a full floor.', cost: 400, wage: 50, speed: 0.8, pourQ: 0.9, think: 0.6, works: 'tables', unlock: { tables: 4 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    bartender2: { name: 'Bartender', same: 'bartender', blurb: 'A second bartender for a long bar.', cost: 600, wage: 70, speed: 0.8, pourQ: 0.9, think: 0.6, works: 'stools', chapter: 3, unlock: { stools: 8 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
  },
  /* RECRUITING (the owner, 2026-12-03: "you pay recruiters to go out and look for hires, and they come back with a
     list of employees that have different strengths and weaknesses... based on what you choose decides the level of
     candidates"). After hours: pick a role and how to look. The ad is paid up front. It brings `n` applicants, each
     rating from `lo` to `hi` (out of 10) on the role's stats. Hiring one pays their own fee on top. A rating of `mid`
     is an average hire; each point above or below moves what it does by its rate here (speed, skill, charm). An
     applicant's fee and wage scale with their average rating: cost * (fee[0] + fee[1] * avg). A new ad replaces the
     list, and the list keeps until you hire from it. */
  recruit: {
    ads: {
      sign:   { name: 'Help wanted sign', blurb: 'Taped in the window. Whoever walks by.', cost: 20, n: 2, lo: 1, hi: 6 },
      paper:  { name: 'Local paper', blurb: 'A small ad in the classifieds.', cost: 80, n: 3, lo: 2, hi: 7 },
      online: { name: 'Job site', blurb: 'More people see it. Better ones apply.', cost: 180, n: 4, lo: 3, hi: 8 },
      agency: { name: 'Hospitality recruiter', blurb: 'A pro brings you the best in town.', cost: 450, n: 3, lo: 5, hi: 10, chapter: 2 },
    },
    mid: 5, speed: 0.07, skill: 0.07, charm: 0.05,
    fee: [0.4, 0.12], wage: [0.6, 0.08],
    names: { speed: 'Speed', skill: 'Skill', charm: 'Charm', talent: 'Talent' },
    good: { talent: 'Stops a room.', speed: 'Quick on their feet.', skill: 'Knows the job cold.', charm: 'People love them.' },
    bad: { talent: 'Knows four songs.', speed: 'Slow on their feet.', skill: 'Still learning.', charm: 'Not a talker.' },
    goodAt: 8, badAt: 3,
    /* what an applicant says on their card: by what they are best at, or by how keen they are */
    says: {
      speed: ['I move fast. You will see.', 'Point me at it. It is done.', 'Busy nights are my favorite.'],
      skill: ['I have done this a long time.', 'Give me a rush. I like a rush.', 'I keep a tidy station.'],
      charm: ['People like me. Tips follow.', 'I know half the town by name.', 'I can talk anyone down.'],
      talent: ['Give me a warm room and a glass of water.', 'I know what they want to hear.', 'I played a boat once. It was a good boat.'],
      green: ['Thanks for calling me back!', 'I learn fast. Promise.', 'This would be my first real job.'],
    },
  },
  /* TRAINING (the owner, 2026-12-03: "maybe you can upgrade your staff so that they can handle tasks
     autonomously"). Once, after hours: a trained hire is quicker, and the server and the bartender
     also clear the seats they work. */
  train: {
    server:    { cost: 350, speed: 1.15, bus: true, blurb: 'Quicker on their feet and at the taps.' },
    bartender: { cost: 450, speed: 1.15, bus: true, blurb: 'Quicker on their feet and at the taps.' },
    barback:   { cost: 200, speed: 1.3, blurb: 'Quicker on their feet.' },
    server2:   { cost: 350, speed: 1.15, bus: true, blurb: 'Quicker on their feet and at the taps.' },
    bartender2: { cost: 450, speed: 1.15, bus: true, blurb: 'Quicker on their feet and at the taps.' },
  },
  /* BUSSING (the owner, 2026-12-03: "you have to clean up after the customers and bust the tables until
     you hire more staff"). A guest who had something leaves empties. Nobody sits at a messy seat until
     it is cleared: the empties go on a tray, one slot a seat, and into the glass washer. */
  bus: { slots: 1 },

  /* CASH ON THE TABLE (the owner, 2026-12-09). A guest who is done leaves the money where they sat and goes.
     It is picked up by walking within this many metres of it, or by clearing the seat. */
  cash: { reachM: 1.5 },

  /* THE LOOK. One style per surface. The first in each list is what the bar
     came with. `unlock` names a feat: earn it and the style is free. */
  /* YOUR LOOK (the owner, 2026-12-03: "you should also be able to customize your character and maybe unlock items
     and stuff like that"). Changed after hours with the `wear` command, in the Look tab. The first of each part is
     what you start in. cost is paid once, then it is yours; unlock is a feat that hands it to you. */
  wardrobe: {
    order: ['body', 'skin', 'hair', 'hairColor', 'face', 'eyes', 'glasses', 'shirt', 'bottom', 'shoes', 'apron'],
    names: { body: 'Build', skin: 'Skin', hair: 'Hair', hairColor: 'Hair colour', face: 'Face', eyes: 'Eyes', glasses: 'Glasses', shirt: 'Top', bottom: 'Legs', shoes: 'Shoes', apron: 'Apron' },
    body: { medium: { name: 'Medium build', cost: 0 }, slim: { name: 'Slim build', cost: 0 }, broad: { name: 'Broad build', cost: 0 }, heavy: { name: 'Big build', cost: 0 } },
    skin: { s1: { name: 'Fair', cost: 0, color: '#f6d7b8' }, s2: { name: 'Light', cost: 0, color: '#f2c9a1' }, s3: { name: 'Tan', cost: 0, color: '#d9a47a' }, s4: { name: 'Brown', cost: 0, color: '#a86f48' }, s5: { name: 'Deep', cost: 0, color: '#7a4b2e' } },
    hair: { short: { name: 'Short', cost: 0 }, long: { name: 'Long', cost: 0 }, bun: { name: 'Bun', cost: 0 }, buzzed: { name: 'Buzzed', cost: 0 }, curly: { name: 'Curly', cost: 0 }, bald: { name: 'Shaved', cost: 0 }, cap: { name: 'Pub cap', cost: 60, color: '#1f4a2f' },
      /* `gift` is a piece from the daily gift (`CONFIG.gift.pieces`): never sold, and in the list only once it is yours. `hat` is the hat it is */
      harborCap: { name: 'Harbor cap', gift: 1, cost: 0, color: '#27457a', hat: 'cap' }, wineCap: { name: 'Wine red cap', gift: 1, cost: 0, color: '#7c2136', hat: 'cap' },
      mustardBeanie: { name: 'Mustard beanie', gift: 1, cost: 0, color: '#d9a02e', hat: 'beanie' }, pineBeanie: { name: 'Pine beanie', gift: 1, cost: 0, color: '#2c6148', hat: 'beanie' } },
    hairColor: { brown: { name: 'Brown', cost: 0, color: '#5a3a22' }, black: { name: 'Black', cost: 0, color: '#111111' }, blonde: { name: 'Blonde', cost: 0, color: '#c9a25a' }, auburn: { name: 'Auburn', cost: 0, color: '#8a4a2a' }, grey: { name: 'Grey', cost: 0, color: '#9a9a9a' },
      pink: { name: 'Hot pink', cost: 0, unlock: 'tenNights', color: '#ff5ab0' }, teal: { name: 'Teal', cost: 0, unlock: 'clean', color: '#2fa89a' } },
    face: { clean: { name: 'Clean shaven', cost: 0 }, beard: { name: 'Beard', cost: 0 }, stache: { name: 'Moustache', cost: 0 } },
    /* the pieces a whole outfit needs (the owner, 2026-12-07). `frame` names the glasses people.js draws, `cut` the
       legs (0 trousers, 1 jeans with a turn-up, 2 shorts, 3 a skirt) and `kind` the shoe (0 trainer, 1 boot, 2 smart). */
    eyes: { brown: { name: 'Brown eyes', cost: 0, color: '#6b4423' }, dark: { name: 'Dark eyes', cost: 0, color: '#4a2c16' }, hazel: { name: 'Hazel eyes', cost: 0, color: '#7a8f3a' }, amber: { name: 'Amber eyes', cost: 0, color: '#b9862f' },
      blue: { name: 'Blue eyes', cost: 0, color: '#2f86d6' }, green: { name: 'Green eyes', cost: 0, color: '#3fa05a' }, grey: { name: 'Grey eyes', cost: 0, color: '#7f9bb0' } },
    glasses: { none: { name: 'No glasses', cost: 0 }, square: { name: 'Square frames', cost: 0, frame: 'glasses' }, round: { name: 'Round frames', cost: 0, frame: 'glassesRound' }, shades: { name: 'Shades', cost: 40, frame: 'shades' } },
    shirt: { white: { name: 'White shirt', cost: 0, color: '#f3efe6' }, black: { name: 'Black shirt', cost: 0, color: '#1c1c1e' },
      denim: { name: 'Denim shirt', cost: 80, color: '#3a5a8a', pattern: 'collar' }, flannel: { name: 'Red flannel', cost: 120, color: '#a8262b', pattern: 'check' },
      polo: { name: 'Pub green polo', cost: 150, color: '#1f6b3a', pattern: 'polo' }, stripe: { name: 'Rugby stripes', cost: 150, color: '#24508f', pattern: 'stripes' },
      gold: { name: 'Gold tap shirt', cost: 0, unlock: 'pints', color: '#d9a43a', pattern: 'collar' }, hero: { name: 'Designated hero tee', cost: 0, unlock: 'rides', color: '#2fa89a' },
      fave: { name: 'Local legend flannel', cost: 0, unlock: 'beloved', color: '#6b4fd0', pattern: 'check' },
      vneck: { name: 'Grey v-neck', cost: 0, color: '#8a8f96', pattern: 'vneck' }, tank: { name: 'Black tank top', cost: 0, color: '#1c1c1e', pattern: 'tank' },
      hoodie: { name: 'Grey hoodie', cost: 100, color: '#6f747c', pattern: 'hoodie' }, sweater: { name: 'Navy sweater', cost: 120, color: '#24365a', pattern: 'sweater' },
      dress: { name: 'Little black dress', cost: 150, color: '#1c1c1e', pattern: 'dress' }, jacket: { name: 'Leather jacket', cost: 200, color: '#2a2422', pattern: 'jacket' },
      blazer: { name: 'Owner blazer', cost: 250, color: '#2c3440', pattern: 'blazer' },
      /* from the daily gift. `trim` is the second colour the painting uses */
      argyle: { name: 'Argyle sweater', gift: 1, cost: 0, color: '#2f6b57', trim: '#e6c26a', pattern: 'argyle' }, berryArgyle: { name: 'Berry argyle', gift: 1, cost: 0, color: '#7d2f55', trim: '#f0b7c4', pattern: 'argyle' },
      fairIsle: { name: 'Fair isle sweater', gift: 1, cost: 0, color: '#a5372f', trim: '#f4ead6', pattern: 'fairisle' }, midnightIsle: { name: 'Midnight fair isle', gift: 1, cost: 0, color: '#22335c', trim: '#bfe0ee', pattern: 'fairisle' },
      plumVest: { name: 'Plum waistcoat', gift: 1, cost: 0, color: '#5a2b55', trim: '#d8b24a', pattern: 'vest' }, tweedVest: { name: 'Tweed waistcoat', gift: 1, cost: 0, color: '#7a6446', trim: '#3f6b4a', pattern: 'vest' },
      gingham: { name: 'Blue gingham shirt', gift: 1, cost: 0, color: '#3f73b8', trim: '#f2ede2', pattern: 'gingham' }, picnic: { name: 'Picnic gingham', gift: 1, cost: 0, color: '#c23b34', trim: '#f2ede2', pattern: 'gingham' },
      oatCardigan: { name: 'Oat cardigan', gift: 1, cost: 0, color: '#c4a679', trim: '#3a4a63', pattern: 'cardigan' }, raglan: { name: 'Softball raglan', gift: 1, cost: 0, color: '#efe8d8', trim: '#2f7d6f', pattern: 'raglan' },
      garden: { name: 'Garden shirt', gift: 1, cost: 0, color: '#2f8a86', trim: '#ffd9a0', pattern: 'garden' }, eveningGarden: { name: 'Evening garden shirt', gift: 1, cost: 0, color: '#2b2547', trim: '#ff9fb4', pattern: 'garden' } },
    bottom: { trousers: { name: 'Black trousers', cost: 0, color: '#22252b', cut: 0 }, jeans: { name: 'Blue jeans', cost: 0, color: '#2f4f7f', cut: 1 }, chinos: { name: 'Tan chinos', cost: 0, color: '#a88a5a', cut: 0 },
      shorts: { name: 'Shorts', cost: 0, color: '#4a5a44', cut: 2 }, skirt: { name: 'Black skirt', cost: 0, color: '#22252b', cut: 3 },
      rust: { name: 'Rust trousers', gift: 1, cost: 0, color: '#a0522d', cut: 0 }, forest: { name: 'Forest jeans', gift: 1, cost: 0, color: '#2e5a41', cut: 1 }, plum: { name: 'Plum trousers', gift: 1, cost: 0, color: '#643058', cut: 0 } },
    shoes: { trainers: { name: 'White trainers', cost: 0, color: '#e8e4dc', kind: 0 }, black: { name: 'Black trainers', cost: 0, color: '#1a1a1a', kind: 0 }, boots: { name: 'Brown boots', cost: 0, color: '#5a3a22', kind: 1 }, smart: { name: 'Smart shoes', cost: 0, color: '#1a1a1a', kind: 2 },
      cherry: { name: 'Cherry trainers', gift: 1, cost: 0, color: '#c4303a', kind: 0 }, oxblood: { name: 'Oxblood boots', gift: 1, cost: 0, color: '#7a2a2a', kind: 1 }, sand: { name: 'Sand smart shoes', gift: 1, cost: 0, color: '#c79a62', kind: 2 } },
    apron: { black: { name: 'Black apron', cost: 0, color: '#1b1b1b' }, none: { name: 'No apron', cost: 0 }, green: { name: 'Green apron', cost: 90, color: '#1f4a2f' },
      leather: { name: 'Leather apron', cost: 220, color: '#6a3f22' }, white: { name: 'Big night whites', cost: 0, unlock: 'bigNight', color: '#f0ece0' },
      barn: { name: 'Barn red apron', gift: 1, cost: 0, color: '#96302b' }, indigo: { name: 'Indigo apron', gift: 1, cost: 0, color: '#34508c' }, mustard: { name: 'Mustard apron', gift: 1, cost: 0, color: '#c9912b' }, copper: { name: 'Copper apron', gift: 1, cost: 0, color: '#b0623a' } },
  },
  styles: {
    floor: {
      /* the bar comes with worn old planks (the owner, 2026-12-03: "The checker floor is also very distracting
         maybe we can start with like a rustic old bar wooden floor and then you can upgrade from there") */
      oldwood:  { name: 'Old worn planks', cost: 0, vibe: 0, tags: { pub: 1, dive: 1 } },
      checker:  { name: 'Red checker', cost: 150, vibe: 1, tags: { dive: 2 } },
      planks:   { name: 'Pine planks', cost: 300, vibe: 2, tags: { pub: 2 } },
      tile:     { name: 'Black and white tile', cost: 350, vibe: 2, tags: { lounge: 1, dive: 1, cocktail: 1 } },
      concrete: { name: 'Sealed concrete', cost: 150, vibe: 1, tags: { dive: 2 } },
      terrazzo: { name: 'Terrazzo', cost: 600, vibe: 3, tags: { lounge: 2, wine: 1 } },
      taxi:     { name: 'Taxi checker', cost: 0, vibe: 4, unlock: 'rides', tags: { party: 2, dive: 1 } },
    },
    walls: {
      brick:  { name: 'Old brick', cost: 0, vibe: 0, tags: { dive: 2 } },
      wood:   { name: 'Dark wood paneling', cost: 400, vibe: 2, tags: { pub: 3 } },
      tin:    { name: 'Pressed tin', cost: 500, vibe: 3, tags: { pub: 1, dive: 1 } },
      damask: { name: 'Red damask', cost: 450, vibe: 2, tags: { lounge: 2, wine: 1 } },
      chalk:  { name: 'Chalkboard', cost: 350, vibe: 2, tags: { pub: 2 } },
      gold:   { name: 'Gold leaf', cost: 0, vibe: 5, unlock: 'clean', tags: { lounge: 3, party: 1, cocktail: 1 } },
    },
    bartop: {
      walnut: { name: 'Walnut', cost: 0, vibe: 0, tags: { pub: 1 } },
      oak:    { name: 'Oak', cost: 300, vibe: 1, tags: { pub: 2 } },
      zinc:   { name: 'Zinc', cost: 500, vibe: 2, tags: { dive: 1, lounge: 1, cocktail: 1 } },
      marble: { name: 'Marble', cost: 700, vibe: 3, tags: { lounge: 2, wine: 1 } },
      copper: { name: 'Hammered copper', cost: 0, vibe: 4, unlock: 'pints', tags: { pub: 2 } },
    },
    stools: {
      red:     { name: 'Red vinyl', cost: 0, vibe: 0, tags: { dive: 1 } },
      black:   { name: 'Black vinyl', cost: 120, vibe: 1, tags: { dive: 1 } },
      green:   { name: 'Green vinyl', cost: 120, vibe: 1, tags: { pub: 1 } },
      blue:    { name: 'Blue vinyl', cost: 120, vibe: 1, tags: { sports: 1 } },
      leopard: { name: 'Leopard', cost: 0, vibe: 3, unlock: 'beloved', tags: { party: 2 } },
    },
    neon: {
      amber:   { name: 'Warm amber neon', cost: 0, vibe: 0, tags: { pub: 1 } },
      pink:    { name: 'Pink neon', cost: 0, vibe: 0, tags: { party: 1 } },
      blue:    { name: 'Blue neon', cost: 100, vibe: 1, tags: { sports: 1 } },
      green:   { name: 'Green neon', cost: 100, vibe: 1, tags: { pub: 1 } },
      gold:    { name: 'Gold neon', cost: 150, vibe: 1, tags: { lounge: 1 } },
      rainbow: { name: 'Rainbow neon', cost: 0, vibe: 3, unlock: 'tenNights', tags: { party: 2 } },
    },
    lamps: {
      green:  { name: 'Green shades', cost: 0, vibe: 0, tags: { pub: 1 } },
      copper: { name: 'Copper shades', cost: 150, vibe: 1, tags: { pub: 1 } },
      red:    { name: 'Red shades', cost: 150, vibe: 1, tags: { dive: 1 } },
      milk:   { name: 'Milk glass', cost: 200, vibe: 2, tags: { lounge: 2 } },
    },
  },

  /* THINGS YOU PLACE. Floor pieces sit on a 1 m grid (w by d cells, turned
     with rot); wall pieces hang on a wall spot. `seats` makes it a table.
     `wall: true` floor pieces must touch a wall; `patio: true` only go outside.
     `styles` are its finishes, the first one first: free to change once it is yours (the owner, 2026-12-22: "Free to swap once
     you own"). `spot: 'back'` stands in the corner or against the back wall and `spot: 'door'` just inside the door, both off
     the grid (`map.js` `spots`). `tall` closes the wall spots behind it. `patience` is everyone's, `soft` is whoever sits on it.
     `pet` is never sold. `flag` waits for the story. What a game is worth is in `games`. */
  items: {
    table2:  { name: 'Table for two', cat: 'seat', cost: 220, vibe: 1, w: 2, d: 1, seats: 2, tags: { lounge: 1 } },
    table4:  { name: 'Four-top', cat: 'seat', cost: 380, vibe: 1, w: 2, d: 2, seats: 4, tags: { pub: 1 } },
    booth:   { name: 'Booth', cat: 'seat', cost: 520, vibe: 3, w: 2, d: 2, seats: 4, wall: true, tags: { pub: 2, lounge: 1 } },
    hightop: { name: 'High-top', cat: 'seat', cost: 160, vibe: 1, w: 1, d: 1, seats: 2, stand: true, tags: { dive: 1, sports: 1 } },
    picnic:  { name: 'Picnic table', cat: 'seat', cost: 300, vibe: 2, w: 2, d: 2, seats: 6, patio: true, tags: { party: 1 } },
    plant:   { name: 'Potted palm', cat: 'floor', cost: 60, vibe: 1, w: 1, d: 1, tags: { lounge: 1 } },
    arcade:  { name: 'Arcade cabinet', cat: 'floor', cost: 450, vibe: 4, w: 1, d: 1, wall: true, tags: { dive: 2, party: 1 } },
    pool:    { name: 'Pool table', cat: 'floor', cost: 900, vibe: 6, w: 3, d: 2, tags: { dive: 2, sports: 1 } },
    popcorn: { name: 'Popcorn cart', cat: 'floor', cost: 150, vibe: 2, w: 1, d: 1, tags: { sports: 1 } },
    firepit: { name: 'Fire pit', cat: 'floor', cost: 400, vibe: 4, w: 2, d: 2, patio: true, tags: { party: 2 } },
    disco:   { name: 'Mirror ball', cat: 'floor', cost: 0, vibe: 5, w: 1, d: 1, unlock: 'bigNight', tags: { party: 4 } },
    uncle:   { name: 'Photo of your uncle', cat: 'wall', cost: 0, vibe: 2, max: 1, tags: { dive: 1, pub: 1 } },
    poster:  { name: 'Concert poster', cat: 'wall', cost: 40, vibe: 1, tags: { dive: 1, party: 1 } },
    pennant: { name: 'Team pennants', cat: 'wall', cost: 50, vibe: 1, tags: { sports: 2 } },
    clock:   { name: 'Beer clock', cat: 'wall', cost: 70, vibe: 1, tags: { pub: 1 } },
    chalk:   { name: 'Specials board', cat: 'wall', cost: 80, vibe: 1, tags: { pub: 2 } },
    bass:    { name: 'Mounted bass', cat: 'wall', cost: 90, vibe: 2, tags: { dive: 2 } },
    dart:    { name: 'Dartboard', cat: 'wall', cost: 120, vibe: 2, tags: { dive: 2, pub: 1 } },
    lights:  { name: 'String lights', cat: 'wall', cost: 120, vibe: 2, tags: { party: 1, lounge: 1 } },
    mirror:  { name: 'Bar mirror', cat: 'wall', cost: 150, vibe: 2, tags: { lounge: 2 } },
    jersey:  { name: 'Framed jersey', cat: 'wall', cost: 160, vibe: 2, tags: { sports: 2 } },
    tvwall:  { name: 'Wall TV', cat: 'wall', cost: 300, vibe: 2, tags: { sports: 3 } },
    stage:   { name: 'Stage', cat: 'floor', cost: 600, vibe: 4, w: 2, d: 2, wall: true, chapter: 2, tags: { party: 3 } },
    frame:   { name: 'Framed photo', cat: 'wall', cost: 0, vibe: 0, given: 1, tags: {}, styles: { gloria: 'Gloria Vance', otto: 'Otto Finch', mabel: 'Mabel Crisp', linus: 'Linus Pell', teddy: 'Teddy Marsh', josie: 'Josie Quill', wes: 'Wes Tolley', nan: 'Nan Birch' } },   // of a house act, `photoAt` nights in. Never on sale
    beer:    { name: 'Neon beer sign', cat: 'wall', cost: 200, vibe: 3, tags: { dive: 2 } },
    fireplace: { name: 'Fireplace', cat: 'floor', cost: 1400, vibe: 7, w: 2, d: 1, spot: 'back', tall: true, max: 1, chapter: 3, tags: { pub: 2, lounge: 2 },
      styles: { brick: 'Red brick', stone: 'Field stone', marble: 'White marble', tile: 'Painted tile' } },
    piano:   { name: 'Upright piano', cat: 'floor', cost: 1200, vibe: 5, w: 2, d: 1, spot: 'back', max: 1, chapter: 2, patience: 1.05, blurb: 'Everyone waits a little longer.', tags: { pub: 1, lounge: 2 },
      styles: { walnut: 'Walnut', ebony: 'Ebony', cream: 'Cream and gold', barn: 'Saloon red', teal: 'Painted teal' } },
    sofa:    { name: 'Chesterfield sofa', cat: 'seat', cost: 600, vibe: 4, w: 2, d: 2, spot: 'back', max: 1, chapter: 2, seats: 2, soft: 1.25, blurb: 'Whoever sits here waits longer.', tags: { lounge: 3 },
      styles: { oxblood: 'Oxblood', bottle: 'Bottle green', tan: 'Tobacco tan', navy: 'Midnight blue', rose: 'Dusty rose' } },
    books:   { name: 'Bookshelf and games', cat: 'floor', cost: 350, vibe: 3, w: 1, d: 1, spot: 'back', tall: true, max: 1, chapter: 2, tags: { pub: 1, wine: 1 },
      styles: { walnut: 'Walnut', pine: 'Pine', black: 'Black', sage: 'Sage paint' } },
    barrel:  { name: 'Barrel table', cat: 'seat', cost: 240, vibe: 2, w: 1, d: 1, seats: 2, stand: true, tags: { pub: 1, dive: 1 },
      styles: { oak: 'Oak cask', char: 'Charred oak', green: 'Brewery green', red: 'Port red' } },
    shuffle: { name: 'Shuffleboard table', cat: 'floor', cost: 1000, vibe: 6, w: 3, d: 1, chapter: 3, tags: { pub: 1, sports: 2 },
      styles: { maple: 'Maple and walnut', black: 'Black and gold', sea: 'Seaside blue', barn: 'Barn board' } },
    pinball: { name: 'Pinball machine', cat: 'floor', cost: 650, vibe: 5, w: 1, d: 1, wall: true, chapter: 2, tags: { dive: 2, party: 1 },
      styles: { goat: 'Moon Goat', kraken: 'Kraken Cove', noodle: 'Neon Noodle', moth: 'Moth Manor' } },
    coats:   { name: 'Coat stand', cat: 'floor', cost: 140, vibe: 2, w: 1, d: 1, spot: 'door', max: 1, tags: { pub: 1 },
      styles: { bent: 'Bentwood', black: 'Black iron', white: 'White paint', brass: 'Brass' } },
    dog:     { name: 'Pub dog', cat: 'floor', cost: 250, vibe: 3, w: 1, d: 1, max: 1, pet: true, flag: 'dog', blurb: 'A basket, a bowl and a good vet.', wait: 'It has not found you yet.', tags: { pub: 2 },
      styles: { golden: 'Golden retriever', collie: 'Border collie', beagle: 'Beagle', frenchie: 'French bulldog', scruff: 'Scruffy terrier', lab: 'Black lab' } },
    parasol: { name: 'Umbrella and heater', cat: 'floor', cost: 450, vibe: 3, w: 2, d: 1, patio: true, tags: { party: 1, lounge: 1 },
      styles: { red: 'Red and cream', green: 'Garden green', navy: 'Navy stripe', sunset: 'Sunset' } },
    cues:    { name: 'Cue rack', cat: 'wall', cost: 180, vibe: 2, blurb: 'Looks best by a pool table.', tags: { sports: 1, dive: 1 },
      styles: { oak: 'Oak', mahogany: 'Mahogany', black: 'Black', green: 'Racing green' } },
    stained: { name: 'Stained glass', cat: 'wall', cost: 260, vibe: 3, blurb: 'Lights up at golden hour.', tags: { lounge: 1, pub: 1 },
      styles: { hops: 'Hop vine', harbor: 'Harbor at dusk', fox: 'The fox', sunrise: 'Sun and pint' } },
  },
  sellBack: 0.5,          // what a placed piece is worth when you take it out

  /* FEATS. Do the thing, unlock the look. Counted across every night. */
  feats: {
    rides:     { name: 'Designated hero', text: 'Get 10 people home safe.', stat: 'safe', at: 10 },
    pints:     { name: 'Perfect pints', text: 'Pour 100 perfect drinks.', stat: 'perfect', at: 100 },
    clean:     { name: 'Nobody waits', text: 'Serve 30 in a night with nobody giving up.', stat: 'clean', at: 1 },
    beloved:   { name: 'Neighborhood favorite', text: 'Reach 4.5 stars of reputation.', stat: 'rep', at: 4.5 },
    bigNight:  { name: 'Big night', text: 'Take in $500 in one night.', stat: 'bestTake', at: 500 },
    tenNights: { name: 'Ten nights in', text: 'Run the pub for 10 nights.', stat: 'nights', at: 10 },
  },

  economy: {
    startCash: 0,
    goal: { base: 210, perNight: 30, max: 380, seatCap: 1.9, seatFloor: 0.7, perHand: 6 }, // the max grows with seats / 6, from seatFloor (a pub of four stools) up to seatCap times
    goalBonus: 50,
    /* After hours: one pad a place. Each rises into the bar when bought. */
    upgrades: {
      tap3:    { name: 'Third tap', blurb: 'A Dark beer on tap.', cost: 300, order: 1, arrive: 1.1, tags: { pub: 1 } },
      jukebox: { name: 'Jukebox', blurb: 'Music keeps them longer.', cost: 300, order: 2, patience: 1.2, drinks: 1, tip: 1.05, tags: { party: 2, dive: 1 } },
      tv:      { name: 'TV', blurb: 'The game is on. More walk in.', cost: 350, order: 3, arrive: 1.2, tags: { sports: 3 } },
      mixers:  { name: 'Mixers', blurb: 'A soda gun and a speed rail. Rum and cola, vodka soda.', cost: 500, order: 4, chapter: 2, tags: { lounge: 2 } },
      kitchen: { name: 'Kitchen', blurb: 'Wings and fries. Food sells, and it slows the buzz.', cost: 900, order: 5, chapter: 2, tags: { sports: 1, pub: 1 } },
      /* WHAT YOU POUR DECIDES WHAT YOU ARE (the owner, 2026-12-03). Each opens two lines on the menu. They are a
         direction, not a must, so the goal line never pushes them (`pick`). */
      shelf:     { name: 'Top shelf', blurb: 'Good bottles and a big cube of ice. Bourbon on the rocks, scotch neat.', cost: 400, order: 6, pick: true, tags: { lounge: 1 } },
      wine:      { name: 'Wine fridge', blurb: 'A cold case and real stemware. A house red and a house white.', cost: 450, order: 7, pick: true, tags: { wine: 5 } },
      cocktails: { name: 'Cocktail station', blurb: 'Shakers, bitters, fresh limes. An Old Fashioned and a Martini.', cost: 650, order: 8, chapter: 2, pick: true, tags: { cocktail: 6 } },
      /* more glasses in every rack, so the washer can wait (`glasses.more`) */
      glassware: { name: 'Extra glassware', blurb: 'Another rack of every glass. The washer can wait.', cost: 250, order: 10, pick: true, tags: {} },
      boards:    { name: 'Charcuterie boards', blurb: 'Meats, cheese and bread. The wine crowd orders them.', cost: 350, order: 9, chapter: 2, pick: true, tags: { wine: 2 }, unlock: { builds: ['kitchen', 'wine'], vibe: { wine: 0.2 } } },
      /* BIGGER TRAYS (the owner, 2026-12-07: "upgrade your tray up to 6 drinks"): each carries one more (`tray`) */
      tray4: { name: 'Bigger tray', blurb: 'Carries 4 drinks.', cost: 350, order: 11, pick: true, tray: 1, tags: {} },
      tray5: { name: 'Server tray', blurb: 'Carries 5 drinks.', cost: 600, order: 12, pick: true, tray: 1, tags: {}, unlock: { built: 'tray4' } },
      tray6: { name: 'Banquet tray', blurb: 'Carries 6 drinks.', cost: 900, order: 13, pick: true, tray: 1, tags: {}, unlock: { built: 'tray5' } },
    },
  },
  /* UPGRADES ARE A LONG GAME (the owner, 2026-12-09: "I want players to be able to upgrade everything in their bar and i want
     it to be a satisfying visual upgrade each time", then, shown three levels a piece: "I want more than just 3
     upgrades....I don't want people maxing out their upgrades quickly this is meant to be a long game").
     Every piece climbs from level 1 to `max`. A level costs `base` times `grow` for every level already bought, rounded to
     `round`. Each level above the first is worth `step` of the piece's effect (`fx`), so a full piece is worth
     (max - 1) * step. Levels come in tiers: a tier's first level is a new material, the rest add its trim, and a tier
     opens at its `chapter` so cash alone never buys the top early. A piece with `needs` shows once that is built.
     `fx`: arrive (more walk in), patience (everyone waits longer), patStool and patTable (at the bar, at tables),
     tip (all tips), tipStool and tipTable, wash (the washer runs faster), cook (the kitchen is faster). */
  /* COMPLAINTS: a guest leaving says one line about the weakest thing in the pub. A hint, shown and nothing more.
     `perNight` is the most in one night, `gapS` the seconds of service between two, `oneIn` how few leavers speak,
     and a piece at level `below` or higher is never complained about. */
  complaints: { perNight: 3, gapS: 40, oneIn: 4, below: 6 },
  upgrade: {
    max: 10, step: 0.03, round: 5,
    /* MOSTLY PRICE (the owner, 2026-12-09: "We could lock certain things behind chapters to help with the storyline but I
       think most things should be price"). Nine levels are bought with cash alone. Only the last, Legend, waits for the
       story: a pub is a legend when it is an institution. */
    tiers: [
      { name: 'Worn', from: 1, chapter: 1 },
      { name: 'Fixed up', from: 2, chapter: 1 },
      { name: 'Proper', from: 4, chapter: 1 },
      { name: 'Fine', from: 6, chapter: 1 },
      { name: 'Grand', from: 8, chapter: 1 },
      { name: 'Legend', from: 10, chapter: 5 },
    ],
    pieces: {
      stools: { name: 'Stools', does: 'Bar guests wait longer.', fx: 'patStool', base: 150, grow: 1.58 },
      bartop: { name: 'Bar top', does: 'Bigger tips at the bar.', fx: 'tipStool', base: 220, grow: 1.58 },
      taps:   { name: 'Taps', does: 'Bigger tips all round.', fx: 'tip', base: 220, grow: 1.6 },
      shelf:  { name: 'Back shelf', does: 'Everyone waits a little longer.', fx: 'patience', base: 190, grow: 1.6 },
      lamps:  { name: 'Lamps', does: 'Table guests wait longer.', fx: 'patTable', base: 150, grow: 1.58 },
      tables: { name: 'Tables', does: 'Bigger tips at tables.', fx: 'tipTable', base: 190, grow: 1.58 },
      floor:  { name: 'Floor', does: 'More walk in.', fx: 'arrive', base: 190, grow: 1.6 },
      door:   { name: 'Door and sign', does: 'More walk in.', fx: 'arrive', base: 190, grow: 1.6 },
      open:   { name: 'OPEN sign', does: 'More walk in.', fx: 'arrive', base: 150, grow: 1.58 },
      washer: { name: 'Glass washer', does: 'Glasses wash faster.', fx: 'wash', base: 190, grow: 1.58 },
      jukebox: { name: 'Jukebox', does: 'Everyone waits a little longer.', fx: 'patience', base: 220, grow: 1.6, needs: 'jukebox' },
      tv:     { name: 'TV', does: 'More walk in.', fx: 'arrive', base: 260, grow: 1.6, needs: 'tv' },
      pass:   { name: 'Kitchen pass', does: 'Food comes out faster.', fx: 'cook', base: 220, grow: 1.6, needs: 'kitchen' },
    },
  },
});

export const GAME = Object.freeze({ name: 'Run The Pub', bar: 'The Corner Tap' });
