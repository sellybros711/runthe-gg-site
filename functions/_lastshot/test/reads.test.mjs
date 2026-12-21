/* THE OPTIONS AND THE READ (the owner, 2026-11-26). Every drawn play has
 * scoring options, the clipboard lists them, and at the decision moment the
 * man with the ball goes to the open one, read off the real defense:
 *
 *   optionsOf      pure, the drawn Shoot first, every starter has two or more
 *   the read       follows the defense: going under the Pin-down it is O2,
 *                  fighting over it is O5 on the roll, and different seeds of
 *                  one play end with different shooters
 *   determinism    the same seed and play give the same run, the look ahead
 *                  draws nothing and leaves nothing behind
 *   the order      a coach's read order (play.reads) is a progression: the
 *                  first good enough look in his order, a covered one passed up,
 *                  and a play with no order runs exactly as it did */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENARIO as SC } from '../scenario.js';
import { simulate, winOf } from '../sim.js';
import { optionsOf, optionLine, deciderOf, choose, readCaption, worthOf, laneRisk, MAX_OPTIONS, hasReadOrder, moveRead, cleanReads, passedUp, listWho, READ_NOTE } from '../reads.js';
import { STARTERS, starterPlay, isStarter } from '../starters.js';
import { scenarioFor, playKey, shapeKey } from '../playbook.js';
import { cleanPlay as dailyClean, replay, dailyConfig, dailyScenario, scoreOf } from '../daily.js';
import { cleanPlay as storedClean } from '../ladder-ui.js';
import { encode, decode, resultOf } from '../challenge.js';

const P = (x, y) => ({ x, y });
const seedOf = i => (i * 2654435761) >>> 0;
const DASH = new RegExp('[' + String.fromCharCode(0x2013, 0x2014) + ']');
const PIN = () => starterPlay('pin-down');

test('optionsOf: the drawn Shoot is option 1, every starter has more than one', () => {
  for (const s of STARTERS) {
    const o = optionsOf(SC, s.play), shooter = s.play.steps.find(x => x.kind === 'shoot').who;
    assert.ok(o.length >= 2 && o.length <= MAX_OPTIONS, s.id + ' ' + o.length);
    assert.equal(o[0].who, shooter, s.id + ' option 1 is the drawn shooter');
    assert.equal(o[0].call, true);
    assert.deepEqual(o.map(x => x.n), o.map((x, k) => k + 1));
    assert.equal(new Set(o.map(x => x.who)).size, o.length, s.id + ' one line a man');
    for (const x of o) {
      assert.ok(x.label && x.label.length <= 34 && !DASH.test(x.label), s.id + ' ' + x.label);
      assert.ok(optionLine(x).startsWith(x.n + ' ' + x.who + ' '));
      assert.ok(Number.isFinite(x.at.x) && Number.isFinite(x.at.y));
    }
  }
  const pin = optionsOf(SC, PIN());
  assert.equal(optionLine(pin[0]), '1 O2 wing three off the pin-down');
  assert.equal(optionLine(pin[1]), '2 O5 roll to the rim');
  assert.ok(pin.some(x => x.who === 'O1' && x.label === 'pull-up three'), 'the handler is an option');
  const spain = optionsOf(SC, starterPlay('spain'));
  assert.equal(spain[0].who, 'O5');
  /* was /rim/: the Spain big rolls off a back screen, not a UCLA cut (QA, 2026-12-10) */
  assert.equal(spain[0].label, 'roll off the back screen');
});

test('optionsOf is pure, and a play with no action has only the man with the ball', () => {
  const p = PIN(), before = JSON.stringify(p);
  assert.deepEqual(optionsOf(SC, p), optionsOf(SC, p));
  assert.equal(JSON.stringify(p), before, 'the play is not touched');
  const lazy = { spots: SC.spots, steps: [{ kind: 'shoot', who: 'O1' }] };
  assert.deepEqual(optionsOf(SC, lazy).map(o => o.who), ['O1']);
  // no Shoot yet: ranked by design, still one man a line
  const noShot = { spots: SC.spots, steps: PIN().steps.filter(s => s.kind !== 'shoot') };
  const o = optionsOf(SC, noShot);
  assert.ok(o.length >= 2 && !o.some(x => x.call));
  for (let k = 1; k < o.length; k++) assert.ok(o[k - 1].design >= o[k].design, 'ranked by design');
  for (const junk of [null, {}, { spots: SC.spots }]) assert.deepEqual(optionsOf(SC, junk), []);
  // the decider: the passer of the last pass, or the shooter himself
  assert.deepEqual(deciderOf(SC, PIN()), { who: 'O1', call: 'O2', pass: 3 });
  assert.deepEqual(deciderOf(SC, lazy), { who: 'O1', call: 'O1', pass: -1 });
});

