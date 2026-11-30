/* Run The Bar: every number the game plays.
 *
 * Nothing else in bar/ holds a tuning number. A number a player reads is
 * interpolated from here, never typed into copy. Bump `version` when one
 * changes, so a saved bar knows which rules it was played under.
 *
 * Units: seconds of real time, the sim's metres (the room is about 8 by 14),
 * dollars, and buzz from 0 to 100. */
export const CONFIG = Object.freeze({
  version: 1,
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

  player: { speed: 4.6, reach: 0.35 },

  /* THE POUR. Hold to fill, let go in the band. Fill is 0 to 1 (1 is a full
     glass with a good head); past `over` it runs down the side and stops. */
  drinks: {
    lager: { name: 'Lager', price: 5, fillS: 1.6, buzz: 14, kind: 'beer', tap: 0, color: '#f2c14e' },
    amber: { name: 'Amber', price: 6, fillS: 1.7, buzz: 15, kind: 'beer', tap: 1, color: '#d9782d' },
    dark:  { name: 'Dark', price: 7, fillS: 2.1, buzz: 17, kind: 'beer', tap: 2, color: '#4a2a18' },
    shot:  { name: 'Shot', price: 6, fillS: 1.1, buzz: 21, kind: 'shot', color: '#c98a3a' },
    water: { name: 'Water', price: 0, fillS: 0.5, buzz: -20, kind: 'water', color: '#bfe6ff' },
  },
  pour: {
    good: 0.82,     // the band starts here
    full: 1.0,      // and ends here
    over: 1.12,     // the glass runs over and the pour stops
    short: 0.7,     // under this it is sent back
    q: { perfect: 1, short: 0.6, over: 0.75, spilled: 0.35 },
    wasteCost: 2,   // what a poured drink nobody drinks costs, in stock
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
    patienceS: 24,        // how long an order waits before they give up
    tabPatienceS: 18,     // how long a tab waits before they leave cash on the bar
    settleS: [2, 4],      // sat down to first order
    drinkS: [13, 19],     // one drink, start to finish
    tipRate: 0.2,         // of the tab, at a perfect pour and fresh
    kinds: {
      regular:   { label: 'Regular', patience: 1.4, buzz: 0.8, drinks: [3, 4], tip: 1.2, shots: 0, drove: 0.5 },
      afterwork: { label: 'After work', patience: 1.0, buzz: 1.0, drinks: [2, 3], tip: 1.0, shots: 0.1, drove: 0.6 },
      party:     { label: 'Party crowd', patience: 0.8, buzz: 1.35, drinks: [4, 5], tip: 1.4, shots: 0.5, drove: 0.4 },
    },
  },

  /* The arrivals for a night: how many of each kind, and when (minutes after 6 PM). */
  arrive: {
    regular:   { n: 5, nPerNight: 0.15, from: 0, to: 360 },
    afterwork: { n: 8, nPerNight: 0.3, from: 0, to: 150, group: [2, 3] },
    party:     { n: 8, nPerNight: 0.4, from: 180, to: 390 },
    repMul: [0.85, 0.05], // arrivals times (a + b * reputation stars)
  },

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

  economy: {
    startCash: 0,
    goal: { base: 210, perNight: 30, max: 380 }, // the max stays under what six stools can take in
    goalBonus: 50,
    /* After hours: one pad a place. Each rises into the bar when bought. */
    upgrades: {
      tap3:    { name: 'Third tap', blurb: 'A Dark beer on tap.', cost: 300, order: 1, arrive: 1.1 },
      jukebox: { name: 'Jukebox', blurb: 'Music keeps them longer.', cost: 350, order: 2, patience: 1.2, drinks: 1, tip: 1.05 },
      tv:      { name: 'TV', blurb: 'The game is on. More walk in.', cost: 450, order: 3, arrive: 1.2 },
    },
  },
});

export const GAME = Object.freeze({ name: 'Run The Bar', bar: 'The Corner Tap' });
