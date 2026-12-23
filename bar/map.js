/* Run The Pub: the room, in the sim's metres, built from the bar's layout.
 *
 * x runs west to east, y runs south to north (0 to 14). The camera sits
 * south and looks north. The bar runs north to south along the west side:
 * the bartender's lane behind it, the stools in front, the floor to the
 * east. The way between the lane and the floor is the flap at the south end
 * of the bar, which moves south with a longer bar. The street door is in the
 * south wall, which the camera looks through.
 *
 * buildMap(layout) is pure: the sim walks on it and the renderer draws it.
 * A layout is what the owner of the bar chose: a longer bar, a wider room,
 * the patio, a style for each surface, and the pieces placed on the floor's
 * 1 m grid and on the wall spots. canPlace() and canHang() are the rules for
 * placing, and canSpot() for the spots off the grid; the sim asks them before a 'place', 'hang' or 'stand' command, and so does
 * the page before it shows a ghost as green. */

export function defaultLayout() {
  return {
    barExt: 0, wide: 0, wide2: 0, patio: 0,
    /* the pub starts with four stools (the owner, 2026-12-10: "start with a few less barstools", six was "a little too
       hectic for the first night"). The fifth and sixth are bought, and a bar saved before this keeps its six (`upgradeBar`). */
    stool5: 0, stool6: 0,
    styles: { floor: 'oldwood', walls: 'brick', bartop: 'walnut', stools: 'red', neon: 'amber', lamps: 'green' },
    owned: [],
    /* the level of each piece you have upgraded (`config.js` `upgrade`): a piece not here is level 1 */
    lv: {},
    /* the pub came with a tired palm and the photo of your uncle on the back wall. It reads as a dive
       until you make it more: the crowd is tuned on that start */
    items: [{ uid: 1, id: 'plant', gx: 7, gy: 11, rot: 0 }, { uid: 2, id: 'uncle', wall: 'b', at: 7.5 }],
    nextUid: 3,
    name: 'The Corner Tap',
    /* you: what you wear behind the bar (the wardrobe in config.js) */
    me: { body: 'medium', skin: 's2', hair: 'short', hairColor: 'brown', face: 'clean', eyes: 'brown', glasses: 'none', shirt: 'white', bottom: 'trousers', shoes: 'trainers', apron: 'black' },
  };
}

const BASE_STOOLS = [11.6, 10.3, 9.0, 7.7], STOOL5 = 6.4, STOOL6 = 5.1, EXT_STOOLS = [3.8, 2.5];

const ONE = { w: 1, d: 1 };
export function cellsOf(def, it) {
  const cw = it.rot ? def.d : def.w, cd = it.rot ? def.w : def.d;
  return { x0: it.gx, y0: it.gy, cw, cd, cx: it.gx + cw / 2, cy: it.gy + cd / 2 };
}

/* where a piece on the floor stands, on the grid or in a spot. A spot is against the wall, so a shallow piece keeps its back to it.
   Null for what hangs, and for a spot this pub does not have (yet). */
export function placeOf(map, def, it) {
  if (it.gx != null) return cellsOf(def, it);
  const s = it.spot && map.spots.find(q => q.id === it.spot); if (!s) return null;
  const cy = s.id === 'door' ? s.y : 14 - def.d / 2;
  return { x0: s.x - def.w / 2, y0: cy - def.d / 2, cw: def.w, cd: def.d, cx: s.x, cy };
}

