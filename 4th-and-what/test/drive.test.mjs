/* The Two-Minute Drill: the clock rules, the end of a drive, the seeds, and
 * whole drives on the real engine.
 *
 *   node --test 4th-and-what/test/drive.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const D = require('../drive.js'), E = require('../engine.js'), C = require('../config.js'), K = require('../calls.js');
const { CFG } = D;

/* a result as the engine gives it: only the fields the drive reads */
const res = (o) => Object.assign({ seed: 9, tEnd: 4, outcome: 'down', win: false, yards: 4, events: [], callKey: 'cover3', next: { down: 2, distance: 6, ballOn: 71 } }, o);
const start = (lvl) => Object.assign(D.newDrive(77, lvl || 0), { started: true });

test('a drive starts down 4 with 1:47 left on your own 25, two timeouts, the clock stopped', () => {
  const s = start();
  assert.deepEqual([s.clock, s.down, s.distance, s.ballOn, s.to, s.them - s.you, s.running, s.over], [1070, 1, 10, 75, 2, 4, false, null]);
  assert.equal(D.introHead(s), 'Down 4. 1:47 left.');
  assert.equal(D.introSub(s), '75 yards to the end zone. Two timeouts. Only a touchdown wins it.');
  CFG.LEVELS.forEach((L) => assert.ok(L.deficit <= CFG.TD && L.deficit > 0, 'only a touchdown wins every level'));
  for (let i = 1; i < CFG.LEVELS.length; i++) assert.ok(CFG.LEVELS[i].clock < CFG.LEVELS[i - 1].clock, 'each drive has less time');
  assert.deepEqual(D.levelOf(99), CFG.LEVELS[CFG.LEVELS.length - 1], 'past the last level, the last holds');
  assert.ok(CFG.HURRY < CFG.HUDDLE && CFG.SPIKE < CFG.HURRY);
});

test('the clock: the play burns its own time; in bounds it keeps running and the runoff comes off before the next snap', () => {
  let s = start();
  assert.equal(D.atSnap(s, false), 1070, 'a stopped clock starts on the snap');
  s = D.snapped(s, res({ tEnd: 4.24 }), { name: 'Mesh · Empty', card: 'quick' });
  assert.equal(s.clock, 1070 - 42, 'the play took 4.2 seconds');
  assert.ok(s.running);
  assert.deepEqual([s.down, s.distance, s.ballOn], [2, 6, 71], 'the next down from the engine');
  assert.equal(D.runoff(s, false), CFG.HURRY * 10, 'a card is the no huddle');
  assert.equal(D.runoff(s, true), CFG.HUDDLE * 10, 'your own call is a huddle');
  const c = s.clock;
  s = D.snapped(s, res({ tEnd: 3, outcome: 'incomplete', yards: 0, next: { down: 3, distance: 6, ballOn: 71 } }), { card: 'shot' });
  assert.equal(s.clock, c - CFG.HURRY * 10 - 30);
  assert.equal(s.log[1].runoff, CFG.HURRY * 10);
  assert.ok(!s.running, 'an incompletion stops it');
  assert.equal(D.runoff(s, false), 0);
});

test('out of bounds, a touchdown and a sack: what stops the clock and what does not', () => {
  const oob = D.snapped(start(), res({ events: [{ kind: 'oob' }] }), {});
  assert.ok(!oob.running && oob.log[0].oob, 'out of bounds stops it');
  const sack = D.snapped(start(), res({ outcome: 'sack', yards: -7, next: { down: 2, distance: 17, ballOn: 82 } }), {});
  assert.ok(sack.running && sack.distance === 17 && sack.yards === -7, 'a sack keeps it running, and costs the yards');
  const td = D.snapped(start(), res({ outcome: 'touchdown', win: true, yards: 75, next: null }), {});
  assert.ok(D.won(td) && !td.running && td.you === td.them - 4 + CFG.TD, 'a touchdown wins it');
  assert.equal(D.subText(td), 'Wins it with ' + D.clockText(td.clock) + ' left');
});

test('spike it: a down and a few seconds, the clock stops; never on 4th down or a stopped clock', () => {
  let s = D.snapped(start(), res(), {});
  assert.ok(D.canSpike(s));
  const c = s.clock;
  s = D.spike(s);
  assert.deepEqual([s.clock, s.down, s.running, s.log[1].kind], [c - CFG.SPIKE * 10, 3, false, 'spike']);
  assert.ok(!D.canSpike(s), 'not on a stopped clock');
  assert.equal(D.spike(s), s, 'a spike that is not allowed changes nothing');
  const fourth = Object.assign(D.snapped(start(), res(), {}), { down: 4 });
  assert.ok(!D.canSpike(fourth), 'not on 4th down');
  assert.notEqual(s.seed, D.snapped(start(), res(), {}).seed, 'the next down has its own seed');
});