test('worth: down 1 any make, down 2 a two is the coin, down 3 a two is nothing', () => {
  assert.equal(worthOf(SC, 2), 1);
  const d2 = scenarioFor(SC, { down: 2 }), d3 = scenarioFor(SC, { down: 3 });
  assert.equal(worthOf(d2, 2), SC.tuning.overtimeWin); assert.equal(worthOf(d2, 3), 1);
  assert.equal(worthOf(d3, 2), 0); assert.equal(worthOf(d3, 3), SC.tuning.overtimeWin);
  // with time left their answer comes off it
  assert.equal(winOf(SC, 2, 3), 1);
  assert.ok(winOf(SC, 2, 8) < 0.7 && winOf(SC, 2, 8) > 0.3);
  assert.equal(optionsOf(d3, PIN()).filter(o => o.points === 2 && !o.call).length, 0, 'down 3, no two is an option');
});

test('the read follows the defense: under it is O2, over the top it is O5', () => {
  const by = scheme => { const out = []; for (let i = 1; i <= 40; i++) out.push(simulate(SC, PIN(), seedOf(i), { scheme })); return out; };
  const under = by('under'), over = by('over');
  for (const r of under) if (r.shot && !r.shot.bailout) { assert.equal(r.shooter, 'O2'); assert.equal(r.read.why, 'call'); }
  const o5 = over.filter(r => r.shooter === 'O5');
  assert.ok(o5.length >= 32, 'over: O5 shot ' + o5.length + ' of 40');
  for (const r of o5) {
    assert.equal(r.read.call, 'O2'); assert.equal(r.read.pick, 'O5'); assert.notEqual(r.read.why, 'call');
    const c = r.read.options.find(x => x.who === 'O2'), p = r.read.options.find(x => x.who === 'O5');
    assert.ok(p.value > c.value, 'the pick is the better look ' + p.value + ' vs ' + c.value);
    /* the word for O2 is his ring's (QA, 2026-12-10): covered under 2 ft, a hand up under 4 */
    assert.match(r.read.text, /^(They fought over\. O2 (covered|hand up)\. O5 (open|the best look)|O2 open\. O5 the better look)\.$/);
    assert.equal(/covered/.test(r.read.text), c.open < 2, 'covered only when he is: ' + c.open);
    assert.ok(r.events.some(e => e.read && e.text === r.read.text), 'the caption says it');
    assert.match(r.reason, /^(O2 (was covered|had a hand up)\. O1 found O5|O5 was the better look\. O1 found him)\. O5 \(C\) was /);
    assert.ok(r.passes.some(p => p.from === 'O1' && p.to === 'O5'), 'the pass went to O5');
    assert.ok(!r.passes.some(p => p.to === 'O2'), 'and not to O2');
  }
  // the look the read saw is the look he got: the sim looks ahead with itself
  for (const r of [...under, ...over]) if (r.shot && !r.shot.bailout && r.read) {
    const seen = r.read.options.find(x => x.who === r.shooter);
    assert.ok(Math.abs(seen.p - r.shot.p) < 0.02, r.shooter + ' read ' + seen.p + ' shot ' + r.shot.p);
  }
});

test('one play, different seeds, different shooters', () => {
  const seen = {};
  for (let i = 1; i <= 200; i++) { const r = simulate(SC, PIN(), seedOf(i)); seen[r.shooter] = (seen[r.shooter] || 0) + 1; }
  assert.ok((seen.O2 || 0) >= 40 && (seen.O5 || 0) >= 40, JSON.stringify(seen));
  // and the same switch can go either way, off where the defense ended up
  const sw = new Set(); for (let i = 1; i <= 60; i++) sw.add(simulate(SC, PIN(), seedOf(i), { scheme: 'switch' }).shooter);
  assert.ok(sw.has('O2') && sw.has('O5'), [...sw].join(' '));
});

