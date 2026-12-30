/* The making of a drink, the sums behind it (tally.js): the meter, the points in the air, one card for many, who came where, and when. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { STATS, fillOf, split, createTally, flight, HOP, REST, stackOf, listOf, placesOf, ordinal, beats, NIGHT, wayOf, WAYS, back, ease, swell } from '../tally.js';

test('a glass on the meter fills as the drink page\'s bars do, never backward and never over', () => {
  assert.equal(fillOf(0), 0); let was = -1;
  for (let x = 0; x <= 400; x++) { const f = fillOf(x); assert.ok(f >= was && f <= 1); was = f; assert.equal(Math.round(100 * f), Math.min(100, Math.round(103 * x / (x + 50)))); }
});
test('points shared out: whole ones, none of them empty, and they add up', () => {
  for (let v = 1; v <= 30; v++) for (let n = 1; n <= 6; n++) { const p = split(v, n); assert.equal(p.reduce((a, b) => a + b, 0), v); assert.ok(p.every(q => q >= 1)); assert.ok(p.length <= n && Math.max(...p) - Math.min(...p) <= 1); }
});
test('the meter shows a point when it lands and not before, and ends at what the rules say', () => {
  const T = createTally([5, 0, 0, 0]); T.set([9, 0, 3, 0]); T.fly(0, 4); T.fly(2, 3); assert.deepEqual(T.all(), [5, 0, 0, 0]);
  T.land(0, 4); assert.deepEqual(T.all(), [9, 0, 0, 0]); T.land(2, 3); assert.deepEqual(T.all(), [9, 0, 3, 0]);
  T.land(2, 3); assert.deepEqual(T.all(), [9, 0, 3, 0]);                    // one landed twice adds nothing
  T.fly(1, 50); assert.deepEqual(T.all(), [9, 0, 3, 0]); T.ground(); assert.deepEqual(T.all(), T.x);   // more in the air than there is: never under nothing
});
test('a point leaves the head, hops up, and ends in the glass, with no jump on the way', () => {
  for (const [x0, y0, x1, y1] of [[200, 380, 300, 110], [60, 700, 340, 80], [700, 60, 760, 20]]) {
    const a = flight(0, x0, y0, x1, y1), b = flight(1, x0, y0, x1, y1); assert.deepEqual([Math.round(a[0]), Math.round(a[1])], [x0, y0]); assert.deepEqual([Math.round(b[0]), Math.round(b[1])], [x1, y1]); assert.ok(flight(HOP, x0, y0, x1, y1)[1] < y0 - 40);
    let p = a; const far = Math.hypot(x1 - x0, y1 - y0) + 200; for (let k = 0.005; k <= 1; k += 0.005) { const q = flight(k, x0, y0, x1, y1); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < far * 0.05, 'a jump at ' + k); p = q; }
    const r = flight(REST, x0, y0, x1, y1), s = flight(REST + 1e-6, x0, y0, x1, y1); assert.ok(Math.hypot(r[0] - s[0], r[1] - s[1]) < 1);
  }
});
test('several things found at once are one card', () => {
  const one = stackOf([{ kind: 'classic', id: 'negroni', name: 'Negroni' }, { kind: 'unlock', id: 'aperol', name: 'Orange Aperitif' }, { kind: 'unlock', id: 'bubbly', name: 'Prosecco' }]);
  assert.equal(one.head, 'You found the Negroni'); assert.equal(one.sub, 'New: orange aperitif and prosecco'); assert.equal(one.more, 0);
  const news = stackOf([{ kind: 'unlock', id: 'bourbon', name: 'Bourbon' }, { kind: 'unlock', id: 'bitters', name: 'Bitters' }]); assert.equal(news.head, ''); assert.equal(news.sub, 'New: bourbon and bitters');
  assert.equal(stackOf([{ kind: 'unlock', id: 'rum', name: 'Rum' }, { kind: 'unlock', id: 'rum', name: 'Rum' }]).news.length, 1, 'told twice is told once');
  const many = stackOf('abcdefgh'.split('').map(c => ({ kind: 'unlock', id: c, name: c }))); assert.equal(many.news.length, 6); assert.equal(many.more, 2); assert.equal(many.sub, 'New: a, b, c, d, e, f and 2 more');
  assert.equal(stackOf([{ kind: 'classic', id: 'a', name: 'Mojito' }, { kind: 'classic', id: 'b', name: 'Martini' }]).head, 'Mojito and Martini');
  assert.equal(listOf([]), ''); assert.equal(listOf(['gin']), 'gin'); assert.deepEqual(stackOf([]).news, []);
});
test('who came where: the best first, the house kind on a tie, nobody lost', () => {
  const E = [{ name: 'A', score: 20 }, { name: 'B', score: 31 }, { name: 'Me', score: 31, mine: 1 }, { name: 'C', score: 20 }, { name: 'D', score: 4 }], P = placesOf(E);
  assert.deepEqual(P.map(p => p.name), ['Me', 'B', 'A', 'C', 'D']); assert.deepEqual(P.map(p => p.place), [1, 2, 3, 4, 5]); assert.equal(E[0].place, undefined, 'what it was given is not touched');
  assert.deepEqual([1, 2, 3, 4, 5, 11, 12, 13, 21, 22, 103, 111].map(ordinal), ['1st', '2nd', '3rd', '4th', '5th', '11th', '12th', '13th', '21st', '22nd', '103rd', '111th']);
});
test('the night counts down to two, rolls, and is over in about ten seconds', () => {
  const B = beats(5); assert.deepEqual(B.calls.map(c => c[1]), [5, 4, 3]); assert.ok(B.calls.every((c, i) => !i || c[0] > B.calls[i - 1][0])); assert.ok(B.roll > B.calls[2][0] && B.win === B.roll + NIGHT.roll && B.end > 8.5 && B.end < 11, B.end); assert.deepEqual(beats(2).calls, []);
});
test('how it is made, when the rules do not say', () => {
  assert.equal(wayOf({ m: 'stir', i: ['lime'] }), 'stir'); assert.equal(wayOf({ b: 'rum', i: ['mint', 'lime'], g: 'tall' }), 'muddle'); assert.equal(wayOf({ b: 'tequila', i: ['lime', 'syrup'], g: 'stem' }), 'shake');
  assert.equal(wayOf({ b: 'bourbon', i: ['bitters', 'syrup'], g: 'rocks', r: 'orange' }), 'flame'); assert.equal(wayOf({ b: 'vodka', i: ['soda'], g: 'tall', r: 'orange' }), 'build'); assert.equal(wayOf({ b: 'gin', i: ['dryverm'], g: 'stem' }), 'stir'); assert.ok(WAYS.includes(wayOf(null)));
});
test('the easings start at nothing and end at one', () => { for (const f of [ease, back]) { assert.ok(Math.abs(f(0)) < 1e-9 && Math.abs(f(1) - 1) < 1e-9 && Math.abs(f(9) - 1) < 1e-9); } assert.equal(swell(0, 2, 0.3), 0); assert.equal(swell(1, 2, 0.3), 1); assert.equal(swell(2, 2, 0.3), 0); });
test('the room\'s drawing is late, and only asked for from late files', () => {
  const dir = new URL('../', import.meta.url), of = (f) => fs.readFileSync(new URL(f, dir), 'utf8');
  for (const f of ['tally', 'making', 'awardsnight']) for (const g of fs.readdirSync(dir).filter(n => /\.(js|html)$/.test(n))) { const s = of(g); assert.ok(!new RegExp("from '\\./" + f + "\\.js").test(s), g + ' imports ' + f); if (new RegExp('\\./' + f + '\\.js').test(s)) assert.ok(['labpage.js', 'making.js', 'awardsnight.js'].includes(g), g + ' asks for ' + f); }
});
