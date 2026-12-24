/* THE STAFF ARE SEEN DOING THEIR JOBS (crew.js), held without a browser: a whole day with every job filled, on both
   properties, at normal speed and at the close's twelve times. What is held is where each one is when the sim says their work is done, so
   nobody passes by standing still. The renderer is a stand-in: crew.js gets its tools by name, and draws nothing here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import * as sim from '../sim.js';
import { createCrew, HANDS } from '../crew.js';

const no = () => {}, any = class { constructor() { return new Proxy(this, { get: (t, k, me) => (k === 'then' ? undefined : () => me) }); } };
const THREE = Object.fromEntries(['Matrix4', 'Quaternion', 'Vector3', 'Color', 'BoxGeometry', 'PlaneGeometry', 'MeshBasicMaterial'].map(k => [k, any]));
const mesh = () => ({ userData: {}, instanceMatrix: {}, instanceColor: {}, setMatrixAt: no, setColorAt: no });
/* the buildings as they stand: [x0, x1, y0, y1] */
const built = m => [...m.walls, { x: m.snackShack.x, y: m.snackShack.y, w: 5, d: 4 }, { x: m.pads.cart_barn.x + 1, y: m.pads.cart_barn.y + 5.5, w: 7, d: 5 }, { x: m.late.fleet.x, y: m.late.fleet.y, w: 7, d: 5 }, { x: m.late.halfway.x, y: m.late.halfway.y, w: 5, d: 4 }, { x: m.late.bar.x, y: m.late.bar.y, w: 6, d: 4 }, { x: m.late.pavilion.x, y: m.late.pavilion.y, w: 8, d: 5 }].map(b => [b.x - b.w / 2, b.x + b.w / 2, b.y - b.d / 2, b.y + b.d / 2]);

function late(land, step) {
  const c = sim.newCourse(CONFIG, MAP, 83); c.shiftsFiled = 300; c.tier = 'tour'; c.stars = 4.7; c.gm = 2; if (land) { const o = sim.newCourse(CONFIG, MAP.lands[land], 83); c.land = land; c.holes = o.holes; }
  for (const h of c.holes) { h.open = true; h.green = 60; c.unlocks['hole_' + h.ord] = 'done'; }
  for (const id in CONFIG.economy.pads) if (CONFIG.economy.pads[id].kind !== 'hole') c.unlocks[id] = 'done';
  for (const id in CONFIG.economy.upgrades) c.levels[id] = 3;
  for (const r in CONFIG.economy.staff) c.staff[r] = step;
  return c;
}
function play(c, rate, seen) {
  const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), m = ctx.map, net = sim.netOf(ctx);
  const box = built(m).map(([x0, x1, y0, y1]) => ({ x0: x0 - 0.4, x1: x1 + 0.4, y0: y0 - 0.4, y1: y1 + 0.4, h: 6 }));
  const K = { THREE, scene: {}, map: m, cfg: CONFIG, hAt: () => 0, figure: no, lookA: () => ({}), UNIFORM: {}, suit: {}, bib: () => ({}), gcart: no, lay: no, spawn: no, shadow: no, inView: () => true, clip: no, ROOM: { box, flat: [] }, C: {}, CELL: {}, lam: () => ({}), instanced: mesh, ride: 0.1,
    hash: n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }, SCREEN: { UPX: -0.707, UPY: 0.707, RTX: 0.707, RTY: 0.707, CE: 0.79, SE: 0.61 }, yardAt: (p, i) => [p.x + 8.7 + (i % 5) * 1.9, p.y + 4.6 + [0, 2.8, -2.8][Math.floor(i / 5)]],
    orderOf: g => ({ steps: [{ m: 0, j: 0 }], rest: new Array(g.size * 2).fill(0), hits: new Array(g.size * 2).fill(0) }), unit: () => 0.043, dt: () => 1 / 30, mapOn: () => false, club: () => 0, legs: () => net.edges, wants: () => [], traps: sim.trapsOf, work: sim.crewWork, shore: null };
  const crew = seen ? createCrew(K) : null; let t = 0;
  while (S.phase !== 'after' && S.tick < 9000) { const frames = rate > 1 ? 1 : 3; for (let i = 0; i < (rate > 1 ? rate / 3 : 1) && S.phase !== 'after'; i++) sim.step(S, ctx); if (crew) for (let a = 0; a < frames; a++) { t += 1 / 30; crew.people(S, ctx, a / frames, t); if (a === frames - 1) seen(S, ctx, crew.state()); } }
  return S;
}