test('determinism: same seed, same run, and the look ahead draws nothing', () => {
  for (const s of STARTERS) for (const seed of [1, 7, 99, 123456789]) {
    assert.equal(JSON.stringify(simulate(SC, s.play, seed)), JSON.stringify(simulate(SC, s.play, seed)), s.id + ' ' + seed);
  }
  const real = Math.random;
  Math.random = () => { throw new Error('Math.random called'); };
  try { for (const s of STARTERS) simulate(SC, s.play, 5); } finally { Math.random = real; }
  // a read leaves the run's own rolls where they were: their answer is the last draw either way
  const r = simulate(SC, PIN(), seedOf(3), { scheme: 'over' });
  assert.ok(r.read && Array.isArray(r.read.options) && r.read.options.length === optionsOf(SC, PIN()).length);
  // a preview never reads
  const pv = simulate(SC, { spots: SC.spots, steps: PIN().steps.slice(0, 3) }, 1, { preview: true });
  assert.equal(pv.read, undefined);
});

test('the lane risk the read weighs is the one the throw rolls', () => {
  for (let i = 1; i <= 30; i++) {
    const r = simulate(SC, PIN(), seedOf(i));
    if (!r.read || r.read.pick === r.read.by) continue;
    const pass = r.passes.find(p => p.to === r.read.pick);
    const seen = r.read.options.find(o => o.who === r.read.pick);
    assert.ok(pass && Math.abs(pass.risk - seen.risk) < 0.02, JSON.stringify(pass) + ' ' + seen.risk);
  }
  const T = SC.tuning;
  assert.equal(laneRisk(T, [], P(25, 31), P(43, 23)).risk, 0);
  assert.ok(laneRisk(T, [{ pos: P(34, 27), man: 'O4' }], P(25, 31), P(43, 23)).risk > 0, 'a man in the lane');
  assert.equal(laneRisk(T, [{ pos: P(34, 27), man: 'O4' }], P(25, 31), P(43, 23), { handoff: true }).risk, 0);
});

test('choose: the call while it is close, the open man when it is not, and the seam for an order', () => {
  const c = (n, who, value, open, call = false) => ({ n, who, value, open, call });
  const call = c(1, 'O2', 0.45, 3.8, true), roll = c(2, 'O5', 0.7, 5.5), spot = c(3, 'O3', 0.3, 7);
  assert.equal(choose([call, roll, spot], 0.9).pick.who, 'O5');
  assert.equal(choose([call, roll, spot], 0.9).why, 'open');
  assert.equal(choose([c(1, 'O2', 0.66, 5, true), roll, spot], 0.9).why, 'call', 'within stay of the best');
  assert.equal(choose([call, c(2, 'O5', 0.6, 2), spot], 0.9).why, 'best', 'nobody open: the best look');
  /* a coach's order: the first one in it that is at least orderStay of the
     best look (was, as an unwired seam: the first one open by 4 ft) */
  const third = choose([call, roll, spot], 0.9, [3, 2, 1], 0.75);
  assert.equal(third.pick.who, 'O5', 'O3 is open but a far worse look than O5: passed up');
  assert.equal(third.why, 'order'); assert.equal(third.rank, 2);
  const fair = choose([call, roll, c(3, 'O3', 0.55, 7)], 0.9, [3, 2, 1], 0.75);
  assert.equal(fair.pick.who, 'O3', 'a fair first read gets it over a better second'); assert.equal(fair.rank, 1);
  assert.equal(choose([call, c(2, 'O5', 0.7, 2), c(3, 'O3', 0.3, 2)], 0.9, [3, 1, 2], 0.75).rank, 3, 'two passed up');
  assert.equal(choose([call, roll, spot], 0.9, [3, 2, 1], 1).pick.who, 'O5', 'the best look always ends the progression');
  assert.equal(choose([], 0.9), null);
  const text = readCaption({ by: 'O1', pick: 'O5', why: 'open', options: [{ who: 'O2', call: true, open: 1.5 }, { who: 'O5', open: 5 }] }, 'They switched.');
  assert.equal(text, 'They switched. O2 covered. O5 open.');
  assert.equal(readCaption({ by: 'O1', pick: 'O1', why: 'best', options: [{ who: 'O2', call: true, open: 1 }, { who: 'O1', open: 3 }] }, null), 'O2 covered. O1 keeps it.');
  assert.equal(readCaption({ by: 'O1', pick: 'O2', why: 'call', options: [{ who: 'O2', call: true, open: 3 }] }, null), null);
});