/* The seats a table makes, each with the spot the bartender serves it from. */
function itemSeats(def, it, uid, c) {
  const out = [];
  const add = (x, y, face, stand) => out.push({ x, y, face, stand: !!stand, kind: it.id, table: uid, mid: [c.cx, c.cy] });
  const flat = c.cw >= c.cd;
  if (it.id === 'table2') {
    if (flat) { add(c.x0 + 0.35, c.cy, 'e'); add(c.x0 + c.cw - 0.35, c.cy, 'w'); }
    else { add(c.cx, c.y0 + 0.35, 'n'); add(c.cx, c.y0 + c.cd - 0.35, 's'); }
  } else if (it.id === 'table4') {
    add(c.x0 + 0.3, c.cy, 'e'); add(c.x0 + c.cw - 0.3, c.cy, 'w'); add(c.cx, c.y0 + 0.3, 'n'); add(c.cx, c.y0 + c.cd - 0.3, 's');
  } else if (it.id === 'booth') {
    if (flat) { add(c.x0 + 0.35, c.y0 + 0.6, 'e'); add(c.x0 + 0.35, c.y0 + 1.4, 'e'); add(c.x0 + c.cw - 0.35, c.y0 + 0.6, 'w'); add(c.x0 + c.cw - 0.35, c.y0 + 1.4, 'w'); }
    else { add(c.x0 + 0.6, c.y0 + 0.35, 'n'); add(c.x0 + 1.4, c.y0 + 0.35, 'n'); add(c.x0 + 0.6, c.y0 + c.cd - 0.35, 's'); add(c.x0 + 1.4, c.y0 + c.cd - 0.35, 's'); }
  } else if (it.id === 'sofa') {
    add(c.cx - 0.45, c.cy + 0.55, 's'); add(c.cx + 0.45, c.cy + 0.55, 's');
  } else if (it.id === 'hightop' || it.id === 'barrel') {
    add(c.x0 + 0.15, c.cy, 'e', true); add(c.x0 + 0.85, c.cy, 'w', true);
  } else if (it.id === 'picnic') {
    for (const k of [0.4, 1.0, 1.6]) { add(c.x0 + k, c.y0 + 0.25, 'n'); add(c.x0 + k, c.y0 + c.cd - 0.25, 's'); }
  }
  /* one serve spot per table: just south of it, or north when it sits on the grid's bottom row */
  const sy = c.y0 - 0.35 >= 1.0 ? c.y0 - 0.35 : c.y0 + c.cd + 0.35;
  for (const s of out) s.serve = [c.cx, sy];
  return out;
}

