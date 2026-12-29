/* Run The Pub: the room, in the sim's metres, built from the bar's layout.
 *
 * x runs west to east, y runs south to north (0 to 14). (WHY.md) */

export function defaultLayout() {
  return {
    barExt: 0, wide: 0, wide2: 0, patio: 0,
    /* the pub starts with four stools (the owner, 2026-12-10: "start with a few less barstools", six was "a little too
       hectic for the first night"). (WHY.md) */
    stool5: 0, stool6: 0,
    styles: { floor: 'oldwood', walls: 'brick', bartop: 'walnut', stools: 'red', neon: 'amber', lamps: 'green' },
    owned: [],
    /* the level of each piece you have upgraded (`config.js` `upgrade`): a piece not here is level 1 */
    lv: {},
    /* the pub came with a tired palm and the photo of your uncle on the back wall. (WHY.md) */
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

/* where a piece on the floor stands, on the grid or in a spot. (WHY.md) */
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
     back wall"). (WHY.md) */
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

/* AN ORIGINAL ON ITS LINE (`layout.house`), over what the line pours (WHY.md) */
export function houseOf(cfg, L) {
  const out = {}, H = L.house || {};
  let n = 0;
  for (const id in cfg.menu.lines) { if (n >= cfg.originals.menu) break; const d = H[id], D = d && cfg.drinks[d]; if (D && D.own && D.line === cfg.menu.lines[id] && !Object.values(out).includes(d)) { out[id] = d; n++; } }
  return out;
}
export function layHouse(map, cfg, L) {
  /* what each line pours to start with, and what opens it, are the rules' own */
  for (const l in cfg.menu.lines) { const s = map.stations[l]; if (!s) continue; s.needs = cfg.menu.needs[l] || undefined; if (!(L.menu && L.menu[l])) s.drink = cfg.menu.start[l]; }
  const H = houseOf(cfg, L); for (const id in H) map.stations[id].drink = H[id]; return map; }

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
    if (map.reserved.includes(x + ',' + y)) return 'Don\'t block the door.';
  }
  for (const o of layout.items) {
    if (o.uid === skipUid || o.gx == null) continue;
    /* a piece this page does not know (bought on a newer one) keeps at least the cell it stands on */
    const oc = cellsOf(cfg.items[o.id] || ONE, o);
    if (gx < oc.x0 + oc.cw && gx + c.cw > oc.x0 && gy < oc.y0 + oc.cd && gy + c.cd > oc.y0) return 'Something\'s there.';
  }
  if (def.wall && !(gx + c.cw >= first.gx1 || gy + c.cd >= first.gy1 || gx <= first.gx0 && first.patio)) return 'Put it against a wall.';
  return null;
}
export function canHang(map, layout, cfg, id, wall, at, skipUid) {
  const def = cfg.items[id];
  if (!def || def.cat !== 'wall') return 'Not a wall piece.';
  if (!map.wallSlots.some(s => s.wall === wall && s.at === at)) return 'There\'s no wall there.';
  if (layout.items.some(o => o.uid !== skipUid && o.wall === wall && o.at === at)) return 'Something\'s hanging there.';
  if (wall === 'b' && layout.items.some(o => covers(map, cfg.items[o.id], o.spot, at))) return 'Something tall is in the way.';
  return null;
}
/* does this piece, in this spot, stand in front of that place on the back wall? */
export function covers(map, def, spot, at) { const s = def && def.tall && map.spots.find(q => q.id === spot); return !!s && Math.abs(s.x - at) < def.w / 2 + 0.1; }
/* May this piece stand in this spot? null when it may. What is there already does not matter: the sim makes room. */
export function canSpot(map, cfg, id, spot) {
  const def = cfg.items[id], s = map.spots.find(q => q.id === spot);
  if (!def || !def.spot) return 'That doesn\'t go there.';
  if (!s) return 'There\'s no spot there.';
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

/* ---------------------------------------------------------------- COUNTER SERVICE (the owner, 2026-12-29: "People should have to go up to
   the food window to order ... (WHY.md) */
/* WHERE A GUEST STANDS TO ORDER: along the bar, one behind another down the clear length of it first, then the gaps between the
   stools, and then the food window at the north end. Each with where it is served from (`sx`, `sy`), behind the bar. */
export function placesOf(map, cfg, built) {
  const V = cfg.service, out = [], c = map.counter, st = map.stools.slice().sort((a, b) => b - a), last = st[st.length - 1];
  for (let y = last - V.gapM; y >= c.y0 + 0.25; y -= V.gapM) out.push(y);
  for (let i = 0; i + 1 < st.length; i++) if (st[i] - st[i + 1] > V.gapM * 1.9) out.push((st[i] + st[i + 1]) / 2);
  const bar = out.slice(0, V.places).map(y => ({ k: 'bar', x: map.stoolX + 0.05, y, sx: map.serveX, sy: y, at: [map.counter.x0, y] }));
  if (built && built.kitchen) for (let i = 0; i < V.windows; i++) bar.push({ k: 'win', x: map.stoolX + 0.05 + i * 0.62, y: 13.15, sx: map.stations.pass.x, sy: map.stations.pass.y, at: i ? [map.stoolX, 13.15] : [2, 13.7] });
  return bar;
}
/* WHERE A GUEST CAN GO WITH THEIR DRINK (`CONFIG.fun`): a spot to stand at each thing the pub has, kept only where there is floor for it. (WHY.md) */
export function funSpots(map, layout, cfg, built, seats) {
  const F = cfg.fun.spots, out = [], put = (id, x, y, at, more) => out.push({ id, x, y, at, ...more });
  const boxes = []; for (const o of layout.items) { const d = cfg.items[o.id], c = d && !o.wall ? placeOf(map, d, o) : null; if (c) boxes.push([c.x0, c.y0, c.x0 + c.cw, c.y0 + c.cd]); }
  const free = (x, y) => (map.patioBox && x > map.w + 0.2 ? x <= map.patioBox.x1 && y >= map.patioBox.y0 && y <= map.patioBox.y1 : x >= 3.85 && x <= map.w - 0.3) && y >= 1.7 && y <= 13.4
    && !boxes.some(b => x > b[0] - 0.12 && x < b[2] + 0.12 && y > b[1] - 0.12 && y < b[3] + 0.12) && !out.some(q => Math.abs(q.x - x) + Math.abs(q.y - y) < 0.55);
  const first = (id, at, list, n) => { let k = 0; for (const [x, y] of list) if (k < n && free(x, y)) { put(id, x, y, at); k++; } };
  const seen = {};
  for (const o of layout.items) {
    const d = cfg.items[o.id], q = F[o.id]; if (!d || !q || (seen[o.id] = (seen[o.id] || 0) + 1) > (o.id === 'dart' ? 1 : 2)) continue;
    if (o.wall) { const list = []; for (const r of [cfg.fun.oche + 0.18, 2.3, 1.9, 1.5, 1.1]) for (const s of [0, -0.6, 0.6]) list.push(o.wall === 'b' ? [o.at + s, 14 - r] : [map.w - r, o.at + s]); first(o.id, o.wall === 'b' ? [o.at, 14] : [map.w, o.at], list, q.n); continue; }
    const c = placeOf(map, d, o); if (!c) continue; const x1 = c.x0 + c.cw, y1 = c.y0 + c.cd, g = 0.42, mid = [c.cx, c.cy];
    if (o.id === 'sofa') seats.forEach((s, i) => { if (s.kind === 'sofa' && s.table === o.uid) put('sofa', s.x, s.y, [s.x, 6], { seat: i }); });
    else if (c.cw * c.cd > 1 && !o.spot && o.id !== 'stage') first(o.id, mid, c.cw >= c.cd ? [[c.cx - c.cw * 0.2, c.y0 - g], [c.cx + c.cw * 0.2, y1 + g], [x1 + g, c.cy], [c.x0 - g, c.cy], [c.cx + c.cw * 0.3, c.y0 - g], [c.cx - c.cw * 0.3, y1 + g]] : [[c.x0 - g, c.cy - c.cd * 0.2], [x1 + g, c.cy + c.cd * 0.2], [c.cx, y1 + g], [c.cx, c.y0 - g], [c.x0 - g, c.cy + c.cd * 0.3], [x1 + g, c.cy - c.cd * 0.3]], q.n);
    else if (o.spot) first(o.id, mid, [[c.cx - 0.45, c.y0 - 0.75], [c.cx + 0.45, c.y0 - 0.75], [c.x0 - 0.5, c.y0 - 0.5], [x1 + 0.5, c.y0 - 0.5]], q.n);
    else if (o.id === 'stage') first(o.id, mid, [[c.x0 - 0.8, c.cy], [c.cx, c.y0 - 0.8], [c.x0 - 0.8, c.cy - 0.8], [c.cx - 0.7, c.y0 - 0.8], [c.cx, y1 + 0.8]], q.n);
    else first(o.id, mid, c.y0 + c.cd >= 12 ? [[c.cx, c.y0 - g], [c.x0 - g, c.cy]] : [[c.x0 - g, c.cy], [c.cx, c.y0 - g], [x1 + g, c.cy]], q.n);
  }
  if (built.jukebox) { const p = map.pads.jukebox; first('jukebox', [p.x, 13.6], [[p.x + 0.35, 12.55], [p.x - 0.3, 12.55], [p.x, 12.1]], F.jukebox.n); }
  if (built.tv) { const p = map.pads.tv; first('tv', [p.x, 14], [[p.x - 0.35, 11.9], [p.x + 0.35, 11.7], [p.x, 11.2]], F.tv.n); }
  return out;
}
/* A GUEST WALKS ROUND THE FURNITURE. (WHY.md) */
const CELL = 0.5, NX = 42, NY = 29;
export function createWays(map, layout, cfg) {
  const cost = new Float64Array(NX * NY).fill(1), c = map.counter, pb = map.patioBox, fields = new Map();
  const cx = (i) => (i % NX + 0.5) * CELL, cy = (i) => (i / NX | 0) * CELL;
  const cell = (x, y) => Math.max(0, Math.min(NY - 1, Math.round(y / CELL))) * NX + Math.max(0, Math.min(NX - 1, Math.floor(x / CELL)));
  for (let i = 0; i < cost.length; i++) {
    const x = cx(i), y = cy(i), out = x > map.w + 0.1;
    if (y > 13.6 || x < 0.8 || (y >= c.y0 - 0.2 && x < 3.2) || (out ? !pb || x > pb.x1 + 0.1 || y < pb.y0 - 0.3 : x > map.w - 0.2 && !(pb && y > 7.2 && y < 8.8))) cost[i] = 1e6;
    else if (y >= c.y0 && x < 3.7) cost[i] = 5;                       // among the stools: only on the way to one
    if (out && x < map.w + 0.6 && !(y > 7.2 && y < 8.8)) cost[i] = 1e6;
  }
  for (const o of layout.items) { const d = cfg.items[o.id], q = d && !o.wall ? placeOf(map, d, o) : null; if (!q) continue; for (let i = 0; i < cost.length; i++) if (cost[i] < 100 && cx(i) > q.x0 - 0.1 && cx(i) < q.x0 + q.cw + 0.1 && cy(i) > q.y0 - 0.1 && cy(i) < q.y0 + q.cd + 0.1) cost[i] = d.pet || o.id === 'coats' ? 6 : 14; }
  const near = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
  function field(t) {
    let f = fields.get(t); if (f) return f;
    const D = new Float64Array(NX * NY).fill(1e9), next = new Int32Array(NX * NY).fill(-1), heap = [t]; D[t] = 0;
    const up = (k) => { while (k > 0) { const p = (k - 1) >> 1; if (D[heap[p]] <= D[heap[k]]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    while (heap.length) {
      const i = heap[0], end = heap.pop(); if (heap.length) { heap[0] = end; let k = 0; for (;;) { let m = k; const l = 2 * k + 1; if (l < heap.length && D[heap[l]] < D[heap[m]]) m = l; if (l + 1 < heap.length && D[heap[l + 1]] < D[heap[m]]) m = l + 1; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } }
      const x = i % NX, y = i / NX | 0;
      for (const [dx, dy, w] of near) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= NX || ny >= NY) continue; const j = ny * NX + nx, v = D[i] + w * (cost[j] + cost[i]) / 2; if (cost[j] < 1e5 && v < D[j] - 1e-9) { D[j] = v; next[j] = i; heap.push(j); up(heap.length - 1); } }
    }
    fields.set(t, f = next); return f;
  }
  /* is the straight line from here to there clear floor? */
  const clear = (ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, n = Math.ceil(Math.sqrt(dx * dx + dy * dy) / 0.2); for (let k = 1; k < n; k++) if (cost[cell(ax + dx * k / n, ay + dy * k / n)] > 1) return false; return true; };
  return function way(fx, fy, tx, ty) {
    const t = cell(tx, ty), next = field(t), pts = [[fx, fy]]; let i = cell(fx, fy);
    for (let k = 0; i !== t && next[i] >= 0 && k < 200; k++) { i = next[i]; if (i !== t) pts.push([cx(i), cy(i)]); }
    pts.push([tx, ty]);
    const out = []; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !clear(pts[a][0], pts[a][1], pts[b][0], pts[b][1])) b--; out.push(pts[b]); a = b; }
    return out;
  };
}

export const MAP = Object.freeze(buildMap(defaultLayout()));