test('read copy: short, no dashes', () => {
  for (const s of STARTERS) for (let i = 1; i <= 40; i++) {
    const r = simulate(SC, s.play, seedOf(i));
    const all = r.reason + ' ' + r.events.map(e => e.text).join(' ') + ' ' + (r.read ? r.read.options.map(o => o.label).join(' ') : '');
    assert.ok(!DASH.test(all), all);
    if (r.read && r.read.text) assert.ok(r.read.text.length <= 48 && r.read.text.split('. ').every(t => t.split(' ').length <= 4), r.read.text);
  }
});

/* ---------- the coach's read order (2026-12-10) ---------- */
const ORD = (reads, id = 'pin-down') => ({ ...starterPlay(id), reads });

test('read order: play.reads renumbers the options, and the game order is no order', () => {
  const game = optionsOf(SC, PIN()).map(o => o.who);
  assert.equal(hasReadOrder(SC, PIN()), false);
  const p = ORD(['O5', 'O2']), o = optionsOf(SC, p);
  assert.equal(hasReadOrder(SC, p), true);
  assert.deepEqual(o.map(x => x.who), ['O5', 'O2', ...game.filter(w => w !== 'O5' && w !== 'O2')], 'named first, the rest in the game order');
  assert.deepEqual(o.map(x => x.n), [1, 2, 3, 4, 5]);
  assert.equal(o[1].call, true, 'the drawn shot is still marked');
  assert.equal(optionLine(o[0]), '1 O5 roll to the rim');
  // the game's own order, a stale id, garbage: none of them is an order
  for (const r of [game, game.slice(0, 2), ['O2'], [], null, 'O5', ['O9'], ['O5', 'O5'], [1, 2], ['O1', 'O2', 'O3', 'O4', 'O5', 'O1']]) {
    assert.equal(hasReadOrder(SC, ORD(r)), false, JSON.stringify(r));
    assert.deepEqual(optionsOf(SC, ORD(r)), optionsOf(SC, PIN()), JSON.stringify(r));
  }
  assert.equal(cleanReads(['O5', 'O2']).join(), 'O5,O2'); assert.equal(cleanReads(['O5', 'X2']), null); assert.equal(cleanReads({}), null);
  // one option only: nothing to order
  assert.equal(hasReadOrder(SC, { spots: SC.spots, steps: [{ kind: 'shoot', who: 'O1' }], reads: ['O2', 'O1'] }), false);
});

test('read order: moveRead goes one place up or down, and back to the game order', () => {
  const p = PIN(), game = optionsOf(SC, p).map(o => o.who);
  const up = moveRead(SC, p, game[1], -1);
  assert.deepEqual(optionsOf(SC, up).map(o => o.who).slice(0, 2), [game[1], game[0]]);
  assert.equal(p.reads, undefined, 'the play passed in is not touched');
  assert.equal(moveRead(SC, up, game[1], 1).reads, undefined, 'moved back: the game order, nothing kept');
  assert.equal(moveRead(SC, up, null, 0).reads, undefined, 'reset');
  assert.deepEqual(optionsOf(SC, moveRead(SC, p, game[0], -1)), optionsOf(SC, p), 'the top cannot go up');
  assert.deepEqual(optionsOf(SC, moveRead(SC, p, game[game.length - 1], 1)), optionsOf(SC, p), 'the bottom cannot go down');
  assert.deepEqual(optionsOf(SC, moveRead(SC, p, 'O9', 1)), optionsOf(SC, p));
  let q = p; for (let k = 0; k < 4; k++) q = moveRead(SC, q, game[4], -1);
  assert.equal(optionsOf(SC, q)[0].who, game[4], 'four taps up is first');
  assert.ok(READ_NOTE.length <= 60 && !DASH.test(READ_NOTE));
});