test('timeouts: two, they stop a running clock and cost nothing else', () => {
  let s = D.snapped(start(), res(), {});
  const c = s.clock, seed = s.seed;
  s = D.timeout(s);
  assert.deepEqual([s.to, s.running, s.clock, s.seed], [1, false, c, seed], 'the same look after a timeout');
  assert.ok(D.timedOut(s));
  assert.ok(!D.canTimeout(s), 'not on a stopped clock');
  s = D.snapped(s, res({ next: { down: 3, distance: 2, ballOn: 67 } }), {});
  assert.ok(!D.timedOut(s));
  s = D.timeout(s); assert.equal(s.to, 0);
  s = D.snapped(s, res({ next: { down: 4, distance: 1, ballOn: 66 } }), {});
  assert.ok(!D.canTimeout(s), 'none left');
});

test('how a drive ends: a missed 4th down, a pick, a fumble, a safety, the clock', () => {
  const fourth = Object.assign(start(), { down: 4, distance: 3 });
  assert.equal(D.snapped(fourth, res({ next: null }), {}).over, 'downs');
  assert.equal(D.snapped(start(), res({ outcome: 'interception', yards: 0 }), {}).over, 'pick', 'a pick ends it, whatever the down');
  assert.equal(D.snapped(start(), res({ outcome: 'fumble', next: null }), {}).over, 'fumble');
  assert.equal(D.snapped(start(), res({ outcome: 'safety', next: null }), {}).over, 'safety');
  /* the clock runs out during the play: the play stands, then it is over */
  const late = Object.assign(start(), { clock: 30 });
  const t = D.snapped(late, res({ tEnd: 5 }), {});
  assert.deepEqual([t.over, t.clock, t.log.length], ['time', 0, 1]);
  /* a touchdown as the clock hits 0:00 still wins */
  assert.ok(D.won(D.snapped(late, res({ tEnd: 5, outcome: 'touchdown', win: true, next: null }), {})));
  /* the runoff takes the rest of the clock before the snap: no snap */
  const run = Object.assign(start(), { clock: 100, running: true });
  assert.equal(D.atSnap(run, false), 0);
  const x = D.snapped(run, res(), {});
  assert.deepEqual([x.over, x.log.length], ['time', 0]);
  assert.equal(D.expire(run).over, 'time');
  assert.ok(D.atSnap(run, false) === 0 && D.canSpike(run), 'a spike still beats the clock');
});

test('the seeds: one per snap off the drive seed and k, the same on every device', () => {
  const a = D.newDrive(123, 0), b = D.newDrive(123, 0);
  assert.equal(a.seed, b.seed);
  assert.equal(a.seed, D.snapSeed(123, 0));
  const s = D.snapped(a, res(), {});
  assert.equal(s.seed, D.snapSeed(123, 1));
  assert.notEqual(D.snapSeed(123, 1), D.snapSeed(124, 1));
  assert.deepEqual(a, b, 'a snap never changes the drive it was given');
});

test('the card: every snap is kept with its play and seed, so it replays and saves after a reload', () => {
  const play = K.deal(Object.assign({}, C.SCENARIO, { down: 1, distance: 10, ballOn: 75 }), 5)[1].play;
  let s = start();
  const sc = Object.assign({}, C.SCENARIO, { down: s.down, distance: s.distance, ballOn: s.ballOn, level: 'nfl', hash: 'mid', ballX: E.FIELD_W / 2 });
  const r = E.run(sc, play, s.seed);
  s = D.snapped(s, r, { play, name: 'Mesh · Shotgun 2x2', card: 'quick' });
  const kept = JSON.parse(JSON.stringify(s));
  const e = kept.log[0];
  const again = E.run(Object.assign({}, sc, { down: e.down, distance: e.distance, ballOn: e.ballOn }), e.play, e.seed);
  assert.deepEqual([again.outcome, again.yards, again.tEnd], [r.outcome, r.yards, r.tEnd], 'the film is the same snap');
  assert.equal(e.callKey, r.callKey);
  /* the same play twice is one save; a spike is none */
  if (!kept.over) {
    let t = Object.assign(kept, { running: true, down: 2 });
    t = D.spike(t);
    if (!t.over) t = D.snapped(t, res({ seed: 4 }), { play, name: 'Mesh' });
    assert.equal(D.savable(t).length, 1);
    assert.equal(D.rowOf(t.log[1]).film, false, 'a spike has no film');
  }
});

