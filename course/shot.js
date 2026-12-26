/* Run The Course: the shot model, and a round with nobody watching.
 *
 * A golfer's hole is played shot by shot. Each shot aims at the next node on
 * the hole's ideal line and lands with a normally distributed side and
 * distance error, a share of the shot's length. The lie changes the next
 * shot. On the green it is putts: one putt from d feet is the tier's
 * constant over d, capped.
 *
 * playRounds() plays N rounds for a skill on a course design with no player
 * present. Course rating and slope, test rounds, idle earnings, visits and
 * league scoring all stand on it later.
 *
 * Works in yards. Pure: no DOM, no clock, and only the maths rng.js allows. */
import { rngNext, rngNormals, dist } from './rng.js?v=3';

/* A hole's geometry in yards, from its map line (world units). `hazards`, when given, are in yards;
   a hole's own (a layout's, MAP.layouts) are in world units like its line. A hole with `half` has a fairway that wide, not
   cfg.shot.fairwayHalf (its rough is grown in: sim.js geomOf). */
export function holeGeom(hole, cfg, hazards) {
  const k = cfg.shot.yardsPerUnit;
  if (!hazards && hole.hazards) hazards = hole.hazards.map(z => ({ type: z.type, x: z.x * k, y: z.y * k, r: z.r * k }));
  const pts = hole.line.map(p => ({ x: p.x * k, y: p.y * k }));
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  return { ord: hole.ord, par: hole.par, pts, yards: Math.round(len), hazards: hazards || [], half: 0 };
}

/* is a spot within `half` of the line? The first piece of it that is near enough settles it. */
function inFairway(pts, x, y, half) {
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1].x, ay = pts[i - 1].y, bx = pts[i].x, by = pts[i].y;
    const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy;
    let t = l2 > 0 ? ((x - ax) * vx + (y - ay) * vy) / l2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    if (dist(x, y, ax + vx * t, ay + vy * t) <= half) return true;
  }
  return false;
}
function hazardAt(hazards, x, y) {
  for (let i = 0; i < hazards.length; i++) { const h = hazards[i], dx = x - h.x; if (dx <= h.r && dx >= -h.r && dist(x, y, h.x, h.y) <= h.r) return h; }
  return null;
}

/* where a ball can lie, by number inside a hole and by name in its picture */
const LIES = ['tee', 'fairway', 'rough', 'bunker', 'trees', 'green'], FAIRWAY = 1, ROUGH = 2, BUNKER = 3, TREES = 4, GREEN = 5;
/* One golfer, one hole. Returns the strokes, each shot's landing spot (in
   yards, for the picture), the putts and the balls lost. */
export function playHole(S, geom, tier, cfg) {
  const shots = [], more = { putts: 0, lost: 0 }, strokes = holeStrokes(S, geom, tier, cfg, shots, more);
  return { strokes, shots, putts: more.putts, lost: more.lost };
}
const R = { rng: 0, n1: 0.5, n2: 0.5 };
/* The strokes alone: into `shots` and `more` go the rest, when they are given. A replay has nobody to show the shots to.
   This is the most of what a late day's replay costs: the generator's state is in R, a small object of its own, for the length of
   the hole (a shift is a large one, and the page's, a replay's and a test round's are not the same), and back in S.rng at the end. */