test('read order: no order is exactly the old run, same order same run', () => {
  const game = optionsOf(SC, PIN()).map(o => o.who);
  for (const seed of [1, 7, 99, 123456789]) {
    const plain = JSON.stringify(simulate(SC, PIN(), seed));
    assert.equal(JSON.stringify(simulate(SC, ORD(game), seed)), plain, 'the game order spelled out');
    assert.equal(JSON.stringify(simulate(SC, ORD(['O9']), seed)), plain, 'garbage');
    assert.equal(simulate(SC, PIN(), seed).read.order, undefined);
    const p = ORD(['O5', 'O2']);
    assert.equal(JSON.stringify(simulate(SC, p, seed)), JSON.stringify(simulate(SC, p, seed)));
  }
});

test('read order: the order matters, and a covered first read is passed up', () => {
  const count = (play, n = 200) => { const by = {}, runs = []; for (let i = 1; i <= n; i++) { const r = simulate(SC, play, seedOf(i)); by[r.shooter] = (by[r.shooter] || 0) + 1; runs.push(r); } return { by, runs }; };
  const game = count(PIN()), five = count(ORD(['O5', 'O2']));
  assert.ok(five.by.O5 >= game.by.O5 + 30, 'O5 first: he shoots more, ' + five.by.O5 + ' vs ' + game.by.O5);
  assert.ok((five.by.O2 || 0) >= 20, 'and a covered roll is still passed up for O2: ' + five.by.O2);
  for (const r of five.runs) if (r.read) {
    assert.equal(r.read.order, true);
    const pick = r.read.options.find(o => o.who === r.read.pick), best = Math.max(...r.read.options.map(o => o.value));
    assert.equal(pick.n, r.read.rank, 'the rank is his place in the order');
    assert.ok(pick.value >= best * SC.tuning.readOrderStay - 0.002, 'a good enough look: ' + pick.value + ' of ' + best);
    for (const o of r.read.options) if (o.n < pick.n) assert.ok(o.value < best * SC.tuning.readOrderStay + 0.002, o.who + ' ahead of him was not');
    const up5 = r.read.options.find(o => o.who === 'O5'), w5 = up5.late ? 'late' : up5.open < 2 ? 'covered' : up5.open < 4 ? 'hand up' : 'passed up';
    if (r.read.rank === 1) { assert.equal(r.read.text, 'O5 was the first read.'); if (r.shooter === 'O5' && !r.shot.bailout) assert.match(r.reason, /^O5 was the first read\. O5 \(C\) was /); }
    if (r.read.rank === 2) {
      assert.equal(r.read.text, 'O5 ' + w5 + '. O2 was the second read.');
      if (r.shooter === 'O2' && !r.shot.bailout) assert.match(r.reason, /^O5 (was covered|had a hand up|was late|was passed up)\. O2 was the second read\. O2 \(SG\) was /);
      assert.ok(r.events.some(e => e.read && e.text === r.read.text), 'the caption says it');
    }
  }
  // a pull-up three the defense is sitting on, put first: he looks, and moves on
  const one = count(ORD(['O1', 'O2', 'O5']));
  assert.ok((one.by.O1 || 0) <= 10, 'a covered first read does not shoot: ' + JSON.stringify(one.by));
  const third = one.runs.find(r => r.read && r.read.rank === 3);
  assert.ok(third, 'some run gets to the third read');
  assert.match(third.read.text, /^O1 and O2 (covered|hand up|passed up)\. O5 was the third read\.$/);
  assert.match(third.reason, /^O1 and O2 (were covered|had a hand up|were passed up)\. O5 was the third read\. /);
  for (const r of one.runs) if (r.read && r.read.text) assert.ok(r.read.text.length <= 48 && !DASH.test(r.read.text + r.reason), r.read.text);
  assert.deepEqual(passedUp(third.read), ['O1', 'O2']);
  assert.equal(listWho(['O1', 'O2', 'O5']), 'O1, O2 and O5');
  // the first read is the drawn shot: the play ran as drawn, nothing to say
  assert.equal(readCaption({ order: true, rank: 1, by: 'O1', pick: 'O2', options: [{ n: 1, who: 'O2', call: true }, { n: 2, who: 'O5' }] }, null), null);
});

