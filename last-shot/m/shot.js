/* SHOT QUALITY. Five things, multiplied:
 *
 *   base     the shooter's make rate for the zone (rim, two, three), open and
 *            set, from his archetype (scenario.js)
 *   contest  distance to the nearest defender at release, read off a table
 *            at 0, 2, 4 and 6 feet (6 or more is open). At the rim the
 *            defender's size counts: a C at the rim on a guard is a wall, a
 *            guard switched onto a C is a speed bump.
 *   moving   a pull up off the dribble is worse than a catch and shoot, a
 *            catch on the run a little worse; a layup on the move is not
 *   bailout  a shot forced up at the bail-out mark is worse again
 *   deep     a three from well past the arc is worse the deeper it is: free
 *            for the first deepFree feet past the line (a normal deep three),
 *            then down a table, steeply, to a heave from half court
 *
 * The product is clamped to [minMake, maxMake] and rolled once by the sim. */
import { zoneOf, dist, toRim, COURT } from './court-geo.js?b=3ed8603e6d';

/* Piecewise linear over [0, 2, 4, 6] feet. */
export function contestOf(d, table) {
  const t = table || [0.68, 0.78, 0.9, 1.0];
  if (d >= 6) return t[3];
  const i = Math.max(0, Math.min(2, Math.floor(d / 2))), k = Math.max(0, d - i * 2) / 2;
  return t[i] + (t[i + 1] - t[i]) * k;
}

/* How far past the three point line a shot is, in feet: its distance from
   the rim less the arc's 23.75. 0 for a two. The corner three is shorter than
   the arc, so a corner shot never counts as deep. */
export function feetPast(pos) {
  return zoneOf(pos) === 'three' ? Math.max(0, toRim(pos) - COURT.R3) : 0;
}

/* THE DEEP THREE (2026-12-10). The share of his make rate a shooter keeps
   that many feet past the line: piecewise linear over tuning.deepFeet and
   deepShare, 1 up to the first row (deepFree), flat past the last. Before
   this a three from 38 feet fell as often as one from the arc. */
export function deepOf(feet, T) {
  const F = T.deepFeet, S = T.deepShare;
  if (!F || !S || !(feet > F[0])) return 1;
  for (let i = 1; i < F.length; i++) if (feet <= F[i]) return S[i - 1] + (S[i] - S[i - 1]) * (feet - F[i - 1]) / (F[i] - F[i - 1]);
  return S[S.length - 1];
}

export function nearestDefender(pos, defenders) {
  let best = Infinity, who = null, arch = null;
  for (const x of defenders) { const d = dist(pos, x.pos); if (d < best) { best = d; who = x.id; arch = x.arch || null; } }
  return { d: best, who, arch };
}

/* shooter: { pos, arch, pullup, running }. defenders: [{ id, pos, arch }].
   Returns everything the result screen needs. */
export function shotQuality(sc, shooter, defenders, bailout) {
  const T = sc.tuning, A = sc.archetypes[shooter.arch];
  const zone = zoneOf(shooter.pos);
  const near = nearestDefender(shooter.pos, defenders);
  const base = A[zone];
  let contest;
  if (zone === 'rim') {
    const f = contestOf(near.d, T.contestRim);
    const edge = ((T.size && T.size[near.arch]) || 3) - ((T.size && T.size[shooter.arch]) || 3);
    const k = Math.max(0.35, Math.min(1.6, 1 + (T.sizeEdge ?? 0.18) * edge));
    contest = 1 - (1 - f) * k;
    /* A CROWD AT THE RIM (2026-11-26): a second defender within crowdReach
       feet takes crowdShare off what the first one left. Help at the rim is
       two bodies, and a zone lives there. */
    const second = defenders.filter(x => x.id !== near.who && dist(shooter.pos, x.pos) <= (T.crowdReach ?? 0)).length;
    if (second) contest *= 1 - (T.crowdShare ?? 0);
  } else contest = contestOf(near.d, T.contestJumper);
  const pullup = !!shooter.pullup && zone !== 'rim', running = !!shooter.running && !pullup && zone !== 'rim';
  const mov = pullup ? (zone === 'three' ? T.pullupThree : T.pullupTwo) : running ? (zone === 'three' ? T.runningThree : T.runningTwo) : 1;
  const bail = bailout ? T.bailout : 1;
  const past = feetPast(shooter.pos), deep = deepOf(past, T);
  const p = Math.max(T.minMake, Math.min(T.maxMake, base * contest * mov * bail * deep));
  return { zone, points: zone === 'three' ? 3 : 2, open: near.d, by: near.who, byArch: near.arch, moving: pullup || running, pullup, running, bailout: !!bailout, base, contest, past, deep, p };
}

/* How open the shot was, for the reason on the card. It follows "was" there
   ("O2 (SG) was open off the pin-down."), so every answer has to read right
   after it, and it says what the release chip said for the same shot (Wide
   open, Open look, Hand in the face, Contested: sim.js, the same feet). */
export function openWord(d) {
  if (d >= 6) return 'wide open';
  if (d >= 4) return 'open';
  if (d >= 2) return 'shooting with a hand in the face';
  return 'contested';
}
