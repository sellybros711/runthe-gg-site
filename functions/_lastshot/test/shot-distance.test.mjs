/* A three gets harder the deeper it is (2026-12-10). The arc is 23.75 ft.
 * The first deepFree feet past it cost nothing, so a normal deep three (and
 * every reference play: targets, starters, the ladder) plays exactly as it
 * did. Past that the make chance falls off a table, steeply, and a heave from
 * half court is a few percent.
 *
 * Also here: the word the reason sentence uses for how open a shot was, which
 * has to read right after "was" and match the release chip. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIO as SC } from '../scenario.js';
import { simulate } from '../sim.js';
import { shotQuality, deepOf, feetPast, openWord } from '../shot.js';
import { COURT } from '../court-geo.js';
import { STARTERS } from '../starters.js';
import { LEVELS, SETS } from '../levels.js';

const P = (x, y) => ({ x, y });
const T = SC.tuning;
/* an open, set shot from pos (the nearest defender 10 feet off) */
const open = (arch, pos) => shotQuality(SC, { pos, arch }, [{ id: 'X1', arch, pos: { x: pos.x, y: pos.y - 10 } }], false);
const seedOf = i => (i * 2654435761) >>> 0;

test('the falloff: free for the first feet, then steep, never back up', () => {
  assert.equal(deepOf(0, T), 1);
  assert.equal(deepOf(T.deepFree, T), 1, 'the free feet cost nothing');
  assert.ok(T.deepFree >= 2 && T.deepFree <= 4, 'a normal deep three is inside the free feet: ' + T.deepFree);
  assert.equal(T.deepFeet.length, T.deepShare.length);
  assert.equal(T.deepFeet[0], T.deepFree);
  assert.equal(T.deepShare[0], 1);
  let prev = 1;
  for (let f = 0; f <= 30; f += 0.25) {
    const m = deepOf(f, T);
    assert.ok(m <= prev + 1e-12 && m > 0 && m <= 1, f + ' ft past: ' + m);
    prev = m;
  }
  assert.ok(deepOf(T.deepFree + 2, T) >= 0.8, 'gentle just past the free feet: ' + deepOf(T.deepFree + 2, T));
  assert.ok(deepOf(12, T) <= 0.35, 'steep after: ' + deepOf(12, T));
  assert.equal(deepOf(99, T), T.deepShare[T.deepShare.length - 1], 'flat past the last row');
});

test('feet past the line: nothing inside it or in the corner, the real distance up top', () => {
  assert.equal(feetPast(P(25, 20)), 0, 'a two');
  assert.equal(feetPast(P(25, COURT.RIM.y + COURT.R3)), 0, 'on the arc');
  assert.ok(Math.abs(feetPast(P(25, COURT.RIM.y + COURT.R3 + 5)) - 5) < 1e-9);
  assert.ok(feetPast(P(1, 3)) <= T.deepFree, 'the corner is never deep: ' + feetPast(P(1, 3)));
  assert.ok(feetPast(P(0.5, 14)) <= T.deepFree, 'nor its top edge: ' + feetPast(P(0.5, 14)));
});

test('a three from the arc is what it was, a heave is not', () => {
  for (const a of ['PG', 'SG', 'SF', 'PF', 'C']) {
    const base = SC.archetypes[a].three;
    assert.equal(open(a, P(25, 29.5)).p, Math.max(T.minMake, Math.min(T.maxMake, base)), a + ' top of the key');
    assert.equal(open(a, P(45, 20)).p, Math.max(T.minMake, Math.min(T.maxMake, base)), a + ' wing');
    const half = open(a, P(25, 46.5));
    assert.ok(half.p <= 0.05, a + ' from half court: ' + half.p);
    assert.ok(half.p >= T.minMake);
  }
  const sg = pos => open('SG', pos).p;
  assert.ok(sg(P(40, 40)) < 0.25 && sg(P(40, 40)) < sg(P(45, 20)) / 3, '38 ft is nothing like the wing: ' + sg(P(40, 40)) + ' vs ' + sg(P(45, 20)));
  assert.ok(sg(P(25, 34)) >= 0.8 * sg(P(25, 29.5)), 'a 28 footer is still a shot: ' + sg(P(25, 34)));
  /* deeper is never better, walking straight out from the top of the key */
  let prev = 1;
  for (let y = 29; y <= 46.5; y += 0.5) { const p = sg(P(25, y)); assert.ok(p <= prev, 'y ' + y + ': ' + p + ' after ' + prev); prev = p; }
});

test('the quality says how deep it was, and twos and the rim never pay', () => {
  const q = open('SG', P(40, 40));
  assert.ok(q.past > 13 && q.past < 15 && q.deep < 1 && q.deep === deepOf(q.past, T));
  assert.equal(open('SG', P(32, 19)).deep, 1);
  assert.equal(open('C', P(25, 7)).deep, 1);
  assert.equal(open('SG', P(45, 20)).deep, 1);
});

