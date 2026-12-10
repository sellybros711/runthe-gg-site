/* The starter plays work and each has its own answer to the defense.
 * If a retune breaks one, redraw the play; do not loosen the bar. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIO as SC, DEFENSES } from '../scenario.js';
import { simulate } from '../sim.js';
import { problems } from '../playbook.js';
import { STARTERS, LEGACY_STARTERS, starterPlay, starterById, isStarter, OWN_HINT, NO_STARTERS } from '../starters.js';
import { optionsOf } from '../reads.js';
import { labelsOf } from '../playbook.js';

const N = 120;
const seedOf = i => (i * 2654435761) >>> 0;
const rate = (play, opt, n = N) => { let w = 0; for (let i = 1; i <= n; i++) if (simulate(SC, play, seedOf(i), opt).outcome === 'win') w++; return w / n; };
const DASH = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']');
const LAZY = rate({ spots: SC.spots, steps: [{ kind: 'shoot', who: 'O1' }] });

test('eight named starters, legal, with notes', () => {
  /* was four: Elevator, Stagger, Veer and Curl joined on 2026-12-10 */
  assert.deepEqual(STARTERS.map(s => s.name), ['Pin-down', 'Floppy', 'Horns Twist', 'Spain pick and roll', 'Elevator', 'Stagger', 'Veer', 'Curl']);
  assert.equal(new Set(STARTERS.map(s => s.id)).size, STARTERS.length);
  for (const s of STARTERS) {
    assert.deepEqual(problems(SC, s.play), [], s.id);
    assert.ok(s.note && s.note.length < 90, s.id + ' note');
    assert.ok(!DASH.test(s.note + s.name), s.id + ' no dashes');
    assert.ok(s.play.steps.every(x => x.beat === 1));
  }
  const a = starterPlay('spain'); a.steps.pop();
  /* was 6: the Spain back screener now pops for three (one more step) */
  assert.equal(starterById('spain').play.steps.length, 7, 'starterPlay hands out a copy');
  assert.equal(starterPlay('nope'), null);
});

test('each starter wins, and each has a defense it beats and one that stops it', () => {
  const report = {};
  for (const s of STARTERS) {
    const by = Object.fromEntries(DEFENSES.map(d => [d, rate(s.play, { scheme: d })]));
    report[s.id] = by;
    const all = rate(s.play, undefined, 400);   // the overall bar on 400 runs: 120 swings it 5 points
    assert.ok(all >= 0.45, s.id + ' wins ' + all);
    assert.ok(all <= 0.7, s.id + ' is never an auto win: ' + all);
    assert.ok(all >= LAZY + 0.25, s.id + ' beats the lazy shot: ' + all + ' vs ' + LAZY);
    assert.ok(Math.max(...Object.values(by)) >= 0.6, s.id + ' has a defense it beats: ' + JSON.stringify(by));
  }
  // the identities a coach would expect
  const r = report;
  assert.ok(r['pin-down'].under > r['pin-down'].zone32 + 0.2, 'pin-down: under yes, a zone no');
  assert.ok(r.floppy.over > r.floppy.zone32 + 0.15, 'floppy: man yes, a zone no');
  assert.ok(Math.min(...Object.values(r['horns-twist'])) >= 0.4, 'horns twist holds up against everybody');
  assert.ok(r.spain.switch > r.spain.under + 0.1, 'spain: a switch gives up the roller');
  // the four that joined on 2026-12-10: each has a defense that stops it too
  for (const id of ['elevator', 'stagger', 'veer', 'curl']) {
    const v = Object.values(r[id]);
    assert.ok(Math.max(...v) - Math.min(...v) >= 0.15, id + ' swings with the defense: ' + JSON.stringify(r[id]));
    assert.ok(Math.min(...v) >= 0.35, id + ' is never dead: ' + JSON.stringify(r[id]));
  }
  assert.ok(r.elevator.under > r.elevator.zone32 + 0.15, 'elevator: under gives up the top three, a 3-2 sits on it');
  assert.ok(r.curl.switch > r.curl.over + 0.1, 'curl: a switch leaves O2 the three');
});