test('the words: every number from the drive, no dashes, short lines', () => {
  assert.equal(D.clockText(1070), '1:47'); assert.equal(D.clockText(95), '0:10'); assert.equal(D.clockText(0), '0:00'); assert.equal(D.clockText(601), '1:01');
  assert.equal(D.nextText(1), 'Next drive: ' + D.clockText(CFG.LEVELS[1].clock * 10) + ', down ' + CFG.LEVELS[1].deficit);
  const all = [];
  for (let i = 0; i < 60; i++) {
    let s = start(i % CFG.LEVELS.length);
    const outs = ['down', 'incomplete', 'sack', 'down', 'interception', 'touchdown'];
    for (let k = 0; k < 8 && !s.over; k++) {
      const o = outs[(i + k) % outs.length], oob = (i + k) % 7 === 0;
      if (s.running && (i + k) % 5 === 0 && D.canSpike(s)) { s = D.spike(s); continue; }
      if (s.running && (i + k) % 4 === 0 && D.canTimeout(s)) s = D.timeout(s);
      s = D.snapped(s, res({ outcome: o, win: o === 'touchdown' || k % 3 === 2, yards: o === 'sack' ? -6 : 7, events: oob ? [{ kind: 'oob' }] : [],
        next: o === 'touchdown' ? null : { down: k % 3 === 2 ? 1 : Math.min(4, s.down + 1), distance: 10, ballOn: Math.max(1, s.ballOn - 7) } }), { name: 'Smash · Shotgun 2x2' });
      if (s.log.length) all.push(D.lastTag(D.lastOf(s)), D.lastLine(D.lastOf(s), s.running));
    }
    all.push(D.headText(s), D.subText(s), D.whyText(s), D.scoreText(s), D.shareText(s, 2), D.introHead(s), D.introSub(s));
    s.log.forEach((e) => { const r = D.rowOf(e); all.push(r.dd, r.what, r.gain, r.clock); });
  }
  all.forEach((t) => {
    assert.ok(![...t].some((c) => c.charCodeAt(0) === 0x2013 || c.charCodeAt(0) === 0x2014), 'no dashes: ' + t);
    assert.ok(!/undefined|NaN|null/.test(t), 'no holes: ' + t);
  });
});

/* THE TUNE: whole drives on the real engine with a sensible caller (the read
   and the distance pick the card, timeouts and spikes late). Measured
   2026-12-10 over 400 first drives: about a quarter win (24%), the clock
   ends a few, most end on a missed 4th down or a pick. Later drives win
   less. A retune of the clock or the levels moves these bands on purpose. */
function drive(seed, level, smart) {
  let s = Object.assign(D.newDrive(seed, level), { started: true });
  for (let g = 0; g < 60 && !s.over; g++) {
    if (smart && s.running && s.clock <= CFG.HURRY * 10 + 50 && D.canTimeout(s)) s = D.timeout(s);
    else if (smart && s.running && s.clock <= CFG.HURRY * 10 + 30 && D.canSpike(s)) { s = D.spike(s); continue; }
    if (D.atSnap(s, false) <= 0) { s = D.expire(s); break; }
    const sc = Object.assign({}, C.SCENARIO, { down: s.down, distance: s.distance, ballOn: s.ballOn, level: 'nfl', hash: 'mid', ballX: E.FIELD_W / 2 });
    const hand = K.deal(sc, s.seed), lk = E.look(sc, hand[0].play, s.seed), d = Math.min(s.distance, s.ballOn);
    const by = (t) => hand.find((h) => h.type === t);
    const h = !smart ? hand[(s.seed >>> 3) % 3] : d <= 2 ? (lk.box < 8 ? by('run') : by('quick')) : lk.shell === 'zero' || d <= 4 ? by('quick') : by('shot');
    s = D.snapped(s, E.run(sc, h.play, s.seed), { play: h.play, name: h.concept, card: h.type });
  }
  return s;
}
test('the tune: a first drive is winnable, not easy; later drives are harder; the same seeds play the same drive', () => {
  const N = 160, rate = (lvl, smart) => { let w = 0; for (let i = 1; i <= N; i++) if (D.won(drive(1000 + i * 7919, lvl, smart))) w++; return w / N; };
  const first = rate(0, true), late = rate(4, true);
  assert.ok(first >= 0.15 && first <= 0.5, 'a first drive wins a quarter or so with sensible calls: ' + first);
  assert.ok(late < first, 'a later drive is harder: ' + late + ' vs ' + first);
  assert.deepEqual(drive(42, 0, true), drive(42, 0, true), 'deterministic');
});
