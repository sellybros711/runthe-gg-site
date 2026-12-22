/* THE FILM ROOM (film.js). One coaching line a run, picked from what the
 * result says happened, and every claim in it is something the sim does:
 *
 *   every run has a line, short, in plain words, no dashes
 *   the line matches the run: the scheme it names is the one they played, a
 *   screen scheme is only named when a screen was used, the numbers are the
 *   result's and the scenario's
 *   what it teaches is true here: going under gives the jumper room, fighting
 *   over leaves the roll, a switch puts a small on the roller, and each
 *   zone's soft spots are open */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIO as SC, DEFENSES } from '../scenario.js';
import { simulate } from '../sim.js';
import { scenarioFor } from '../playbook.js';
import { STARTERS, LEGACY_STARTERS, starterPlay } from '../starters.js';
import { filmOf, filmLine, ZONE_SOFT } from '../film.js';

const P = (x, y) => ({ x, y });
const seedOf = i => (i * 2654435761) >>> 0;
const DASH = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']');
const LAZY = { spots: SC.spots, steps: [{ kind: 'shoot', who: 'O1' }] };
const NO_SCREEN = { spots: SC.spots, goAt: 6, steps: [{ kind: 'move', who: 'O3', pts: [P(10, 14), P(22, 7)] }, { kind: 'shoot', who: 'O1' }] };
const PIN_OLD = LEGACY_STARTERS[0];
const PLAYS = [...STARTERS.map(s => [s.id, s.play]), ['lazy', LAZY], ['lazy late', { ...LAZY, goAt: 6 }], ['no screen', NO_SCREEN], ['too late', { ...starterPlay('pin-down'), goAt: 4 }], ['at once', { ...starterPlay('pin-down'), goAt: 22 }]];
const SCREEN_WORDS = /switch|fought over|went under/i;

test('every run has a film room line: short, plain, and about that run', () => {
  const keys = {};
  for (const [id, play] of PLAYS) for (const scheme of [undefined, ...DEFENSES]) for (let i = 1; i <= 25; i++) {
    const r = simulate(SC, play, seedOf(i), scheme ? { scheme } : {}), f = filmOf(SC, r);
    assert.ok(f && f.text, id + ' has a line');
    keys[f.key] = (keys[f.key] || 0) + 1;
    assert.equal(filmLine(SC, r), f.text);
    assert.ok(f.text.length <= 100, f.text.length + ': ' + f.text);
    assert.ok(!DASH.test(f.text) && !/\s{2}/.test(f.text));
    const sentences = f.text.split(/(?<=[.])\s+/);
    assert.ok(sentences.length <= 3 && sentences.every(t => t.split(' ').length <= 12 && /[.]$/.test(t)), f.text);
    // about this run
    const used = r.screens.length > 0;
    if (SCREEN_WORDS.test(f.text)) assert.ok(used, id + ': a screen scheme named with no screen used: ' + f.text);
    if (/^switch/.test(f.key)) assert.ok(r.scheme === 'switch' || r.scheme === 'matchup');
    if (/^over/.test(f.key)) assert.equal(r.scheme, 'over');
    if (/^under/.test(f.key)) assert.equal(r.scheme, 'under');
    if (ZONE_SOFT[f.key]) { assert.equal(r.scheme, f.key); assert.ok(f.text.includes(ZONE_SOFT[f.key].name + ' zone') && f.text.includes(ZONE_SOFT[f.key].soft)); }
    if (/-roll(-big)?$/.test(f.key)) assert.ok(r.screens.some(s => s.screener === r.shooter), 'the shooter set the screen');
    if (f.key === 'switch-roll') assert.ok(r.shot.byArch === 'PG' || r.shot.byArch === 'SG', 'a small on the roller: ' + r.shot.byArch);
    if (f.key === 'early' || f.key === 'early-won') {
      assert.ok(r.answer && f.text.includes('with ' + r.shotAt.toFixed(1) + ' left') && f.text.includes('Under ' + SC.winWindow.toFixed(1)), f.text);
      assert.equal(f.key === 'early-won', r.outcome === 'win');
    }
    if (f.key === 'bailout') assert.ok(r.shot.bailout);
    if (f.key === 'clock') assert.ok(!r.shot);
    if (f.key === 'lane' || f.key === 'long-pass') { assert.equal(r.how, 'turnover'); assert.equal(f.key === 'long-pass', !!r.passes[r.passes.length - 1].long); }
    if (f.key === 'no-screen') assert.ok(!used && !ZONE_SOFT[r.scheme]);
  }
  for (const k of ['switch', 'switch-roll', 'over', 'over-roll', 'under-open', 'zone23', 'zone131', 'zone32', 'no-screen', 'bailout', 'early']) assert.ok(keys[k] > 0, 'the line ' + k + ' was seen: ' + JSON.stringify(keys));
  assert.equal(filmOf(SC, null), null);
  assert.equal(filmLine(SC, { preview: true }), '');
});