test('read order: it is part of the play key, never of a starter\'s shape', () => {
  const p = ORD(['O5', 'O2']);
  assert.notEqual(playKey(p), playKey(PIN()));
  assert.equal(shapeKey(p), shapeKey(PIN()));
  assert.equal(playKey(PIN()), shapeKey(PIN()), 'a play with no order keys as it always did');
  assert.equal(playKey(ORD(['O9'])), playKey(PIN()));
  for (const s of STARTERS) assert.equal(isStarter({ ...starterPlay(s.id), reads: ['O1', 'O3'] }), true, s.id + ': an order does not make a starter yours');
});

test('read order: it rides in saved plays, the Daily and Beat my play, and old ones still work', () => {
  const p = ORD(['O5', 'O2']);
  // storage (the ladder, the daily's local play)
  assert.deepEqual(storedClean(p).reads, ['O5', 'O2']);
  assert.equal(storedClean({ ...p, reads: ['O9'] }).reads, undefined, 'a bad order is dropped, the play stays');
  assert.equal(storedClean(PIN()).reads, undefined);
  // the Daily: the server runs the order it was sent
  assert.deepEqual(dailyClean(p).reads, ['O5', 'O2']);
  assert.equal(dailyClean({ ...p, reads: ['O5', 'O5'] }), null);
  assert.equal(dailyClean(PIN()).reads, undefined);
  let differ = 0;
  for (const seed of [11, 12, 13, 14, 15, 16, 17, 18]) {
    const cfg = dailyConfig(seed), sc = dailyScenario(cfg), q = { ...p, spots: p.spots };
    const out = replay(seed, [q], cfg), direct = simulate(sc, q, seed);
    assert.equal(out.score, scoreOf(direct), 'the server scores the play with its order');
    assert.equal(out.detail.shooter, direct.shooter);
    if (replay(seed, [PIN()], cfg).detail.shooter !== out.detail.shooter) differ++;
  }
  assert.ok(differ >= 1, 'and the order changed a run');
  // Beat my play
  const base = { clock: 22, down: 1, set: 'box', scheme: null, seed: 4242 };
  const ch = decode(encode({ ...base, play: p }));
  assert.deepEqual(ch.play.reads, ['O5', 'O2']);
  assert.equal(resultOf(ch).score, scoreOf(simulate(SC, p, 4242)));
  const old = encode({ ...base, play: PIN() });
  const json = JSON.parse(Buffer.from(old.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString());
  assert.equal(json.r, undefined, 'a play with no order makes the link it always made');
  assert.equal(decode(old).play.reads, undefined);
  assert.equal(resultOf(decode(old)).score, scoreOf(simulate(SC, PIN(), 4242)));
  const bad = r => Buffer.from(JSON.stringify({ ...json, r })).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  for (const r of ['55', '6', 'abc', 52, '123451', '']) assert.equal(decode(bad(r)), null, 'bad order ' + JSON.stringify(r));
  assert.deepEqual(decode(bad('52')).play.reads, ['O5', 'O2']);
});

/* ---------- from the QA pass, 2026-12-10 ---------- */
import { passedLine, lookOf, readReason, COVERED_FT, OPEN_FT } from '../reads.js';
import { labelsOf } from '../playbook.js';
import { startSpots } from '../defense.js';
import { apart, MIN_APART } from '../board.js';

test('QA 1: "covered" only for a man the ring shows covered', () => {
  assert.equal(COVERED_FT, 2); assert.equal(OPEN_FT, 4);
  const R = (open, extra = {}) => ({ by: 'O1', pick: 'O5', why: 'best', options: [{ who: 'O2', call: true, open, ...extra }, { who: 'O5', open: 5 }] });
  assert.equal(readCaption(R(1.9), 'They switched.'), 'They switched. O2 covered. O5 open.');
  assert.equal(readCaption(R(3.2), 'They switched.'), 'They switched. O2 hand up. O5 open.');
  assert.equal(readCaption(R(4.1), 'They switched.'), 'O2 open. O5 the better look.', 'open: nothing was taken away, so no word on the defense');
  assert.equal(readReason({ ...R(1.9), call: 'O2' }), 'O2 was covered. O1 found O5. ');
  assert.equal(readReason({ ...R(3.2), call: 'O2' }), 'O2 had a hand up. O1 found O5. ');
  assert.equal(readReason({ ...R(4.1), call: 'O2' }), 'O5 was the better look. O1 found him. ');
  // over every starter and seed: the word matches the ring, in the caption and the reason
  let off = 0;
  for (const s of STARTERS) for (let i = 1; i <= 150; i++) {
    const r = simulate(SC, s.play, seedOf(i));
    if (!r.read || r.read.pick === r.read.call || !r.read.text) continue;
    off++;
    const c = r.read.options.find(o => o.call);
    assert.equal(/covered/.test(r.read.text), lookOf(c) === 'covered', s.id + ' ' + i + ': ' + r.read.text + ' at ' + c.open);
    if (r.shooter === r.read.pick && !r.shot.bailout) assert.equal(/was covered/.test(r.reason.split(r.shooter + ' (')[0]), lookOf(c) === 'covered', r.reason);
  }
  assert.ok(off > 50, 'reads off the call were checked: ' + off);
});

test('QA 2: no screen, no word on a screen scheme', () => {
  // O3 cuts to the rim with no screen anywhere; the read goes off the drawn pull-up
  const cut = { spots: SC.spots, goAt: 6, steps: [{ kind: 'move', who: 'O3', pts: [P(10, 14), P(22, 7)] }, { kind: 'shoot', who: 'O1' }] };
  let seen = 0;
  for (const scheme of ['switch', 'over', 'under', 'matchup', 'zone23']) for (let i = 1; i <= 40; i++) {
    const r = simulate(SC, cut, seedOf(i), { scheme });
    assert.equal(r.screens.length, 0);
    const all = (r.read && r.read.text || '') + ' ' + r.reason + ' ' + r.events.map(e => e.text).join(' ');
    assert.ok(!/fought over|switched|went under|Switch on|Went under|Fought over/.test(all), scheme + ': ' + all);
    if (r.read && r.read.text) seen++;
  }
  assert.ok(seen > 0, 'some run read off the call');
});

test('QA 3: a man who gets there after the bail-out mark was late, not covered', () => {
  assert.equal(passedLine([{ who: 'O3', open: 1, late: true }]), 'O3 late.');
  assert.equal(passedLine([{ who: 'O3', open: 1, late: true }], true), 'O3 was late.');
  assert.equal(readCaption({ by: 'O1', pick: 'O5', why: 'best', options: [{ who: 'O3', call: true, open: 0.5, late: true }, { who: 'O5', open: 5 }] }, 'They switched.'), 'They switched. O3 late. O5 open.');
  // the Pin-down started at 5.0: the ball cannot get anywhere and up before the bail-out mark
  let n = 0;
  for (const reads of [null, ['O5', 'O2']]) for (let i = 1; i <= 60; i++) {
    const p = { ...PIN(), goAt: 5 }; if (reads) p.reads = reads;
    const r = simulate(SC, p, seedOf(i));
    if (!r.read || !r.read.text) continue;
    const first = r.read.options.find(o => (reads ? o.n === 1 : o.call));
    if (!first.late || r.read.pick === first.who) continue;
    n++;
    assert.match(r.read.text, new RegExp(first.who + ' late\\.'), r.read.text);
    assert.ok(!/covered|hand up/.test(r.read.text), r.read.text);
    if (r.shooter === r.read.pick && !r.shot.bailout) assert.match(r.reason, new RegExp('^' + first.who + ' was late\\. '), r.reason);
  }
  assert.ok(n >= 10, 'late reads seen: ' + n);
});

test('QA 5: the Spain big rolls off a back screen', () => {
  const sp = starterPlay('spain'), o = optionsOf(SC, sp);
  assert.equal(o[0].label, 'roll off the back screen');
  assert.ok(labelsOf(SC, sp).includes('back screen') && !labelsOf(SC, sp).includes('UCLA screen'));
  for (let i = 1; i <= 30; i++) { const r = simulate(SC, sp, seedOf(i)); assert.ok(!/UCLA/.test(r.reason + r.events.map(e => e.text).join(' ')), r.reason); }
});

test('QA 6: a man screening for nobody is not an option, so the drawn shooter shoots', () => {
  const decoys = { spots: SC.spots, goAt: 8, steps: [{ kind: 'screen', who: 'O5', pts: [P(28, 8)] }, { kind: 'screen', who: 'O4', pts: [P(20, 25)] }, { kind: 'screen', who: 'O3', pts: [P(10, 15)] }, { kind: 'shoot', who: 'O1' }] };
  const o = optionsOf(SC, decoys).map(x => x.who);
  assert.ok(o.includes('O1') && !o.includes('O5') && !o.includes('O4') && !o.includes('O3'), o.join());
  let one = 0, lost = 0, toScreener = 0;
  for (let i = 1; i <= 200; i++) { const r = simulate(SC, decoys, seedOf(i)); if (r.shooter === 'O1') one++; if (r.how === 'turnover') lost++; if (r.passes.some(p => ['O3', 'O4', 'O5'].includes(p.to))) toScreener++; }
  assert.ok(one >= 170, 'O1 takes the shot he was drawn: ' + one + ' of 200 (was 0)');
  assert.equal(toScreener, 0, 'no pass nobody drew to a man holding a screen');
  assert.ok(lost <= 2, 'turnovers ' + lost);
  // a screen somebody uses, or a move after it, makes him an option again
  assert.ok(optionsOf(SC, PIN()).some(x => x.who === 'O5'));
  const used = { spots: SC.spots, steps: [{ kind: 'screen', who: 'O5', pts: [P(35, 10.5)] }, { kind: 'move', who: 'O2', pts: [P(33.5, 9), P(38, 14), P(43, 23)] }, { kind: 'pass', from: 'O1', to: 'O2' }, { kind: 'shoot', who: 'O2' }] };
  assert.ok(optionsOf(SC, used).some(x => x.who === 'O5'), 'his screen was used');
  // and the coach's order still ranks whoever is on the list
  assert.equal(optionsOf(SC, { ...decoys, reads: ['O2', 'O1'] })[0].who, 'O2');
});

test('QA 7: bunched at the tip, nobody jumps, and the board keeps spots apart', () => {
  const bunched = { spots: { O1: P(25, 31), O2: P(24, 12), O3: P(26, 12), O4: P(25, 16), O5: P(25, 4) }, steps: [{ kind: 'shoot', who: 'O1' }] };
  for (const scheme of ['switch', 'over', 'under', 'zone23', 'zone131', 'zone32', 'matchup']) {
    const r = simulate(SC, bunched, 5, { scheme }), a = r.frames[0], b = r.frames[1];
    let jump = 0;
    for (let k = 0; k < 10; k += 2) jump = Math.max(jump, Math.hypot(b.x[k] - a.x[k], b.x[k + 1] - a.x[k + 1]));
    assert.ok(jump < 0.6, scheme + ': the biggest first step is ' + jump.toFixed(2) + ' ft (was 1.72)');
    // nobody starts inside anybody
    for (let i = 0; i < 10; i += 2) for (let j = i + 2; j < 10; j += 2) assert.ok(Math.hypot(a.x[i] - a.x[j], a.x[i + 1] - a.x[j + 1]) > 1.6, scheme + ' defenders apart');
  }
  // the clipboard shows them where the sim starts them
  const xs = startSpots(SC, bunched), f0 = simulate(SC, bunched, 5, { scheme: 'over' }).frames[0];
  Object.keys(SC.matchups).forEach((id, k) => assert.ok(Math.hypot(xs[id].x - f0.x[2 * k], xs[id].y - f0.x[2 * k + 1]) < 0.02, id));
  // a roomy floor is untouched: the starters run as they did
  assert.equal(simulate(SC, PIN(), 7, { scheme: 'over' }).frames[0].x.join(), Object.values(startSpots(SC, PIN())).flatMap(p => [Math.round(p.x * 100) / 100, Math.round(p.y * 100) / 100]).join());
  // a dragged spot never lands on a teammate
  const sp = SC.spots;
  const on = apart({ ...sp.O5 }, 'O2', sp);
  assert.ok(on && Math.hypot(on.x - sp.O5.x, on.y - sp.O5.y) >= MIN_APART - 1e-6, 'dropped on O5: pushed off');
  const near = apart({ x: sp.O5.x + 1, y: sp.O5.y }, 'O2', sp);
  assert.ok(Math.hypot(near.x - sp.O5.x, near.y - sp.O5.y) >= MIN_APART - 1e-6);
  assert.deepEqual(apart({ x: 40, y: 25 }, 'O2', sp), { x: 40, y: 25 }, 'room: left alone');
});
