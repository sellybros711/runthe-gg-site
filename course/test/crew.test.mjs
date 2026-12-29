/* THE STAFF ARE SEEN DOING THEIR JOBS (crew.js), held without a browser: a whole day with every job filled, on both
   properties, at normal speed and at the close's twelve times. What is held is where each one is when the sim says their work is done, so
   nobody passes by standing still. The renderer is a stand-in: crew.js gets its tools by name, and draws nothing here. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { HANDS } from '../crew.js';
import { lessonsNow } from '../sim.js';
import { built, late, play } from './stage.mjs';

const no = () => {};
const BEV = [0, 0];
for (const [land, step, rate] of [['', 1, 1], ['', 3, 1], ['', 1, 12], ['links', 2, 1]]) test('the staff are where their work is: ' + (land || 'home') + ', step ' + step + ', ' + rate + ' times the speed', () => {
  const c = late(land, step), cells = {}, hit = {}, was = [], arms = {}, pose = (k, a, ok) => { const h = arms[k] || (arms[k] = [0, 0]); h[0] += ok.includes(a) ? 1 : 0; h[1]++; }, tally = (k, ok) => { const h = hit[k] || (hit[k] = [0, 0]); h[0] += ok ? 1 : 0; h[1]++; }; let two = true, mates = false, gk = 0, wet = '', in1 = '', face = 0, faced = 0, last = null; const got = new Set();
  const S = play(c, rate, (S, ctx, st, crew) => {
    const m = ctx.map, po = m.pond === undefined ? { x: 22.5, y: 49.5, r: 5.5 } : m.pond, B = built(m), near = (r, q, d) => Math.hypot(st[r].x - q.x, st[r].y - q.y) < d;
    for (const r in st) { if (r === 'caddies' || !st[r].on) continue; const a = st[r]; (cells[r] || (cells[r] = new Set())).add(Math.round(a.x / 0.8) + ',' + Math.round(a.y / 0.8));
      if (B.some(b => a.x > b[0] && a.x < b[1] && a.y > b[2] && a.y < b[3])) in1 = in1 || r + ' at ' + a.x.toFixed(1) + ',' + a.y.toFixed(1); if (po && Math.hypot(a.x - po.x, a.y - po.y) < po.r) wet = wet || r; for (const h of S.holes) for (const z of h.hazards || []) if (z.type === 'water' && Math.hypot(a.x - z.x, a.y - z.y) < z.r) wet = wet || r; }
    two = two && st.bevs.length === 2; mates = mates || 'mate' in st || Object.keys(S.staff).length !== Object.keys(CONFIG.economy.staff).length || S.staff.driver !== step;
    /* the green whose count just ended: who was on it? (read off the frame before, while it was still theirs) */
    if (gk && gk !== S.gkAt && last) { const g = ctx.route.holes[gk].green; tally('cut', Math.hypot(last.x - g.x, last.y - g.y) < m.draw.greenR + 2); } gk = S.gkAt; last = { x: st.greenskeeper.x, y: st.greenskeeper.y };
    /* the Shop Attendant at a rack with whoever is buying, and each teacher with a pupil the sim gave them */
    const G = crew.guests.state().on; for (const q of G) { const k = q.g + ':' + q.m; if (q.got && !got.has(k)) { got.add(k); tally('sold', near('seller', q, 3.2)); if (near('seller', q, 3.2)) pose('sold', st.seller.arm, ['give', 'out']); } }
    for (const [role, at] of [['putter', 'putts'], ['pro', 'swings']]) { const l = G.filter(q => q.at === at); if (l.length && st[role].on) { tally(role, l.some(q => near(role, q, 5.5))); if (!st[role].moving && st[role].busy) pose(role, st[role].arm || st[role].pose, ['out', 'carry', 'swing']); } }
    const w = st.clerk, head = S.queue.length ? S.groups[S.queue[0] - 1] : null; if (w.work && head && w.k >= 0.76) { pose('card', w.arm, ['give']); face++; const d = Math.atan2(head.x - w.x, -(head.y - w.y)) - w.yaw; if (Math.cos(d) > 0.8) faced++; }
    for (const g of S.groups) { const o = was[g.id]; if (o) { if (!o.sent && g.sent && g.s === 0) { tally('sent', near('starter', g, 9)); if (near('starter', g, 9) && !st.starter.moving && !st.starter.rides) pose('wave', st.starter.arm, ['wave']); } if (o.st === 'keys' && g.cart) { tally('keys', near('attendant', g, 7)); if (near('attendant', g, 5) && !st.attendant.moving && !st.attendant.rides) pose('keys', st.attendant.arm, ['give', 'out']); } if (o.st === 'snack' && g.st === 'toNext' && !g.ms) { tally('snack', near('cook', g, 6)); if (near('cook', g, 6) && !st.cook.moving) pose('food', st.cook.arm, ['give', 'out']); } if (o.st === 'halfway' && g.st === 'toNext' && !g.mh) { tally('halfway', near('grill', g, 6)); if (near('grill', g, 6) && !st.grill.moving) pose('meal', st.grill.arm, ['give', 'out']); } if (o.bev !== g.bev) tally('bev', st.bevs.some(b => Math.hypot(b.ax - g.x, b.ay - g.y) < 9)); } was[g.id] = { sent: g.sent, st: g.st, bev: g.bev }; }
  });
  /* all eighteen are open: two beverage carts, and still one driver on the books */
    assert.ok(two && !mates, 'eighteen holes should have two beverage carts drawn and one driver: ' + [two, mates]);
  const share = k => (hit[k] ? hit[k][0] / hit[k][1] : 1), say = JSON.stringify(hit);
  assert.equal(in1, '', 'inside a building: ' + in1); assert.equal(wet, '', 'on the water: ' + wet);
  for (const r of [...Object.keys(CONFIG.economy.staff), 'gm']) assert.ok(cells[r] && cells[r].size >= 8, r + ' hardly moved all day: ' + (cells[r] ? cells[r].size : 0) + ' places');
  assert.ok(hit.cut && hit.cut[1] >= 8 && share('cut') >= 0.9, 'the greenskeeper was not on the green being cut: ' + say);
  assert.ok(face > 5 && faced / face > 0.9, 'the clerk did not face the golfer being checked in: ' + faced + ' of ' + face);
  assert.ok(share('keys') >= 0.7 && share('snack') >= 0.8 && hit.halfway && hit.halfway[1] >= 5 && share('halfway') >= 0.8 && share('sent') >= 0.5, 'a job was done with nobody there: ' + say);
  assert.ok(!hit.bev || share('bev') > 0.3, 'neither beverage cart was where the drinks were sold: ' + say); if (hit.bev) { BEV[0] += hit.bev[0]; BEV[1] += hit.bev[1]; }
  assert.ok(hit.sold && hit.sold[1] > 5 && share('sold') >= 0.95 && arms.sold[0] / arms.sold[1] >= 0.9, 'the Shop Attendant was not at the rack handing it over: ' + say + JSON.stringify(arms.sold));
  for (const r of ['putter', 'pro']) assert.ok(lessonsNow(S, CONFIG).some(l => l.role === r && l.pupils.length) && hit[r] && share(r) >= 0.9 && arms[r][0] / arms[r][1] >= 0.8, 'a teacher was not with the class: ' + r + ' ' + say + JSON.stringify(arms));
  for (const k of ['card', 'wave', 'keys', 'food', 'meal']) assert.ok(arms[k] && arms[k][0] / arms[k][1] >= 0.9, 'the hands were not at the work (card, wave, keys, food, meal): ' + k + ' ' + JSON.stringify(arms));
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
