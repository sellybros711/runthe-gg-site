#!/usr/bin/env node
/* The putting green, checked by PLAYING it.
 *
 *   node golf/putt/check-putt.mjs               physics, the real greens, every themed hole, 21 dailies
 *   node golf/putt/check-putt.mjs --days 120    more dailies (a season is a few minutes)
 *   node golf/putt/check-putt.mjs --quick       physics and the real greens only
 *   node golf/putt/solve.mjs --tour main        what par each Tour hole should carry (the search this replays)
 *
 * A mini-golf hole nobody can make in par renders perfectly. So does one a ball can roll out of
 * through a wall, and one where the ball never stops. None of the three throws, so each hole is
 * played by a solver: a grid of shots from the tee, then a search from the best places they left
 * the ball, ranked by the walking distance to the cup round the walls (not the straight line, or a
 * dogleg ranks the ball beside the wall nearest the cup). Every shot it plays is also watched for
 * the two physics faults: a ball that leaves the course, and one still rolling at the time limit.
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
import { replay as replayRoute } from './solve.mjs';
import { hazardRates, NOISE as FAIR_NOISE } from './fair.mjs';
import { loadGyms, kindFiles } from './gyms-node.mjs';
import { replayTrick, trickRates, NOISE as TRICK_NOISE } from './trick.mjs';
const require = createRequire(import.meta.url);
const P = require('./putt.js');
const M = P.M;
const args = process.argv.slice(2);
const QUICK = args.includes('--quick');
const DAYS = +(args[args.indexOf('--days') + 1] || 21) || 21;
/* ONE PART AT A TIME, FOR CI (the owner, 2026-11-05). The whole file took 30 to 45 minutes in one job, and a runner that
   died in it (it happens: "the hosted runner lost communication") threw all of it away. CI runs it as four jobs, at
   once, so a dead runner costs only its own part and a re-run of the failed job runs only that part:
     --part node    sections 1 to 5c (the module in node: physics, greens, every hole, dailies, gyms, rooms)
     --part rooms   section 6's rooms: every gatekeeper's room on a phone, the Clubhouse's room, every tap kind's gyms
     --part desk    section 6's rooms: every gatekeeper's room on a desktop (split from rooms on 2026-11-09, when the
                    gatekeepers of 23 worlds measured on both screens ran rooms past its 35 minute limit)
     --part page    the rest of section 6 (the page in a browser)
   No --part runs all of it, as it always has. Each part prints its own "all good" or "N FAILED". */
const PART = args.indexOf('--part') >= 0 ? args[args.indexOf('--part') + 1] : 'all';
if (!['all', 'node', 'rooms', 'desk', 'page'].includes(PART)){ console.log('unknown --part ' + PART + ' (node, rooms, desk or page)'); process.exit(2); }
const RUN_NODE = PART === 'all' || PART === 'node', RUN_ROOMS = PART === 'all' || PART === 'rooms' || PART === 'desk', RUN_PAGE = PART === 'all' || PART === 'page';
if (PART !== 'all') console.log('check-putt: --part ' + PART + ' only');

let fails = 0;
const ok = m => console.log('  ok  ', m);
const fail = m => { fails++; console.log('  FAIL', m); };
const claim = (c, m) => c ? ok(m) : fail(m);
const head = s => console.log('\n' + s);

if (RUN_NODE){   // ---- sections 1 to 5c (not indented, to keep this split a small diff); the block ends above section 6
/* ============================================================================ 1. THE PHYSICS */
head('1. THE PHYSICS');
const flat = (stimp, comps) => P.finishCourse({ bounds:[-60, -60, 60, 60], comps:comps || [], stimp, cup:[0, -58], cupR:P.CUP_R, matFn:() => M.GREEN });
for (const s of [9, 11, 13.5]){
  const C = flat(s), r = P.simulate(C, 0, 40, 0, -P.V_STIMP, 0);
  claim(Math.abs((40 - r.rest[1]) - s) < 0.05, `a ball released at 6 ft/s rolls the stimp reading (${s} ft): ${(40 - r.rest[1]).toFixed(2)}`);
}
{
  const C = flat(11), r = P.simulate(C, 0, 30, 0, -P.speedFor(C, 20), 0);
  claim(Math.abs((30 - r.rest[1]) - 20) < 0.05, `speedFor(20 ft) rolls 20 ft on the flat: ${(30 - r.rest[1]).toFixed(2)}`);
  claim(Math.abs(P.feetFor(C, P.speedFor(C, 20)) - 20) < 1e-9, 'feetFor is the inverse of speedFor');
}
{
  const up = flat(11, [{ k:'plane', gx:0, gy:-0.03 }]), dn = flat(11, [{ k:'plane', gx:0, gy:0.03 }]);
  const v = P.speedFor(up, 15), ru = P.simulate(up, 0, 40, 0, -v, 0), rd = P.simulate(dn, 0, 40, 0, -v, 0);
  const du = 40 - ru.rest[1], dd = 40 - rd.rest[1];
  claim(du < 15 && dd > 15, `uphill is shorter (${du.toFixed(1)}) and downhill longer (${dd.toFixed(1)}) than the flat 15 ft`);
  const side = flat(11, [{ k:'plane', gx:0.02, gy:0 }]), rs = P.simulate(side, 0, 40, 0, -P.speedFor(side, 20), 0);
  claim(rs.rest[0] < -0.5, `a green higher on the right breaks the putt left: ${rs.rest[0].toFixed(2)} ft`);
  // a ball on a slope steeper than friction can hold never stops on it, and one on a gentle one does
  const steep = flat(11, [{ k:'plane', gx:0, gy:0.12 }]), rs2 = P.simulate(steep, 0, 0, 0, 0, 0);
  claim(Math.hypot(rs2.rest[0], rs2.rest[1]) > 1, 'a ball set down on a 12% slope rolls away');
  const gent = flat(11, [{ k:'plane', gx:0, gy:0.03 }]), rs3 = P.simulate(gent, 0, 0, 0, 0, 0);
  claim(Math.hypot(rs3.rest[0], rs3.rest[1]) < 0.01, 'a ball set down on a 3% slope stays');
  // STARS: par clears a hole (1), under par 2, an ace 3, and the worlds open on a running total of 40 a world
  { const TR = P.TOURS.main, tp = { lv:1, best:{} };
    claim(P.starsOf(4, 3) === 0 && P.starsOf(3, 3) === 1 && P.starsOf(2, 3) === 2 && P.starsOf(1, 3) === 3 && P.starsOf(1, 2) === 3, 'stars: over par 0, par 1, under par 2, an ace 3');
    for (let n = 1; n <= 17; n++) tp.best[n] = TR.levels[n - 1].par;
    claim(P.frontier(tp, TR) === 18, 'par on every hole walks a world up to its last hole');
    tp.best[18] = TR.levels[17].par;
    claim(P.worldGate(TR, 0) === 40 && P.worldGate(TR, 1) === 80 && P.frontier(tp, TR) === 18, 'a world of pars (18 stars) does not open the next: world 2 opens at 40 stars and world 3 at 80');
    for (let n = 1; n <= 18; n++) tp.best[n] = 1;
    claim(P.starsThrough(tp, TR, 0) === 54 && P.frontier(tp, TR) === 19, 'a perfect world 1 (54 stars) opens world 2');
    for (let n = 19; n <= 36; n++) tp.best[n] = TR.levels[n - 1].par;
    claim(P.starsThrough(tp, TR, 1) === 72 && P.frontier(tp, TR) === 36, '72 stars across two worlds does not open world 3');
    { const t2 = { lv:1, best:{} }; for (let n = 1; n <= 18; n++) t2.best[n] = n <= 4 ? 1 : TR.levels[n - 1].par;
      const s0 = P.starsThrough(t2, TR, 0); claim(s0 === 26 && P.frontier(t2, TR) === 18, 'world 1 at 26 stars does not open world 2');
      for (let n = 5; n <= 11; n++) t2.best[n] = 1;
      claim(P.starsThrough(t2, TR, 0) === 40 && P.frontier(t2, TR) === 19, 'exactly 40 stars opens world 2'); }
    for (let n = 19; n <= 36; n++) tp.best[n] = 1;
    claim(P.frontier(tp, TR) === 37, 'stars spread however a player likes: 108 across two worlds opens world 3');
    for (let n = 28; n <= 36; n++) tp.best[n] = TR.levels[n - 1].par;
    claim(P.worldStars(tp, TR, 1) === 36 && P.starsThrough(tp, TR, 1) === 90 && P.frontier(tp, TR) === 37, 'the running total is what is asked: 54 and 36 open world 3 though world 2 alone is under 40');
    claim(P.worldGate(P.TOURS.members, 0) === 20 && P.worldGate(P.TOURS.members, 1) === 40, 'the Members Tour gates its nine hole worlds at 20 a world');
    claim(P.frontier({ lv:40, best:{} }, TR) === 40, 'a record never loses a hole it already had open'); }
}
{
  const C = P.finishCourse({ bounds:[-20, -20, 20, 20], comps:[], stimp:11, cup:[0, 0], cupR:P.CUP_R, matFn:() => M.GREEN });
  const atCup = v => { const r = P.simulate(C, 0, 6, 0, -Math.sqrt(v * v + 2 * P.fricOf(C, M.GREEN) * 6), 0); return r; };
  claim(atCup(1.5).holed, 'a putt dying at the hole drops');
  claim(!atCup(7).holed, 'a putt arriving at 7 ft/s skips over the hole');
  let vmax = 0; for (let v = 1; v < 8; v += 0.1) if (atCup(v).holed) vmax = v;
  claim(vmax > 4 && vmax < 6, `the fastest centred putt that drops arrives at ${vmax.toFixed(1)} ft/s (real greens: about 4.3 to 5)`);
  const edge = P.simulate(C, 0.17, 6, 0, -P.speedFor(C, 8), 0);
  claim(!edge.holed && edge.ev.some(e => e[1] === 'lip'), 'a firm putt catching the edge lips out');
  const a = P.simulate(C, 0.3, 9, -0.05, -5.2, 0), b = P.simulate(C, 0.3, 9, -0.05, -5.2, 0);
  claim(JSON.stringify(a.pts) === JSON.stringify(b.pts), 'the same putt does the same thing, every time');
  /* THE CYCLOPS' EYE (Cyclops Isle): a ball rolled up into his gaze is shoved back, the same putt with his eye turned away
     is not, and a block between him and the ball hides it. Every moment is the hole's own clock, so it replays exactly. */
  { const eyeC = (a0, blocks) => P.finishCourse({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -60], cupR:P.CUP_R_MINI, matFn:() => M.GREEN, blocks:blocks || [],
      eyes:[{ x:0, y:-30, r:1.2, len:20, w:14 * Math.PI / 180, a0:a0, span:0.1, period:8, phase:0, a:5 }] });
    const go = (C, t0) => P.simulate(C, 0, 0, 0, -P.speedFor(C, 20), t0), Cs = eyeC(Math.PI), Ca = eyeC(Math.PI / 2), Cb = eyeC(Math.PI, [{ x0:-1, y0:-12, x1:1, y1:-11 }]);
    const seen = go(Cs, 0), away = go(Ca, 0);
    claim(seen.rest[1] > away.rest[1] + 3 && P.eyeSees(Cs, Cs.eyes[0], 0, -15, 0) && !P.eyeSees(Ca, Ca.eyes[0], 0, -15, 0), `the Cyclops' eye shoves back a ball it sees (it stops at ${seen.rest[1].toFixed(1)} ft, ${away.rest[1].toFixed(1)} with his eye turned away)`);
    claim(!P.eyeSees(Cb, Cb.eyes[0], 0, -10.5, 0) && P.eyeSees(Cs, Cs.eyes[0], 0, -10.5, 0) && JSON.stringify(go(Cs, 0).pts) === JSON.stringify(seen.pts), 'a block between the eye and the ball hides it, and the same putt is shoved the same way every time'); }
  /* MEDUSA'S GAZE (Medusa's Isle): a ball rolled into her gaze turns to stone and stops dead at its edge, dry; the same putt with
     a bronze shield bouncing her gaze away rolls on; a ball struck from inside her gaze is free; and it replays exactly. */
  { const G0 = { x:-10, y:-15, r:1.1, len:60, w:0.5, ux:1, uy:0 }, mk = blocks => P.finishCourse({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -60], cupR:P.CUP_R_MINI, matFn:() => M.GREEN,
      blocks:blocks || [], bumpers:[{ x:-10, y:-15, r:1.1, e:0.6 }], gazes:[Object.assign({}, G0)] });
    const sh = { x0:-5.6, y0:-15.6, x1:-4.4, y1:-14.4, mir:1, rot:{ cx:-5, cy:-15, c:Math.SQRT1_2, s:Math.SQRT1_2, hl:0.7, hw:0.17 } };
    const go = (C, y0) => P.simulate(C, 0, y0 == null ? 0 : y0, 0, -P.speedFor(C, 25), 0), Cs = mk(), Cm = mk([sh]), a = go(Cs), b = go(Cm), c = go(mk(), -15.2), Pm = P.gazePath(Cm, Cm.gazes[0], 0);
    claim(a.stone && !a.water && Math.abs(a.rest[1] + 14.5) < 0.05 && !b.stone && b.rest[1] < -20 && Pm.length === 2 && Pm[1][3] > Pm[1][1], `Medusa's gaze stops a rolling ball dead at its edge (at ${a.rest[1].toFixed(2)} ft), and a bronze shield bounces her gaze away so the same putt rolls on (to ${b.rest[1].toFixed(1)})`);
    claim(!c.stone && c.rest[1] < -20 && JSON.stringify(go(Cs).pts) === JSON.stringify(a.pts), 'a ball struck from inside her gaze is free, and the same putt is stopped the same way every time'); }
  /* THE LETHE (the Underworld): a ball that rolls into a pool forgets its line and leaves the way the water runs, with LETHE_KEEP
     of its pace, whatever line it came in on; a ball struck from inside a pool keeps its line; a turning pool sends the same putt
     another way a moment later; and every putt replays exactly. */
  { const mk = (spin) => P.finishCourse({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -60], cupR:P.CUP_R_MINI, matFn:() => M.GREEN, lethes:[{ x:0, y:-15, r:1.6, a0:Math.PI / 2, spin:spin || 0 }] });
    const go = (C, x0, y0, ft, t0) => { const v = P.speedFor(C, ft || 25), a = Math.atan2(-15 - y0, 0 - x0); return P.simulate(C, x0, y0, Math.cos(a) * v, Math.sin(a) * v, t0 || 0); };
    const Cl = mk(), a = go(Cl, 0, 0), b = go(Cl, -0.6, 0), c = go(Cl, 0, -14.8), e = a.ev.find(q => q[1] === 'lethe');
    const sp = (r, k) => { const p0 = r.pts[k], p1 = r.pts[k + 1]; return Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) / (p1[2] - p0[2]); }, ki = a.pts.findIndex(q => q[2] > e[0]);
    claim(!!e && a.rest[0] > 4 && Math.abs(a.rest[1] + 13.5) < 0.6 && b.ev.some(q => q[1] === 'lethe') && b.rest[0] > 4 && Math.abs(b.rest[1] - a.rest[1]) < 0.8 && a.pts[ki + 2][0] - a.pts[ki + 1][0] > 0.05,
      `a ball that rolls into the Lethe forgets its line and leaves the way the water runs (to ${a.rest[0].toFixed(1)}, ${a.rest[1].toFixed(1)}), whatever line it came in on (${b.rest[0].toFixed(1)}, ${b.rest[1].toFixed(1)})`);
    claim(!c.ev.some(q => q[1] === 'lethe') && c.rest[1] < -20 && JSON.stringify(go(Cl, 0, 0).pts) === JSON.stringify(a.pts) && P.LETHE_KEEP > 0.5 && P.LETHE_KEEP < 1, `a ball struck from inside a pool keeps its line, and the same putt is turned the same way every time (it keeps ${P.LETHE_KEEP} of its pace)`);
    const Ct = mk(Math.PI / 2), t1 = go(Ct, 0, 0, 25, 0), t2 = go(Ct, 0, 0, 25, 1), t3 = go(Ct, 0, 0, 25, 0);
    claim(Math.hypot(t1.rest[0] - t2.rest[0], t1.rest[1] - t2.rest[1]) > 3 && JSON.stringify(t1.pts) === JSON.stringify(t3.pts), `a turning pool runs round on the hole's clock: the same putt a second later leaves another way (${t1.rest[0].toFixed(1)}, ${t1.rest[1].toFixed(1)} then ${t2.rest[0].toFixed(1)}, ${t2.rest[1].toFixed(1)}), and replays exactly`); }
  /* DRINK ME AND EAT ME (Wonderland): the bottle shrinks the ball and a small one passes the little door that stops any other; the
     cake grows it and a big one rolls over the cup; a slope pushes a small ball harder and a big one less; a putt struck from a pad
     starts that size; the size never outlives its putt (the walls meet BALL_R again after it), and every putt replays exactly. */
  { const mk = (o) => P.finishCourse(Object.assign({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, matFn:() => M.GREEN }, o));
    const go = (C, ft, x0) => P.simulate(C, x0 || 0, 0, 0, -P.speedFor(C, ft), 0), door = [{ ax:-0.6, ay:-15, bx:0.6, by:-15 }];
    const a = go(mk({ sizers:[{ x:0, y:-5, r:0.7, k:1 }], wees:door }), 30), b = go(mk({ wees:door }), 30), c = go(mk({ sizers:[{ x:0, y:-5, r:0.7, k:2 }] }), 30.5), d = go(mk({}), 30.5);
    claim(a.holed && a.ev.some(q => q[1] === 'shrink') && !b.holed && b.rest[1] > -15 && c.ev.some(q => q[1] === 'grow') && !c.holed && c.rest[1] < -30 && d.holed,
      `a ball over DRINK ME passes the little door that stops a normal one (${b.rest[1].toFixed(1)}); a ball over EAT ME rolls over the cup the same putt drops in`);
    const tilt = (k) => { const C = mk({ comps:[{ k:'plane', gx:0.03, gy:0 }], sizers:k ? [{ x:0, y:-1, r:0.7, k:k }] : [], cup:[0, -60] }); return P.simulate(C, 0, 0, 0, -P.speedFor(C, 20), 0).rest[0]; };
    const t0 = tilt(0), t1 = tilt(1), t2 = tilt(2);
    claim(t0 < 0 && t1 < t0 * 1.5 && t2 > t0 * 0.5 && P.WEE_SLOPE > 1 && P.BIG_SLOPE < 1,
      `a slope pushes a small ball ${P.WEE_SLOPE} times as hard and a big one ${P.BIG_SLOPE} as hard: off line ${t1.toFixed(2)}, ${t0.toFixed(2)} and ${t2.toFixed(2)} ft`);
    const Cs = mk({ sizers:[{ x:0, y:0, r:0.7, k:1 }], wees:door }), e = go(Cs, 30), f1 = go(mk({ sizers:[{ x:0, y:-5, r:0.7, k:1 }], wees:door }), 30);
    claim(e.ev[0] && e.ev[0][1] === 'shrink' && e.ev[0][0] === 0 && e.holed && JSON.stringify(f1.pts) === JSON.stringify(a.pts) && P.sizeAtT(a, 0.2) === 0 && P.sizeAtT(a, a.t) === 1 && P.sizeAtT(c, c.t) === 2,
      `a putt struck from the bottle is small from the start, the size is read off the putt's own events, and the same putt replays exactly`);
    const g = go(mk({ wees:door }), 30); claim(JSON.stringify(g.pts) === JSON.stringify(b.pts) && g.rest[1] === b.rest[1], 'after a small or a big putt the next one meets the walls at the ball\'s own size'); }
  /* THE LOOKING-GLASS (Through the Looking-Glass): a ball rolls through a pane and comes out at its mirror image across the glass's
     middle line, its speed along the pane turned round and its speed through it kept, so its pace is exactly kept; a putt that
     misses the pane is the putt with no pane; crossing it back undoes it; and every putt replays exactly. */
  { const mk = (o) => P.finishCourse(Object.assign({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, matFn:() => M.GREEN }, o));
    const pane = [{ ax:-2, ay:-10, bx:2, by:-10 }], v = P.speedFor(mk({}), 30), go = (C, x0, vx) => P.simulate(C, x0, 0, vx, -Math.sqrt(v * v - vx * vx), 0);
    const a = go(mk({ glasses:pane }), -1, 0.15 * v), b = go(mk({}), -1, 0.15 * v), gl = a.ev.find(q => q[1] === 'glass');
    claim(!!gl && Math.abs(a.rest[0] + b.rest[0]) < 1e-9 && Math.abs(a.rest[1] - b.rest[1]) < 1e-9 && a.t === b.t,
      `a ball through the glass comes out the other way about: it rests at (${a.rest[0].toFixed(2)}, ${a.rest[1].toFixed(1)}), the mirror of (${b.rest[0].toFixed(2)}, ${b.rest[1].toFixed(1)}) with no glass, on the same clock`);
    const gp = mk({ glasses:pane }).glasses[0], g = P.glassFlip(gp, -1.5, -10.01, 3, -4), back = P.glassFlip(gp, g[0], g[1], g[2], g[3]);
    claim(Math.abs(Math.hypot(g[2], g[3]) - 5) < 1e-12 && g[0] === 1.5 && g[2] === -3 && g[3] === -4 && Math.abs(back[0] + 1.5) < 1e-12 && back[2] === 3,
      'the glass keeps the pace, turns only the speed along it, and through it twice is the way it was');
    const c = go(mk({ glasses:[{ ax:6, ay:-10, bx:8, by:-10 }] }), -1, 0.15 * v);
    claim(JSON.stringify(c.pts) === JSON.stringify(b.pts) && !c.ev.some(q => q[1] === 'glass'), 'a putt that misses the glass is the putt with no glass at all');
    const a2 = go(mk({ glasses:pane }), -1, 0.15 * v); claim(JSON.stringify(a2.pts) === JSON.stringify(a.pts), 'a putt through the glass replays exactly'); }
  /* THE BEANSTALK (The Beanstalk): a stalk grows out of its mound along its line and draws back on the hole's clock. Out on the
     carpet it is a wall a ball bounces off; drawn back the same putt rolls on, and is exactly the putt with no stalk; out over the
     water its leaves are dry ground, drawn back the same putt goes in, and a ball that stops on its leaves is lost; every putt
     replays exactly. */
  { const mk = (o, wet) => P.finishCourse(Object.assign({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, matFn:wet ? ((x, y) => y < -10 && y > -14 ? M.WATER : M.GREEN) : (() => M.GREEN) }, o));
    const wall = [{ x:-6, y:-12, a:90, L:12, k:'w', period:4, phase:0, gr:0.2, hd:0.35 }], v = P.speedFor(mk({}), 20), go = (C, t0, vv) => P.simulate(C, 0, 0, 0, -(vv || v), t0);
    const Cw = mk({ stalks:wall }), st = Cw.stalks[0], out = go(Cw, 0), down = go(Cw, 1.55), none = go(mk({}), 1.55);
    claim(P.stalkLen(st, 0)[0] === 0 && P.stalkLen(st, 1.5)[0] === 12 && P.stalkLen(st, 3.5)[0] === 0 && P.stalkLen(st, 0.4)[0] > 0 && P.stalkLen(st, 0.4)[0] < 12 && P.stalkLen(st, 0.4)[1] > 0 && P.stalkLen(st, 2.6)[1] < 0,
      'the stalk is in its mound, grows out, stands grown, draws back and lies down again on its clock');
    claim(out.ev.some(q => q[1] === 'wall') && out.rest[1] > -12 && down.rest[1] < -12 && JSON.stringify(down.pts) === JSON.stringify(none.pts),
      `a ball that meets the stalk while it is out comes back off it (rests at ${out.rest[1].toFixed(1)}), and while it is down the same putt rolls on, exactly the putt with no stalk (${down.rest[1].toFixed(1)})`);
    const tipC = mk({ stalks:[{ x:-3, y:-6, a:90, L:6, k:'w', period:4, phase:0, gr:0.2, hd:0.35 }] }), tip = P.simulate(tipC, 1.2, -6, 0, -0.3, 1.5);
    claim(Math.abs(tip.rest[1] + 6) >= 0.3 - 1e-9 && !tip.water && !tip.out, `a ball struck from where the stalk has grown over it is set down beside the stalk (${Math.abs(tip.rest[1] + 6).toFixed(2)} ft off its line), never inside it`);
    const vineS = [{ x:0, y:-9.5, a:0, L:5, k:'b', bw:0.95, period:4, phase:0, gr:0.2, hd:0.35 }], Cb = mk({ stalks:vineS }, true), dry = go(Cb, 0, P.speedFor(Cb, 22)), wetR = go(Cb, 1.6, P.speedFor(Cb, 22)), Cs = mk({ stalks:[Object.assign({}, vineS[0], { period:8 })] }, true), stop = go(Cs, 1.0, P.speedFor(Cs, 12));
    claim(!dry.water && dry.rest[1] < -14 && wetR.water && stop.water, `over the water the stalk's leaves are dry while it is out (the putt crosses to ${dry.rest[1].toFixed(1)}), the same putt with it drawn back goes in, and a ball that stops on its leaves is lost`);
    claim(JSON.stringify(go(Cw, 0).pts) === JSON.stringify(out.pts) && JSON.stringify(go(Cb, 0, P.speedFor(Cb, 22)).pts) === JSON.stringify(dry.pts), 'a putt against the stalk and a putt over its leaves replay exactly'); }
  /* THE MONSTER'S WAKE (Loch Ness): her hump comes up at the start of her course once a period, swims along it at v and sinks at its
     end, so where she is is the clock. While she is under, a putt across her course rolls as if she were not there. While she is up
     her hump is solid and moves: a putt she swims into is shouldered aside. Behind her the wake pushes a ball straight away from her
     line, so a putt crossing just behind her has its pace changed, and one rolling along beside her line is thrown off it, the way
     away from it. A ball never comes to rest against her, and every putt replays exactly. */
  { const mk = (wk) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, wakes:wk }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const W = [{ pts:[[-9, -10], [-3, -10.6], [3, -9.4], [9, -10]], v:3, r:0.85, hw:2.4, wt:1.6, period:9, phase:0 }], Cw = mk(W), k = Cw.wakes[0], none = mk([]), v = P.speedFor(Cw, 16);
    const go = (C, t0, x0, vx, vy) => P.simulate(C, x0 == null ? 0 : x0, 0, vx == null ? 0 : vx, vy == null ? -v : vy, t0);
    const h0 = P.humpAt(k, 0.01), h1 = P.humpAt(k, 3), hP = P.humpAt(k, 3 + k.period), under = P.humpAt(k, k.len / k.v + 0.5);
    claim(h0 && h1 && hP && !under && Math.abs(h1.s - 3 * k.v) < 1e-9 && Math.abs(hP.x - h1.x) < 1e-9 && h0.h < 0.1 && h1.h === 1,
      `her hump comes up at the start of her course, swims ${k.v} ft/s along it, sinks at its end and comes round again every ${k.period} s`);
    const calm = go(Cw, 6.5), bare = go(none, 6.5), hit = go(Cw, 1.25), behind = go(Cw, 2.5);
    claim(JSON.stringify(calm.pts) === JSON.stringify(bare.pts) && hit.ev.some(q => q[1] === 'hump') && Math.hypot(hit.rest[0] - bare.rest[0], hit.rest[1] - bare.rest[1]) > 2 && behind.ev.some(q => q[1] === 'wake') && Math.abs(behind.rest[1] - bare.rest[1]) > 0.5,
      `a putt across her course while she is under rolls as if she were not there, one she swims into is knocked ${Math.hypot(hit.rest[0] - bare.rest[0], hit.rest[1] - bare.rest[1]).toFixed(1)} ft off, and one that crosses behind her has its pace changed by her wake (${behind.rest[1].toFixed(2)} against ${bare.rest[1].toFixed(2)})`);
    const along = P.simulate(Cw, -1, -9.3, P.speedFor(Cw, 2), 0, 3.4), alongBare = P.simulate(none, -1, -9.3, P.speedFor(none, 2), 0, 3.4);
    claim(along.ev.some(q => q[1] === 'wake') && !along.ev.some(q => q[1] === 'hump') && along.rest[1] > alongBare.rest[1] + 1, `a ball rolling along beside her line behind her is pushed away from it by her wake (${alongBare.rest[1].toFixed(2)} to ${along.rest[1].toFixed(2)})`);
    let rests = true; for (let t0 = 0; t0 < k.period; t0 += 0.2){ const r = P.simulate(Cw, 0, -8.4, 0, -P.speedFor(Cw, 1), t0), hp = P.humpAt(k, t0 + r.t); if (hp && Math.hypot(r.rest[0] - hp.x, r.rest[1] - hp.y) < k.r * hp.h + P.BALL_R + 0.04) rests = false; }
    claim(rests, 'a ball never comes to rest against her hump: from every moment of her clock, a slow ball near her course stops clear of her');
    claim(JSON.stringify(go(Cw, 1.25).pts) === JSON.stringify(hit.pts) && JSON.stringify(go(Cw, 2.5).pts) === JSON.stringify(behind.pts), 'a putt she knocks aside and a putt through her wake replay exactly'); }
  /* THE YETI'S FOOTPRINTS (the Himalayas): something walks across the snow on the hole's clock, and each print is stamped a
     stride on from the last, stays a hollow for keep seconds and is filled by the blown snow over fill more. While the snow is
     smooth a putt across the line rolls as if nothing were there. A slow putt that meets a print while it is a hollow falls in and
     is held at the bottom until the snow has filled it, then rests on level snow; a firm one runs through and loses pace in the
     soft snow. A ball never comes to rest in a print that is still a hollow, and every putt replays exactly. */
  { const mk = (yt) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, yetis:yt }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const Y = [{ pts:[[-9, -10], [-3, -10.6], [3, -9.4], [9, -10]], v:2, step:2.4, keep:3, fill:1.4, period:16, phase:0 }], Cy = mk(Y), k = Cy.yetis[0], none = mk([]);
    const pc = k.prints.reduce((a, p) => Math.abs(p.x) < Math.abs(a.x) ? p : a), ang = Math.atan2(pc.y, pc.x), go = (C, ft, t0) => { const v = P.speedFor(C, ft); return P.simulate(C, 0, 0, Math.cos(ang) * v, Math.sin(ang) * v, t0); };
    const deep = P.printDepth(k, pc, pc.t + 1), before = P.printDepth(k, pc, pc.t - 0.05), half = P.printDepth(k, pc, pc.t + k.keep + k.fill / 2), gone = P.printDepth(k, pc, pc.t + k.keep + k.fill + 0.01), again = P.printDepth(k, pc, pc.t + 1 + k.period);
    const smooth = k.prints.every(p => P.printDepth(k, p, k.run + 0.1) === 0);
    claim(deep === k.d && before === 0 && Math.abs(half - k.d / 2) < 1e-9 && gone === 0 && again === deep && smooth && k.period > k.run && k.prints.length >= 6 && k.prints.every((p, i) => !i || p.sd !== k.prints[i - 1].sd),
      `its ${k.prints.length} prints are stamped a stride apart left and right of its line, each a hollow ${k.d} ft deep for ${k.keep} s and filled over ${k.fill} s more, and the snow is smooth from ${k.run.toFixed(1)} s until it comes round every ${k.period} s`);
    const tS = k.run + 0.5, calm = go(Cy, 11, tS), bare = go(none, 11, tS), slow = go(Cy, 11, pc.t - 1), slowB = go(none, 11, pc.t - 1), firm = go(Cy, 16, pc.t - 1), firmB = go(none, 16, pc.t - 1);
    const inP = (r) => { const dx = r.rest[0] - pc.x, dy = r.rest[1] - pc.y, a = dx * pc.ux + dy * pc.uy, b = -dx * pc.uy + dy * pc.ux; return a * a / (k.rl * k.rl) + b * b / (k.rw * k.rw) < 1; };
    claim(JSON.stringify(calm.pts) === JSON.stringify(bare.pts) && slow.ev.some(q => q[1] === 'print') && inP(slow) && !inP(slowB) && pc.t - 1 + slow.t >= pc.t + k.keep + k.fill - 0.01 && firm.ev.some(q => q[1] === 'print') && !inP(firm) && firmB.rest[1] - firm.rest[1] < -0.5,
      `a putt across its line while the snow is smooth rolls as if nothing were there, a slow one falls into a print and is held there ${(slow.t - slowB.t).toFixed(1)} s until the snow fills it, and a firm one runs through and loses ${Math.hypot(firmB.rest[0] - firm.rest[0], firmB.rest[1] - firm.rest[1]).toFixed(1)} ft in the soft snow`);
    let rests = true; for (let t0 = 0; t0 < k.period; t0 += 0.25) for (const ft of [9.6, 10.4, 11.2]){ const r = go(Cy, ft, t0); for (const [p, D] of P.printsAt(k, t0 + r.t)){ const dx = r.rest[0] - p.x, dy = r.rest[1] - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux; if (D > 1e-9 && a * a / (k.rl * k.rl) + b * b / (k.rw * k.rw) < 1) rests = false; } }
    claim(rests, 'a ball never comes to rest in a print that is still a hollow: from every moment of the clock, a slow ball across the line rests only on level snow');
    claim(JSON.stringify(go(Cy, 11, pc.t - 1).pts) === JSON.stringify(slow.pts) && JSON.stringify(go(Cy, 16, pc.t - 1).pts) === JSON.stringify(firm.pts), 'a putt held in a print and a putt run through one replay exactly'); }
  /* THE HIGH WIRE (the Big Top): a wire over the net from one platform's edge to the other's. A putt rolled off the edge in line
     with it steps onto it, runs its length and steps off on the far platform, dry, where the same putt with no wire is in the net;
     one too far off its line never gets on, one too far across the mouth misses it, and one too slow falls off into the net. It
     can be ridden either way, nothing ever rests on it, and every putt replays exactly. */
  { const mk = (w) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -34], cupR:P.CUP_R_MINI, wires:w }; C.matFn = (x, y) => (y < -8 && y > -16) ? M.WATER : M.GREEN; return P.finishCourse(C); };
    const Cw = mk([{ a:[0, -7.9], b:[0, -16.1] }]), none = mk([]), k = Cw.wires[0];
    const go = (C, ft, ang, x0, y0, back) => { const v = P.speedFor(C, ft), a = ang * Math.PI / 180, sg = back ? 1 : -1; return P.simulate(C, x0 || 0, y0 == null ? 0 : y0, Math.sin(a) * v, sg * Math.cos(a) * v, 0); };
    const on = go(Cw, 16, 0), off = go(none, 16, 0), ang = go(Cw, 16, P.WIRE_ANG + 6, -7.9 * Math.tan((P.WIRE_ANG + 6) * Math.PI / 180)), wide = go(Cw, 16, 0, P.WIRE_CATCH + 0.2), slow = go(Cw, 9, 0), back = go(Cw, 16, 0, 0, -24, true);
    const ins = (r) => r.pts.some(p => p[1] < -8.2 && p[1] > -15.8 && Math.abs(p[0]) > 0.01);
    claim(!on.water && on.rest[1] < -16.1 && on.ev.some(q => q[1] === 'wire') && off.water && !ins(on), `a putt in line with the wire runs its ${k.len.toFixed(1)} ft over the net and rests dry ${(-16.1 - on.rest[1]).toFixed(1)} ft past it, where the same putt with no wire is in the net`);
    claim(ang.water && !ang.ev.some(q => q[1] === 'wire') && wide.water && !wide.ev.some(q => q[1] === 'wire'), `a putt more than ${P.WIRE_ANG} degrees off the wire, or more than ${P.WIRE_CATCH} ft across its mouth, never gets on and drops in the net`);
    claim(slow.water && slow.ev.some(q => q[1] === 'fall'), `a putt too slow for the wire (under ${P.WIRE_MIN} ft/s on it) wobbles off into the net`);
    claim(!back.water && back.rest[1] > -7.9 && back.ev.some(q => q[1] === 'wire'), 'the wire is ridden the other way just as well');
    let rests = true; for (const ft of [8, 10, 12, 14, 18, 24]) for (const a of [-20, -8, 0, 8, 20]){ const r = go(Cw, ft, a, -7.9 * Math.tan(a * Math.PI / 180)); if (!r.water && r.rest[1] < -8 && r.rest[1] > -16 && Math.abs(r.rest[0]) < 0.3) rests = false; }
    claim(rests, 'a ball never comes to rest on the wire: it reaches the far platform or it is in the net');
    claim(JSON.stringify(go(Cw, 16, 0).pts) === JSON.stringify(on.pts) && JSON.stringify(go(Cw, 9, 0).pts) === JSON.stringify(slow.pts), 'a putt along the wire and a putt that falls off it replay exactly'); }
  /* THE THAMES TIDE (London): a foreshore across the green, the river on its left, the tide coming up it and going back on the clock.
     A putt across it at low water rolls on dry where the same putt at high water is in the river; at half tide the dry side of the
     shore is a way over and the wet side is not; a ball that stops on the shore at any moment waits there till the tide reaches it
     and is in the river (never at rest on it, never longer than a period); the shore with no tide is plain carpet; and every
     putt replays exactly. */
  { const mk = (td) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -34], cupR:P.CUP_R_MINI, tides:td }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const Ct = mk([{ x0:-10, y0:-18, x1:10, y1:-10, side:'l', period:20, phase:0 }]), none = mk([]), q = Ct.tides[0];
    const go = (C, ft, ang, t0, x0) => { const v = P.speedFor(C, ft), a = ang * Math.PI / 180; return P.simulate(C, x0 || 0, 0, Math.sin(a) * v, -Math.cos(a) * v, t0); };
    const lowT = 0, highT = q.period / 2, low = go(Ct, 30, 0, lowT), high = go(Ct, 30, 0, highT), bare = go(none, 30, 0, highT);
    claim(!low.water && low.rest[1] < -18 && high.water && high.ev.some(e => e[1] === 'tide') && !bare.water && JSON.stringify(bare.pts) === JSON.stringify(go(none, 30, 0, 0).pts),
      `a putt across the foreshore at low water rolls on dry (rests ${(-low.rest[1]).toFixed(1)} ft up), the same putt at high water is in the river, and with no tide the shore is carpet at any moment`);
    let tm = 0; for (let t = q.period / 2; t < q.period; t += 0.05){ const l = P.tideLevel(q, t); if (l > 0.45 && l < 0.6){ tm = t; break; } }   // half tide on the ebb, the water going back as the ball crosses
    const dry = go(Ct, 30, 0, tm, 8.6), wet = go(Ct, 30, 0, tm, -8.6);
    claim(!dry.water && wet.water, `at half tide on the ebb (level ${P.tideLevel(q, tm).toFixed(2)} of the shore) the dry side of the foreshore is a way over and the river side is not`);
    let rests = true, worst = 0; for (let t = 0; t < q.period; t += q.period / 9) for (const x of [-9.5, -4, 0, 5, 9.4]) for (const y of [-10.3, -14, -17.7]){ const r = P.simulate(Ct, x, y, 0, 0, t);
      if (P.tideH(q, x, y) < 9 && (!r.water || r.t > q.period + 0.05)) rests = false; if (r.water) worst = Math.max(worst, r.t); }
    claim(rests, `a ball never comes to rest on the foreshore: from every moment of the clock, one stopped on it waits for the tide and is in the river in at most ${worst.toFixed(1)} s`);
    claim(JSON.stringify(go(Ct, 13, 0, 0.7).pts) === JSON.stringify(go(Ct, 13, 0, 0.7).pts) && JSON.stringify(go(Ct, 30, 0, tm, 8.6).pts) === JSON.stringify(dry.pts), 'a putt across the tide and a putt the tide takes replay exactly'); }
  /* THE LOG CHUTE (the Pacific Forest): logs roll down the skid road on the hole's clock, tipping off the deck at its top and
     gathering speed to its foot, then the road is empty for a while. A putt across the road while it is empty rolls as if nothing
     were there; one a log meets is shoved down the road ahead of it. A ball that stops on the road is held there, still, until the
     next log carries it to the foot and leaves it on the carpet past it, so a ball never comes to rest where a log will roll. */
  { const mk = (sk) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, skids:sk }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const Cs = mk([{ a:[-8, -12], b:[5, -12], v:1, acc:1, L:4.4, n:2, gap:2, idle:3, phase:0 }]), k = Cs.skids[0], none = mk([]);
    const at = (tt) => P.logsAt(k, tt), first = at(0.1), top = at(0.5)[0], foot = at(k.run - 0.2)[0], empty = at((k.n - 1) * k.gap + k.run + 0.3);
    claim(first.length === 1 && first[0].s < 0.2 && top.v < foot.v && foot.s > k.len - 1.5 && !empty.length && Math.abs(at(0.5 + k.period)[0].s - top.s) < 1e-9 && k.period >= (k.n - 1) * k.gap + k.run + 1,
      `its ${k.n} logs tip off the deck ${k.gap.toFixed(1)} s apart and roll ${k.len.toFixed(1)} ft to the foot in ${k.run.toFixed(1)} s, from ${top.v.toFixed(1)} to ${foot.v.toFixed(1)} ft/s, and the road is empty for ${(k.period - (k.n - 1) * k.gap - k.run).toFixed(1)} s of every ${k.period.toFixed(1)}`);
    const go = (C, ft, t0, x0) => { const v = P.speedFor(C, ft); return P.simulate(C, x0 == null ? 0 : x0, 0, 0, -v, t0); };
    const tE = (k.n - 1) * k.gap + k.run + 0.2, calm = go(Cs, 20, tE), bare = go(none, 20, tE);
    // a log meets the ball: strike so the ball is on the road as the first log comes by
    let met = null; for (let t0 = 0; t0 < k.period && !met; t0 += 0.05){ const r = go(Cs, 20, t0), b = go(none, 20, t0); if (r.ev.some(q => q[1] === 'log') && r.rest[0] - b.rest[0] > 1) met = [r, b, t0]; }
    claim(JSON.stringify(calm.pts) === JSON.stringify(bare.pts) && !!met, `a putt across the road while it is empty rolls as if nothing were there, and one a log meets is shoved ${met ? (met[0].rest[0] - met[1].rest[0]).toFixed(1) : '?'} ft down the road ahead of it`);
    // a slow ball that stops on the road waits there and is carried off by the next log
    const slow = go(Cs, 12.1, tE), slowB = go(none, 12.1, tE), inR = (r) => P.skidReach(k, r.rest[0], r.rest[1]);
    claim(P.skidReach(k, slowB.rest[0], slowB.rest[1]) && !inR(slow) && slow.rest[0] > k.b[0] && slow.t > slowB.t + 1 && slow.ev.some(q => q[1] === 'log'),
      `a ball that stops on the road is held there ${(slow.t - slowB.t).toFixed(1)} s until a log carries it to the foot, and rests ${(slow.rest[0] - k.b[0]).toFixed(1)} ft past it`);
    let rests = true, worst = 0; for (let t0 = 0; t0 < k.period; t0 += 0.25) for (const ft of [10, 11, 12, 13, 14]) for (const x0 of [-6, -2, 2]){ const r = go(Cs, ft, t0, x0); worst = Math.max(worst, r.t); if (inR(r) || r.t > P.MAX_T - 0.1) rests = false; }
    claim(rests, `a ball never comes to rest on the skid road: from every moment of the clock, a ball that stops on it is carried off in at most ${worst.toFixed(1)} s`);
  /* THE BELLS (Notre-Dame): a bell hung across the green swings on its yoke on the clock, a pendulum: quickest through the bottom
     of its swing and still at its ends, low and solid only through the bottom, lifted clear of a ball at the ends. A putt under it
     while it is up at the end of its swing rolls as if nothing were there; one it meets low is knocked on along its swing's tangent,
     the way the bell is going; a ball that stops under its low sweep waits there and is knocked out of it; and every putt replays. */
  { const mk = (b) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -34], cupR:P.CUP_R_MINI, bells:b }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const Cb = mk([{ x:0, y:-15, a:Math.PI / 2, period:8 }]), none = mk([]), q = Cb.bells[0], at = (t) => P.bellAt(q, t);
    const bot = at(0), end = at(q.period / 4), mid = at(q.period / 8);
    claim(Math.abs(bot.vs) > Math.abs(mid.vs) && Math.abs(mid.vs) > Math.abs(end.vs) && Math.abs(end.vs) < 1e-6 && bot.low && !end.low && end.z > P.BELL_CLEAR + 0.3 && Math.abs(at(1.3 + q.period).s - at(1.3).s) < 1e-9 && Math.abs(at(q.period / 2 + 0.7).s + at(0.7).s) < 1e-9,
      `a bell is a pendulum: ${Math.abs(bot.vs).toFixed(2)} ft/s through the bottom of its swing, ${Math.abs(mid.vs).toFixed(2)} on the way out and still at its ends, low there and ${end.z.toFixed(2)} ft up at the ends, the same swing each way and each period`);
    const go = (C, ft, t0, x0) => { const v = P.speedFor(C, ft); return P.simulate(C, x0 == null ? 0 : x0, 0, 0, -v, t0); };
    // the moment the ball reaches the bell's line, struck at t0: find one with the bell up at its end over the line, and one where it meets the bell low
    let under = null, struck = null; for (let t0 = 0; t0 < q.period; t0 += 0.02){ const r = go(Cb, 30, t0, q.L * Math.sin(q.A) * 0.98), b = go(none, 30, t0, q.L * Math.sin(q.A) * 0.98); if (!under && JSON.stringify(r.pts) === JSON.stringify(b.pts)) under = t0;
      const r2 = go(Cb, 30, t0), b2 = go(none, 30, t0); if (!struck && r2.ev.some(e => e[1] === 'bell')){ const k = r2.pts.findIndex((p, i) => i > 0 && r2.ev.find(e => e[1] === 'bell')[0] <= p[2]), p0 = r2.pts[k], p1 = r2.pts[Math.min(r2.pts.length - 1, k + 6)], dx = p1[0] - p0[0], dy = p1[1] - p0[1], bb = P.bellAt(q, t0 + r2.ev.find(e => e[1] === 'bell')[0]);
        if (Math.abs(dx) > Math.abs(dy) && Math.sign(dx) === Math.sign(bb.vs)) struck = [r2, b2, t0, Math.atan2(Math.abs(dy), Math.abs(dx)) * 180 / Math.PI]; } }
    claim(under != null && !!struck, `a putt under the end of a bell's swing while it is up rolls as if nothing were there, and one the low bell meets is knocked on the way it swings, ${struck ? struck[3].toFixed(0) : '?'} degrees off its tangent` + (struck ? `, resting ${Math.abs(struck[0].rest[0] - struck[1].rest[0]).toFixed(1)} ft aside` : ''));
    let rests = true, worst = 0; for (let t0 = 0; t0 < q.period; t0 += q.period / 12) for (const x of [-1.6, -0.9, 0, 0.8, 1.5]) for (const y of [-14.4, -15, -15.6]){ const r = P.simulate(Cb, x, y, 0, 0, t0);
      worst = Math.max(worst, r.t); if (P.bellReach(q, r.rest[0], r.rest[1]) || r.t > P.MAX_T - 0.1) rests = false; }
    claim(rests && JSON.stringify(go(none, 30, 0.4).pts) === JSON.stringify(go(mk([]), 30, 3.1).pts), `a ball never comes to rest under a bell's low sweep: from every moment of the clock, one stopped there is knocked out of it in at most ${worst.toFixed(1)} s; with no bell the green is plain carpet at any moment`);
    claim(JSON.stringify(go(Cb, 30, 1.37).pts) === JSON.stringify(go(Cb, 30, 1.37).pts) && JSON.stringify(go(Cb, 30, struck ? struck[2] : 0).pts) === JSON.stringify(struck ? struck[0].pts : go(Cb, 30, 0).pts), 'a putt under a bell and a putt a bell strikes replay exactly'); }
  /* THE QUICKSAND (Treasure Island): a patch of quicksand on the green drags a ball QS_F times as hard as the carpet and sinks a slow
     one, gripping it the harder the deeper it lies. A quick putt skims across and runs on; one that runs out of pace in it is
     swallowed (a stroke and back, as water is); a ball left in it at rest goes down within a second, so none ever rests there; with
     no quicksand the green is plain carpet; and every putt replays. */
  { const mk = (q) => { const C = { bounds:[-20, -60, 20, 20], comps:[], stimp:9, cup:[0, -54], cupR:P.CUP_R_MINI, quicks:q }; C.matFn = () => M.GREEN; return P.finishCourse(C); };
    const Cq = mk([{ x:0, y:-15, rx:1.8, ry:1.6, a:0.3, seed:2 }]), none = mk([]), q = Cq.quicks[0], go = (C, ft, x0) => { const v = P.speedFor(C, ft); return P.simulate(C, x0 || 0, 0, 0, -v, 0); };
    let cross = 0; for (let ft = 10; ft <= 42 && !cross; ft += 0.25){ const r = go(Cq, ft); if (!r.water && r.rest[1] < -17.5) cross = ft; }
    const fast = go(Cq, 34), plain = go(none, 34), slow = go(Cq, cross - 2), sh = go(Cq, 12), sh0 = go(none, 12);
    claim(cross > 14 && !fast.water && fast.rest[1] > plain.rest[1] + 5 && fast.ev.some(e => e[1] === 'quick') && slow.water && slow.sunk && slow.ev.some(e => e[1] === 'sink') && JSON.stringify(sh.pts) === JSON.stringify(sh0.pts),
      `quicksand drags and sinks: a putt of ${cross} ft gets across a patch ${(2 * q.ry).toFixed(1)} ft deep and one of ${cross - 2} is swallowed in it, a 34 ft putt across rests ${(fast.rest[1] - plain.rest[1]).toFixed(1)} ft short of the same putt on the carpet, and one short of it never knows it is there`);
    let rests = true, worst = 0; for (let x = -1.8; x <= 1.8; x += 0.3) for (let y = -16.6; y <= -13.4; y += 0.3){ if (!P.quickIn(q, x, y)) continue; const r = P.simulate(Cq, x, y, 0, 0, 0); worst = Math.max(worst, r.t); if (!r.water || !r.sunk || r.t > 1 / P.QS_SINK + 0.05) rests = false; }
    claim(rests && worst > 0.5, `a ball never comes to rest in quicksand: one left anywhere in a patch goes down in ${worst.toFixed(2)} s at most, and that is a stroke and back`);
    const Cm = mk([{ x:0, y:-15, rx:1.8, ry:1.6, a:-0.3, seed:2, mir:true }]), qm = Cm.quicks[0]; let mir = true; for (let x = -2.4; x <= 2.4; x += 0.2) for (let y = -17; y <= -13; y += 0.2) if (P.quickIn(q, x, y) !== P.quickIn(qm, -x, y)) mir = false;
    claim(mir && JSON.stringify(go(Cq, 34).pts) === JSON.stringify(fast.pts) && JSON.stringify(go(Cq, cross - 2).pts) === JSON.stringify(slow.pts), 'a patch mirrors point for point, and a putt across quicksand and a putt it swallows replay exactly'); }
    claim(JSON.stringify(go(Cs, 12.1, tE).pts) === JSON.stringify(slow.pts) && JSON.stringify(go(Cs, 20, met[2]).pts) === JSON.stringify(met[0].pts), 'a putt carried down the road and a putt shoved by a log replay exactly'); }
  /* THE RAFTS ON THE RIVER (The Mississippi): the river wanders across the course and a raft every gap feet drifts down it at the
     current's speed, so where the rafts are is the clock and comes round again every gap / v seconds. A putt across the river while
     a raft is passing rolls over its deck and rests dry on the far bank, carried a little way downstream; the same putt between
     rafts goes in; a ball that settles on a raft is taken by the river and never rests on it; every putt replays exactly. */
  { const mk = (dr) => { const C = { bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -30], cupR:P.CUP_R_MINI, drifts:dr }; C.matFn = (x, y) => C.drifts.length && P.driftWet(C, x, y) ? M.WATER : M.GREEN; return P.finishCourse(C); };
    const river = [{ pts:[[-15, -12], [-5, -11], [5, -13], [15, -12]], w:2.4, L:3.2, gap:8, v:1.2, phase:0 }], Cr = mk(river), dr = Cr.drifts[0], v = P.speedFor(Cr, 20), go = (C, t0, vv, y0) => P.simulate(C, 0, y0 == null ? 0 : y0, 0, -(vv || v), t0);
    const r0 = P.raftsOf(dr, 0), r1 = P.raftsOf(dr, 1), rP = P.raftsOf(dr, dr.gap / dr.v);
    claim(r0.length >= 2 && r0.every((s, i) => !i || Math.abs(s - r0[i - 1] - dr.gap) < 1e-9) && Math.abs(r1[0] - r0[0] - dr.v) < 1e-9 && rP.length === r0.length && rP.every((s, i) => Math.abs(s - r0[i]) < 1e-9),
      `the rafts drift down the river a raft every ${dr.gap} ft at ${dr.v} ft/s, and come round again every ${(dr.gap / dr.v).toFixed(2)} s`);
    const on = go(Cr, 4), off = go(Cr, 0), none = go(mk([]), 4);
    claim(!on.water && on.ev.some(q => q[1] === 'raft') && on.rest[1] < -14 && on.rest[0] > 0.05 && off.water && !none.water && Math.abs(none.rest[0]) < 1e-9,
      `a putt across while a raft is passing rolls over it and rests dry on the far bank, carried ${on.rest[0].toFixed(2)} ft downstream, and the same putt between rafts goes in`);
    const slow = go(Cr, 4, P.speedFor(Cr, 3), -9.5);
    claim(slow.water && slow.ev.some(q => q[1] === 'adrift') && !!P.raftAt(Cr, slow.rest[0], slow.rest[1], 4 + slow.t), `a ball that settles on a raft is taken down the river with it (lost at ${slow.rest.map(q => q.toFixed(2)).join(', ')}), never left resting on it`);
    claim(JSON.stringify(go(Cr, 4).pts) === JSON.stringify(on.pts) && JSON.stringify(go(Cr, 4, P.speedFor(Cr, 3), -9.5).pts) === JSON.stringify(slow.pts), 'a putt over a raft and a putt that settles on one replay exactly'); }
  /* ZEUS' THUNDERBOLT (Olympus): the bolt falls on its ring on the hole's clock. A ball in the ring at the strike is thrown its L
     feet the way the bolt points, from wherever in the ring it was; a ball that stops in the ring waits for the bolt and is thrown
     (no putt rests in one); a ball that rolls through between strikes rolls on; and every putt replays exactly. */
  { const mk = () => P.finishCourse({ bounds:[-20, -40, 20, 20], comps:[], stimp:9, cup:[0, -60], cupR:P.CUP_R_MINI, matFn:() => M.GREEN, bolts:[{ x:0, y:-15, r:1.4, L:8, a:Math.PI / 2, ux:1, uy:0, period:5, phase:0 }] });
    const Cb = mk(), go = (ft, t0, x0) => P.simulate(Cb, x0 || 0, 0, 0, -P.speedFor(Cb, ft), t0), w = go(15, 1), w2 = go(15, 1, 0.5), ev = w.ev.find(q => q[1] === 'bolt');
    claim(!!ev && Math.abs(ev[0] + 1 - 5) < 0.01 && w.rest[0] > 8.5 && w.rest[0] < 9.8 && Math.abs(w2.rest[0] - w.rest[0] - 0.5) < 0.2 && !P.boltAt(Cb, w.rest[0], w.rest[1]),
      `a ball that stops in Zeus' ring waits for the bolt, which falls on the clock and throws it ${P.BOLT_ROLL} ft past its L (to ${w.rest[0].toFixed(1)}, ${w.rest[1].toFixed(1)}), from wherever in the ring it was`);
    let hit = 0, miss = 0; for (let t0 = 0; t0 < 5; t0 += 0.25){ const r = go(25, t0); if (r.ev.some(q => q[1] === 'bolt')) hit++; else if (r.rest[1] < -20) miss++; }
    claim(hit > 0 && miss > 0 && hit + miss === 20 && JSON.stringify(go(25, 2.2).pts) === JSON.stringify(go(25, 2.2).pts) && P.boltFalls(Cb.bolts[0], 4.99, 5.01) && !P.boltFalls(Cb.bolts[0], 1, 4.9),
      `a ball rolling through the ring is thrown only if it is in the ring as the bolt falls (${hit} of 20 timings), rolls on otherwise, and replays exactly`); }
}

/* ================================================================= 1b. EVERY REWARD IS A CLOSET ITEM */
/* What the tours pay is worn on the golfer (the owner's call, 2026-10-16): each name maps to one closet item, an old
   name on a saved record still reads as its item, and ownership is the record's alone. The page side (prices, packs,
   boosts, art) is golf/check-boosts.mjs. */
head('1b. EVERY REWARD IS A CLOSET ITEM');
{
  const items = P.rewardItems(), names = items.map(r => r.name), paid = [];
  ['main', 'members'].forEach(t => { const PY = P.PAY[t]; paid.push(...(PY.sigReward || []), ...(PY.worldReward || [])); if (PY.finish) paid.push(PY.finish); if (PY.treat) paid.push(PY.treat.reward); });
  paid.push(P.PAY.secret.allReward);
  const bare = paid.map(n => n.replace(' (Members only)', ''));
  claim(bare.every(n => names.includes(n)) && names.every(n => bare.includes(n)), `every name the tours pay (${paid.length}) is one reward item, and every item is paid by a tour`);
  claim(new Set(items.map(r => r.key)).size === items.length && items.every(r => /^(hw|ew|bl|ct|pu|tp):pp[a-z]+$/.test(r.key)), 'each maps to its own pp item key (cat:id)');
  claim(paid.includes('Hallows Lantern Ball (Members only)') && !paid.some(n => /Jack-o/.test(n)), 'the Members candy bag pays the Hallows Lantern Ball, not a second Jack-o-Lantern');
  const had = globalThis.localStorage, mem = {};
  globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const owns = rec => { if (rec) mem.bag_ppt_v1 = JSON.stringify(rec); else delete mem.bag_ppt_v1; return items.filter(r => P.rewardOwned(r.key)).map(r => r.name); };
  claim(owns(null).length === 0, 'a fresh record owns none');
  claim(owns({ v:2, tours:{ main:{ wpaid:{ 0:1 } } } }).join() === 'Clubhouse Visor,Clubhouse Cleats', 'world 1 cleared owns the Clubhouse Visor and the Clubhouse Cleats');
  claim(owns({ v:2, tours:{ main:{ best:{ 18:3 } } } }).join() === 'Clubhouse Visor,Clubhouse Cleats', 'world 1\'s signature hole beaten owns the same two, payout or not (a tester\'s old record)');
  claim(owns({ v:2, tours:{ main:{ best:{ 18:9 } } } }).length === 0, 'the signature hole over par owns nothing');
  const old = { 'Clubhouse Polo':'Clubhouse Cleats', 'Sprinkle Trail':'Sprinkle Ball', 'High Score Celebration':'Pixel Shades', 'Treasure Trail':'Pirate Eyepatch',
    'Eruption Celebration':'Lava Rock Cleats', 'Rainbow Trail':'Aviator Goggles', 'Footprint Trail':'Dino Claw Cleats', 'Thaw Celebration':'Snow Goggles',
    'Phantom Trail (Members only)':'Phantom Mask', 'Jack-o’-Lantern Ball (Members only)':'Hallows Lantern Ball' };
  claim(Object.keys(old).every(o => owns({ v:2, tours:{}, rewards:[o] }).join() === old[o]), 'each old reward name on a saved record owns its new item');
  const nine = {}; for (let i = 1; i <= 9; i++) nine[i] = 1;
  claim(owns({ v:2, tours:{ members:{ treat:nine } } }).join() === 'Hallows Lantern Ball', 'a full candy bag owns the Hallows Lantern Ball');
  const ten = {}; for (let i = 1; i <= P.PAY.secret.ten; i++) ten[i] = 1;
  claim(owns({ v:2, tours:{ secret:{ paid:ten } } }).join() === 'Diamond Putter', `${P.PAY.secret.ten} secret holes beaten owns the Diamond Putter`);
  delete ten[P.PAY.secret.ten]; claim(owns({ v:2, tours:{ secret:{ paid:ten } } }).length === 0, 'one fewer owns nothing');
  const hints = items.map(r => P.rewardHint(r.key));
  claim(hints.every(h => / in Putt Putt\./.test(h) && !new RegExp('[' + String.fromCharCode(8211, 8212) + ']').test(h)), 'every item says where to win it, with no dash');
  if (had === undefined) delete globalThis.localStorage; else globalThis.localStorage = had;
}

/* ======================================================================== 2. THE REAL GREENS */
head('2. THE REAL GREENS');
/* The courses are read out of the game itself, so a course added to the Daily rotation is checked
   here the day it lands. The greens are built from a stand-in for hvGeom with the same shape rules
   (an irregular ellipse in yards); the browser half below builds them off the real one. */
const SRC = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const COURSES = (() => {
  const i = SRC.indexOf('const DAILY_COURSES=') + 20; let d = 0, j = i, q = false;
  for (; j < SRC.length; j++){ const c = SRC[j];
    if (q){ if (c === '\\'){ j++; continue; } if (c === '"') q = false; continue; }
    if (c === '"') q = true; else if (c === '{') d++; else if (c === '}'){ d--; if (!d){ j++; break; } } }
  return vm.runInNewContext('(' + SRC.slice(i, j) + ')');
})();
const keys = Object.keys(COURSES);
claim(keys.length > 30, `${keys.length} courses read from golf/index.html`);
const chars = keys.map(k => [k, P.greenCharacter(COURSES[k])]);
claim(chars.every(([, c]) => c.stimp >= 9.5 && c.stimp <= 14), 'every course rolls between 9.5 and 14 on the stimp');
const st = k => chars.find(c => c[0] === k)[1];
claim(st('Oakmont').stimp > st('Plantation Course at Kapalua').stimp, `Grindstone (${st('Oakmont').stimp.toFixed(1)}) runs faster than Trade Winds (${st('Plantation Course at Kapalua').stimp.toFixed(1)})`);
claim(st('Pinehurst No. 2').crown, 'Longleaf No. 2 has turtleback greens, because its blurb says so');
claim(st('St Andrews Old Course').humps, 'the Auld Links has humps');
function fakeSpec(k, idx){
  const r = P.mulberry(P.hstr(k + ':' + idx)), rx = (12 + r() * 6) * 3, ry = (10 + r() * 6) * 3, ph = [r() * 6.28, r() * 6.28, r() * 6.28], irr = 0.13 + r() * 0.15;
  const mod = (x, y) => { const a = Math.atan2(y / ry, x / rx); return 1 + irr * (Math.sin(a * 3 + ph[0]) * 0.55 + Math.sin(a * 2 + ph[1]) * 0.34 + Math.sin(a * 5 + ph[2]) * 0.22); };
  const ins = (x, y, m) => { const gd = x * x / (rx * rx) + y * y / (ry * ry), gm = mod(x, y); return gd <= gm * gm * m; };
  return { seed:P.hstr(k) ^ idx, name:COURSES[k].v, sub:'Hole ' + (idx + 1), rx, ry, inGreen:(x, y) => ins(x, y, 1), inFringe:(x, y) => ins(x, y, 1.32), wet:null,
    bunkers:[{ x:rx * 1.15, y:ry * 0.2, r:12, ry:9, ph:1 }],
    pins:[[0, ry * 0.5], [0, -ry * 0.5], [-rx * 0.5, 0], [rx * 0.5, 0]], character:P.greenCharacter(COURSES[k]) };
}
let pinsFlat = 0, pinsAll = 0, spotsOk = 0, spotsAll = 0, oneputts = 0, tried = 0, worst = 0, worstAt = '';
const pick = keys;
for (const k of pick){
  for (let h = 0; h < 2; h++){
    const spec = fakeSpec(k, h);
    for (let pin = 0; pin < 4; pin++){
      const C = P.buildReal(spec, { pin });
      pinsAll++;
      const g = Math.hypot(C.field.gx(C.cup[0], C.cup[1]), C.field.gy(C.cup[0], C.cup[1]));
      if (g < 0.03) pinsFlat++; if (g > worst){ worst = g; worstAt = `${k} hole ${h + 1} pin ${pin}`; }
      if (pin !== 0) continue;
      const rnd = P.mulberry(P.hstr(k + h));
      for (const ft of [8, 20, 35]){
        spotsAll++; const sp = P.spotFor(C, ft, rnd); if (!sp) continue; spotsOk++;
        if (ft !== 8) continue;
        // an 8 footer is makeable: somewhere in a fan of aims and weights a putt drops
        tried++;
        const base = Math.atan2(C.cup[1] - sp[1], C.cup[0] - sp[0]);
        let made = false;
        for (let da = -0.7; da <= 0.7 && !made; da += 0.015) for (let f = 2; f <= 16 && !made; f += 0.4){
          const v = P.speedFor(C, f), r = P.simulate(C, sp[0], sp[1], Math.cos(base + da) * v, Math.sin(base + da) * v, 0);
          if (r.holed) made = true; }
        if (made) oneputts++;
      }
    }
  }
}
claim(pinsFlat === pinsAll, `every pin is cut where the green is under 3% (${pinsFlat}/${pinsAll}; steepest ${(worst * 100).toFixed(1)}% at ${worstAt})`);
claim(spotsOk / spotsAll > 0.95, `a ball spot is found at 8, 20 and 35 ft (${spotsOk}/${spotsAll})`);
claim(oneputts === tried, `every 8 footer can be holed (${oneputts}/${tried})`);

/* ======================================================================== 3. MINI GOLF: SOLVED */
/* walking distance to the cup over the course, round walls and blocks, through tunnels */
function geodesic(C){
  const res = 0.5, b = C.bounds, nx = Math.ceil((b[2] - b[0]) / res) + 1, ny = Math.ceil((b[3] - b[1]) / res) + 1;
  const pass = new Uint8Array(nx * ny), D = new Float32Array(nx * ny).fill(1e9);
  const solid = (x, y) => C.blocks.some(r => P.inBlock(r, x, y, 0.1)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + 0.1);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const x = b[0] + i * res + 0.0731, y = b[1] + j * res + 0.0731, m = C.mats.at(x, y);
    pass[j * nx + i] = (m !== M.OUT && m !== M.WATER && !solid(x, y)) ? 1 : 0; }
  const idx = (x, y) => Math.round((y - b[1]) / res) * nx + Math.round((x - b[0]) / res);
  const q = [idx(C.cup[0], C.cup[1])]; D[q[0]] = 0;
  // portals run backward for this search: the exit cell reaches the entry cell
  const back = new Map(); C.portals.forEach(p => back.set(idx(p.bx, p.by), idx(p.ax, p.ay)));
  for (let h = 0; h < q.length; h++){ const o = q[h], i = o % nx, j = (o / nx) | 0, d = D[o];
    const nb = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    for (const [di, dj, w] of nb){ const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
      const o2 = jj * nx + ii; if (!pass[o2]) continue; const nd = d + w * res; if (nd < D[o2]){ D[o2] = nd; q.push(o2); } }
    for (const [ex, en] of back){ if (Math.abs((ex % nx) - i) <= 2 && Math.abs(((ex / nx) | 0) - j) <= 2 && D[en] > d + 1){ D[en] = d + 1; q.push(en); } } }
  return (x, y) => { const v = D[idx(x, y)]; return v === undefined ? 1e9 : v; };
}
function playShot(C, x, y, ang, ft, t0){ const v = P.speedFor(C, ft); return P.simulate(C, x, y, Math.cos(ang) * v, Math.sin(ang) * v, t0); }
let escapes = 0, stuck = 0;
function watch(r){ if (r.out) escapes++; if (r.t > 23.9) stuck++; return r; }
/* the fewest strokes the solver finds, up to `cap` */
function solve(C, cap){
  const geo = geodesic(C), t0s = C.movers.length ? [0, 0.9, 1.7] : [0];
  let frontier = [{ x:C.tee[0], y:C.tee[1], t:0 }], aces = 0, total = 0;
  for (let s = 1; s <= cap; s++){
    const next = [];
    for (const f of frontier){
      const fine = s > 1, base = Math.atan2(C.cup[1] - f.y, C.cup[0] - f.x);
      for (const t0 of t0s){
        const angs = [];
        if (fine) for (let a = -1.2; a <= 1.2; a += 0.012) angs.push(base + a);
        for (let a = 0; a < 360; a += fine ? 4 : 2.5) angs.push(a * Math.PI / 180);
        for (const ang of angs) for (let ft = 2; ft <= 46; ft += fine ? 1 : 2){
          const r = watch(playShot(C, f.x, f.y, ang, ft, t0 + f.t)); total++;
          if (r.holed){ if (s === 1) aces++; else return { strokes:s, aces, total }; continue; }
          if (r.water || r.out) continue;
          next.push({ x:r.rest[0], y:r.rest[1], t:f.t + r.t + 2, d:geo(r.rest[0], r.rest[1]) });
        }
      }
      if (s === 1 && aces) return { strokes:1, aces, total };
    }
    next.sort((a, b) => a.d - b.d);
    const keep = []; for (const n of next){ if (keep.length >= 5) break; if (keep.every(k => Math.hypot(k.x - n.x, k.y - n.y) > 1.2)) keep.push(n); }
    frontier = keep;
  }
  return { strokes:Infinity, aces, total };
}
/* THE TOUR'S RULE IS UNDER PAR, so a Tour hole is only fair if a skilled player can get round in
   par - 1 without luck. solve.mjs searches for that line (a holing putt only counts if the putts either
   side of it mostly hole too) and records it in routes.json; this file REPLAYS it, which takes seconds
   rather than the best part of an hour. A hole edited since its route was found fails here until
   `node golf/putt/solve.mjs --tour main --only N --write` is run again. */
function checkHole(C, label){
  claim(C.mats.at(C.tee[0], C.tee[1]) === M.GREEN && C.mats.at(C.cup[0], C.cup[1]) === M.GREEN, `${label}: the tee and the cup are on the carpet`);
  const r = solve(C, C.par);
  claim(r.strokes <= C.par, `${label}: holed in ${r.strokes === Infinity ? 'more than ' + C.par : r.strokes} (par ${C.par}, ${r.total} shots searched)`);
  return r;
}
if (!QUICK){
  head('3. EVERY THEMED HOLE, PLAYED TO PAR');
  for (const th of P.CAL_THEMES){
    const holes = P.themedCourse(th);
    claim(holes.length === 9 && P.THEMES[th].holes.length === 9, `${P.THEMES[th].name} has nine holes and nine names`);
    let par = 0;
    for (const d of holes){ const C = P.buildFrom(d); par += C.par; checkHole(C, `${P.THEMES[th].name} ${d.n} ${d.name} (${d.tpl})`); }
    claim(par >= 20 && par <= 28, `${P.THEMES[th].name} plays to a par of ${par}`);
  }
  head('3b. BOTH TOURS: EVERY HOLE BEATEN UNDER PAR, WITHOUT LUCK, BY ITS RECORDED ROUTE');
  const ROUTES = JSON.parse(fs.readFileSync(new URL('./routes.json', import.meta.url), 'utf8'));
  /* NO ROUTE IS STRONGER THAN A PLAYER CAN HIT. The power bar tops out at P.MAX_FT on a mini hole, and a route at 44 ft
     once showed an ace on Double Loop that full power could not make (the owner, 2026-10-19). */
  { const over = []; for (const [k, L] of Object.entries(ROUTES)) (L || []).forEach((u, i) => { if (Array.isArray(u) && u[1] > P.MAX_FT + 1e-9) over.push(k + ' putt ' + (i + 1) + ' at ' + u[1] + ' ft'); });
    claim(P.MAX_FT === 42 && over.length === 0, `every recorded putt is within the power bar (${P.MAX_FT} ft)` + (over.length ? ': ' + over.slice(0, 6).join(', ') + (over.length > 6 ? ' and ' + (over.length - 6) + ' more' : '') : '')); }
  /* THREE STARS HAS TO BE MAKEABLE. It is two under par, so on a par 3 it is the ace. Of the routes a
     hole carries (the obvious one, the secret one, and the ace the solver looks for apart, :3), one has
     to reach three stars and replay with the room for error every recorded putt gets. A star a player
     can see and never earn is the unearnable badge in a different coat. */
  const threeStars = (TR, n, C, L) => { const want = P.threeOf(L.par, L.three);
    const ok = ['', ':sc', ':3'].map(k => ROUTES[TR.id + ':' + n + k]).filter(l => l && l.length <= want).find(l => !replayRoute(C, l));
    claim(!!ok && P.starsOf(ok.length, L.par, L.three) === 3, `${TR.id} ${n} ${P.levelName(n, TR.id)}: three stars (${want === 1 ? 'an ace' : want + ' strokes'}) has a route that replays with room for error`); };
  const TM = P.TOURS.main, TB = P.TOURS.members, Cn = P.PAY;
  claim(TM.levels.length === 576 && TM.worlds.length === 32 && TM.per === 18, `the main tour is 360 holes in ${TM.worlds.length} worlds of ${TM.per}`);
  /* THE EXPEDITION'S ALBUM (Loch Ness on): each expedition world hides its camera sightings on its own walks, never on a gym's walk
     with a second one or the world's first, each with its painter. A photo taken is kept the way the trail finds are: the record's
     list only grows when two copies are merged, the walk's own record marks it found, and the server's progress count includes it.
     Nothing about the album opens by itself: it is behind its button in the Bag. */
  { const SG = P.SIGHTINGS, EX = P.EXPEDITION, out = [];
    for (const th of EX){ const w = TM.worlds.findIndex(W => W.theme === th), L = SG[th] || [];
      L.forEach(g => { const lo = P._loot('main', w * 18 + g.walk); if (!lo.sight || lo.sight.id !== th + ':' + g.id || g.walk < 2 || g.walk > 18) out.push(th + ':' + g.id); }); }
    const all = EX.reduce((a, th) => a.concat((SG[th] || []).map(g => th + ':' + g.id)), []), uniq = new Set(all).size === all.length;
    const a = { v:2, tours:{}, trail:{ 'main:454':{ cm:1 } }, cam:['lochness:humps'] }, b = { v:2, tours:{}, trail:{}, cam:['lochness:neck'] }, m = P._merge(JSON.parse(JSON.stringify(b)), a);
    const SRC = fs.readFileSync(new URL('./putt.js', import.meta.url), 'utf8'), behind = /data-alb>Open the album</.test(SRC) && (SRC.match(/albumSheet\(\)/g) || []).length === 3;   // its definition, its button and the checks' hook: nothing else calls it
    claim(EX[0] === 'lochness' && all.length >= 3 && uniq && !out.length && m.cam.length === 2 && m.trail['main:454'].cm === 1 && P._prog(m) > P._prog(b) && behind,
      `the Cryptid Expedition's ${all.length} camera sightings are each on their own walk (${EX.join(', ')}), a photo is kept and merged like a trail find and counts toward the saved progress, and the album opens only from its button in the Bag` + (out.length ? ' (' + out.join(', ') + ')' : '')); }
  /* LONDON'S CASEBOOK (World 30): the walks are a clue hunt on the sightings' own machinery. Each clue is on its own walk, never a
     gym's or the world's first, each with its sketch; it is a clue (picked up, not photographed) and goes in the casebook, so the
     Expedition album's count leaves it out; and the casebook opens only from its own button in the Bag. */
  { const SG = P.SIGHTINGS, CB = P.CASEBOOK || [], out = [];
    for (const th of CB){ const w = TM.worlds.findIndex(W => W.theme === th), L = SG[th] || [];
      L.forEach(g => { const lo = P._loot('main', w * 18 + g.walk); if (w < 0 || !lo.sight || !lo.sight.clue || lo.sight.id !== th + ':' + g.id || g.walk < 2 || g.walk > 17 || g.walk === 9) out.push(th + ':' + g.id); }); }
    const all = CB.reduce((a, th) => a.concat((SG[th] || []).map(g => th + ':' + g.id)), []), notAlbum = CB.every(th => P.EXPEDITION.indexOf(th) < 0);
    const SRC = fs.readFileSync(new URL('./putt.js', import.meta.url), 'utf8'), behind = /data-case>Open the casebook</.test(SRC) && (SRC.match(/caseSheet\(\)/g) || []).length === 3;
    claim(CB[0] === 'london' && all.length >= 4 && new Set(all).size === all.length && !out.length && notAlbum && behind,
      `London's casebook holds ${all.length} clues, each on its own walk and none on a gym's, picked up as clues and kept apart from the Expedition album, and it opens only from its button in the Bag` + (out.length ? ' (' + out.join(', ') + ')' : '')); }
  claim(TB.levels.length === 36 && TB.worlds.length === 4 && TB.per === 9 && TB.members && TB.worlds[2].id === 'monster' && TB.worlds[3].id === 'frost', `the Members Tour is 36 holes in ${TB.worlds.length} worlds of ${TB.per}, Monster Castle the third and The Frosty Hollow the fourth`);
  claim(TM.worlds.every(W => P.CAL_THEMES.indexOf(W.theme) < 0), 'the main tour wears none of the calendar themes, which belong to the passes (' + TM.worlds.map(W => W.theme).join(', ') + ')');
  for (const TR of [TM, TB]){
    claim(TR.levels.every((L, i) => !!L.sig === ((i + 1) % TR.per === 0)), `${TR.name}: the last hole of each world, and only it, is a signature hole`);
    claim(TR.levels.every((L, i) => i === 0 || L.par >= 3), `${TR.name}: no par under 3`);
    const shapes = new Set(), secrets = {}, wet = [];
    for (let n = 1; n <= TR.levels.length; n++){ const L = TR.levels[n - 1], C = P.buildLevel(n, TR.id), name = `${TR.id} ${n} ${P.levelName(n, TR.id)}`;
      shapes.add(JSON.stringify((C.polys || [C.poly]).map(q => q.map(p => p.map(v => Math.round(v * 2))))) + C.cup.join() + C.bumpers.length + C.blocks.length + C.movers.length + C.zones.length + C.portals.length + C.loops.length + C.ramps.length);
      // EVERY HOLE HAS SOMETHING IN IT: an obstacle, a puzzle or a moving part, never bare carpet
      const kit = C.bumpers.length + C.blocks.length + C.movers.length + C.portals.length + C.loops.length + C.ramps.length + C.bridges.length + C.turns.length + (C.belts || []).length + (C.ferries || []).length + (C.mill ? 1 : 0) + C.zones.length;
      claim(kit > 0, `${name}: has an obstacle`);
      claim(C.mats.at(C.tee[0], C.tee[1]) === M.GREEN && C.mats.at(C.cup[0], C.cup[1]) === M.GREEN, `${name}: tee and cup on the carpet`);
      /* THE OBVIOUS ROUTE never goes through the hole's secret, and it is a birdie: par is that route
         plus one. A hole with a secret also carries the secret route, which has to be strictly shorter
         and has to use it, so the hole that rewards looking harder really does pay in strokes. */
      const line = ROUTES[TR.id + ':' + n], why = line ? replayRoute(C, line, 'obvious') : 'no route recorded';
      claim(!why && (line.length === L.par - 1 || (L.par === 3 && line.length === 1)), `${name}: the obvious route is a birdie: ${line ? line.length : '?'} putts against par ${L.par}, with room for error` + (why ? ': ' + why : ''));
      if ((C.secret || []).length){ secrets[n] = 1; const sl = ROUTES[TR.id + ':' + n + ':sc'], sw = sl ? replayRoute(C, sl, 'secret') : 'no secret route recorded';
        claim(!sw && line && sl.length < line.length, `${name}: the secret line is shorter: ${sl ? sl.length : '?'} putts against ${line ? line.length : '?'}` + (sw ? ': ' + sw : '')); }
      threeStars(TR, n, C, L);
      // A PERSON IS A COUPLE OF DEGREES OFF. No putt on the obvious route may put that person in the water or off the course more than a third of the time
      if (line && !why){ const hz = hazardRates(C, line, 80), worst = Math.max(...hz); wet.push(worst); claim(worst <= 0.34, `${name}: a slightly off putt on the obvious route stays dry (${hz.map(h => Math.round(h * 100) + '%').join(' ')})`); } }
    /* NO TUNNELS. A pipe that carried the ball out of sight to a spot beside the cup handed out aces and
       read as a trick, so the tours have none: tiers are joined by a ramp lane (climb) or a jump, and a long
       hole's secret is a kicker in plain sight. Every world still hides at least one secret line. */
    /* The Members worlds are nine holes each, every cup in a pen, so a shortcut that saves a stroke rarely
       exists there; the Members Tour as a whole keeps at least one. The main tour asks it of every world. */
    if (TR.members) claim(Object.keys(secrets).length >= 1, `${TR.name}: the tour hides at least one secret line (${Object.keys(secrets).length} in all)`);
    else claim(TR.worlds.every((W, w) => { let k = 0; for (let n = w * TR.per + 1; n <= (w + 1) * TR.per; n++) k += secrets[n] || 0; return k >= 1; }), `${TR.name}: every world hides at least one secret line (${Object.keys(secrets).length} in all)`);
    /* NO LITTLE DOOR SHUTS A BALL IN (Wonderland). A small ball passes a little door and the next putt is the ball's own size again,
       so from either side of every little door, with every little door shut, the cup or a DRINK ME bottle must still be in reach:
       a walk on a quarter foot grid round the blocks and bumpers, never over the hazard or off the course. */
    { const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); if (!(C.wees || []).length) continue;
        const res = 0.25, b = C.bounds, nx = Math.ceil((b[2] - b[0]) / res) + 1, ny = Math.ceil((b[3] - b[1]) / res) + 1, ok = new Uint8Array(nx * ny);
        const cross = (x0, y0, x1, y1) => C.wees.some(w => { const d = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
          return d(w.ax, w.ay, w.bx, w.by, x0, y0) * d(w.ax, w.ay, w.bx, w.by, x1, y1) < 0 && d(x0, y0, x1, y1, w.ax, w.ay) * d(x0, y0, x1, y1, w.bx, w.by) < 0; });
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++){ const x = b[0] + i * res + 0.0731, y = b[1] + j * res + 0.0731, m = C.mats.at(x, y);
          ok[j * nx + i] = m !== M.OUT && m !== M.WATER && !C.blocks.some(r => P.inBlock(r, x, y, P.BALL_R)) && !C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + P.BALL_R) ? 1 : 0; }
        const goal = (x, y) => Math.hypot(x - C.cup[0], y - C.cup[1]) < 0.6 || C.sizers.some(q => q.k === 1 && Math.hypot(x - q.x, y - q.y) < q.r);
        const reach = (sx, sy) => { const i0 = Math.round((sx - b[0] - 0.0731) / res), j0 = Math.round((sy - b[1] - 0.0731) / res); if (!ok[j0 * nx + i0]) return true; const seen = new Uint8Array(nx * ny), q = [j0 * nx + i0]; seen[q[0]] = 1;
          for (let h = 0; h < q.length; h++){ const o = q[h], i = o % nx, j = (o / nx) | 0, x = b[0] + i * res + 0.0731, y = b[1] + j * res + 0.0731; if (goal(x, y)) return true;
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const i2 = i + di, j2 = j + dj; if (i2 < 0 || j2 < 0 || i2 >= nx || j2 >= ny) continue; const o2 = j2 * nx + i2; if (seen[o2] || !ok[o2]) continue;
              if (cross(x, y, b[0] + i2 * res + 0.0731, b[1] + j2 * res + 0.0731)) continue; seen[o2] = 1; q.push(o2); } } return false; };
        for (const w of C.wees){ const mx = (w.ax + w.bx) / 2, my = (w.ay + w.by) / 2, L = Math.hypot(w.bx - w.ax, w.by - w.ay), ux = -(w.by - w.ay) / L, uy = (w.bx - w.ax) / L;
          if (!reach(mx + ux * 0.4, my + uy * 0.4) || !reach(mx - ux * 0.4, my - uy * 0.4)) bad.push(n); } }
      claim(!bad.length, `${TR.name}: from either side of every little door the cup or a DRINK ME bottle is in reach, so none shuts a ball in` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    /* NO LOOKING-GLASS THROWS A BALL INTO A WALL OR THE WATER. A ball comes out of a glass at the mirror image of where it went in,
       so every point a ball can be just past the glass on either side (its whole length, a third of a foot out) must be on the
       course, dry, and clear of every block and bumper: then whatever goes in comes out somewhere it can roll on, and back. */
    { const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const g of C.glasses || []){
        let ok = true; for (let f = 0.12; f <= 0.881 && ok; f += 0.04) for (const sd of [-0.34, 0.34]){ const x = g.ax + (g.bx - g.ax) * f + g.nx * sd, y = g.ay + (g.by - g.ay) * f + g.ny * sd, m = C.matFn(x, y);
          if (m === M.OUT || m === M.WATER || C.blocks.some(r => P.inBlock(r, x, y, P.BALL_R)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + P.BALL_R)){ ok = false; break; } }
        if (!ok) bad.push(n); } }
      claim(!bad.length, `${TR.name}: past every looking-glass, on both sides, the ball comes out on dry open course` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    /* NO BEANSTALK SHUTS A BALL IN OR THROWS IT IN THE WATER. A stalk out on the carpet pushes a ball off its line to one side or the
       other, so along its reach (up to the last tenth or so, where a stalk that closes a gap meets the far wall), on both sides,
       just past its thickness, the course must be dry, open carpet: a ball the stalk grows into is set down where it can roll on. A stalk laid over the water must reach from dry ground to dry ground (its root
       and its full tip on dry carpet) with every leaf on the course, so while it is out there is a way across and never a dead end;
       and a ball that stops on its leaves is lost, so no putt is ever played from one. */
    { const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const q of C.stalks || []){ let ok = true;
        const at = (al, sd) => [q.x + q.ux * al - q.uy * sd, q.y + q.uy * al + q.ux * sd], open = (x, y) => { const m = C.matFn(x, y); return m !== M.OUT && m !== M.WATER && !C.blocks.some(r => P.inBlock(r, x, y, P.BALL_R)) && !C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + P.BALL_R); };
        if (q.k === 'w'){ for (let f = 0.15; f <= 0.851 && ok; f += 0.05) for (const sd of [-1, 1]){ const p = at(q.L * f, sd * (q.sw / 2 + P.BALL_R + 0.12)); if (!open(p[0], p[1])){ ok = false; break; } } }
        else { const a = at(-0.3, 0), b = at(q.L + 0.05, 0); ok = C.matFn(a[0], a[1]) !== M.WATER && C.matFn(a[0], a[1]) !== M.OUT && C.matFn(b[0], b[1]) !== M.WATER && C.matFn(b[0], b[1]) !== M.OUT;
          for (let f = 0; f <= 1.001 && ok; f += 0.1) for (const sd of [-q.bw, 0, q.bw]){ const p = at(q.L * f, sd); if (C.matFn(p[0], p[1]) === M.OUT){ ok = false; break; } } }
        if (!ok) bad.push(n + (q.k === 'w' ? ' wall' : ' bridge')); } }
      claim(!bad.length, `${TR.name}: every beanstalk sets a ball it grows into down on dry open course, and every stalk over the water reaches dry ground at both ends` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    /* NOTHING IS CAUGHT BETWEEN HER AND A WALL (Loch Ness). Her hump is solid and moving, so her whole course keeps clear of every rail,
       block and bumper by more than her hump and a ball's width: a ball she meets is pushed into open carpet, never pinned. Her course
       is on the course (never out of bounds), and she is under for part of every period, so there is always a moment to cross. */
    { const seg = (px, py, ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / l2)); return Math.hypot(px - ax - ex * t, py - ay - ey * t); };
      const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const k of C.wakes || []){ const need = k.r + 2 * P.BALL_R + 0.1; let ok = true;
        for (const q of k.q){ if (C.matFn(q[0], q[1]) === M.OUT || C.edges.some(e => seg(q[0], q[1], e[0], e[1], e[2], e[3]) < need) || C.blocks.some(r => P.inBlock(r, q[0], q[1], need)) || C.bumpers.some(u => Math.hypot(q[0] - u.x, q[1] - u.y) < u.r + need)){ ok = false; break; } }
        if (!ok || !(k.period > k.len / k.v + 0.5)) bad.push(n); } }
      claim(!bad.length, `${TR.name}: her course keeps clear of every rail, block and bumper by more than her hump and a ball, and she is under for part of every period` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    /* EVERY PRINT IS ON OPEN SNOW (the Himalayas). A print is a hollow that holds a slow ball until it fills, so every one of them
       lies wholly on the course, off the water, clear of every rail, block and bumper by more than a ball (a ball held in it is never
       held against anything), clear of the tee and of the cup, and the snow is smooth for part of every period, so there is always
       a moment to cross clean. */
    { const seg = (px, py, ax, ay, bx, by) => { const ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1e-9, t = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / l2)); return Math.hypot(px - ax - ex * t, py - ay - ey * t); };
      const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const k of C.yetis || []){ const need = 2 * P.BALL_R + 0.15; let ok = true;
        for (const p of k.prints){ for (let a = 0; a < 6.283 && ok; a += 0.393){ const x = p.x + Math.cos(a) * k.rl * p.ux - Math.sin(a) * k.rw * p.uy, y = p.y + Math.cos(a) * k.rl * p.uy + Math.sin(a) * k.rw * p.ux, m = C.matFn(x, y);
            if (m === M.OUT || m === M.WATER || C.edges.some(e => seg(x, y, e[0], e[1], e[2], e[3]) < need) || C.blocks.some(r => P.inBlock(r, x, y, need)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + need)) ok = false; }
          if (Math.hypot(p.x - C.cup[0], p.y - C.cup[1]) < k.rl + 2 || Math.hypot(p.x - C.tee[0], p.y - C.tee[1]) < k.rl + 2) ok = false; }
        if (!ok || !(k.period > k.run + 0.5)) bad.push(n); } }
      claim(!bad.length, `${TR.name}: every yeti's print lies on open snow clear of every rail, block and bumper, the tee and the cup, and the snow is smooth for part of every period` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    /* EVERY HIGH WIRE IS A FAIR WAY OVER THE NET (the Big Top). Each end of a wire is a mouth on the net's edge: carpet just before
       it and net just past it, with a clear run of carpet up to it (no rail, block or bumper within reach of its mouth for two feet
       back), the net under its whole length, and open carpet past the far end to step off onto. And a ball sent onto it from either
       end, at any pace from a crawl to a hard putt, either steps off onto the course or is in the net: it never stays on the wire. */
    { const bad = [], why = {}; let any = false;
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const k of C.wires || []){ any = true; let w = '';
        for (const [ex, ey, dx, dy] of [[k.a[0], k.a[1], k.ux, k.uy], [k.b[0], k.b[1], -k.ux, -k.uy]]){ const lx = -dy, ly = dx, mt = (s, l) => C.matFn(ex + dx * s + lx * l, ey + dy * s + ly * l);
          if (mt(-0.3, 0) !== M.GREEN && mt(-0.3, 0) !== M.MUD || mt(0.6, 0) !== M.WATER) w = w || 'a mouth not on the net\'s edge';
          for (let s = -2; s < 0 && !w; s += 0.25) for (let l = -(P.WIRE_CATCH + 0.2); l <= P.WIRE_CATCH + 0.2 && !w; l += 0.2){ const x = ex + dx * s + lx * l, y = ey + dy * s + ly * l;
            if (C.matFn(x, y) === M.OUT || C.blocks.some(r => P.inBlock(r, x, y, 0.1)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + 0.1)) w = 'something in the way of a mouth'; } }
        for (let s = 0.6; s < k.len - 0.6 && !w; s += 0.25) if (C.matFn(k.a[0] + k.ux * s, k.a[1] + k.uy * s) !== M.WATER) w = 'carpet under the wire';
        for (const [ex, ey, dx, dy] of [[k.b[0], k.b[1], k.ux, k.uy], [k.a[0], k.a[1], -k.ux, -k.uy]]) for (let s = 0.1; s < 1.5 && !w; s += 0.2){ const x = ex + dx * s, y = ey + dy * s, m = C.matFn(x, y); if (m === M.OUT || m === M.WATER || C.blocks.some(r => P.inBlock(r, x, y, 0.1))) w = 'no platform past an end'; }
        for (const [ex, ey, dx, dy] of [[k.a[0], k.a[1], k.ux, k.uy], [k.b[0], k.b[1], -k.ux, -k.uy]]) for (const ft of [4, 8, 12, 18, 26]) if (!w){ const v = P.speedFor(C, ft), r = P.simulate(C, ex - dx * 0.4, ey - dy * 0.4, dx * v, dy * v, 0);
          const sOn = (r.rest[0] - k.a[0]) * k.ux + (r.rest[1] - k.a[1]) * k.uy, lOn = Math.abs(-(r.rest[0] - k.a[0]) * k.uy + (r.rest[1] - k.a[1]) * k.ux);
          if (r.t > P.MAX_T - 1 || (!r.water && !r.out && sOn > 0.05 && sOn < k.len - 0.05 && lOn < 0.3)) w = 'a ball stays on the wire'; }
        if (w){ bad.push(n); why[n] = w; } } }
      if (any) claim(!bad.length, `${TR.name}: every high wire's ends are mouths on the net's edge with a clear run up and a platform past them, the net under its whole length, and a ball sent onto it from either end steps off or drops in the net` + (bad.length ? ' (' + bad.map(n => n + ' ' + why[n]).join(', ') + ')' : '')); }
    /* EVERY FORESHORE IS FAIR AND KEEPS NO BALL (London). Each tide's shore lies on open carpet (no fixed water, no block and no
       bumper below its high water mark, where it runs under the railings only the course counts), its river side
       against the Thames, and the tee and the cup well clear of it.
       And a ball left anywhere on it, at any moment of the clock, waits for the tide and is in the river within one period: none is
       ever kept on the shore, so no hole can leave a player with a ball that never comes to rest. */
    { const bad = [], why = {}; let any = false, worst = 0;
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const q of C.tides || []){ any = true; let w = '';
        for (let y = q.y0 + 0.2; y < q.y1 && !w; y += 0.4) for (let x = q.x0 + 0.2; x < q.x1 && !w; x += 0.4){ if (P.tideH(q, x, y) >= 9) continue; const m = C.matFn(x, y);
          if (m === M.OUT) continue; if (m === M.WATER) w = 'fixed water on the shore'; else if (C.blocks.some(r => P.inBlock(r, x, y, 0.1)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + 0.1)) w = 'something standing on the shore'; }
        const ux = q.side === 'l' ? -1 : q.side === 'r' ? 1 : 0, uy = q.side === 't' ? -1 : q.side === 'b' ? 1 : 0; let wetAt = 0;
        for (let v = 0.1; v < 0.95; v += 0.2){ const x = ux ? (ux < 0 ? q.x0 : q.x1) + ux * 0.4 : q.x0 + (q.x1 - q.x0) * v, y = uy ? (uy < 0 ? q.y0 : q.y1) + uy * 0.4 : q.y0 + (q.y1 - q.y0) * v; if (C.matFn(x, y) === M.WATER) wetAt++; }
        if (!w && wetAt < 3) w = 'its river side is not against the river';
        if (!w && [C.tee, C.cup].some(p => Math.hypot(Math.max(q.x0 - p[0], 0, p[0] - q.x1), Math.max(q.y0 - p[1], 0, p[1] - q.y1)) < 2)) w = 'the tee or the cup by the shore';
        for (let t = 0; t < q.period && !w; t += q.period / 7) for (let k = 0; k < 9 && !w; k++){ const x = q.x0 + (q.x1 - q.x0) * ((k * 0.37 + 0.1) % 1), y = q.y0 + (q.y1 - q.y0) * ((k * 0.61 + 0.2) % 1);
          if (P.tideH(q, x, y) >= 9 || C.matFn(x, y) === M.OUT) continue; const r = P.simulate(C, x, y, 0, 0, t); if (!r.water || r.t > q.period + 0.05) w = 'a ball left on it is kept'; else worst = Math.max(worst, r.t); }
        if (w){ bad.push(n); why[n] = w; } } }
      if (any) claim(!bad.length, `${TR.name}: every foreshore lies on open carpet against the river, clear of the tee and the cup, and a ball left on it at any moment is taken by the tide (at worst ${worst.toFixed(1)} s)` + (bad.length ? ' (' + bad.map(n => n + ' ' + why[n]).join(', ') + ')' : '')); }
    /* EVERY SKID ROAD IS OPEN AND NONE KEEPS A BALL (the Pacific Forest). Its log deck stands behind a rail, so a log is full size
       before it reaches the green; the whole sweep of its logs on the green is open carpet, off the water, clear of every block and
       bumper, the tee and the cup, and the far half of it is all on the course, so a ball carried to the foot is never pinned
       against a rail. And a ball left anywhere on the road, at any moment of its clock, is carried off it by the next log and
       rests on the course, dry, well inside the putt's time. So no ball ever rests where a log will roll. */
    { const bad = [], why = {}; let worst = 0, any = false;
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const k of C.skids || []){ any = true; const m = k.r + P.BALL_R + 0.05, lax = -k.uy, lay = k.ux, tip = k.v0 * P.LOG_RISE + 0.5 * k.acc * P.LOG_RISE * P.LOG_RISE + 0.15; let w = '';
        for (let s = -m; s <= k.len + m && !w; s += 0.25) for (let l = -(k.hl + m); l <= k.hl + m && !w; l += 0.25){ const x = k.a[0] + k.ux * s + lax * l, y = k.a[1] + k.uy * s + lay * l, mt = C.matFn(x, y);
          if (mt === M.OUT){ if (s > k.len / 2) w = 'its foot runs off the course'; continue; }
          if (s < tip) w = 'its deck is not behind a rail'; else if (mt === M.WATER) w = 'water on the road';
          else if (C.blocks.some(r => P.inBlock(r, x, y, 0.1)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + 0.1)) w = 'something on the road';
          else if (Math.hypot(x - C.cup[0], y - C.cup[1]) < 2 || Math.hypot(x - C.tee[0], y - C.tee[1]) < 2) w = 'the tee or the cup on the road'; }
        for (let s = 0.3; s < k.len + m && !w; s += 1.1) for (let l = -(k.hl + m) + 0.1; l < k.hl + m && !w; l += 0.7){ const x = k.a[0] + k.ux * s + lax * l, y = k.a[1] + k.uy * s + lay * l; if (C.matFn(x, y) === M.OUT) continue;
          for (let t0 = 0; t0 < k.period && !w; t0 += k.period / 6){ const r = P.simulate(C, x, y, 0, 0, t0); worst = Math.max(worst, r.t);
            if (r.water || r.out || r.t > P.MAX_T - 1 || C.skids.some(q => P.skidReach(q, r.rest[0], r.rest[1]))) w = 'a ball left on it is kept'; } }
        if (w){ bad.push(n); why[n] = w; } } }
      if (any) claim(!bad.length, `${TR.name}: every skid road's deck stands behind a rail and its sweep is open carpet, and a ball left on the road at any moment is carried off it and rests dry on the course (at worst ${worst.toFixed(1)} s)` + (bad.length ? ' (' + bad.map(n => n + ' ' + why[n]).join(', ') + ')' : '')); }
    /* EVERY BELL SWINGS CLEAR AND KEEPS NO BALL (Notre-Dame). The whole sweep of a bell's mouth, end to end of its swing, is open
       carpet on the course, off the water, clear of every block and bumper, the tee and the cup; and a ball left anywhere under its
       low sweep, at any moment of its clock, is knocked out of it and rests dry on the course well inside the putt's time. */
    { const bad = [], why = {}; let worst = 0, any = false;
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const q of C.bells || []){ any = true; const lx = -q.uy, ly = q.ux, sw = q.L * Math.sin(q.A), m = q.r + P.BALL_R; let w = '';
        for (let s2 = -sw - m; s2 <= sw + m && !w; s2 += 0.2) for (let l = -m; l <= m && !w; l += 0.2){ if (Math.hypot(Math.max(0, Math.abs(s2) - sw), l) > m) continue; const x = q.x + q.ux * s2 + lx * l, y = q.y + q.uy * s2 + ly * l, mt = C.matFn(x, y);
          if (mt === M.OUT) w = 'its swing runs off the course'; else if (mt === M.WATER) w = 'water under its swing';
          else if (C.blocks.some(r => P.inBlock(r, x, y, 0.02)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r)) w = 'something under its swing';
          else if (Math.hypot(x - C.cup[0], y - C.cup[1]) < 2 || Math.hypot(x - C.tee[0], y - C.tee[1]) < 2) w = 'the tee or the cup under its swing'; }
        for (let s2 = -q.ls; s2 <= q.ls + 0.01 && !w; s2 += q.ls / 2) for (const l of [-q.r * 0.6, 0, q.r * 0.6]){ if (w) break; const x = q.x + q.ux * s2 + lx * l, y = q.y + q.uy * s2 + ly * l;
          for (let t0 = 0; t0 < q.period && !w; t0 += q.period / 6){ const r = P.simulate(C, x, y, 0, 0, t0); worst = Math.max(worst, r.t);
            if (r.water || r.out || r.t > P.MAX_T - 1 || C.bells.some(b => P.bellReach(b, r.rest[0], r.rest[1]))) w = 'a ball left under it is kept'; } }
        if (w){ bad.push(n); why[n] = w; } } }
      if (any) claim(!bad.length, `${TR.name}: every bell's whole swing is open carpet clear of the tee and the cup, and a ball left under its low sweep at any moment is knocked out of it and rests dry on the course (at worst ${worst.toFixed(1)} s)` + (bad.length ? ' (' + bad.map(n => n + ' ' + why[n]).join(', ') + ')' : '')); }
    /* NO BALL RESTS IN QUICKSAND (Treasure Island). Every patch lies on open carpet on the course, a rail's width in from its edge,
       off the water, clear of every block and bumper and at least two feet from the tee and the cup; and a ball left anywhere in it
       goes down within a second, a stroke and back to where it was struck, so no putt ever ends in it and none starts there. */
    { const bad = [], why = {}; let worst = 0, any = false;
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const q of C.quicks || []){ any = true; let w = '';
        for (const [x, y] of P.quickRing(q, 48, 1)){ const mt = C.matFn(x, y);
          if (mt === M.OUT) w = 'it runs off the course'; else if (mt === M.WATER) w = 'water at its edge';
          else if (C.blocks.some(r => P.inBlock(r, x, y, 0.1)) || C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + 0.1)) w = 'something stands in it';
          else if (Math.hypot(x - C.cup[0], y - C.cup[1]) < 2 || Math.hypot(x - C.tee[0], y - C.tee[1]) < 2) w = 'the tee or the cup at its edge';
          else if ([[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(d => C.matFn(x + d[0], y + d[1]) === M.OUT)) w = 'it runs under a rail';
          if (w) break; }
        for (let x = q.x - q.R; x <= q.x + q.R && !w; x += 0.4) for (let y = q.y - q.R; y <= q.y + q.R && !w; y += 0.4){ if (!P.quickIn(q, x, y)) continue; const r = P.simulate(C, x, y, 0, 0, 0); worst = Math.max(worst, r.t);
          if (!r.water || !r.sunk || r.t > 1.2) w = 'a ball left in it is kept'; }
        if (w){ bad.push(n); why[n] = w; } } }
      if (any) claim(!bad.length, `${TR.name}: every patch of quicksand is open carpet on the course clear of the rails, the tee and the cup, and a ball left in it goes down in ${worst.toFixed(2)} s at most, so none ever rests there` + (bad.length ? ' (' + bad.map(n => n + ' ' + why[n]).join(', ') + ')' : '')); }
    /* NO RIVER SHUTS A BALL IN (The Mississippi). A river the rafts drift down cuts the course, and a raft is the only way over it, so
       every river must run in over one rail and out over another (both its ends off the course, so no raft comes or goes in the
       middle of the carpet), its rafts must reach from bank to bank, and along it there must be a crossing: a place where the course
       on both banks, just past the rafts' edges, is dry open carpet. Then from either bank a ball can always wait for a raft, and a
       ball never rests on one (RAFT_LOST), so there is nowhere a ball is left that is not a place to putt from. */
    { const bad = []; for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id); for (const d of C.drifts || []){
        const at = (s, lat) => { let best = null; for (let i = 0; i < d.q.length - 1; i++) if (d.S[i + 1] >= s){ const l = d.S[i + 1] - d.S[i] || 1e-9, u = (s - d.S[i]) / l, tx = (d.q[i + 1][0] - d.q[i][0]) / l, ty = (d.q[i + 1][1] - d.q[i][1]) / l;
          best = [d.q[i][0] + (d.q[i + 1][0] - d.q[i][0]) * u - ty * lat, d.q[i][1] + (d.q[i + 1][1] - d.q[i][1]) * u + tx * lat]; break; } return best || d.q[d.q.length - 1]; };
        const open = (x, y) => { const m = C.matFn(x, y); return m !== M.OUT && m !== M.WATER && !C.blocks.some(r => P.inBlock(r, x, y, P.BALL_R)) && !C.bumpers.some(u => Math.hypot(x - u.x, y - u.y) < u.r + P.BALL_R); };
        const ends = C.matFn(d.q[0][0], d.q[0][1]) === M.OUT && C.matFn(d.q[d.q.length - 1][0], d.q[d.q.length - 1][1]) === M.OUT;
        let cross = 0; for (let s = d.L / 2; s <= d.len - d.L / 2; s += 0.25){ const a = at(s, d.w / 2 + 0.6), b = at(s, -d.w / 2 - 0.6); if (open(a[0], a[1]) && open(b[0], b[1])) cross++; }
        const span = [-1, 1].every(sd => { const p = at(d.len / 2, sd * (d.w / 2 + 0.3)); return C.matFn(p[0], p[1]) !== M.WATER; });
        if (!ends || cross < 4 || !span) bad.push(n + (ends ? '' : ' ends') + (cross < 4 ? ' no crossing' : '') + (span ? '' : ' raft short')); } }
      claim(!bad.length, `${TR.name}: every river the rafts drift down runs in and out over the rails, its rafts reach bank to bank, and it has a crossing with dry open carpet on both banks` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    { const tun = []; for (let n = 1; n <= TR.levels.length; n++) if (P.buildLevel(n, TR.id).portals.length) tun.push(n); claim(!tun.length, `${TR.name}: no hole carries a tunnel` + (tun.length ? ' (' + tun.join(', ') + ')' : '')); }
    { const bad = TR.levels.map((L, i) => L.three && L.three !== L.par - 1 ? i + 1 : 0).filter(Boolean); claim(!bad.length, `${TR.name}: a hole's own three-star target is a birdie, never easier` + (bad.length ? ' (' + bad.join(', ') + ')' : '')); }
    const wm = wet.reduce((a, b) => a + b, 0) / Math.max(1, wet.length);
    claim(wm <= 0.1, `${TR.name}: on average the worst putt of a hole goes wet or out ${Math.round(wm * 100)}% of the time for a slightly off player`);
    claim(shapes.size === TR.levels.length, `${TR.name}: no two holes share a layout (${shapes.size} distinct)`);
    /* NO HOLE IS AN EARLIER HOLE RESKINNED. The check above keys a layout on its piece COUNTS, so one more rose bush (or one
       hedgehog for a column) is a new layout to it: World 22's and 23's signature holes were Olympus' Throne of Zeus with its
       columns and clouds swapped, and it passed. So a hole fails here when it has an earlier hole's SHELL (its rooms, to the half
       foot) and shares at least 70% of that hole's GEOMETRY, at least four things of it: its walls and blocks, its water, its
       mounds, its cup and its tee, to the half foot. The pen round the cup and the dish under it are the same on every hole, so
       they are left out; every piece, bumper, skin and decoration is left out too, so swapping them changes nothing. */
    { const r2 = v => Math.round(v * 2) / 2, all = [];
      for (let n = 1; n <= TR.levels.length; n++){ const C = P.buildLevel(n, TR.id), near = (x, y) => Math.hypot(x - C.cup[0], y - C.cup[1]) < 2.3, g = [];
        C.blocks.forEach(b => { if (!near((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2)) g.push('b' + [b.x0, b.y0, b.x1, b.y1].map(r2).join()); });
        C.zones.forEach(z => { if (z.m === M.WATER) g.push('w' + (z.t === 'rect' ? [z.x0, z.y0, z.x1, z.y1] : [z.x, z.y, z.r]).map(r2).join()); });
        (C.comps || []).forEach(c => { if (c.k === 'mound' && !near(c.x, c.y)) g.push('m' + [c.x, c.y, c.s, c.a].map(r2).join()); });
        g.push('c' + C.cup.map(r2).join(), 't' + C.tee.map(r2).join());
        all.push({ n, shell:JSON.stringify((C.polys || [C.poly]).map(q => q.map(p => p.map(r2)))), g }); }
      const shared = (a, b) => { const A = new Map(); a.forEach(x => A.set(x, (A.get(x) || 0) + 1)); let k = 0; b.forEach(x => { const v = A.get(x) || 0; if (v){ k++; A.set(x, v - 1); } }); return k; };
      /* THE LIVE NEAR-COPIES, LEFT AS THEY ARE (the owner's call, 2026-11-09: no hole that is live is changed). Each pair is
         [hole, the earlier hole it copies]; nothing new may join this list. */
      const GRANDFATHER = TR.id !== 'main' ? [] : [
        [228, 205],   // live, left as is by the owner's call
        [233, 215],   // live, left as is by the owner's call
        [252, 215],   // live, left as is by the owner's call
        [252, 233],   // live, left as is by the owner's call
        [282, 265],   // live, left as is by the owner's call
        [284, 269],   // live, left as is by the owner's call
        [329, 315],   // live, left as is by the owner's call
        [338, 316],   // live, left as is by the owner's call
        [339, 318],   // live, left as is by the owner's call
        [341, 319],   // live, left as is by the owner's call
        [347, 315],   // live, left as is by the owner's call
        [347, 329],   // live, left as is by the owner's call
        [349, 337],   // live, left as is by the owner's call
        [352, 341],   // live, left as is by the owner's call
        [367, 315],   // live, left as is by the owner's call
        [367, 329],   // live, left as is by the owner's call
        [367, 347],   // live, left as is by the owner's call
        [394, 364],   // live, left as is by the owner's call
        [395, 374],   // live, left as is by the owner's call
        [396, 378]    // live, left as is by the owner's call
      ], gf = new Set(GRANDFATHER.map(q => q.join('/'))), copies = [], allowed = [];
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++){ const A = all[i], B = all[j]; if (A.shell !== B.shell) continue;
        const k = shared(A.g, B.g); if (k >= 4 && k >= 0.7 * Math.max(A.g.length, B.g.length)){ const key = A.n + '/' + B.n; (gf.has(key) ? allowed : copies).push(key + ' (' + k + ' of ' + Math.max(A.g.length, B.g.length) + ')'); } }
      claim(!copies.length && allowed.length === gf.size, `${TR.name}: no hole is an earlier one reskinned, its shell and most of its walls, water, mounds, cup and tee` + (copies.length ? ': ' + copies.join(', ') : '') + (allowed.length !== gf.size ? ' (the grandfather list has a pair that no longer copies: ' + allowed.length + ' of ' + gf.size + ')' : ` (${gf.size} live pairs grandfathered)`)); }
    // HARDER AS IT GOES: each world packs more into a hole than the one before, and asks for more putts
    const per = (fn) => TR.worlds.map((W, w) => { let t = 0; for (let n = w * TR.per + 1; n <= (w + 1) * TR.per; n++) t += fn(n); return t / TR.per; });
    // a rail or a curb is something to aim at, not a set piece, so a thin block is not counted
    const kitAvg = per(n => { const C = P.buildLevel(n, TR.id); return C.bumpers.length + C.blocks.filter(r => Math.min(r.x1 - r.x0, r.y1 - r.y0) > 0.7).length + C.movers.length + C.portals.length + C.loops.length + C.ramps.length + C.bridges.length + C.turns.length + (C.belts || []).length + (C.ferries || []).length + (C.devils || []).length + (C.rings || []).length + (C.hazes || []).length + (C.beams || []).length + (C.hops || []).length + (C.cyclones || []).length + (C.eyes || []).length + (C.gazes || []).length + (C.lethes || []).length + (C.bolts || []).length + (C.sizers || []).length + (C.wees || []).length + (C.glasses || []).length + (C.stalks || []).length + (C.drifts || []).length + (C.wakes || []).length + (C.yetis || []).length + (C.skids || []).length + (C.wires || []).length + (C.tides || []).length + (C.bells || []).length + (C.quicks || []).length + (C.mill ? 1 : 0) + C.zones.length; });
    const parAvg = per(n => TR.levels[n - 1].par);
    claim(kitAvg.every((a, w) => !w || a > kitAvg[w - 1]), `${TR.name}: more set pieces a hole world by world (${kitAvg.map(a => a.toFixed(2)).join(', ')})`);
    /* The Members Tour's one trick worlds (Hallows Night, Monster Castle) are held to par 3 and a par 4 signature, its own and not
       harder (below), so a one trick world after Harvest Moon cannot ask for more putts than Hallows Night: there the climb is asked
       of the busiest world, and the main tour asks it of its last. */
    if (TR.members) claim(Math.max(...parAvg) > parAvg[0], `${TR.name}: a later world asks for more putts than the first (par ${parAvg.map(a => a.toFixed(2)).join(', ')})`);
    else claim(parAvg[parAvg.length - 1] > parAvg[0], `${TR.name}: the last world asks for more putts than the first (par ${parAvg.map(a => a.toFixed(2)).join(', ')})`);
  }
  /* THE LAB: the tester-only prototype world. Same rule as the tours (the obvious route is a birdie
     with room for error, a slightly off putt stays dry), and it pays nothing, so it can never be a
     way round the tour's economy. */
  { const TL = P.TOURS.lab;
    claim(TL && TL.lab && TL.levels.length === 8 && TL.worlds.length === 1 && TL.per === 8, 'the Lab is one world of eight prototype holes');
    claim(['hole', 'sig', 'ace', 'world'].every(k => Cn.lab[k] === 0), 'the Lab pays nothing');
    for (let n = 1; n <= TL.levels.length; n++){ const L = TL.levels[n - 1], C = P.buildLevel(n, 'lab'), name = `lab ${n} ${P.levelName(n, 'lab')}`;
      const line = ROUTES['lab:' + n], why = line ? replayRoute(C, line, 'obvious') : 'no route recorded';
      claim(!why && (line.length === L.par - 1 || (L.par === 3 && line.length === 1)), `${name}: the obvious route is a birdie: ${line ? line.length : '?'} putts against par ${L.par}` + (why ? ': ' + why : ''));
      if (line && !why){ const hz = hazardRates(C, line, 80), worst = Math.max(...hz); claim(worst <= 0.34, `${name}: a slightly off putt stays dry (${hz.map(h => Math.round(h * 100) + '%').join(' ')})`); }
      threeStars(TL, n, C, L); }
    // THE SWITCH: shut until the plate is rolled over, and the recorded route rolls over it
    const C = P.buildLevel(5, 'lab'), dr = C.movers.find(m => m.k === 'door'), v = P.speedFor(C, 30);
    const bl = Math.hypot(0 - C.tee[0], -18.8 - C.tee[1]), blind = P.simulate(C, C.tee[0], C.tee[1], (0 - C.tee[0]) / bl * v, (-18.8 - C.tee[1]) / bl * v, 0);
    claim(!!dr && blind.pts.every(p => p[1] > -19.3) && !blind.ev.some(e => e[1] === 'plate'), 'the Switch door holds a putt that never touched its plate');
    const sl = ROUTES['lab:5'], f = sl && sl[0], sv = f && P.speedFor(C, f[1]), first = f && P.simulate(C, C.tee[0], C.tee[1], Math.cos(f[0]) * sv, Math.sin(f[0]) * sv, f[2]);
    claim(!!first && first.ev.some(e => e[1] === 'plate') && first.pts.some(p => p[1] < -19.3), 'the Switch route rolls over the plate and through the door it opened');
    /* THE FERRY: the recorded first putt rolls onto the deck, rides it across and is put ashore on the landing
       past the left dock (x < -6). The same putt struck when the deck is at the far dock goes in the hazard. */
    const Cf = P.buildLevel(7, 'lab'), fl = ROUTES['lab:7'], f1 = fl && fl[0], fv = f1 && P.speedFor(Cf, f1[1]);
    const ride = f1 && P.simulate(Cf, Cf.tee[0], Cf.tee[1], Math.cos(f1[0]) * fv, Math.sin(f1[0]) * fv, f1[2]), away = f1 && P.simulate(Cf, Cf.tee[0], Cf.tee[1], Math.cos(f1[0]) * fv, Math.sin(f1[0]) * fv, f1[2] + Cf.ferries[0].move + Cf.ferries[0].dwell);
    claim(!!ride && ride.ev.some(e => e[1] === 'deck') && !ride.water && ride.rest[0] < -6 && !!away && away.water, `the Ferry carries the ball across and puts it ashore, and the same putt with the deck away goes in (ashore at x ${ride ? ride.rest[0].toFixed(1) : '?'}, away wet ${away && away.water})`); }
  /* THE SECRET HOLES: one a world, in the main tour's world order, each in its own place (C.scene). Same rule as
     the tours: the recorded route is a birdie with room for error, a slightly off putt stays dry, three stars is
     makeable. They are free and pay once, and ten beaten wins the Diamond Putter. */
  { const TS = P.TOURS.secret;
    claim(TS && TS.secret && TS.levels.length === TM.worlds.length && TS.per === 1 && TS.worlds.every((W, w) => W.theme === TM.worlds[w].theme), `one secret hole a world, in the tour's world order (${TS ? TS.levels.length : 0})`);
    claim(Cn.secret && Cn.secret.hole > 0 && Cn.secret.ten === 10 && Cn.secret.allReward === 'Diamond Putter', 'a secret hole pays the first time it is beaten, and ten beaten win the Diamond Putter');
    const scenes = new Set();
    for (let n = 1; n <= TS.levels.length; n++){ const L = TS.levels[n - 1], C = P.buildLevel(n, 'secret'), name = `secret ${n} ${P.levelName(n, 'secret')}`; scenes.add(C.scene);
      const line = ROUTES['secret:' + n], why = line ? replayRoute(C, line, 'obvious') : 'no route recorded';
      claim(!why && (line.length === L.par - 1 || (L.par === 3 && line.length === 1)), `${name}: the obvious route is a birdie: ${line ? line.length : '?'} putts against par ${L.par}` + (why ? ': ' + why : ''));
      if (line && !why){ const hz = hazardRates(C, line, 80), worst = Math.max(...hz); claim(worst <= 0.34, `${name}: a slightly off putt stays dry (${hz.map(h => Math.round(h * 100) + '%').join(' ')})`); }
      threeStars(TS, n, C, L); }
    claim(scenes.size === TS.levels.length && ![...scenes].includes(undefined), `every secret hole is played in a place of its own (${[...scenes].join(', ')})`); }
  const mw = TM.levels.filter(L => !L.sig).length / TM.worlds.length * Cn.main.hole + Cn.main.sig + TM.per * Cn.main.ace + Cn.main.world;
  claim(mw === 4000, `the main tour pays 4,000 coins a world, ${mw * P.TOURS.main.worlds.length} in all (${mw} a world)`);
  claim(Cn.members.exclusive && Cn.members.hole > Cn.main.hole && Cn.members.sig > Cn.main.sig && /Members only/.test(Cn.members.finish), 'the Members Tour pays more a hole and carries rewards only members can earn');
  // HALLOWS NIGHT IS ITS OWN, NOT HARDER: one trick a hole, so no Hallows hole carries more set pieces than the
  // busiest hole of the tour's middle worlds, it asks no more putts than they do, and the trick or treat bonus is there
  { const T = Cn.members.treat, kit = n => { const C = P.buildLevel(n, 'members'); return C.movers.length + C.loops.length + C.ramps.length + C.bridges.length + C.turns.length + (C.rivers || []).length + (C.mill ? 1 : 0) + C.zones.filter(z => z.m === M.WATER).length; };
    const hh = []; for (let n = 1; n <= TB.per; n++) hh.push(kit(n));
    claim(hh.every(k => k <= 2) && TB.levels.slice(0, TB.per).every(L => L.par <= (L.sig ? 4 : 3)), `Hallows Night: one trick a hole, at most two moving or wet pieces (${hh.join(' ')}), par 3 and a par 4 signature`);
    claim(T && T.w === 0 && T.each > 0 && T.all > 0 && /Members only/.test(T.reward), 'Hallows Night pays a trick or treat bonus under par, and a members-only reward for all nine'); }
  /* MONSTER CASTLE IS ITS OWN TOO (the owner's rule for the Members worlds: "HALLOWS NIGHT IS NOT HARDER THAN THE TOUR, IT IS ITS
     OWN"). Each hole is one castle idea, held to the Hallows bar, and every moving or wet piece the engine has is counted here, not
     only the ones Hallows Night was built from: at most two a hole, par 3 and a par 4 signature. It carries no trick or treat (that
     is Hallows Night's), its rewards are members only, and the Champion's Jacket is still won where it always was, at Harvest Moon. */
  { const w = TB.worlds.findIndex(W => W.id === 'monster'), K = TB.per, mw = [], pars = [];
    const moving = n => { const C = P.buildLevel(n, 'members'); return C.movers.length + C.loops.length + C.ramps.length + C.bridges.length + C.turns.length + (C.rivers || []).length + (C.mill ? 1 : 0) + C.zones.filter(z => z.m === M.WATER).length
      + (C.belts || []).length + (C.ferries || []).length + (C.devils || []).length + (C.beams || []).length + (C.hops || []).length + (C.cyclones || []).length + (C.eyes || []).length + (C.gazes || []).length + (C.lethes || []).length + (C.bolts || []).length
      + (C.stalks || []).length + (C.drifts || []).length + (C.wakes || []).length + (C.yetis || []).length + (C.skids || []).length + (C.wires || []).length + (C.tides || []).length + (C.bells || []).length + (C.quicks || []).length + (C.wells || []).length + (C.floats || []).length + (C.hazes || []).length; };
    for (let n = w * K + 1; n <= w * K + K; n++){ mw.push(moving(n)); pars.push(TB.levels[n - 1].par + (TB.levels[n - 1].sig ? 's' : '')); }
    const sigOk = TB.levels.slice(w * K, w * K + K).every(L => L.par <= (L.sig ? 4 : 3)) && TB.levels[w * K + K - 1].sig;
    claim(w === 2 && mw.every(k => k <= 2) && sigOk, `Monster Castle: one castle idea a hole, at most two moving or wet pieces of any kind (${mw.join(' ')}), par 3 and a par 4 signature (${pars.join(' ')})`);
    const Pm = Cn.members, rw = [Pm.sigReward[w], Pm.worldReward[w]];
    claim(Cn.members.treat.w !== w && rw.every(r => r && /Members only/.test(r)) && Pm.finishW === 1 && P.TOURS.members.worlds[Pm.finishW].id === 'harvest',
      `Monster Castle pays its own two members-only rewards (${rw.join(', ')}), no trick or treat, and the Champion's Jacket stays Harvest Moon's`);
    const TSRC = fs.readFileSync(new URL('./trail.js', import.meta.url), 'utf8'), folk = Object.values(P.FOLK.monster || {}).map(f => f.id).concat([P.GREETERS.monster.folk]);
    const drawn = folk.filter(id => new RegExp('\\n  ' + id + ':\\{ r:').test(TSRC)), bad = ['frankenstein', 'dracula', 'lugosi', 'orlok'].filter(x => new RegExp(x, 'i').test(JSON.stringify(P.FOLK.monster) + JSON.stringify(P.GREETERS.monster)));
    claim(folk.length === 8 && new Set(folk).size === 8 && drawn.length === 8 && !bad.length, `Monster Castle's host and its seven monsters each have a model of their own in trail.js (${drawn.join(', ')}), and none is Frankenstein's creature or Dracula`); }
  /* FROST HOLLOW IS ITS OWN TOO, held to Monster Castle's bar: one winter idea a hole, every moving or wet piece the engine has
     counted, at most two a hole, par 3 and a par 4 signature. No trick or treat (Hallows Night's), its own two members-only rewards,
     and the Champion's Jacket still Harvest Moon's. Its host and its eight folk each have a model of their own, drawn from Andersen,
     Hoffmann and the folklore: nothing named from the 2013 film, and none of the holiday folk, who stand by the Daily's page only
     (whether they go on the Members Tour is the owner's call). */
  { const w = TB.worlds.findIndex(W => W.id === 'frost'), K = TB.per, mw = [], pars = [];
    const moving = n => { const C = P.buildLevel(n, 'members'); return C.movers.length + C.loops.length + C.ramps.length + C.bridges.length + C.turns.length + (C.rivers || []).length + (C.mill ? 1 : 0) + C.zones.filter(z => z.m === M.WATER).length
      + (C.belts || []).length + (C.ferries || []).length + (C.devils || []).length + (C.beams || []).length + (C.hops || []).length + (C.cyclones || []).length + (C.eyes || []).length + (C.gazes || []).length + (C.lethes || []).length + (C.bolts || []).length
      + (C.stalks || []).length + (C.drifts || []).length + (C.wakes || []).length + (C.yetis || []).length + (C.skids || []).length + (C.wires || []).length + (C.tides || []).length + (C.bells || []).length + (C.quicks || []).length + (C.wells || []).length + (C.floats || []).length + (C.hazes || []).length; };
    for (let n = w * K + 1; n <= w * K + K; n++){ mw.push(moving(n)); pars.push(TB.levels[n - 1].par + (TB.levels[n - 1].sig ? 's' : '')); }
    const sigOk = TB.levels.slice(w * K, w * K + K).every(L => L.par <= (L.sig ? 4 : 3)) && TB.levels[w * K + K - 1].sig;
    claim(w === 3 && mw.every(k => k <= 2) && sigOk, `The Frosty Hollow: one winter idea a hole, at most two moving or wet pieces of any kind (${mw.join(' ')}), par 3 and a par 4 signature (${pars.join(' ')})`);
    const Pm = Cn.members, rw = [Pm.sigReward[w], Pm.worldReward[w]], allRw = Pm.sigReward.concat(Pm.worldReward);
    claim(Cn.members.treat.w !== w && rw.every(r => r && /Members only/.test(r)) && new Set(allRw).size === allRw.length && Pm.finishW === 1 && P.TOURS.members.worlds[Pm.finishW].id === 'harvest',
      `The Frosty Hollow pays its own two members-only rewards (${rw.join(', ')}), no trick or treat, and the Champion's Jacket stays Harvest Moon's`);
    const TSRC = fs.readFileSync(new URL('./trail.js', import.meta.url), 'utf8'), folk = Object.values(P.FOLK.frost || {}).map(f => f.id).concat([P.GREETERS.frost.folk]);
    const drawn = folk.filter(id => new RegExp('\\n  ' + id + ':\\{ r:').test(TSRC)), said = JSON.stringify(P.FOLK.frost) + JSON.stringify(P.GREETERS.frost) + JSON.stringify(TB.names.slice(w * K, w * K + K));
    const bad = ['elsa', 'anna', 'olaf', 'kristoff', 'sven', 'arendelle'].filter(x => new RegExp('\\b' + x + '\\b', 'i').test(said)), hol = folk.filter(id => P.HOLIDAY_FOLK[id]);
    claim(folk.length === 9 && new Set(folk).size === 9 && drawn.length === 9 && !bad.length && !hol.length, `The Frosty Hollow's host and its eight folk each have a model of their own in trail.js (${drawn.join(', ')}), none named from a film, and the holiday folk are visitors, not its own` + (bad.length || hol.length ? ' (' + bad.concat(hol).join(', ') + ')' : ''));
    /* THE HOLIDAY FOLK LIVE IN THE FROSTY HOLLOW TOO (the owner, 2026-11-26): all eight, once each, as visitors on its walks (never
       the greeter's walk or the Snow Queen's), each with a model of their own, a hello and a winter line, and on no other tour or
       world. They are still the Daily's, by its calendar. */
    const FV = P.FOLK_VISIT || {}, vis = Object.values(FV.frost || {}).flat(), vids = vis.map(f => f.id), HF = Object.keys(P.HOLIDAY_FOLK);
    const vDrawn = vids.filter(id => new RegExp('\\n  ' + id + ':\\{ r:').test(TSRC)), legs = Object.keys(FV.frost || {}).map(Number);
    const elsewhere = Object.keys(FV).filter(k => k !== 'frost').concat(Object.keys(P.FOLK).filter(k => Object.values(P.FOLK[k]).some(f => P.HOLIDAY_FOLK[f.id])));
    claim(vids.length === 8 && new Set(vids).size === 8 && HF.every(id => vids.includes(id)) && vDrawn.length === 8 && vis.every(f => f.say.length === 2 && f.say.every(l => l.length <= 70 && !l.split('').some(c => c.charCodeAt(0) === 8211 || c.charCodeAt(0) === 8212))) && legs.every(l => l > 1 && l < K) && Math.max(...legs.map(l => FV.frost[l].length)) <= 2 && !elsewhere.length,
      `the holiday folk are in The Frosty Hollow, all eight once each on its walks (${legs.map(l => l + ':' + FV.frost[l].map(f => f.id).join('+')).join(' ')}), each drawn and with a hello and a winter line, and on no other world` + (elsewhere.length ? ' (also ' + elsewhere.join(', ') + ')' : '')); }
  head(`4. ${DAYS} DAILY HOLES FROM TODAY`);
  const day0 = new Date(Date.UTC(2026, 9, 1));
  const themesSeen = new Set();
  for (let i = 0; i < DAYS; i++){
    const d = new Date(day0.getTime() + i * 86400000), key = d.toISOString().slice(0, 10), desc = P.dailyHole(key);
    themesSeen.add(desc.theme);
    claim(desc.theme === P.themeForDay(key), `${key} is ${desc.theme}`);
    // THE DAILY IS A TOUR HOLE IN THE DAY'S CLOTHES, and the tour's own route beats it in them
    const C = P.buildFrom(desc), line = ROUTES['main:' + desc.tour], why = line ? replayRoute(C, line) : 'no route';
    claim(desc.tour >= 19 && desc.tour <= 90 && C.T === P.THEMES[desc.theme] && C.par === P.TOURS.main.levels[desc.tour - 1].par && !why && line.length < C.par,
      `${key} ${desc.name}: tour hole ${desc.tour} dressed as ${desc.theme}, par ${C.par}, beaten in ${line ? line.length : '?'} by its route` + (why ? ': ' + why : ''));
  }
  const dealt = new Set(), c0 = Math.floor(Date.UTC(2026, 9, 6) / 86400000 / 72) * 72;
  for (let i = 0; i < 72; i++) dealt.add(P.dailyLevel(new Date((c0 + i) * 86400000).toISOString().slice(0, 10)));
  claim(dealt.size === 72, `one cycle of 72 days deals all 72 tour holes from worlds 2 to 5, each once (${dealt.size})`);
  // THE WINDMILL'S SAILS BLOCK ITS DOOR, AND NOTHING DIES UNDER THE HOUSE. A ball that stopped in the
  // tunnel was out of sight under the tower, and the golfer was drawn standing on the roof to putt it.
  { const C = P.buildLevel(4, 'main'), bl = C.movers.find(m => m.k === 'blade');
    let open = 0, n = 0; for (let t = 0; t < 20; t += 0.02){ n++; if (!P.moverAt(bl, t).length) open++; }
    claim(!!bl && !C.movers.some(m => m.k === 'spin') && open / n > 0.3 && open / n < 0.85, `the Windmill's door is blocked by its own sails, open ${Math.round(open / n * 100)}% of the time, with no flat spinner on the carpet`);
    let inside = 0, tot = 0;
    for (let t0 = 0; t0 < 6; t0 += 0.25) for (const ft of [15, 16, 17, 18, 19, 20, 21, 22]){ const r = P.simulate(C, C.tee[0], C.tee[1], 0, -P.speedFor(C, ft), t0); tot++;
      const e = r.pts[r.pts.length - 1]; if (Math.abs(e[0]) < 1.1 && e[1] < bl.y - 0.35 && e[1] > bl.y - 3.85) inside++; }
    claim(inside === 0, `${tot} putts at the door at every pace and moment: none comes to rest inside the house (${inside})`); }
  const yr = new Set(); for (let i = 0; i < 365; i++){ const d = new Date(day0.getTime() + i * 86400000); yr.add(P.themeForDay(d.toISOString().slice(0, 10))); }
  claim(yr.size === P.CAL_THEMES.length && P.CAL_THEMES.every(t => yr.has(t)), `a year of dailies wears every calendar theme (${[...yr].join(', ')})`);
  claim(P.themeForDay('2026-10-31') === 'haunted' && P.themeForDay('2026-11-26') === 'harvest' && P.themeForDay('2026-12-25') === 'winter', 'Halloween is haunted, Thanksgiving is harvest, Christmas is winter');
  /* THE HOLIDAY FOLK stand by today's page of the Daily calendar in their season and on no other day (putt.js HOLIDAY_FOLK). Each has a
     model of its own in trail.js and two short lines, and none of them walks a tour's trail. The seasons are held here day by day,
     written out again by hand rather than read off the code: Easter is the Sunday each year's table says. */
  { const HF = P.HOLIDAY_FOLK, ids = Object.keys(HF), TSRC = fs.readFileSync(new URL('./trail.js', import.meta.url), 'utf8');
    const want = ['santa', 'mrsclaus', 'krampus', 'easterbunny', 'toothfairy', 'cupid', 'fathertime', 'mothernature'];
    const drawn = ids.filter(id => new RegExp('\\n  ' + id + ':\\{ r:').test(TSRC)), lines = ids.every(id => HF[id].say.length === 2 && HF[id].say.every(l => l.length <= 60 && !l.split('').some(c => c.charCodeAt(0) === 8211 || c.charCodeAt(0) === 8212)));
    claim(want.every(id => ids.includes(id)) && ids.length === 8 && drawn.length === 8 && lines, `the eight holiday folk each have a model of their own in trail.js (${drawn.join(', ')}) and two short lines`);
    const onTrail = Object.keys(P.FOLK || {}).flatMap(w => Object.values(P.FOLK[w]).map(f => f.id)).concat(Object.values(P.GREETERS || {}).map(g => g.folk)).filter(id => ids.includes(id));
    claim(!onTrail.length, 'no holiday folk stands on a tour trail or greets a world: they belong to the Daily' + (onTrail.length ? ' (' + onTrail.join(', ') + ')' : ''));
    const EASTER = { 2026:'04-05', 2027:'03-28', 2028:'04-16' }, md = d => d.slice(5), inR = (m, a, b) => m >= a && m <= b;
    claim(Object.keys(EASTER).every(y => P.easterDay(+y) === y + '-' + EASTER[y]) && P.easterDay(2038) === '2038-04-25' && P.easterDay(2008) === '2008-03-23', 'Easter falls where the calendar has it (2026 to 2028, the latest in 2038 and an early one in 2008)');
    const season = d => { const y = d.slice(0, 4), e = Date.parse(y + '-' + EASTER[y] + 'T12:00:00Z'), t = Date.parse(d + 'T12:00:00Z'), m = md(d);
      if (t >= e - 7 * 864e5 && t <= e + 864e5) return ['easterbunny'];
      if (inR(m, '12-01', '12-06')) return ['santa', 'krampus']; if (inR(m, '12-07', '12-26')) return ['santa', 'mrsclaus'];
      if (m >= '12-27' || m <= '01-06') return ['fathertime']; if (inR(m, '02-01', '02-18')) return ['cupid'];
      if (inR(m, '02-19', '03-20')) return ['toothfairy']; if (inR(m, '03-21', '05-31')) return ['mothernature']; return []; };
    const off = [], seen = {}; for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2028, 11, 31); t += 864e5){ const d = new Date(t).toISOString().slice(0, 10), got = P.holidayFolk(d), w = season(d);
      got.forEach(id => { seen[id] = (seen[id] || 0) + 1; }); if (got.join() !== w.join()) off.push(d + ' ' + got.join('+') + ' not ' + w.join('+')); }
    claim(!off.length && ids.every(id => seen[id] > 0), `three years of days: each of the folk shows in their season and on no other day (${ids.map(id => id + ' ' + seen[id]).join(', ')})` + (off.length ? ': ' + off.slice(0, 4).join('; ') : ''));
    const fixed = { '2026-12-03':'santa+krampus', '2026-12-24':'santa+mrsclaus', '2026-12-31':'fathertime', '2027-01-01':'fathertime', '2027-02-14':'cupid', '2027-02-28':'toothfairy', '2027-03-28':'easterbunny', '2027-04-22':'mothernature', '2026-10-31':'', '2026-11-26':'', '2027-07-04':'', '2027-01-07':'' };
    const fx = Object.keys(fixed).filter(d => P.holidayFolk(d).join('+') !== fixed[d]);
    claim(!fx.length, 'on a fixed clock: Santa and Krampus on 3 December, Santa and Mrs. Claus on Christmas Eve, Father Time at New Year, Cupid on Valentine\'s Day, the Tooth Fairy on Tooth Fairy Day, the Easter Bunny at Easter, Mother Nature on Earth Day, and nobody at Halloween, Thanksgiving, the Fourth of July or 7 January' + (fx.length ? ' (' + fx.join(', ') + ')' : '')); }
  head('5. NOTHING ESCAPES, NOTHING ROLLS FOR EVER');
  claim(escapes === 0, `no shot left the course through a wall (${escapes})`);
  claim(stuck === 0, `no shot was still rolling at the time limit (${stuck})`);
}
/* ============================================================== 5b. THE TRAIL GYMS, PROVEN */
/* A GYM NOBODY CAN SOLVE LOOKS EXACTLY LIKE ONE THEY CAN. So every gym of every kind (gyms.js, the registry, and a kind
   file a world in gymkinds/) is searched to the end by its kind's own solver: every state a player can reach, the
   fewest moves to the vault, and from every one of those states either the vault is still reachable or the state says
   it is stuck, so the frame lights Restart (push: the lever is still reachable, or the walk test the game uses to offer
   its own reset says it is out of reach). The fewest moves are recorded in the gym (moves, proof), and the recorded
   proof is played move by move to the vault. Unsolvable fails; so does a softlock, and a stale record. A new kind file
   is in all of this the moment it exists (gyms-node.mjs lists the folder). */
head('5b. THE TRAIL GYMS, PROVEN');
const GYMS = loadGyms(), KFILES = kindFiles(), PAGE = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
{ const byWorld = {}, kindsOf = {};
  for (const G of GYMS.GYMS){ const K = GYMS.kindOf(G); if (G.world){ (byWorld[G.world] = byWorld[G.world] || []).push(G); (kindsOf[G.world] = kindsOf[G.world] || new Set()).add(G.kind); }
    const s = GYMS.solve(G), a = GYMS.audit(G), Q = GYMS.parse(G), pf = GYMS.proof(G), s0 = GYMS.init(G), k0 = GYMS.key(G, s0);
    console.log(`        ${G.id} ${G.name} (${G.kind}${G.world ? ', ' + G.world : ', in no world'}): ${G.rows[0].length} x ${G.rows.length} tiles` + (Q.barrels ? `, ${Q.barrels.length} barrels, ${Q.holes.length} holes` : '') + `, ${s.states} states, fewest moves ${s.moves}`);
    claim(s.ok, `${G.id} ${G.name} is solvable from its gate` + (s.ok ? '' : ': ' + s.why));
    claim(s.ok && s.moves === G.moves, `${G.id}: its recorded fewest moves are the solver's (${G.moves} recorded, ${s.moves} found)`);
    // the recorded proof, played: every move a real one, the last opens the vault (or solves it), and nothing before it does
    { let st = s0, real = true, end = -1; const evs = [];
      pf.forEach((m, i) => { const r = GYMS.act(G, st, m), done = r.ev === 'open' || GYMS.won(G, r.s); evs.push(r.ev);
        if (done && end < 0) end = i; if (i < pf.length - 1 && (r.s === st || r.ev === 'reset' || r.ev === 'exit' || r.ev === 'bump')) real = false; st = r.s; });
      claim(pf.length === G.moves && real && end === pf.length - 1, `${G.id}: the recorded proof plays ${G.moves} moves to the vault`); }
    claim(a.ok, `${G.id}: no softlock in ${a.states} states (${a.dead} need the lever after a wrong move, ${a.stuck} shut the lever off and get the game's reset button, ${a.missed} missed, ${a.alarms} false alarms)`);
    /* the lever (and Restart, which is the same reset) puts every piece back: from a state with pieces moved, a step
       into the lever is the start again, and the start is the solvable one. A kind with no steps has only Restart. */
    { let s1 = s0; for (const m of pf.slice(0, Math.min(12, pf.length - 1))) s1 = GYMS.act(G, s1, m).s;
      /* moved: some piece is out of its place. In a room where he is the only piece (the ice slide: the start with him
         stood somewhere else is the whole state), what the lever puts back is him, so that counts */
      const him = GYMS.me(G, s1), onlyHim = him != null && him !== Q.start && GYMS.key(G, GYMS.place(G, s0, him)) === GYMS.key(G, s1);
      const moved = GYMS.key(G, GYMS.place(G, s1, Q.start)) !== k0 || onlyHim;
      let back = GYMS.key(G, GYMS.init(G)) === k0;
      if (GYMS.input(G) === 'step'){ const lv = Q.lever, adj = [0, 1, 2, 3].map(d => { const c = lv % Q.W + GYMS.DIRS[d][0], r = ((lv / Q.W) | 0) + GYMS.DIRS[d][1]; return [d, r * Q.W + c]; })
          .filter(x => x[1] >= 0 && x[1] < Q.cell.length && x[1] !== Q.gate && Q.cell[x[1]] !== '#' && (!K.deck || K.deck(G, s1, x[1])));
        const at = adj[0], r = at && GYMS.step(G, GYMS.place(G, s1, at[1]), (at[0] + 2) % 4); back = back && !!r && r.ev === 'reset' && GYMS.key(G, r.s) === k0; }
      claim(moved && back && s.ok, `${G.id}: the lever puts every piece back where it started, and that start is the solvable one`); }
    claim(G.say.length === 3 && G.say.every(l => l.length > 20 && !l.split('').some(ch => ch.charCodeAt(0) === 8211 || ch.charCodeAt(0) === 8212)), `${G.id}: the civilian has a nudge, a plainer line after two resets and a warmer one after five`);
    /* ONE HINT, NEVER THE SOLUTION (the owner, 2026-11-05): a gatekeeper carries one hand-written idea, its own line,
       none of the civilian's, and never a count of steps one way ("3 left") */
    if (G.keeper){ const h = G.hint;
      claim(typeof h === 'string' && h.length >= 40 && h.length <= 200 && /\.$/.test(h) && G.say.indexOf(h) < 0 && !/\d+\s*(steps?|moves?|taps?|times?\s+)?\s*(up|down|left|right|north|south|east|west|clockwise|anticlockwise|forwards?|backwards?)\b/i.test(h) && !h.split('').some(ch => ch.charCodeAt(0) === 8211 || ch.charCodeAt(0) === 8212),
        `${G.id}: the gatekeeper has one hint of its own, none of the civilian's lines and no steps counted out ("${h}")`); }
    { const gl = GYMS.goal(G); claim(typeof gl === 'string' && gl.length >= 8 && gl.length <= 70 && /\.$/.test(gl) && !gl.split('').some(ch => ch.charCodeAt(0) === 8211 || ch.charCodeAt(0) === 8212), `${G.id}: its goal line, always in the panel, is one short line ("${gl}")`); }
    if (G.world === 'pirate'){ claim(G.mech[0] === 'barrel', `${G.id}: Pirate Cove's gyms are its barrels first`); claim(G.kind === 'push', `${G.id}: Pirate Cove's gyms are the push kind`); } }
  for (const w in byWorld){ const gs = byWorld[w], legs = gs.map(g => g.leg).sort((a, b) => a - b), keep = gs.find(g => g.leg === 18), mid = gs.find(g => g.leg !== 18);
    claim(gs.length === 2 && legs[1] === 18 && legs[0] >= 7 && legs[0] <= 11 && keep.keeper && keep.mech.length === 2 && mid.mech.length === 1 && keep.mech[0] === mid.mech[0],
      `${w}: two gyms, one mid-world (hole ${legs[0]}) and a gatekeeper on the trail into hole 18 that pairs its ${mid.mech[0]} with an earlier world's ${keep.mech[1]}`);
    claim(mid.pay === 500 && keep.pay === 1000 && keep.moves > mid.moves, `${w}: the vaults pay ${mid.pay} and ${keep.pay} coins, and the gatekeeper is the longer solve (${mid.moves}, ${keep.moves})`); }
  // EVERY WORLD A DIFFERENT KIND (the owner, 2026-10-17): a world's two gyms are one kind, and no kind is in two worlds
  { const ws = Object.keys(kindsOf), one = ws.every(w => kindsOf[w].size === 1), all = ws.map(w => [...kindsOf[w]][0]);
    claim(one && new Set(all).size === all.length, `every world's gyms are one kind of puzzle, and no two worlds share a kind (${ws.map(w => w + ' ' + [...kindsOf[w]].join('+')).join(', ')})`); }
  /* A KIND IS ITS OWN FILE WITH ONE GLOBAL (the KINDS README in gyms.js): each file in gymkinds/, run alone, publishes
     exactly one global, RTT_GYMKIND_<ID> for the id it declares, with the interface the frame calls. A kind with gyms
     in a world is loaded on the page; the worked example is in no world and is not. */
  for (const f of KFILES){ const ctx = { console }; ctx.globalThis = ctx; vm.createContext(ctx); const before = new Set(Object.keys(ctx));
    vm.runInContext(fs.readFileSync(new URL('./gymkinds/' + f, import.meta.url), 'utf8'), ctx); const added = Object.keys(ctx).filter(k => !before.has(k)), K = ctx[added[0]] || {};
    const iface = ['parse', 'init', 'key', 'act', 'moves', 'proof', 'enc', 'goal', 'view'].every(n => typeof K[n] === 'function') && ['step', 'tap', 'own'].indexOf(K.input) >= 0 && Array.isArray(K.gyms);
    const live = (K.gyms || []).some(g => g.world), tag = new RegExp('<script defer src="putt/gymkinds/' + f.replace('.', '\\.') + '\\?v=[^"]+"></script>').test(PAGE);
    claim(added.length === 1 && added[0] === 'RTT_GYMKIND_' + String(K.id).toUpperCase() && f === K.id + '.js' && iface && (K.gyms || []).every(g => g.kind === K.id),
      `gymkinds/${f}: one function wrapper publishing one global, ${added.join(', ')}, the ${K.input} kind '${K.id}' with the frame's interface`);
    claim(live ? tag : !tag && K.gyms.every(g => g.test && !g.world), `gymkinds/${f}: ` + (live ? 'its gyms are in a world, and golf/index.html loads it' : 'a test kind in no world, and the page does not load it'));
    /* ITS OWN WORDS (gyms.js KINDS README): the line said as he walks in (hello), the word the panel counts in (unit),
       and a calm room (calm) for every kind on the page. The hello says how it is played: a short line, no dashes. */
    const hi = K.hello, okLine = typeof hi === 'string' && hi.length >= 12 && hi.length <= 90 && /\.$/.test(hi) && !hi.split('').some(ch => ch.charCodeAt(0) === 8211 || ch.charCodeAt(0) === 8212);
    claim(okLine && /^[a-z]+$/.test(K.unit || '') && (!live || K.calm === true), `gymkinds/${f}: its own entry line ("${hi}"), its own unit (${K.unit})` + (live ? ', and a calm room' : '')); }
  { const TRAIL = fs.readFileSync(new URL('./trail.js', import.meta.url), 'utf8');
    claim(!/One tile a step|Tap a piece to change it|' moves'/.test(TRAIL) && /GK\.hello/.test(TRAIL) && /GK\.unit/.test(TRAIL), 'the frame has no entry line or counter word of its own: each kind says how it is played (hello) and names what the panel counts (unit)');
    /* A GYM TAKES HIM ONLY AT ITS DOOR (QA, 2026-11-19, on Loch Ness's walk into hole 18: the door test had no far bound,
       so walking up the screen anywhere in line with a door, 78 ft past it, put him in the room, and again after every
       Leave). The walk enters a gym in one place, atGymDoor; here it is held on a door's own geometry (the door 0.8 ft in
       front of the room's wall, which stops him 0.25 ft past it), and section 6 walks every gym trail's path through it. */
    { const win = {}; win.window = win; const ctx = { window:win }; vm.createContext(ctx); vm.runInContext(TRAIL, ctx, { filename:'trail.js' });
      const D = win.RTT_PUTT_TRAIL.atGymDoor, G = { ax:0, ay:50 }, one = (TRAIL.match(/gymEnter\(/g) || []).length === 2 && /else if \(atGymDoor\(GY, g\.x, g\.y, g\.vy\)\) gymEnter\(tsec\);/.test(TRAIL);
      const inAt = [[0, 50.39], [0, 50], [0, 49.75], [0.9, 50], [-0.9, 49.8]].filter(q => !D(G, q[0], q[1], -10)), away = [[0, 50, 0.5], [0, 50, -0.2], [0, 48.4, -10], [0, 40, -10], [0, 22, -10], [0, -1, -10], [1, 50, -10], [-1, 50, -10], [0, 50.5, -10]].filter(q => D(G, q[0], q[1], q[2]));
      claim(typeof D === 'function' && one && !inAt.length && !away.length, `a gym takes him only at its door, walking into it: atGymDoor is the walk's one way in, true from 0.4 ft short of the door to the room's wall and false past the room, up the land in line with it, beside it, or walking any other way` + (inAt.length || away.length ? ' (' + JSON.stringify({ inAt, away }) + ')' : '')); } }
  claim(GYMS.MASTER.badges === 22 && GYMS.MASTER.wired === false, 'all 22 badges unlock the Puzzle Master, recorded and not yet wired (its art waits for the owner)'); }
/* ============================================================== 5c. THE TRICK SHOT ROOMS, PROVEN */
/* THE CLUBHOUSE'S GYMS ARE TRICK SHOT ROOMS (gymkinds/trickshot.js): a putting puzzle with the real ball. Numbered bottles
   go down only in order, and the cup's lid comes off once the last one is down and the ball has stopped. The rules are
   the putting game's physics (the targets in putt.js's simulate), so they are played here on a bare room; then each
   room's recorded route (trick.mjs, at full precision) is held to a birdie putt's room for error and to fair.mjs's
   person on every putt. 5b has already solved each room again and replayed its proof. */
head('5c. THE TRICK SHOT ROOMS, PROVEN');
{ const ROUTES = JSON.parse(fs.readFileSync(new URL('./routes.json', import.meta.url), 'utf8')), GT = loadGyms(), TK = GT.kind('trickshot');
  const bare = () => { const C = P.finishCourse({ kind:'mini', bounds:[-8, -24, 8, 4], comps:[], stimp:9, cup:[0, -16], cupR:P.CUP_R_MINI, tee:[0, -2], matFn:(x, y) => Math.abs(x) < 6 && y < 0 && y > -20 ? M.GREEN : M.OUT,
    walls:[[-6, 0, 6, 0, 0, 0.72], [6, 0, 6, -20, 0, 0.72], [6, -20, -6, -20, 0, 0.72], [-6, -20, -6, 0, 0, 0.72]] });
    C.targets = [{ x:-2.5, y:-8, r:P.TGT_R, n:1 }, { x:2.5, y:-8, r:P.TGT_R, n:2 }]; return C; };
  const at = (C, x, y, tx, ty, ft, tk) => { const v = P.speedFor(C, ft), a = Math.atan2(ty - y, tx - x); C.tk = tk; const r = P.simulate(C, x, y, Math.cos(a) * v, Math.sin(a) * v, 0); C.tk = 0; return r; };
  { const C = bare(), two = at(C, 2.5, -2, 2.5, -8, 12, 0), one = at(C, -2.5, -2, -2.5, -8, 12, 0), twoNow = at(C, 2.5, -2, 2.5, -8, 12, 1);
    claim(two.tk === 0 && two.ev.some(e => e[1] === 'ring' && e[2] === 1) && !two.ev.some(e => e[1] === 'topple') && two.rest[1] > -8, `a bottle hit out of order rings and stays up, and the ball comes back off it (it rests at y ${two.rest[1].toFixed(1)})`);
    claim(one.tk === 1 && one.ev.some(e => e[1] === 'topple' && e[2] === 0) && one.rest[1] < -8.5, 'the next bottle in order topples, and the ball runs on through where it stood');
    claim(twoNow.tk === 2 && twoNow.ev.some(e => e[1] === 'topple' && e[2] === 1), 'with bottle 1 down, the same putt at bottle 2 knocks it over: bottles topple only in order');
    const over = at(C, -2.5, -2, -2.5, -8, 12, 1);
    claim(over.tk === 1 && !over.ev.some(e => e[1] === 'ring' || e[1] === 'topple') && over.rest[1] < -8.5, 'a bottle that is down lies flat on the felt: the ball rolls over its spot');
    const shut = at(C, 0, -10, 0, -16, 9, 1), open = at(C, 0, -10, 0, -16, 9, 2);
    claim(!shut.holed && shut.rest[1] < -16.3 && open.holed, `the cup is shut under its lid until the last bottle is down, then the same putt drops (shut, it rolls on to y ${shut.rest[1].toFixed(1)})`);
    C.targets = [{ x:0, y:-12, r:P.TGT_R, n:1 }]; const combo = at(C, 0, -4, 0, -16, 17, 0), after = at(C, combo.rest[0], combo.rest[1], 0, -16, 6, 1);
    claim(combo.tk === 1 && !combo.holed && after.holed, 'the cup opens only after the last bottle: a putt that knocks it over and runs on over the cup rolls past, and the next putt can drop');
    const plain = P.buildLevel(1, 'main'), r0 = P.simulate(plain, plain.tee[0], plain.tee[1], 0, -6, 0);
    claim(r0.tk === undefined && !plain.targets, 'a hole with no bottles never reads any of it');
    claim(JSON.stringify(TRICK_NOISE) === JSON.stringify(FAIR_NOISE), 'the rooms are judged with the same person as the tours (trick.mjs and fair.mjs share one noise)'); }
  for (const G of GT.GYMS.filter(g => g.kind === 'trickshot')){ const name = `${G.id} ${G.name}`, pf = GT.proof(G), line = ROUTES['trick:' + G.id], why = replayTrick(G, pf), C = TK.course(G);
    claim(!!line && JSON.stringify(line) === G.proof, `${name}: its route is recorded in routes.json as trick:${G.id}, the same putts as its proof`);
    claim(!why, `${name}: the recorded route downs every bottle in order and drops in ${pf.length}, inside the limit of ${G.limit}, with a birdie putt's room for error on every putt` + (why ? ': ' + why : ''));
    claim(G.limit === G.moves + 2, `${name}: the stroke limit is the fewest plus two (${G.limit}, the fewest ${G.moves})`);
    claim(G.bottles.length >= 3 && C.targets.every((q, i) => q.n === i + 1) && C.blocks.length + C.bumpers.length + C.movers.length > 0 && (!G.keeper || C.movers.length > 0), `${name}: ${G.bottles.length} numbered bottles, ${C.blocks.length} boards and blocks, ${C.bumpers.length} ${C.bumpers.length === 1 ? 'keg' : 'kegs'}` + (G.keeper ? ` and a moving rack (${C.movers.length})` : ''));
    if (!why){ const hz = trickRates(G, pf), worst = Math.max(...hz);
      claim(worst <= 0.34, `${name}: no putt of the route fails a person more than a third of the time (${hz.map(h => Math.round(h * 100) + '%').join(' ')})`);
      if (G.banks){ let s = GT.init(G); const bk = []; pf.forEach(m => { const o = TK.after(G, s, m); if (!o.r.holed) bk.push(TK.banksOf(o.r)); s = o.s; });
        claim(bk.length === G.bottles.length && bk.every(b => b === G.banks), `${name}: it teaches the bank: each bottle is one putt off one wall (${bk.join(' ')})`); } }
    if (G.keeper){ const q = G.bottles[0], r = TK.roll(G, G.tee[0], G.tee[1], 0, { a:Math.atan2(q[1] - G.tee[1], q[0] - G.tee[0]), ft:14, t:0 });
      claim((r.tk | 0) === 0 && r.ev.some(e => e[1] === 'ring' && e[2] > 0), `${name}: the obvious line at bottle 1 hits a later one out of order (it rings bottle ${(r.ev.find(e => e[1] === 'ring') || [0, 0, -1])[2] + 1})`); }
    claim(!/bank|wall|rail|first putt/i.test(GT.goal(G)), `${name}: its goal line says what to do, never how ("${GT.goal(G)}")`);
    /* NEVER OVER A BOTTLE OR THE CUP (the owner, 2026-10-17). Wherever the ball comes to rest, along the route and over
       600 seeded careless putts, the tile he walks to at address leaves every standing bottle and the cup in sight. */
    { let seed = 11, n = 0, bad = []; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, look = s => { if (s.h) return; n++; const i = TK.me(G, s); if (TK.cover(G, s, i)) bad.push([+s.x.toFixed(2), +s.y.toFixed(2), s.tk]); };
      { let s = GT.init(G); look(s); for (const m of pf){ s = GT.act(G, s, m).s; look(s); } }
      for (let k = 0; k < 200; k++){ let s = GT.init(G); for (let j = 0; j < 3 && !s.h; j++){ s = GT.act(G, s, { a:rnd() * 2 * Math.PI, ft:3 + rnd() * 20, t:s.t }).s; look(s); } }
      claim(!bad.length, `${name}: at address he never stands over a standing bottle or the cup (${n} rests, ${bad.length} covered${bad.length ? ': ' + JSON.stringify(bad.slice(0, 4)) : ''})`); }
    /* NOT SOLVED BY BLASTING. Two careless players, 300 rooms each and seeded: one putts anywhere at any pace, one goes
       straight at the next bottle (or the cup) at any pace. Inside the limit, a room is a puzzle only if neither lucks
       through it more than one time in twenty. */
    { let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, rate = {};
      for (const mode of ['anywhere', 'straight']){ let wins = 0; for (let k = 0; k < 300; k++){ let s = GT.init(G);
          while (!s.h && s.n < G.limit){ const nx = G.bottles[s.tk] || G.cup, a = mode === 'anywhere' ? rnd() * 2 * Math.PI : Math.atan2(nx[1] - s.y, nx[0] - s.x) + (rnd() - 0.5) * 0.07;
            s = GT.act(G, s, { a, ft:4 + rnd() * 28, t:s.t + rnd() * 3 }).s; }
          if (s.h) wins++; } rate[mode] = wins / 300; }
      claim(rate.anywhere <= 0.05 && rate.straight <= 0.05, `${name}: a careless player does not luck through it inside ${G.limit} strokes (putting anywhere ${(rate.anywhere * 100).toFixed(1)}%, straight at the next one ${(rate.straight * 100).toFixed(1)}%)`); } }
}
/* 5d. THE WINTER DRESS IS TOUR PASS SEASON 3'S OWN DAYS. putt.js dresses its menus for winter from WINTER_DRESS.from to
   WINTER_DRESS.to (Eastern dates) and cannot read the page's season table, so the two days are held here to the page's
   own arithmetic: season n starts TOURPASS_EPOCH + (n - 1) * TOURPASS_LEN. Move a season and this fails until the dress moves. */
head('5d. THE WINTER DRESS IS THE SEASON\'S OWN DAYS');
{ const len = +(/const TOURPASS_LEN=(\d+)/.exec(SRC) || [])[1], ep = /const TOURPASS_EPOCH=Math\.floor\(Date\.UTC\((\d+),(\d+),(\d+)\)\/86400000\)/.exec(SRC);
  claim(len > 0 && !!ep, 'the page\'s season length and its first day are read from golf/index.html');
  if (len > 0 && ep){ const day0 = Date.UTC(+ep[1], +ep[2], +ep[3]) / 86400000, iso = d => new Date(d * 86400000).toISOString().slice(0, 10);
    const from = iso(day0 + 2 * len), to = iso(day0 + 3 * len - 1), W = P.WINTER_DRESS;
    claim(W && W.from === from && W.to === to, `the dress runs Season 3's days and no others (${W && W.from} to ${W && W.to}, the season ${from} to ${to})`);
    claim(!P.winterDress(iso(day0 + 2 * len - 1)) && P.winterDress(from) && P.winterDress(to) && !P.winterDress(iso(day0 + 3 * len)) && !P.winterDress('2026-10-10') && !P.winterDress('2027-12-25'),
      'it is off the day before, on its first and last day, off the day after, and off next winter'); } }
/* ============================================================== 6. THE PAGE, IN A BROWSER */
/* The node half proves the module. This half proves the door: that it is shut for everybody but
   the testers, that the greens are built off the page's REAL hvGeom for every course in the
   rotation, and that a putt struck through the screen moves the ball. Served from a throwaway
   static server so the relative script path resolves exactly as it does on the site. */
}   // end of sections 1 to 5c (RUN_NODE)
if ((RUN_ROOMS || RUN_PAGE) && !args.includes('--no-browser')){
  let chromium = null;
  try { ({ chromium } = await import('playwright')); } catch (e) {}
  if (!chromium){
    if (process.env.CI) fail('Playwright is not installed, so the page was not checked');
    else console.log('\n6. THE PAGE: skipped (no Playwright here; CI installs it)');
  } else {
    head('6. THE PAGE, IN A BROWSER');
    const http = await import('node:http'), path = await import('node:path');
    const ROOT = new URL('../../', import.meta.url).pathname;
    const TYPES = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.png':'image/png', '.css':'text/css', '.webmanifest':'application/json' };
    const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, u); if (f.endsWith('/')) f += 'index.html';
      fs.readFile(f, (e, d) => { if (e){ r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type':TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
    await new Promise(res => srv.listen(0, res));
    const base = 'http://127.0.0.1:' + srv.address().port;
    const b = await chromium.launch();
    /* These sections hold the Classic camera, the one that looks down on the hole: its fit, its follow and its painters. The camera
       behind the ball, which is what a player gets, has a check of its own (golf/check-putt-camera.mjs). */
    const classic = o => o.addInitScript(() => { try { localStorage.setItem('ppt_cam_pref', 'classic'); } catch (e) {} });
    { const np = b.newPage.bind(b), nc = b.newContext.bind(b); b.newPage = async o => { const q = await np(o); await classic(q); return q; }; b.newContext = async o => { const c = await nc(o); await classic(c); return c; }; }
    const pg = await b.newPage({ viewport:{ width:390, height:844 } });
    const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await pg.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
    await pg.waitForFunction(() => window.RTT_PUTT && typeof puttOn === 'function', null, { timeout:30000 });
    // the mode opens on the 3D world (home()); the map checks below ask for the map first, and the world has its own section
    await pg.evaluate(() => { window.RTT_PUTT_MAPFIRST = true; });
    if (RUN_PAGE){   // ---- the page, part one (not indented, as above); the rooms follow it
    claim(await pg.evaluate(() => !document.querySelector('.pt-ov')), 'loading the module draws nothing');
    // A PLAIN SCRIPT'S TOP LEVEL FUNCTION IS A GLOBAL. hole3d.js once declared render() unwrapped and
    // replaced the game's own screen painter, so every tap on the site threw and nothing responded,
    // while every claim in this file stayed green because none of them redraws the home screen.
    // So: once every deferred module has run, the game must still be able to draw a screen and move to another.
    await pg.waitForFunction(() => window.RTT_PUTT_3D && window.RTT_PUTT_LAND && window.PXHD, null, { timeout:30000 });
    claim(await pg.evaluate(() => { try{ const n0 = errs0(); S.overlay = null; S.screen = 'title'; render(); document.querySelector('#rttnav [data-nav="protour"]').click(); return S.screen !== 'title' && document.body.innerText.length > 0; }catch(e){ return false; } function errs0(){ return 0; } }),
      'with every module loaded, the game still draws its home screen and a tab still moves it on');
    // LIVE: the door is everybody's, signed out or in, on the First Tee (the classic home and PUTT_LIVE are gone)
    claim(await pg.evaluate(() => typeof PUTT_LIVE === 'undefined' && typeof ftLive === 'undefined' && typeof scrTitleClassic === 'undefined'), 'the launch switch and the classic home are gone');
    claim(await pg.evaluate(() => puttOn() && homeModeList().some(m => m.id === 'putt') && !!document.querySelector('.ft-home, .ft')), 'signed out: the door is there, on the First Tee');
    await pg.evaluate(() => { sbUser = { id:'x' }; sbUsername = 'somebody'; });
    claim(await pg.evaluate(() => puttOn() && homeModeList().some(m => m.id === 'putt')), 'signed in as anybody: the door is there');
    // a tester who is NOT on PUTT_ALL_ACCESS, so every gate below is the one an ordinary player meets
    await pg.evaluate(() => { sbUsername = 'SlimeyB3'; });
    claim(await pg.evaluate(() => puttOn() && homeModeList().some(m => m.id === 'putt')), 'signed in as a tester: the door is there');
    // A tester holds the Tour Pass by default (passTester). Everything below tests the player with no pass, so
    // the tester's pass is put away for the rest of the check.
    claim(await pg.evaluate(() => { const on = dailyPassActive() && puttHost().passActive(); sbUsername = 'somebody'; const off = !dailyPassActive(); sbUsername = 'SlimeyB3'; passTester = () => false; return on && off && !dailyPassActive(); }),
      'a tester holds the Tour Pass by default, and nobody else does');
    // EVERY HOLE OPEN for the accounts on PUTT_ALL_ACCESS, asked and never written: the record keeps the real hole
    const aa = await pg.evaluate(() => { const P = window.RTT_PUTT, T = P.TOURS.main, tp = { lv:1, best:{} }, o = {}; P.close && P.close(); P.summary(puttHost());
      o.plain = { all:P.allAccess(), open40:P.opened(T, tp, 40), shown:P.revealed(T, 5, { tours:{ main:tp }, rv:[] }) };
      sbUsername = 'RunnyJ';
      o.all = { all:P.allAccess(), open:P.opened(T, tp, T.levels.length), shown:P.revealed(T, T.worlds.length - 1, { tours:{ main:tp }, rv:[] }), lv:tp.lv, frontier:P.frontier(tp, T) };
      sbUsername = 'SlimeyB3'; return o; });
    claim(!aa.plain.all && !aa.plain.open40 && !aa.plain.shown, 'a tester off the list meets the gates: hole 40 is shut and world 6 is under cloud');
    claim(aa.all.all && aa.all.open && aa.all.shown, 'an account on PUTT_ALL_ACCESS has every hole open and every world shown');
    claim(aa.all.lv === 1 && aa.all.frontier === 1, 'and the record still says the hole really reached, so taking the account off the list puts the gates back');
    // every course in the rotation, built off the real hvGeom
    const real = await pg.evaluate(() => { const P = window.RTT_PUTT, h = puttHost(), bad = [];
      let n = 0;
      for (const k of DAILY_KEYS){ for (const idx of [0, 11]){ const spec = P.fromHost(h, k, idx);
        for (let pin = 0; pin < spec.pins.length; pin++){ const C = P.buildReal(spec, { pin }); n++;
          if (C.mats.at(C.cup[0], C.cup[1]) !== P.M.GREEN) bad.push(k + ' ' + (idx + 1) + ' pin ' + pin + ' off the green');
          if (pin === 0 && !P.spotFor(C, 12, P.mulberry(7))) bad.push(k + ' ' + (idx + 1) + ' no 12 ft spot'); } } }
      return { n, bad }; });
    claim(real.bad.length === 0, `${real.n} real pins across the rotation, every one on its green with a 12 footer to putt` + (real.bad.length ? ': ' + real.bad.slice(0, 4).join('; ') : ''));
    // the daily wears today's theme, read off the game's own day key
    await pg.evaluate(() => openPutt());
    await pg.waitForSelector('.pt-ov [data-daily]');
    const th = await pg.evaluate(() => { const k = String(todayKey()), iso = k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8); return { want:window.RTT_PUTT.THEMES[window.RTT_PUTT.themeForDay(iso)].name, got:document.querySelector('[data-daily] .m').textContent }; });
    claim(th.got.indexOf(th.want) >= 0, `the Daily Hole wears today's theme (${th.got})`);
    await pg.click('[data-daily]'); await pg.waitForSelector('.pt-stage canvas');
    await pg.waitForTimeout(300);
    // THE DAILY HOLE IS TIMED: the clock is on screen, it runs, and a finished daily keeps its time
    const ck = await pg.evaluate(() => document.querySelector('[data-dclock]') && document.querySelector('[data-dclock]').textContent);
    await pg.waitForTimeout(400);
    const ck2 = await pg.evaluate(() => document.querySelector('[data-dclock]') && document.querySelector('[data-dclock]').textContent);
    claim(ck && ck2 && ck !== ck2 && /^\d+:\d\d\.\d$/.test(ck2), `the Daily Hole shows a running clock (${ck} then ${ck2})`);
    // A GOLFER OVER THE CUP IS DRAWN FAINT: stood at the tee he covers nothing, stood at the cup he covers it
    const far = await pg.evaluate(() => window.RTT_PUTT._covers());
    const near = await pg.evaluate(async () => { const P = window.RTT_PUTT._state().play, keep = P.ball.slice(); P.ball = [P.C.cup[0] + 0.4, P.C.cup[1]];
      let v = null; for (let i = 0; i < 60 && !v; i++){ await new Promise(r => setTimeout(r, 50)); v = window.RTT_PUTT._covers(); } P.ball = keep; return v; });
    claim(far === false && near === true, `the golfer covers the cup only when he stands over it, and is drawn faint then (tee ${far}, at the cup ${near})`);
    const box = await pg.locator('.pt-stage canvas').boundingBox();
    const before = await pg.evaluate(() => window.RTT_PUTT._state().play.ball.slice());
    // A RELEASE NOBODY HEARS STILL PUTTS: pulled back past the window's edge and let go outside the browser,
    // the page sees the window lose focus and never a pointerup. Read as a release, or the game freezes.
    await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5); await pg.mouse.down();
    await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5 + 120, { steps:6 });
    await pg.evaluate(() => window.dispatchEvent(new Event('blur')));
    await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P.state !== 'roll' && P.strokes >= 1; }, null, { timeout:30000 });
    const after = await pg.evaluate(() => { const P = window.RTT_PUTT._state().play; return { ball:P.ball, strokes:P.strokes, state:P.state }; });
    await pg.mouse.up();
    /* A putt that goes wet is a putt too: the ball comes back to where it was and the penalty makes it two strokes.
       The Daily Hole changes every day, and on a day it was Rope Bridges (2026-11-01) this straight pull went in the
       water and the check read it as no putt. */
    claim(after.strokes >= 1 && (after.state === 'done' || after.strokes >= 2 || Math.hypot(after.ball[0] - before[0], after.ball[1] - before[1]) > 1), `a pull back let go outside the window still putts the ball (${after.strokes} stroke, ${after.state})`);
    if (after.state === 'aim'){
      await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5); await pg.mouse.down();
      await pg.mouse.move(box.x + box.width / 2, box.y + box.height * 0.5 + 120, { steps:6 }); await pg.mouse.up();
      await pg.waitForFunction(n => { const P = window.RTT_PUTT._state().play; return P.state !== 'roll' && (P.strokes > n || P.state === 'done'); }, after.strokes, { timeout:30000 });
      claim(await pg.evaluate(n => window.RTT_PUTT._state().play.strokes > n, after.strokes), 'a pull back and release putts the ball');
    }
    // A DESKTOP NEVER ZOOMS IN: the whole hole stays on screen, and Overview has nothing to put back
    const dres = await pg.evaluate(() => { const S = window.RTT_PUTT._state(), P = S.play, C = P.C; P.t0 = performance.now() - 12345; P.strokes = 2; P.state = 'done';
      Object.keys(localStorage).filter(x => x.indexOf('bag_ppt_v1') === 0).forEach(k0 => { const s0 = JSON.parse(localStorage.getItem(k0)); s0.daily = {}; localStorage.setItem(k0, JSON.stringify(s0)); });
      window.RTT_PUTT._dailyFinish(2, C.par, Math.round(performance.now() - P.t0)); const d = Object.keys(localStorage).filter(x => x.indexOf('bag_ppt_v1') === 0).map(k => Object.values(JSON.parse(localStorage.getItem(k)).daily || {}).find(v => v.done)).find(Boolean); return { ms:d && d.ms, txt:document.body.innerText }; });
    claim(dres.ms >= 12345 && dres.ms < 14000 && /0:12\.\d/.test(dres.txt), `a finished daily keeps its time and the result shows it (${dres.ms} ms)`);
    claim(await pg.evaluate(() => homeModeList().map(m => m.id).indexOf('putt') === 1), 'the Putt Putt Tour card comes second, right after Play 18');
    // THE DAILY TAB: the card only asks while today is unplayed, the calendar has every day back to CAL_BACK,
    // a missed day is shut without the Tour Pass, and a day played late pays but never moves the streak.
    const calk = await pg.evaluate(async () => { const wait = async q => { for (let t = 0; t < 100 && !document.querySelector(q); t++) await new Promise(r => setTimeout(r, 50)); return !!document.querySelector(q); };
      const k = String(todayKey()), td = k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8), add = n => new Date(Date.parse(td + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
      const seed = daily => { localStorage.setItem('bag_ppt_v1@cal', JSON.stringify({ v:2, daily, streak:{ n:2, last:add(-1), best:2 }, tours:{ main:{ lv:1, best:{}, ace:{}, paid:{}, wpaid:{} } } })); };
      const out = {}; window.RTT_PUTT.close(); sbUser = { id:'cal' };
      seed({ [add(-1)]:{ s:3, par:3, done:1 } }); openPutt(); await wait('.pp-tabs [data-tab="daily"]'); out.cardUnplayed = !!document.querySelector('[data-daily]'); window.RTT_PUTT.close();
      seed({ [add(-1)]:{ s:3, par:3, done:1 }, [td]:{ s:2, par:3, done:1 } }); openPutt(); await wait('.pp-tabs [data-tab="daily"]'); out.cardPlayed = !!document.querySelector('[data-daily]');
      document.querySelector('.pp-tabs [data-tab="daily"]').click(); await wait('.pp-cday');
      out.days = document.querySelectorAll('.pp-cday').length; out.todayDone = document.querySelector('.pp-cday[data-day="' + td + '"]').classList.contains('done');
      out.lockN = document.querySelectorAll('.pp-cday.lock').length; document.querySelector('.pp-cday[data-day="' + add(-3) + '"]').click(); await wait('.pp-memsh');
      out.sheet = !!document.querySelector('.pp-memsh'); out.noRound = !document.querySelector('.pt-stage canvas'); document.querySelector('.pp-memsh [data-n]').click();
      window.RTT_PUTT._state().calPreview = true; document.querySelector('.pp-cday[data-day="' + add(-3) + '"]').click(); await wait('.pt-stage canvas');
      const R = window.RTT_PUTT._state().round; out.pastRound = R && R.mode === 'pdaily' && R.day === add(-3) && R.past;
      window.RTT_PUTT._state().play.state = 'done'; window.RTT_PUTT._dailyFinish(2, 3, 9000);
      const st = JSON.parse(localStorage.getItem('bag_ppt_v1@cal')); out.late = st.daily[add(-3)] && st.daily[add(-3)].late === 1; out.streak = st.streak.n; out.last = st.streak.last === add(-1);
      window.RTT_PUTT.close(); sbUser = { id:'chk' }; return out; });
    claim(calk.cardUnplayed && !calk.cardPlayed, `the Daily card shows while today is unplayed and goes once it is played (${calk.cardUnplayed}, ${calk.cardPlayed})`);
    claim(calk.days >= 60 && calk.todayDone, `the Daily tab is a calendar of ${calk.days} days with today marked played`);
    claim(calk.lockN > 0 && calk.sheet && calk.noRound, 'without the Tour Pass a missed day is shut, and pressing it opens the Pass sheet rather than a hole');
    claim(calk.pastRound && calk.late && calk.streak === 2 && calk.last, `a Pass holder plays a missed day, and it is filed late without moving the streak (streak ${calk.streak})`);
    // THE HOLIDAY FOLK on the page, on a fixed clock: each stands by today's page in their season and says their line in the walks'
    // bubble, a tap gives their next line, and a day with no holiday has nobody. The clock is the game's own day key. It runs on a page
    // of its own (a fresh context, its own storage), because a clock moved forward leaves days behind it that the checks after it trip on.
    const hpg = await b.newPage({ viewport:{ width:390, height:844 } }); hpg.on('pageerror', e => errs.push(e.message));
    await hpg.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort()); await hpg.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
    await hpg.waitForFunction(() => window.RTT_PUTT && typeof puttOn === 'function' && window.RTT_PUTT_TRAIL && window.RTT_PUTT_3D, null, { timeout:30000 });
    const hol = await hpg.evaluate(async () => { window.RTT_PUTT_MAPFIRST = true; const wait = async q => { for (let t = 0; t < 100 && !document.querySelector(q); t++) await new Promise(r => setTimeout(r, 50)); return !!document.querySelector(q); };
      const keep = _tzKey, out = {}; sbUser = { id:'hol' };
      for (const day of ['2026-12-03', '2026-12-24', '2027-01-01', '2027-02-14', '2027-02-28', '2027-03-28', '2027-04-22', '2026-11-12', '2027-07-04']){
        window.RTT_PUTT.close(); const n = +day.replace(/-/g, ''); _tzKey = () => n; openPutt(); await wait('.pp-tabs [data-tab="daily"]');
        document.querySelector('.pp-tabs [data-tab="daily"]').click(); await wait('.pp-cday.cur');
        const ids = [...document.querySelectorAll('.pp-calw .pp-hf')].map(e => e.getAttribute('data-folk')), bub = document.querySelector('.pp-calw .pp-hbub'), first = bub ? bub.textContent : '';
        let second = ''; if (ids.length){ const f = document.querySelector('.pp-hf[data-folk="' + ids[0] + '"]'); f.click(); second = bub.textContent; }
        const seen = ids.length ? (() => { const r = document.querySelector('.pp-hf').getBoundingClientRect(), b = bub.getBoundingClientRect(), pgR = document.querySelector('.pp-cday.cur').getBoundingClientRect();
          return r.width > 20 && r.height > 30 && r.left >= -4 && r.right <= innerWidth + 4 && b.left >= -4 && b.right <= innerWidth + 4 && b.bottom <= pgR.top + 2; })() : true;
        out[day] = { ids:ids.join('+'), first, second, seen, today:document.querySelector('.pp-cday.cur').getAttribute('data-day') === day }; }
      _tzKey = keep; window.RTT_PUTT.close(); return out; });
    const HF = await hpg.evaluate(() => window.RTT_PUTT.HOLIDAY_FOLK); await hpg.close();
    const hw = { '2026-12-03':'santa+krampus', '2026-12-24':'santa+mrsclaus', '2027-01-01':'fathertime', '2027-02-14':'cupid', '2027-02-28':'toothfairy', '2027-03-28':'easterbunny', '2027-04-22':'mothernature', '2026-11-12':'', '2027-07-04':'' };
    const hbad = Object.keys(hw).filter(d => { const o = hol[d], id = hw[d].split('+')[0]; if (!o.today || o.ids !== hw[d] || !o.seen) return true;
      return id ? !(o.first === HF[id].name + HF[id].say[0] && o.second === HF[id].name + HF[id].say[1]) : !!o.first; });
    claim(!hbad.length, `on a fixed clock the Daily tab stands each of the holiday folk by today's page in their season, on screen at 390 x 844, saying their first line and a tap their second, and nobody on a day without a holiday (${Object.keys(hw).map(d => d.slice(5) + ' ' + (hol[d].ids || 'nobody')).join(', ')})` + (hbad.length ? ': ' + hbad.map(d => d + ' ' + JSON.stringify(hol[d])).join('; ') : ''));
    // THE WALK TO THE NEXT HOLE IS A PLACE (trail.js): Next opens a 3D trail of the world, walked with a stick,
    // with a waypoint on the hole ahead. No coin lies loose: chests are hidden off the path, and opening one throws
    // its coins onto the ground to be walked over and paid into the account. A chest behind a locked gate and its
    // key, and a golden ball, are picked up and kept in the Tour record; walking through the arch opens the hole; Skip goes straight there.
    // Where two worlds meet a wall stands across the land: with the stars its door opens, short of them it holds.
    const wk = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), seed = (s, lv) => { const best = {}; for (let n = 1; n <= 18; n++) best[n] = s;
      localStorage.setItem('bag_ppt_v1@walk', JSON.stringify({ v:2, met:['clubhouse', 'school', 'candy'], tours:{ main:{ lv, best, ace:{}, paid:{}, wpaid:{} } } })); };   // greeters met: their section is below
      const S = () => window.RTT_PUTT._state(), T = () => window.RTT_PUTT._trail(), rec = () => (JSON.parse(localStorage.getItem('bag_ppt_v1@walk')).trail || {});
      const open = async n => { window.RTT_PUTT._walkTo(n); for (let i = 0; i < 400 && !T(); i++) await sleep(50); await sleep(150); return T(); };
      const visit = async (t, x, y) => { t.goTo(x, y + 0.05); await sleep(120); };
      window.RTT_PUTT.close(); sbUser = { id:'walk' }; seed(1, 19); openPutt(); await sleep(300);
      // NO TWO WALKS ALIKE: the shapes and where the chests are hidden change from trail to trail
      const plans = []; for (let f = 1; f < 18; f++) plans.push(window.RTT_PUTT._trailPlan(f));
      out.styles = new Set(plans.map(p => p.style)).size; out.clrs = new Set(plans.map(p => p.clrKind + (p.spur.length ? 's' : 'h'))).size;
      const cpos = p => JSON.stringify(p.items.filter(t => t.k === 'chest').map(t => [t.x | 0, t.y | 0]));
      out.sameCoins = plans.slice(1).filter((p, i) => cpos(p) === cpos(plans[i])).length;
      out.looseCoins = plans.reduce((n, p) => n + p.items.filter(t => t.k === 'coin').length, 0);
      out.oneChest = plans.every(p => p.items.filter(t => t.k === 'chest').length === 1);
      out.offPath = plans.every(p => p.items.filter(t => t.k === 'chest' && !t.main).every(t => p.walkD(t.x, t.y) > 4));
      out.drops = plans.every(p => p.items.filter(t => t.k === 'chest').every(t => t.drops.length >= 4));
      const fromL = 1 + plans.findIndex(p => p.fence), fromT = 1 + plans.findIndex(p => p.items.some(t => t.k === 'trinket'));
      let t = await open(fromL);
      out.trail = !!t && S().screen === 'trail' && !S().round && !!document.querySelector('.pp-tcv');
      out.mark = !!document.querySelector('.pp-pin.on,.pp-way.on');
      const p0 = t.pos(); t.stick(0, -1); await sleep(900); t.stick(0, 0); const p1 = t.pos(); out.moved = p0[1] - p1[1];
      // THE STICK IS FOR A TOUCH SCREEN: on a desktop there is none on screen, a drag does not walk him, and the keys do
      out.noStick = !matchMedia('(pointer: coarse)').matches && !document.querySelector('.pp-stick');
      await sleep(400); { const bx = document.querySelector('.pp-tcv').parentNode, r = bx.getBoundingClientRect(), q0 = t.pos(), ev = (ty, x, y) => new PointerEvent(ty, { pointerId:7, clientX:x, clientY:y, bubbles:true, cancelable:true });
        bx.dispatchEvent(ev('pointerdown', r.left + r.width / 2, r.top + r.height / 2)); window.dispatchEvent(ev('pointermove', r.left + r.width / 2, r.top + r.height / 2 - 60));
        await sleep(600); window.dispatchEvent(ev('pointerup', r.left + r.width / 2, r.top + r.height / 2 - 60)); const q1 = t.pos(); out.dragStill = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) < 0.05;
        window.dispatchEvent(new KeyboardEvent('keydown', { code:'ArrowDown', key:'ArrowDown', bubbles:true })); await sleep(600); window.dispatchEvent(new KeyboardEvent('keyup', { code:'ArrowDown', key:'ArrowDown', bubbles:true }));
        const q2 = t.pos(); out.keyWalk = Math.hypot(q2[0] - q1[0], q2[1] - q1[1]); }
      const P = t.plan(), its = t.items(), key = its.find(i => i.k === 'key'), chest = its.find(i => i.k === 'chest' && i.main), gold = its.find(i => i.k === 'golden'), K = 'main:' + (fromL + 1);
      const paid = []; const h0 = S().host, c0 = h0.coins; h0.coins = (n, l) => { paid.push(n); };
      const coinsOf = c => its.filter(i => i.k === 'coin' && i.ch === c);
      // what there is to find is listed on screen, each with its own picture
      out.list = [...document.querySelectorAll('[data-tlist] span')].map(e => e.textContent); out.listImgs = document.querySelectorAll('[data-tlist] img').length;
      out.locked = !!P.fence && !!key && !!chest; await visit(t, chest.x, chest.y + 2.4); out.shutChest = !(rec()[K] && (rec()[K].ch || []).indexOf(chest.id) >= 0);
      // the chest: nothing on the ground until it is opened, then its coins land round it and are walked over
      out.buried = coinsOf(chest).every(c => !c.out);
      await visit(t, key.x, key.y); await visit(t, P.lockGate.x, P.lockGate.y); await visit(t, chest.x, chest.y + 2.0); await sleep(2600);
      const cc = coinsOf(chest), stand = [chest.x, chest.y + 2.05], left = cc.slice().sort((a, b) => Math.hypot(b.x - stand[0], b.y - stand[1]) - Math.hypot(a.x - stand[0], a.y - stand[1]))[0], hc = cc.filter(c => c !== left && Math.hypot(c.x - left.x, c.y - left.y) > 1.6); out.burst = cc.length >= 4 && cc.every(c => c.out);
      const bal0 = (document.querySelector('[data-bal]') || {}).textContent;
      for (const c of hc) await visit(t, c.x, c.y);
      const got = cc.filter(c => c.done).length; out.hidCoins = hc.every(c => c.done) && !left.done; out.paid = got > 0 && paid.reduce((a, b) => a + b, 0) === got * window.RTT_PUTT_TRAIL.COIN_V && paid.length === got;
      await visit(t, gold.x, gold.y); out.flying = t.fx(); out.bub0 = !document.querySelector('[data-bub]') || document.querySelector('[data-bub]').hidden || !/olden/.test(document.querySelector('[data-bub]').textContent); await sleep(1400); out.landed = t.fx() === 0 && !!document.querySelector('[data-gold].pp-bump'); h0.coins = c0;
      out.listGot = document.querySelectorAll('[data-tlist] span.got').length;
      const r = rec()[K] || {}; out.coin = hc.every(c => (r.c || []).indexOf(c.id) >= 0); out.key = r.key === 1; out.chest = (r.ch || []).indexOf(chest.id) >= 0; out.gold = r.g === 1; out.bub = (document.querySelector('[data-bub]') || {}).textContent || '';
      // walking through the arch opens the hole
      await visit(t, P.cx(0), 2.5); t.stick(0, -1); for (let i = 0; i < 40 && !(S().round && S().round.lv === fromL + 1); i++) await sleep(50); out.reached = S().round && S().round.lv; out.want = fromL + 1;
      // what was picked up stays picked up
      t = await open(fromL); const it2 = t.items(), lc = it2.find(i => i.id === left.id);
      out.kept = hc.length > 0 && it2.filter(i => i.k === 'coin' && hc.some(c => c.id === i.id)).every(i => i.done) && it2.find(i => i.k === 'chest').done && lc.out && !lc.done;
      document.querySelector('[data-skip]').click(); await sleep(80); { const sw0 = document.querySelector('.pp-skipw [data-skip]'); if (sw0){ sw0.click(); await sleep(80); } } out.skipTo = S().round && S().round.lv;
      // a trail that still holds rewards warns before Skip leaves it: Keep walking stays, Skip anyway goes
      t = await open(fromT); document.querySelector('.pp-trail [data-skip]').click(); await sleep(80);
      const sw = document.querySelector('.pp-skipw'); out.warn = !!sw && /still has/.test(sw.textContent);
      if (sw) sw.querySelector('[data-n]').click(); await sleep(60); out.stay = !document.querySelector('.pp-skipw') && !!window.RTT_PUTT._trail();
      document.querySelector('.pp-trail [data-skip]').click(); await sleep(80); const sw2 = document.querySelector('.pp-skipw [data-skip]'); if (sw2) sw2.click(); await sleep(80);
      out.gone = !window.RTT_PUTT._trail();
      // the rare things: a trinket and whatever else that trail carries, into the record and the Bag
      t = await open(fromT); const rares = t.items().filter(i => i.k === 'trinket' || i.k === 'part' || i.k === 'life');
      for (const it of rares) await visit(t, it.x, it.y);
      const st2 = JSON.parse(localStorage.getItem('bag_ppt_v1@walk')); out.tk = (st2.tk || []).length; out.rk = rares.map(i => i.k).join(',');
      out.parts = ((st2.pp || {}).parts || []).length; out.bank = (st2.bank || []).length;
      window.RTT_PUTT._bag(); await sleep(60); out.bagTk = document.querySelectorAll('.pp-bag .pp-btk i.on').length; const bs = document.querySelector('.pp-bag [data-n]'); if (bs) bs.click();
      // the world door, with the stars
      t = await open(18); const G = t.plan().gate; out.cross = !!G;
      await visit(t, G.x, G.y + 4); t.stick(0, -1); for (let i = 0; i < 60 && !out.doorOpen; i++){ await sleep(50); if (document.querySelector('.pp-door.fill')) out.doorOpen = true; }
      for (let i = 0; i < 80 && !(t.gate() && t.gate().open && !document.querySelector('.pp-door')); i++) await sleep(50);
      t.stick(0, -1); await sleep(1100); out.passed = t.pos()[1] < G.y - 1; t.stick(0, 0);
      await visit(t, t.plan().cx(0), 2.5); t.stick(0, -1); for (let i = 0; i < 60 && !(S().round && S().round.lv === 19); i++) await sleep(50); out.through = S().round && S().round.lv;
      // and without
      window.RTT_PUTT.close(); seed(2, 18); openPutt(); await sleep(300); t = await open(18); const G2 = t.plan().gate;
      await visit(t, G2.x, G2.y + 4); t.stick(0, -1); for (let i = 0; i < 80 && !out.shutTxt; i++){ await sleep(50); const sm = document.querySelector('.pp-door small'); if (sm) out.shutTxt = sm.textContent; }
      for (let i = 0; i < 100 && document.querySelector('.pp-door'); i++) await sleep(50);
      t.stick(0, -1); await sleep(900); t.stick(0, 0); out.held = t.pos()[1] > G2.y && S().screen === 'trail';
      // the golfer on the map is a door into the walk too
      window.RTT_PUTT.close(); seed(1, 19); openPutt(); await sleep(300); const me = document.querySelector('.pp-me.tap'); if (me) me.click(); for (let i = 0; i < 400 && !T(); i++) await sleep(50); out.tap = S().screen === 'trail';
      window.RTT_PUTT.close(); sbUser = { id:'chk' }; return out; });
    claim(wk.styles >= 3 && wk.clrs >= 3 && wk.sameCoins === 0, `seventeen trails take at least three shapes and three kinds of clearing, and no two hide their chests in the same places (${wk.styles}, ${wk.clrs}, ${wk.sameCoins})`);
    claim(wk.looseCoins === 0 && wk.oneChest && wk.offPath && wk.drops, `no coin lies loose on a trail: every trail has one chest, a hidden one off the path, with coins to throw (${wk.looseCoins} loose)`);
    claim(wk.listImgs >= 3 && wk.listImgs === wk.list.length && wk.list.some(x => /Chest/.test(x)) && wk.list.some(x => /Golden ball/.test(x)) && wk.list.some(x => /Key/.test(x)) && wk.listGot >= 3, `the trail lists every find with its own picture, and ticks them off (${JSON.stringify(wk.list)}, ${wk.listGot} ticked)`);
    claim(wk.buried && wk.burst && wk.hidCoins && wk.paid, `opening the chest throws its coins onto the ground, and each one walked over is paid into the account (${JSON.stringify([wk.buried, wk.burst, wk.hidCoins, wk.paid])})`);
    claim(wk.tk === 1 && wk.bagTk === 1 && (wk.rk.indexOf('part') < 0 || wk.parts === 1) && (wk.rk.indexOf('life') < 0 || wk.bank === 1), `a trinket and the rare things on its trail are kept, and the Bag shows them (${wk.rk}: ${wk.tk}, ${wk.parts}, ${wk.bank}, bag ${wk.bagTk})`);
    claim(wk.trail && wk.mark && wk.moved > 3, `Next opens the trail with the golfer and a waypoint, and the stick walks him (${wk.trail}, ${wk.mark}, ${(wk.moved || 0).toFixed(1)} ft)`);
    claim(wk.noStick && wk.dragStill && wk.keyWalk > 1, `on a desktop there is no stick on screen and a drag does not walk him; the arrow keys do (${wk.noStick}, ${wk.dragStill}, ${(wk.keyWalk || 0).toFixed(1)} ft)`);
    claim(wk.locked && wk.shutChest && wk.coin && wk.key && wk.chest && wk.gold && /Golden ball/.test(wk.bub), `the coins, the key, the chest it opens and the golden ball are picked up and kept (${JSON.stringify([wk.coin, wk.key, wk.chest, wk.gold, wk.bub])})`);
    claim(wk.flying > 0 && wk.landed && wk.bub0, `a find does not just vanish: it pops up and flies to the top of the screen, which pulses as it lands, and the bubble waits until it has (${wk.flying}, ${wk.landed}, ${wk.bub0})`);
    claim(wk.warn && wk.stay && wk.gone, `Skip on a trail that still holds rewards warns first, Keep walking stays on the trail, and skipping anyway leaves it (${wk.warn}, ${wk.stay}, ${wk.gone})`);
    claim(wk.reached === wk.want && wk.kept && wk.skipTo === wk.want, `walking through the arch opens the hole, what was picked up stays picked up, a coin left on the ground is still there, and Skip goes straight there (${wk.reached}, ${wk.kept}, ${wk.skipTo})`);
    claim(wk.cross && wk.doorOpen && wk.passed && wk.through === 19, `with the stars, the world door on the trail opens and he walks on into World 2 (${wk.doorOpen}, ${wk.passed}, hole ${wk.through})`);
    claim(/Need \d+ more/.test(wk.shutTxt || '') && wk.held, `short of the stars, the door stays shut, says how many more, and he cannot walk past it (${wk.shutTxt})`);
    claim(wk.tap, 'tapping the golfer on the map starts the walk to the next hole');
    /* A CREEK ACROSS THE LAND, crossed on a bridge. Over the whole main tour: the walk is never wet, nothing to
       pick up lies in the water, every crossing has its bridge and its deck is dry, and the creeks come in the
       worlds' own kinds. Then he really walks across one: the deck holds him and the water either side does not. */
    const cr = await pg.evaluate(async () => { const out = { n:0, kinds:{}, wet:0, inWater:0, bridges:0, crossings:0, dryDeck:true }, sleep = ms => new Promise(r => setTimeout(r, ms)), best = {};
      for (let n = 1; n <= 576; n++) best[n] = 3;
      localStorage.setItem('bag_ppt_v1@walk', JSON.stringify({ v:2, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
      window.RTT_PUTT.close(); sbUser = { id:'walk' }; openPutt(); await sleep(300);
      let firstWater = 0;
      for (let f = 1; f < 576; f++){ const P = window.RTT_PUTT._trailPlan(f);
        for (const p of P.path){ const o = P.poolAt(p[0], p[1]); if ((o && o.k === 'water') || P.seaAt(p[0], p[1])) out.wet++; }
        if (!P.creek) continue; out.n++; out.kinds[P.creek.k] = 1; if (P.creek.k === 'water' && !firstWater) firstWater = f;
        out.crossings += P.creek.xs.length; out.bridges += P.things.filter(t => t.k === 'bridge').length;
        out.inWater += P.items.filter(t => P.poolAt(t.x, t.y)).length;
        for (const c of P.creek.xs) if (P.poolAt(c.x, c.y) || !P.deckAt(c.x, c.y)) out.dryDeck = false; }
      if (firstWater){ window.RTT_PUTT._walkTo(firstWater); for (let i = 0; i < 400 && !window.RTT_PUTT._trail(); i++) await sleep(50); await sleep(200);
        const t = window.RTT_PUTT._trail(), P = t.plan(), c = P.creek.xs[0], side = (x, y) => Math.sign(y - P.creek.cy(x));
        // back from the bridge on the path, then walk along it
        t.goTo(c.x - c.t[0] * (c.half + 2.5), c.y - c.t[1] * (c.half + 2.5)); await sleep(150); const s0 = side(...t.pos());
        t.stick(c.t[0], c.t[1]); await sleep(1600); t.stick(0, 0); out.over = side(...t.pos()) !== s0;
        // and off the side of the deck: the water holds him
        // set down on the crossing and left until the walk across has stopped carrying him: a busy page can drift him a
        // fraction of a foot toward the bank, where a slanted creek leaves dry land beside the deck
        for (let i = 0; i < 30; i++){ t.goTo(c.x, c.y); await sleep(150); const q = t.pos(); if (Math.hypot(q[0] - c.x, q[1] - c.y) < 0.03) break; }
        // the creek crosses the path at a slant, so on one side of the crossing the bank can come right up to the deck:
        // he is pushed off the side where the deck meets water, read off the ground from where he actually stands
        const q0 = t.pos(), sideTo = sg => { for (let d = 0.1; d < 5; d += 0.1){ const x = q0[0] - c.t[1] * sg * d, y = q0[1] + c.t[0] * sg * d;
            if (P.poolAt(x, y)) return d; if (!P.deckAt(x, y)) return 99; } return 99; },
          sg = sideTo(1) <= sideTo(-1) ? 1 : -1, nx = -c.t[1] * sg, ny = c.t[0] * sg;
        // pushed square off that side of the deck he reaches its edge and never sets foot in the water. Held against the
        // water he may slide along the edge and off the end of the bridge onto the bank (how soon depends on the frame
        // rate), which is walking, not swimming, so how far he ends up is not asked
        let dry = true, far = 0; t.stick(nx, ny); for (let k = 0; k < 12; k++){ await sleep(100); const q = t.pos(); if (P.poolAt(q[0], q[1])) dry = false; far = Math.max(far, (q[0] - q0[0]) * nx + (q[1] - q0[1]) * ny); } t.stick(0, 0);
        out.held = dry && far > 1; out.hi = [dry, +far.toFixed(2), firstWater, sg]; }
      window.RTT_PUTT.close(); sbUser = { id:'chk' }; return out; });
    claim(cr.n >= 25 && Object.keys(cr.kinds).length >= 3 && cr.wet === 0 && cr.inWater === 0 && cr.bridges === cr.crossings && cr.dryDeck,
      `creeks cross ${cr.n} trails of the tour in ${Object.keys(cr.kinds).join(', ')}: the walk is never wet, nothing lies in the water, and every crossing has a dry bridge (${cr.wet} wet, ${cr.inWater} in water, ${cr.bridges}/${cr.crossings} bridged)`);
    claim(cr.over && cr.held, `he walks across a bridge, and the water beside the deck holds him (${cr.over}, ${cr.held}, ${JSON.stringify(cr.hi)})`);
    /* THE SMALL PUZZLES (trail.js puzzle()). A world with gyms carries none of them (the owner, 2026-10-17): its trails
       have their gyms instead, so no main tour trail in a gym world has a puzzle, and its plan says so (pzKind 'none').
       The small puzzles live on where there are no gyms (the Members Tour's worlds, and any main world still without
       its gyms), and each kind pays its coin bonus out of its own chest. Every kind is played here for real, on its
       first trail there: the three lights lit, the spot dug, the plate stepped on and the pen's gate beaten, the crate
       jammed against its rock and then pushed the right way. Each asks the thing it is about, never only that it
       ended: a prize that turns up before its puzzle is done, a gate that never shuts, a crate that goes either way,
       all fail here. And the local on a puzzle trail gives its clue. */
    const pzr = await pg.evaluate(async () => { const out = { gymTrails:0, gymWorlds:{}, gymPz:0, gymNotNone:0, n:0, pz:0, kinds:{}, drops:true, solo:true }, sleep = ms => new Promise(r => setTimeout(r, ms)), best = {}, bm = {}, TR = window.RTT_PUTT_TRAIL, GLz = window.RTT_PUTT_GYMS;
      for (let n = 1; n <= 576; n++) best[n] = 3; for (let n = 1; n <= 18; n++) bm[n] = 3;
      localStorage.setItem('bag_ppt_v1@pzl', JSON.stringify({ v:2, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'haunted', 'harvest'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} }, members:{ lv:18, best:bm, ace:{}, paid:{}, wpaid:{} } } }));
      window.RTT_PUTT.close(); sbUser = { id:'pzl' }; openPutt(); await sleep(300);
      const S = () => window.RTT_PUTT._state(), T = () => window.RTT_PUTT._trail(), rec = () => (JSON.parse(localStorage.getItem('bag_ppt_v1@pzl')).trail || {}), first = {};
      // the main tour: a gym world's trails carry no puzzle
      for (let f = 1; f < 576; f++){ const P = window.RTT_PUTT._trailPlan(f), th = P.spec.theme; if (!GLz.GYMS.some(g => g.world === th)) continue;
        out.gymTrails++; out.gymWorlds[th] = 1; if (P.puzzle) out.gymPz++; if (!P.spec.cross && P.spec.pzKind !== 'none') out.gymNotNone++; }
      // where they live on: the Members Tour first, then a main world with no gyms yet
      const where = [];
      for (let f = 1; f < window.RTT_PUTT.TOURS.members.levels.length; f++) where.push(['members', f, 9]);
      for (let f = 1; f < 576; f++) where.push(['main', f, 18]);
      for (const [tid, f, per] of where){ const P = window.RTT_PUTT._trailPlan(f, tid); if (tid === 'main' && GLz.GYMS.some(g => g.world === P.spec.theme)) continue; out.n++; const pz = P.puzzle; if (!pz) continue; out.pz++; out.kinds[pz.k] = (out.kinds[pz.k] || 0) + 1;
        const pr = P.items.filter(t => t.k === 'prize'); if (pr.length !== 1 || pr[0].drops.length !== TR.PZ_COINS) out.drops = false;
        if (!pz.clue || P.items.filter(t => t.k === 'chest').length !== 1) out.solo = false;
        if (!first[pz.k] && f % per && !P.spec.greet && P.items.some(t => t.k === 'npc')) first[pz.k] = [tid, f]; }
      out.first = first;
      // reopening the mode makes a new host, so the payout is watched on whichever host is current
      const paid = []; let hk = null, hc = null; const hook = () => { const h = S().host; if (h !== hk){ if (hk) hk.coins = hc; hk = h; hc = h.coins; h.coins = n => { paid.push(n); }; } };
      const open = async w => { window.RTT_PUTT.close(); openPutt(); await sleep(200); hook(); window.RTT_PUTT._walkTo(w[1], w[0]); for (let i = 0; i < 600 && !T(); i++) await sleep(50); await sleep(200); hook(); return T(); };
      const visit = async (t, x, y, ms) => { t.goTo(x, y); await sleep(ms || 140); };
      const collectAll = async (t, prize) => { await sleep(2600); const cs = t.items().filter(c => c.k === 'coin' && c.ch && c.ch.id === prize.id); for (const c of cs){ t.goTo(c.x, c.y); for (let i = 0; i < 40 && !c.done; i++) await sleep(50); } return cs; };   // wait for each pickup, not a fixed time (a slow runner missed one)
      const away = t => { const P = t.plan(); t.goTo(P.path[0][0], P.path[0][1]); };
      // the local gives the clue
      if (first.fire){ const t = await open(first.fire), P = t.plan(), npc = t.items().find(i => i.k === 'npc');
        await visit(t, npc.x, npc.y + 8, 200); await visit(t, npc.x, npc.y + 2.6, 260); out.clue = t.bubble().indexOf(P.puzzle.clue) >= 0;
        // a bubble stays over the one who said it: walk off while the local is still talking and it does not follow
        { const at = () => { const v = t.view(), b = document.querySelector('[data-bub]'), q = t.scr(npc.x, npc.y, 0); return { bx:parseFloat(b.style.left), nx:q[0] / (window.devicePixelRatio || 1), hid:b.hidden }; };
          const a0 = at(); await visit(t, npc.x + 3.2, npc.y + 2.6, 300); const a1 = at();
          out.bubStays = !a1.hid && Math.abs((a1.bx - a1.nx) - (a0.bx - a0.nx)) < 2 && t.bubble().indexOf(P.puzzle.clue) >= 0; }
        // the lights: no prize until all three are lit, then it opens and pays
        const its = t.items(), prize = its.find(i => i.k === 'prize'), fires = its.filter(i => i.k === 'fire');
        await visit(t, prize.x, prize.y + 2); out.fireHidden = !prize.done && !t.pz().shown;
        for (let i = 0; i < 2; i++) await visit(t, fires[i].x, fires[i].y + 1.2); await visit(t, prize.x, prize.y + 2); out.twoLit = !t.pz().shown && !prize.done;
        await visit(t, fires[2].x, fires[2].y + 1.2); out.allLit = t.pz().shown; paid.length = 0;
        await visit(t, prize.x, prize.y + 2); out.fireOpen = prize.done; const cs = await collectAll(t, prize);
        out.firePaid = paid.reduce((a, b) => a + b, 0); out.fireWant = cs.length * TR.COIN_V; out.fireRec = (rec()[first.fire[0] + ':' + (first.fire[1] + 1)] || {}).pz === 1;
        // and it stays solved
        const t2 = await open(first.fire); out.fireKept = t2.pz().solved && t2.items().find(i => i.k === 'prize').done; }
      // the dig: stand where the footprints stop and the chest comes up
      if (first.dig){ const t = await open(first.dig), P = t.plan(), prize = t.items().find(i => i.k === 'prize');
        await visit(t, prize.x, prize.y + 1.5); out.digHidden = !prize.done && !t.pz().shown;
        paid.length = 0; await visit(t, P.puzzle.spot[0], P.puzzle.spot[1], 900); out.dug = t.pz().shown && prize.done; const cs = await collectAll(t, prize); out.digPaid = paid.reduce((a, b) => a + b, 0) === cs.length * TR.COIN_V && cs.length > 0; }
      // the plate: the gate is shut, the plate opens it for a while, it shuts again, and once the chest is open it stays open
      if (first.plate){ const t = await open(first.plate), P = t.plan(), pen = P.pen, pl = P.puzzle.plate, gx = pen.x, gyy = pen.y + pen.r, prize = t.items().find(i => i.k === 'prize');
        away(t); await sleep(120); out.shut = t.blocked(gx, gyy);
        await visit(t, pl.x, pl.y, 200); away(t); await sleep(120); out.opened = !t.blocked(gx, gyy);
        await sleep(pl.t * 1000 + 400); out.shutAgain = t.blocked(gx, gyy);
        await visit(t, pl.x, pl.y, 200); paid.length = 0; await visit(t, pen.x, pen.y + 1.9, 200); out.plateOpen = prize.done; const cs = await collectAll(t, prize);
        away(t); await sleep(pl.t * 1000 + 400); out.staysOpen = !t.blocked(gx, gyy); out.platePaid = paid.reduce((a, b) => a + b, 0) === cs.length * TR.COIN_V && cs.length > 0; }
      // the crate: pushed toward its rock it jams, pushed from the rock's side it clears the gap
      if (first.push){ const t = await open(first.push), P = t.plan(), pen = P.pen, C = t.pz().crate, gx = pen.x, gyy = pen.y + pen.r, prize = t.items().find(i => i.k === 'prize'), H = 0.8 + 0.55;
        out.blockedAtFirst = t.blocked(gx, gyy);
        await visit(t, C.x - C.rock * (H + 0.06), C.y); t.stick(C.rock, 0); await sleep(1200); t.stick(0, 0); out.jam = +Math.abs(C.x - C.x0).toFixed(2); out.stillShut = t.blocked(gx, gyy);
        await visit(t, C.x + C.rock * (H + 0.06), C.y); t.stick(-C.rock, 0); await sleep(1800); t.stick(0, 0); out.pushed = +Math.abs(C.x - C.x0).toFixed(2); out.cleared = !t.blocked(gx, gyy);
        paid.length = 0; await visit(t, pen.x, pen.y + 1.9, 200); out.pushOpen = prize.done; const cs = await collectAll(t, prize); out.pushPaid = paid.reduce((a, b) => a + b, 0) === cs.length * TR.COIN_V && cs.length > 0; }
      if (hk) hk.coins = hc; window.RTT_PUTT.close(); sbUser = { id:'chk' }; return out; });
    claim(pzr.gymTrails > 0 && pzr.gymPz === 0 && pzr.gymNotNone === 0, `no world with gyms carries a small puzzle: none on the ${pzr.gymTrails} trails of ${Object.keys(pzr.gymWorlds).length} gym worlds, each planned with none (${pzr.gymPz} puzzles, ${pzr.gymNotNone} not none)`);
    claim(Object.keys(pzr.kinds).length === 4 && ['fire', 'dig', 'plate', 'push'].every(k => pzr.first[k]), `the small puzzles live on where there are no gyms, all four kinds (${pzr.pz} of ${pzr.n} trails: ${JSON.stringify(pzr.kinds)})`);
    claim(pzr.drops && pzr.solo, `every puzzle has a clue and its own chest of coins, and its trail still has its one chest`);
    claim(pzr.clue, `the local on a puzzle trail gives its clue`);
    claim(pzr.bubStays, `a local's speech bubble stays over the local when the golfer walks away, never following the golfer`);
    claim(pzr.fireHidden && pzr.twoLit && pzr.allLit && pzr.fireOpen && pzr.firePaid > 0 && pzr.firePaid === pzr.fireWant && pzr.fireRec && pzr.fireKept, `the three lights: no chest until all three are lit, then it opens, pays, and stays solved (${JSON.stringify([pzr.fireHidden, pzr.twoLit, pzr.allLit, pzr.fireOpen, pzr.firePaid, pzr.fireRec, pzr.fireKept])})`);
    claim(pzr.digHidden && pzr.dug && pzr.digPaid, `the footprints: the chest is buried until he stands where they stop, then it comes up and pays (${JSON.stringify([pzr.digHidden, pzr.dug, pzr.digPaid])})`);
    claim(pzr.shut && pzr.opened && pzr.shutAgain && pzr.plateOpen && pzr.staysOpen && pzr.platePaid, `the plate: the pen's gate is shut, opens off the plate, shuts again, and stays open once the chest is had (${JSON.stringify([pzr.shut, pzr.opened, pzr.shutAgain, pzr.plateOpen, pzr.staysOpen, pzr.platePaid])})`);
    claim(pzr.blockedAtFirst && pzr.jam <= 0.65 && pzr.stillShut && pzr.pushed >= 1.7 && pzr.cleared && pzr.pushOpen && pzr.pushPaid, `the crate: pushed toward its rock it jams (${pzr.jam} ft), pushed from the rock's side it clears the gap (${pzr.pushed} ft), and the chest pays (${JSON.stringify([pzr.blockedAtFirst, pzr.stillShut, pzr.cleared, pzr.pushOpen, pzr.pushPaid])})`);
    /* THE GYMS ON THEIR TRAILS (gyms.js, trail.js, putt.js). Every gym the tour carries stands on its trail clear of the
       walk, its gate a few steps off the path and reachable, the trail still walkable from start to arch, with its
       civilian at the gate and its vault on the list, and nothing tall over its room on screen. Then a gym is
       played for real: walked into at its gate, a wrong push undone with the lever (twice, so the civilian's plainer
       line comes), walked out of and back into, and solved by its recorded proof, one tile a step. The vault pays its
       coins once and the badge is kept; opened again the gym shows as it was left solved. */
    const gyr = await pg.evaluate(async () => { const out = { trails:[] }, sleep = ms => new Promise(r => setTimeout(r, ms)), best = {}, GL = window.RTT_PUTT_GYMS;
      for (let n = 1; n <= 576; n++) best[n] = 3;
      localStorage.setItem('bag_ppt_v1@gyc', JSON.stringify({ v:2, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
      window.RTT_PUTT.close(); sbUser = { id:'gyc' }; openPutt(); await sleep(300);
      const segMin = (P, x, y) => { let m = 1e9; for (let i = 0; i < P.path.length - 1; i++){ const a = P.path[i], c = P.path[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], L = dx * dx + dy * dy || 1e-9, u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)); m = Math.min(m, Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u)); } return m; };
      const want = GL.GYMS.map(g => g.id).sort().join(), got = [];
      for (let f = 1; f < 576; f++){ const P = window.RTT_PUTT._trailPlan(f); if (!P.spec.gym) continue; got.push(P.spec.gym);
        const G = P.gym, o = { f, id:P.spec.gym, has:!!G }; out.trails.push(o); if (!G) continue;
        let near = 1e9; for (let y = G.y0; y <= G.y0 + G.d; y += 0.5) for (let x = G.x0; x <= G.x0 + G.w; x += 0.5) near = Math.min(near, segMin(P, x, y));
        o.clear = +near.toFixed(2); o.gateOff = +segMin(P, G.ax, G.ay).toFixed(2);
        const FL = P._fl, G0 = FL.flood(false); o.gateReach = FL.near(G0, G.ax, G.ay + 0.3, 0.9); o.archReach = FL.near(G0, P.arch.x, 1.2, 2);
        o.inside = P.items.filter(t => t.k !== 'vault' && P.inGym(t.x, t.y, 0.3)).length + P.things.filter(t => t.k !== 'gym' && P.inGym(t.x, t.y, 0.3)).length;
        /* nothing tall over the room on screen: the camera's 42 degrees stand a thing H tall up the screen by H cos 42
           against the ground's y sin 42. The room's rect (floor to the top of its walls, 3.4 ft) plus 1.5 ft all round is
           kept clear of every tree, landmark, rock and lamp, measured here on its own from each thing's footprint */
        { const SE = Math.sin(42 * Math.PI / 180), CE = Math.cos(42 * Math.PI / 180), m = 1.5, rt = G.y0 * SE - 3.4 * CE, rb = (G.y0 + G.d) * SE;
          o.over = P.things.filter(t => t.k !== 'gym' && t.k !== 'bridge' && (t.h || 0) > 0.2).filter(t => { const rx = t.w ? t.w / 2 : (t.cr || t.r || 0.5), ry = t.d ? t.d / 2 : (t.r || 0.5);
            const dx = Math.max(G.x0 - t.x, 0, t.x - G.x0 - G.w); if (dx >= rx + m) return false;
            return t.y * SE - t.h * CE < rb + m * SE && (t.y + ry) * SE > rt - m * SE; }).map(t => t.k); }
        o.civ = !!P.civ && FL.near(G0, P.civ.x, P.civ.y + 1.4, 1.2); o.vault = P.items.some(t => t.k === 'vault'); o.leftNames = window.RTT_PUTT._trailLeft ? window.RTT_PUTT._trailLeft(f + 1) : null;
        /* ONLY AT ITS DOOR: the trail's own path walked from its start to the arch at walking pace, anywhere across its
           width (PW, 2.2 ft either side), never meets the walk's door test (atGymDoor, the one way in); up the spur from the
           path to the door and on into the wall, it does, and only within a step of the door */
        { const D = window.RTT_PUTT_TRAIL.atGymDoor, V = 10; let path = 0, far = 0, spur = 0;
          for (let i = 0; i < P.path.length - 1; i++){ const a = P.path[i], c = P.path[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-9, tx = (c[0] - a[0]) / L, ty = (c[1] - a[1]) / L;
            for (let u = 0; u < L; u += 0.1) for (let w = -2.2; w <= 2.21; w += 0.55){ const x = a[0] + tx * u - ty * w, y = a[1] + ty * u + tx * w; if (D(G, x, y, ty * V)){ path++; far = Math.max(far, Math.hypot(x - G.ax, y - G.ay)); } } }
          const s0 = G.spur[0], legs = [[s0, [G.ax, G.ay]], [[G.ax, G.ay], [G.ax, G.ay - 0.25]]];
          for (const [a, c] of legs){ const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-9, ty = (c[1] - a[1]) / L; for (let u = 0; u <= L; u += 0.05){ const x = a[0] + (c[0] - a[0]) * u / L, y = a[1] + (c[1] - a[1]) * u / L; if (D(G, x, y, ty * V)){ spur++; far = Math.max(far, Math.hypot(x - G.ax, y - G.ay)); } } }
          o.door = { path, spur, far:+far.toFixed(2) }; } }
      out.all = got.sort().join() === want;
      /* the walk QA found (2026-11-19): Loch Ness's gatekeeper trail, whose arch is 0.75 ft off the line of its door, walked
         for real along its own path at walking pace. He was taken into the room 78 ft past the door, and never got to 18. */
      { const ln = out.trails.find(o => o.id === 'ln2' && o.has), T = () => window.RTT_PUTT._trail(); if (ln){ window.RTT_PUTT._walkTo(ln.f); for (let i = 0; i < 400 && !T(); i++) await sleep(50); await sleep(300);
        const t = T(), P = t.plan(), G = P.gym, pa = P.path, SE = Math.sin(42 * Math.PI / 180), cum = [0]; for (let i = 1; i < pa.length; i++) cum.push(cum[i - 1] + Math.hypot(pa[i][0] - pa[i - 1][0], pa[i][1] - pa[i - 1][1]));
        const SL = cum[cum.length - 1], atS = s => { for (let i = 0; i < pa.length - 1; i++) if (cum[i + 1] >= s){ const u = (s - cum[i]) / ((cum[i + 1] - cum[i]) || 1); return [pa[i][0] + (pa[i + 1][0] - pa[i][0]) * u, pa[i][1] + (pa[i + 1][1] - pa[i][1]) * u]; } return pa[pa.length - 1]; };
        let s = 0, pulled = null, line = 1e9; const t0 = performance.now();
        while (performance.now() - t0 < 45000 && T() === t){ if (t.gym().in){ pulled = t.pos().map(v => +v.toFixed(1)); break; }
          const q = t.pos(); for (let i = 0; i < pa.length; i++) if (cum[i] > s && cum[i] < s + 6 && Math.hypot(pa[i][0] - q[0], pa[i][1] - q[1]) < 2.5) s = cum[i];
          if (q[1] < G.ay - 2) line = Math.min(line, Math.abs(q[0] - G.ax));
          const a = s >= SL - 3 ? [P.arch.x, -2] : atS(s + 3), dx = a[0] - q[0], dy = (a[1] - q[1]) * SE, m = Math.hypot(dx, dy) || 1; t.stick(dx / m, dy / m); await sleep(30); }
        if (T() === t) t.stick(0, 0); out.lnWalk = { pulled, reached:T() !== t, inLine:+line.toFixed(2) }; } }
      // play the first gym
      const paid = []; let hk = null, hc = null; const S = () => window.RTT_PUTT._state(), T = () => window.RTT_PUTT._trail();
      const packs = [], hook = () => { const h = S().host; if (h !== hk){ if (hk){ hk.coins = hc; delete hk.pack; } hk = h; hc = h.coins; h.coins = n => { paid.push(n); }; h.pack = (tier) => { packs.push(tier); return 1; }; } };
      const open = async n => { window.RTT_PUTT.close(); openPutt(); await sleep(200); hook(); window.RTT_PUTT._walkTo(n); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(300); hook(); return T(); };
      const idle = async t => { for (let i = 0; i < 200 && t.gymBusy(); i++) await sleep(20); };
      const play = async (t, ds) => { for (const d of ds){ await idle(t); t.gymStep(d); await sleep(30); } await idle(t); };
      const enter = async t => { const G = t.plan().gym; t.goTo(G.ax, G.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0); await idle(t); return t.gym().in; };
      // the way to the lever from where he stands: a search over the gym's own steps, ending in a reset
      const toLever = t => { const g = t.gym(), seen = new Set([GL.key(g.G, g.s)]), q = [[g.s, []]];
        while (q.length){ const [s, ds] = q.shift(); for (let d = 0; d < 4; d++){ const r = GL.step(g.G, s, d); if (r.ev === 'reset') return ds.concat([d]); if (r.ev !== 'walk' || seen.has(GL.key(g.G, r.s))) continue; seen.add(GL.key(g.G, r.s)); q.push([r.s, ds.concat([d])]); } } return null; };
      // the first gym of a step kind: walked in tile by tile, the lever stepped into (a tap kind is played by taps below)
      const f0 = out.trails.find(o => o.has && GL.input(GL.byId(o.id)) === 'step'); if (!f0) return out;
      const t = await open(f0.f), G = t.gym().G, proof = GL.proof(G);
      out.entered = await enter(t); out.startOk = t.gym().s.p === GL.parse(G).start;
      await play(t, proof.slice(0, 10)); const moved = t.gym().s.b.join() !== GL.init(G).b.join();
      for (let k = 0; k < 2; k++){ const way = toLever(t); if (!way) break; await play(t, way); }
      out.reset = moved && t.gym().resets === 2 && GL.key(G, t.gym().s) === GL.key(G, GL.init(G));
      // in the room the line is in the docked panel, and the trail's bubble is not shown
      await sleep(200); out.plain = t.bubble() === G.say[1] && t.gymSays() === G.say[1] && document.querySelector('.pp-bub').hidden;
      // out through the gate, and the civilian says the plainer line to him outside too
      await play(t, [2]); await sleep(200); out.left = !t.gym().in;
      const cv = t.plan().civ; t.goTo(cv.x + 5, cv.y + 4); await sleep(250); t.goTo(cv.x - 1.6, cv.y + 1.2); await sleep(400); out.civSays = t.bubble() === G.say[1];
      out.reentered = await enter(t); paid.length = 0;
      await play(t, proof); await sleep(2200);
      out.solved = t.gym().solved && t.items().find(i => i.k === 'vault').done; out.paid = paid.reduce((a, b) => a + b, 0); out.pay = G.pay; out.packs = packs.slice(); out.keeper = !!G.keeper;
      const rec = JSON.parse(localStorage.getItem('bag_ppt_v1@gyc')); out.badge = (rec.gym || []).indexOf(G.id) >= 0;
      out.msg = t.bubble();
      // again: no second payout, and the gym shows solved
      await play(t, [2, 2]); paid.length = 0; await sleep(100);
      const t2 = await open(f0.f), g2 = t2.gym(); out.keptSolved = g2.solved && g2.s.f > 0 && t2.items().find(i => i.k === 'vault').done;
      await enter(t2); await play(t2, proof); await sleep(600); out.paidAgain = paid.reduce((a, b) => a + b, 0);
      out.leftAfter = window.RTT_PUTT._trailLeft ? window.RTT_PUTT._trailLeft(f0.f + 1) : null;
      out.packsAgain = packs.length;
      if (hk){ hk.coins = hc; delete hk.pack; } window.RTT_PUTT.close(); sbUser = { id:'chk' }; return out; });
    claim(gyr.all && gyr.trails.length && gyr.trails.every(o => o.has), `every gym in gyms.js stands on its trail (${gyr.trails.map(o => o.id + ' on the trail into ' + (o.f + 1)).join(', ')})`);
    claim(gyr.trails.every(o => o.clear > 2.2 + 1.2 && o.gateOff < 9.5 && o.inside === 0), `each gym is clear of the walk, its gate a few steps off the path, and nothing else stands in it (${JSON.stringify(gyr.trails.map(o => [o.clear, o.gateOff, o.inside]))})`);
    claim(gyr.trails.every(o => !o.over.length), `nothing tall stands over a gym's room on screen: no tree, landmark, rock or lamp within its walls' rect plus a margin (${JSON.stringify(gyr.trails.filter(o => o.over.length).map(o => [o.id, o.over]))})`);
    claim(gyr.trails.every(o => o.gateReach && o.archReach && o.civ && o.vault), `each gym's gate and civilian can be walked to and its trail is still walkable to the arch, its vault on the list (${JSON.stringify(gyr.trails.map(o => [o.gateReach, o.archReach, o.civ, o.vault]))})`);
    claim(gyr.trails.every(o => o.door && o.door.path === 0 && o.door.spur > 0 && o.door.far <= 1.6), `a gym takes him only at its door: walked along every gym trail's own path, start to arch and anywhere across it, he is never taken in, and walked up the spur he is, within a step of the door (${JSON.stringify(gyr.trails.filter(o => !o.door || o.door.path || !o.door.spur || o.door.far > 1.6).map(o => [o.id, o.door]))})`);
    claim(gyr.lnWalk && !gyr.lnWalk.pulled && gyr.lnWalk.reached && gyr.lnWalk.inLine < 0.95, `walked for real along Loch Ness's gatekeeper trail, up the land in line with its gym's door, he reaches hole 18 and is never taken into the room (${JSON.stringify(gyr.lnWalk)})`);
    claim(gyr.trails.every(o => !o.leftNames || o.leftNames.indexOf('a gym') >= 0) && gyr.leftAfter && gyr.leftAfter.indexOf('a gym') < 0, `skipping a gym's trail warns that its gym is left, and not once it is solved (${JSON.stringify(gyr.leftAfter)})`);
    claim(gyr.entered && gyr.startOk && gyr.reset, `walked into at its gate he moves a tile a step, and the lever puts every piece back (${JSON.stringify([gyr.entered, gyr.startOk, gyr.reset])})`);
    claim(gyr.plain && gyr.civSays, `after two resets the civilian's plainer line comes, in the gym's docked panel and at the gate (${JSON.stringify([gyr.plain, gyr.civSays])})`);
    claim(gyr.left && gyr.reentered && gyr.solved && gyr.paid === gyr.pay && gyr.badge, `out through the gate and in again, the recorded proof solves it: the vault opens, pays ${gyr.paid} of ${gyr.pay} coins and the badge is kept`);
    claim(gyr.keptSolved && gyr.paidAgain === 0, `opened again the gym shows solved, barrels down in their holes, and its vault never pays twice (${gyr.paidAgain})`);
    claim(gyr.packs.length === 1 && gyr.packs[0] === (gyr.keeper ? 'tour' : 'base') && gyr.packsAgain === 1, `the vault pays a free pack once: a Pro Shop pack for a world's first gym, a Tour pack for its gatekeeper (${JSON.stringify(gyr.packs)}, ${gyr.packsAgain} in all)`);
    // THE GATEKEEPER GUARDS THE WORLD'S LAST HOLE (the owner, 2026-10-17), and CHESTS ROLL THEIR ODDS once, fixed
    const gk = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, K = 'bag_ppt_v1@gk';
      const keep = GL.GYMS.filter(g => g.keeper), mid = GL.GYMS.filter(g => !g.keeper), W = window.RTT_PUTT._trailPlan; out.keepers = keep.length;
      const n = (() => { for (let f = 1; f < 576; f++){ const P = W(f); if (P.spec.gym === keep[0].id) return f + 1; } return 0; })(); out.n = n;
      const best = {}; for (let i = 1; i < n; i++) best[i] = 3;
      const rec = (gym) => localStorage.setItem(K, JSON.stringify({ v:2, lives:9, l9:1, back:[], gym, tours:{ main:{ lv:n, best, ace:{}, paid:{}, wpaid:{} } } }));
      window.RTT_PUTT.close(); sbUser = { id:'gk' }; window.RTT_PUTT_MAPFIRST = true; rec([]); openPutt(); await sleep(400);
      out.blocks = !!window.RTT_PUTT._keeperBlocks(n); window.RTT_PUTT._level(n, 'main'); await sleep(200);
      const sh = [...document.querySelectorAll('.pp-sheet .t')].map(e => e.textContent).join('|'); out.sheet = sh.indexOf(keep[0].name) >= 0; out.notPlaying = window.RTT_PUTT._state().screen !== 'play';
      out.walkBtn = !!document.querySelector('.pp-sheet [data-walk]');
      window.RTT_PUTT.close(); rec([keep[0].id]); openPutt(); await sleep(300); out.openAfter = !window.RTT_PUTT._keeperBlocks(n);
      best[n] = 4; window.RTT_PUTT.close(); rec([]); openPutt(); await sleep(300); out.playedStaysOpen = !window.RTT_PUTT._keeperBlocks(n);
      // A STUCK PLAYER CAN SKIP IT (the owner, 2026-11-05): not before he has tried, then Skip asks once and opens the hole, the vault still shut
      delete best[n]; const recT = (gyt) => { rec([]); const st = JSON.parse(localStorage.getItem(K)); st.gyt = gyt; localStorage.setItem(K, JSON.stringify(st)); };
      window.RTT_PUTT.close(); recT({ [keep[0].id]:[4, 590] }); openPutt(); await sleep(300); window.RTT_PUTT._level(n, 'main'); await sleep(200);
      out.noSkipYet = !!document.querySelector('.pp-sheet [data-walk]') && !document.querySelector('.pp-sheet [data-skip]');
      window.RTT_PUTT.close(); recT({ [keep[0].id]:[5, 0] }); openPutt(); await sleep(300); window.RTT_PUTT._level(n, 'main'); await sleep(200);
      const skb = document.querySelector('.pp-sheet [data-skip]'); out.skipShown = !!skb;
      if (skb){ skb.click(); await sleep(100); out.asks = window.RTT_PUTT._state().screen !== 'play' && /stay in the vault/.test(document.querySelector('.pp-sheet .m').textContent);
        document.querySelector('.pp-sheet [data-skip]').click(); await sleep(600); }
      const sst = JSON.parse(localStorage.getItem(K)); out.skipped = (sst.gsk || []).indexOf(keep[0].id) >= 0 && (sst.gym || []).indexOf(keep[0].id) < 0;
      out.skipPlays = window.RTT_PUTT._state().screen === 'play' && !window.RTT_PUTT._keeperBlocks(n);
      window.RTT_PUTT.close(); rec([]); openPutt(); await sleep(300);   // open again: the chest odds below read the host
      // chest odds: fixed for a key, and near the table over many chests
      const R = window.RTT_PUTT._chestRoll, cnt = { coins:0, haul:0, item:0, pack:0 }; out.fixed = R('main:7', 'ch0') === R('main:7', 'ch0');
      for (let i = 0; i < 4000; i++) cnt[R('main:' + (i % 576 + 1), 'ch' + i)]++; out.cnt = cnt;
      const h = window.RTT_PUTT._state().host, hp = h.pack, hi = h.commonItem; h.pack = () => 0; h.commonItem = () => null;
      let k = null; for (let i = 0; i < 4000 && !k; i++) if (R('main:' + (i % 576 + 1), 'x' + i) === 'pack') k = ['main:' + (i % 576 + 1), 'x' + i];
      out.fallback = k ? window.RTT_PUTT._chestLuck(k[0], k[1], 600) : null;
      h.pack = () => 1; out.packMsg = k ? window.RTT_PUTT._chestLuck(k[0], k[1], 600) : null; h.pack = hp; h.commonItem = hi;
      window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
    claim(gk.keepers >= 1 && gk.n > 0 && gk.blocks && gk.sheet && gk.notPlaying && gk.walkBtn, `the gatekeeper guards the world's last hole: Hole ${gk.n} asks for it to be solved first, with a way to walk to it (${JSON.stringify(gk)})`);
    claim(gk.noSkipYet && gk.skipShown && gk.asks && gk.skipped && gk.skipPlays, `a stuck player can skip the gatekeeper: no Skip before he has tried, then Skip asks once, opens the hole, and the vault keeps its badge and pack (${JSON.stringify([gk.noSkipYet, gk.skipShown, gk.asks, gk.skipped, gk.skipPlays])})`);
    claim(gk.openAfter && gk.playedStaysOpen, `solved, the hole opens; a hole already played is never taken away (${JSON.stringify([gk.openAfter, gk.playedStaysOpen])})`);
    claim(gk.fixed && gk.cnt.coins > 2900 && gk.cnt.coins < 3350 && gk.cnt.haul > 450 && gk.cnt.haul < 750 && gk.cnt.item > 120 && gk.cnt.item < 290 && gk.cnt.pack > 40 && gk.cnt.pack < 130, `a chest's roll is fixed, and over 4,000 chests the odds come out near 78/15/5/2 (${JSON.stringify(gk.cnt)})`);
    claim(gk.fallback && gk.fallback.coins === 1200 && gk.packMsg && gk.packMsg.coins === 0 && /pack/.test(gk.packMsg.msg), `a lucky pack that cannot land is a big haul instead (${JSON.stringify([gk.fallback, gk.packMsg])})`);
    }   // end of the page, part one
    if (RUN_ROOMS){   // ---- the rooms, each in its own browser context
    /* NOTHING COVERS THE BOARD (the owner, 2026-10-17, of a phone screenshot of The Cargo Hold with the civilian's
       bubble over the grid: "text should not be covering the game like this"). On a phone (390 x 844, touch) and a
       desktop (1440 x 900), in the gatekeeper's room of EVERY KIND on the page (a step kind's and a tap kind's): out on
       the trail the civilian's bubble stays off the room and its gate; in the room the docked panel, its goal line, its
       controls and (a step kind) the pad sit outside the board (the room as drawn), the stick and the bubble are not
       shown, the whole room is on the screen and the buttons are big enough to hit. UNDO puts back the state before
       the last move exactly and is not a reset (the civilian counts resets); RESTART is the start, and is undone like
       any move; Z and R do the same from the keys. A step kind's pad steps him; a tap kind shows no pad, and a real
       tap on the screen over a tile acts on it (a tap kind's whole sequence is played by real taps where its tiles are
       drawn). On the desktop the gym is then solved from its start, and nothing the vault pays with lands over the board. */
    /* the page's own sign in settles first (it asks for a session once, and finding none sets sbUser back to nobody), so
       the record a room's check writes under its own test account is the one the game reads and saves to */
    const settle = async () => { try{ if (typeof sb !== 'undefined' && sb && sb.auth) await sb.auth.getSession(); }catch(e){} await new Promise(r => setTimeout(r, 500)); };
    const lay = {}, KEEPS = await pg.evaluate(() => window.RTT_PUTT_GYMS.kinds().filter(k => k.input !== 'own').map(k => (k.gyms || []).find(g => g.keeper && g.world)).filter(Boolean).map(g => g.id));
    // the phone in --part rooms, the desktop in --part desk, both in a full run
    const KEEP_VIEWS = [[390, 844, true], [1440, 900, false]].filter(v => PART === 'all' || (PART === 'desk') === !v[2]);
    for (const [vw, vh, touch] of KEEP_VIEWS){
      const cx = await b.newContext({ viewport:{ width:vw, height:vh }, hasTouch:touch, isMobile:touch, deviceScaleFactor:touch ? 2 : 1 }), p2 = await cx.newPage();
      p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
      await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_GYMS && typeof puttOn === 'function' && document.readyState === 'complete', null, { timeout:60000 });
      await p2.evaluate(settle);
      for (const gid of KEEPS) lay[vw + ' ' + gid] = await p2.evaluate(async ([desk, gid]) => { const out = { id:gid }, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, K = 'bag_ppt_v1@lay', best = {};
        for (let n = 1; n <= 576; n++) best[n] = 3;
        localStorage.setItem(K, JSON.stringify({ v:2, lives:9, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], gyt:{ [gid]:desk ? [0, 240] : [0, 200] }, tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
        window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'lay' }; sbUsername = 'SlimeyB3'; passTester = () => false; openPutt(); await sleep(400);
        const G = GL.byId(gid), tapIn = GL.input(G) === 'tap'; let f = 0; for (let i = 1; i < 576 && !f; i++) if (window.RTT_PUTT._trailPlan(i).spec.gym === G.id) f = i;
        window.RTT_PUTT._walkTo(f); const T = () => window.RTT_PUTT._trail(); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(600);
        const t = T(), hit = (a, c) => !!a && !!c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
        const idle = async () => { for (let i = 0; i < 1000 && t.gymBusy(); i++) await sleep(20); };
        // a step kind is stepped; a tap kind is played by real taps on each tile where it is drawn on the screen
        const tapAt = async i => { const box = document.querySelector('.pp-tbox').getBoundingClientRect(), q = t.gymXY(i), p = t.scr(q[0], q[1], 0.45), dpr = t.view().W / box.width, o = { bubbles:true, clientX:box.left + p[0] / dpr, clientY:box.top + p[1] / dpr, pointerId:9, isPrimary:true };
          const el = document.elementFromPoint(o.clientX, o.clientY); el.dispatchEvent(new PointerEvent('pointerdown', o)); await sleep(40); el.dispatchEvent(new PointerEvent('pointerup', o)); await sleep(80); };
        const play = async ms => { for (const m of ms){ await idle(); if (tapIn) await tapAt(m); else t.gymStep(m); await sleep(30); } await idle(); };
        const key = code => { window.dispatchEvent(new KeyboardEvent('keydown', { code, key:code.slice(3).toLowerCase(), bubbles:true })); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles:true })); };
        // out on the trail, walked up to the civilian
        const cv = t.plan().civ; t.goTo(cv.x + 5, cv.y + 4); await sleep(250); t.goTo(cv.x - 1.6, cv.y + 1.2); await sleep(900);
        let R = t.gymRects(); out.civ = { says:t.bubble() === GL.clue(G, 0), clear:!!R.bubble && !hit(R.bubble, R.board) };
        // in, and where everything is
        const Gp = t.plan().gym; t.goTo(Gp.ax, Gp.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0); await idle(); await sleep(1200);
        R = t.gymRects(); out.in = t.gym().in; out.board = R.board; out.kk = [R.kk, R.kkBase];
        out.covered = ['panel', 'goal', 'say', 'controls', 'pad', 'stick', 'bubble'].filter(k => hit(R[k], R.board)).concat(R.buttons.filter(x => hit(x, R.board)).map(() => 'a button'));
        out.missing = ['panel', 'goal', 'say', 'controls'].concat(tapIn ? [] : ['pad']).filter(k => !R[k]).concat(R.buttons.some(x => !x) ? ['a button'] : []);
        out.hidden = !R.stick && !R.bubble && [...document.querySelectorAll('.pp-rbar,.pp-tgoal')].every(e => !e.offsetParent);
        out.onScreen = R.board.left >= 0 && R.board.top >= 0 && R.board.right <= innerWidth && R.board.bottom <= innerHeight;
        out.goal = document.querySelector('[data-ggoal]').textContent === GL.goal(G); out.big = R.buttons.every(x => x && x.bottom - x.top >= 44) && [...document.querySelectorAll('[data-gpad] button')].every(e => tapIn || e.getBoundingClientRect().height >= 40);
        // undo: one move back, exactly, and no reset counted
        const pf = GL.proof(G), g = () => t.gym(), k = () => GL.key(G, g().s), k0 = GL.key(G, GL.init(G));
        await play(pf.slice(0, 3)); const before = k(), r0 = g().resets, n0 = g().n; await play(pf.slice(3, 5)); const mid = k();
        if (desk) key('KeyZ'); else document.querySelector('[data-gundo]').click(); await sleep(120); const one = k();
        if (desk) key('KeyZ'); else document.querySelector('[data-gundo]').click(); await sleep(120);
        out.undo = { moved:mid !== before, stepped:one !== mid && one !== before, back:k() === before, resets:g().resets === r0, n:g().n === n0, undos:g().undos, at:GL.me(G, g().s) };
        // restart (the button, or R), and undone
        if (desk) key('KeyR'); else document.querySelector('[data-grestart]').click(); await sleep(150);
        out.restart = { start:k() === k0, resets:g().resets === r0 + 1, moves:g().n === 0 };
        if (desk) key('KeyZ'); else document.querySelector('[data-gundo]').click(); await sleep(120); out.restart.undone = k() === before;
        // a step kind: the pad steps him (a press, as a thumb does). A tap kind: no pad, and a real tap on the screen over a tile acts on it
        if (!tapIn){ const s1 = k(), bt = document.querySelector('[data-gpad] [data-d="' + pf[3] + '"]'), r1 = bt.getBoundingClientRect(), o = { bubbles:true, clientX:r1.left + 10, clientY:r1.top + 10, pointerId:9 };
          bt.dispatchEvent(new PointerEvent('pointerdown', o)); await sleep(60); bt.dispatchEvent(new PointerEvent('pointerup', o)); await idle(); await sleep(60); out.pad = k() !== s1 && g().n === n0 + 1; }
        else { const s1 = k(), q = t.gymXY(pf[3]), p = t.scr(q[0], q[1], 0.45), v = t.view(), box = document.querySelector('.pp-tbox').getBoundingClientRect(), dpr = v.W / box.width;
          const o = { bubbles:true, clientX:box.left + p[0] / dpr, clientY:box.top + p[1] / dpr, pointerId:9, isPrimary:true }, el = document.elementFromPoint(o.clientX, o.clientY);
          el.dispatchEvent(new PointerEvent('pointerdown', o)); await sleep(40); el.dispatchEvent(new PointerEvent('pointerup', o)); for (let w = 0; w < 100 && k() === s1; w++) await sleep(20); await idle(); await sleep(60); out.pad = !R.pad && k() !== s1 && g().n === n0 + 1; }
        /* ONE HINT (the owner, 2026-11-05): the phone came in at 200 seconds of trying and has made one Restart, so no
           Hint yet, and its second Restart shows it; the desktop came in at 4 minutes, so Hint is there from the door.
           Pressed, it says the gym's one hint, held in the panel, and records it; pressed again it says the same line.
           With it showing, nothing covers the board. */
        { const hb = () => document.querySelector('[data-ghint]'), shown = () => !!hb() && !hb().hidden && !!hb().offsetParent; out.hint = { before:desk ? shown() : !shown() };
          if (!desk){ document.querySelector('[data-grestart]').click(); await sleep(150); }
          out.hint.after = shown();
          if (out.hint.after){ hb().click(); await sleep(150); out.hint.says = t.gymSays() === G.hint; out.hint.kept = (JSON.parse(localStorage.getItem(K)).ghn || []).indexOf(gid) >= 0;
            await sleep(1500); out.hint.held = t.gymSays() === G.hint;
            document.querySelector('[data-grestart]').click(); await sleep(150); hb().click(); await sleep(1500); out.hint.again = t.gymSays() === G.hint && shown();
            const R2 = t.gymRects(); out.hint.covered = ['panel', 'goal', 'say', 'controls', 'pad'].filter(k => hit(R2[k], R2.board)).concat(R2.buttons.filter(x => hit(x, R2.board)).map(() => 'a button'));
            out.hint.onScreen = R2.board.left >= 0 && R2.board.top >= 0 && R2.board.right <= innerWidth && R2.board.bottom <= innerHeight; out.hint.big = R2.buttons.every(x => x && x.bottom - x.top >= 44 && x.right - x.left >= 44); } }
        if (desk){ document.querySelector('[data-grestart]').click(); await sleep(150); await play(pf); for (let i = 0; i < 40 && !g().solved; i++) await sleep(100); await sleep(2800);
          const toasts = [...document.querySelectorAll('[role=status]')].map(e => e.getBoundingClientRect());
          out.won = g().solved; out.toastsOver = toasts.filter(x => hit(x, R.board)).length; out.wonLine = /solved/.test(t.gymSays()) && document.querySelector('.pp-bub').hidden; }
        window.RTT_PUTT.close(); localStorage.removeItem(K); return out; }, [!touch, gid]);
      await cx.close(); }
    for (const lk in lay){ const L = lay[lk], w = +lk.split(' ')[0], nm = (w === 390 ? 'on a 390 x 844 phone' : 'on a 1440 x 900 desktop') + ', in ' + L.id;
      claim(L.civ.says && L.civ.clear, `${nm}, out on the trail the civilian's bubble stays off the gym's room and gate (${JSON.stringify(L.civ)})`);
      claim(L.in && !L.covered.length && !L.missing.length && L.hidden && L.onScreen && L.goal && L.big, `${nm}, in the room nothing covers the board: the panel, goal line, controls and pad sit outside it, the stick is hidden, the whole room is on screen at zoom ${L.kk[0]} (${JSON.stringify({ covered:L.covered, missing:L.missing, hidden:L.hidden, onScreen:L.onScreen, goal:L.goal, big:L.big, board:L.board })})`);
      claim(L.undo.moved && L.undo.stepped && L.undo.back && L.undo.resets && L.undo.n, `${nm}, Undo (${w === 390 ? 'the button' : 'Z'}) puts back the state before each move exactly and is not counted as a reset (${JSON.stringify(L.undo)})`);
      claim(L.restart.start && L.restart.resets && L.restart.moves && L.restart.undone && L.pad, `${nm}, Restart (${w === 390 ? 'the button' : 'R'}) is the start and counts as a reset, Undo takes it back, and the pad steps him or a tap on a tile acts (${JSON.stringify([L.restart, L.pad])})`);
      { const Hn = L.hint || {}; claim(Hn.before && Hn.after && Hn.says && Hn.kept && Hn.held && Hn.again && Hn.covered && !Hn.covered.length && Hn.onScreen && Hn.big, `${nm}, Hint shows only once he has tried (${w === 390 ? 'the second Restart' : '4 minutes in the room'}), says the gym's one hint and holds it, records it, says the same again, and with it showing nothing covers the board (${JSON.stringify(Hn)})`); }
      if (w === 1440) claim(L.won && L.toastsOver === 0 && L.wonLine, `${nm}, solved, the vault says what it paid in the panel, and no toast lands over the board (${JSON.stringify([L.won, L.toastsOver, L.wonLine])})`); }
    claim(KEEPS.length >= 1 && Object.keys(lay).length === KEEPS.length * KEEP_VIEWS.length, `the room of every kind's gatekeeper is measured on the ${KEEP_VIEWS.map(v => v[2] ? 'phone' : 'desktop').join(' and the ')} (${KEEPS.join(', ')})`);
    if (PART !== 'desk'){   // the rest of the rooms runs in --part rooms (and a full run)
    /* THE SAME FOR THE CLUBHOUSE'S GATEKEEPER, the trick shot kind (input 'own': no pad, a putt is a pull on the board):
       on the phone and the desktop, in The Back Bar the panel, its goal line and its controls sit outside the board, the
       stick and the bubble are hidden, the whole room is on screen, the buttons are big enough to hit, and the room is
       calm (the kind asks the frame to keep the world's flyers and motes off it). */
    const layT = {};
    for (const [vw, vh, touch] of [[390, 844, true], [1440, 900, false]]){
      const cx = await b.newContext({ viewport:{ width:vw, height:vh }, hasTouch:touch, isMobile:touch, deviceScaleFactor:touch ? 2 : 1 }), p2 = await cx.newPage();
      p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
      await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_GYMS && window.RTT_GYMKIND_TRICKSHOT && typeof puttOn === 'function' && document.readyState === 'complete', null, { timeout:60000 });
      await p2.evaluate(settle);
      layT[vw] = await p2.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, K = 'bag_ppt_v1@layt', best = {};
        for (let n = 1; n <= 576; n++) best[n] = 3;
        localStorage.setItem(K, JSON.stringify({ v:2, lives:9, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], gyt:{ clubhouse2:[0, 240] }, tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
        window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'layt' }; sbUsername = 'SlimeyB3'; passTester = () => false; openPutt(); await sleep(400);
        const G = GL.byId('clubhouse2'); let f = 0; for (let i = 1; i < 576 && !f; i++) if (window.RTT_PUTT._trailPlan(i).spec.gym === G.id) f = i;
        window.RTT_PUTT._walkTo(f); const T = () => window.RTT_PUTT._trail(); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(600);
        const t = T(), hit = (a, c) => !!a && !!c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
        const Gp = t.plan().gym; t.goTo(Gp.ax, Gp.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0);
        for (let i = 0; i < 200 && t.gymBusy(); i++) await sleep(20); await sleep(1200);
        const R = t.gymRects(); out.f = f; out.in = t.gym().in; out.keeper = !!G.keeper; out.board = R.board;
        out.covered = ['panel', 'goal', 'say', 'controls', 'pad', 'stick', 'bubble'].filter(k => hit(R[k], R.board)).concat(R.buttons.filter(x => hit(x, R.board)).map(() => 'a button'));
        out.missing = ['panel', 'goal', 'say', 'controls'].filter(k => !R[k]).concat(R.buttons.some(x => !x) ? ['a button'] : []);
        out.hidden = !R.stick && !R.bubble; out.onScreen = R.board.left >= 0 && R.board.top >= 0 && R.board.right <= innerWidth && R.board.bottom <= innerHeight;
        out.goal = document.querySelector('[data-ggoal]').textContent === GL.goal(G); out.big = R.buttons.every(x => x && x.bottom - x.top >= 44);
        out.calm = !!window.RTT_GYMKIND_TRICKSHOT.calm;
        { const hb = document.querySelector('[data-ghint]'); out.hint = !!hb && !hb.hidden && !!hb.offsetParent; if (out.hint){ hb.click(); await sleep(1500); const R2 = t.gymRects();
          out.hint = t.gymSays() === G.hint && !['panel', 'goal', 'say', 'controls'].some(k => hit(R2[k], R2.board)) && !R2.buttons.some(x => !x || hit(x, R2.board) || x.bottom - x.top < 44); } }
        window.RTT_PUTT.close(); localStorage.removeItem(K); return out; });
      await cx.close(); }
    for (const w of [390, 1440]){ const L = layT[w], nm = w === 390 ? 'on a 390 x 844 phone' : 'on a 1440 x 900 desktop';
      claim(L.in && L.keeper && !L.covered.length && !L.missing.length && L.hidden && L.onScreen && L.goal && L.big && L.calm, `${nm}, in the Clubhouse's gatekeeper (The Back Bar, a trick shot room) nothing covers the board and the room is calm (${JSON.stringify({ covered:L.covered, missing:L.missing, hidden:L.hidden, onScreen:L.onScreen, goal:L.goal, big:L.big, calm:L.calm })})`);
      claim(L.hint, `${nm}, in The Back Bar after 4 minutes Hint is there, says its one hint, and nothing covers the board with it showing`); }
    /* A KIND OF ANOTHER INPUT, PLAYED BY TAPS: the worked example (gymkinds/example.js, a tap kind in no world) is put
       on Pirate Cove's mid-world trail for the length of this check and played in a real room by tapping its tiles on
       the screen: the frame highlights what a tap changes, Undo takes a tap back, and the winning tap opens the vault. */
    const ex = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, K = 'bag_ppt_v1@ex', best = {};
      await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'putt/gymkinds/example.js?v=check'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
      GL.rescan(); const E = GL.byId('example1'), M = GL.GYMS.find(g => g.world === 'pirate' && !g.keeper), w0 = [E.world, E.leg, M.leg]; E.world = 'pirate'; E.leg = M.leg; M.leg = -1;
      try{ for (let n = 1; n <= 576; n++) best[n] = 3;
        localStorage.setItem(K, JSON.stringify({ v:2, lives:9, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
        window.RTT_PUTT.close(); sbUser = { id:'ex' }; openPutt(); await sleep(300); const h = window.RTT_PUTT._state().host, hc = h.coins, hp = h.pack; h.coins = () => {}; h.pack = () => 1;
        let f = 0; for (let i = 1; i < 576 && !f; i++) if (window.RTT_PUTT._trailPlan(i).spec.gym === E.id) f = i; out.f = f;
        window.RTT_PUTT._walkTo(f); const T = () => window.RTT_PUTT._trail(); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(500);
        const t = T(), Gp = t.plan().gym; t.goTo(Gp.ax, Gp.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0);
        // a tap is taken only once he has finished walking in (on a busy machine 600 ms is not always enough)
        for (let i = 0; i < 300 && t.gymBusy(); i++) await sleep(20); await sleep(600);
        const g = () => t.gym(), k = () => GL.key(E, g().s), box = document.querySelector('.pp-tbox').getBoundingClientRect();
        const tap = async i => { const q = t.gymXY(i), p = t.scr(q[0], q[1], 0.45), v = t.view(), dpr = v.W / box.width, o = { bubbles:true, clientX:box.left + p[0] / dpr, clientY:box.top + p[1] / dpr, pointerId:5, isPrimary:true };
          const el = document.elementFromPoint(o.clientX, o.clientY); el.dispatchEvent(new PointerEvent('pointerdown', o)); await sleep(40); el.dispatchEvent(new PointerEvent('pointerup', o)); await sleep(300); };
        const pf = GL.proof(E); out.inp = g().inp; out.hot = t.gymHot().hot.join() === GL.parse(E).lamps.join();
        await tap(pf[0]); const one = k(); out.tapped = one !== GL.key(E, GL.init(E)); t.gymUndo(); await sleep(100); out.undone = k() === GL.key(E, GL.init(E)) && g().resets === 0;
        for (const i of pf) await tap(i); await sleep(2400); out.won = GL.won(E, g().s) && g().solved && /solved/.test(t.gymSays());
        h.coins = hc; h.pack = hp; }
      finally { E.world = w0[0]; E.leg = w0[1]; M.leg = w0[2]; window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; }
      return out; });
    claim(ex.f > 0 && ex.inp === 'tap' && ex.hot && ex.tapped && ex.undone && ex.won, `the worked example kind plays in a real room by tapping: what a tap changes is lit, Undo takes a tap back, the winning tap opens the vault (${JSON.stringify(ex)})`);
    /* EVERY TAP KIND'S GYMS, PLAYED FOR REAL by taps on the screen (Candy Works' pipes, Neon Arcade's lasers, and any tap
       kind after them): walked into at the gate, what a tap changes is lit (or the kind marks its own), a tap is a move and Undo takes it back, two
       restarts bring the civilian's plainer line into the panel and five the warmer one, out through Leave and in again,
       and the recorded proof tapped tile by tile opens the vault: it pays its coins and its pack once, the badge is
       kept, and opened again the gym shows solved and pays nothing. */
    const tapG = await pg.evaluate(() => window.RTT_PUTT_GYMS.GYMS.filter(g => g.world && window.RTT_PUTT_GYMS.input(g) === 'tap').map(g => g.id));
    for (const gid of tapG){
      const tp = await pg.evaluate(async (gid) => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, K = 'bag_ppt_v1@tp', best = {}, G = GL.byId(gid);
        for (let n = 1; n <= 576; n++) best[n] = 3;
        localStorage.setItem(K, JSON.stringify({ v:2, lives:9, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
        const paid = [], packs = [], S = () => window.RTT_PUTT._state(), T = () => window.RTT_PUTT._trail(); let hk = null, hc = null, hp = null;
        const hook = () => { const h = S().host; if (h !== hk){ if (hk){ hk.coins = hc; hk.pack = hp; } hk = h; hc = h.coins; hp = h.pack; h.coins = n => { paid.push(n); }; h.pack = tier => { packs.push(tier); return 1; }; } };
        let f = 0; for (let i = 1; i < 576 && !f; i++) if (window.RTT_PUTT._trailPlan(i).spec.gym === gid) f = i; out.f = f;
        const open = async () => { window.RTT_PUTT.close(); sbUser = { id:'tp' }; openPutt(); await sleep(300); hook(); window.RTT_PUTT._walkTo(f); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(500); hook(); return T(); };
        const idle = async t => { for (let i = 0; i < 300 && t.gymBusy(); i++) await sleep(20); };
        const enter = async t => { const Gp = t.plan().gym; t.goTo(Gp.ax, Gp.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0); await idle(t); await sleep(300); return t.gym().in; };
        const tap = async (t, i) => { await idle(t); const box = document.querySelector('.pp-tbox').getBoundingClientRect(), q = t.gymXY(i), p = t.scr(q[0], q[1], 0.45), dpr = t.view().W / box.width;
          const o = { bubbles:true, clientX:box.left + p[0] / dpr, clientY:box.top + p[1] / dpr, pointerId:5, isPrimary:true }, el = document.elementFromPoint(o.clientX, o.clientY);
          const n0 = t.gym().n; el.dispatchEvent(new PointerEvent("pointerdown", o)); await sleep(40); el.dispatchEvent(new PointerEvent("pointerup", o)); for (let w = 0; w < 100 && t.gym().n === n0 && t.gym().in; w++) await sleep(20); await idle(t); };
        try {
          let t = await open(); out.entered = await enter(t); const g = () => t.gym(), k = () => GL.key(G, g().s), k0 = GL.key(G, GL.init(G)), pf = GL.proof(G);
          out.inp = g().inp; { const H = t.gymHot(); out.hot = H.hot.includes(pf[0]) || (H.own && !H.hot.length); }   // lit, or a kind that marks its own tiles (lights: no rings, the chalk is the mark)
          await tap(t, pf[0]); out.tapped = k() !== k0 && g().n === 1; t.gymUndo(); await sleep(100); out.undone = k() === k0 && g().resets === 0;
          for (let r = 0; r < 2; r++){ await tap(t, pf[0]); t.gymRestart(); await sleep(150); }
          out.plain = g().resets === 2 && t.gymSays() === G.say[1] && k() === k0;
          for (let r = 0; r < 3; r++){ await tap(t, pf[0]); t.gymRestart(); await sleep(150); }
          out.warm = g().resets === 5 && t.gymSays() === G.say[2];
          document.querySelector('[data-gleave]').click(); await sleep(300); out.left = !g().in;
          t.goTo(t.plan().gym.ax, t.plan().gym.ay + 3); await sleep(300); out.reentered = await enter(t); paid.length = 0; packs.length = 0;
          for (const i of pf) await tap(t, i); await sleep(2400);
          out.won = GL.won(G, g().s) && g().solved && /solved/.test(t.gymSays()) && t.items().find(i => i.k === 'vault').done;
          out.paid = paid.reduce((a, b) => a + b, 0); out.pay = G.pay; out.packs = packs.slice(); out.keeper = !!G.keeper;
          const rec = JSON.parse(localStorage.getItem(K)); out.badge = (rec.gym || []).indexOf(G.id) >= 0;
          paid.length = 0; t = await open(); const g2 = t.gym(); out.kept = g2.solved && GL.won(G, g2.s) && t.items().find(i => i.k === 'vault').done;
          await enter(t); await sleep(200); out.paidAgain = paid.reduce((a, b) => a + b, 0); }
        finally { if (hk){ hk.coins = hc; hk.pack = hp; } window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; }
        return out; }, gid);
      claim(tp.f > 0 && tp.entered && tp.inp === 'tap' && tp.hot && tp.tapped && tp.undone, `${gid}, played by taps: walked in at its gate, what a tap changes is lit (or the kind marks its own), a tap is a move and Undo takes it back (${JSON.stringify([tp.f, tp.entered, tp.hot, tp.tapped, tp.undone])})`);
      claim(tp.plain && tp.warm, `${gid}: after two restarts the civilian's plainer line is in the panel, after five the warmer one (${JSON.stringify([tp.plain, tp.warm])})`);
      claim(tp.left && tp.reentered && tp.won && tp.paid === tp.pay && tp.badge && tp.packs.length === 1 && tp.packs[0] === (tp.keeper ? 'tour' : 'base'), `${gid}: out through Leave and in again, its proof tapped tile by tile opens the vault: ${tp.paid} of ${tp.pay} coins, ${JSON.stringify(tp.packs)} and the badge`);
      claim(tp.kept && tp.paidAgain === 0, `${gid}: opened again it shows solved, and the vault never pays twice (${JSON.stringify([tp.kept, tp.paidAgain])})`); }
    }   // end of the rest of the rooms
    }   // end of the rooms
    if (RUN_PAGE){   // ---- the page, part two
    /* A SPACE WORLD'S GREETER TALKS AFTER THE LANDING (the owner, 2026-11-06: "The people with exclamation marks dont
       talk to you on mobile"). On a space crossing the greeter waited for him to pass the launch pad, which he flies from,
       never past: they stood with their mark up for good. They are on the landed walk now, and nowhere on the crossing. */
    const sg = await pg.evaluate(() => { const TR = window.RTT_PUTT._trailPlan, out = []; const K = 18;
      for (let f = K; f < 400; f += K){ let a, b2; try{ a = TR(f); b2 = TR(f, 'main', true); }catch(e){ break; } if (!a || !a.spec || a.spec.to !== f + 1 || !window.RTT_PUTT._state || f >= window.RTT_PUTT.LEVELS.length) break;
        if (!a.spec.space) continue; out.push({ f, cross:!!a.host, landed:!!b2.host, landedGate:!!b2.gate }); }
      return out; });
    claim(sg.length >= 5 && sg.every(o => !o.cross && o.landed && !o.landedGate), `a space world's greeter waits on the landed walk, where no gate holds them, and not on the crossing that ends at the launch pad (${JSON.stringify(sg)})`);
    /* EVERY LANDING LETS HIM OUT (QA, 2026-11-19: the Big Top's walk opened with him inside the circus train, 12 ft long
       and parked 6.5 ft from the start, and he could not move; the ship in the Oz poppies did the same). On every landed
       walk, at a phone's and a desktop's size, the spot run() stands him on (atS(2)) is clear of every collider by run()'s
       own rule, he has a first step of a foot and a half that way up the walk, and the hole's end of the walk floods
       from where he stands. Plans only, so it is quick. */
    { const land = []; for (const [vw, vh] of [[390, 844], [1440, 900]]){ await pg.setViewportSize({ width:vw, height:vh });
        land.push(...await pg.evaluate(v => { const TR = window.RTT_PUTT._trailPlan, out = [], R = 0.55;
          for (let f = 18; f < window.RTT_PUTT.LEVELS.length; f += 18){ const P = TR(f, 'main', true); if (!P || !P.spec || !P.spec.landed) continue;
            const hit = (x, y) => x < P.b[0] + 2.5 || x > P.b[2] - 2.5 || y > P.b[3] - 2 || (P.poolAt(x, y) || {}).k === 'water' || P.seaAt(x, y) ||
              P.cols.some(c => c.w ? Math.abs(x - c.x) < c.w / 2 + R && Math.abs(y - c.y) < c.d / 2 + R : Math.hypot(x - c.x, y - c.y) < c.r + R);
            const g0 = P.atS(2), tn = P.tanS(4), a0 = Math.atan2(tn[1], tn[0]);
            let step = false; for (let da = 0; da <= Math.PI / 2 + 1e-9 && !step; da += Math.PI / 16) for (const sg2 of [1, -1]){ const a = a0 + sg2 * da;
              let ok = true; for (let d = 0.25; d <= 1.5 && ok; d += 0.25) if (hit(g0[0] + Math.cos(a) * d, g0[1] + Math.sin(a) * d)) ok = false; if (ok){ step = true; break; } }
            const end = P.path[P.path.length - 1], G = P._fl.flood(false);
            out.push({ v, f, th:P.spec.theme, free:!hit(g0[0], g0[1]), step, end:P._fl.near(G, end[0], Math.max(end[1], 1), 2) }); }
          return out; }, vw + 'x' + vh)); }
      await pg.setViewportSize({ width:390, height:844 });
      const bad = land.filter(o => !o.free || !o.step || !o.end);
      claim(land.length >= 40 && !bad.length, `every landed walk (${land.length / 2} of them, at 390 x 844 and 1440 x 900) stands him clear of every collider, gives him a first step up the walk, and floods to the hole's end` + (bad.length ? ': ' + JSON.stringify(bad) : '')); }
    // THE WORLD IS WHERE THE MODE OPENS. Opening the Tour drops the player's own golfer onto the trail to the
    // next hole, with Map top right, and the map's close goes back to the world. The first trail of every
    // world has its greeter, who walks up and talks the first time and waits by the path after.
    const wo = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@world';
      const S = () => window.RTT_PUTT._state(), T = () => window.RTT_PUTT._trail();
      window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = false; sbUser = { id:'world' }; localStorage.removeItem(K); openPutt();
      for (let i = 0; i < 600 && !T(); i++) await sleep(50);
      out.world = !!T() && S().screen === 'trail' && !!document.querySelector('.pp-wv [data-mapb]') && !!document.querySelector('.pp-wv .pp-tgoal');
      out.ban = !!document.querySelector('.pp-wban');
      out.host = !!(T() && T().host());
      for (let i = 0; i < 200 && !document.querySelector('.pp-gd'); i++) await sleep(50);
      out.talk = !!document.querySelector('.pp-gd') && T().host().ph === 'talk' && /Pro Pete/.test(document.querySelector('.pp-gdn').textContent);
      out.face = !!(document.querySelector('.pp-gdp.pic') && document.querySelector('.pp-gdp.pic').style.backgroundImage);
      const p0 = T().pos(); T().stick(0, -1); await sleep(400); out.held = Math.abs(T().pos()[1] - p0[1]) < 0.05; T().stick(0, 0);
      for (let i = 0; i < 60 && document.querySelector('.pp-gd'); i++){ document.querySelector('.pp-gd').dispatchEvent(new PointerEvent('pointerdown', { bubbles:true })); await sleep(40); }
      out.done = !document.querySelector('.pp-gd') && T().host().ph === 'idle';
      out.met = (JSON.parse(localStorage.getItem(K)).met || []).indexOf('clubhouse') >= 0;
      await sleep(100); out.talkBtn = !!document.querySelector('[data-talk]:not([hidden])');
      document.querySelector('[data-mapb]').click(); await sleep(150); out.map = S().screen === 'menu' && !!document.querySelector('.pp-toworld');
      document.querySelector('.pp-toworld').click(); for (let i = 0; i < 400 && !T(); i++) await sleep(50); await sleep(200);
      out.back = S().screen === 'trail' && T().host() && T().host().ph === 'idle' && !document.querySelector('.pp-gd');
      // the world is alive: things fly and drift round him, and Pirate Cove has ships sailing on its own sea
      out.alive = T().life().flyers > 0 && T().life().motes > 0;
      window.RTT_PUTT._walkTo(73); for (let i = 0; i < 600 && !(T() && T().life().theme === 'pirate'); i++) await sleep(50); await sleep(300);
      const L3 = T().life(), P3 = T().plan(); out.ships = L3.ships.length; out.afloat = L3.ships.every(q => q.y < P3.b[1] || q.y > P3.b[3] || P3.seaAt(q.x, q.y));
      const y0 = L3.ships[0].y; await sleep(700); out.sails = Math.abs(T().life().ships[0].y - y0) > 0.5;
      // every world's first trail has its greeter, on both tours
      out.greeters = []; for (let w = 0; w < 32; w++){ let P = window.RTT_PUTT._trailPlan(w * 18); if (P.spec.space) P = window.RTT_PUTT._trailPlan(w * 18, 'main', true); out.greeters.push(!!(P.spec.greet && P.items.some(t => t.k === 'host'))); }   // a space world's greeter is on its landed walk
      for (let w = 0; w < window.RTT_PUTT.TOURS.members.worlds.length; w++){ const P = window.RTT_PUTT._trailPlan(w * 9, 'members'); out.greeters.push(!!(P.spec.greet && P.items.some(t => t.k === 'host'))); }
      // Monster Castle's monsters stand on its walks in place of the local, one to a walk, and say their own lines
      out.folk = []; for (let f = 19; f < 27; f++){ const P = window.RTT_PUTT._trailPlan(f, 'members'); out.folk.push(P.spec.folk ? P.spec.folk.id + (P.items.some(t => t.k === 'npc') ? '' : '?') : '-'); }
      // and The Frosty Hollow's folk of the old winter tales, one to a walk, the Snow Queen on the walk to her own palace
      out.frost = []; for (let f = 28; f < 36; f++){ const P = window.RTT_PUTT._trailPlan(f, 'members'); out.frost.push(P.spec.folk ? P.spec.folk.id + (P.items.some(t => t.k === 'npc') ? '' : '?') : '-'); }
      // the holiday folk stand on the Frosty Hollow's walks as visitors, and on no other walk of either tour
      out.visit = []; for (let f = 27; f < 36; f++){ const P = window.RTT_PUTT._trailPlan(f, 'members'); out.visit.push(P.items.filter(t => t.k === 'visit').map(t => t.fid).join('+') || '-'); }
      out.visitElse = []; for (let f = 0; f < 27; f++) if (window.RTT_PUTT._trailPlan(f, 'members').items.some(t => t.k === 'visit')) out.visitElse.push('members ' + f);
      for (let f = 0; f < window.RTT_PUTT.TOURS.main.levels.length; f += 7) if (window.RTT_PUTT._trailPlan(f).items.some(t => t.k === 'visit')) out.visitElse.push('main ' + f);
      out.notMid = !window.RTT_PUTT._trailPlan(5).spec.greet;
      out.secrets = []; out.secretElse = []; out.secretAt = [];
      for (let w = 0; w < 32; w++){ const f = window.RTT_PUTT._secretFrom(w + 1), P = window.RTT_PUTT._trailPlan(f); out.secretAt.push(f - w * 18 + 1);
        out.secrets.push(!!(P.secret && P.secret.i === w + 1 && P.spur2 && P.spur2.length > 1 && P.secret.reach && P.items.some(t => t.k === 'npc'))); }
      for (let f = 0; f < 576; f++) if (window.RTT_PUTT._trailPlan(f).secret && out.secretAt[Math.floor(f / 18)] !== f % 18 + 1) out.secretElse.push(f + 1);
      window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'chk' }; return out; });
    claim(wo.world && wo.ban && wo.host, `opening the Tour drops the golfer into the world on the trail to the next hole, with its title card and Map top right (${wo.world}, ${wo.ban}, ${wo.host})`);
    claim(wo.talk && wo.face && wo.held, `the world's greeter walks up and talks, with their face in the box, and walking waits for them (${wo.talk}, ${wo.face}, ${wo.held})`);
    claim(wo.done && wo.met && wo.talkBtn, `tapping through the talk lets the golfer go, it is kept on the record, and Talk plays it again (${wo.done}, ${wo.met}, ${wo.talkBtn})`);
    claim(wo.map && wo.back, `Map opens the map and its World button goes back into the world, where the greeter does not start over (${wo.map}, ${wo.back})`);
    claim(wo.alive && wo.ships === 2 && wo.afloat && wo.sails, `the world is alive round him, and two pirate ships sail Pirate Cove's sea (${wo.alive}, ${wo.ships}, ${wo.afloat}, ${wo.sails})`);
    claim(wo.secrets.every(Boolean) && !wo.secretElse.length, `every world has one walk with a second path to a secret way in that can be walked to, with a local on it, and no other walk has one (${wo.secrets.map(Number).join('')}${wo.secretElse.length ? ', also on ' + wo.secretElse.join(' ') : ''})`);
    /* seventeen walks can hold one (never the first), and there are more worlds than that, so a walk comes round again only once
       every other walk has had its turn: any seventeen worlds in a row hold their secrets on seventeen different walks */
    claim(wo.secretAt.every(k => k > 1 && k <= 18) && wo.secretAt.every((k, w) => wo.secretAt.slice(Math.max(0, w - 16), w).indexOf(k) < 0), `the secrets sit on a different walk in each run of seventeen worlds, never a world's first (${wo.secretAt.join(' ')})`);
    claim(wo.greeters.every(Boolean) && wo.notMid, `all thirty-two worlds and the four Members worlds have a greeter on their first trail, and only there (${wo.greeters.map(Number).join('')})`);
    claim(wo.folk.join() === 'zombie,invisible,hyde,vampire,werewolf,golem,horseman,-', `Monster Castle's monsters stand on its walks, one to a walk (${wo.folk.join(' ')})`);
    claim(wo.visit.join() === '-,-,mothernature,easterbunny,santa+mrsclaus,krampus,cupid,toothfairy+fathertime,-' && !wo.visitElse.length, `the holiday folk stand on The Frosty Hollow's walks beside its own folk, and on no other walk (${wo.visit.join(' ')})` + (wo.visitElse.length ? ': also ' + wo.visitElse.join(', ') : ''));
    claim(wo.frost.join() === 'kai,gerda,robbergirl,marie,mouseking,nutcracker,jackfrost,snowqueen', `The Frosty Hollow's folk stand on its walks, one to a walk, the Snow Queen on the walk to her palace (${wo.frost.join(' ')})`);
    // THE HOLES AT EACH END OF A WALK ARE THE REAL HOLES: the one you just played behind you, the next one past the arch,
    // each drawn from its own compiled course, with its cup where the course puts it
    const ft = await pg.evaluate(() => { const P = window.RTT_PUTT._trailPlan(17), f = P.feet || [];
      const to = f[0], fr = f[1], cupAt = o => { const r = P.footAt(o.cup[0], o.cup[1]); return r && r.c; };
      const carpet = o => { let n = 0; for (let j = 0; j < o.f.H; j += 3) for (let i = 0; i < o.f.W; i += 3){ const c = o.f.codes[j * o.f.W + i]; if (c === 1 || c === 2) n++; } return n; };
      const P0 = window.RTT_PUTT._trailPlan(0);
      return { n:f.length, to:to && to.f.n, from:fr && fr.f.n, ahead:to && to.Y0 + to.h < P.start.y, behind:fr && fr.Y0 > P.start.y, cups:[cupAt(to), cupAt(fr)], carpet:[carpet(to), carpet(fr)], first:(P0.feet || []).length, len:P.L }; });
    claim(ft.n === 2 && ft.to === 18 && ft.from === 17 && ft.ahead && ft.behind && ft.cups[0] === 12 && ft.cups[1] === 12 && ft.carpet[0] > 20 && ft.carpet[1] > 20 && ft.first === 1 && ft.len <= 110,
      `a walk from 17 to 18 has the real hole 17 behind him and hole 18 past the arch, each with its own carpet and cup (${JSON.stringify(ft)})`);
    // STARTING A HOLE FROM THE MAP WARNS when its trail still holds rewards, and only then
    const sk = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@skw', S = () => window.RTT_PUTT._state();
      window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'skw' };
      localStorage.setItem(K, JSON.stringify({ v:2, lives:3, met:['clubhouse'], tours:{ main:{ lv:3, best:{ 1:2, 2:2 }, ace:{}, paid:{}, wpaid:{} } } }));
      openPutt(); for (let i = 0; i < 100 && !document.querySelector('.pp-map [data-lv="3"]'); i++) await sleep(50);
      out.left = window.RTT_PUTT._left('main', 3).length;
      document.querySelector('.pp-map [data-lv="3"]').click(); await sleep(60); const w = document.querySelector('.pp-skipw');
      out.warn = !!w && /forfeit/i.test(w.innerText) && !!w.querySelector('[data-walk]'); out.still = S().screen !== 'play';
      w && w.querySelector('[data-n]').click(); out.cancel = !document.querySelector('.pp-skipw') && S().screen !== 'play';
      document.querySelector('.pp-map [data-lv="2"]').click(); for (let i = 0; i < 100 && S().screen !== 'play'; i++) await sleep(50);
      out.replay = S().screen === 'play' && !document.querySelector('.pp-skipw');
      window.RTT_PUTT.close(); openPutt(); for (let i = 0; i < 100 && !document.querySelector('.pp-map [data-lv="3"]'); i++) await sleep(50);
      document.querySelector('.pp-map [data-lv="3"]').click(); await sleep(60); document.querySelector('.pp-skipw [data-walk]').click();
      for (let i = 0; i < 400 && !window.RTT_PUTT._trail(); i++) await sleep(50); out.walk = S().screen === 'trail';
      window.RTT_PUTT.close(); openPutt(); for (let i = 0; i < 100 && !document.querySelector('.pp-map [data-lv="3"]'); i++) await sleep(50);
      document.querySelector('.pp-map [data-lv="3"]').click(); await sleep(60); document.querySelector('.pp-skipw [data-skip]').click();
      for (let i = 0; i < 100 && S().screen !== 'play'; i++) await sleep(50); out.skip = S().screen === 'play';
      window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
    claim(sk.left > 0 && sk.warn && sk.still && sk.cancel && sk.replay && sk.walk && sk.skip,
      `a hole started from the map warns that its trail's rewards are forfeit; Walk goes to the trail, Play goes to the hole, and a hole already beaten does not warn (${JSON.stringify(sk)})`);
    // THE WORLDS AHEAD ARE UNDER CLOUD. No name of a world not yet reached shows on the map, the home card or the
    // walk; the gate shut leaves the clouds; the gate with its stars parts them, and only then is the world named.
    const cl = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@cld', T = () => window.RTT_PUTT._trail();
      const hidden = /Lost Temple|Pirate Cove|Canyon Mine|Volcano Island|Dino Valley|Sky Islands|Neon Arcade|Schoolyard|Ice Age|Candy Works|Front Steps/;
      const rec = (lv, s) => { const best = {}; for (let n = 1; n <= 18; n++) best[n] = s; return { v:2, lives:3, met:['clubhouse'], tours:{ main:{ lv:lv, best:best, ace:{}, paid:{}, wpaid:{} } } }; };
      window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'cld' };
      // short of the stars: 18 pars is 18 stars, under the 40 the gate asks
      localStorage.setItem(K, JSON.stringify(rec(18, 3))); openPutt(); for (let i = 0; i < 100 && !document.querySelector('.pp-map [data-lv="1"]'); i++) await sleep(50);
      out.map = !hidden.test(document.body.innerText) && document.querySelectorAll('.pp-cloudo').length === 31 && !document.querySelector('.pp-map [data-lv="19"]');
      out.card = window.RTT_PUTT.summary().world === 'The Clubhouse';
      window.RTT_PUTT._walkTo(18); for (let i = 0; i < 400 && !T(); i++) await sleep(30); await sleep(200);
      out.walk = !hidden.test(document.body.innerText) && T().clouds() === 'on';
      T().goTo(T().plan().gate.x, T().plan().gate.y + 2); for (let i = 0; i < 100 && !document.querySelector('.pp-door'); i++) await sleep(30);
      const d0 = document.querySelector('.pp-door'); out.shut = !!d0 && d0.getAttribute('data-door') === 'clouds' && !hidden.test(d0.innerText);
      for (let i = 0; i < 200 && document.querySelector('.pp-door'); i++) await sleep(30); await sleep(300); out.stays = T().clouds() === 'on' && !(JSON.parse(localStorage.getItem(K)).rv || []).length;
      // with the stars: the door opens on it, the clouds part and the world is named
      window.RTT_PUTT.close(); localStorage.setItem(K, JSON.stringify(rec(19, 1))); openPutt(); await sleep(300);
      window.RTT_PUTT._walkTo(18); for (let i = 0; i < 400 && !T(); i++) await sleep(30); await sleep(200);
      out.before = !/Schoolyard/.test(document.querySelector('.pp-tgoal').textContent);
      T().goTo(T().plan().gate.x, T().plan().gate.y + 2); for (let i = 0; i < 100 && !document.querySelector('.pp-door'); i++) await sleep(30);
      out.named = /Schoolyard/.test((document.querySelector('.pp-door') || {}).textContent || '');
      const seen = []; for (let i = 0; i < 200; i++){ const c = T() && T().clouds(); if (seen[seen.length - 1] !== c) seen.push(c); if (c === 'off') break; await sleep(30); }
      out.parts = seen.join(','); for (let i = 0; i < 150 && !/Schoolyard/.test(document.querySelector('.pp-tgoal').textContent); i++) await sleep(30);
      out.after = /Schoolyard/.test(document.querySelector('.pp-tgoal').textContent) && (JSON.parse(localStorage.getItem(K)).rv || []).indexOf('main:1') >= 0;
      // THE GREETER STOPPED A HAIR SHORT OF TALKING, FOR EVER. Held 3.2 ft and a ten millionth away, they have to talk
      // a greeter waits on their own side of the gate, so walk through it first
      for (let i = 0; i < 100 && document.querySelector('.pp-door'); i++) await sleep(30);
      const hp = T().host(); if (hp) T().goTo(hp.x, Math.min(T().plan().gate.y - 2, hp.y + 10));
      for (let i = 0; i < 300 && !(T().host() && T().host().ph === 'come'); i++) await sleep(20);
      const h = T().host(); out.come = !!h && h.ph === 'come';
      for (let i = 0; i < 25 && T().host().ph === 'come'; i++){ const q = T().host(); T().goTo(q.x, q.y + 3.2000001); await sleep(16); }
      out.talks = T().host().ph === 'talk';
      window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
    claim(cl.map && cl.card && cl.walk && cl.shut && cl.stays, `the worlds ahead are under cloud: no name of one on the map, the home card or the walk, and a shut gate leaves them hidden (${JSON.stringify(cl)})`);
    claim(cl.before && cl.named && /parting/.test(cl.parts) && /off$/.test(cl.parts) && cl.after, `with the stars the gate opens, the clouds part and only then is the world named (${cl.parts})`);
    claim(cl.come && cl.talks, `a greeter who reaches talking distance talks, rather than stopping a hair short and holding the golfer for ever (${cl.come}, ${cl.talks})`);
    // A PLANT IS WALKED THROUGH, and it bends away from him and springs back once he is past
    const pl = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@plt', T = () => window.RTT_PUTT._trail();
      window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'plt' };
      localStorage.setItem(K, JSON.stringify({ v:2, lives:3, met:['clubhouse'], tours:{ main:{ lv:3, best:{ 1:2, 2:2 }, ace:{}, paid:{}, wpaid:{} } } }));
      openPutt(); await sleep(300); window.RTT_PUTT._walkTo(2); for (let i = 0; i < 400 && !T(); i++) await sleep(30); await sleep(300);
      const P = T().plan(), ps = T().plants(); out.n = ps.length; const q = ps.filter(p => p.y > 10 && p.y < P.L - 10)[0];
      out.noWall = !!q && !P.cols.some(c => Math.hypot(c.x - q.x, c.y - q.y) < 0.05);
      T().goTo(q.x - 0.6, q.y + 0.1); let mx = 0; for (let i = 0; i < 20; i++){ await sleep(30); const b = T().plants().find(p => p.x === q.x).b; mx = Math.max(mx, Math.abs(b)); }
      out.bent = mx > 0.1; out.inside = T().plants().find(p => p.x === q.x).in;
      T().goTo(q.x + 6, q.y + 0.1); await sleep(1500); out.back = Math.abs(T().plants().find(p => p.x === q.x).b) < 0.02;
      window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
    claim(pl.n > 10 && pl.noWall && pl.bent && pl.inside && pl.back, `bushes and ferns are walked through, bend away from him and spring back once he is past (${JSON.stringify(pl)})`);
    // SPARE LIVES FILL THE HEARTS (the owner, 2026-10-17). On this device: below the max a spare goes straight in and
    // cancels the clock due back last; with the hearts full it waits as +N, and fills the next life lost.
    const sf = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@sfill', now = Date.now(),
        rec = o => JSON.stringify(Object.assign({ v:2, l9:1, lt:now, tours:{ main:{ lv:3, best:{ 1:2, 2:2 }, ace:{}, paid:{}, wpaid:{} } } }, o)), get = () => JSON.parse(localStorage.getItem(K));
      window.RTT_PUTT.close(); sbUser = { id:'sfill' };
      localStorage.setItem(K, rec({ lives:6, back:[now + 3600e3, now + 7200e3, now + 10800e3], refillAt:now + 3600e3, bank:['life:9', 'life:12'] }));
      openPutt(); for (let i = 0; i < 60 && get().lives !== 8; i++) await sleep(50);
      let st = get(); out.lives = st.lives; out.clocks = st.back.length; out.kept = st.back[0] === now + 3600e3; out.filled = (st.bfill || []).length;
      window.RTT_PUTT.close();
      localStorage.setItem(K, rec({ lives:9, back:[], refillAt:null, bank:['life:9', 'life:12', 'life:15'], bfill:['life:9', 'life:12'] }));
      openPutt(); await sleep(1300); out.chip = (document.querySelector('.pt-ov .pp-hbank') || {}).textContent || '';
      const bag = window.RTT_PUTT._state().ov.querySelector('[data-bag]'); if (bag){ bag.click(); await sleep(60); } out.bag = /1 saved/.test((document.querySelector('.pp-bag') || {}).textContent || '');
      const bn = document.querySelector('.pp-bag [data-n]'); if (bn) bn.click();
      window.RTT_PUTT._lose(); for (let i = 0; i < 40 && get().lives !== 9; i++) await sleep(50); await sleep(1100);
      st = get(); out.after = st.lives; out.afterClocks = st.back.length; out.left = (st.bfill || []).length; out.chipGone = !document.querySelector('.pt-ov .pp-hbank');
      window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
    claim(sf.lives === 8 && sf.clocks === 1 && sf.kept && sf.filled === 2, `below the max, spares go straight into the hearts and cancel the clocks due back last (6 and 2 spares: ${JSON.stringify(sf)})`);
    claim(sf.chip === '+1' && sf.bag, `with the hearts full a spare waits, shown as +1 and in the Bag (${JSON.stringify([sf.chip, sf.bag])})`);
    claim(sf.after === 9 && sf.afterClocks === 0 && sf.left === 3 && sf.chipGone, `a life lost with a spare waiting is filled straight away (${JSON.stringify(sf)})`);
    // SIGNED IN, a spare fills a heart on the server (150), keyed by its id: the page takes the server's answer, and a
    // second device holding the same spare is told it was used and given nothing.
    const sv = await pg.evaluate(async () => { const sb0 = sb, calls = [], hr = h => new Date(Date.now() + h * 3600e3).toISOString(), K = 'bag_ppt_v1@ssrv',
        row = { lives:6, back:[hr(1), hr(2), hr(3)], used:[] }, ans = u => ({ data:[{ lives:row.lives, refill_at:row.back[0] || null, max_lives:9, back_at:row.back.slice(), used:u }], error:null });
      sb = { rpc(fn, a){ calls.push(fn + (a && a.p_spare ? ':' + a.p_spare : ''));
        if (fn === 'putt_lives_state') return Promise.resolve(ans());
        if (fn === 'putt_lives_spare'){ const was = row.used.includes(a.p_spare); if (!was && row.lives < 9){ row.used.push(a.p_spare); row.back.pop(); row.lives++; return Promise.resolve(ans(true)); } return Promise.resolve(ans(was)); }
        if (fn === 'ps_save_get') return Promise.resolve({ data:[], error:null });
        if (fn === 'ps_save_put') return Promise.resolve({ data:[{ ok:true }], error:null });
        return Promise.resolve({ data:null, error:{ message:'no' } }); } };
      const dev = async (spares, lives) => { window.RTT_PUTT.close(); localStorage.setItem(K, JSON.stringify({ v:2, l9:1, lives, back:[], lt:Date.now(), bank:spares, tours:{ main:{ lv:3, best:{}, ace:{}, paid:{}, wpaid:{} } } }));
        sbUser = { id:'ssrv' }; openPutt(); for (let t = 0; t < 80 && calls.filter(c => /^putt_lives_spare/.test(c)).length < spares.length; t++) await new Promise(r => setTimeout(r, 50));
        await new Promise(r => setTimeout(r, 200)); return JSON.parse(localStorage.getItem(K)); };
      const a = await dev(['life:9', 'life:12'], 6), srvA = row.lives;
      const b = await dev(['life:9', 'life:12'], 8), srvB = row.lives;
      window.RTT_PUTT.close(); localStorage.removeItem(K); sb = sb0; sbUser = { id:'chk' };
      return { pageA:a.lives, fillA:(a.bfill || []).length, srvA, pageB:b.lives, fillB:(b.bfill || []).length, srvB, sent:calls.filter(c => /^putt_lives_spare/.test(c)) }; });
    claim(sv.srvA === 8 && sv.pageA === 8 && sv.fillA === 2, `signed in, spares fill hearts on the server and the page shows its answer (server ${sv.srvA}, page ${sv.pageA})`);
    claim(sv.srvB === 8 && sv.pageB === 8 && sv.fillB === 2, `a second device holding the same spares gets nothing more (server ${sv.srvB}, page ${sv.pageB}, ${sv.sent.join(' ')})`);
    // A DATABASE WITHOUT 150 cannot fill a heart, so a spare can still be held at nought: the out of lives sheet offers it,
    // it plays a hole, and losing it spends it and not the server's lives. And a built putter is equipped from the Bag.
    const sp = await pg.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), K = 'bag_ppt_v1@spare';
      window.RTT_PUTT.close(); sbUser = { id:'spare' };
      localStorage.setItem(K, JSON.stringify({ v:2, l9:1, lsrv:true, lives:0, back:Array.from({ length:9 }, () => Date.now() + 3600e3), refillAt:Date.now() + 3600e3, lt:Date.now(), bank:['life:9'], pp:{ parts:['scope:0', 'scope:1', 'scope:2', 'bank:0'] }, tours:{ main:{ lv:3, best:{ 1:2, 2:2 }, ace:{}, paid:{}, wpaid:{} } } }));
      openPutt(); await sleep(300);
      window.RTT_PUTT._state().ov.querySelector('[data-lv="3"]').click(); await sleep(150);
      out.sheet = !!document.querySelector('.pp-oolf [data-spare]'); document.querySelector('.pp-oolf [data-spare]').click(); await sleep(200);
      let st = JSON.parse(localStorage.getItem(K)); out.used = st.bused;
      window.RTT_PUTT._state().ov.querySelector('[data-lv="3"]').click(); await sleep(80); const skw = document.querySelector('.pp-skipw [data-skip]'); if (skw) skw.click();
      for (let i = 0; i < 100 && window.RTT_PUTT._state().screen !== 'play'; i++) await sleep(50); out.play = window.RTT_PUTT._state().screen === 'play';
      window.RTT_PUTT._lose(); st = JSON.parse(localStorage.getItem(K)); out.spent = st.bspent; out.lives = st.lives;
      // the built Scope Putter goes into the closet and is equipped, for both games; the Bank Shot (one part) does not
      window.RTT_PUTT.close(); openPutt(); await sleep(200);
      out.owned = !!coinState().owned['pu:scope'] && !coinState().owned['pu:bank']; out.on = puttEquippedId(); out.boost = accBoost().put || 0;
      const cb = window.RTT_PUTT._state().ov.querySelector('[data-closet]'); out.closetBtn = !!cb; if (cb) cb.click(); await sleep(60);
      out.rows = document.querySelectorAll('.pp-bag .pp-bput').length; out.thumbs = document.querySelectorAll('.pp-bag .pp-pth .sthumb').length;
      out.eqBtn = !!document.querySelector('.pp-bag [data-peq="scope"]') && !document.querySelector('.pp-bag [data-peq="bank"]');
      const so = document.querySelector('.pp-bag [data-peq="stock"]'); if (so) so.click(); await sleep(60); out.stock = puttEquippedId(); out.reach = window.RTT_PUTT._state().host.putter();
      const sc = document.querySelector('.pp-bag [data-peq="scope"]'); if (sc) sc.click(); await sleep(60); out.back = puttEquippedId(); out.reach2 = window.RTT_PUTT._state().host.putter();
      out.full = !!document.querySelector('.pp-bag [data-full]');
      window.RTT_PUTT.close(); S.look.putter = 'stock'; sbUser = { id:'chk' }; return out; });
    claim(sp.sheet && sp.used === 1 && sp.play && sp.spent === 1 && sp.lives === 0, `with no server to fill a heart, out of lives a saved spare is offered, plays a hole, and losing it spends it and not the server's lives (${JSON.stringify(sp)})`);
    claim(sp.owned && sp.on === 'scope' && sp.boost >= 2, `a putter built from its three parts goes into the closet, equipped, and adds its Putting boost in the Tour; one part builds nothing (${JSON.stringify([sp.owned, sp.on, sp.boost])})`);
    claim(sp.closetBtn && sp.rows >= 11 && sp.thumbs === sp.rows && sp.eqBtn && sp.stock === 'stock' && sp.reach === 0 && sp.back === 'scope' && sp.reach2 === 2 && sp.full, `the closet opens in Putt Putt: every putter with its picture, equip any owned one, and the full closet one tap away (${JSON.stringify(sp)})`);
    // ---- THE TOUR'S RULES, through the page. Each life is real: a fresh record for a fresh account.
    await pg.evaluate(() => { const st = window.RTT_PUTT._state(); if (st && st.play && st.play.strokes) { st.round.mode = 'x'; } document.querySelector('.pt-ov') && window.RTT_PUTT.close(); sbUser = { id:'chk' }; localStorage.removeItem('bag_ppt_v1@chk'); openPutt(); });
    await pg.waitForSelector('.pp-map [data-lv="1"]');
    claim(await pg.evaluate(() => document.querySelectorAll('.pp-lv').length === 18 && document.querySelectorAll('.pp-lv.lock').length === 17 && document.querySelectorAll('.pp-lv.sig').length === 1 && document.querySelectorAll('.pp-cloudo').length === 31), 'the map shows world 1\'s 18 holes, its signature hole and only level 1 open, with the twenty-three worlds ahead under cloud');
    // A RECORD SAVED SIGNED OUT IS CLAIMED, NEVER LOST. A player reached hole 18 and came back to hole 1, because
    // the record is keyed by account and a session that opened before sign-in resolved played under the bare key.
    const mrg = await pg.evaluate(async () => { window.RTT_PUTT.close(); const best = {}; for (let n = 1; n <= 17; n++) best[n] = 2;
      localStorage.setItem('bag_ppt_v1', JSON.stringify({ v:2, tours:{ main:{ lv:18, best, ace:{}, paid:{}, wpaid:{} } } })); sbUser = { id:'mrg' }; localStorage.removeItem('bag_ppt_v1@mrg'); openPutt();
      for (let t = 0; t < 100 && !document.querySelector('.pp-map [data-lv="1"]'); t++) await new Promise(r => setTimeout(r, 50));
      const open = document.querySelectorAll('.pp-lv:not(.lock)').length, bare = localStorage.getItem('bag_ppt_v1'); window.RTT_PUTT.close();
      sbUser = { id:'chk' }; localStorage.removeItem('bag_ppt_v1@chk'); openPutt(); return { open, bare }; });
    await pg.waitForSelector('.pp-map [data-lv="1"]');
    claim(mrg.open >= 18 && mrg.bare === null, `a signed-in account claims the holes played signed out (${mrg.open} open, bare key ${mrg.bare === null ? 'cleared' : 'left'})`);
    // THE RECORD IS THE ACCOUNT'S. A stand-in server keeps 103's progress rule, and no request leaves the page.
    // A fresh browser for an account the server knows starts at the server's hole with the server's lives.
    const cld = await pg.evaluate(async () => { window.RTT_PUTT.close(); const store = {}, calls = [], sb0 = sb;
      const best = {}; for (let n = 1; n <= 29; n++) best[n] = 3;
      store.tour = { progress:30, payload:{ v:2, lt:Date.now() - 60000, lives:1, refillAt:null, tours:{ main:{ lv:30, best, ace:{}, paid:{}, wpaid:{} } }, daily:{}, rewards:[] } };
      sb = { rpc(fn, a){ calls.push(fn); const cur = store[a.p_slot];
        if (fn === 'ps_save_get') return Promise.resolve({ data:cur ? [{ slot:a.p_slot, progress:cur.progress, payload:cur.payload }] : [], error:null });
        if (fn === 'ps_save_put'){ if (cur && cur.progress > a.p_progress) return Promise.resolve({ data:[{ ok:false, slot:a.p_slot, progress:cur.progress, payload:cur.payload }], error:null });
          store[a.p_slot] = { progress:a.p_progress, payload:JSON.parse(JSON.stringify(a.p_payload)) }; return Promise.resolve({ data:[{ ok:true, slot:a.p_slot, progress:a.p_progress, payload:a.p_payload }], error:null }); }
        return Promise.resolve({ data:null, error:{ message:'no' } }); } };
      sbUser = { id:'cld' }; localStorage.removeItem('bag_ppt_v1@cld'); openPutt();
      for (let t = 0; t < 100 && document.querySelectorAll('.pp-lv:not(.lock)').length < 30; t++) await new Promise(r => setTimeout(r, 50));
      const open = document.querySelectorAll('.pp-lv:not(.lock)').length, local = JSON.parse(localStorage.getItem('bag_ppt_v1@cld') || '{}');
      // a stale copy pushed from another device is refused, merged and sent again, so nothing is lost on either side.
      // The page sends its merged record up once it opens: wait for that to land, or the server copy edited below is the
      // one that upload then replaces, and the test races the page instead of testing the merge.
      for (let t = 0; t < 100 && !(calls.includes('ps_save_put') && store.tour.progress !== 30); t++) await new Promise(r => setTimeout(r, 50));
      store.tour.payload.tours.main.ace = { 7:1 }; store.tour.progress += 1; window.RTT_PUTT._lose();
      for (let t = 0; t < 60 && !(store.tour.payload.tours.main.lv >= 30 && JSON.parse(localStorage.getItem('bag_ppt_v1@cld')).tours.main.ace[7]); t++) await new Promise(r => setTimeout(r, 50));
      const after = JSON.parse(localStorage.getItem('bag_ppt_v1@cld')), srv = store.tour; window.RTT_PUTT.close(); sb = sb0;
      return { open, lives:local.lives, gets:calls.filter(c => c === 'ps_save_get').length, puts:calls.filter(c => c === 'ps_save_put').length, ace:!!after.tours.main.ace[7], srvLv:srv.payload.tours.main.lv, srvLives:srv.payload.lives }; });
    claim(cld.open >= 30 && cld.lives === 3 && cld.gets >= 1, `a fresh browser takes the account's place and lives from the server, an old record's one life read as a heart of three (${cld.open} open, ${cld.lives} lives)`);
    claim(cld.ace && cld.srvLv >= 30 && cld.puts >= 2 && cld.srvLives === 2, `a save the server refuses is merged with what it holds and sent again (ace kept ${cld.ace}, server at hole ${cld.srvLv} with ${cld.srvLives} lives)`);
    // THE GAME OPENS ON THE TRAIL, AND THE ACCOUNT'S RECORD LANDS AFTER IT. A tester's progress read as reset to
    // level 1: a browser whose copy was behind drew the trail to hole 1 and never looked again once the server's
    // answer arrived. The stand-in answers late on purpose, so the first screen is the stale one.
    const lat = await pg.evaluate(async () => { const sb0 = sb, mf = window.RTT_PUTT_MAPFIRST, best = {}; for (let n = 1; n <= 29; n++) best[n] = 3;
      const payload = { v:2, tours:{ main:{ lv:30, best, ace:{}, paid:{}, wpaid:{} } }, daily:{}, rewards:[] };
      sb = { rpc(fn){ if (fn === 'ps_save_get') return new Promise(r => setTimeout(() => r({ data:[{ slot:'tour', progress:60, payload }], error:null }), 600));
        if (fn === 'ps_save_put') return Promise.resolve({ data:[{ ok:true }], error:null });
        return Promise.resolve({ data:null, error:{ message:'no' } }); } };
      window.RTT_PUTT_MAPFIRST = false; sbUser = { id:'lat' }; localStorage.removeItem('bag_ppt_v1@lat'); openPutt();
      // the hole the trail leads to, read off its own goal line (Hole N), so the claim holds on any version of the page
      const goal = () => { const g = document.querySelector('.pp-tgoal b'), m = g && /Hole (\d+)/.exec(g.textContent); return m ? +m[1] : null; };
      for (let t = 0; t < 40 && goal() == null; t++) await new Promise(r => setTimeout(r, 25));
      const first = goal();
      for (let t = 0; t < 80 && goal() !== 30; t++) await new Promise(r => setTimeout(r, 50));
      const after = goal(), scr = window.RTT_PUTT._state().screen;
      // a browser that refuses every write keeps the session's progress in memory, and still sends it up
      const sent = []; sb = { rpc(fn, a){ if (fn === 'ps_save_put') sent.push(a.p_payload); return Promise.resolve({ data:fn === 'ps_save_put' ? [{ ok:true }] : [], error:null }); } };
      const set0 = Storage.prototype.setItem; Storage.prototype.setItem = function(k, v){ if (/^bag_ppt_v1@lat/.test(k)) throw new Error('QuotaExceededError'); return set0.call(this, k, v); };
      window.RTT_PUTT._lose(); localStorage.removeItem('bag_ppt_v1@lat'); const s1 = window.RTT_PUTT.summary(puttHost()); await new Promise(r => setTimeout(r, 100));
      Storage.prototype.setItem = set0; window.RTT_PUTT.close(); sb = sb0; window.RTT_PUTT_MAPFIRST = mf;
      const last = sent.length ? sent[sent.length - 1] : null;
      return { first, after, scr, lv:s1.lv, sentLv:last ? last.tours.main.lv : null, card:last && last.card, levels:window.RTT_PUTT.LEVELS.length }; });
    claim(lat.first === 1 && lat.after === 30 && lat.scr === 'trail', `the trail moves on to the account's hole when its record lands after the first screen (hole ${lat.first}, then ${lat.after})`);
    claim(lat.lv === 30 && lat.sentLv === 30, `a browser that refuses to save keeps the record in memory and still sends it to the account (hole ${lat.lv}, sent ${lat.sentLv})`);
    // THE PLAYER CARD (165): the save carries the card other players see from the Daily Hole board, worked out from the
    // record it is sent with (only the copy sent up carries it: cardOf is never written into the record)
    claim(!!lat.card && lat.card.v === 1 && lat.card.lv === 30 && lat.card.levels === lat.levels && lat.card.starsMax === lat.levels * 3 && lat.card.stars >= 0 && typeof lat.card.world === 'string',
      `the cloud save carries the player card, level ${lat.card && lat.card.lv} of ${lat.card && lat.card.levels}, ${lat.card && lat.card.stars} of ${lat.card && lat.card.starsMax} stars, in ${lat.card && lat.card.world}`);
    // LIVES ARE THE SERVER'S (138, 146). A fresh browser takes the server's lives and their clocks, a lost life is
    // spent there, and a device clock wound past them fills nothing: only the server's answer does.
    const lvs = await pg.evaluate(async () => { const sb0 = sb, calls = [], soon = () => new Date(Date.now() + 3600e3).toISOString(),
        row = { lives:0, back:Array.from({ length:9 }, soon) }, ans = () => ({ data:[{ lives:row.lives, refill_at:row.back[0] || null, max_lives:9, back_at:row.back.slice() }], error:null });
      sb = { rpc(fn, a){ calls.push(fn);
        if (fn === 'putt_lives_state') return Promise.resolve(ans());
        if (fn === 'putt_lives_spend'){ if (row.lives > 0){ row.lives--; row.back.push(new Date(Date.now() + 24 * 3600e3).toISOString()); } return Promise.resolve(ans()); }
        if (fn === 'ps_save_get') return Promise.resolve({ data:[], error:null });
        if (fn === 'ps_save_put') return Promise.resolve({ data:[{ ok:true }], error:null });
        return Promise.resolve({ data:null, error:{ message:'no' } }); } };
      sbUser = { id:'lvs' }; localStorage.removeItem('bag_ppt_v1@lvs'); openPutt();
      for (let t = 0; t < 100 && !calls.includes('putt_lives_state'); t++) await new Promise(r => setTimeout(r, 50));
      await new Promise(r => setTimeout(r, 100));
      const k = 'bag_ppt_v1@lvs', a = JSON.parse(localStorage.getItem(k) || '{}');
      a.refillAt = Date.now() - 1000; a.back = (a.back || []).map(() => Date.now() - 1000); localStorage.setItem(k, JSON.stringify(a));
      const wound = window.RTT_PUTT.summary(puttHost()).lives;
      row.lives = 2; row.back = Array.from({ length:7 }, soon); await window.RTT_PUTT.sync(puttHost()); window.RTT_PUTT._lose();
      for (let t = 0; t < 40 && !calls.includes('putt_lives_spend'); t++) await new Promise(r => setTimeout(r, 50));
      await new Promise(r => setTimeout(r, 100));
      const after = JSON.parse(localStorage.getItem(k)); window.RTT_PUTT.close(); sb = sb0;
      return { first:a.lives, wound, spent:calls.includes('putt_lives_spend'), after:after.lives, srv:row.lives, clocks:(after.back || []).length }; });
    claim(lvs.first === 0 && lvs.wound === 0, `a fresh browser takes the server's lives, and a wound clock does not refill them (${lvs.first}, then ${lvs.wound})`);
    claim(lvs.spent && lvs.srv === 1 && lvs.after === 1 && lvs.clocks === 8, `a lost life is spent on the server, with a clock of its own (server ${lvs.srv}, browser ${lvs.after}, ${lvs.clocks} clocks)`);
    // A GUEST WALKS TO HOLE 1 ONLY AND PLAYS HOLE 1 AND NO OTHER TOUR HOLE (the owner, 2026-10-16; story mode 2026-10-18;
    // hole 1 playable 2026-10-19). Hole 2 asks them to sign in, the Daily Hole stays open, and a guest never sees a coin count.
    const gst = await pg.evaluate(async () => {
      const mapUp = async () => { for (let t = 0; t < 100 && !document.querySelector('.pp-map [data-lv="1"]'); t++) await new Promise(r => setTimeout(r, 50)); };
      localStorage.removeItem('bag_ppt_v1'); sbUser = null; window.RTT_PUTT.open(puttHost()); await mapUp();
      const pill = !!document.querySelector('.pp-hdr [data-bal]');
      // hole 1 plays, and holed it says the coins wait for an account and its Next hole asks for one
      window.RTT_PUTT._level(1, 'main'); const Sp = window.RTT_PUTT._state();
      const play1 = Sp.screen === 'play' && !!Sp.round && Sp.round.lv === 1 && !document.querySelector('.pp-sheet [data-in]');
      if (play1) window.RTT_PUTT._holed(2); const won1 = (Sp.ov || document.body).innerText;
      const nx = document.querySelector('[data-a="next"]'); if (nx) nx.click(); await new Promise(r => setTimeout(r, 100));
      const nextAsks = !!document.querySelector('.pp-sheet [data-in]') && window.RTT_PUTT._state().screen !== 'trail';
      window.RTT_PUTT.close(); window.RTT_PUTT.open(puttHost()); await mapUp();
      const S0 = window.RTT_PUTT._state();
      window.RTT_PUTT._level(2, 'main'); const sh = document.querySelector('.pp-sheet'), txt = sh ? sh.innerText : '';
      const walkBtn = !!document.querySelector('.pp-sheet [data-walk]'), notPlayed = S0.screen !== 'play';
      document.querySelector('.pp-sheet [data-n]').click();
      document.querySelector('.pp-map [data-lv="3"]').click(); await new Promise(r => setTimeout(r, 100));
      const tap = S0.screen === 'trail' ? 'trail' : document.querySelector('.pp-sheet [data-walk]') ? 'sheet' : S0.screen;
      window.RTT_PUTT.close(); window.RTT_PUTT.open(puttHost());
      for (let t = 0; t < 100 && !document.querySelector('.pp-map [data-lv="1"]'); t++) await new Promise(r => setTimeout(r, 50));
      const dcb = document.querySelector('[data-daily]'), card = (dcb || {}).innerText || ''; if (dcb) dcb.click(); await new Promise(r => setTimeout(r, 150));
      const S1 = window.RTT_PUTT._state(), daily = S1.screen === 'play' && !!S1.round && !document.querySelector('.pp-sheet [data-in]');
      if (S1.round) window.RTT_PUTT._dailyFinish(3, 3, 30000); const res = S1.ov.innerText;
      window.RTT_PUTT.close(); window.RTT_PUTT.open(puttHost());
      for (let t = 0; t < 100 && !document.querySelector('.pp-map [data-lv="1"]'); t++) await new Promise(r => setTimeout(r, 50));
      window.RTT_PUTT._level(19, 'main'); const deep = !!document.querySelector('.pp-sheet [data-in]') && !document.querySelector('.pp-sheet [data-walk]');
      document.querySelector('.pp-sheet [data-in]').click();
      const toAcct = !document.querySelector('.pt-ov') && S.overlay === 'account' && S.acctMode === 'signin'; S.overlay = null; render();
      localStorage.removeItem('bag_ppt_v1'); localStorage.removeItem('bag_ppt_v1@chk'); sbUser = { id:'chk' }; openPutt();
      return { pill, play1, won1, nextAsks, txt, walkBtn, notPlayed, tap, card, res, daily, deep, toAcct }; });
    await pg.waitForSelector('.pp-map [data-lv="1"]');
    claim(gst.play1, 'a guest plays hole 1 of the Tour, with no sign in asked');
    claim(/Sign in to collect your coins/.test(gst.won1) && !/\+\d+ coins/.test(gst.won1) && gst.nextAsks, `a guest who holes hole 1 sees no coin count, and Next hole asks them to sign in where they stand (${gst.nextAsks})`);
    claim(gst.notPlayed && /Sign in to play/.test(gst.txt) && !gst.walkBtn, `a guest's hole 2 asks them to sign in, with no walk on past it (${JSON.stringify(gst.txt.slice(0, 60))})`);
    claim(gst.tap !== 'trail' && gst.tap !== 'sheet', `story mode: a guest tapping hole 3 on the map stays on the map (${gst.tap})`);
    claim(gst.deep && gst.toAcct, `past the opening world the sheet offers no walk, and Sign in opens the sign in sheet (${gst.deep}, ${gst.toAcct})`);
    claim(gst.daily, `a guest can still play the Daily Hole (${gst.daily})`);
    claim(!gst.pill && !/\bcoins?\b|\+\d/i.test(gst.card) && /Sign in to collect your coins/.test(gst.res) && !/\+\d+ coins/.test(gst.res), `a guest sees no coin count: no wallet, the Daily card ${JSON.stringify(gst.card.slice(-30))}, the result says sign in`);
    { const tr = fs.readFileSync(new URL('./trail.js', import.meta.url), 'utf8');
      claim(/if \(!api\.guestCoins\) floatText\('\+' \+ COIN_V/.test(tr) && /if \(!api\.guestCoins\) floatText\('\+' \+ BRK_V/.test(tr) && /api\.guestCoins \? 'Sign in' : '\+' \+ coinsGot/.test(tr),
        'a guest\'s trail floats no +coins and its counter reads Sign in'); }
    // every world painted means every world revealed: a record that has walked through all thirty-two gates
    await pg.evaluate(() => { window.RTT_PUTT.close(); const K = 'bag_ppt_v1@chk', st = JSON.parse(localStorage.getItem(K)) || { v:2, tours:{} }; st.rv = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map(w => 'main:' + w); localStorage.setItem(K, JSON.stringify(st)); openPutt(); });
    await pg.waitForSelector('.pp-map [data-lv="1"]');
    // the map paints one world a frame (mapArt), about half a second each on a CI runner, so the wait grows with
    // the tour: 15 s ran out at World 25. This is only the ceiling; it returns the moment the last band is painted.
    await pg.waitForFunction(() => document.querySelectorAll('.pp-land').length === 32, null, { timeout:60000 }).catch(() => {});
    const land = await pg.evaluate(() => [...document.querySelectorAll('.pp-band')].map(b => { const c = b.querySelector('.pp-land'); if (!c) return null;
      const x = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const cols = new Set(); for (let i = 0; i < x.length; i += 4 * 37) cols.add(x[i] << 16 | x[i + 1] << 8 | x[i + 2]);
      return { cols:cols.size, exact:Math.abs(c.offsetWidth - c.width * 2) < 1 && Math.abs(c.offsetHeight - c.height * 2) < 1, covers:c.offsetWidth >= b.offsetWidth && c.offsetHeight >= b.offsetHeight }; }));
    // LEVEL 1 SITS CLEAR OF THE TABS AND THE WORLD CHIP. Scrolled to the bottom, the first badge and the
    // label under it must not touch either; a player sent a screenshot of level 1 under the tabs.
    const clash = await pg.evaluate(() => { const m = document.querySelector('.pp-map'); m.scrollTop = m.scrollHeight;
      const r = el => el.getBoundingClientRect(), b = r(document.querySelector('[data-lv="1"]')), lab = document.querySelector('[data-lv="1"] span'), lb = lab ? r(lab) : b;
      const bot = Math.max(b.bottom, lb.bottom), hits = ['.pp-tabs', '.pp-wchip'].filter(q => { const t = r(document.querySelector(q)); return t.height && bot > t.top && b.top < t.bottom && b.right > t.left && b.left < t.right; });
      return hits; });
    claim(clash.length === 0, 'scrolled to the bottom, level 1 clears the tabs and the world chip' + (clash.length ? ': under ' + clash.join(', ') : ''));
    claim(land.every(l => l && l.cols > 60 && l.exact && l.covers), `every world on the map is painted as a landscape of its own, at exactly 2x, covering its band (${land.map(l => l ? l.cols : 'none').join(', ')} colours)`);
    const rec = () => pg.evaluate(() => JSON.parse(localStorage.getItem('bag_ppt_v1@chk') || '{}'));
    // a putt at a power, straight at the cup unless an aim is given (a hole with something in the way is aced round it)
    const putt = async (pow, ang) => { await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P && P.state === 'aim' && (P.v3 || P.art); }, null, { timeout:60000 });
      await pg.evaluate(([p, a]) => { const P = window.RTT_PUTT._state().play; P.pow = p; P.aimAng = a != null ? a : Math.atan2(P.C.cup[1] - P.ball[1], P.C.cup[0] - P.ball[0]); }, [pow, ang == null ? null : ang]);
      await pg.keyboard.press('Space'); await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return !P || P.state !== 'roll'; }, null, { timeout:30000 }); };
    await pg.click('[data-lv="1"]');
    claim(await pg.evaluate(() => /Hole 1-1 · Par 3 · 3 strokes left/.test(document.querySelector('.pt-hd span').textContent)), 'a Tour hole says how many strokes are left');
    await putt(0.04);
    // EVERY PUTT IS SAVED: the hole in progress is in the record, and opening the game again lands back in it
    const mid = await rec(), cur = mid.cur || {};
    const back = await pg.evaluate(async () => { const b0 = window.RTT_PUTT._state().play.ball.slice(); window.RTT_PUTT.close(); window.RTT_PUTT.open(puttHost());
      const S2 = window.RTT_PUTT._state(), P = S2.play; return { screen:S2.screen, s:P && P.strokes, d:P ? Math.hypot(P.ball[0] - b0[0], P.ball[1] - b0[1]) : 99 }; });
    claim(cur.n === 1 && cur.s === 1 && ((mid.tours.main.tries || {})[1] === 1) && back.screen === 'play' && back.s === 1 && back.d < 0.01,
      `every putt is saved, an attempt is counted, and reopening resumes the hole with the ball where it lay (cur ${JSON.stringify(cur)}, back ${JSON.stringify(back)})`);
    for (let k = 0; k < 2; k++) await putt(0.04);
    await pg.waitForSelector('.pp-pop');
    claim(!(await rec()).cur, 'a finished hole leaves nothing to resume');
    { const r0 = await rec(); claim(/Over par/.test(await pg.textContent('.pp-pop')) && r0.lives === 8 && (r0.back || []).length === 1 && Math.abs(r0.back[0] - Date.now() - 24 * 3600e3) < 120e3, `over par ends the hole the moment par strokes are gone, and takes one of nine lives, back in 24 hours (${r0.lives} left)`); }
    { const hs = await pg.evaluate(() => [...document.querySelectorAll('.pp-pop .pp-lives .pp-h')].map(h => h.getAttribute('title')));
      claim(hs.length === 3 && hs[0] === '3 of 3' && hs[1] === '3 of 3' && hs[2] === '2 of 3', `nine lives are three hearts of three, the last heart emptying from the top (${hs.join(', ')})`); }
    await pg.click('.pp-pop [data-a="again"]');
    const [pw, pa] = await pg.evaluate(() => { const P = window.RTT_PUTT._state().play, C = P.C, a0 = Math.atan2(C.cup[1] - P.ball[1], C.cup[0] - P.ball[0]);
      for (let da = 0; da <= 0.6; da += 0.004) for (const a of [a0 + da, a0 - da]) for (let p = 0.1; p < 1; p += 0.005){ const v = window.RTT_PUTT.speedFor(C, p * 42); if (window.RTT_PUTT.simulate(C, P.ball[0], P.ball[1], Math.cos(a) * v, Math.sin(a) * v, 0).holed) return [window.RTT_PUTT._pull(p * 42).share, a]; } return [null, null]; });
    claim(pw != null, 'the first hole can be aced');
    await putt(pw, pa); await pg.waitForSelector('.pp-pop');
    const r1 = await rec();
    const pop1 = await pg.textContent('.pp-pop');
    const t1 = (r1.tours || {}).main || {};
    claim(r1.v === 2 && /HOLE IN ONE/.test(pop1) && t1.lv === 2 && t1.ace && t1.ace[1] && r1.lives === 8, 'under par beats the hole, opens the next, and an ace is marked gold (in the main tour\'s own record)');
    await pg.click('.pp-pop [data-a="again"]');
    await putt(pw, pa); await pg.waitForSelector('.pp-pop');
    claim(/Coins land the first time only/.test(await pg.textContent('.pp-pop')), 'a replay pays nothing');
    // two more over pars, with the record down to its last two lives: the last one goes, every lost life is on its
    // own clock, and the sheet shows the next one back, sells nothing for coins or money, and offers the Tour Pass
    await pg.evaluate(() => { const k = 'bag_ppt_v1@chk', a = JSON.parse(localStorage.getItem(k)); a.lives = 2; a.back = Array.from({ length:7 }, () => Date.now() + 3 * 3600e3); a.lt = Date.now(); localStorage.setItem(k, JSON.stringify(a)); });
    await pg.click('.pp-pop [data-a="next"]'); await pg.waitForFunction(() => { const S = window.RTT_PUTT._state(); return S.screen === 'play' || window.RTT_PUTT._trail(); }, null, { timeout:60000 }); if (await pg.$('.pp-trail [data-skip]')) await pg.click('.pp-trail [data-skip]'); if (await pg.$('.pp-skipw [data-skip]')) await pg.click('.pp-skipw [data-skip]');
    // paid lives are offered every time a life goes, and the hearts open the Lives sheet (the owner, 2026-10-17).
    // PUTT_SHOTS=<dir> saves a picture of each, for a person to look at.
    const livesOn0 = /^var PUTT_LIVES_ENABLED = true;$/m.test(fs.readFileSync(new URL('./putt.js', import.meta.url), 'utf8'));
    for (let t = 0; t < 2; t++){ for (let k = 0; k < 3; k++) await putt(0.03); await pg.waitForSelector('.pp-pop');
      if (t === 0){
        const ob = await pg.$$eval('.pp-pop [data-buy]', (bs) => bs.map((b) => b.getAttribute('data-buy')));
        claim(livesOn0 ? ob.join() === 'nine,three' : ob.length === 0, `over par: the paid lives are offered when a life goes, nine first (${ob.join() || 'none'})`);
        if (process.env.PUTT_SHOTS) await pg.screenshot({ path: process.env.PUTT_SHOTS + '/over-par.png' });
        await pg.click('.pt-ov .pp-hearts'); const ls = await pg.waitForSelector('.pp-livesh', { timeout:5000 }).catch(() => null);
        const lb = ls ? await pg.$$eval('.pp-livesh [data-buy]', (bs) => bs.map((b) => b.getAttribute('data-buy'))) : [];
        claim(!!ls && (livesOn0 ? lb.join() === 'nine,three' : lb.length === 0), `the hearts open the Lives sheet, with the paid lives (${ls ? lb.join() || 'none' : 'no sheet'})`);
        if (process.env.PUTT_SHOTS && ls) await pg.screenshot({ path: process.env.PUTT_SHOTS + '/lives-sheet.png' });
        if (ls) await pg.click('.pp-livesh [data-n]');
        // lives bought over the max are full hearts and a red +N, never more hearts than the max holds. Only an
        // account's lives (the server's, lsrv) go over: a device's own record is redone from its clocks.
        const was = await pg.evaluate(() => { const k = 'bag_ppt_v1@chk', a = JSON.parse(localStorage.getItem(k)), w = { lives: a.lives, lsrv: a.lsrv, back: a.back }; a.lives = window.RTT_PUTT.LIVES_MAX() + 5; a.back = []; a.lsrv = true; localStorage.setItem(k, JSON.stringify(a)); return w; });
        await pg.click('.pt-ov .pp-hearts'); await pg.waitForSelector('.pp-livesh');
        const ov5 = await pg.evaluate(() => ({ more: (document.querySelector('.pp-livesh .pp-hmore') || {}).textContent, hearts: document.querySelectorAll('.pp-livesh .pp-lives .pp-h').length,
          full: document.querySelectorAll('.pp-livesh .pp-lives .pp-h.on').length, max: window.RTT_PUTT.LIVES_MAX() }));
        claim(ov5.more === '+5' && ov5.hearts === ov5.max / 3 && ov5.full === ov5.hearts, `five over the max: full hearts and a red +5 (${JSON.stringify(ov5)})`);
        if (process.env.PUTT_SHOTS) await pg.screenshot({ path: process.env.PUTT_SHOTS + '/over-max.png' });
        await pg.click('.pp-livesh [data-n]');
        await pg.evaluate((w) => { const k = 'bag_ppt_v1@chk', a = JSON.parse(localStorage.getItem(k)); a.lives = w.lives; a.back = w.back; if (w.lsrv) a.lsrv = w.lsrv; else delete a.lsrv; localStorage.setItem(k, JSON.stringify(a)); }, was);
      }
      await pg.click('.pp-pop [data-a="again"]'); }
    await pg.waitForSelector('.pp-sheet');
    const r2 = await rec();
    // the only money on the sheet is the paid lives (the owner, 2026-10-17): nine then three, at LIVES_BUY's prices,
    // and only while PUTT_LIVES_ENABLED is on. Everything else on it is still free: no coin price, no other price.
    { const tx = await pg.textContent('.pp-sheet'), last = Math.max.apply(null, r2.back || [0]);
      const buys = await pg.$$eval('.pp-sheet [data-buy]', (bs) => bs.map((b) => b.textContent));
      const livesOn = /^var PUTT_LIVES_ENABLED = true;$/m.test(fs.readFileSync(new URL('./putt.js', import.meta.url), 'utf8'));
      const want = livesOn ? await pg.evaluate(() => (window.RTT_PUTT.LIVES_BUY || []).map((p) => window.RTT_PUTT.buyLabel(p))) : [];
      const rest = buys.reduce((t, b) => t.replace(b, ''), tx);
      claim(r2.lives === 0 && (r2.back || []).length === 9 && Math.abs(last - Date.now() - 24 * 3600e3) < 120e3 && Math.abs(r2.refillAt - Date.now() - 3 * 3600e3) < 120e3
        && /Next life in/.test(tx) && !/\$|coin/i.test(rest) && !!(await pg.$('.pp-sheet [data-pass]')),
        `out of lives: each life on its own clock, the next one back shown, no price in coins or money but the paid lives, and the Tour Pass on offer (${(r2.back || []).length} clocks)`);
      claim(buys.length === want.length && (!livesOn || want.length === 2) && buys.every((b, i) => b.indexOf(want[i]) === 0),
        `out of lives: the paid lives, when on, are nine then three at the catalog's prices (${buys.map((b) => b.split('·')[1]).join(', ') || 'off'})`); }
    await pg.click('.pp-sheet [data-free]'); await pg.waitForSelector('.pp-map');
    claim((await rec()).lives === 9, 'a tester can refill for free');
    // EVERYBODY CAN WALK HALLOWS NIGHT, AND PLAYING IT IS THE PASS'S: without a pass the Members tab opens the
    // Members world (here, the map: this section runs map first), and walking up to a hole opens a sheet that
    // sells nothing for coins and sends the player to the free tour
    await pg.click('.pp-tabs [data-tab="members"]'); await pg.waitForSelector('.pp-mem .pp-map [data-lv="1"]');
    claim(await pg.evaluate(() => document.querySelectorAll('.pp-lv').length === 9 && document.querySelectorAll('.pp-lv.sig').length === 1 && document.querySelectorAll('.pp-cloudo').length === window.RTT_PUTT.TOURS.members.worlds.length - 1 && !/Harvest Moon|Monster Castle|The Frosty Hollow/.test(document.querySelector('.pp-map').innerText)), 'without a pass the Members tab still shows Hallows Night: its nine holes and their signature hole, and every later world under cloud, unnamed');
    await pg.click('.pp-mem .pp-map [data-lv="1"]'); await pg.waitForSelector('.pp-memsh');
    const ms = await pg.textContent('.pp-memsh');
    claim(/Members only/.test(await pg.evaluate(() => JSON.stringify(window.RTT_PUTT.PAY.members))) && /Get Tour Pass/.test(ms) && !/\d+ coins? to (buy|unlock)/i.test(ms) && /Putt Putt Tour is free/.test(ms) && !!(await pg.$('.pp-memsh [data-main]')) && await pg.evaluate(() => window.RTT_PUTT._state().screen !== 'play'), 'a hole on Hallows Night without a pass opens a sheet about the Tour Pass that also offers the free tour, and the hole does not start');
    await pg.click('.pp-memsh [data-main]'); await pg.waitForSelector('.pp-map [data-lv="90"]');
    await pg.keyboard.press('Escape'); await pg.keyboard.press('Escape');
    claim(await pg.evaluate(() => !document.querySelector('.pt-ov') && document.body.style.overflow !== 'hidden'), 'Escape twice closes it and gives the page its scroll back');
    // ---- THE 3D HOLE (hole3d.js, land.js): every themed hole, its picture and its projection
    const v3 = await pg.evaluate(() => { const P = window.RTT_PUTT, D3 = window.RTT_PUTT_3D, out = { n:0, magenta:[], off:[], ms:[], land:[], sliceDiff:null };
      if (!D3) return null;
      const ramp = h => window.PXHD.ramp(h);
      const all = []; for (const th of P.CAL_THEMES) P.themedCourse(th).forEach((d, i) => all.push([th, d, i]));
      for (const tid of ['main', 'members']) for (let n = 1; n <= P.TOURS[tid].levels.length; n++) all.push([tid + n, P.tourDesc(n, null, tid), 0]);
      all.forEach(([th, d, i]) => {
        const C = P.buildFrom(d), t0 = performance.now(), R = D3.render(C, { aspect:2 }); out.ms.push(performance.now() - t0); out.n++;
        const cx = R.cv.getContext('2d'), W = R.cv.width, H = R.cv.height, px = cx.getImageData(0, 0, W, H).data;
        let mg = 0; for (let k = 0; k < px.length; k += 4) if (px[k] === 255 && px[k + 1] === 0 && px[k + 2] === 255) mg++;
        if (mg) out.magenta.push(th + ' ' + (i + 1) + ': ' + mg);
        // a point on open carpet, projected, lands on carpet in the picture
        const ok = new Set(ramp(C.T.carpet).concat(ramp(C.T.carpet2)).concat(C.T.brick ? ramp(C.T.brick) : [])),   // Oz's carpet is brick: its mortar is carpet too
          hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
        const clear = (x, y) => (C.bumpers || []).every(u => Math.hypot(u.x - x, u.y - y) > u.r + 1.4) && (C.blocks || []).every(r => x < r.x0 - 1.2 || x > r.x1 + 1.2 || y < r.y0 - 3 - Math.max(0, -R.zAt(x, y)) * 1.4 || y > r.y1 + 3)
          && (C.movers || []).every(m => m.k !== 'spin' || Math.hypot(m.x - x, m.y - y) > m.len + 1) && (C.portals || []).every(p => Math.hypot(p.ax - x, p.ay - y) > 2 && Math.hypot(p.bx - x, p.by - y) > 2.5)
          && (!C.mill || (Math.hypot(C.mill.x - x, C.mill.y - y) > 7 && !(Math.abs(C.mill.x - x) < 3 && y < C.mill.y && y > C.mill.y - 11)))
          // a ramp's lip and kicker stand up off the carpet, a loop stands over its chute, and a river is drawn
          // with its banks: what is behind them in the picture is the set piece, not carpet
          && (C.ramps || []).every(R => { const u = (x - R.x) * R.dx + (y - R.y) * R.dy, v = -(x - R.x) * R.dy + (y - R.y) * R.dx; return u < -(R.len || 1.8) - 2.5 || u > 1 || Math.abs(v) > R.w / 2 + 1; })
          && (C.loops || []).every(L => Math.hypot(L.x - x, L.y - y) > L.r + 3)
          && (C.rivers || []).every(rv => (rv.pts || rv.path || []).every((q, k, A) => { if (!k) return true; const a = A[k - 1], dx = q[0] - a[0], dy = q[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) > (rv.w || 1.8) / 2 + 1.6; }));   // the tower stands 7 ft tall, so it covers the carpet behind it in the picture
        let tried = 0, bad = 0; globalThis.__badAt = null;
        for (let y = C.bounds[1]; y < C.bounds[3]; y += 1.7) for (let x = C.bounds[0]; x < C.bounds[2]; x += 1.3){
          if (C.mats.at(x, y) !== P.M.GREEN || !clear(x, y)) continue; let edge = false; for (const [dx, dy] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0, -1.4]]) if (C.mats.at(x + dx, y + dy) !== P.M.GREEN) edge = true; if (edge) continue;
          // the far rail stands on the plinth, so its front face covers a little more of the strip in front of it
          // the near rail stands between the camera and the strip just behind it, and a belt is drawn as a belt
          // and a sunken room's near wall is taller by the drop, so it hides more
          const drop = Math.max(0, -R.zAt(x, y)); if (C.mats.at(x, y + 2.2) !== P.M.GREEN || C.mats.at(x, y + 2.2 + drop * 1.4) !== P.M.GREEN || (C.belts || []).some(z => x > z.x0 - 0.9 && x < z.x1 + 0.9 && y > z.y0 - 0.9 && y < z.y1 + 0.9)) continue;
          const q = R.pr(x, y, R.zAt(x, y)), i2 = (Math.floor(q[1]) * W + Math.floor(q[0])) * 4; tried++; if (!ok.has(hex(px[i2], px[i2 + 1], px[i2 + 2]))){ bad++; (globalThis.__badAt = globalThis.__badAt || []).push(x.toFixed(1) + ',' + y.toFixed(1)); } }
        if (!tried || bad > tried * 0.04) out.off.push(th + ' ' + (i + 1) + ': ' + bad + ' of ' + tried + (globalThis.__badAt ? ' at ' + globalThis.__badAt.join(' ') : ''));
        // the land round it is built, not bare: a good share of the picture outside the course is something other than the plain ground
        if (i === 0) out.land.push(th);
      });
      // the same hole, rendered a few milliseconds at a time, is the same picture
      const C = P.buildFrom(P.themedCourse('haunted')[3]), a = D3.render(C, { aspect:2 }), step = D3.slices(P.buildFrom(P.themedCourse('haunted')[3]), { aspect:2 });
      let r = null, n = 0; while (!(r = step(2))) n++;
      const A = a.cv.getContext('2d').getImageData(0, 0, a.cv.width, a.cv.height).data, Bv = r.cv.getContext('2d').getImageData(0, 0, r.cv.width, r.cv.height).data;
      let diff = a.cv.width === r.cv.width && a.cv.height === r.cv.height ? 0 : -1; if (!diff) for (let k = 0; k < A.length; k++) if (A[k] !== Bv[k]) diff++;
      out.sliceDiff = diff; out.slices = n;
      // the console look (on by default) is the same picture sliced or in one go, and costs little more
      { const fa = D3.render(P.buildFrom(P.themedCourse('haunted')[3]), { aspect:2, fx:true }), fs = D3.slices(P.buildFrom(P.themedCourse('haunted')[3]), { aspect:2, fx:true }); let fr = null; while (!(fr = fs(2))); 
        const FA = fa.cv.getContext('2d').getImageData(0, 0, fa.cv.width, fa.cv.height).data, FB = fr.cv.getContext('2d').getImageData(0, 0, fr.cv.width, fr.cv.height).data;
        let fd = fa.cv.width === fr.cv.width && fa.cv.height === fr.cv.height ? 0 : -1; if (!fd) for (let k = 0; k < FA.length; k++) if (FA[k] !== FB[k]) fd++;
        out.fxDiff = fd; out.fxSky = !!(fa.sky && fa.bg); const fms = [];
        for (let n2 = 1; n2 <= 576; n2 += 18){ const t1 = performance.now(); D3.render(P.buildFrom(P.tourDesc(n2, null, 'main')), { aspect:2, fx:true }); fms.push(performance.now() - t1); }
        fms.sort((x, y) => x - y); out.fxMed = Math.round(fms[fms.length >> 1]); }
      out.ms.sort((x, y) => x - y); out.med = Math.round(out.ms[out.ms.length >> 1]); out.max = Math.round(out.ms[out.ms.length - 1]);
      return out; });
    claim(!!v3, 'the 3D hole module loaded');
    if (v3){
      claim(v3.n === 72 + 576 + 36 && v3.magenta.length === 0, `all ${v3.n} themed and Tour holes draw in 3D with no unknown material` + (v3.magenta.length ? ': ' + v3.magenta.slice(0, 4).join('; ') : ''));
      claim(v3.off.length === 0, 'the projection puts open carpet on carpet in every picture, so the ball rolls on what is drawn' + (v3.off.length ? ': ' + v3.off.slice(0, 4).join('; ') : ''));
      claim(v3.sliceDiff === 0 && v3.slices > 20, `rendered a little at a time (${v3.slices} steps) it is the same picture, pixel for pixel` + (v3.sliceDiff ? ': ' + v3.sliceDiff + ' differ' : ''));
      claim(v3.med < 600, `a hole renders in ${v3.med}ms at the median (${v3.max}ms the slowest), on this machine`);
      claim(v3.fxDiff === 0 && v3.fxSky, 'the console look is the same picture sliced or in one go, and hands back its sky and stage colour' + (v3.fxDiff ? ': ' + v3.fxDiff + ' differ' : ''));
      claim(v3.fxMed < 900, `with the console look a Tour hole renders in ${v3.fxMed}ms at the median, on this machine`);
    }
    // a hole in 3D, through the game; and a render that throws draws the hole flat rather than nothing
    // hole 23 is past this record's frontier: an account on PUTT_ALL_ACCESS opens it (story mode refuses it to anybody else)
    await pg.evaluate(() => { if (!document.querySelector('.pt-ov')) openPutt(); const u0 = sbUsername; sbUsername = 'RunnyJ'; window.RTT_PUTT._level(23); sbUsername = u0; });
    await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P && (P.v3 || P.art); }, null, { timeout:60000 });
    claim(await pg.evaluate(() => !!window.RTT_PUTT._state().play.v3), 'a Tour hole plays in 3D');
    await pg.setViewportSize({ width:1280, height:760 }); await pg.waitForTimeout(2600);
    const land3 = await pg.evaluate(() => { const S = window.RTT_PUTT._state(), c = S.play.camNow || {}; return { wide:S.cv.width > S.cv.height, follow:!!c.follow }; });
    claim(land3.wide && !land3.follow, `a landscape screen keeps the whole hole in view (${JSON.stringify(land3)})`);
    // the top right says what each star costs, and every row is true by the stars rule itself
    const tgt = await pg.evaluate(() => { const T = window.RTT_PUTT, S = T._state(), L = T.tourOf('main').levels[S.round.lv - 1], par = S.play.C.par;
      const rows = [...document.querySelectorAll('.pt-stars div')].map(d => [d.querySelector('i').textContent.length, +d.querySelector('b').textContent]);
      return { par, rows, ok:rows.length >= 2 && rows.every(r => T.starsOf(r[1], par, L.three) === r[0]) && rows[rows.length - 1][1] === par && rows[0][0] === 3 }; });
    claim(tgt.ok, `a Tour hole shows the strokes each star costs, and each row matches the stars rule (${JSON.stringify(tgt)})`);
    await pg.setViewportSize({ width:390, height:844 }); await pg.waitForTimeout(300);
    await pg.evaluate(() => { const D3 = window.RTT_PUTT_3D; window.__keep = D3.render; D3.render = () => { throw new Error('probe'); }; window.RTT_PUTT._state().v3c = {}; window.RTT_PUTT._state().v3job = null; const u0 = sbUsername; sbUsername = 'RunnyJ'; window.RTT_PUTT._level(34); sbUsername = u0; });
    await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P && (P.v3 || P.art); }, null, { timeout:60000 });
    claim(await pg.evaluate(() => { const P = window.RTT_PUTT._state().play; return !P.v3 && !!P.art; }), 'a 3D render that throws falls back to the flat hole');
    await pg.evaluate(() => { window.RTT_PUTT_3D.render = window.__keep; });
    /* ACHIEVEMENTS IN THE TROPHY ROOM. Putt Putt hands the page its own list, built from its worlds, so a new world
       brings its set with it; they are read off the record, so a player has what they already did; the Rep ranks sit
       on fixed points, so adding achievements never drops anybody a rank; G.O.A.T. is the Pro Tour's own; and the
       tour keeps growing, so nothing says "every world" (owner, 2026-10-15). */
    const ac = await pg.evaluate(() => { const T = window.RTT_PUTT, r = {}, keepU = sbUser, keepN = sbUsername, keepOn = puttOn;
      sbUser = { id:'achk' }; sbUsername = 'achk'; puttOn = () => true;
      r.tiers = REP_TIERS.map(t => t.at).join(',');
      const best = {}, ace = {}; for (let n = 1; n <= 18; n++) best[n] = 1; ace[1] = 1;
      localStorage.setItem(acctKey('bag_ppt_v1'), JSON.stringify({ v:2, tours:{ main:{ lv:19, best, ace, paid:{}, wpaid:{} } } }));
      const fresh = evaluateAch().map(a => a.id), defs = T.achDefs(), worlds = Math.ceil(T.summary(puttHost()).levels / 18);
      r.perWorld = defs.filter(d => /^pp_wc_/.test(d.id)).length === worlds && defs.filter(d => /^pp_wp_/.test(d.id)).length === worlds;
      r.retro = ['pp_holes_10', 'pp_worlds_1', 'pp_perfect_1', 'pp_aces_1', 'pp_wc_clubhouse', 'pp_wp_clubhouse'].every(id => fresh.indexOf(id) >= 0);
      r.notYet = fresh.indexOf('pp_wc_school') < 0 && fresh.indexOf('pp_holes_25') < 0;
      r.inRoom = ACH.filter(a => a.pp).length === defs.length + ACH_TWO_TOURS.length && ACH_BY_CAT.some(c => c.cat === 'Putt Putt Worlds');
      r.goat = ACH_TOUR_TOTAL === ACH.filter(a => !a.pp).length && achTourCount() <= ACH_TOUR_TOTAL;
      r.words = ACH.filter(a => a.pp && (/every world|all (the )?worlds/i.test(a.name + ' ' + a.desc) || [...a.name + a.desc].some(c => c.charCodeAt(0) === 8211 || c.charCodeAt(0) === 8212))).map(a => a.id);   // the two dashes, by code
      localStorage.removeItem(acctKey('bag_ach')); localStorage.removeItem(acctKey('bag_ppt_v1')); sbUser = keepU; sbUsername = keepN; puttOn = keepOn;
      return r; });
    claim(ac.tiers === '0,391,978,1760,2737,3910,5279,6843,8602,10557,12903,15640,18377,21505,24633,28152,31671,35190,37732', `the Tour Rep ranks sit on fixed points, where they were before Putt Putt's achievements (${ac.tiers})`);
    claim(ac.perWorld && ac.inRoom, 'each Putt Putt world brings its own achievements, and they and the Two Tours ones are in the Trophy Room');
    claim(ac.retro && ac.notYet, 'Putt Putt achievements are read off the record: a cleared, perfect world unlocks its own at once, and only those');
    claim(ac.goat, 'G.O.A.T. counts the Pro Tour achievements alone, so a new Putt Putt world never moves it');
    claim(ac.words.length === 0, 'no Putt Putt achievement says "every world" or carries a dash' + (ac.words.length ? ': ' + ac.words.join(', ') : ''));
    /* ONE PROGRESSION. With Putt Putt the day's quests carry its Daily Hole and the week's challenges a Putt Putt slot,
       and what is played here feeds them and the one play streak; without it nothing changes. A guest's coins are held
       on the browser and paid once at sign-in, not dropped. */
    const pg2 = await pg.evaluate(() => { const r = {}, keepU = sbUser, keepN = sbUsername, keepOn = puttOn;
      try{ localStorage.removeItem('bag_coins_held'); }catch(e){}
      sbUser = null; puttOn = () => true; const H = puttHost(); H.coins(60, 'chk'); r.held = heldGuestCoins();
      sbUser = { id:'pchk' }; sbUsername = 'pchk'; const b0 = coinBalance(); flushHeldCoins(); r.gain = coinBalance() - b0; r.once = flushHeldCoins() === 0 && heldGuestCoins() === 0;
      r.quest = dailyQuestDefs().some(d => d.k === 'putt'); const pp = weeklySet().filter(c => c.mode === 'putt'); r.slot = pp.length === 1 && weeklySet().length === 4;
      H.quest(pp[0].metric, pp[0].target); r.week = !!weekChal().done[pp[0].id]; H.questDaily(); r.dq = !!dailyQuests().putt;
      H.dayPlayed(); r.streak = (LS.get(acctKey('bag_streak'), {}) || {}).last === todayKey();
      puttOn = () => false; r.off = dailyQuestDefs().length === 4 && weeklySet().length === 4;
      sbUser = keepU; sbUsername = keepN; puttOn = keepOn; return r; });
    claim(pg2.held === 60 && pg2.gain === 60 && pg2.once, `a guest's Putt Putt coins are held and paid once at sign-in (${JSON.stringify(pg2)})`);
    claim(pg2.quest && pg2.slot && pg2.week && pg2.dq && pg2.streak, 'with Putt Putt the daily quests carry its Daily Hole, the week\'s fourth challenge is Putt Putt\'s (still four, the same payouts), and both count, as does the play streak');
    claim(pg2.off, 'without Putt Putt the daily quests and weekly challenges are as they were');
    /* THE DAILY HOLE BOARD (148_putt_daily_board.sql). A round played on its day posts once with the golfer's look,
       a late one never does, the card draws the day's rows with the player's own marked, and a server without the
       board yet says so instead of breaking. */
    const db = await pg.evaluate(async () => { const keepSb = sb, keepU = sbUser, keepOn = puttOn, calls = []; let mode = 'rows';
      sb = { rpc:(fn, args) => { calls.push([fn, args]); if (mode === 'down') return Promise.resolve({ error:{ message:'no such function' } });
        // the post takes a moment to land, as a real one does: the board must not be read before it has
        if (fn === 'putt_daily_submit') return new Promise(res => setTimeout(() => { calls.push(['posted']); res({ data:true }); }, 120));
        if (fn === 'putt_tour_board') return Promise.resolve({ data:[{ rank:1, username:'far', stars:120, stars_max:756, lv:50, levels:252, world:'Candy Works', look:null, card:{ v:1, lv:50, levels:252, world:'Candy Works', stars:120, starsMax:756, holes:49, aces:1, worlds:2, worldsN:14, daily:9, streak:3, built:0, builtN:3 }, board_days:9, mine:false, players:1 }] });
        return Promise.resolve({ data: fn === 'putt_daily_board' ? [{ rank:1, username:'one', strokes:1, par:3, ms:5000, look:null, mine:false, players:2 }, { rank:2, username:'me', strokes:2, par:3, ms:9000, look:null, mine:true, players:2 }] : true }); } };
      sbUser = { id:'dchk' }; puttOn = () => true; const T = window.RTT_PUTT, S = T._state(), k = String(todayKey()), day = /^\d{8}$/.test(k) ? k.slice(0, 4) + '-' + k.slice(4, 6) + '-' + k.slice(6, 8) : k;
      const clear = () => Object.keys(localStorage).filter(x => x.indexOf('bag_ppt_v1') === 0).forEach(k0 => { const s0 = JSON.parse(localStorage.getItem(k0)); s0.daily = {}; localStorage.setItem(k0, JSON.stringify(s0)); });
      const r = {}; clear(); S.round = { mode:'pdaily', day:day }; T._dailyFinish(2, 3, 9000); await new Promise(x => setTimeout(x, 300));
      const sub = calls.filter(c => c[0] === 'putt_daily_submit'); r.posted = sub.length === 1 && sub[0][1].p_day === day && sub[0][1].p_strokes === 2 && !!sub[0][1].p_look;
      r.rows = S.ov.querySelectorAll('.pp-drow').length === 2 && !!S.ov.querySelector('.pp-drow.me');
      const ix = n => calls.findIndex(c => c[0] === n); r.after = ix('posted') >= 0 && ix('putt_daily_board') > ix('posted');
      // THE NEXT TOUR HOLE (the owner, 2026-11-05): the Daily's card points at the player's next Tour hole and its reward
      const nx = T.summary(puttHost()).next, card = S.ov.querySelector('[data-next]');
      const ct = card ? card.textContent : '';
      r.next = !!nx && (nx.done ? !card : !!card && !!card.querySelector('[data-nxgo]') && (nx.gate ? /Opens at \d+ ★/.test(ct)
        : (card.querySelector('.pp-nxt b') || {}).textContent === 'Hole ' + nx.n && (!nx.reward || ct.indexOf(nx.reward) >= 0)));
      // the second tab ranks the Tour by stars, and its rows open the card they were ranked from without asking again
      S.ov.querySelector('[data-bt="tour"]').click(); await new Promise(x => setTimeout(x, 120));
      const tr = S.ov.querySelectorAll('[data-rows] .pp-drow'); r.tour = tr.length === 1 && /★ 120 · Hole 50/.test(tr[0].textContent) && calls.some(c => c[0] === 'putt_tour_board');
      const asked = calls.filter(c => c[0] === 'putt_player_card').length; tr[0].click(); await new Promise(x => setTimeout(x, 60));
      const pc = S.ov.querySelector('.pp-pcsh'); r.tourCard = !!pc && /Level 50 of 252/.test(pc.textContent) && /on the Tour stars board/.test(pc.textContent) && calls.filter(c => c[0] === 'putt_player_card').length === asked;
      if (pc) pc.remove(); S.ov.querySelector('[data-bt="day"]').click(); await new Promise(x => setTimeout(x, 60));
      // and clearing a Tour hole ticks the Tour's daily quest
      puttHost().questDaily('tour'); r.quest = dailyQuestDefs().some(d => d.k === 'putttour') && !!dailyQuests().putttour;
      clear(); calls.length = 0; const y = new Date(Date.parse(day + 'T12:00:00Z') - 86400000).toISOString().slice(0, 10); S.round = { mode:'pdaily', day:y }; T._dailyFinish(2, 3, 9000); await new Promise(x => setTimeout(x, 300));
      r.lateQuiet = !calls.some(c => c[0] === 'putt_daily_submit');
      clear(); mode = 'down'; S.round = { mode:'pdaily', day:day }; T._dailyFinish(2, 3, 9000); await new Promise(x => setTimeout(x, 300));
      r.down = /on its way/.test((S.ov.querySelector('[data-rows]') || {}).textContent || '');
      clear(); sb = keepSb; sbUser = keepU; puttOn = keepOn; return r; });
    claim(db.posted && db.rows, `a Daily Hole played on its day posts to the board once, with the golfer's look, and the card shows the day's rows (${JSON.stringify(db)})`);
    claim(db.after, 'the board is read once the round has landed, so the player is on it (it was read alongside the post and said nobody had posted)');
    claim(db.next, 'the Daily card points at the next Tour hole, with what it pays, the reward ahead and a button into it');
    claim(db.tour && db.tourCard, 'the Tour stars tab ranks the Tour by stars, and a row opens the card it was ranked from without asking the server again');
    claim(db.quest, 'clearing a Tour hole ticks the daily quest "Clear a Putt Putt Tour hole"');
    claim(db.lateQuiet, 'a Daily Hole played late from the calendar never posts');
    claim(db.down, 'a server without the board yet says it is on its way, and nothing breaks');
    // THE LOCKED GATE IS PART OF ITS FENCE: built to the gap and drawn at the land's size on a smoothed walk (it once stood at half)
    await pg.evaluate(async () => { window.RTT_PUTT.close(); openPutt(); await new Promise(r => setTimeout(r, 300)); window.RTT_PUTT._walkTo(65); });
    await pg.waitForFunction(() => window.RTT_PUTT._trail && window.RTT_PUTT._trail() && window.RTT_PUTT._trail().plan(), null, { timeout:120000 });
    const lk = await pg.evaluate(() => window.RTT_PUTT._trail().lockFt());
    claim(!!lk && Math.abs(lk.ft / lk.box - 1) < 0.2, `the locked gate is drawn at its real size, as wide as its fence's gap (${JSON.stringify(lk)})`);
    await pg.evaluate(() => { window.RTT_PUTT.close(); });
    // the celebration: a putt that drops is a cheer before the card, an ace a longer one, and the stock ball is white
    await pg.evaluate(() => { if (!document.querySelector('.pt-ov')) openPutt(); window.RTT_PUTT._level(1); });
    await pg.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P && P.state === 'aim'; }, null, { timeout:120000 });
    // hole 1's recorded ace, read from routes.json, so a change to the hole (a slope) never leaves this waiting on a miss
    const ace1 = JSON.parse(fs.readFileSync(new URL('./routes.json', import.meta.url), 'utf8'))['main:1'][0];
    const ch = await pg.evaluate(a1 => new Promise(res => { const S = window.RTT_PUTT._state(); window.RTT_PUTT._putt(a1[0], a1[1]); let c0 = null, saw = false;
      const tick = () => { const st = S.play && S.play.state; if (st === 'cheer'){ saw = true; if (c0 == null) c0 = performance.now(); }
        if (c0 != null && (S.screen !== 'play' || st === 'done')) return res({ saw, ms:Math.round(performance.now() - c0), sunk:!!S.play.sunk }); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }), ace1);
    claim(ch.saw && ch.ms >= 1800 && ch.ms < 4000, `a hole in one is celebrated for about two seconds before the card (${JSON.stringify(ch)})`);
    claim(ch.sunk === true, 'a ball that dropped stays gone: it is never drawn back on the cup behind the card');
    /* THE CLUBHOUSE'S TRICK SHOT ROOM IN A REAL ROOM (gymkinds/trickshot.js, input 'own'): on a phone, walked into from
       the trail into hole 9, nothing covers the board; the recorded route, putted in the room, knocks the bottles down in
       order and drops, the vault opens, and no life is spent; Undo takes a putt back; Restart sets it up again; and out
       of strokes lights Restart, again with no life spent. */
    { const cx = await b.newContext({ viewport:{ width:390, height:844 }, hasTouch:true, isMobile:true, deviceScaleFactor:2 }), p2 = await cx.newPage();
      p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
      await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
      await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_GYMS && window.RTT_GYMKIND_TRICKSHOT && typeof puttOn === 'function' && document.readyState === 'complete', null, { timeout:60000 });
      const ts = await p2.evaluate(async () => { const out = {}, sleep = ms => new Promise(r => setTimeout(r, ms)), GL = window.RTT_PUTT_GYMS, KT = window.RTT_GYMKIND_TRICKSHOT, K = 'bag_ppt_v1@ts', best = {};
        for (let n = 1; n <= 576; n++) best[n] = 3;
        localStorage.setItem(K, JSON.stringify({ v:2, lives:9, met:['clubhouse', 'temple', 'pirate', 'canyon', 'volcano', 'dino', 'sky', 'neon', 'school', 'iceage', 'candy', 'moon', 'mars', 'saturn', 'crystara', 'jellara', 'oz', 'cyclops', 'medusa', 'underworld', 'olympus', 'wonderland', 'lookingglass', 'beanstalk', 'mississippi', 'lochness', 'himalayas', 'pacific', 'bigtop', 'london', 'notredame', 'treasure'], tours:{ main:{ lv:504, best, ace:{}, paid:{}, wpaid:{} } } }));
        window.RTT_PUTT_MAPFIRST = true; sbUser = { id:'ts' }; sbUsername = 'SlimeyB3'; passTester = () => false; openPutt(); await sleep(400);
        const h = window.RTT_PUTT._state().host, hc = h.coins, hp = h.pack; h.coins = () => {}; h.pack = () => 1;
        const G = GL.byId('clubhouse1'); let f = 0; for (let i = 1; i < 576 && !f; i++) if (window.RTT_PUTT._trailPlan(i).spec.gym === G.id) f = i; out.f = f;
        const lives0 = window.RTT_PUTT.summary(puttHost()).lives;
        window.RTT_PUTT._walkTo(f); const T = () => window.RTT_PUTT._trail(); for (let i = 0; i < 900 && !T(); i++) await sleep(50); await sleep(600);
        const t = T(), Gp = t.plan().gym; t.goTo(Gp.ax, Gp.ay + 0.25); t.stick(0, -1); for (let i = 0; i < 60 && !t.gym().in; i++) await sleep(40); t.stick(0, 0);
        const idle = async () => { for (let i = 0; i < 600 && (t.gymBusy() || (KT.test.view() && KT.test.view().state().rolling)); i++) await sleep(30); }; await idle(); await sleep(900);
        const hit = (a, c) => !!a && !!c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top, R = t.gymRects();
        out.in = t.gym().in; out.inp = t.gym().inp; out.covered = ['panel', 'goal', 'say', 'controls', 'pad', 'stick', 'bubble'].filter(k => hit(R[k], R.board)).concat(R.buttons.filter(x => hit(x, R.board)).map(() => 'a button'));
        out.onScreen = R.board.left >= 0 && R.board.top >= 0 && R.board.right <= innerWidth && R.board.bottom <= innerHeight;
        out.goal = document.querySelector('[data-ggoal]').textContent === GL.goal(G);
        const V = () => KT.test.view(), k = () => GL.key(G, t.gym().s), pf = GL.proof(G), putt = async m => { await idle(); V().shoot(m.a, m.ft, m.t); await sleep(60); await idle(); await sleep(60); };
        await putt(pf[0]); const one = k(); out.down1 = t.gym().s.tk === 1 && V().state().tkSeen === 1;
        t.gymUndo(); await sleep(150); out.undo = k() === GL.key(G, GL.init(G)) && V().state().tkSeen === 0;
        const n0 = RTT_GOLF_SOUND.log.length; for (const m of pf) await putt(m); await sleep(2600); out.pf = pf.length; out.snd = RTT_GOLF_SOUND.log.slice(n0).map(e => e.set);
        out.won = GL.won(G, t.gym().s) && t.gym().solved && t.gym().n === pf.length; out.sunk = V().state().sunk;
        t.gymRestart(); await sleep(200); out.restart = k() === GL.key(G, GL.init(G)) && !V().state().sunk && V().state().tkSeen === 0;
        for (let i = 0; i < G.limit; i++) await putt({ a:Math.PI / 2, ft:2.2 });
        await sleep(300); out.out = { n:t.gym().n, stuck:t.gym().stuck, lit:document.querySelector('[data-grestart]').classList.contains('lit'), more:V().shoot(0, 10) === false };
        out.lives = [lives0, window.RTT_PUTT.summary(puttHost()).lives];
        h.coins = hc; h.pack = hp; window.RTT_PUTT.close(); localStorage.removeItem(K); sbUser = { id:'chk' }; return out; });
      await cx.close();
      claim(ts.f > 0 && ts.in && ts.inp === 'own' && !ts.covered.length && ts.onScreen && ts.goal, `the Trophy Room is a gym on the trail into hole ${ts.f + 1}, played with the ball, and nothing covers its board on a phone (${JSON.stringify({ covered:ts.covered, onScreen:ts.onScreen, goal:ts.goal })})`);
      claim(ts.down1 && ts.undo, `a putt in the room knocks bottle 1 down, and Undo takes the putt back (${JSON.stringify([ts.down1, ts.undo])})`);
      claim(ts.won && ts.sunk && ts.restart, `the recorded route, putted in the room, downs the bottles in order, drops and opens the vault; Restart sets it up again (${JSON.stringify([ts.won, ts.sunk, ts.restart])})`);
      claim(ts.out.n === 6 && ts.out.stuck && ts.out.lit && ts.out.more, `out of strokes, no more putts, and Restart lights up (${JSON.stringify(ts.out)})`);
      claim(ts.snd.filter(k => /^(soft|medium|firm|full)$/.test(k)).length === ts.pf && ts.snd.includes('wall') && /^cup/.test(ts.snd[ts.snd.length - 1]), `each putt in the room has the putter's sound, the bottles knock and the cup is a cup (${ts.snd.join(', ')})`);
      claim(ts.lives[0] === ts.lives[1], `a trick shot room never costs a life, won or out of strokes (${ts.lives.join(' then ')})`); }
    // SHARE A CLIP (golf/putt/clips.js). Hole 1 played to the end in two putts, on a phone: the card offers the
    // whole hole and each putt, every clip with something in it, and the clip decodes. Then the same hole with no
    // MediaRecorder at all: it plays and ends the same, and the card has no share row.
    { const clipRun = async noRec => { const cx = await b.newContext({ viewport:{ width:390, height:844 }, deviceScaleFactor:2, isMobile:true, hasTouch:true }), p2 = await cx.newPage();
        if (noRec) await p2.addInitScript(() => { delete window.MediaRecorder; });
        p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
        await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
        await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_CLIPS && typeof puttOn === 'function' && document.readyState === 'complete', null, { timeout:60000 });
        await p2.evaluate(() => { openPutt(); window.RTT_PUTT._level(1); });
        await p2.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P && P.state === 'aim'; }, null, { timeout:120000 });
        await p2.waitForTimeout(600);
        const a1 = JSON.parse(fs.readFileSync(new URL('./routes.json', import.meta.url), 'utf8'))['main:1'][0];
        // putt 1 is short and stays out; the ball goes back on the tee and putt 2 is the recorded ace
        await p2.evaluate(a => window.RTT_PUTT._putt(a[0], 6), a1);
        await p2.waitForFunction(() => { const P = window.RTT_PUTT._state().play; return P.state === 'aim' && P.strokes === 1; }, null, { timeout:30000 });
        await p2.waitForTimeout(800);
        await p2.evaluate(a => { const P = window.RTT_PUTT._state().play; P.ball = P.C.tee.slice(); window.RTT_PUTT._putt(a[0], a[1]); }, a1);
        await p2.waitForSelector('.pt-pop', { timeout:30000 });
        if (noRec) await p2.waitForTimeout(1500); else await p2.waitForSelector('.pt-pop [data-clips]', { timeout:10000 }).catch(() => {});
        const o = await p2.evaluate(async () => { const S = window.RTT_PUTT._state(), C = window.RTT_PUTT_CLIPS, row = document.querySelector('[data-clips]');
          const o = { on:C.on(), why:C.why(), strokes:S.play.strokes, sunk:!!S.play.sunk, card:!!document.querySelector('.pt-pop .row [data-a="again"]'), row:!!row, now:C.now(),
            hole:!!(row && row.querySelector('[data-clip="hole"]')), putts:row ? row.querySelectorAll('.ppc-putts [data-clip]').length : 0 };
          const v = row && row.querySelector('video');
          if (v){ await new Promise(r => { if (v.readyState >= 1) r(); else { v.onloadedmetadata = r; setTimeout(r, 3000); } }); o.vw = v.videoWidth; o.vh = v.videoHeight; }
          return o; });
        await cx.close(); return o; };
      const on = await clipRun(false), none = await clipRun(true), sz = on.now ? on.now.putts.map(c => c.size) : [];
      claim(on.on && on.row && on.hole && on.putts === 2 && sz.length === 2 && sz.every(n => n > 0) && on.now.full > 0 && on.vw > 0 && on.vh > 0,
        `a hole played to the end offers the whole hole and each putt as a clip, every one with something in it (putts ${sz.join(', ')} bytes, hole ${on.now && on.now.full} bytes, ${on.vw}x${on.vh})`);
      claim(!none.on && none.why === 'no MediaRecorder' && none.strokes === 2 && none.sunk && none.card && !none.row && none.now === null,
        `with no MediaRecorder the hole plays and ends the same, and the card has no share row (${JSON.stringify({ on:none.on, strokes:none.strokes, card:none.card, row:none.row })})`); }
    // end of the clips check
    /* THE WINTER DRESS (putt.js wxHub): the menus wear winter for Tour Pass Season 3 and on no other day, and the dress
       covers nothing a player reads or presses. The clock is moved as check-pass-season moves it, so winterDress() and the
       page's passSeason() both read it as a real date. On a phone and on a desktop:
         WINDOW   the dress is on exactly when the page says it is Season 3, either side of both Eastern midnights
         OFF      out of the window the hub carries none of its pieces
         COVER    with every piece made solid to a pointer, each control still answers at its middle and its corners;
                  the snow's canvas is empty over every level, sign and the golfer on every frame looked at; a sheet's
                  lights stand above its card and touch no button in it
         FROST    The Frosty Hollow's land is the picture it is out of season, its holes are not on the string, and
                  the snow stops over it
         STILL    asked for less motion, no snow falls and the lights do not blink */
    { const DAYS = [['2026-10-10T17:00:00Z', false, 'Oct 10'], ['2026-12-04T04:30:00Z', false, 'Dec 3, 11:30pm Eastern'], ['2026-12-04T05:30:00Z', true, 'Dec 4, 12:30am Eastern'],
        ['2027-01-10T17:00:00Z', true, 'Jan 10'], ['2027-02-02T04:30:00Z', true, 'Feb 1, 11:30pm Eastern'], ['2027-02-02T05:30:00Z', false, 'Feb 2, 12:30am Eastern']];
      const PIECES = '.pp-wx, .pp-wxc, .pp-wxr, .pp-wxf';
      const hubAt = async (p2, iso, tab) => { await p2.evaluate(() => window.RTT_PUTT.close()); await p2.clock.setSystemTime(new Date(iso));   // shut first: an open hub redraws itself when the day changes
        await p2.evaluate(tab => { sbUser = { id:'x' }; sbUsername = 'RunnyJ'; window.RTT_PUTT.close(); window.RTT_PUTT_MAPFIRST = true; openPutt(); document.querySelector('.pt-ov [data-tab="' + tab + '"]').click(); }, tab || 'main');
        await p2.waitForSelector('.pt-ov .pp-hub[data-wt] .pp-lv', { timeout:30000 }); await p2.waitForTimeout(250); };   // data-wt: the map has scrolled to the player's hole
      const landHash = (p2, theme) => p2.evaluate(async theme => { const T = window.RTT_PUTT.TOURS[document.querySelector('.pp-hub.pp-mem') ? 'members' : 'main'], w = T.worlds.findIndex(x => x.theme === theme);
        let cv = null; for (let i = 0; i < 200 && !cv; i++){ cv = document.querySelector('.pp-band[data-w="' + w + '"] canvas'); if (!cv) await new Promise(r => setTimeout(r, 100)); }
        if (!cv) return null; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let h = 2166136261; for (let i = 0; i < d.length; i += 4){ h = Math.imul(h ^ d[i], 16777619); h = Math.imul(h ^ d[i + 1], 16777619); h = Math.imul(h ^ d[i + 2], 16777619); } return (h >>> 0) + ':' + cv.width + 'x' + cv.height; }, theme);
      for (const [vw, vh, name] of [[390, 844, 'phone'], [1440, 900, 'desktop']]){
        const cx = await b.newContext({ viewport:{ width:vw, height:vh } }), p2 = await cx.newPage();
        p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
        await p2.clock.setSystemTime(new Date(DAYS[0][0]));
        await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
        await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_LAND && window.RTT_PUTT_MAPLAND && window.PXHD && typeof puttOn === 'function' && typeof passSeason === 'function', null, { timeout:60000 });
        await p2.evaluate(() => { sbUser = { id:'x' }; sbUsername = 'RunnyJ'; try{ cloudPush = function(){}; }catch(e){} });

        for (const [iso, want, label] of DAYS){ await hubAt(p2, iso);
          const o = await p2.evaluate(sel => ({ on:window.RTT_PUTT.winterDress(), s3:passSeason().n === 3, pieces:document.querySelectorAll(sel).length, snow:!!document.querySelector('.pp-hub.pp-wx > .pp-wxc'), top:(() => { const cv = document.querySelector('.pp-wxc'); if (!cv || !cv.width) return false; const k = cv.width / cv.clientWidth, d = cv.getContext('2d').getImageData(0, 0, cv.width, Math.round(70 * k)).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n > 150; })(), route:!!document.querySelector('.pp-world > .pp-wxr') }), PIECES);

          claim(o.on === want && o.on === o.s3, `${name}, ${label}: the dress is ${want ? 'on' : 'off'}, as the page's Season 3 is (${JSON.stringify({ on:o.on, season3:o.s3 })})`);
          claim(want ? o.snow && o.top && o.route : o.pieces === 0, `${name}, ${label}: ` + (want ? 'the hub has its snow, its top string and the route\'s lights' : 'the hub carries no piece of the dress') + (want ? '' : ` (${o.pieces})`)); }
        // out of season, the land as mapland draws it: the Clubhouse's and The Frosty Hollow's
        await hubAt(p2, DAYS[0][0]); const plainClub = await landHash(p2, 'clubhouse');
        await hubAt(p2, DAYS[0][0], 'members'); const plainFrost = await landHash(p2, 'frost');
        // COVER, in the dress
        await hubAt(p2, DAYS[3][0]);
        const snowClub = await landHash(p2, 'clubhouse');
        claim(plainClub && snowClub && plainClub !== snowClub, `${name}: in the dress snow lies on the Clubhouse's land, a different picture of the same size (${plainClub} then ${snowClub})`);
        const solid = () => p2.evaluate(() => { const st = document.createElement('style'); st.id = 'wx-solid';
          st.textContent = '.pt-ov .pp-wxc,.pt-ov .pp-wxf,.pt-ov .pp-wxf *,.pt-ov .pp-wxr,.pt-ov .pp-wxr *{pointer-events:auto!important}'; document.head.appendChild(st); });
        // every control on screen, asked at five points with the dress solid to a pointer: a piece of the dress on top would answer instead.
        // A level is under the snow's canvas by design (the canvas is wiped over it, measured next), so there the canvas is not counted.
        const hits = () => p2.evaluate(() => { const bad = [], W = innerWidth, H = innerHeight; let n = 0;
          document.querySelectorAll('.pt-ov button, .pt-ov [role=button], .pt-ov .pp-hearts, .pt-ov .pp-cpill, .pt-ov .pp-lv').forEach(e => { const b = e.getBoundingClientRect(); if (b.width < 4 || b.height < 4) return;
            const inMap = !!e.closest('.pp-world'); let any = false;
            [[.5, .5], [.2, .25], [.8, .25], [.2, .75], [.8, .75]].forEach(q => { const x = b.left + b.width * q[0], y = b.top + b.height * q[1]; if (x < 0 || y < 0 || x >= W || y >= H) return;
              const t = document.elementFromPoint(x, y), d = t && t.closest('.pp-wxc,.pp-wxf,.pp-wxr'); any = true;
              if (d && !(inMap && d.classList.contains('pp-wxc'))) bad.push((e.className || e.tagName) + ' under ' + (d.className.baseVal || d.className)); });
            if (any) n++; });
          return { n, bad }; });
        await solid(); const h1 = await hits();
        claim(h1.n >= 8 && h1.bad.length === 0, `${name}: no piece of the dress lies over a control on the hub (${h1.n} controls asked at five points each)` + (h1.bad.length ? ': ' + h1.bad.slice(0, 4).join('; ') : ''));
        const wiped = await p2.evaluate(async () => { const cv = document.querySelector('.pp-wxc'), hub = document.querySelector('.pp-hub'), ctx = cv.getContext('2d'); let over = 0, tiles = 0, lit = 0;
          for (let f = 0; f < 24; f++){ await new Promise(r => requestAnimationFrame(() => r())); const hr = hub.getBoundingClientRect(), k = cv.width / hr.width;
            const all = ctx.getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < all.length; i += 4) if (all[i]) lit++;
            document.querySelectorAll('.pp-world > .pp-lv, .pp-world > .pp-me, .pp-world > .pp-wname').forEach(e => { const b = e.getBoundingClientRect(); if (b.bottom <= hr.top || b.top >= hr.bottom || b.right <= hr.left || b.left >= hr.right || !b.width) return;
              const x0 = Math.max(0, Math.floor((b.left - hr.left) * k)), y0 = Math.max(0, Math.floor((b.top - hr.top) * k)), x1 = Math.min(cv.width, Math.ceil((b.right - hr.left) * k)), y1 = Math.min(cv.height, Math.ceil((b.bottom - hr.top) * k)); if (x1 <= x0 || y1 <= y0) return;
              const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data; for (let i = 3; i < d.length; i += 4) if (d[i]) over++; if (!f) tiles++; }); }
          return { over, tiles, lit }; });
        claim(wiped.lit > 200 && wiped.tiles >= 3 && wiped.over === 0, `${name}: snow is falling and the string is lit, and neither is drawn over a level, a sign or the golfer (24 frames, ${wiped.tiles} of them on screen, ${wiped.over} pixels of the dress over them, ${wiped.lit} elsewhere)`);
        // a menu over the hub, one that sells: the Lives sheet. Its lights stand above its card.
        await p2.evaluate(() => document.querySelector('.pt-ov .pp-hdr .pp-hearts').click());
        await p2.waitForSelector('.pt-ov .pp-sheet > .pp-wxf svg', { timeout:5000 }).catch(() => {});
        const sh = await p2.evaluate(() => { const s = document.querySelector('.pt-ov .pp-sheet'), c = s && s.querySelector('.pp-card'), f = s && s.querySelector('.pp-wxf'); if (!s || !c || !f) return null;
          const cr = c.getBoundingClientRect(), fr = f.getBoundingClientRect(); return { above:fr.bottom <= cr.top + 0.5, inside:fr.left >= cr.left && fr.right <= cr.right, onScreen:fr.top >= 0, buttons:s.querySelectorAll('button').length }; });
        const h2 = await hits();
        claim(sh && sh.above && sh.inside && sh.onScreen && sh.buttons > 0 && h2.bad.length === 0, `${name}: the Lives sheet's lights stand above its card, on screen, and over none of its buttons (${JSON.stringify(sh)})` + (h2.bad.length ? ': ' + h2.bad.slice(0, 4).join('; ') : ''));
        await p2.evaluate(() => { const s = document.querySelector('.pt-ov .pp-sheet'); if (s) s.remove(); const st = document.getElementById('wx-solid'); if (st) st.remove(); });
        // FROST: the Members map, at The Frosty Hollow
        await hubAt(p2, DAYS[3][0], 'members');
        const dressedFrost = await landHash(p2, 'frost');
        const fr = await p2.evaluate(async () => { const T = window.RTT_PUTT.TOURS.members, w = T.worlds.findIndex(x => x.theme === 'frost'), m = document.querySelector('.pt-ov [data-map]');
          const band = document.querySelector('.pp-band[data-w="' + w + '"]'), br = band.getBoundingClientRect(), mr = m.getBoundingClientRect(); m.scrollTop += br.top - mr.top + br.height / 2 - mr.height / 2;
          await new Promise(r => setTimeout(r, 1800));
          const path = document.querySelector('.pp-wxr .w'), len = path ? path.getTotalLength() : 0;
          const top = parseFloat(band.style.top), bot = top + band.offsetHeight; let inBand = 0; for (let l = 0; l <= len; l += 6){ const q = path.getPointAtLength(l); if (q.y > top && q.y < bot) inBand++; }
          const cv = document.querySelector('.pp-wxc'), k = cv.width / cv.clientWidth, y0 = Math.round(80 * k), d = cv.getContext('2d').getImageData(0, y0, cv.width, cv.height - y0).data; let lit = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) lit++;
          return { view:document.querySelector('.pp-hub').getAttribute('data-wt'), len:Math.round(len), inBand, lit }; });
        claim(plainFrost && dressedFrost === plainFrost, `${name}: The Frosty Hollow's land is the picture it is out of season (${dressedFrost})`);
        claim(fr.view === 'frost' && fr.len > 200 && fr.inBand === 0 && fr.lit === 0, `${name}: the route's lights run up to The Frosty Hollow and stop, and no snow falls over it (${JSON.stringify(fr)})`);
        await cx.close(); }
      // STILL: less motion asked for. The hub is the map (no walk), and the dress holds still.
      { const cx = await b.newContext({ viewport:{ width:390, height:844 }, reducedMotion:'reduce' }), p2 = await cx.newPage();
        p2.on('pageerror', e => errs.push(e.message)); await p2.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
        await p2.clock.setSystemTime(new Date(DAYS[3][0]));
        await p2.goto(base + '/golf/', { waitUntil:'domcontentloaded' });
        await p2.waitForFunction(() => window.RTT_PUTT && window.RTT_PUTT_3D && window.RTT_PUTT_LAND && window.RTT_PUTT_MAPLAND && window.PXHD && typeof puttOn === 'function', null, { timeout:60000 });
        await p2.evaluate(() => { sbUser = { id:'x' }; sbUsername = 'SlimeyB3'; try{ cloudPush = function(){}; }catch(e){} openPutt(); });
        await p2.waitForSelector('.pt-ov .pp-hub[data-wt] .pp-lv', { timeout:30000 }); await p2.waitForTimeout(300);   // the map has scrolled to the player's hole: the levels under the string are where they will stay
        const o = await p2.evaluate(async () => { const r = document.querySelector('.pp-wxr .pp-wxb'), cv = document.querySelector('.pp-wxc'), k = cv.width / cv.clientWidth, y0 = Math.round(80 * k), ctx = cv.getContext('2d');
          const look = () => { const a = ctx.getImageData(0, 0, cv.width, y0).data, b = ctx.getImageData(0, y0, cv.width, cv.height - y0).data; let top = 0, snow = 0, h = 2166136261; for (let i = 3; i < a.length; i += 4){ if (a[i] > 200) top++; h = Math.imul(h ^ a[i] ^ (a[i - 3] << 8), 16777619); } for (let i = 3; i < b.length; i += 4) if (b[i]) snow++; return { top, snow, h:h >>> 0 }; };
          const one = look(); await new Promise(r => setTimeout(r, 2300)); const two = look();
          return { on:window.RTT_PUTT.winterDress(), top:one.top, snow:one.snow + two.snow, same:one.h === two.h, route:!!r, blink:r ? getComputedStyle(r).animationName : '?' }; });
        claim(o.on && o.top > 150 && o.snow === 0 && o.same && o.route && o.blink === 'none', `asked for less motion: no snow falls, and the lights are there and hold still, the same picture two seconds on (${JSON.stringify(o)})`);
        await cx.close(); } }
    // end of the winter dress check
    }   // end of the page, part two
    claim(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
    await b.close(); srv.close();
  }
}
console.log(fails ? `\n${fails} FAILED` : '\nall good');
process.exit(fails ? 1 : 0);