export function buildMap(layout) {
  const L = layout || defaultLayout();
  const W = 8 + (L.wide ? 4 : 0) + (L.wide && L.wide2 ? 4 : 0);   // the inside of the east wall: 8 to start, 4 more for each wall knocked out
  const patio = !!(L.wide && L.patio);
  const counter = { x0: 2.1, x1: 2.9, y0: L.barExt ? 1.9 : 3.0, y1: 12.6 };
  const stools = BASE_STOOLS.slice();
  if (L.stool5) stools.push(STOOL5);
  if (L.stool5 && L.stool6) stools.push(STOOL6);
  if (L.barExt) stools.push(...EXT_STOOLS);
  /* THE CORNER AND THE BACK WALL (the owner, 2026-12-22: "I like having a main item in the corner and maybe a couple spots on the
     back wall"). Each holds one big piece. The corner is the far one, so it moves out with the wall. A wall knocked out opens
     one more, and the shop next door two more, so the biggest pub stands all four. */
  const spots = [{ id: 'corner', x: W - 1, name: 'The corner' }];
  if (L.wide) spots.push({ id: 'back1', x: 8.85, name: 'By the jukebox' });
  if (L.wide && L.wide2) spots.push({ id: 'back2', x: 10.9, name: 'Middle of the wall' }, { id: 'back3', x: 12.95, name: 'By the corner' });
  spots.push({ id: 'door', x: W > 8 ? 7.9 : 7.55, y: 0.5, name: 'By the door' });
  /* in the smallest pub the corner is where the jukebox stands: it moves along under the TV when something takes the corner */
  const jukeX = !L.wide && (L.items || []).some(o => o.spot === 'corner') ? 5 : 7;
  const map = {
    spots,
    w: W, h: 14, wide: !!L.wide, patio, barExt: !!L.barExt,
    counter,
    lane: { x0: 0.85, x1: 2.0, y0: counter.y0, y1: 13.2 },
    room: { x0: 0.85, x1: patio ? W + 4.4 : W - 0.4, y0: 0.8, y1: 13.4 },
    /* the corners of the walk between the zones, in order: lane, south of the bar, the floor, the patio */
    flap: [[1.45, counter.y0 - 0.65], [3.3, counter.y0 - 0.65], [W + 0.2, 8.0]],
    patioBox: patio ? { x0: W + 0.6, x1: W + 4.4, y0: 3.6, y1: 13.4 } : null,
    door: [5.6, -0.6], doorIn: [5.6, 1.0],
    rideSpot: [[6.6, 1.5], [7.2, 1.5], [4.6, 1.5], [6.6, 0.95], [7.2, 0.95], [4.6, 0.95]],
    stations: {
      ice:   { x: 1.2, y: 12.2, label: 'Ice' },
      /* the glass washer under the bar: empties in, a clean rack out (config `glasses`) */
      wash:  { x: 1.2, y: 11.55, label: 'Glass washer' },
      tap0:  { x: 1.2, y: 10.9, label: 'Lager tap', drink: 'lager' },
      tap1:  { x: 1.2, y: 10.0, label: 'Amber tap', drink: 'amber' },
      tap2:  { x: 1.2, y: 9.1, label: 'Dark tap', drink: 'dark', needs: 'tap3' },
      shot:  { x: 1.2, y: 7.7, label: 'Shots', drink: 'shot' },
      mix0:  { x: 1.2, y: 6.95, label: 'Rum and Cola', drink: 'rumcoke', needs: 'mixers' },
      mix1:  { x: 1.2, y: 6.95, label: 'Vodka Soda', drink: 'vodsoda', needs: 'mixers' },
      pass:  { x: 1.2, y: 13.0, label: 'Kitchen', needs: 'kitchen' },
      /* the cocktail station between the taps and the well, the top shelf and the wine fridge down the lane */
      ck0:    { x: 1.2, y: 8.4, label: 'Old Fashioned', drink: 'oldfash', needs: 'cocktails' },
      ck1:    { x: 1.2, y: 8.4, label: 'Martini', drink: 'martini', needs: 'cocktails' },
      sink:  { x: 1.2, y: 6.2, label: 'Water', drink: 'water' },
      rocks0: { x: 1.2, y: 5.3, label: 'Bourbon', drink: 'bourbon', needs: 'shelf' },
      rocks1: { x: 1.2, y: 5.3, label: 'Scotch', drink: 'scotch', needs: 'shelf' },
      phone: { x: 1.2, y: 4.4, label: 'Phone' },
      wine0:  { x: 1.2, y: 3.6, label: 'House Red', drink: 'housered', needs: 'wine' },
      wine1:  { x: 1.2, y: 3.6, label: 'House White', drink: 'housewhite', needs: 'wine' },
      sign:  { x: 4.4, y: 1.1, label: 'Sign' },
    },
    stools, stoolX: 3.45, serveX: 1.85,
    pads: { tap3: { x: 1.4, y: 9.1 }, jukebox: { x: jukeX, y: 12.7 }, tv: { x: 5.0, y: 12.7 }, mixers: { x: 1.4, y: 6.95 }, kitchen: { x: 1.4, y: 12.95 },
      shelf: { x: 1.4, y: 5.3 }, wine: { x: 1.4, y: 3.6 }, cocktails: { x: 1.4, y: 8.4 }, boards: { x: 1.4, y: 12.95 }, glassware: { x: 1.4, y: 11.55 },
      tray4: { x: 1.4, y: 7.7 }, tray5: { x: 1.4, y: 7.7 }, tray6: { x: 1.4, y: 7.7 } },
    /* the floor grid: cells are 1 m, (gx, gy) is a cell's south west corner */
    grid: [{ gx0: 4, gx1: W, gy0: 2, gy1: 12 }].concat(patio ? [{ gx0: W + 1, gx1: W + 4, gy0: 4, gy1: 13, patio: true }] : []),
    reserved: ['5,2'],                         // the way in from the door
    wallSlots: [],
    seats: [],
  };
  /* THE MENU: what each line pours, when the bar has changed it from what it started with */
  if (L.menu) for (const id in L.menu) if (map.stations[id] && map.stations[id].drink && L.menu[id]) map.stations[id].drink = L.menu[id];
  for (let x = 6.5; x < W; x += 1) map.wallSlots.push({ wall: 'b', at: x });
  for (let y = 3; y <= 12.5; y += 1.25) if (!(patio && y > 6 && y < 10)) map.wallSlots.push({ wall: 'e', at: y });
  for (const y of stools) map.seats.push({ x: map.stoolX, y, face: 'w', stand: false, kind: 'stool', table: 0, serve: [map.serveX, y] });
  return map;
}

/* The seats a layout gives: the stools, then every table's. Needs the item catalog. */
export function seatsOf(map, layout, items) {
  const out = map.seats.slice();
  for (const it of layout.items) { const def = items[it.id]; const c = def && def.seats ? placeOf(map, def, it) : null; if (c) out.push(...itemSeats(def, it, it.uid, c)); }
  return out;
}

