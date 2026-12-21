/* Stop the Push: the rules (push.js), and the tune that makes a streak worth something.
 *
 *   node --test 4th-and-what/test/push.test.mjs
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const P = require('../push.js');

test('a snap is the same for the same seed, and the snap comes on a call', () => {
  assert.deepEqual(P.snap(42), P.snap(42));
  let leaps = 0, fakes = 0;
  for (let i = 1; i <= 2000; i++) {
    const s = P.snap(i * 977);
    const at = s.calls.filter((c) => c.snap);
    assert.equal(at.length, 1, 'one snap');
    assert.equal(at[0].t, s.snapAt);
    for (let k = 1; k < s.calls.length; k++) assert.ok(s.calls[k].t > s.calls[k - 1].t, 'the count only moves forward');
    if (s.fake) { const f = s.calls.findIndex((c) => c.fake); assert.ok(f >= 0 && s.calls[f].t < s.snapAt, 'the hard count comes before the snap'); fakes++; }
    if (s.look === 'leap') leaps++;
    assert.ok(s.base >= P.CFG.base[0] && s.base <= P.CFG.base[1]);
  }
  assert.ok(Math.abs(leaps / 2000 - P.CFG.leap) < 0.04, 'the leap share: ' + leaps);
  assert.ok(Math.abs(fakes / 2000 - P.CFG.fake) < 0.04, 'the hard count share: ' + fakes);
});

test('the get off: early is offside, then great, good and late', () => {
  const s = P.snap(7);
  assert.equal(P.getOff(s, s.snapAt - 0.01).grade, 'offside');
  assert.equal(P.getOff(s, s.snapAt + P.CFG.great).grade, 'great');
  assert.equal(P.getOff(s, s.snapAt + P.CFG.good).grade, 'good');
  assert.equal(P.getOff(s, s.snapAt + P.CFG.good + 0.01).grade, 'late');
  assert.equal(P.getOff(s, null).grade, 'late', 'no jump at all is late');
});

test('the pile: taps push back, and it ends stuffed or converted', () => {
  const s = P.snap(11);
  const run = (rate) => { const st = P.pile(s, 'low', 'good'); while (!st.over) P.drive(st, 1 / 60, rate); return st; };
  const none = run(0), lots = run(40);
  assert.ok(none.p > lots.p, 'tapping holds them back');
  assert.equal(lots.over, 'stuffed'); assert.ok(lots.p >= -1, 'never past a yard lost');
  assert.ok(['stuffed', 'converted'].includes(none.over));
});

/* The tune (2026-12-05). Taps a second held steady, ramped over the first half second the way a
   thumb gets going. Seven taps a second is a quick phone tapper. A retune moves these bands on purpose. */
function stopRate(pick, grade, rate) {
  let w = 0; const N = 3000;
  for (let i = 1; i <= N; i++) {
    const s = P.snap(i * 7919), f = typeof pick === 'function' ? pick(s) : pick;
    const st = P.pile(s, f, grade);
    while (!st.over) P.drive(st, 1 / 60, Math.min(rate, (st.t / 0.5) * rate));
    if (st.over === 'stuffed') w++;
  }
  return w / N;
}
test('the tune: a good front and a good jump stop it often, never always', () => {
  const read = (s) => (s.look === 'leap' ? 'top' : 'low');
  const lowGood = stopRate('low', 'good', 7), readGreat = stopRate(read, 'great', 7), lowLate = stopRate('low', 'late', 7);
  const gapGreat = stopRate('gap', 'great', 7), gapLate = stopRate('gap', 'late', 7), idle = stopRate('low', 'good', 0);
  assert.ok(lowGood > 0.3 && lowGood < 0.55, 'get low, good jump: ' + lowGood);
  assert.ok(readGreat > 0.65 && readGreat < 0.9, 'read the QB, great jump: ' + readGreat);
  assert.ok(lowLate < 0.25, 'late off the ball: ' + lowLate);
  assert.ok(gapGreat > lowGood && gapLate < lowLate, 'the A-gaps are the gamble: ' + gapGreat + ' / ' + gapLate);
  assert.ok(idle < lowGood - 0.15, 'tapping matters: ' + idle);
  assert.ok(stopRate('low', 'good', 11) > lowGood, 'faster taps, more stops');
});

test('the words are read off the snap, with no dashes', () => {
  assert.equal(P.shortText(0.99), 'Short by an inch');
  assert.equal(P.shortText(0.8), 'Short by 7 inches');
  assert.equal(P.shortText(0.65), 'Short by a foot');
  assert.equal(P.shortText(0.2), 'Short by 2 feet');
  assert.equal(P.shortText(-0.3), 'Stuffed for a loss');
  for (let i = 1; i < 200; i++) {
    const s = P.snap(i);
    for (const f of P.FRONTS) for (const g of ['great', 'good', 'late', 'offside']) for (const over of ['stuffed', 'converted']) {
      const w = P.why(s, f, { grade: g, d: 0.1 }, { over, p: 0.5 });
      assert.ok(w && ![8211, 8212].some((c) => w.includes(String.fromCharCode(c))), w);
    }
  }
});

/* Today's push (v2, 2026-12-10): the day's first streak is the same for everybody */
test("today's push: the seeds hold for a day and move with k and with the day", () => {
  const d = '2026-12-10', e = '2026-12-11';
  assert.equal(P.dailySeed(d, 0), P.dailySeed(d, 0), 'the same day and k, the same seed');
  assert.deepEqual(P.snap(P.dailySeed(d, 3)), P.snap(P.dailySeed(d, 3)), 'and the same push');
  const ks = new Set(); for (let k = 0; k < 50; k++) ks.add(P.dailySeed(d, k));
  assert.equal(ks.size, 50, 'every push of the streak has its own seed');
  for (let k = 0; k < 50; k++) assert.notEqual(P.dailySeed(d, k), P.dailySeed(e, k), 'tomorrow is new: push ' + k);
  for (let k = 0; k < 50; k++) { const x = P.dailySeed(d, k); assert.ok(Number.isInteger(x) && x >= 0 && x < 2 ** 32); }
});

test('the share line: the day or Practice, the streak, the url, and no dashes', () => {
  assert.equal(P.shareText({ daily: true, day: '2026-12-10', row: 4 }), 'Stop the Push · Dec 10 · 4 stops in a row\nhttps://runthe.gg/4th-and-what');
  assert.equal(P.shareText({ daily: false, day: '2026-12-10', row: 1 }).split('\n')[0], 'Stop the Push · Practice · 1 stop');
  assert.equal(P.shareText({ daily: true, day: '2027-01-02', row: 0 }).split('\n')[0], 'Stop the Push · Jan 2 · No stops');
  for (let n = 0; n < 30; n++) for (const daily of [true, false]) {
    const t = P.shareText({ daily, day: '2026-12-' + String(1 + n).padStart(2, '0'), row: n });
    assert.ok(![8211, 8212].some((c) => t.includes(String.fromCharCode(c))), t);
    assert.ok(!/\d{4}-\d{2}-\d{2}/.test(t), 'the date reads like a date: ' + t);
  }
});
