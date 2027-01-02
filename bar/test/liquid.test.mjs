/* What is in the glass up close (liquid.js): it may move as it likes, and never says the glass is fuller or emptier than it is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../three.min.js';
import { CONFIG as C } from '../config.js';
import { createLiquid, howOf, WALL, Spring } from '../liquid.js';

const at = new THREE.Vector3(0, 0.04, 0), rAt = (y) => 0.2 + 0.07 * y, floor = 0.045;
/* pour one to `end`, let go, and leave it: `see` after every frame */
function pour(id, end, see, opt = {}) {
  const D = C.drinks[id], glassG = new THREE.Group(), L = createLiquid({ scene: new THREE.Scene(), glassG, lite: !!opt.lite, calm: !!opt.calm }), ice = opt.ice ? L.makeIce([[0, 0.2, 0, 0, 0, 0], [0, 0.5, 0, 0, 0, 0]], 0.13, 0.56) : null;
  L.set(id, D, rAt, floor); L.ice(ice); L.paint(new THREE.Color(D.color)); L.runs(D.color);
  const S = D.recipe ? D.recipe.reduce((a, x) => a + x[1], 0) : 1, holds = D.recipe ? D.recipe.map(([ing, n]) => ({ ing, n: end * n / S })) : [{ n: end }]; let f = 0, t = 0; const parts = [];
  const frame = (flow, ing) => { const dt = opt.dt || 1 / 60, h = floor + f * 0.8; t += dt; L.update({ dt, f, h, at, rim: 0.95, from: new THREE.Vector3(0, 1.26, 0), to: new THREE.Vector3(0, at.y + h, 0), arc: !!opt.arc, at0: true, flow, r: 0.025, parts: D.recipe ? parts : null, ing, streamCol: ing ? C.ingredients[ing].color : null, near: f > 0.82, spilt: 0 }); see(L, h, t, flow, dt); };
  for (const p of holds) { const to = f + p.n; while (f < to) { f = Math.min(to, f + (opt.dt || 1 / 60) * 0.5); frame(true, p.ing); } parts.push([p.ing, p.n]); for (let i = 0; i < 20; i++) frame(false, p.ing); }
  for (let i = 0; i < 300; i++) frame(false, null); return L;
}
const poured = Object.keys(C.drinks).filter(d => C.drinks[d].kind !== 'food' && C.drinks[d].kind !== 'water');

test('the level drawn is the level graded, for every drink: no wave at the glass is taller than WALL, and it is still a second and a half after you let go', () => {
  assert.ok(poured.length > 35);
  for (const id of poured) { let n = 0, still = 0; pour(id, 0.93, (L, h, t, flow) => {
    assert.ok(Math.abs(L.U.uLvl.value - Math.max(floor + 0.004, h)) < 1e-9, id); assert.ok(L.still() <= WALL + 1e-9, id + ' stands ' + L.still() + ' off its level'); n++; still = flow ? 0 : still + 1; if (still > 90) assert.ok(L.still() < 0.003, id + ' is still rocking ' + still + ' frames on: ' + L.still()); }); assert.ok(n > 300); }
  assert.ok(WALL < 0.8 * (C.pour.full - C.pour.good) / 10, 'a wave could pass for a different grade');
});

test('no bubble jumps: each moves on from where it was, begins as nothing and ends as nothing', () => {
  for (const id of ['lager', 'stout', 'prosecco', 'rumcoke', 'housered', 'shot']) { const was = new Map(); let seen = 0;
    pour(id, 0.93, (L, h, t, flow, dt) => { for (const [i, b] of L.bb.entries()) { const p = was.get(i);
      if (b.on && b.x1 != null && p && p.on && p.age < b.age) { const far = Math.hypot(b.x1 - p.x, b.y1 - p.y, b.z1 - p.z); seen++; assert.ok(far < 0.004 + 2.2 * dt, id + ': a bubble went ' + far.toFixed(3) + ' in a frame (' + b.k + ')'); assert.ok(b.y1 <= h + 1e-6 && b.y1 >= floor, id + ': a bubble out of the drink'); }
      if (p && p.on && !b.on && p.k !== 'fall') assert.ok(p.end > 0 || p.age < 0.06, id + ': a bubble went out like a light');
      was.set(i, { on: b.on, age: b.age, x: b.x1, y: b.y1, z: b.z1, k: b.k, end: b.end }); } }, { ice: id === 'rumcoke' }); assert.ok(seen > 200, id + ' has no bubbles: ' + seen); }
});

test('each kind keeps its own ways: gas, foam, the cascade, legs', () => {
  const end = {}; for (const id of poured) { let top = 0; const L = pour(id, 0.93, (L) => { top = Math.max(top, L.foam()); }); end[id] = { top, left: L.foam(), kinds: new Set(L.bb.filter(b => b.on).map(b => b.k)) }; }
  for (const id of poured) { const D = C.drinks[id], h = howOf(id, D), e = end[id];
    if (D.kind === 'beer') { assert.ok(e.top > 0.03, id); assert.ok(e.left < e.top * 0.96, id + ': the head never settles'); }
    if (D.kind === 'wine' && !D.fizz || D.kind === 'shot' || D.kind === 'rocks') { assert.equal(e.top, 0, id + ' has foam'); assert.equal(e.kinds.size, 0, id + ' fizzes'); assert.ok(h.legs > 0); }
    if (D.fizz) { assert.ok(e.top > 0.01 && e.left < 0.004, id + ': its foam does not go'); assert.ok(e.kinds.has('bead'), id); } }
  assert.ok(end.stout.left > end.lager.left && howOf('stout', C.drinks.stout).cascade); assert.ok(end.rumcoke.kinds.has('cling')); assert.ok(!end.oldfash.kinds.size && end.espresso.left > 0.01);
});

test('fewer bubbles where the shine is off, less rocking where motion is turned down, and a slow frame breaks nothing', () => {
  const most = (o) => { let n = 0, s = 0; pour('lager', 0.93, (L) => { n = Math.max(n, L.bubbles.count); s += L.still(); for (const v of [L.U.uChurn, L.U.uDip, L.U.uHead]) assert.ok(Number.isFinite(v.value)); assert.ok(L.still() <= WALL + 1e-9); }, o); return [n, s]; };
  const [n, s] = most({}), [m] = most({ lite: 1 }), [, c] = most({ calm: 1 }); assert.ok(m <= 46 && m < n, m + ' of ' + n); assert.ok(c < s * 0.7); most({ dt: 0.05, arc: 1 });
  const a = new Spring(13, 0.1), b = new Spring(13, 0.1); a.v = b.v = 1; for (let i = 0; i < 50; i++) a.step(0.01); b.step(0.5); assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.v - b.v) < 1e-9);
});