const BEV = [0, 0];
for (const [land, step, rate] of [['', 1, 1], ['', 3, 1], ['', 1, 12], ['links', 2, 1]]) test('the staff are where their work is: ' + (land || 'home') + ', step ' + step + ', ' + rate + ' times the speed', () => {
  const c = late(land, step), cells = {}, hit = {}, was = [], arms = {}, pose = (k, a, ok) => { const h = arms[k] || (arms[k] = [0, 0]); h[0] += ok.includes(a) ? 1 : 0; h[1]++; }, tally = (k, ok) => { const h = hit[k] || (hit[k] = [0, 0]); h[0] += ok ? 1 : 0; h[1]++; }; let two = true, mates = false, gk = 0, wet = '', in1 = '', face = 0, faced = 0, last = null;
  const S = play(c, rate, (S, ctx, st) => {
    const m = ctx.map, po = m.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : m.pond, B = built(m), near = (r, q, d) => Math.hypot(st[r].x - q.x, st[r].y - q.y) < d;
    for (const r in st) { if (r === 'caddies' || !st[r].on) continue; const a = st[r]; (cells[r] || (cells[r] = new Set())).add(Math.round(a.x / 0.8) + ',' + Math.round(a.y / 0.8));
      if (B.some(b => a.x > b[0] && a.x < b[1] && a.y > b[2] && a.y < b[3])) in1 = in1 || r + ' at ' + a.x.toFixed(1) + ',' + a.y.toFixed(1); if (po && Math.hypot(a.x - po.x, a.y - po.y) < po.r) wet = wet || r; for (const h of S.holes) for (const z of h.hazards || []) if (z.type === 'water' && Math.hypot(a.x - z.x, a.y - z.y) < z.r) wet = wet || r; }
    two = two && st.bevs.length === 2; mates = mates || 'mate' in st || Object.keys(S.staff).length !== Object.keys(CONFIG.economy.staff).length || S.staff.driver !== step;
    /* the green whose count just ended: who was on it? (read off the frame before, while it was still theirs) */
    if (gk && gk !== S.gkAt && last) { const g = ctx.route.holes[gk].green; tally('cut', Math.hypot(last.x - g.x, last.y - g.y) < m.draw.greenR + 2); } gk = S.gkAt; last = { x: st.greenskeeper.x, y: st.greenskeeper.y };
    const w = st.clerk, head = S.queue.length ? S.groups[S.queue[0] - 1] : null; if (w.work && head && w.k >= 0.76) { pose('card', w.arm, ['give']); face++; const d = Math.atan2(head.x - w.x, -(head.y - w.y)) - w.yaw; if (Math.cos(d) > 0.8) faced++; }
    for (const g of S.groups) { const o = was[g.id]; if (o) { if (!o.sent && g.sent && g.s === 0) { tally('sent', near('starter', g, 9)); if (near('starter', g, 9) && !st.starter.moving && !st.starter.rides) pose('wave', st.starter.arm, ['wave']); } if (o.st === 'keys' && g.cart) { tally('keys', near('attendant', g, 7)); if (near('attendant', g, 5) && !st.attendant.moving && !st.attendant.rides) pose('keys', st.attendant.arm, ['give', 'out']); } if (o.st === 'snack' && g.st === 'toNext' && !g.ms) { tally('snack', near('cook', g, 6)); if (near('cook', g, 6) && !st.cook.moving) pose('food', st.cook.arm, ['give', 'out']); } if (o.bev !== g.bev) tally('bev', st.bevs.some(b => Math.hypot(b.ax - g.x, b.ay - g.y) < 9)); } was[g.id] = { sent: g.sent, st: g.st, bev: g.bev }; }
  });
  /* all eighteen are open: two beverage carts, and still one driver on the books */
    assert.ok(two && !mates, 'eighteen holes should have two beverage carts drawn and one driver: ' + [two, mates]);
  const share = k => (hit[k] ? hit[k][0] / hit[k][1] : 1), say = JSON.stringify(hit);
  assert.equal(in1, '', 'inside a building: ' + in1); assert.equal(wet, '', 'on the water: ' + wet);
  for (const r of [...Object.keys(CONFIG.economy.staff), 'gm']) assert.ok(cells[r] && cells[r].size >= 8, r + ' hardly moved all day: ' + (cells[r] ? cells[r].size : 0) + ' places');
  assert.ok(hit.cut && hit.cut[1] >= 8 && share('cut') >= 0.9, 'the greenskeeper was not on the green being cut: ' + say);
  assert.ok(face > 5 && faced / face > 0.9, 'the clerk did not face the golfer being checked in: ' + faced + ' of ' + face);
  assert.ok(share('keys') >= 0.7 && share('snack') >= 0.8 && share('sent') >= 0.5, 'a job was done with nobody there: ' + say);
  assert.ok(!hit.bev || share('bev') > 0.3, 'neither beverage cart was where the drinks were sold: ' + say); if (hit.bev) { BEV[0] += hit.bev[0]; BEV[1] += hit.bev[1]; }
  for (const k of ['card', 'wave', 'keys', 'food']) assert.ok(arms[k] && arms[k][0] / arms[k][1] >= 0.9, 'the hands were not at the work (card, wave, keys, food): ' + k + ' ' + JSON.stringify(arms));
  assert.ok(S.phase === 'after');
});

test('over those four days a beverage cart is there for most of the drinks sold', () => assert.ok(BEV[1] > 40 && BEV[0] / BEV[1] >= 0.65, BEV.join(' of ')));

test('a course of nine has one beverage cart, and a hand is where the picture has it', () => {
  const c = late('', 1); for (const h of c.holes) if (h.ord > 9) { h.open = false; delete c.unlocks['hole_' + h.ord]; } let most = 0, least = 9; play(c, 12, (S, ctx, st) => { most = Math.max(most, st.bevs.length); least = Math.min(least, st.bevs.length); }); assert.deepEqual([least, most], [1, 1]);
  const p = JSON.parse(fs.readFileSync(new URL('../art/people/people.json', import.meta.url), 'utf8')); assert.equal(p.frames, 40); assert.deepEqual(HANDS, p.hands);
});

test('the picture never moves the day: the same day with the staff drawn and without', () => {
  const skip = (k, v) => (k === 'tgt' ? undefined : v), a = play(late('', 2), 1, no), b = play(late('', 2), 1, null);
  assert.equal(JSON.stringify(a, skip), JSON.stringify(b, skip));
});
