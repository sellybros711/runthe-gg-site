/* Run The Course: the property, laid out for all 18 holes from the first day.
 *
 * World units: x east, y north, 1 unit = CONFIG.shot.yardsPerUnit yards.
 * Holes 1 to 6 are open (the owner, 2026-11-30: start with six). Holes 7 to 18 sit in their final places as locked
 * plots (the owner, 2026-11-30: "Map should have all 18 holes with most locked
 * to start"). The front nine loops north and west and comes home east of the
 * clubhouse; the back nine starts by the snack shack, loops through the east
 * field and finishes south of the clubhouse. The road runs along the south edge. Nothing here moves when a
 * later phase opens more of it: the route graph, the camera bounds and the
 * cart paths already cover the whole site.
 *
 * A hole's `line` is its ideal line: tee, any landing nodes, green. */
import { LINKS } from './links.js?v=7';

export const MAP = {
  land: 'home',
  draw: { greenR: 3, fairwayHalf: 2.6, teeR: 1.3 },   // how big the turf is drawn; mowing uses greenR
  bounds: { x0: -72, x1: 196, y0: -58, y1: 86 },
  start: { x: 3, y: -9 },
  gate: { x: -13, y: -17.5 },                 // where golfers walk in: the top of the parking lot
  parking: { x: -14, y: -22.5, w: 16, d: 9 },
  entrance: { x: -14, y: -50 },               // where the drive leaves the road, straight up to the parking lot
  puttingGreen: { x: 25, y: 12.5, r: 4.2 },
  gardens: { x: 0, y: 8.5 },
  clubhouse: { x: 0, y: 0, w: 12, d: 8, h: 4 },
  /* WALLS (the owner, 2026-12-06: "a group just walked through the clubhouse walls"). The buildings a walk goes round:
     a straight walk that would pass through one takes the paths instead (sim.js crossesWall). */
  walls: [{ x: 0, y: 0, w: 12, d: 8 }, { x: -13, y: 8, w: 5, d: 4 }],   // the clubhouse and the shed, as they stand above and below
  /* THE PRO SHOP'S RACKS, out in front while somebody runs the shop, each from a level of it. crew.js draws them and the player walks round them (sim.js racksOut) */
  racks: [{ kind: 'table', x: -2.9, y: -7.55, w: 1.7, d: 0.66, level: 1 }, { kind: 'rail', x: -0.8, y: -7.55, w: 1.7, d: 0.66, level: 1 }, { kind: 'stand', x: -4.95, y: -7.55, w: 1.5, d: 0.66, level: 5 }],
  counter: { x: 3, y: -6.4 },                 // the ring the player stands in
  queue: { x: 3, y: -10.5, dx: -2.4, dy: 0 },   // groups line up from here
  shopExit: { x: -4, y: -9 },
  shed: { x: -13, y: 8, w: 5, d: 4, h: 3 },
  mowerPark: { x: -12, y: 3 },
  cartPark: { x: 10, y: -10 },
  mowerHome: { x: 6.5, y: -13.5 },            // where the goal line parks the mower by the shop, off every walking line
  teeRing: { x: 6.6, y: 14 },                 // the ring beside tee 1
  teeRing2: { x: -11.5, y: 16.5 },            // the ring beside tee 4, the second starting tee of a public course
  teeRing10: { x: 38.5, y: -13 },            // the ring beside tee 10, the second starting tee once all eighteen are open
  teeWait: { dx: 2.6, dy: -2.2 },             // where a waiting group stands, off the tee
  pads: {
    cart_barn: { x: 17, y: -6 },
    putting_green: { x: 25, y: 5.5 },
    snack_shack: { x: 31.5, y: -16.5 },
    driving_range: { x: -24, y: -31 },
    hole_4: { x: -3, y: 25 }, hole_5: { x: -63, y: 34 }, hole_6: { x: -44, y: 61 }, bev_cart: { x: 22, y: -12 },
    bar: { x: 22, y: -38 }, short_game: { x: -34, y: -2 }, irrigation: { x: 38, y: 29 }, halfway: { x: 166.5, y: 5.6 }, fleet: { x: -26, y: 9 }, pavilion: { x: -48, y: 6 },
    grandstands: { x: 24.5, y: -27.5 }, tv_tower: { x: 30, y: -41 }, ropes: { x: 10, y: -33 }, hospitality: { x: 0, y: -37 }
  },
  /* one pad a place (CONFIG.economy.places), beside the place itself */
  places: {
    clubhouse: { x: -12.5, y: -3 }, shop: { x: 10, y: 1.5 }, starter: { x: 3, y: 19.5 }, shed: { x: -19, y: 3 },
    parking: { x: 1.5, y: -22.5 }, gardens: { x: -7, y: 9.5 }, hole_1: { x: 15, y: 30 }, hole_2: { x: 63, y: 45.5 }, hole_3: { x: 35, y: 12.5 },
    cart_barn: { x: 17, y: -6 }, practice: { x: 25, y: 5.5 }, food: { x: 31.5, y: -16.5 }, hole_4: { x: -3, y: 25 },
    hole_5: { x: -63, y: 34 }, hole_6: { x: -44, y: 61 }, bev_cart: { x: 22, y: -12 },
    hole_7: { x: 16, y: 57 }, hole_8: { x: 75, y: 53 }, hole_9: { x: 88, y: 28 },
    hole_10: { x: 37.5, y: -21 }, hole_11: { x: 86, y: -17 }, hole_12: { x: 117, y: -6.5 }, hole_13: { x: 125.5, y: 63 }, hole_14: { x: 183, y: 54.5 }, hole_15: { x: 182.5, y: 0.5 }, hole_16: { x: 161, y: -24.5 }, hole_17: { x: 107.5, y: -29.5 }, hole_18: { x: 81.5, y: -38.5 },
    irrigation: { x: 38, y: 29 }, fleet: { x: -26, y: 9 }, pavilion: { x: -48, y: 6 },
    grounds: { x: 10, y: -33 },
  },
  /* the hands-on stations: the ring you stand in, and where the group stands */
  keys: { ring: { x: 12.8, y: -1.2 }, spot: { x: 10.4, y: -1.6 } },
  snack: { ring: { x: 26, y: -15.4 }, spot: { x: 23, y: -17.2 } },
  halfway: { ring: { x: 166.5, y: 5.6 }, spot: { x: 170, y: 5 } },   // between 14 and 15 (config economy.halfway)
  rangeRing: { x: -28, y: -13.5 },
  snackShack: { x: 26, y: -12 },              // at the turn, between 9 and 10
  range: { x: -47, y: -21, w: 34, d: 18 },
  road: { y: -54, w: 5 },                     // east to west along the south edge
  backNine: { sign: { x: 47, y: -9.5 } },
  /* where each late build stands, beside its pad: the 19th Hole by the 18th green, the Halfway House between the 14th green and the 15th tee */
  late: { bar: { x: 22, y: -43.5 }, short_game: { x: -40, y: -1 }, irrigation: { x: 41.5, y: 31 }, halfway: { x: 166.5, y: 9 }, fleet: { x: -31, y: 9 }, pavilion: { x: -48, y: 12 },
    /* the tournament grounds: stands by the 18th green, the tower behind it, the fan gate and the tent south of the car park */
    grandstands: { x: 30, y: -25.5 }, tv_tower: { x: 36, y: -43.5 }, ropes: { x: 10, y: -38 }, hospitality: { x: 0, y: -43 } },     // by the 10th tee: when the back nine opens
  waypoints: { toTee: [{ x: 9.5, y: -7 }, { x: 10, y: 9 }] },
  holes: [
    { ord: 1, par: 3, template: 'p3_short',  line: [{ x: 10, y: 14 }, { x: 10, y: 33 }] },
    { ord: 2, par: 4, template: 'p4_dogleg', line: [{ x: 16, y: 38 }, { x: 40, y: 45 }, { x: 60, y: 40 }] },
    { ord: 3, par: 3, template: 'p3_home',   line: [{ x: 58, y: 31 }, { x: 40, y: 16 }] },
    { ord: 4, par: 4, template: 'plot', line: [{ x: -8, y: 20 }, { x: -30, y: 28 }, { x: -52, y: 30 }] },
    { ord: 5, par: 3, template: 'plot', line: [{ x: -57, y: 37 }, { x: -57, y: 58 }] },
    { ord: 6, par: 5, template: 'plot', line: [{ x: -50, y: 65 }, { x: -20, y: 72 }, { x: 14, y: 67 }] },
    { ord: 7, par: 4, template: 'plot', line: [{ x: 21, y: 61 }, { x: 44, y: 66 }, { x: 66, y: 62 }] },
    { ord: 8, par: 3, template: 'plot', line: [{ x: 72, y: 56 }, { x: 85, y: 40 }] },
    { ord: 9, par: 4, template: 'plot', line: [{ x: 84, y: 31 }, { x: 62, y: 10 }, { x: 34, y: -4 }] },
    /* the back nine: from the 10th tee by the snack shack, a loop through the east field, home south of the clubhouse */
    { ord: 10, par: 4, template: 'plot', line: [{ x: 42, y: -16 }, { x: 62, y: -22 }, { x: 84, y: -24 }] },
    { ord: 11, par: 3, template: 'plot', line: [{ x: 92, y: -20 }, { x: 108, y: -8 }] },
    { ord: 12, par: 5, template: 'plot', line: [{ x: 112, y: -2 }, { x: 118, y: 24 }, { x: 124, y: 52 }] },
    { ord: 13, par: 4, template: 'plot', line: [{ x: 130, y: 58 }, { x: 152, y: 64 }, { x: 172, y: 58 }] },
    { ord: 14, par: 4, template: 'plot', line: [{ x: 178, y: 50 }, { x: 184, y: 30 }, { x: 182, y: 8 }] },
    { ord: 15, par: 3, template: 'plot', line: [{ x: 176, y: 2 }, { x: 162, y: -14 }] },
    { ord: 16, par: 4, template: 'plot', line: [{ x: 156, y: -20 }, { x: 136, y: -28 }, { x: 114, y: -30 }] },
    { ord: 17, par: 3, template: 'plot', line: [{ x: 106, y: -36 }, { x: 88, y: -40 }] },
    { ord: 18, par: 4, template: 'plot', line: [{ x: 78, y: -44 }, { x: 54, y: -42 }, { x: 32, y: -33 }] }
  ],
  openAtStart: [1, 2, 3, 4, 5, 6],
  /* THE WALKS (the owner, 2026-11-30: "cart paths don't go over courses and players don't need to walk across a hole
     to get to another"). Every walk a group takes (green to the next tee, off to the gate, to the snack shack) follows
     this network, and the cart paths are drawn along it. gN is hole N's green and tN where a group waits at its tee,
     both from the hole as built; the rest are junctions placed to go round the holes (green 3 to tee 4 goes behind
     tee 1; green 6 back to tee 1 goes down the west side of hole 1). A test holds that no edge crosses another hole. */
  paths: {
    nodes: { gate: { x: -13, y: -17.5 }, shop: { x: -4, y: -9 }, c1: { x: 9.5, y: -7 }, j1: { x: 10, y: 7 }, a: { x: 29, y: 6 }, b: { x: -3, y: 12 },
      c: { x: 2, y: 62 }, d: { x: 0, y: 45 }, e: { x: -1, y: 28 }, j2: { x: 21, y: -9 }, f: { x: 20, y: -26 }, h: { x: 12, y: -17 },
      /* side paths in the rough beside holes 3 to 9, so every tee and green has a way back that is not a fairway */
      s3: { x: 52, y: 12 }, s4a: { x: -28, y: 14 }, s4b: { x: -48, y: 20 }, s5: { x: -50.5, y: 50 }, s6: { x: -20, y: 63 }, s7: { x: 46, y: 54 }, s7b: { x: 64, y: 55 }, s8: { x: 84, y: 52 }, s9a: { x: 80, y: 18 }, s9b: { x: 60, y: 2 }, s9c: { x: 33, y: -9 },
      /* side paths for the back nine (2026-12-01): every tee and green there has a way home that is not a fairway */
      x1: { x: 97, y: 4 }, x2: { x: 145, y: 22 }, x3: { x: 128, y: -14 }, x4: { x: 100, y: -50 }, x5: { x: 160, y: 45 }, x6: { x: 104, y: -22 }, x7: { x: 174, y: -10.5 }, x8: { x: 155, y: -12 } },
    edges: 'gate-shop shop-c1 c1-j1 j1-t1 g1-t2 g2-t3 g3-a a-j1 j1-b b-t4 g4-t5 g5-t6 g6-t7 g6-c c-d d-e e-b g7-t8 g8-t9 g9-t10 g9-j2 j2-shop ' +
      't3-s3 s3-a g4-s4b s4b-s4a s4a-b t5-s5 s5-t6 t6-s6 s6-c g1-e g7-s7b s7b-s7 s7-t7 g8-s8 s8-t8 t9-s9a s9a-s9b s9b-s9c s9c-j2 ' +
      'g10-t11 g11-t12 g12-t13 g13-t14 g14-t15 g15-t16 g16-t17 g17-t18 g18-f f-h h-shop ' +
      'x6-t11 x7-g15 x7-t15 x6-g16 x6-g11 x4-t17 x4-g17 x1-g11 x3-t12 x5-g13 x2-x5 x5-t13 x3-x8 x8-t16 x2-g14 x1-s9a'
  },
  /* NATURAL OBSTACLES (the owner, 2026-11-30): pay to clear. `blocks` names the pad that cannot be built until it is
     gone; the rest stand in the rough of the open holes. CONFIG.economy.obstacles has their prices. */
  obstacles: [
    { id: 'o7a', kind: 'tree', x: 33, y: 63.5, blocks: 'hole_7' }, { id: 'o7b', kind: 'boulder', x: 55, y: 63, blocks: 'hole_7' },
    { id: 'o8a', kind: 'brush', x: 79, y: 48, blocks: 'hole_8' },
    { id: 'o9a', kind: 'stump', x: 72, y: 19, blocks: 'hole_9' }, { id: 'o9b', kind: 'boulder', x: 48, y: 3.5, blocks: 'hole_9' },
    { id: 'or1', kind: 'brush', x: -50, y: -20, blocks: 'driving_range' },
    { id: 'r1', kind: 'stump', x: 17, y: 24 }, { id: 'r2', kind: 'boulder', x: 46, y: 52 }, { id: 'r3', kind: 'brush', x: 52, y: 20 },
    { id: 'r4', kind: 'tree', x: -21, y: 34 }, { id: 'r5', kind: 'stump', x: -48, y: 47 }, { id: 'r6', kind: 'boulder', x: -6, y: 77 }
  ],
  /* THE LAYOUTS. Holes 4 to 6 are built to one of three layouts. They open on `classic`, and one can be
     rebuilt to another after hours (the owner, 2026-11-30).
     Each keeps the hole's tee and finds its own green. `classic` is the line in `holes` above, and
     the one a hole gets if it was bought before there was a choice. Hazards are in world units:
     a bunker slows the next shot, water costs a stroke (shot.js). What each layout pays and how it
     looks to a review is in CONFIG.economy.layouts. */
  layouts: {
    4: {
      short:     { par: 3, line: [{ x: -8, y: 20 }, { x: -27, y: 25 }],
                   hazards: [{ type: 'bunker', x: -25, y: 21.6, r: 1.5 }, { type: 'bunker', x: -29.6, y: 28, r: 1.3 }] },
      classic:   { par: 4, line: [{ x: -8, y: 20 }, { x: -30, y: 28 }, { x: -52, y: 30 }],
                   hazards: [{ type: 'bunker', x: -31, y: 31.6, r: 1.8 }, { type: 'bunker', x: -50, y: 27, r: 1.5 }] },
      signature: { par: 4, line: [{ x: -8, y: 20 }, { x: -29, y: 21 }, { x: -46, y: 30 }],
                   hazards: [{ type: 'water', x: -38, y: 26.4, r: 2.5 }, { type: 'bunker', x: -48.6, y: 32.6, r: 1.4 }] }
    },
    5: {
      short:     { par: 3, line: [{ x: -57, y: 37 }, { x: -58, y: 52 }],
                   hazards: [{ type: 'bunker', x: -60.4, y: 50.4, r: 1.3 }] },
      classic:   { par: 3, line: [{ x: -57, y: 37 }, { x: -57, y: 58 }],
                   hazards: [{ type: 'bunker', x: -59.8, y: 57, r: 1.4 }, { type: 'bunker', x: -54.2, y: 59, r: 1.4 }] },
      signature: { par: 4, line: [{ x: -57, y: 37 }, { x: -68, y: 52 }, { x: -60, y: 66 }],
                   hazards: [{ type: 'water', x: -63.4, y: 59.6, r: 2.3 }, { type: 'bunker', x: -66, y: 55.4, r: 1.5 }, { type: 'bunker', x: -57.4, y: 67.6, r: 1.3 }] }
    },
    6: {
      short:     { par: 4, line: [{ x: -50, y: 65 }, { x: -28, y: 70 }, { x: -10, y: 68 }],
                   hazards: [{ type: 'bunker', x: -12, y: 71.2, r: 1.5 }] },
      classic:   { par: 5, line: [{ x: -50, y: 65 }, { x: -20, y: 72 }, { x: 14, y: 67 }],
                   hazards: [{ type: 'bunker', x: -21, y: 75.6, r: 1.8 }, { type: 'bunker', x: 11.4, y: 64, r: 1.5 }] },
      signature: { par: 5, line: [{ x: -50, y: 65 }, { x: -22, y: 68 }, { x: 10, y: 70 }],
                   hazards: [{ type: 'water', x: -5, y: 69, r: 2.6 }, { type: 'bunker', x: 12.6, y: 73, r: 1.4 }, { type: 'bunker', x: -24, y: 64.6, r: 1.5 }] }
    }
  },
  trees: [[-20, 12], [-26, 4], [24, 22], [28, 30], [48, 28], [50, 52], [30, 52], [66, 48], [70, 24], [-18, 34],
    [-36, 16], [-40, 40], [-66, 48], [-30, 60], [0, 78], [36, 76], [78, 66], [92, 50], [94, 20], [70, 2],
    [50, -7], [20, -22], [-10, -26], [-62, 10], [-64, -8], [86, -10], [4, 50], [-4, 40], [20, 20], [90, 76],
    [140, 40], [160, 36], [148, 14], [128, 4], [100, 12], [124, -14], [170, -34], [146, -44], [98, -48], [66, -32], [104, -24], [132, 70], [188, 72], [160, -2], [192, -20], [118, 74], [150, 78]]
};

/* THE PROPERTIES (the owner, 2026-12-07: a second club on a new property). A course says which land it is on
   (`course.land`); the sim, the page and the server all read the map through `landOf`, so they agree. A map carries
   the whole list, so code handed one map can reach the other (sim.js landMap). */
export const LANDS = { home: MAP, links: LINKS };
MAP.lands = LANDS; LINKS.lands = LANDS;
export const landOf = id => LANDS[id] || MAP;
