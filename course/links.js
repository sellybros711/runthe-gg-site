/* Run The Course: the second property, a seaside links (the owner, 2026-12-07: "Seaside links looks great").
 *
 * The same shape of data as map.js, read by the same code. The sea lies along the north and down the east side, with
 * an inlet beside the 5th green and a lighthouse on the north-east point. The clubhouse and everything round it
 * stand where they do at home, so every ring and counter is where a player's thumb expects it.
 *
 * Holes 1 to 3 loop north to the shore and back. 4 to 9 go out east along the shore to the lighthouse and come home
 * to the snack shack. The back nine starts behind the clubhouse and loops the west field. Tees 1, 4 and 10 are by
 * the clubhouse because groups start from them (sim.js startsOf). Par by hole number matches map.js, so the prices
 * in CONFIG hold on both properties.
 *
 * The property ends at the water: `bounds` stops at the shore, and `coast` is the line the renderer draws the beach
 * and the sea beyond. */
export const LINKS = {
  land: 'links',
  draw: { greenR: 3, fairwayHalf: 2.6, teeR: 1.3 },
  bounds: { x0: -150, x1: 182, y0: -58, y1: 78 },
  /* west to east along the north shore, then south down the east side: land is south and west of it */
  coast: [[-160, 82], [-120, 84], [-84, 82], [-50, 86], [-10, 83], [30, 83], [70, 85], [83, 82], [87, 71], [92, 82], [130, 84], [160, 86], [178, 88], [187, 78], [186, 50], [184, 20], [188, -10], [186, -62]],
  lighthouse: { x: 176, y: 76 },
  pond: null,   // no pond here: the sea is the water
  bridge: { a: { x: 83.5, y: 75 }, b: { x: 91.5, y: 76 } },
  /* paths that are only drawn: along the shore from the 3rd tee to the bridge, over it, and down to the way from the 5th green to the 6th tee. Golfers
     walk `paths` below and never these, so no round moves by them */
  trails: [[{ x: 50.6, y: 61.8 }, { x: 60, y: 64.5 }, { x: 70, y: 65 }, { x: 77, y: 71 }, { x: 83.5, y: 75 }], [{ x: 91.5, y: 76 }, { x: 95, y: 73 }, { x: 97.5, y: 67 }, { x: 98, y: 61.4 }]],
  start: { x: 3, y: -9 },
  gate: { x: -13, y: -17.5 },
  parking: { x: -14, y: -22.5, w: 16, d: 9 },
  entrance: { x: -14, y: -50 },
  puttingGreen: { x: 25, y: 12.5, r: 4.2 },
  gardens: { x: 0, y: 8.5 },
  clubhouse: { x: 0, y: 0, w: 12, d: 8, h: 4 },
  walls: [{ x: 0, y: 0, w: 12, d: 8 }, { x: -13, y: 8, w: 5, d: 4 }],
  /* THE PRO SHOP'S RACKS, out in front while somebody runs the shop, each from a level of it. crew.js draws them and the player walks round them (sim.js racksOut) */
  racks: [{ kind: 'table', x: -2.9, y: -7.55, w: 1.7, d: 0.66, level: 1 }, { kind: 'rail', x: -0.8, y: -7.55, w: 1.7, d: 0.66, level: 1 }, { kind: 'stand', x: -4.95, y: -7.55, w: 1.5, d: 0.66, level: 5 }],
  counter: { x: 3, y: -6.4 },
  queue: { x: 3, y: -10.5, dx: -2.4, dy: 0 },
  shopExit: { x: -4, y: -9 },
  shed: { x: -13, y: 8, w: 5, d: 4, h: 3 },
  mowerPark: { x: -12, y: 3 },
  cartPark: { x: 10, y: -10 },
  mowerHome: { x: 6.5, y: -13.5 },
  teeRing: { x: 6.6, y: 14 },                 // beside tee 1
  teeRing2: { x: 36.6, y: 7.6 },              // beside tee 4, the second starting tee of a public course
  teeRing10: { x: -11.5, y: 16.5 },           // beside tee 10, once all eighteen are open
  teeWait: { dx: 2.6, dy: -2.2 },
  pads: {
    cart_barn: { x: 17, y: -6 },
    putting_green: { x: 25, y: 5.5 },
    snack_shack: { x: 31.5, y: -16.5 },
    driving_range: { x: 43, y: -37 },
    hole_4: { x: 37, y: 17 }, hole_5: { x: 92, y: 44 }, hole_6: { x: 108, y: 60 }, bev_cart: { x: 22, y: -12 },
    bar: { x: -44, y: -38 }, short_game: { x: -34, y: -2 }, irrigation: { x: 0, y: 40 }, halfway: { x: -121, y: 8.6 }, fleet: { x: -26, y: 6 }, pavilion: { x: 62, y: 69 },
    grandstands: { x: -25, y: -16.5 }, tv_tower: { x: -28, y: -35 }, ropes: { x: 10, y: -33 }, hospitality: { x: 0, y: -37 }
  },
  places: {
    clubhouse: { x: -10, y: -3 }, shop: { x: 10, y: 1.5 }, starter: { x: 3, y: 19.5 }, shed: { x: -19, y: 3 },
    parking: { x: 1.5, y: -22.5 }, gardens: { x: -7, y: 9.5 }, hole_1: { x: 19, y: 29 }, hole_2: { x: 42, y: 73 }, hole_3: { x: 56, y: 39 },
    cart_barn: { x: 17, y: -6 }, practice: { x: 25, y: 5.5 }, food: { x: 31.5, y: -16.5 }, hole_4: { x: 37, y: 17 },
    hole_5: { x: 92, y: 44 }, hole_6: { x: 108, y: 60 }, bev_cart: { x: 22, y: -12 },
    hole_7: { x: 163, y: 54 }, hole_8: { x: 119, y: 21 }, hole_9: { x: 95, y: 3 },
    hole_10: { x: -3, y: 26 }, hole_11: { x: -52, y: 38 }, hole_12: { x: -64, y: 68 }, hole_13: { x: -137, y: 58 }, hole_14: { x: -136, y: -2 }, hole_15: { x: -109, y: -45 }, hole_16: { x: -75, y: -23 }, hole_17: { x: -85, y: 25 }, hole_18: { x: -66, y: -2 },
    irrigation: { x: 0, y: 40 }, fleet: { x: -26, y: 6 }, pavilion: { x: 62, y: 69 },
    grounds: { x: 10, y: -33 },
  },
  keys: { ring: { x: 12.8, y: -1.2 }, spot: { x: 10.4, y: -1.6 } },
  snack: { ring: { x: 26, y: -15.4 }, spot: { x: 23, y: -17.2 } },
  halfway: { ring: { x: -121, y: 8.6 }, spot: { x: -125, y: 7.4 } },   // between 13 and 14
  rangeRing: { x: 47, y: -29.5 },
  snackShack: { x: 26, y: -12 },
  range: { x: 66, y: -37, w: 34, d: 18 },
  road: { y: -54, w: 5 },
  backNine: { sign: { x: -14, y: 24 } },
  late: { bar: { x: -44, y: -43.5 }, short_game: { x: -40, y: -1 }, irrigation: { x: -3.5, y: 42 }, halfway: { x: -121, y: 12 }, fleet: { x: -31, y: 6 }, pavilion: { x: 68, y: 71 },
    /* the tournament grounds: stands by the 18th green, the tower behind it, the fan gate and the tent south of the car park */
    grandstands: { x: -30, y: -18.5 }, tv_tower: { x: -33, y: -37 }, ropes: { x: 10, y: -38 }, hospitality: { x: 0, y: -43 } },
  waypoints: { toTee: [{ x: 9.5, y: -7 }, { x: 10, y: 9 }] },
  holes: [
    { ord: 1, par: 3, template: 'p3_short',  line: [{ x: 10, y: 14 }, { x: 14, y: 33 }] },
    { ord: 2, par: 4, template: 'p4_dogleg', line: [{ x: 20, y: 38 }, { x: 38, y: 52 }, { x: 36, y: 70 }] },
    { ord: 3, par: 3, template: 'p3_home',   line: [{ x: 48, y: 64 }, { x: 50, y: 42 }] },
    { ord: 4, par: 4, template: 'plot', line: [{ x: 40, y: 10 }, { x: 60, y: 22 }, { x: 80, y: 36 }] },
    { ord: 5, par: 3, template: 'plot', line: [{ x: 86, y: 42 }, { x: 94, y: 60 }] },
    { ord: 6, par: 5, template: 'plot', line: [{ x: 102, y: 66 }, { x: 130, y: 70 }, { x: 160, y: 66 }] },
    { ord: 7, par: 4, template: 'plot', line: [{ x: 156, y: 56 }, { x: 138, y: 42 }, { x: 118, y: 32 }] },
    { ord: 8, par: 3, template: 'plot', line: [{ x: 112, y: 26 }, { x: 96, y: 14 }] },
    { ord: 9, par: 4, template: 'plot', line: [{ x: 90, y: 8 }, { x: 64, y: -2 }, { x: 38, y: -6 }] },
    /* the back nine: from behind the clubhouse, out to the west shore, round the far field and home beside the parking lot */
    { ord: 10, par: 4, template: 'plot', line: [{ x: -8, y: 20 }, { x: -30, y: 28 }, { x: -52, y: 30 }] },
    { ord: 11, par: 3, template: 'plot', line: [{ x: -58, y: 36 }, { x: -62, y: 56 }] },
    { ord: 12, par: 5, template: 'plot', line: [{ x: -69, y: 63 }, { x: -97, y: 69 }, { x: -125, y: 62 }] },
    { ord: 13, par: 4, template: 'plot', line: [{ x: -131, y: 54 }, { x: -139, y: 32 }, { x: -134, y: 10 }] },
    { ord: 14, par: 4, template: 'plot', line: [{ x: -130, y: 2 }, { x: -126, y: -20 }, { x: -112, y: -37 }] },
    { ord: 15, par: 3, template: 'plot', line: [{ x: -104, y: -40 }, { x: -86, y: -33 }] },
    { ord: 16, par: 4, template: 'plot', line: [{ x: -81, y: -27 }, { x: -92, y: -8 }, { x: -86, y: 14 }] },
    { ord: 17, par: 3, template: 'plot', line: [{ x: -80, y: 20 }, { x: -64, y: 10 }] },
    { ord: 18, par: 4, template: 'plot', line: [{ x: -60, y: 2 }, { x: -48, y: -18 }, { x: -32, y: -28 }] }
  ],
  openAtStart: [1, 2, 3, 4, 5, 6],
  /* THE WALKS, by the same rules as map.js: no edge crosses a hole it does not start or end at, none passes through a
     building, and every tee and green can reach the gate. */
  paths: {
    nodes: { gate: { x: -13, y: -17.5 }, shop: { x: -4, y: -9 }, c1: { x: 9.5, y: -7 }, j1: { x: 10, y: 7 }, a: { x: 29, y: 6 }, b: { x: -3, y: 12 },
      e: { x: 2, y: 30 }, j2: { x: 21, y: -9 }, h: { x: 12, y: -17 },
      /* the front nine's side paths */
      x3: { x: 36, y: 26 }, n2: { x: 27, y: 62 }, e2: { x: 8, y: 50 }, m4: { x: 52, y: 5 }, s9: { x: 70, y: 8 }, s4: { x: 76, y: 18 }, s5: { x: 100, y: 50 }, s7: { x: 110, y: 38 }, s6: { x: 146, y: 56 },
      /* the back nine's */
      w0: { x: -22, y: 14 }, w1: { x: -40, y: 18 }, w2: { x: -44, y: 50 }, w3: { x: -20, y: 44 }, w4: { x: -116, y: 44 }, w5: { x: -96, y: 36 }, w6: { x: -72, y: 30 },
      w7: { x: -112, y: 6 }, w8: { x: -100, y: 22 }, w9: { x: -108, y: -24 }, w10: { x: -66, y: -30 }, w11: { x: -48, y: -34 }, w12: { x: -52, y: 12 }, p18: { x: -24, y: -22 } },
    edges: 'gate-shop shop-c1 c1-j1 j1-t1 g1-t2 g2-t3 g3-x3 x3-a a-j1 a-t4 j1-b b-t10 g4-t5 g5-t6 g6-t7 g7-t8 g8-t9 g9-j2 j2-shop j2-h h-shop ' +
      'g1-e e-b g2-n2 n2-e2 e2-e t4-m4 m4-s9 s9-s4 s4-g4 g5-s5 s5-s7 s7-t8 s7-g4 t7-s6 s6-s5 t9-s9 ' +
      'g10-t11 g11-t12 g12-t13 g13-t14 g14-t15 g15-t16 g16-t17 g17-t18 ' +
      'g10-w1 w1-w0 w0-b g11-w2 w2-w3 w3-e t13-w4 w4-w5 w5-w6 w6-t11 t14-w7 w7-w8 w8-w5 g14-w9 w9-w7 t16-w10 w10-w11 w11-g18 g16-w8 g17-w12 w12-w1 g18-p18 p18-gate'
  },
  obstacles: [
    { id: 'o7a', kind: 'tree', x: 147, y: 49, blocks: 'hole_7' }, { id: 'o7b', kind: 'boulder', x: 128, y: 37, blocks: 'hole_7' },
    { id: 'o8a', kind: 'brush', x: 104, y: 20, blocks: 'hole_8' },
    { id: 'o9a', kind: 'stump', x: 77, y: 3, blocks: 'hole_9' }, { id: 'o9b', kind: 'boulder', x: 51, y: -4, blocks: 'hole_9' },
    { id: 'or1', kind: 'brush', x: 66, y: -34, blocks: 'driving_range' },
    { id: 'r1', kind: 'stump', x: 22, y: 22 }, { id: 'r2', kind: 'boulder', x: 57, y: 57 }, { id: 'r3', kind: 'brush', x: 62, y: 36 },
    { id: 'r4', kind: 'tree', x: 70, y: 46 }, { id: 'r5', kind: 'stump', x: 113, y: 59 }, { id: 'r6', kind: 'boulder', x: 139, y: 61 }
  ],
  /* three layouts each for 4 to 6, keeping the tee, as at home */
  layouts: {
    4: {
      short:     { par: 3, line: [{ x: 40, y: 10 }, { x: 58, y: 20 }],
                   hazards: [{ type: 'bunker', x: 56.4, y: 23, r: 1.5 }, { type: 'bunker', x: 60.6, y: 17.4, r: 1.3 }] },
      classic:   { par: 4, line: [{ x: 40, y: 10 }, { x: 60, y: 22 }, { x: 80, y: 36 }],
                   hazards: [{ type: 'bunker', x: 58.4, y: 25.2, r: 1.8 }, { type: 'bunker', x: 81.6, y: 32.6, r: 1.5 }] },
      signature: { par: 4, line: [{ x: 40, y: 10 }, { x: 62, y: 16 }, { x: 78, y: 30 }],
                   hazards: [{ type: 'water', x: 70.6, y: 21, r: 2.5 }, { type: 'bunker', x: 76, y: 33.4, r: 1.4 }] }
    },
    5: {
      short:     { par: 3, line: [{ x: 86, y: 42 }, { x: 91, y: 56 }],
                   hazards: [{ type: 'bunker', x: 88.2, y: 57.2, r: 1.3 }] },
      classic:   { par: 3, line: [{ x: 86, y: 42 }, { x: 94, y: 60 }],
                   hazards: [{ type: 'bunker', x: 91, y: 61.6, r: 1.4 }, { type: 'bunker', x: 97, y: 58.4, r: 1.4 }] },
      signature: { par: 4, line: [{ x: 86, y: 42 }, { x: 79, y: 54 }, { x: 91, y: 63 }],
                   hazards: [{ type: 'water', x: 84, y: 60.4, r: 2.3 }, { type: 'bunker', x: 76.4, y: 51.6, r: 1.5 }, { type: 'bunker', x: 93.6, y: 65.4, r: 1.3 }] }
    },
    6: {
      short:     { par: 4, line: [{ x: 102, y: 66 }, { x: 124, y: 70 }, { x: 142, y: 68 }],
                   hazards: [{ type: 'bunker', x: 140.4, y: 71.2, r: 1.5 }] },
      classic:   { par: 5, line: [{ x: 102, y: 66 }, { x: 130, y: 70 }, { x: 160, y: 66 }],
                   hazards: [{ type: 'bunker', x: 129, y: 73.6, r: 1.8 }, { type: 'bunker', x: 157.4, y: 63, r: 1.5 }] },
      signature: { par: 5, line: [{ x: 102, y: 66 }, { x: 132, y: 66 }, { x: 160, y: 70 }],
                   hazards: [{ type: 'water', x: 146, y: 70.6, r: 2.6 }, { type: 'bunker', x: 162.6, y: 72.6, r: 1.4 }, { type: 'bunker', x: 130, y: 62.6, r: 1.5 }] }
    }
  },
  /* a links has few trees: a handful in the lee of the land, none on the shore */
  trees: [[-20, -30], [-64, -44], [-96, -50], [-140, -40], [-146, -8], [-118, 24], [-74, 44], [-34, 40], [-12, 54], [16, 60], [100, -4],
    [124, 12], [150, 2], [168, 28], [140, -24], [108, -36], [30, -44], [8, -40], [-106, -12], [-122, -46], [172, 44], [60, -14]]
};
