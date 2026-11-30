/* Run The Bar: the room, in the sim's metres.
 *
 * x runs west to east (0 to 8), y runs south to north (0 to 14). The camera
 * sits south and looks north, so a phone held upright sees the whole room.
 * The bar runs north to south along the west side: the bartender's lane
 * behind it, the stools in front, the floor to the east. The way between the
 * lane and the floor is the flap at the south end of the bar.
 *
 * Drawing only reads this; the sim walks on it. */
export const MAP = Object.freeze({
  w: 8, h: 14,
  /* the counter, a box the player walks around */
  counter: { x0: 2.1, x1: 2.9, y0: 3.0, y1: 12.6 },
  lane: { x0: 0.85, x1: 2.0, y0: 3.0, y1: 12.9 },
  room: { x0: 0.85, x1: 7.6, y0: 0.8, y1: 13.2 },
  /* the two corners of the walk from the lane to the floor */
  flap: [[1.45, 2.3], [3.3, 2.3]],
  door: [7.75, 2.2],
  rideSpot: [[6.9, 2.9], [6.4, 1.9], [5.9, 2.9], [5.4, 1.9], [4.9, 2.9], [4.4, 1.9]],
  /* where the bartender stands to use each station (behind the bar, by the back bar) */
  stations: {
    ice:   { x: 1.2, y: 12.2, label: 'Ice' },
    tap0:  { x: 1.2, y: 10.9, label: 'Lager tap', drink: 'lager' },
    tap1:  { x: 1.2, y: 10.0, label: 'Amber tap', drink: 'amber' },
    tap2:  { x: 1.2, y: 9.1, label: 'Dark tap', drink: 'dark', needs: 'tap3' },
    shot:  { x: 1.2, y: 7.7, label: 'Shots', drink: 'shot' },
    sink:  { x: 1.2, y: 6.2, label: 'Water', drink: 'water' },
    phone: { x: 1.2, y: 4.4, label: 'Phone' },
    sign:  { x: 7.1, y: 3.6, label: 'Sign' },
  },
  /* six stools; the bartender serves from the lane at the stool's y */
  stools: [11.6, 10.3, 9.0, 7.7, 6.4, 5.1],
  stoolX: 3.45,
  serveX: 1.85,
  /* after hours: one pad a place */
  pads: {
    tap3:    { x: 1.4, y: 9.1 },
    jukebox: { x: 6.6, y: 11.6 },
    tv:      { x: 5.2, y: 12.4 },
  },
});