test('down 3, a made two gets the line about the three, with the game\'s own number', () => {
  const d3 = scenarioFor(SC, { down: 3 });
  let seen = 0;
  // O1 drives to the elbow and pulls up: a two (a starter's corners are threes since 2026-12-21)
  const elbow = { goAt: 7, spots: SC.spots, steps: [{ kind: 'move', who: 'O1', pts: [P(19, 19)], beat: 1 }, { kind: 'shoot', who: 'O1', beat: 1 }] };
  for (let i = 1; i <= 200 && !seen; i++) {
    const r = simulate(d3, elbow, seedOf(i));
    if (r.how !== 'short') continue;
    seen++;
    assert.equal(filmLine(d3, r), 'Down 3, a two was never enough. Draw it for three.');
  }
  assert.ok(seen, 'a made two down 3 was seen');
});

test('what the film room teaches is what the sim does', () => {
  const runs = (play, scheme, n = 80) => { const out = []; for (let i = 1; i <= n; i++) out.push(simulate(SC, play, seedOf(i), { scheme })); return out; };
  const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
  // going under gives the shooter room; fighting over does not
  const openOf = scheme => mean(runs(PIN_OLD, scheme).filter(r => r.shooter === 'O2' && !r.shot.bailout).map(r => r.shot.open));
  assert.ok(openOf('under') >= 6 && openOf('under') > openOf('over') + 2, 'under ' + openOf('under') + ' vs over ' + openOf('over'));
  // fighting over leaves the roll: with a roller drawn, he gets it
  const over = runs(starterPlay('pin-down'), 'over');
  assert.ok(over.filter(r => r.shooter === 'O5').length >= 60, 'over: the roll');
  // a switch puts a small on the roller
  const sw = runs(starterPlay('floppy'), 'switch').filter(r => r.shooter === 'O3' && r.shot.zone === 'rim');
  assert.ok(sw.length >= 60 && sw.every(r => r.shot.byArch === 'SG' || r.shot.byArch === 'PG'), 'switch: a guard on the roller ' + sw.length);
  // and the roll beats the switch more than it beats going under
  const rate = (play, scheme) => runs(play, scheme, 120).filter(r => r.outcome === 'win').length / 120;
  assert.ok(rate(starterPlay('spain'), 'switch') > rate(starterPlay('spain'), 'under') + 0.1);
});

test('each zone is soft where the film room says', () => {
  // a spot-up at one place: one pass, one shot, the rest of the floor out of the way
  const look = (zone, who, at, o1) => {
    const spots = { O1: o1 || P(25, 31), O2: P(8, 22), O3: P(42, 22), O4: P(12, 8), O5: P(15, 12) };
    spots[who] = at;
    const play = { spots, goAt: 5, steps: [{ kind: 'pass', from: 'O1', to: who }, { kind: 'shoot', who }] };
    const open = [];
    for (let i = 1; i <= 30; i++) { const r = simulate(SC, play, seedOf(i), { scheme: zone }); if (r.shooter === who && r.shot && !r.shot.bailout) open.push(r.shot.open); }
    return open.length >= 20 ? open.reduce((s, v) => s + v, 0) / open.length : 0;
  };
  const SPOT = { wing: ['O2', P(44, 20)], top: ['O2', P(25, 30), P(40, 25)], corner: ['O2', P(47.5, 4)], highpost: ['O4', P(25, 19)] };
  const at = (zone, name) => look(zone, ...SPOT[name]);
  assert.deepEqual(Object.keys(ZONE_SOFT), ['zone23', 'zone131', 'zone32']);
  assert.match(ZONE_SOFT.zone23.soft, /wings.*top/);
  assert.ok(at('zone23', 'wing') >= 4 && at('zone23', 'top') >= 4, '2-3: wing ' + at('zone23', 'wing') + ' top ' + at('zone23', 'top'));
  assert.ok(at('zone23', 'corner') < 4, '2-3: the corner is covered, so the line does not send you there');
  assert.match(ZONE_SOFT.zone131.soft, /corners/);
  assert.ok(at('zone131', 'corner') >= 6 && at('zone131', 'wing') < 4 && at('zone131', 'top') < 4, '1-3-1: corner ' + at('zone131', 'corner'));
  assert.match(ZONE_SOFT.zone32.soft, /corners.*high post/);
  assert.ok(at('zone32', 'corner') >= 4 && at('zone32', 'highpost') >= 4 && at('zone32', 'wing') < 4, '3-2: corner ' + at('zone32', 'corner') + ' high post ' + at('zone32', 'highpost'));
});
