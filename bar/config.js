/* Run The Pub: every number the game plays. (WHY.md) */
/* the four prices in the wardrobe shop (WHY.md) */
const WEAR = { small: 40, good: 80, fine: 150, best: 250 };
export const CONFIG = Object.freeze({
  version: 55,
  /* THE RULES A NIGHT IS PLAYED BY (WHY.md) */
  rules: 9,
  before: {
    patrons: { settleS: [2, 4], drinkS: [13, 19], tipRate: 0.2, kinds: { party: { drinks: [4, 5] }, fans: { drinks: [3, 5] }, bach: { drinks: [4, 6] } } },
    tables: { drinkS: 1.5, tip: 1.2 }, asks: { drinks: { base: 22 } },
    early: [{ crowd: 0.5, len: 0.7, goal: 0.65 }, { crowd: 0.65, len: 0.8, goal: 0.8 }, { crowd: 0.8, len: 0.9, goal: 0.9 }],
    buzz: { decayPerS: 0.06, chatty: 22, loud: 48, sloppy: 70, done: 90 },
    games: { dart: 0.15, pool: 0.3, arcade: 0.1, pinball: 0.1, shuffle: 0.2 },
    arrive: { regular: { nPerNight: 0.1 }, afterwork: { nPerNight: 0.2 }, party: { nPerNight: 0.3 }, gapS: 7,
      rushes: [{ name: 'After-work rush', kind: 'afterwork', from: 20, to: 75, n: 3, nPerNight: 0.35, group: [2, 3] }, { name: 'Late-night rush', kind: 'party', from: 270, to: 330, n: 4, nPerNight: 0.45, group: [2, 4] }] },
    economy: { goal: { base: 210, perNight: 30, max: 380, seatCap: 1.9, seatFloor: 0.7, perHand: 6 }, upgrades: { jukebox: { drinks: 1 } } },
    hires: { server: { speed: 0.8, think: 0.6, wage: 50 }, bartender: { speed: 0.8, think: 0.6, wage: 70 }, server2: { speed: 0.8, think: 0.6, wage: 50 }, bartender2: { speed: 0.8, think: 0.6, wage: 70 }, barback: { speed: 0.85, think: 1.0, wage: 25 }, cook: { wage: 40 }, security: { wage: 60 } },
  },
  /* night one, to learn on: this many orders of beer first, then the first mixed drink */
  calm: { beers: 3 },
  /* what rules 2 to 8 had instead of rules 9. A null takes the row out (WHY.md) */
  was8: {
    drinks: { whiskeycola: null, rumcoke: { unlock: null }, vodsoda: { unlock: null } },
    menu: { start: { mix0: 'rumcoke', mix1: 'vodsoda' }, needs: { mix0: 'mixers' }, groups: { rail: { lines: ['mix0', 'mix1'] } } },
    economy: { goal: { base: 195, perNight: 33 }, upgrades: { mixers: { cost: 500 }, jukebox: { cost: 300 }, tv: { cost: 350 } } },
    early: [{ crowd: 0.5, len: 0.7, goal: 0.65 }, { crowd: 0.7, len: 0.8, goal: 0.8 }, { crowd: 0.85, len: 0.9, goal: 0.9 }],
    originals: { simple: null, unlock: null, pair: null, tech: null, burst: null, choice: null, follow: null, awards: null, ideas: [6, 2, 16], cost: [60, 120, 200, 260, 300] },
    calm: null, careers: null, training: null,
  },
  tickHz: 10,

  /* A NIGHT. (WHY.md) */
  night: {
    openMin: 18 * 60,          // 6 PM, in minutes after midnight
    lastCallMin: 25 * 60 + 30, // 1:30 AM
    closeMin: 26 * 60,         // 2 AM
    serviceS: 210,             // 6 PM to 1:30 AM, in real seconds
    lastCallS: 30,             // 1:30 to 2 AM
    watchdogS: 90,             // a patron who has not moved on in this long is walked out and counted
  },

  player: { speed: 4.6, reach: 0.35, tray: 3, trayWaitS: 9, queue: 3 }, // queue: taps held to do next, after the one you are on (the `then` command). tray: drinks you carry at once; the goal line adds one more while the first order has trayWaitS to spare

  /* THE POUR. (WHY.md) */
  /* THE MENU. (WHY.md) */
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
    /* MIXED (WHY.md) */
    whiskeycola: { name: 'Whiskey and Cola', short: 'Whiskey Cola', recipe: [['whiskey', 1], ['cola', 3]], price: 9, buzz: 18, kind: 'mixed', line: 'rail', cost: 1.5, mix: 0, color: '#54280f', likes: { regular: 1.3 } },
    rumcoke: { name: 'Rum and Cola', recipe: [['rum', 1], ['cola', 3]], price: 7, buzz: 18, kind: 'mixed', line: 'rail', cost: 1.5, mix: 0, color: '#4a2214', likes: { party: 1.3 }, unlock: { built: 'mixers' } },
    vodsoda: { name: 'Vodka Soda', recipe: [['vodka', 1], ['soda', 3]], price: 7, buzz: 18, kind: 'mixed', line: 'rail', cost: 1.5, mix: 1, color: '#e4f2ee', likes: { date: 1.3, bach: 1.5 }, unlock: { built: 'mixers' } },
    whiskeyginger: { name: 'Whiskey Ginger', recipe: [['whiskey', 1], ['gingerale', 3]], price: 8, buzz: 18, kind: 'mixed', line: 'rail', cost: 2, intro: 120, color: '#c9893a', likes: { regular: 2, afterwork: 1.3 }, tags: { dive: 1, pub: 1 }, unlock: { chapter: 2 } },
    gintonic: { name: 'Gin and Tonic', recipe: [['gin', 1], ['tonic', 3]], price: 8, buzz: 18, kind: 'mixed', line: 'rail', cost: 2, intro: 150, color: '#eaf4ea', likes: { date: 2, afterwork: 1.5 }, tags: { lounge: 2 }, unlock: { chapter: 3 } },
    margarita: { name: 'Margarita', recipe: [['tequila', 2], ['triplesec', 1], ['lime', 1]], price: 9, buzz: 19, kind: 'mixed', line: 'rail', cost: 2.4, intro: 180, color: '#cfe08a', likes: { bach: 3, party: 2, date: 1.3 }, tags: { party: 2 }, unlock: { chapter: 3 } },
    /* WINE (WHY.md) */
    housered:   { name: 'House Red', short: 'Red', price: 8, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.6, color: '#6e1a2a', likes: { wine: 1.2, date: 1.3 }, tags: { wine: 2 } },
    housewhite: { name: 'House White', short: 'White', price: 8, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.6, color: '#e8dc96', likes: { wine: 1.2, afterwork: 1.3 }, tags: { wine: 2 } },
    rose:       { name: 'Ros\u00e9', price: 9, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 1.8, intro: 80, color: '#f2a0a8', likes: { bach: 2, date: 1.5 }, tags: { wine: 2, party: 1 } },
    prosecco:   { name: 'Prosecco', price: 10, fillS: 1.2, buzz: 15, kind: 'wine', line: 'wine', cost: 2, intro: 120, color: '#f3e6a8', fizz: true, likes: { bach: 3, party: 1.5, wine: 1.2 }, tags: { wine: 1, party: 1 }, unlock: { nights: 4 } },
    pinot:      { name: 'Pinot Noir', short: 'Pinot', price: 11, fillS: 1.5, buzz: 16, kind: 'wine', line: 'wine', cost: 2.4, intro: 150, color: '#7a2030', likes: { wine: 2, date: 1.5 }, tags: { wine: 3, lounge: 1 }, unlock: { vibe: { wine: 0.15 } } },
    chard:      { name: 'Chardonnay', short: 'Chard', price: 10, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 2.2, intro: 140, color: '#f0d478', likes: { wine: 2, afterwork: 1.3 }, tags: { wine: 2, lounge: 1 }, unlock: { nights: 6 } },
    sauv:       { name: 'Sauvignon Blanc', short: 'Sauv Blanc', price: 10, fillS: 1.4, buzz: 15, kind: 'wine', line: 'wine', cost: 2.2, intro: 140, color: '#ecebb0', likes: { wine: 2, date: 1.3 }, tags: { wine: 3 }, unlock: { vibe: { wine: 0.15 } } },
    cab:        { name: 'Cabernet', price: 12, fillS: 1.5, buzz: 17, kind: 'wine', line: 'wine', cost: 2.8, intro: 180, color: '#4e0f1e', likes: { wine: 2.5, regular: 1.1 }, tags: { wine: 3 }, unlock: { vibe: { wine: 0.2 } } },
    champagne:  { name: 'Champagne', short: 'Bubbly', price: 16, fillS: 1.2, buzz: 15, kind: 'wine', line: 'wine', cost: 4, intro: 300, color: '#f6e9b8', fizz: true, likes: { bach: 3, wine: 1.5, date: 1.5 }, tags: { wine: 2, lounge: 2, party: 1 }, unlock: { chapter: 2 } },
    /* THE TOP SHELF (WHY.md) */
    bourbon: { name: 'Bourbon on the Rocks', short: 'Bourbon', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2, ice: true, color: '#b8702a', likes: { regular: 1.5, afterwork: 1.3 }, tags: { pub: 1, lounge: 1 } },
    scotch:  { name: 'Scotch, Neat', short: 'Scotch', price: 11, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2.6, color: '#c98a3a', likes: { regular: 1.3, cocktail: 1.2 }, tags: { lounge: 2 } },
    irish:   { name: 'Irish Whiskey on the Rocks', short: 'Irish', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2, intro: 90, ice: true, color: '#c68a3a', likes: { regular: 2, fans: 1.3 }, tags: { pub: 2 }, unlock: { nights: 3 } },
    rye:     { name: 'Rye on the Rocks', short: 'Rye', price: 9, fillS: 1.0, buzz: 20, kind: 'rocks', line: 'rocks', cost: 2.2, intro: 100, ice: true, color: '#a8642a', likes: { afterwork: 1.5, cocktail: 1.3 }, tags: { pub: 1, cocktail: 1 }, unlock: { nights: 5 } },
    mezcal:  { name: 'Mezcal, Neat', short: 'Mezcal', price: 11, fillS: 1.0, buzz: 21, kind: 'rocks', line: 'rocks', cost: 2.8, intro: 150, color: '#e8ddb8', likes: { cocktail: 2, party: 1.3 }, tags: { cocktail: 2 }, unlock: { chapter: 2 } },
    cognac:  { name: 'Cognac', price: 14, fillS: 1.0, buzz: 19, kind: 'rocks', line: 'rocks', cost: 3.4, intro: 220, color: '#9a4a1a', likes: { wine: 1.3, date: 1.5 }, tags: { lounge: 3 }, unlock: { vibe: { lounge: 0.2 } } },
    /* COCKTAILS (WHY.md) */
    oldfash:   { name: 'Old Fashioned', recipe: [['bourbon', 4], ['syrup', 1], ['bitters', 0.5]], how: 'stir', glass: 'rocks', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, color: '#b0602a', likes: { cocktail: 2, regular: 1.3, afterwork: 1.3 }, tags: { cocktail: 2 } },
    martini:   { name: 'Martini', recipe: [['gin', 5], ['dryverm', 1]], how: 'stir', glass: 'martini', price: 12, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.4, color: '#eef2e4', likes: { cocktail: 2, date: 1.5 }, tags: { cocktail: 2 } },
    mojito:    { name: 'Mojito', recipe: [['rum', 2], ['lime', 1], ['syrup', 1], ['soda', 3]], how: 'build', glass: 'tall', price: 11, buzz: 19, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#cfe8b0', likes: { cocktail: 1.5, bach: 2, party: 1.5 }, tags: { cocktail: 1, party: 1 } },
    mule:      { name: 'Moscow Mule', short: 'Mule', recipe: [['vodka', 2], ['lime', 0.5], ['gingerbeer', 4]], how: 'build', glass: 'mug', price: 11, buzz: 19, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#e8d8a8', likes: { afterwork: 1.5, fans: 1.3, cocktail: 1.3 }, tags: { cocktail: 1, pub: 1 } },
    daiquiri:  { name: 'Daiquiri', recipe: [['rum', 4], ['lime', 2], ['syrup', 1]], how: 'shake', glass: 'coupe', price: 11, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 120, color: '#eaf0c8', likes: { cocktail: 1.5, date: 1.3 }, tags: { cocktail: 2 } },
    cosmo:     { name: 'Cosmopolitan', short: 'Cosmo', recipe: [['vodka', 3], ['triplesec', 1], ['cranberry', 2], ['lime', 1]], how: 'shake', glass: 'martini', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, intro: 140, color: '#e0506a', likes: { bach: 3, date: 1.5 }, tags: { cocktail: 2, party: 1 } },
    spritz:    { name: 'Orange Spritz', short: 'Spritz', recipe: [['aperol', 2], ['bubbly', 3], ['soda', 1]], how: 'build', glass: 'wine', price: 11, buzz: 16, kind: 'cocktail', line: 'shaker', cost: 2.2, intro: 140, color: '#f07a2a', likes: { wine: 2, date: 2, bach: 1.5 }, tags: { cocktail: 1, wine: 1 } },
    sour2:     { name: 'Whiskey Sour', short: 'Sour', recipe: [['whiskey', 4], ['lemon', 2], ['syrup', 1]], how: 'shake', glass: 'rocks', price: 12, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.4, intro: 150, color: '#e8c070', likes: { cocktail: 2, regular: 1.3 }, tags: { cocktail: 2, pub: 1 } },
    negroni:   { name: 'Negroni', recipe: [['gin', 1], ['campari', 1], ['sweetverm', 1]], how: 'stir', glass: 'rocks', price: 12, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.6, intro: 160, color: '#c0302a', likes: { cocktail: 2.5, wine: 1.3 }, tags: { cocktail: 3 }, unlock: { vibe: { cocktail: 0.15 } } },
    espresso:  { name: 'Espresso Martini', short: 'Espresso', recipe: [['vodka', 2], ['coffee', 1], ['espresso', 2]], how: 'shake', glass: 'martini', price: 13, buzz: 20, kind: 'cocktail', line: 'shaker', cost: 2.8, intro: 180, color: '#3a2216', likes: { cocktail: 2.5, party: 2, bach: 1.5 }, tags: { cocktail: 2, party: 1 }, unlock: { nights: 10 } },
    manhattan: { name: 'Manhattan', recipe: [['rye', 4], ['sweetverm', 2], ['bitters', 0.5]], how: 'stir', glass: 'coupe', price: 13, buzz: 21, kind: 'cocktail', line: 'shaker', cost: 2.8, intro: 200, color: '#7a2a1a', likes: { cocktail: 2, regular: 1.2 }, tags: { cocktail: 2, lounge: 2 }, unlock: { vibe: { cocktail: 0.2 } } },
    /* FOOD (WHY.md) */
    wings: { name: 'Wings', price: 9, buzz: -10, kind: 'food', cost: 0, color: '#c0502a' },
    fries: { name: 'Fries', price: 5, buzz: -8, kind: 'food', cost: 0, color: '#e8b84a' },
    /* (WHY.md) */
    charcuterie: { name: 'Charcuterie', price: 18, buzz: -12, kind: 'food', cost: 0, cookS: 5, color: '#c87850', likes: { wine: 4, date: 2.5, cocktail: 1.5 } },
  },
  /* (WHY.md) */
  menu: {
    lines: { tap0: 'tap', tap1: 'tap', tap2: 'tap', shot: 'shot', mix0: 'rail', mix1: 'rail', wine0: 'wine', wine1: 'wine', rocks0: 'rocks', rocks1: 'rocks', ck0: 'shaker', ck1: 'shaker' },
    start: { tap0: 'lager', tap1: 'amber', tap2: 'dark', shot: 'shot', mix0: 'whiskeycola', mix1: 'rumcoke', wine0: 'housered', wine1: 'housewhite', rocks0: 'bourbon', rocks1: 'scotch', ck0: 'oldfash', ck1: 'martini' },
    needs: { tap2: 'tap3', mix0: null, mix1: 'mixers', wine0: 'wine', wine1: 'wine', rocks0: 'shelf', rocks1: 'shelf', ck0: 'cocktails', ck1: 'cocktails' },
    family: { tap: 'beer', shot: 'shot', rail: 'mixed', wine: 'wine', rocks: 'rocks', shaker: 'cocktail' },
    flags: { gusFriend: 'A friend in Gus' },
    /* THE STATIONS (WHY.md) */
    groups: {
      taps:      { name: 'Taps', lines: ['tap0', 'tap1', 'tap2'] },
      cocktails: { name: 'Cocktails', lines: ['ck0', 'ck1'] },
      shots:     { name: 'Shots', lines: ['shot'] },
      rail:      { name: 'Mixers', lines: ['mix0', 'mix1', 'bc0', 'bc1'] },   // bc: a drink from the book that a guest let you choose
      shelf:     { name: 'Top shelf', lines: ['rocks0', 'rocks1'] },
      fridge:    { name: 'Fridge', lines: ['wine0', 'wine1'] },
    },
  },
  /* RECIPES (WHY.md) */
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
    campari:    { name: 'Red Bitter', color: '#c0202a', rate: 0.25, bottle: 'liqueur' },
    aperol:     { name: 'Orange Aperitif', color: '#f06a1a', rate: 0.3, bottle: 'liqueur' },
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
  /* GLASSWARE (WHY.md) */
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
    /* YOUR POUR IS YOUR TIP. (WHY.md) */
    tip: { perfect: 1.5, short: 0.5, over: 0.7, spilled: 0.2, streakStep: 0.1, streakMax: 0.6 },
    wasteCost: 2,   // what a poured drink nobody drinks costs, in stock
  },

  /* THE KITCHEN. (WHY.md) */
  food: { cookS: 9, tickets: 4, fedBuzz: 0.7, wasteCost: 3, cookSells: 2.2, cookTickets: 2 },   // with a cook on: guests are this much likelier to eat, and this many more tickets fit

  /* HAPPY HOUR. (WHY.md) */
  /* A PRICE FOR EACH DRINK (WHY.md) */
  prices: {
    range: { down: 0.3, up: 0.5, over: 1 },
    bite: { orders: 1.7, tip: 2, patience: 0.6, stars: [1.4, 1.9], rounds: [1.2, 1.7], crowd: 1.2 },
    feel: { regular: { all: 1.3, beer: 1.6 }, afterwork: { all: 1.2 }, date: { all: 1 }, fans: { all: 1.3, beer: 1.4 }, bach: { all: 0.9 }, party: { all: 1.3 }, wine: { all: 1.3, wine: 0.8 }, cocktail: { all: 1.3, cocktail: 0.8 } },
    draw: 2, nameMax: 16,
    /* WHAT A GUEST SAYS ABOUT IT (WHY.md) */
    talk: { steep: 0.27, kind: -0.09, perNight: 3, kindNight: 1, kindEvery: 3, gapS: 40, oneIn: 2, kindIn: 5, waitS: 2.5 },
    /* what rules 1 and 2 had: one setting a group (WHY.md) */
    groups: { beer: 1, mixed: 1, food: 1 },
    levels: {
      cheap: { name: 'Cheap', price: 0.8, orders: 1.35, patience: 1.15, crowd: 0.1, stars: 0.3, rounds: -0.25 },
      fair:  { name: 'Listed', price: 1, orders: 1, patience: 1, crowd: 0, stars: 0, rounds: 0 },
      dear:  { name: 'Pricey', price: 1.25, orders: 0.7, patience: 0.85, crowd: -0.1, stars: -0.6, rounds: 0.5 },
    },
  },
  /* ORIGINALS (WHY.md) */
  originals: {
    cost: [25, 50, 120, 200, 260], nights: 3, ideas: [6, 2, 15], tasters: 3, menu: 4, menuBy: [1, 1, 2, 3, 4], hype: [16, 0.005, 0.1, 0.85],
    before: { menu: 1, fame: null },   // a night on rules 4 or 5
    /* how much a price over the listed one puts off those who ask by name (WHY.md) */
    priceCools: 1,
    /* WORD GETS AROUND. (WHY.md) */
    /* THE CRAFT (rules 9. WHY.md) */
    simple: 2, from: 2, hands: 4, split: 0.75,
    /* INSPIRED (WHY.md) */
    /* BARTENDER'S CHOICE (WHY.md) */
    choice: { from: 3, two: 0.5, at: [0.1, 0.45], tip: 2, book: 0.8, but: 0.5, butFrom: 3, staffS: 20, patience: 1.5, hits: 3, every: 2, regular: 1.25,
      who: { nell: 'Nell Harker', banjo: 'Banjo Banks', ines: 'Ines Fontaine', walt: 'Walt Pickering', dolly: 'Dolly Sparks', hugo: 'Hugo Nightingale' } },
    /* A NO. 2: from what score a drink can have one (WHY.md) */
    follow: { from: 26, call: 1.5, beat: 1 },
    /* AWARDS NIGHT: every so many nights, against four bars that are made up. (WHY.md) */
    awards: { every: 28, from: 25, more: 1, most: 4, roll: 9, pay: 0.5, bars: ['The Crooked Lantern', 'Mother Magpie\'s', 'The Damp Fiddle', 'Sal\'s Second Try', 'The Brass Turnip', 'Old Nick\'s Porch', 'The Velvet Badger', 'The Left-Handed Goose'] },
    /* A NEW PUB on an account with others: how many of their drinks it starts with, the best ones */
    carry: 100,
    burst: { base: 0.012, per: 0.006, level: 0.15, n: [3, 5], near: 3 }, pours: 10,
    /* what a pairing is worth to each critic (WHY.md) */
    pair: { great: 1.15, good: 0.5, fine: -0.15, odd: -1.45 }, tech: { good: [1.02, 0.4], bad: [0.92, -1] },
    levels: { at: [0, 1, 3, 6, 10], give: [[0, 1], [26, 2], [31, 3]], add: 0.015 },
    /* the odd pairings that are secretly brilliant: a spirit, a mix-in, and what it opens */
    secret: [['tequila', 'cola', 'garnish:salt'], ['gin', 'coffee', 'garnish:coffee'], ['vodka', 'campari', 'flavors:bitter'], ['whiskey', 'cranberry', 'garnish:cinnamon'], ['rum', 'campari', 'flavors:tropical'], ['bourbon', 'lime', 'flavors:smoky'], ['rye', 'cranberry', 'techniques:flame']],
    unlock: {
      start: { spirits: ['whiskey', 'vodka'], mixins: ['cola', 'soda', 'lemon', 'lime', 'syrup'], flavors: ['bright', 'sweet', 'spiced'], glasses: ['tall', 'rocks'], garnish: ['lime', 'lemon', 'cherry'], techniques: ['build', 'shake'] },
      stem: ['martini', 'coupe', 'wine'],   // with the cocktail station
      classics: { vodsoda: ['spirits:gin', 'mixins:tonic'], sour2: ['spirits:bourbon', 'mixins:bitters'], mule: ['spirits:rum'], whiskeyginger: ['mixins:gingerbeer'], gintonic: ['mixins:dryverm'], oldfash: ['spirits:rye'], rumcoke: ['mixins:triplesec'], daiquiri: ['spirits:tequila'],
        martini: ['mixins:sweetverm'], mojito: ['garnish:mint', 'flavors:garden'], manhattan: ['mixins:campari'], margarita: ['mixins:cranberry'], negroni: ['mixins:aperol', 'mixins:bubbly'], cosmo: ['mixins:coffee', 'mixins:espresso'], espresso: ['flavors:midnight'] },
      /* [what, of which ingredient or flavor, at what level]. (WHY.md) */
      levels: [['mixins:gingerale', 'whiskey', 2], ['garnish:orange', 'lemon', 2], ['techniques:stir', 'syrup', 2], ['glasses:mug', 'cola', 2], ['flavors:tropical', 'lime', 2], ['flavors:garden', 'lemon', 3], ['garnish:cinnamon', 'spiced', 3], ['techniques:muddle', 'sweet', 3], ['spirits:gin', 'vodka', 3], ['spirits:bourbon', 'whiskey', 3],
        ['mixins:tonic', 'soda', 3], ['spirits:rum', 'cola', 3], ['garnish:mint', 'lime', 3], ['mixins:bitters', 'whiskey', 4], ['mixins:triplesec', 'syrup', 3], ['garnish:salt', 'bright', 4], ['techniques:flame', 'spiced', 4], ['flavors:bitter', 'tonic', 2], ['flavors:smoky', 'bourbon', 2], ['flavors:midnight', 'cola', 4], ['mixins:gingerbeer', 'gingerale', 3],
        ['spirits:rye', 'bourbon', 3], ['mixins:dryverm', 'gin', 3], ['spirits:tequila', 'rum', 3], ['mixins:cranberry', 'vodka', 4], ['mixins:sweetverm', 'bitters', 3], ['mixins:campari', 'gin', 4], ['mixins:aperol', 'campari', 3], ['mixins:bubbly', 'soda', 4], ['mixins:coffee', 'midnight', 3], ['mixins:espresso', 'coffee', 3], ['garnish:coffee', 'coffee', 2]],
    },
    fame: { rungs: [[20, 30, 5, 3, 0, 1], [25, 120, 15, 7, 0, 1], [29, 260, 30, 14, 6, 7], [36, 420, 50, 21, 6, 28]], call: [0, 0.02, 0.03, 0.04, 0.06], price: [[12, 9], [12, 9], [12, 9], [13, 10], [13, 10]], most: 0.12, ease: [21, 7, 0.01, 0.5] },
  },
  happy: { from: 0, to: 120, priceMul: 0.6, extra: 6, kind: 'afterwork', group: [1, 3] },

  /* THE DAILY GIFT (WHY.md) */
  gift: {
    cash: [20, 40, 60, 80, 100], days: 7, fullMul: 2, zone: 'America/New_York', zoneName: 'New York time', most: 1000, keep: 99,
    pieces: ['shirt:argyle', 'hair:harborCap', 'apron:barn', 'shirt:fairIsle', 'shoes:cherry', 'shirt:plumVest', 'bottom:rust', 'shirt:gingham', 'hair:mustardBeanie', 'apron:indigo',
      'shirt:oatCardigan', 'shoes:oxblood', 'shirt:garden', 'bottom:forest', 'hair:wineCap', 'shirt:raglan', 'apron:mustard', 'shirt:berryArgyle', 'shoes:sand', 'shirt:midnightIsle',
      'hair:pineBeanie', 'shirt:tweedVest', 'bottom:plum', 'shirt:picnic', 'apron:copper', 'shirt:eveningGarden'],
  },

  /* THE FIRST NIGHTS (WHY.md) */
  early: [
    { crowd: 0.6, len: 0.72, goal: 0.6 },
    { crowd: 0.84, len: 0.82, goal: 0.8 },
    { crowd: 0.93, len: 0.9, goal: 0.9 },
  ],

  /* THE WEATHER (WHY.md) */
  weather: { wet: [0.3, 0.15, 0.35, 0.5], coats: { rain: 0.6, snow: 0.85 }, hats: 0.35 },

  /* THE LIGHT (WHY.md) */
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

  /* VIBE (WHY.md) */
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

  /* THE WEEK. (WHY.md) */
  week: {
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    crowd: [0.75, 0.8, 0.85, 0.95, 1.25, 1.35, 0.9],
    goalBase: 0.55, goalCrowd: 0.45,
    /* (WHY.md) */
    says: [{ from: 1.2, text: 'Busy night' }, { from: 0.9, text: 'Steady night' }, { from: 0, text: 'Quiet night' }],
  },

  /* EVENTS. (WHY.md) */
  events: {
    trivia:    { name: 'Trivia Tuesday', host: 'Ellie', days: [1], cost: 40, unlock: { nights: 7, tables: 3 }, blurb: 'Teams come in and stay for every round. Ellie asks the questions.',
                 waves: [{ kind: 'regular', n: 6, from: 50, to: 110, group: [2, 4] }], stay: 1,
                 moments: [{ at: 150, text: 'Trivia, round two!', kinds: ['regular'] }, { at: 270, text: 'Final round!', kinds: ['regular'] }] },
    watch:     { name: 'Watch party', days: [0, 3, 6], cost: 20, unlock: { tvs: 2, seats: 12 }, blurb: 'The game\'s on. Fans pack in and drink to every score.',
                 waves: [{ kind: 'fans', n: 8, from: 40, to: 140, group: [2, 4] }],
                 moments: [{ at: 180, text: 'TOUCHDOWN!', kinds: ['fans'] }, { at: 280, text: 'Field goal!', kinds: ['fans'] }, { at: 360, text: 'They won it!', kinds: ['fans'] }] },
    karaoke:   { name: 'Karaoke night', days: [3], cost: 60, unlock: { built: 'jukebox', stage: 1 }, blurb: 'The loud ones grab the mic. Everyone buys rounds.',
                 waves: [{ kind: 'party', n: 6, from: 150, to: 300, group: [2, 3] }],
                 moments: [{ at: 220, text: 'Someone\'s singing!', kinds: null }, { at: 330, text: 'Encore!', kinds: null }] },
    gloria:    { name: 'Gloria Vance', act: 'gloria', days: [0, 1, 2, 3, 4, 5, 6], cost: 60, unlock: { chapter: 2, piano: 1 }, blurb: 'Plays the old favorites on the pub piano. Couples and regulars love her.',
                 waves: [{ kind: 'regular', n: 2, from: 30, to: 150, group: [1, 2] }, { kind: 'date', n: 2, from: 60, to: 200, group: [2, 2] }],
                 moments: [{ at: 105, text: 'Gloria takes a bow!', kinds: ['date'] }, { at: 230, text: 'One more, Gloria!', kinds: ['regular', 'date'] }] },
    teddy:     { name: 'Teddy Marsh', act: 'teddy', days: [0, 1, 2, 3, 4, 5, 6], cost: 70, unlock: { chapter: 2, stage: 1 }, blurb: 'Just a guitar and a stool. Regulars and the after-work crowd stick around for him.',
                 waves: [{ kind: 'regular', n: 2, from: 30, to: 150, group: [1, 2] }, { kind: 'afterwork', n: 1, from: 20, to: 120, group: [2, 2] }],
                 moments: [{ at: 105, text: 'Teddy tips his hat!', kinds: ['afterwork'] }, { at: 230, text: 'Encore for Teddy!', kinds: ['regular', 'afterwork'] }] },
    halfpast:  { name: 'DJ Half Past', act: 'halfpast', days: [0, 1, 2, 3, 4, 5, 6], cost: 110, unlock: { chapter: 2, stage: 1 }, blurb: 'Big beats for the party crowd. Best on a Friday or Saturday.',
                 waves: [{ kind: 'party', n: 5, from: 60, to: 240, group: [2, 3] }],
                 moments: [{ at: 110, text: 'Hands up for Half Past!', kinds: ['party'] }, { at: 235, text: 'One more tune!', kinds: ['party'] }] },
    nora:      { name: 'Nora Quick', act: 'nora', days: [0, 1, 2, 3, 4, 5, 6], cost: 120, unlock: { chapter: 3, stage: 1 }, blurb: 'Stand-up comedy. The whole room laughs, then orders another.',
                 waves: [{ kind: 'afterwork', n: 2, from: 20, to: 120, group: [2, 2] }, { kind: 'date', n: 2, from: 60, to: 200, group: [2, 2] }],
                 moments: [{ at: 110, text: 'Nora brings the house down!', kinds: null }, { at: 235, text: 'They want one more joke!', kinds: null }] },
    wetcoats:  { name: 'The Wet Coats', act: 'wetcoats', days: [0, 1, 2, 3, 4, 5, 6], cost: 180, unlock: { chapter: 3, stage: 1, seats: 24 }, blurb: 'A four piece band in raincoats. Everybody comes.',
                 waves: [{ kind: 'party', n: 4, from: 60, to: 220, group: [2, 2] }, { kind: 'afterwork', n: 2, from: 20, to: 120, group: [2, 2] }, { kind: 'regular', n: 2, from: 30, to: 150, group: [2, 2] }],
                 moments: [{ at: 110, text: 'The Wet Coats raise the roof!', kinds: null }, { at: 235, text: 'Encore!', kinds: null }, { at: 365, text: 'One last song!', kinds: null }] },
    playoff:   { name: 'Playoff night', big: true, day: 3, unlock: { chapter: 2, tvs: 2, seats: 16 }, blurb: 'Win or go home. Overtime runs past last call.',
                 waves: [{ kind: 'fans', n: 12, from: 30, to: 150, group: [2, 4] }], crowd: 1.1, goal: 1.3, overtimeS: 30,
                 moments: [{ at: 200, text: 'TOUCHDOWN!', kinds: ['fans'] }, { at: 330, text: 'OVERTIME!', kinds: ['fans'] }] },
    bach:      { name: 'Bachelorette party', big: true, day: 5, unlock: { chapter: 2, table: 4 }, blurb: 'Big group. Lots of shots. Get the bride home safe.',
                 waves: [{ kind: 'bach', n: 6, from: 30, to: 31, group: [6, 6] }], goal: 1.2, brideBonus: 100,
                 moments: [{ at: 240, text: 'Shots for the bride!', kinds: ['bach'] }] },
    superbowl: { name: 'Big Game Sunday', big: true, day: 6, unlock: { chapter: 2, tvs: 3, seats: 24, hires: 1 }, blurb: 'The biggest game of the year. Everybody comes.',
                 waves: [{ kind: 'fans', n: 18, from: 0, to: 120, group: [2, 4] }], crowd: 1.3, goal: 1.6,
                 moments: [{ at: 150, text: 'Kickoff!', kinds: ['fans'] }, { at: 240, text: 'Halftime!', kinds: null }, { at: 360, text: 'TOUCHDOWN!', kinds: ['fans'] }] },
    stpat:     { name: "St. Patrick's Day", big: true, day: 4, unlock: { chapter: 2, built: 'kitchen', taps: 3, vibe: { pub: 0.25 } }, blurb: 'Green beer. Doors open early. The line never ends.',
                 waves: [{ kind: 'party', n: 10, from: 0, to: 390, group: [2, 4] }, { kind: 'afterwork', n: 8, from: 0, to: 120, group: [2, 4] }], crowd: 1.3, goal: 1.5, green: true, beerUp: 1,
                 moments: [{ at: 210, text: 'Everybody\'s Irish tonight!', kinds: null }] },
  },
  bigOrder: ['playoff', 'bach', 'superbowl', 'stpat'],

  /* ENTERTAINMENT (WHY.md) */
  acts: {
    kinds: { piano: { name: 'Pub piano', place: 'piano' }, guitar: { name: 'One guitar', place: 'stage' },
      dj: { name: 'DJ', place: 'stage', tip: 1.7, pay: 1.6, room: [0.5, 0.55, 0.6, 0.8, 1.6, 1.7, 0.65] },
      comic: { name: 'Stand-up', place: 'stage', chapter: 3, tip: 1.8, pay: 1.7, room: [0.7, 0.75, 0.8, 0.9, 1.4, 1.4, 0.85] },
      band: { name: 'Four piece band', place: 'stage', chapter: 3, seats: 24, tip: 2.8, pay: 2.4 } },
    job: { name: 'House act', blurb: 'Plays the nights you pick. You only pay for those.', cost: 60, stats: ['talent', 'charm'], pay: { base: 5, talent: 1, charm: 4.5 }, does: { talent: 'keeps guests for one more', charm: 'brings bigger tips' }, chapter: 2 },
    stay: [0.1, 0.2], tip: 0.35, room: [0.5, 0.55, 0.6, 0.75, 1.5, 1.5, 0.7], booked: { gloria: { talent: 9, charm: 9 }, teddy: { talent: 8, charm: 10 }, halfpast: { talent: 8, charm: 10 }, nora: { talent: 10, charm: 9 }, wetcoats: { talent: 10, charm: 10 } }, days: [4, 5], photoAt: 10,
    sets: [[45, 110], [165, 235], [300, 365]],
    who: {
      gloria: { name: 'Gloria Vance', kind: 'piano' }, otto: { name: 'Otto Finch', kind: 'piano' }, mabel: { name: 'Mabel Crisp', kind: 'piano' }, linus: { name: 'Linus Pell', kind: 'piano' },
      teddy: { name: 'Teddy Marsh', kind: 'guitar' }, josie: { name: 'Josie Quill', kind: 'guitar' }, wes: { name: 'Wes Tolley', kind: 'guitar' }, nan: { name: 'Nan Birch', kind: 'guitar' },
      halfpast: { name: 'DJ Half Past', kind: 'dj' }, nora: { name: 'Nora Quick', kind: 'comic' }, wetcoats: { name: 'The Wet Coats', kind: 'band', many: 1 },
    },
  },

  /* TROUBLE. (WHY.md) */
  trouble: {
    chancePerS: 0.012, kind: { regular: 0.5, afterwork: 1, party: 2 },
    fuseS: 20, stayBrawl: 0.6,
    brawlCost: 60, brawlWaste: 3, brawlLeave: 2, brawlStars: -1.5,
    pushoverMul: 0.35, pushoverDecay: 0.5, pushoverMax: 3, securityMul: 0.4, nearM: 2.5, nearPatience: 1.5,
    fight: { periodS: 1.1, zone: 0.26, hitsToWin: 2, missesToLose: 2, stunS: 6, lawsuit: 350, cheerStars: 0.5 },
  },

  /* A DRINK FOR YOU. (WHY.md) */
  me: { cost: 6, buzz: 25, decayPerS: 0.25, tip: 1.2, patience: 0.85, slowWalk: 0.85, wobble: 0.45 },

  /* GAMES. (WHY.md) */
  games: { dart: 0, pool: 0, arcade: 0, pinball: 0, shuffle: 0, books: 0.05, max: 0.5 },

  /* COUNTER SERVICE (WHY.md) */
  service: { perServer: 3, tableTip: 1.6, queue: 1, places: 6, windows: 3, gapM: 0.65, lookS: 1.5, roundS: 8, walk: 2.1, carry: 1.7, drinkUpS: 10 },

  /* SOMETHING TO DO (WHY.md) */
  fun: { chance: 0.6, tip: 0.15, oche: 2.37, spots: {
    dart: { n: 2, s: [20, 32], coin: 0 }, pool: { n: 4, s: [26, 40], coin: 2 }, shuffle: { n: 4, s: [24, 36], coin: 2 }, pinball: { n: 1, s: [14, 24], coin: 1 }, arcade: { n: 1, s: [14, 24], coin: 1 },
    jukebox: { n: 2, s: [8, 14], coin: 1 }, fireplace: { n: 2, s: [20, 34], coin: 0 }, piano: { n: 2, s: [18, 30], coin: 0 }, stage: { n: 3, s: [18, 30], coin: 0 }, sofa: { n: 2, s: [20, 34], coin: 0 }, tv: { n: 2, s: [16, 28], coin: 0 },
  } },

  /* "AND ONE FOR YOURSELF". (WHY.md) */
  you: { of10: 6, cash: 6, drinks: 2 },

  /* ONE FLOOR, SHARED WITH YOUR STAFF. (WHY.md) */
  share: { helpS: 8, idleS: 2.5, youS: 2, mineS: 20, tray: 5, bells: 3, pourTip: 1.4 },
  /* THE JOBS (WHY.md) */
  jobs: {
    tables: { name: 'Tables', does: 'Serves guests where they sit.' },
    bar: { name: 'Bar', does: 'Serves the stools, then the line.' },
    buss: { name: 'Bussing', does: 'Clears tables, washes glasses, runs plates.' },
    door: { name: 'Door', does: 'Walks trouble out. Calls the cabs.' },
  },
  /* THE DOOR (WHY.md) */
  doorman: { days: [4, 5], tip: 0.2, wait: 1.5 },

  /* CHAPTERS. (WHY.md) */
  chapters: [
    { n: 1, name: 'The Hole-in-the-Wall' },
    { n: 2, name: 'The Local', unlock: { builds: ['tap3', 'jukebox', 'tv'] }, cheers: 8, nights: 4 },
    { n: 3, name: 'The Spot', unlock: { seats: 26, hires: 2 }, cheers: 13, nights: 7 },
    { n: 4, name: 'The Place to Be', unlock: { seats: 32, tvs: 3, built: 'kitchen' }, cheers: 15, nights: 7 },
    { n: 5, name: 'The Institution', unlock: { seats: 38, hires: 3 }, cheers: 17, nights: 7 },
  ],
  season: { cheers: 17, step: 1, nights: 7 },

  /* CLAIM (WHY.md) */
  claim: { allFrom: 4, maxNight: 400, maxCash: 1000000, maxBytes: 30000 },
  /* SAVES. (WHY.md) */
  saves: { slots: 3 },

  /* STEPPING AWAY. (WHY.md) */
  rest: { awayS: 5, count: 3, beatS: 0.8 },

  /* RENT. (WHY.md) */
  rent: { day: 6, base: 250, perChapter: 150, lateFee: 0.25 },

  /* THE RIVAL. (WHY.md) */
  rival: { name: 'The Velvet', pull: 0.12, min: 0.03, max: 0.32, grow: 0.015, shrink: 0.02, rep: 3.9, repStep: 0.015, repMax: 4.7 },

  /* CHEERS. (WHY.md) */
  asks: {
    drinks:  { text: 'Serve {n} drinks', stat: 'served', base: 18, step: 6 },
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

  /* THE STORY. (WHY.md) */
  story: {
    cooldown: 8,
    walkIn: { from: 30, to: 300, group: [2, 3] },   // when a morning's extra walk-ins come (minutes after 6 PM)
    /* THE OPENING (WHY.md) */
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
    /* (WHY.md) */
    cast: {
      earl:  { name: 'Earl', role: 'On stool one since forever', shirt: 0x8a2b22, pants: 0x3a3a44 },
      dot:   { name: 'Dot', role: 'A regular since before you were born', shirt: 0xb59ad6, pants: 0x5a4a6a },
      gus:   { name: 'Gus', role: 'The beer guy', shirt: 0x2f5a3a, pants: 0x2a2a2a },
      land:  { name: 'Mrs. Petrakis', role: 'Your landlord', shirt: 0x1c1c1c, pants: 0x1c1c1c },
      hale:  { name: 'Inspector Hale', role: 'The health department', shirt: 0xe8e8e8, pants: 0x30353d },
      tommy: { name: 'Cousin Tommy', role: 'Family. Unfortunately.', shirt: 0xe07a2a, pants: 0x34507a },
      ruth:  { name: 'Ruth', role: 'Runs the neighborhood paper', shirt: 0x2f8a8a, pants: 0x4a3a2a },
      vince: { name: 'Vince', role: 'Owns The Velvet, across the street', shirt: 0x5a1a6a, pants: 0x111111 },
      /* THE HIRING AGENT (WHY.md) */
      agent: { name: 'June', role: 'The hiring agent', shirt: 0x2c4a6e, pants: 0x23262e,
        hand: 'Here\'s who answered your ad.', bye: 'Good pick. They start tonight.', none: 'No hard feelings. Post another ad any time.' },
    },
    visit: { speed: 1.7, sayS: 3.5 },   // how fast they walk in, and how long their answer stays up
    cards: {
      /* THE DOG (WHY.md) */
      dog: { who: 'dot', once: 1, chapter: 2, text: 'There\'s a dog at the door. Dot says it followed her here. It likes you already.',
        choices: [
          { label: 'Let it stay', say: 'A tail thumps. Now it needs a basket.', flag: 'dog', opens: 'dog' },
          { label: 'Not just yet', say: 'Dot will feed it for a few days. It\'ll be back.', later: { card: 'dog', in: 3 } },
        ] },
      /* chapter 1 */
      earlTab: { who: 'earl', beat: 1, text: 'Earl says your uncle let him run a tab. For twenty years.',
        choices: [
          { label: 'Earl drinks on a tab', say: 'Earl raises a glass to you.', flag: 'earlTab', tomorrow: { kinds: { regular: 2 } }, later: { card: 'earlPays', in: 5 } },
          { label: 'Cash only, Earl', say: 'Earl grumbles. He tells his friends.', rep: -0.1, tomorrow: { kinds: { regular: -1 } } },
        ] },
      gusKegs: { who: 'gus', beat: 1, text: 'Gus has a pallet of kegs he can\'t explain. Half price.',
        choices: [
          { label: 'Take the kegs', say: 'Cheap beer. Don\'t ask.', cash: 120, flag: 'hotKegs', later: { card: 'haleKegs', in: 4 } },
          { label: 'No thanks, Gus', say: 'Gus nods. He respects that.', rep: 0.05, flag: 'gusFriend' },
        ] },
      leak: { who: 'land', beat: 1, text: 'The roof leaks over the tables. Mrs. Petrakis says that\'s your problem.',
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
      paper: { who: 'ruth', text: 'Ruth from the paper is writing about your pub. What makes it special?',
        choices: [
          { label: 'The regulars', say: 'Ruth loves it. So do the regulars.', tomorrow: { kinds: { regular: 3 } }, rep: 0.05 },
          { label: 'The cheap drinks', say: 'There\'s a line out the door. They\'re thirsty.', tomorrow: { crowd: 1.2, tips: 0.9 } },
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
          { label: 'Enter Gus\'s family recipe', test: ['gusFriend'], pass: { say: 'First place. Mrs. Petrakis almost smiles.', rep: 0.1, cheer: 1 }, fail: { say: 'Gus won\'t share it. You enter canned chili.', rep: -0.03 } },
          { label: 'Sit this one out', say: 'Next year.' },
        ] },
      puppies: { who: 'earl', text: 'Earl\'s dog had puppies. He wants to bring them by.',
        choices: [
          { label: 'Puppies at the bar', say: 'Nobody has ever been this happy.', tomorrow: { crowd: 1.1, tips: 1.1 } },
          { label: 'Health code, Earl', say: 'Earl shows you pictures instead.', test: ['honest', 'clean'], pass: { say: 'Hale hears about it. Hale approves.', rep: 0.05 }, fail: { say: 'Earl shows you pictures instead.' } },
        ] },
      band: { who: 'ruth', chapter: 2, text: 'A local band wants to play for tips. They\'re loud. They\'re okay.',
        choices: [
          { label: 'Let them play', say: 'Their friends all come. Their friends drink.', tomorrow: { walkIn: { party: 6 }, patience: 0.95 } },
          { label: 'Jukebox only', say: 'The jukebox doesn\'t ask for a cut.' },
        ] },
      /* RENT (WHY.md) */
      lease: { who: 'land', beat: 1, chapter: 2, text: 'Mrs. Petrakis says the lease is up. The rent goes up with it.',
        choices: [
          { label: 'Sign it', say: 'She almost smiles. Almost.', rentUp: 100 },
          { label: 'Ask for a better deal', test: ['roofFixed', 'honest'], pass: { say: 'You kept the place up. She meets you halfway.', rentUp: 50 }, fail: { say: 'She doesn\'t like being asked.', rentUp: 150, rep: -0.03 } },
        ] },
      leaseThree: { who: 'land', beat: 1, chapter: 3, text: 'Mrs. Petrakis has seen the crowds. She has a new lease.',
        choices: [
          { label: 'Sign it', say: 'Business is business.', rentUp: 150 },
          { label: 'Sign for three years', say: 'More now. Steady after.', rentUp: 200, flag: 'longLease' },
        ] },
      /* THE RIVAL: Vince and The Velvet */
      velvet: { who: 'vince', beat: 2, chapter: 2, text: 'Vince opened The Velvet across the street. Velvet ropes. Sixteen dollar cocktails. He came to say hi.',
        choices: [
          { label: 'Buy him a beer', say: 'Vince drinks it. He says it\'s cute in here.', flag: 'rivalOpen', rival: -0.02, cash: -5 },
          { label: 'Tell him to get out', say: 'He laughs all the way across the street.', flag: 'rivalOpen', rival: 0.02, rep: 0.02 },
        ] },
      poach: { who: 'vince', chapter: 2, flag: 'rivalOpen', text: 'Vince is handing out free shot cards to your regulars on the sidewalk.',
        choices: [
          { label: 'A free round for the regulars', say: 'They stay. They remember.', cash: -80, rival: -0.04, tomorrow: { kinds: { regular: 2 } } },
          { label: 'Let them go', say: 'A few go. A few come back.', rival: 0.03 },
        ] },
      vinceHire: { who: 'vince', chapter: 3, flag: 'rivalOpen', text: 'Vince tried to steal your staff. They told you all about it.',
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
      rentShort: { who: 'land', follow: true, text: 'Mrs. Petrakis came for the rent. You\'re short.',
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
          { label: 'Talk your way out', test: ['honest', 'roofFixed'], pass: { say: 'Hale lets it go. This time.', rep: -0.05 }, fail: { say: 'Hale doesn\'t buy it. The fine gets bigger.', cash: -300, rep: -0.15 } },
        ] },
      leakWorse: { who: 'land', follow: true, text: 'The bucket overflowed. A ceiling tile came down on a table.',
        choices: [
          { label: 'Fix it now', say: 'Fixed. It\'d have been cheaper the first time.', cash: -300, flag: 'roofFixed' },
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
          { label: 'We\'re not that kind of place', say: 'They book the steakhouse.', rep: -0.03 },
        ] },
      viral: { who: 'tommy', chapter: 2, text: 'Tommy filmed Earl dancing. Half the city has seen it.',
        choices: [
          { label: 'Lean into it', say: 'Strangers ask for the Earl special.', tomorrow: { crowd: 1.35, patience: 0.9 } },
          { label: 'Make Tommy take it down', say: 'Earl thanks you. Quietly.', rep: 0.05, tomorrow: { kinds: { regular: 2 } } },
        ] },
      cooler: { who: 'gus', chapter: 2, text: 'The keg cooler is dying. Gus knows a guy.',
        choices: [
          { label: 'New cooler', say: 'Cold beer. Cold bill.', cash: -250 },
          { label: 'Gus\'s guy', test: ['gusFriend'], pass: { say: 'Gus\'s guy is good. Gus is a friend.', cash: -60 }, fail: { say: 'Gus\'s guy isn\'t good. Warm beer all night.', cash: -60, tomorrow: { tips: 0.8 } } },
        ] },
      /* chapter 3 and on: bigger asks */
      bus: { who: 'tommy', chapter: 3, text: 'A tour bus broke down out front. Forty thirsty people.',
        choices: [
          { label: 'Open early for them', say: 'Forty people. One of you.', tomorrow: { walkIn: { party: 10 }, patience: 0.9, goal: 1.15 } },
          { label: 'Point them down the street', say: 'They wave from the bus.', rep: -0.02 },
        ] },
      raise: { who: 'dot', chapter: 3, text: 'Dot says your staff are worn out. A bonus would help.',
        choices: [
          { label: 'Pay a bonus', say: 'Everybody moves a little faster.', cash: -150, tomorrow: { patience: 1.1 } },
          { label: 'Maybe next month', say: 'Nobody says anything. That\'s worse.', tomorrow: { tips: 0.9 } },
        ] },
      critic: { who: 'ruth', chapter: 3, text: 'Ruth says a big food and drink writer is coming tomorrow.',
        choices: [
          { label: 'Get ready', say: 'Every glass is polished. Twice.', cash: -80, tomorrow: { tips: 1.15, goal: 1.1 } },
          { label: 'Treat them like anyone else', say: 'That\'s the pub they came for.', rep: 0.05 },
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

  /* BUZZ. (WHY.md) */
  buzz: {
    decayPerS: 0.04,
    chatty: 18, loud: 40, sloppy: 57, done: 76,
    tip: { fresh: 1, chatty: 1.15, loud: 1.3, sloppy: 0.8, done: 0.6 },
    loudAnnoys: 1.25,     // a loud patron drains the patience of the stools either side this much faster
    sloppySpill: 0.22,    // the chance a sloppy patron knocks the drink over as it lands
    waterRestS: 10,       // after a water, this long before the next order
  },

  /* WHO COMES IN. Each kind multiplies the base numbers. */
  patrons: {
    patienceS: 38,        // how long an order waits before they give up (the owner, 2026-11-30: 24 was too fast)
    settleS: [4, 8],      // sat down to first order
    restS: [5, 12],       // an empty glass to the next order
    drinkS: [20, 30],     // one drink, start to finish
    tipRate: 0.28,        // of the tab, at a perfect pour and fresh
    kinds: {
      /* (WHY.md) */
      regular:   { label: 'Regular', patience: 1.4, buzz: 0.8, drinks: [3, 4], tip: 1.2, food: 0.15, drove: 0.5, orders: { beer: 0.9, mixed: 0.1, rocks: 0.3, wine: 0.05, cocktail: 0.05 } },
      afterwork: { label: 'After work', patience: 1.0, buzz: 1.0, drinks: [2, 3], tip: 1.0, food: 0.25, drove: 0.6, orders: { beer: 0.63, shot: 0.07, mixed: 0.3, rocks: 0.2, wine: 0.25, cocktail: 0.3 } },
      date:      { label: 'Date night', patience: 1.3, buzz: 0.7, drinks: [2, 3], tip: 1.5, food: 0.3, drove: 0.6, hatesLoud: 2, orders: { beer: 0.3, mixed: 0.7, rocks: 0.1, wine: 1, cocktail: 1 } },
      fans:      { label: 'Fans', patience: 1.0, buzz: 1.1, drinks: [2, 4], tip: 1.1, food: 0.35, drove: 0.5, orders: { beer: 0.8, shot: 0.15, mixed: 0.05, rocks: 0.1, cocktail: 0.05 } },
      bach:      { label: 'Bachelorette party', patience: 0.9, buzz: 1.4, drinks: [3, 5], tip: 1.6, food: 0.1, drove: 0, orders: { beer: 0.28, shot: 0.42, mixed: 0.3, wine: 0.5, cocktail: 0.8 } },
      party:     { label: 'Party crowd', patience: 0.8, buzz: 1.35, drinks: [3, 4], tip: 1.4, food: 0.2, drove: 0.4, orders: { beer: 0.42, shot: 0.28, mixed: 0.3, cocktail: 0.3, wine: 0.05 } },
      /* they walk in when the menu calls them: a wine list, a cocktail menu */
      wine:      { label: 'Wine crowd', patience: 1.5, buzz: 0.6, drinks: [2, 3], tip: 1.5, food: 0.45, drove: 0.6, hatesLoud: 1.5, orders: { wine: 4, cocktail: 0.6, rocks: 0.3, beer: 0.3 } },
      cocktail:  { label: 'Cocktail crowd', patience: 1.1, buzz: 1.0, drinks: [2, 4], tip: 1.6, food: 0.2, drove: 0.4, orders: { cocktail: 4, rocks: 1, mixed: 0.6, wine: 0.4, beer: 0.3, shot: 0.2 } },
    },
  },

  /* THE REGULARS (WHY.md) */
  regulars: {
    points: { served: 1, perfect: 1, care: 1 },
    hearts: [2, 5, 9, 14, 21],
    usualAt: 1, tipStep: 0.1, friendAt: 3, friends: 2, keepAt: 4,
    list: {
      earl:    { name: 'Earl', about: 'On stool one since forever.', stool: 0, days: [0, 2, 4, 6], stays: 1, usual: ['lager'], keep: { id: 'glove', name: 'His old ball glove' },
                 look: 9570397, wear: { shirt: 0x8a2b22, pants: 0x3a3a44, body: 'broad', hair: 0, hairColor: 0xc2c0ba, skin: 0xf2c9a1, face: 'beard', glasses: false, outfit: 5 } },
      dot:     { name: 'Dot', about: 'Eighty, and still the best darts in the room.', stool: 1, days: [0, 3, 5], goes: 'dart', usual: ['housered', 'amber'], keep: { id: 'dart', name: 'Her lucky dart' },
                 look: 308194, wear: { shirt: 0xb59ad6, pants: 0x5a4a6a, body: 'slim', hair: 2, hairColor: 0xd8d6d2, skin: 0xf6d7b8, face: 'clean', glasses: 'glassesRound', outfit: 7 } },
      bigal:   { name: 'Big Al', about: 'Drives a truck. Laughs like one.', stool: 2, days: [1, 4, 5], usual: ['stout', 'dark', 'lager'], keep: { id: 'plate', name: 'The plate off his first truck' },
                 look: 77120, wear: { shirt: 0x3a5a8a, pants: 0x2c3a55, body: 'heavy', hair: 3, hairColor: 0x5a3a22, skin: 0xd9a47a, face: 'beard', glasses: false, outfit: 1 } },
      marisol: { name: 'Marisol', about: 'Plays guitar on the corner. Tips in coins.', stool: 3, days: [1, 3, 4], goes: 'act', usual: ['margarita', 'vodsoda', 'lager'], keep: { id: 'guitar', name: 'Her first guitar' },
                 look: 51877, wear: { shirt: 0xe0604a, pants: 0x2f4f7f, body: 'medium', hair: 1, hairColor: 0x2b1d14, skin: 0xd9a47a, face: 'clean', glasses: false, outfit: 4 } },
      sully:   { name: 'Sully', about: 'Fishes all morning. Tells you about it all night.', stool: 4, days: [2, 5, 6], usual: ['ipa', 'amber'], keep: { id: 'wheel', name: 'The wheel off his old boat' },
                 look: 640233, wear: { shirt: 0x24476a, pants: 0x3a3a3a, body: 'medium', hair: 11, hairColor: 0xa04a22, skin: 0xf2c9a1, face: 'beard', glasses: false, outfit: 7 } },
      hank:    { name: 'Hank', about: 'Says he\'s retired. Nobody knows from what.', stool: 5, days: [1, 3, 6], goes: 'pool', usual: ['bourbon', 'shot'], keep: { id: 'shoe', name: 'A lucky horseshoe' },
                 look: 90411, wear: { shirt: 0x4f7a3a, pants: 0x5b4a36, body: 'broad', hair: 12, hairColor: 0x9a9a9a, skin: 0xf2c9a1, face: 'stache', glasses: false, outfit: 10 } },
      ruth:    { name: 'Ruth', about: 'Runs the neighborhood paper. Misses nothing.', stool: 6, days: [2, 4], usual: ['martini', 'gintonic', 'amber'], keep: { id: 'page', name: 'Your front page' },
                 look: 9976958, wear: { shirt: 0x2f8a8a, pants: 0x4a3a2a, body: 'medium', hair: 7, hairColor: 0x2b1d14, skin: 0x7a4b2e, face: 'clean', glasses: 'glasses', outfit: 13 } },
      otis:    { name: 'Otis', about: 'Had one hit record. Will hum it for you.', stool: 7, days: [5, 6], goes: 'jukebox', usual: ['oldfash', 'whiskeyginger', 'dark', 'amber'], keep: { id: 'record', name: 'His gold record' },
                 look: 233719, wear: { shirt: 0x6a3a6a, pants: 0x2a2430, body: 'slim', hair: 10, hairColor: 0x8a8884, skin: 0xa86f48, face: 'stache', glasses: false, outfit: 8 } },
    },
  },
  /* THE CAST (WHY.md) */
  cast: {
    first: 8, anyone: 5, perChapter: 4, show: [[0, 2], [12, 3], [28, 4]], often: 3, luck: 4, luckCash: 30, hustle: 1,
    list: {
      bullseye: { names: ['Bullseye'], full: 'Fenwick "Bullseye" Pratt', kind: 'regular', needs: 'dart', goes: 'dart', tip: 1.2, say: 'Board free? Good.' },
      agnes:    { names: ['Agnes Moon'], kind: 'regular', slow: 2, calm: 1, plan: 2, say: 'No rush, love. Good chapter.' },
      coby:     { names: ['Coby'], full: '"Coins" Coby', kind: 'afterwork', needs: 'jukebox', goes: 'jukebox', plan: 4, say: 'One more song. Last one. Promise.' },
      bram:     { names: ['Captain Bram'], kind: 'regular', seat: 'stool', stays: 1, near: 0.4, plan: 4, say: 'Did I tell you about the eel?' },
      pipwren:  { names: ['Pip', 'Wren'], kind: 'date', seat: 'two', plate: 1, say: 'Two forks, please.' },
      eddie:    { names: ['Slow Eddie'], full: 'Slow Eddie Marsh', kind: 'regular', needs: 'pool', goes: 'pool', tip: 1.3, say: 'I hardly ever play. Honest.' },
      goldie:   { names: ['Goldie Bell'], kind: 'afterwork', round: 4, tip: 2, say: 'These are all on me!' },
      pillow:   { names: ['Mr. Pillow'], kind: 'regular', seat: 'fire', plan: 1, nap: [35, 50], calm: 1, say: 'Just resting my eyes.' },
      bea:      { names: ['Birthday Bea', 'Moe', 'Fern', 'Gil'], kind: 'party', toast: 1, plan: 3, tip: 1.2, say: 'It\'s my birthday!' },
      quentin:  { names: ['Quentin Sharp'], kind: 'regular', needs: 'trivia', plan: 4, tip: 1.3, from: 20, to: 60, say: 'Pencils sharp. Minds sharper.' },
      joan:     { names: ['Biscuit Joan'], kind: 'regular', needs: 'dog', seat: 'dog', tip: 1.3, say: 'Who\'s a good dog?' },
      lucien:   { names: ['Lucien Vane'], kind: 'cocktail', hard: 1, plan: 2, say: 'Surprise me. With the difficult one.' },
      tessmilo: { names: ['Tess', 'Milo'], kind: 'date', seat: 'two', same: 1, say: 'Oh! I was going to get that.' },
      alfreg:   { names: ['Alf', 'Reg'], kind: 'regular', needs: 'dart', goes: 'dart', say: 'Loser buys. As usual.' },
      roxy:     { names: ['Roxy Lane'], kind: 'party', needs: 'act', goes: 'act', gift: 8, say: 'I know every word!' },
      wendy:    { names: ['Wide Wendy'], kind: 'afterwork', needs: 'dart', goes: 'dart', say: 'It hit the wall. That counts.' },
      dev:      { names: ['Dev Okoro'], kind: 'afterwork', plan: 1, calm: 1, gift: 12, from: 300, to: 360, say: 'Just off shift. A quiet one.' },
      inky:     { names: ['Inky Lowe'], kind: 'regular', slow: 1.4, gift: 6, say: 'Hold that pose.', bye: 'I drew you a little something.' },
      tilt:     { names: ['Tilt Tanaka'], kind: 'party', needs: 'pinball', goes: 'pinball', tip: 1.2, say: 'New high score tonight.' },
      gus:      { names: ['Gus from Away'], kind: 'afterwork', local: 1, tip: 1.3, say: 'What\'s local?' },
      viv:      { names: ['Big Voice Viv'], kind: 'party', goes: 'song', tip: 1.2, say: 'This is my song!' },
      len:      { names: ['Lucky Len'], kind: 'regular', lucky: 1, say: 'I can feel it. This is the one.', bye: 'I WON! Drinks on me, boss!' },
      mabel:    { names: ['Mabel Rainey'], kind: 'regular', wet: 2, calm: 1, seat: 'window', say: 'Look at it come down.' },
      newface:  { names: ['The New Face'], kind: 'regular', often: 1, say: 'Nice place. Is it always like this?' },
      jordan:   { names: ['Jordan'], kind: 'fans', needs: 'tv', seat: 'tv', plan: 4, fan: 1, say: 'I\'ve got a good feeling about this one.' },
    },
  },
  /* COASTERS (WHY.md) */

  /* (WHY.md) */
  arrive: {
    regular:   { n: 4, nPerNight: 0.05, from: 0, to: 360 },
    afterwork: { n: 7, nPerNight: 0.1, from: 0, to: 150, group: [2, 3] },
    party:     { n: 6, nPerNight: 0.15, from: 180, to: 390, group: [1, 3] },
    gapS: 9,               // the least time between two parties at the door, in seconds
    seatMul: [1, 0],       // arrivals times (a + b * seats / 6). Demand already tops six stools, so more seats seat more of it
    repMul: [0.85, 0.05], // arrivals times (a + b * reputation stars)
    /* RUSHES (WHY.md) */
    rushes: [
      { name: 'After-work rush', kind: 'afterwork', from: 20, to: 75, n: 3, nPerNight: 0.12, group: [2, 3] },
      { name: 'Late-night rush', kind: 'party', from: 270, to: 330, n: 4, nPerNight: 0.16, group: [2, 4] },
    ],
  },

  /* THE LINE AT THE DOOR (WHY.md) */
  door: { waitS: 30, lineMax: 4 },

  /* GETTING HOME (WHY.md) */
  ride: { cabS: 6, safeHomeStars: 1 },

  /* What one patron thinks of the night, 1 to 5 stars. */
  stars: {
    start: 4, gaveUp: -1.5, overServed: -1.5, safeHome: 1, perfectAvg: 0.9, perfectBonus: 0.5,
    shortPours: -0.5, water: 0.25, min: 1, max: 5,
    repKeep: 0.7,         // reputation = this much of last night's plus the rest of tonight's
    repStart: 3,
  },

  /* TABLE SERVICE (WHY.md) */
  tables: { patience: 1.8, drinkS: 1.8, tip: 1.1, roundS: 6 },   // roundS: a tablemate this close to done drinks up and orders with the table

  /* VIBE (WHY.md) */
  vibe: { tip: [0.008, 0.25], arrive: [0.006, 0.2], patience: [0.005, 0.15] },

  /* THE ROOM (WHY.md) */
  expand: {
    stool5: { name: 'Fifth stool', blurb: 'One more seat at the bar.', cost: 120 },
    stool6: { name: 'Sixth stool', blurb: 'One more seat at the bar.', cost: 160, needs: 'stool5' },
    barExt: { name: 'Longer bar', blurb: 'A longer bar with two more stools.', cost: 800, needs: 'stool6' },
    wide:   { name: 'Knock out the wall', blurb: 'A bigger room. Four more meters of floor.', cost: 1200 },
    patio:  { name: 'Back patio', blurb: 'Seats outside, under string lights.', cost: 2000, needs: 'wide' },
    /* (WHY.md) */
    wide2:  { name: 'Take the shop next door', blurb: 'Even bigger. Four more meters of floor.', cost: 3500, needs: 'wide' },
  },

  /* HIRES. (WHY.md) */
  /* (WHY.md) */
  hires: {
    server:    { name: 'Server', blurb: 'Serves your tables. Takes orders, pours and carries.', cost: 300, wage: 55, speed: 1.25, pourQ: 0.9, think: 0.3, works: 'tables', jobs: ['tables', 'bar', 'buss'], unlock: { tables: 2 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    bartender: { name: 'Bartender', blurb: 'Serves the stools and helps with the line at the bar.', cost: 600, wage: 75, speed: 1.0, pourQ: 0.9, think: 0.3, works: 'stools', jobs: ['bar', 'tables', 'buss'], chapter: 2, unlock: { stools: 6 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    security:  { name: 'Door host', blurb: 'Walks trouble out and calls the cabs. You only pay for the nights you tick.', cost: 700, wage: 65, speed: 0.9, works: 'trouble', jobs: ['door'], chapter: 2,
      stats: ['speed', 'charm'], does: { speed: 'gets there', charm: 'calms the room' } },
    cook:      { name: 'Cook', blurb: 'Takes food orders at the window. Cooks two more plates at a time.', cost: 500, wage: 45, needs: 'kitchen', chapter: 2,
      stats: ['speed', 'skill'], does: { speed: 'cooks fast', skill: 'food tips' } },
    barback:   { name: 'Barback', blurb: 'Clears the tables, fetches the glasses, runs the washer.', cost: 250, wage: 30, speed: 1.0, think: 0.4, works: 'mess', jobs: ['buss'],
      stats: ['speed', 'skill'], does: { speed: 'walks', skill: 'thinks ahead' } },
    /* A SECOND PAIR OF HANDS (WHY.md) */
    server2:   { name: 'Server', same: 'server', blurb: 'A second server. One can\'t cover a full room.', cost: 400, wage: 55, speed: 1.25, pourQ: 0.9, think: 0.3, works: 'tables', jobs: ['tables', 'bar', 'buss'], unlock: { tables: 4 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
    bartender2: { name: 'Bartender', same: 'bartender', blurb: 'A second bartender for a long bar.', cost: 600, wage: 75, speed: 1.0, pourQ: 0.9, think: 0.3, works: 'stools', jobs: ['bar', 'tables', 'buss'], chapter: 3, unlock: { stools: 8 },
      stats: ['speed', 'skill', 'charm'], does: { speed: 'walks', skill: 'pours', charm: 'tips' } },
  },
  /* CAREERS (rules 9. WHY.md) */
  careers: {
    at: [0, 4, 10, 17, 26], shift: 1, craft: 2, stat: 0.15, raise: 0.06, start: [6, 8], most: 2,
    jobs: {
      server: { name: 'Server' }, bartender: { name: 'Bartender' }, security: { name: 'Door Host' }, cook: { name: 'Cook' }, barback: { name: 'Barback' },
      floorlead: { name: 'Floor Lead', from: ['server'], does: 'Better tips from the whole room.', stat: 0.4, raise: 0.08, tips: 1.04 },
      mixologist: { name: 'Mixologist', from: ['bartender'], does: 'Twice the bright ideas when you make a drink.', stat: 0.4, raise: 0.08, spark: 2 },
      headdoor: { name: 'Head of Door', from: ['security'], does: 'Trouble thinks twice.', stat: 0.8, raise: 0.08 },
      chef: { name: 'Chef', from: ['cook'], does: 'Faster plates. Better food tips.', stat: 0.8, raise: 0.08 },
      cellarhand: { name: 'Cellar Hand', from: ['barback'], does: 'Never stops moving.', stat: 0.8, raise: 0.08 },
      madmix: { name: 'Mad Mixologist', from: ['bartender', 'cook'], hidden: 1, does: 'Four times the bright ideas when you make a drink.', stat: 0.5, raise: 0.12, spark: 4 },
      host: { name: 'The Host With The Most', from: ['server', 'security'], hidden: 1, does: 'Everybody tips more.', stat: 0.5, raise: 0.12, tips: 1.08 },
      oneband: { name: 'One-Person Band', from: ['bartender', 'barback'], hidden: 1, does: 'Pours and clears.', stat: 0.5, raise: 0.12, both: 1 },
    },
  },
  /* TRAINING (rules 9. WHY.md). `gain`: points on each skill, from, to, and when it clicks. `cost` is for a level 1 who has had none: `level` more for every level, `each` more for every one they have had */
  training: {
    points: 2, most: 3, big: 0.15, level: 0.5, each: 1.8,
    acts: {
      laps:      { name: 'Tray laps', blurb: 'Round the room with a full tray. Spill and you start again.', skills: ['speed'], gain: [1, 1, 2], cost: 35 },
      tasting:   { name: 'Tasting flight', blurb: 'Six little glasses. Name them all.', skills: ['skill'], gain: [1, 1, 2], cost: 35 },
      lesson:    { name: 'Charm lesson', blurb: 'An hour with a regular who never stops talking.', skills: ['charm'], gain: [1, 1, 2], cost: 35 },
      flair:     { name: 'Flair practice', blurb: 'Bottles go up. Most of them come down.', skills: ['speed', 'charm'], gain: [1, 1, 2], cost: 70, needs: { chapter: 2 } },
      door:      { name: 'First aid and door work', blurb: 'Bandages first. Then how to say no nicely.', skills: ['speed', 'charm'], gain: [1, 1, 2], cost: 60, for: ['security'] },
      stocktake: { name: 'Stocktake', blurb: 'Count every bottle with the barback. Then count again.', skills: ['speed', 'skill'], gain: [1, 1, 2], cost: 70, needs: { hire: 'barback' } },
      book:      { name: 'Old cocktail book', blurb: 'Half the pages are stuck together. The good half isn\'t.', skills: ['skill'], gain: [1, 2, 3], cost: 60, needs: { classics: 3 } },
      cooking:   { name: 'Cooking class', blurb: 'Knives, fire and one very calm teacher.', skills: ['speed', 'skill'], gain: [1, 1, 2], cost: 60, needs: { built: 'kitchen' }, for: ['cook'] },
      mic:       { name: 'Open mic turn', blurb: 'Three minutes on the stage. No hiding.', skills: ['charm'], gain: [1, 2, 3], cost: 60, needs: { item: 'stage' } },
      velvet:    { name: 'Night out at The Velvet', blurb: 'See how the other side does it. Steal the good bits.', skills: ['speed', 'skill', 'charm'], gain: [1, 1, 2], cost: 110, needs: { chapter: 3 } },
    },
  },
  /* RECRUITING (WHY.md) */
  recruit: {
    ads: {
      sign:   { name: 'Help wanted sign', blurb: 'Tape it in the window. See who walks in.', cost: 20, n: 2, lo: 1, hi: 6 },
      paper:  { name: 'Local paper', blurb: 'A small ad in the classifieds.', cost: 80, n: 3, lo: 2, hi: 7 },
      online: { name: 'Job site', blurb: 'More people see it. Better people apply.', cost: 180, n: 4, lo: 3, hi: 8 },
      agency: { name: 'Hospitality recruiter', blurb: 'A pro finds you the best in town.', cost: 450, n: 3, lo: 5, hi: 10, chapter: 2 },
    },
    mid: 5, speed: 0.07, skill: 0.07, charm: 0.05,
    fee: [0.4, 0.12], wage: [0.6, 0.08],
    names: { speed: 'Speed', skill: 'Skill', charm: 'Charm', talent: 'Talent' },
    good: { talent: 'Stops a room.', speed: 'Quick on their feet.', skill: 'Knows the job cold.', charm: 'People love them.' },
    bad: { talent: 'Knows four songs.', speed: 'Slow on their feet.', skill: 'Still learning.', charm: 'Not a talker.' },
    goodAt: 8, badAt: 3,
    /* (WHY.md) */
    says: {
      speed: ['I move fast. You\'ll see.', 'Point me at it. It\'s done.', 'Busy nights are my favorite.'],
      skill: ['I\'ve done this a long time.', 'Give me a rush. I like a rush.', 'I keep a tidy station.'],
      charm: ['People like me. Tips follow.', 'I know half the town by name.', 'I can talk anyone down.'],
      talent: ['Give me a warm room and a glass of water.', 'I know what they want to hear.', 'I played a boat once. It was a good boat.'],
      green: ['Thanks for calling me back!', 'I learn fast. Promise.', 'It\'d be my first real job.'],
    },
  },
  /* TRAINING (WHY.md) */
  train: {
    server:    { cost: 350, speed: 1.15, bus: true, blurb: 'Walks faster. Pours faster.' },
    bartender: { cost: 450, speed: 1.15, bus: true, blurb: 'Walks faster. Pours faster.' },
    barback:   { cost: 200, speed: 1.3, blurb: 'Walks faster.' },
    server2:   { cost: 350, speed: 1.15, bus: true, blurb: 'Walks faster. Pours faster.' },
    bartender2: { cost: 450, speed: 1.15, bus: true, blurb: 'Walks faster. Pours faster.' },
  },
  /* BUSSING (WHY.md) */
  bus: { slots: 1, stack: 3 },   // stack: this many glasses on a table somebody is still at, and it wants a visit too

  /* CASH ON THE TABLE (the owner, 2026-12-09). (WHY.md) */
  cash: { reachM: 1.5 },

  /* THE LOOK. One style per surface. (WHY.md) */
  /* YOUR LOOK (WHY.md) */
  /* WHAT THE WARDROBE SHOP SELLS (WHY.md) */
  wardrobe: {
    order: ['body', 'skin', 'hair', 'hairColor', 'face', 'eyes', 'glasses', 'shirt', 'bottom', 'shoes', 'apron'],
    names: { body: 'Build', skin: 'Skin', hair: 'Hair', hairColor: 'Hair color', face: 'Face', eyes: 'Eyes', glasses: 'Glasses', shirt: 'Top', bottom: 'Legs', shoes: 'Shoes', apron: 'Apron' },
    body: { medium: { name: 'Medium build', cost: 0 }, slim: { name: 'Slim build', cost: 0 }, broad: { name: 'Broad build', cost: 0 }, heavy: { name: 'Big build', cost: 0 } },
    skin: { s1: { name: 'Fair', cost: 0, color: '#f6d7b8' }, s2: { name: 'Light', cost: 0, color: '#f2c9a1' }, s3: { name: 'Tan', cost: 0, color: '#d9a47a' }, s4: { name: 'Brown', cost: 0, color: '#a86f48' }, s5: { name: 'Deep', cost: 0, color: '#7a4b2e' } },
    hair: { short: { name: 'Short', cost: 0 }, long: { name: 'Long', cost: 0 }, bun: { name: 'Bun', cost: 0 }, buzzed: { name: 'Buzzed', cost: 0 }, curly: { name: 'Curly', cost: 0 }, bald: { name: 'Shaved', cost: 0 }, cap: { name: 'Pub cap', cost: 60, color: '#1f4a2f', hat: 'cap' },
      quiff: { name: 'Quiff', cost: WEAR.small, i: 6 }, bob: { name: 'Bob', cost: WEAR.small, i: 7 }, pony: { name: 'Ponytail', cost: WEAR.small, i: 8 }, swoop: { name: 'Side part', cost: WEAR.small, i: 9 }, knot: { name: 'Top knot', cost: WEAR.small, i: 18 },
      slick: { name: 'Combed back', cost: WEAR.small, i: 20 }, pixie: { name: 'Pixie cut', cost: WEAR.small, i: 22 }, thin: { name: 'Thin on top', cost: WEAR.small, i: 24 }, afro: { name: 'Afro', cost: WEAR.good, i: 10 }, locs: { name: 'Locs', cost: WEAR.good, i: 14 }, braids: { name: 'Two braids', cost: WEAR.good, i: 15 },
      flattop: { name: 'Flat top', cost: WEAR.good, i: 16 }, waves: { name: 'Long waves', cost: WEAR.good, i: 17 }, buns: { name: 'Two buns', cost: WEAR.good, i: 19 }, crest: { name: 'Soft crest', cost: WEAR.good, i: 21 },
      greyBeanie: { name: 'Grey beanie', cost: WEAR.small, color: '#6f747c', hat: 'beanie' }, watch: { name: 'Charcoal watch cap', cost: WEAR.small, color: '#3a3d44', hat: 1, i: 26 }, flatcap: { name: 'Tweed flat cap', cost: WEAR.good, color: '#7a6446', hat: 1, i: 13 }, bucket: { name: 'Denim bucket hat', cost: WEAR.good, color: '#4a6a94', hat: 1, i: 23 },
      scarf: { name: 'Red head scarf', cost: WEAR.good, color: '#b03a3a', hat: 1, i: 29 }, capDown: { name: 'Navy cap, hair down', cost: WEAR.good, color: '#27365a', hat: 1, i: 30 }, beanieDown: { name: 'Plum beanie, hair down', cost: WEAR.good, color: '#6a3a5e', hat: 1, i: 31 }, bucketDown: { name: 'Sand bucket hat, hair down', cost: WEAR.good, color: '#c2a878', hat: 1, i: 32 },
      /* `gift` is a piece from the daily gift. (WHY.md) */
      harborCap: { name: 'Harbor cap', gift: 1, cost: 0, color: '#27457a', hat: 'cap' }, wineCap: { name: 'Wine red cap', gift: 1, cost: 0, color: '#7c2136', hat: 'cap' },
      mustardBeanie: { name: 'Mustard beanie', gift: 1, cost: 0, color: '#d9a02e', hat: 'beanie' }, pineBeanie: { name: 'Pine beanie', gift: 1, cost: 0, color: '#2c6148', hat: 'beanie' } },
    hairColor: { brown: { name: 'Brown', cost: 0, color: '#5a3a22' }, black: { name: 'Black', cost: 0, color: '#111111' }, blonde: { name: 'Blonde', cost: 0, color: '#c9a25a' }, auburn: { name: 'Auburn', cost: 0, color: '#8a4a2a' }, grey: { name: 'Grey', cost: 0, color: '#9a9a9a' },
      pink: { name: 'Hot pink', cost: 0, unlock: 'tenNights', color: '#ff5ab0' }, teal: { name: 'Teal', cost: 0, unlock: 'clean', color: '#2fa89a' } },
    face: { clean: { name: 'Clean shaven', cost: 0 }, beard: { name: 'Beard', cost: 0 }, stache: { name: 'Moustache', cost: 0 },
      trimmed: { name: 'Trimmed beard', cost: WEAR.small, i: 1 }, goatee: { name: 'Goatee', cost: WEAR.small, i: 2 }, chops: { name: 'Mutton chops', cost: WEAR.small, i: 7 }, pencil: { name: 'Pencil moustache', cost: WEAR.small, i: 8 }, longBeard: { name: 'Long beard', cost: WEAR.good, i: 3 }, handlebar: { name: 'Handlebar moustache', cost: WEAR.good, i: 5 }, walrus: { name: 'Walrus moustache', cost: WEAR.good, i: 6 } },
    /* (WHY.md) */
    eyes: { brown: { name: 'Brown eyes', cost: 0, color: '#6b4423' }, dark: { name: 'Dark eyes', cost: 0, color: '#4a2c16' }, hazel: { name: 'Hazel eyes', cost: 0, color: '#7a8f3a' }, amber: { name: 'Amber eyes', cost: 0, color: '#b9862f' },
      blue: { name: 'Blue eyes', cost: 0, color: '#2f86d6' }, green: { name: 'Green eyes', cost: 0, color: '#3fa05a' }, grey: { name: 'Grey eyes', cost: 0, color: '#7f9bb0' } },
    glasses: { none: { name: 'No glasses', cost: 0 }, square: { name: 'Square frames', cost: 0, frame: 'glasses' }, round: { name: 'Round frames', cost: 0, frame: 'glassesRound' }, shades: { name: 'Shades', cost: 40, frame: 'shades' },
      halfMoon: { name: 'Half moons', cost: WEAR.small, i: 4, color: '#b8923a' }, aviator: { name: 'Gold aviators', cost: WEAR.good, i: 3, color: '#c89a40', lens: '#4a4030' }, catEye: { name: 'Tortoise cat eyes', cost: WEAR.good, i: 5, color: '#6a3a1c' }, tinted: { name: 'Blue tinted rounds', cost: WEAR.good, i: 8, color: '#b8bcc4', lens: '#3f7ab0' } },
    shirt: { white: { name: 'White shirt', cost: 0, color: '#f3efe6' }, black: { name: 'Black shirt', cost: 0, color: '#1c1c1e' },
      denim: { name: 'Denim shirt', cost: 80, color: '#3a5a8a', pattern: 'collar' }, flannel: { name: 'Red flannel', cost: 120, color: '#a8262b', pattern: 'check' },
      polo: { name: 'Pub green polo', cost: 150, color: '#1f6b3a', pattern: 'polo' }, stripe: { name: 'Rugby stripes', cost: 150, color: '#24508f', pattern: 'stripes' },
      gold: { name: 'Gold tap shirt', cost: 0, unlock: 'pints', color: '#d9a43a', pattern: 'collar' }, hero: { name: 'Designated hero tee', cost: 0, unlock: 'rides', color: '#2fa89a' },
      fave: { name: 'Local legend flannel', cost: 0, unlock: 'beloved', color: '#6b4fd0', pattern: 'check' },
      vneck: { name: 'Grey v-neck', cost: 0, color: '#8a8f96', pattern: 'vneck' }, tank: { name: 'Black tank top', cost: 0, color: '#1c1c1e', pattern: 'tank' },
      hoodie: { name: 'Grey hoodie', cost: 100, color: '#6f747c', pattern: 'hoodie' }, sweater: { name: 'Navy sweater', cost: 120, color: '#24365a', pattern: 'sweater' },
      dress: { name: 'Little black dress', cost: 150, color: '#1c1c1e', pattern: 'dress' }, jacket: { name: 'Leather jacket', cost: 200, color: '#2a2422', pattern: 'jacket', coat: 1 },
      blazer: { name: 'Owner blazer', cost: 250, color: '#2c3440', pattern: 'blazer', coat: 1 },
      roll: { name: 'Black turtleneck', cost: WEAR.good, color: '#26272c', pattern: 'roll' }, rustRoll: { name: 'Rust turtleneck', cost: WEAR.good, color: '#a8552e', pattern: 'roll' }, henley: { name: 'Oat henley', cost: WEAR.good, color: '#cdb994', pattern: 'henley' }, linen: { name: 'Sea linen shirt', cost: WEAR.good, color: '#8ab4c0', pattern: 'linen' },
      jersey: { name: 'Home team jersey', cost: WEAR.fine, color: '#1f5a8a', trim: '#f2c94c', pattern: 'jersey' }, dungarees: { name: 'Dungarees', cost: WEAR.fine, color: '#e6dcc6', trim: '#3f68a8', pattern: 'dungarees' }, wrap: { name: 'Teal wrap dress', cost: WEAR.fine, color: '#2f7a78', trim: '#1f4f50', pattern: 'wrap' },
      truck: { name: 'Denim jacket', cost: WEAR.fine, color: '#4a74ad', trim: '#f2ede2', pattern: 'denimjacket', coat: 1 }, slicker: { name: 'Harbor raincoat', cost: WEAR.fine, color: '#2f5f8a', tie: '#e8b83a', pattern: 'raincoat', coat: 1 }, puffer: { name: 'Pine puffer', cost: WEAR.fine, color: '#2f6b52', tie: '#e0a030', pattern: 'puffer', coat: 1 },
      gilet: { name: 'Quilted gilet', cost: WEAR.fine, color: '#e6dcc6', trim: '#5a3a2a', pattern: 'gilet', coat: 1 }, varsity: { name: 'Two tone jacket', cost: WEAR.fine, color: '#7a2f3c', trim: '#e6dcc6', pattern: 'varsity', coat: 1 },
      longcoat: { name: 'Long coat and scarf', cost: WEAR.best, color: '#4a4038', tie: '#b8452e', pattern: 'longcoat', coat: 1 }, suit: { name: 'Suit and tie', cost: WEAR.best, color: '#2c3a55', tie: '#b23a3a', pattern: 'suit', coat: 1 },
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
    shoes: { trainers: { name: 'White sneakers', cost: 0, color: '#e8e4dc', kind: 0 }, black: { name: 'Black sneakers', cost: 0, color: '#1a1a1a', kind: 0 }, boots: { name: 'Brown boots', cost: 0, color: '#5a3a22', kind: 1 }, smart: { name: 'Smart shoes', cost: 0, color: '#1a1a1a', kind: 2 },
      cherry: { name: 'Cherry sneakers', gift: 1, cost: 0, color: '#c4303a', kind: 0 }, oxblood: { name: 'Oxblood boots', gift: 1, cost: 0, color: '#7a2a2a', kind: 1 }, sand: { name: 'Sand smart shoes', gift: 1, cost: 0, color: '#c79a62', kind: 2 } },
    apron: { black: { name: 'Black apron', cost: 0, color: '#1b1b1b' }, none: { name: 'No apron', cost: 0 }, green: { name: 'Green apron', cost: 90, color: '#1f4a2f' },
      leather: { name: 'Leather apron', cost: 220, color: '#6a3f22' }, white: { name: 'Big night whites', cost: 0, unlock: 'bigNight', color: '#f0ece0' },
      barn: { name: 'Barn red apron', gift: 1, cost: 0, color: '#96302b' }, indigo: { name: 'Indigo apron', gift: 1, cost: 0, color: '#34508c' }, mustard: { name: 'Mustard apron', gift: 1, cost: 0, color: '#c9912b' }, copper: { name: 'Copper apron', gift: 1, cost: 0, color: '#b0623a' } },
  },
  styles: {
    floor: {
      /* the bar comes with worn old planks. (WHY.md) */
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

  /* THINGS YOU PLACE. (WHY.md) */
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
    frame:   { name: 'Framed photo', cat: 'wall', cost: 0, vibe: 0, given: 1, tags: {}, styles: { gloria: 'Gloria Vance', otto: 'Otto Finch', mabel: 'Mabel Crisp', linus: 'Linus Pell', teddy: 'Teddy Marsh', josie: 'Josie Quill', wes: 'Wes Tolley', nan: 'Nan Birch', halfpast: 'DJ Half Past', nora: 'Nora Quick', wetcoats: 'The Wet Coats' } },   // of a house act, `photoAt` nights in. Never on sale
    beer:    { name: 'Neon beer sign', cat: 'wall', cost: 200, vibe: 3, tags: { dive: 2 } },
    fireplace: { name: 'Fireplace', cat: 'floor', cost: 1400, vibe: 7, w: 2, d: 1, spot: 'back', tall: true, max: 1, chapter: 3, tags: { pub: 2, lounge: 2 },
      styles: { brick: 'Red brick', stone: 'Field stone', marble: 'White marble', tile: 'Painted tile' } },
    piano:   { name: 'Upright piano', cat: 'floor', cost: 1200, vibe: 5, w: 2, d: 1, spot: 'back', max: 1, chapter: 2, patience: 1.05, blurb: 'Everyone\'s a little more patient.', tags: { pub: 1, lounge: 2 },
      styles: { walnut: 'Walnut', ebony: 'Ebony', cream: 'Cream and gold', barn: 'Saloon red', teal: 'Painted teal' } },
    sofa:    { name: 'Chesterfield sofa', cat: 'seat', cost: 600, vibe: 4, w: 2, d: 2, spot: 'back', max: 1, chapter: 2, seats: 2, soft: 1.25, blurb: 'Guests who sit here are more patient.', tags: { lounge: 3 },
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
    dog:     { name: 'Pub dog', cat: 'floor', cost: 250, vibe: 3, w: 1, d: 1, max: 1, pet: true, flag: 'dog', blurb: 'Pays for a basket, a bowl and the vet.', wait: 'It hasn\'t found you yet.', tags: { pub: 2 },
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
    clean:     { name: 'Nobody waits', text: 'Serve 30 in a night. Nobody gives up waiting.', stat: 'clean', at: 1 },
    beloved:   { name: 'Loved around here', text: 'Get your reputation to 4.5 stars.', stat: 'rep', at: 4.5 },
    bigNight:  { name: 'Big night', text: 'Take in $500 in one night.', stat: 'bestTake', at: 500 },
    tenNights: { name: 'Ten nights in', text: 'Run the pub for 10 nights.', stat: 'nights', at: 10 },
  },

  economy: {
    startCash: 0,
    goal: { base: 185, perNight: 30, max: 360, seatCap: 3.8, seatFloor: 0.7, perHand: 6 }, // the max grows with seats / 6, from seatFloor (a pub of four stools) up to seatCap times
    goalBonus: 50,
    /* After hours: one pad a place. Each rises into the bar when bought. */
    upgrades: {
      tap3:    { name: 'Third tap', blurb: 'Adds a dark beer on tap.', cost: 300, order: 1, arrive: 1.1, tags: { pub: 1 } },
      jukebox: { name: 'Jukebox', blurb: 'Guests get more patient and tip a little more.', cost: 250, order: 2, patience: 1.2, drinks: 0, tip: 1.05, tags: { party: 2, dive: 1 } },
      tv:      { name: 'TV', blurb: 'The game\'s on. More guests walk in.', cost: 295, order: 3, arrive: 1.2, tags: { sports: 3 } },
      mixers:  { name: 'Mixers', blurb: 'A second mixed drink on the rail. Starts with rum and cola.', cost: 300, order: 4, chapter: 2, tags: { lounge: 2 } },
      kitchen: { name: 'Kitchen', blurb: 'Sell wings and fries. Food slows the buzz too.', cost: 900, order: 5, chapter: 2, tags: { sports: 1, pub: 1 } },
      /* WHAT YOU POUR DECIDES WHAT YOU ARE (WHY.md) */
      shelf:     { name: 'Top shelf', blurb: 'Pour the good stuff. Starts with bourbon on the rocks and scotch neat.', cost: 400, order: 6, pick: true, tags: { lounge: 1 } },
      wine:      { name: 'Wine fridge', blurb: 'Pour wine. Starts with a house red and a house white.', cost: 450, order: 7, pick: true, tags: { wine: 5 } },
      cocktails: { name: 'Cocktail station', blurb: 'Shake and stir cocktails. Starts with an Old Fashioned and a Martini.', cost: 650, order: 8, chapter: 2, pick: true, tags: { cocktail: 6 } },
      /* more glasses in every rack, so the washer can wait (`glasses.more`) */
      glassware: { name: 'Extra glassware', blurb: 'More of every glass, so you don\'t run out.', cost: 250, order: 10, pick: true, tags: {} },
      boards:    { name: 'Charcuterie boards', blurb: 'Meat, cheese and bread. The wine crowd loves them.', cost: 350, order: 9, chapter: 2, pick: true, tags: { wine: 2 }, unlock: { builds: ['kitchen', 'wine'], vibe: { wine: 0.2 } } },
      /* BIGGER TRAYS (WHY.md) */
      tray4: { name: 'Bigger tray', blurb: 'Carries 4 drinks.', cost: 350, order: 11, pick: true, tray: 1, tags: {} },
      tray5: { name: 'Server tray', blurb: 'Carries 5 drinks.', cost: 600, order: 12, pick: true, tray: 1, tags: {}, unlock: { built: 'tray4' } },
      tray6: { name: 'Banquet tray', blurb: 'Carries 6 drinks.', cost: 900, order: 13, pick: true, tray: 1, tags: {}, unlock: { built: 'tray5' } },
    },
  },
  /* UPGRADES ARE A LONG GAME (WHY.md) */
  /* COMPLAINTS (WHY.md) */
  complaints: { perNight: 3, gapS: 40, oneIn: 4, below: 6 },
  upgrade: {
    max: 10, step: 0.03, round: 5,
    /* MOSTLY PRICE (WHY.md) */
    tiers: [
      { name: 'Worn', from: 1, chapter: 1 },
      { name: 'Fixed up', from: 2, chapter: 1 },
      { name: 'Proper', from: 4, chapter: 1 },
      { name: 'Fine', from: 6, chapter: 1 },
      { name: 'Grand', from: 8, chapter: 1 },
      { name: 'Legend', from: 10, chapter: 5 },
    ],
    pieces: {
      stools: { name: 'Stools', does: 'Bar guests are more patient.', fx: 'patStool', base: 150, grow: 1.58 },
      bartop: { name: 'Bar top', does: 'Bigger tips at the bar.', fx: 'tipStool', base: 220, grow: 1.58 },
      taps:   { name: 'Taps', does: 'Bigger tips everywhere.', fx: 'tip', base: 220, grow: 1.6 },
      shelf:  { name: 'Back shelf', does: 'Everyone\'s a little more patient.', fx: 'patience', base: 190, grow: 1.6 },
      lamps:  { name: 'Lamps', does: 'Table guests are more patient.', fx: 'patTable', base: 150, grow: 1.58 },
      tables: { name: 'Tables', does: 'Bigger tips at tables.', fx: 'tipTable', base: 190, grow: 1.58 },
      floor:  { name: 'Floor', does: 'More guests walk in.', fx: 'arrive', base: 190, grow: 1.6 },
      door:   { name: 'Door and sign', does: 'More guests walk in.', fx: 'arrive', base: 190, grow: 1.6 },
      open:   { name: 'OPEN sign', does: 'More guests walk in.', fx: 'arrive', base: 150, grow: 1.58 },
      washer: { name: 'Glass washer', does: 'Glasses wash faster.', fx: 'wash', base: 190, grow: 1.58 },
      jukebox: { name: 'Jukebox', does: 'Everyone\'s a little more patient.', fx: 'patience', base: 220, grow: 1.6, needs: 'jukebox' },
      tv:     { name: 'TV', does: 'More guests walk in.', fx: 'arrive', base: 260, grow: 1.6, needs: 'tv' },
      pass:   { name: 'Kitchen pass', does: 'Food comes out faster.', fx: 'cook', base: 220, grow: 1.6, needs: 'kitchen' },
    },
  },
});

export const GAME = Object.freeze({ name: 'Run The Pub', bar: 'The Corner Tap' });