function regionOf(map, gx, gy) { for (const g of map.grid) if (gx >= g.gx0 && gx < g.gx1 && gy >= g.gy0 && gy < g.gy1) return g; return null; }

/* May this floor piece go here? null when it may, else the reason in a few words. */
export function canPlace(map, layout, cfg, id, gx, gy, rot, skipUid) {
  const def = cfg.items[id];
  if (!def || def.cat === 'wall' || def.spot) return 'Not a floor piece.';
  const c = cellsOf(def, { gx, gy, rot });
  const first = regionOf(map, gx, gy);
  if (!first) return 'Off the floor.';
  if (def.patio && !first.patio) return 'Patio only.';
  for (let x = gx; x < gx + c.cw; x++) for (let y = gy; y < gy + c.cd; y++) {
    const g = regionOf(map, x, y);
    if (g !== first) return 'Off the floor.';
    if (map.reserved.includes(x + ',' + y)) return 'Keep the door clear.';
  }
  for (const o of layout.items) {
    if (o.uid === skipUid || o.gx == null) continue;
    /* a piece this page does not know (bought on a newer one) keeps at least the cell it stands on */
    const oc = cellsOf(cfg.items[o.id] || ONE, o);
    if (gx < oc.x0 + oc.cw && gx + c.cw > oc.x0 && gy < oc.y0 + oc.cd && gy + c.cd > oc.y0) return 'Something is there.';
  }
  if (def.wall && !(gx + c.cw >= first.gx1 || gy + c.cd >= first.gy1 || gx <= first.gx0 && first.patio)) return 'Put it against a wall.';
  return null;
}
export function canHang(map, layout, cfg, id, wall, at, skipUid) {
  const def = cfg.items[id];
  if (!def || def.cat !== 'wall') return 'Not a wall piece.';
  if (!map.wallSlots.some(s => s.wall === wall && s.at === at)) return 'No wall there.';
  if (layout.items.some(o => o.uid !== skipUid && o.wall === wall && o.at === at)) return 'Something hangs there.';
  if (wall === 'b' && layout.items.some(o => covers(map, cfg.items[o.id], o.spot, at))) return 'Something tall stands there.';
  return null;
}
/* does this piece, in this spot, stand in front of that place on the back wall? */
export function covers(map, def, spot, at) { const s = def && def.tall && map.spots.find(q => q.id === spot); return !!s && Math.abs(s.x - at) < def.w / 2 + 0.1; }
/* May this piece stand in this spot? null when it may. What is there already does not matter: the sim makes room. */
export function canSpot(map, cfg, id, spot) {
  const def = cfg.items[id], s = map.spots.find(q => q.id === spot);
  if (!def || !def.spot) return 'Not for a spot.';
  if (!s) return 'No spot there.';
  return (s.id === 'door') === (def.spot === 'door') ? null : 'Not in that spot.';
}
/* what is on the wall behind a tall piece, and the free places it can move along to: [[item, wall, at]], or null when the walls
   are full. The nearest place first, on the same wall if there is one. */
export function shuffleWall(map, layout, cfg, def, spot) {
  const out = [], taken = new Set(layout.items.filter(o => o.wall).map(o => o.wall + o.at)), shut = (w, at) => w === 'b' && (covers(map, def, spot, at) || layout.items.some(o => o.spot !== spot && covers(map, cfg.items[o.id], o.spot, at)));
  for (const o of layout.items) {
    if (o.wall !== 'b' || !covers(map, def, spot, o.at)) continue;
    let best = null;
    for (const s of map.wallSlots) { if (taken.has(s.wall + s.at) || shut(s.wall, s.at)) continue; const d = s.wall === 'b' ? Math.abs(s.at - o.at) : 100 + (13 - s.at); if (!best || d < best.d) best = { s, d }; }
    if (!best) return null;
    taken.add(best.s.wall + best.s.at); out.push([o, best.s.wall, best.s.at]);
  }
  return out;
}
export function vibeOf(layout, cfg) {
  let v = 0;
  for (const k in layout.styles) { const s = cfg.styles[k] && cfg.styles[k][layout.styles[k]]; if (s) v += s.vibe; }
  for (const it of layout.items) { const d = cfg.items[it.id]; if (d) v += d.vibe; }
  return v;
}

export const MAP = Object.freeze(buildMap(defaultLayout()));
