/* The making of a drink, the sums behind it (tally.js): the meter, the points in the air, one card for many, who came where, and when. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fillOf } from '../lab.js';
import { CONFIG } from '../config.js';
import { STATS, split, createTally, flight, HOP, REST, stackOf, listOf, placesOf, ordinal, beats, NIGHT, wayOf, WAYS, back, ease, swell, fit, placesFor, pace, SESSION, nearTo, diceOf } from '../tally.js';

test('a glass fills by the rules\' own sum, never backward and never to the brim', () => {
  assert.equal(fillOf(0), 0); let was = -1; for (let x = 0; x <= 400; x++) { const f = fillOf(x); assert.ok(f > was && f < 1); was = f; }
  assert.ok(/\{ fillOf \} = R9/.test(fs.readFileSync(new URL('../making.js', import.meta.url), 'utf8')), 'the rack has a sum of its own');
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
  for (const f of ['tally', 'making', 'awardsnight', 'session']) for (const g of fs.readdirSync(dir).filter(n => /\.(js|html)$/.test(n))) { const s = of(g); assert.ok(!new RegExp("from '\\./" + f + "\\.js").test(s), g + ' imports ' + f); if (new RegExp('\\./' + f + '\\.js').test(s)) assert.ok(['labpage.js', 'making.js', 'awardsnight.js', 'session.js'].includes(g), g + ' asks for ' + f); }
});
test('a glass never reads less than it has read, whatever order the points and the rules come in', () => {
  const T = createTally([9, 0, 0, 0]); assert.equal(T.shown(0), 9); T.fly(0, 7); assert.equal(T.shown(0), 9, 'a point in the air that nobody has counted yet'); T.set([16, 0, 0, 0]); assert.equal(T.shown(0), 9); T.land(0, 7); assert.equal(T.shown(0), 16); T.set([12, 0, 0, 0]); assert.equal(T.shown(0), 16);
});
test('where they stand: one place each, the front row first, the ones behind higher, and nobody off the bar', () => {
  for (const tall of [true, false]) for (let n = 1; n <= 7; n++) {
    const P = placesFor(n, tall); assert.equal(P.length, n); assert.ok(P.every((p, i) => !i || p[3] >= P[i - 1][3]) && P[0][2] === 0);
    for (let i = 0; i < n; i++) { const [x, y, l, k] = P[i]; assert.ok(x > 0.8 && x < 2.05 && y > 5 && y < 8.1); assert.ok(k ? l > 0.4 : l === 0); for (let j = 0; j < i; j++) if (P[j][3] === k) assert.ok(Math.abs(P[j][1] - y) > 0.6, 'two in one place'); }
  }
});
test('the camera holds all it is given, as near as it can, on any screen', () => {
  for (const [W, H, tall] of [[390, 844, true], [844, 390, false], [1440, 900, false]]) for (let n = 1; n <= 7; n++) {
    const pts = placesFor(n, tall).map(([x, y, l]) => [x, y, l + 1.4, 0.43]), rect = [20, 60, W - 20, H - 120], v = fit({ a: -0.22, tilt: 0.3, fov: 30, W, H, pts, rect }); let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
    for (const p of pts) { const [x, y, k] = v.px(...p); x0 = Math.min(x0, x - p[3] * k); x1 = Math.max(x1, x + p[3] * k); y0 = Math.min(y0, y - p[3] * k); y1 = Math.max(y1, y + p[3] * k); }
    assert.ok(x0 > rect[0] - 2 && x1 < rect[2] + 2 && y0 > rect[1] - 2 && y1 < rect[3] + 2, W + ' ' + n); assert.ok(v.D === 3 || Math.max((x1 - x0) / (rect[2] - rect[0]), (y1 - y0) / (rect[3] - rect[1])) > 0.97, 'room to spare at ' + W + ' ' + n); assert.ok(v.at[2] > v.look[2] && v.at[0] > v.look[0]);
  }
});
test('a session is fifteen to twenty five seconds, starts slow, and never says what a held breath is for', () => {
  for (let s = 0; s < 3000; s++) {
    const m = 5 + s % 10, b = Array.from({ length: m }, () => ({ v: 1 })).concat([{ v: 1, sip: 1 }, { v: 1, sip: 1 }]), at = [...new Set([s % m, (s * 7 + 3) % m, (s * 5 + 1) % m])].slice(0, 1 + s % 3); at.forEach((i, j) => { b[i] = j ? { v: 1, hush: 1 } : { v: 9, run: 4 }; });
    const pours = s % 2 ? SESSION.pours : 0, P = pace(b, { seed: s, lead: SESSION.open + pours }), all = P.end + SESSION.close; assert.ok(all >= 15 && all <= 25, all + ' s'); P.at.forEach((e, i) => { assert.ok(e.pay >= e.t && (!i || e.t > P.at[i - 1].t)); if (b[i].run || b[i].hush) assert.ok(e.pay - e.t > 1.6 && e.pay - e.t < 3.4); });
    const other = pace(b.map(q => (q.run ? { v: 1, hush: 1 } : q.hush ? { v: 9, run: 4 } : q)), { seed: s, lead: SESSION.open + pours }); assert.deepEqual(other, P, 'the pace gives it away');
    const plain = P.at.map((e, i) => (b[i].run || b[i].hush || b[i].sip ? null : [i, (P.at[i + 1] || { t: P.end }).t - e.t])).filter(Boolean); if (plain.length > 1) assert.ok(plain[0][1] > plain[plain.length - 1][1], 'it does not pick up');
  }
});
test('the held breath in session.js is the same words and the same light either way', () => {
  const src = fs.readFileSync(new URL('../session.js', import.meta.url), 'utf8'), h = src.slice(src.indexOf('const hold = '), src.indexOf('const won = ')); assert.ok(h.length > 200); assert.ok(!/\brun\b|\.hush|\bb\b/.test(h), 'hold() looks at which it is');
  assert.ok(/hold\(b\.who, a \+ k, pay - t\)/.test(src));
});
test('the line to beat is felt from a little way off, and not once it is passed', () => { assert.equal(nearTo(5, 0), 0); assert.equal(nearTo(30, 30), 0); assert.equal(nearTo(31, 30), 0); assert.equal(nearTo(10, 40), 0); assert.ok(nearTo(39, 40) > nearTo(36, 40) && nearTo(36, 40) > 0); });
test('the drawing has its own dice: the same twice, and spread', () => { assert.equal(diceOf('h1', 2, 'a'), diceOf('h1', 2, 'a')); const n = [0, 0, 0, 0]; for (let i = 0; i < 4000; i++) n[Math.floor(diceOf('h1', i) * 4)]++; assert.ok(n.every(k => k > 850 && k < 1150), n); });
test('every bar that turns up on Awards Night has a drink, a face and a word of its own', () => {
  const src = fs.readFileSync(new URL('../awardsnight.js', import.meta.url), 'utf8'), a = src.indexOf('const BARS = '), b = src.indexOf(', SPARE = '), BARS = new Function('return ' + src.slice(a + 13, b))(); assert.deepEqual(Object.keys(BARS).sort(), CONFIG.originals.awards.bars.slice().sort());
  const all = Object.values(BARS); for (const k of [0, 1, 3, 4]) assert.equal(new Set(all.map(q => q[k])).size, all.length); for (const n in BARS) assert.ok(BARS[n][4].startsWith(n + ' won.'), n);
});