test('the sim plays it: nobody wins from 38 ft any more, and a heave from half court almost never falls', () => {
  const spots = () => JSON.parse(JSON.stringify(SC.spots));
  const catchAt = (x, y) => ({ spots: spots(), goAt: 6, steps: [{ kind: 'move', who: 'O2', pts: [P(x, y)] }, { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] });
  const tally = play => { const t = { n: 300, w: 0, o2: 0 }; for (let i = 1; i <= t.n; i++) { const r = simulate(SC, play, seedOf(i)); if (r.outcome === 'win') t.w++; if (r.shooter === 'O2') t.o2++; } return t; };
  /* O2 drawn at (40,40), 38 ft out. It used to be the best shot in the game
     (58% wins, an 80% shooter with nobody near him). Now the look is poor, so
     the read (sim.js) takes the ball elsewhere, and the play wins less than
     the same catch on the wing. */
  const deep = tally(catchAt(40, 40)), wing = tally(catchAt(45, 20));
  assert.ok(deep.o2 <= deep.n * 0.1, 'O2 shot it from 38 ft in ' + deep.o2 + ' of ' + deep.n);
  assert.ok(wing.o2 >= wing.n * 0.8, 'and from the wing in ' + wing.o2);
  assert.ok(wing.w >= deep.w + 0.08 * deep.n, 'the wing ' + wing.w + ' vs 38 ft ' + deep.w);
  /* a one tap heave: nobody else to read, so it goes up */
  const heave = tally({ spots: { ...spots(), O1: P(25, 46.5) }, goAt: 6, steps: [{ kind: 'shoot', who: 'O1' }] });
  const key = tally({ spots: spots(), goAt: 6, steps: [{ kind: 'shoot', who: 'O1' }] });
  assert.ok(heave.w <= 0.05 * heave.n, 'O1 at half court won ' + heave.w + ' of ' + heave.n);
  assert.ok(key.w >= heave.w + 0.1 * key.n, 'the top of the key ' + key.w + ' vs half court ' + heave.w);
  /* the number on the readout is the number that was rolled */
  const r = simulate(SC, { spots: { ...spots(), O1: P(25, 46.5) }, goAt: 6, steps: [{ kind: 'shoot', who: 'O1' }] }, 7), ev = r.events.find(e => e.shot);
  assert.ok(ev && r.shot && ev.p === r.shot.p && r.shot.p <= 0.05, JSON.stringify([ev && ev.p, r.shot && r.shot.p]));
});

test('every spot a set, a starter or a level puts a shooter on is inside the free feet', () => {
  const spots = [];
  for (const k of Object.keys(SETS)) for (const id of Object.keys(SETS[k])) spots.push([k + ' ' + id, SETS[k][id]]);
  for (const s of STARTERS) {
    for (const id of Object.keys(s.play.spots)) spots.push([s.id + ' ' + id, s.play.spots[id]]);
    for (const st of s.play.steps) if (st.pts) spots.push([s.id + ' route end', st.pts[st.pts.length - 1]]);
  }
  assert.ok(LEVELS.length && spots.length > 30);
  for (const [name, p] of spots) assert.ok(feetPast(p) <= T.deepFree, name + ' is ' + feetPast(p).toFixed(2) + ' ft past the line');
});

test('the reason reads right: "X was <word>", and the word is the chip\'s', () => {
  assert.equal(openWord(7), 'wide open');
  assert.equal(openWord(5), 'open');
  assert.equal(openWord(1), 'contested');
  /* 2 to 4 feet is the chip's "Hand in the face" */
  assert.match(openWord(3), /hand in the face$/);
  for (const d of [0, 1.9, 2, 3.9, 4, 5.9, 6, 9]) {
    const w = openWord(d);
    assert.ok(!/^(a|an|the) /.test(w), '"was ' + w + '" has to be a sentence');
  }
  /* and a run that ends that way says so */
  let seen = 0;
  const play = { spots: JSON.parse(JSON.stringify(SC.spots)), steps: [{ kind: 'shoot', who: 'O1' }], goAt: 6 };
  for (let i = 1; i <= 200 && !seen; i++) {
    const r = simulate(SC, play, seedOf(i));
    if (r.shot && r.shot.open >= 2 && r.shot.open < 4 && !r.shot.bailout) { seen++; assert.match(r.reason, /^O1 \(PG\) was shooting with a hand in the face/, r.reason); assert.ok(r.events.some(e => e.shot && /^Hand in the face/.test(e.text))); }
  }
  assert.equal(seen, 1, 'a hand in the face run turned up');
});