test('isStarter: the exact shape of a starter, and one edit makes it yours', () => {
  for (const s of STARTERS) {
    const p = starterPlay(s.id);
    assert.equal(isStarter(p), true, s.id);
    assert.equal(isStarter({ ...p, steps: p.steps.map(x => ({ ...x, beat: 2 })) }), true, s.id + ': the frame is not the shape');
    assert.equal(isStarter({ ...p, goAt: p.goAt - 0.5 }), false, s.id + ': Go at');
    const sp = starterPlay(s.id); sp.spots.O3 = { x: sp.spots.O3.x + 1, y: sp.spots.O3.y }; assert.equal(isStarter(sp), false, s.id + ': a spot');
    const rt = starterPlay(s.id); const mv = rt.steps.find(x => x.pts); mv.pts[0] = { x: mv.pts[0].x + 1, y: mv.pts[0].y }; assert.equal(isStarter(rt), false, s.id + ': a route');
    const st = starterPlay(s.id); st.steps.splice(0, 1); assert.equal(isStarter(st), false, s.id + ': a step less');
  }
  for (const junk of [null, undefined, {}, { spots: {} }, 'x']) assert.equal(isStarter(junk), false);
  for (const t of [OWN_HINT, NO_STARTERS]) { assert.ok(!DASH.test(t) && t.length < 60, t); }
});

/* EVERY STARTER HAS TWO MEN WHO REALLY SHOOT (the owner: "it shouldnt look
   the same every single time"). Over 200 seeds the second most common
   shooter takes 15% or more. Floppy ended with O2 on 200 of 200 before
   2026-12-10. */
test('every starter has two live options: the less common shooter takes 15% or more', () => {
  const table = {};
  for (const s of STARTERS) {
    const by = {};
    for (let i = 1; i <= 200; i++) { const r = simulate(SC, s.play, seedOf(i)); if (r.shooter && !(r.shot && r.shot.bailout)) by[r.shooter] = (by[r.shooter] || 0) + 1; }
    const top = Object.entries(by).sort((a, b) => b[1] - a[1]);
    table[s.id] = top;
    assert.ok(top.length >= 2 && top[1][1] >= 30, s.id + ': ' + JSON.stringify(top));
    // both are options the clipboard lists, and the drawn shooter is one of the two
    const o = optionsOf(SC, s.play).map(x => x.who), call = s.play.steps.find(x => x.kind === 'shoot').who;
    assert.ok(o.includes(top[0][0]) && o.includes(top[1][0]), s.id + ' lists both');
    assert.ok(top[0][0] === call || top[1][0] === call, s.id + ': the drawn shooter is one of them');
    assert.ok(by[call] >= 60, s.id + ': the drawn shooter still shoots: ' + by[call]);
  }
});

test('the shooter follows the defense, the way each note says', () => {
  const most = (id, scheme) => { const by = {}; for (let i = 1; i <= 60; i++) { const r = simulate(SC, starterById(id).play, seedOf(i), { scheme }); by[r.shooter] = (by[r.shooter] || 0) + 1; } return Object.entries(by).sort((a, b) => b[1] - a[1])[0][0]; };
  assert.equal(most('floppy', 'switch'), 'O3'); assert.equal(most('floppy', 'under'), 'O2');
  assert.equal(most('horns-twist', 'over'), 'O4'); assert.equal(most('horns-twist', 'switch'), 'O5');
  assert.equal(most('spain', 'over'), 'O2'); assert.equal(most('spain', 'switch'), 'O5');
  assert.equal(most('elevator', 'over'), 'O5'); assert.equal(most('elevator', 'under'), 'O2');
  assert.equal(most('stagger', 'over'), 'O5'); assert.equal(most('stagger', 'under'), 'O2');
  assert.equal(most('veer', 'under'), 'O2');
  assert.equal(most('curl', 'switch'), 'O2'); assert.equal(most('curl', 'over'), 'O3');
});

test('an old starter shape is still a starter, so the Ladder rule cannot be dodged', () => {
  assert.equal(LEGACY_STARTERS.length, 4, 'the Pin-down before its roll, and the old Floppy, Horns Twist and Spain');
  for (const p of LEGACY_STARTERS) {
    assert.deepEqual(problems(SC, p), []);
    assert.equal(isStarter(JSON.parse(JSON.stringify(p))), true);
    assert.equal(isStarter({ ...p, reads: ['O1', 'O2'] }), true, 'a read order does not make it yours');
    assert.equal(isStarter({ ...p, goAt: p.goAt + 0.5 }), false, 'one edit does');
  }
});

test('each new set is called what a coach calls it', () => {
  const lab = id => optionsOf(SC, starterById(id).play)[0].label;
  assert.equal(lab('elevator'), 'top three off the elevator');
  assert.equal(lab('stagger'), 'top three off the stagger');
  assert.equal(lab('veer'), 'wing three off the pin-down');
  assert.equal(lab('curl'), 'curl to the rim');
  // the elevator's doors are two screens for O2 alone: neither screener comes off the other
  assert.deepEqual(labelsOf(SC, starterById('elevator').play).slice(0, 3), [null, null, 'elevator']);
});