export function holeStrokes(S, geom, tier, cfg, shots, more) {
  const sc = cfg.shot, pts = geom.pts, last = pts.length - 1, pinX = pts[last].x, pinY = pts[last].y, greenR = sc.greenR, shortFrom = sc.shortFrom, half = geom.half || sc.fairwayHalf;
  let x = pts[0].x, y = pts[0].y, lie = 0, seg = 0, strokes = 0, lost = 0, putts = 0;
  let dx = x - pinX, dy = y - pinY, dPin = Math.sqrt(dx * dx + dy * dy);   // kept up wherever the ball moves
  R.rng = S.rng;
  while (strokes < sc.maxStrokes) {
    if (dPin <= greenR) {
      const feet = dPin * 3 < 1 ? 1 : dPin * 3;
      const p1 = Math.min(sc.puttCap, tier.putt / feet);
      const over = feet - sc.threePutt.from;
      const p3 = over > 0 ? Math.min(0.6, over * sc.threePutt.per * (sc.threePutt.skill / tier.putt)) : 0;
      const r = rngNext(R);
      putts = r < p1 ? 1 : r > 1 - p3 ? 3 : 2;
      strokes += putts;
      break;
    }
    while (seg < last - 1 && dist(x, y, pts[seg + 1].x, pts[seg + 1].y) < 40) seg++;
    const aimX = pts[seg + 1].x, aimY = pts[seg + 1].y, dAim = seg + 1 === last ? dPin : dist(x, y, aimX, aimY);
    let reach = tier.max, err = 1;
    if (lie === ROUGH) { reach *= sc.rough.dist; err = sc.rough.error; }
    else if (lie === BUNKER) { reach *= sc.bunker.dist; err = sc.bunker.error; }
    strokes++;
    let len = dAim < reach ? dAim : reach;
    if (lie === BUNKER || lie === TREES || len > shortFrom) {   // one draw at most for how it comes off, two from sand
      let r = rngNext(R);
      if (lie === BUNKER) {
        if (r < tier.bunkerStay) { if (shots) shots.push({ x, y, lie: LIES[lie] }); continue; }
        if (len > shortFrom) r = rngNext(R);
      }
      if (lie === TREES && r < sc.trees.block) len = Math.min(len, sc.trees.punch);
      else if (len > shortFrom) {
        if (lie === TREES) r = rngNext(R);
        if (r < tier.mishit) len *= sc.mishitDist;
      }
    }
    let sidePct = tier.side * err, distPct = tier.dist * err;
    if (len < shortFrom) { if (sidePct < tier.short) sidePct = tier.short; if (distPct < tier.short) distPct = tier.short; }
    const ux = dAim > 0 ? (aimX - x) / dAim : 0, uy = dAim > 0 ? (aimY - y) / dAim : 1;
    rngNormals(R);
    const along = len * (1 + R.n1 * distPct), side = len * R.n2 * sidePct;
    const nx = x + ux * along - uy * side, ny = y + uy * along + ux * side;
    const hz = geom.hazards.length ? hazardAt(geom.hazards, nx, ny) : null;
    if (hz && hz.type === 'water') {
      /* a penalty stroke, a lost ball, and a drop on the near bank */
      strokes += sc.water.penalty; lost++;
      const dh = dist(x, y, hz.x, hz.y) || 1;
      x = hz.x + (x - hz.x) / dh * (hz.r + 3); y = hz.y + (y - hz.y) / dh * (hz.r + 3);
      lie = ROUGH; dPin = dist(x, y, pinX, pinY);
      if (shots) shots.push({ x, y, lie: 'water' });
      continue;
    }
    x = nx; y = ny; dx = x - pinX; dy = y - pinY; dPin = Math.sqrt(dx * dx + dy * dy);
    if (hz) lie = hz.type === 'bunker' ? BUNKER : TREES;
    else if (dPin <= greenR) lie = GREEN;
    else lie = inFairway(pts, x, y, half) ? FAIRWAY : ROUGH;
    if (shots) shots.push({ x, y, lie: LIES[lie] });
  }
  S.rng = R.rng;
  if (more) { more.putts = putts; more.lost = lost; }
  return strokes;
}

/* N rounds for one skill tier over a list of hole geometries, nobody present. */
export function playRounds(seed, geoms, tierName, cfg, n) {
  const S = { rng: seed | 0 }, tier = cfg.shot.tiers[tierName];
  let sum = 0, low = 1e9, high = 0, lost = 0;
  const perHole = geoms.map(() => 0);
  for (let r = 0; r < n; r++) {
    let total = 0;
    for (let i = 0; i < geoms.length; i++) {
      const h = playHole(S, geoms[i], tier, cfg);
      total += h.strokes; perHole[i] += h.strokes; lost += h.lost;
    }
    sum += total; if (total < low) low = total; if (total > high) high = total;
  }
  return { rounds: n, average: sum / n, low, high, lostPerRound: lost / n, perHole: perHole.map(v => v / n) };
}

/* The calibration course: a hazard-light par 72. Four par 3s, ten par 4s,
   four par 5s, each a straight line with one landing node. */
export function testCourse(cfg) {
  const k = cfg.shot.yardsPerUnit, out = [];
  const add = (par, yards) => out.push(holeGeom({ ord: out.length + 1, par,
    line: par === 3 ? [{ x: 0, y: 0 }, { x: 0, y: yards / k }]
      : [{ x: 0, y: 0 }, { x: 0, y: yards / k * 0.6 }, { x: 0, y: yards / k }] }, cfg));
  for (let i = 0; i < 18; i++) {
    const m = i % 9;
    if (m === 2 || m === 6) add(3, 150 + (i % 4) * 12);
    else if (m === 4 || m === 8) add(5, 500 + (i % 3) * 15);
    else add(4, 360 + (i % 5) * 14);
  }
  return out;
}
