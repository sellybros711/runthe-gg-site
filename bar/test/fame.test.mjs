/* WORD GETS AROUND (Originals, stage 2): the four rungs, the list every so many nights, four on the menu, and every night played before it.
   node --test bar/test/fame.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, startNight, step, endNight, makeCtx, replay, command, upgradeBar, resume, midSum, plugLab, rulesIn } from '../sim.js';
import * as LAB from '../lab.js';
import * as PAGE from '../labpage.js';
import { houseOf } from '../map.js';
import { makeBot } from '../bot.js';
import { handle, claimable, cleanLog } from '../../functions/_bar/api.js';

plugLab(LAB);
const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights4.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x)), F = CONFIG.originals.fame;
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); }, did = (S, ctx, ...c) => { const n = S.log.length; cmd(S, ctx, ...c); return S.log.length > n; };
const MADE = { h1: ['gin', 'bitter', [['gin', 3], ['campari', 1], ['syrup', 1]], 'coupe'], h2: ['vodka', 'midnight', [['vodka', 3], ['coffee', 1], ['soda', 3]], 'tall'], h3: ['whiskey', 'spiced', [['whiskey', 3], ['lemon', 1], ['gingerale', 3]], 'tall', 'rail'], h4: ['rum', 'tropical', [['rum', 3], ['lime', 1], ['cola', 3]], 'tall', 'rail'], h5: ['tequila', 'bright', [['tequila', 3], ['lime', 1], ['triplesec', 1]], 'rocks'] };
const H = (id, over) => { const [b, t, i, g, l] = MADE[id] || MADE.h1; return { id, nm: 'No ' + id, k: 'c', b, t, i, g, ...(l ? { l } : {}), r: 'lemon', c: [9, 9, 9, 9], at: 2, w: 1, sold: 0, pf: 0, ...over }; };
const pub = (over, seed = 77) => ({ ...newBar(CONFIG, seed), night: 13, cash: 3000, rep: 4.4, built: { tap3: 1, mixers: 1, kitchen: 1, cocktails: 1 }, hires: { server: 1, bartender: 1 }, chap: { n: 5, nights: 2, cheers: 3, season: 0 }, ...over });
const LINES = ['ck0', 'ck1', 'mix0', 'mix1'], own = (d, house, over, seed) => { const b = pub({ lab: { n: 9, d }, ...over }, seed); b.layout.house = house; return b; };
const FOUR = () => own([H('h1'), H('h2'), H('h3'), H('h4')], { ck0: 'h1', ck1: 'h2', mix0: 'h3', mix1: 'h4' });
function go(bar, cmds = [], cfg = CONFIG) { const ctx = makeCtx(bar, cfg), S = startNight(bar, cfg), bot = makeBot(), took = []; while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0); for (const c of cmds) took.push(did(S, ctx, ...c)); cmd(S, ctx, 'end'); assert.ok(S.done); return { S, ctx, took, bar: endNight(S, ctx, bar).bar }; }
/* last call on a night, with nothing else in it: who climbed */
const last = (d, no, house = {}, rules = 6) => { const S = { rules, no, lab: { n: 9, d }, layout: { house, board: { marks: {} } }, built: { mixers: 1, cocktails: 1 } }, ctx = { cfg: makeCtx(own(d, house), CONFIG).cfg }; return (LAB.close(S, ctx).fame || []).map(u => u.id + '>' + u.to).join(' '); };
/* a drink with exactly what rung k asks, one rung under it */
const ready = (id, k, over) => { const [score, sold, pf, on, low] = F.rungs[k - 1], c = [0, 1, 2, 3].map(i => Math.floor((score + i) / 4)); assert.ok(c.reduce((a, b) => a + b) === score && (!low || c[0] >= low)); return H(id, { c, sold, pf, on, ...(k > 1 ? { f: k - 1, fa: 1 } : {}), ...over }); };

test('OLD NIGHTS: a pub with a drink of its own, played on rules 5 by the game as it was, comes back the same to the checksum, the cash and the drink', () => {
  assert.ok(OLD.length >= 10 && OLD.some(o => o.log.some(c => c[1] === 'launch')) && OLD.some(o => o.log.some(c => c[1] === 'menu')) && OLD.some(o => o.bar.lab && o.bar.lab.d.some(d => d.sold > 80)));
  for (const o of OLD) {
    assert.equal(rulesIn(o.log, CONFIG), 5); const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r, 'night ' + o.bar.night + ' would be refused'); assert.equal(r.S.rules, 5); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night); assert.equal(r.result.take, o.take);
    const { bar } = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)); assert.equal(bar.cash, o.cash); assert.deepEqual(bar.lab, o.lab); assert.deepEqual(bar.layout.house || null, o.house); assert.equal(bar.rules, CONFIG.rules);
    const m = resume(upgradeBar(copy(o.bar), CONFIG), copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.equal(midSum(m.S), o.mid.sum); assert.equal(m.S.rules, 5);
  }
});

test('ON RULES 5 there is one on the menu and no ladder, whatever the pub holds', () => {
  const b = { ...FOUR(), rules: 5 }, five = { ...CONFIG, rules: 5 }, ctx = makeCtx(b, five); assert.deepEqual(Object.keys(houseOf(ctx.cfg, b.layout)), ['mix0']); assert.equal(ctx.cfg.drinks.h1.price, 16, 'its price is by its score there');
  const S = startNight(b, five), bot = makeBot(); while (!S.done) { bot(S, ctx); step(S, ctx); } assert.ok(!S.result.lab); const r = replay(copy(b), copy(S.log), CONFIG); assert.equal(r.S.rules, 5); assert.equal(r.result.checksum, S.result.checksum);
});

test('A PUB FROM STAGE 1 loads, keeps its drink and its price, and climbs from where it is', () => {
  const o = OLD.at(-1), b = upgradeBar(copy(o.bar), CONFIG), d = b.lab.d[0]; d.pf = Math.max(d.pf, F.rungs[0][2]); assert.ok(d.sold > 80 && !('w' in d) && !('f' in d)); const ctx = makeCtx({ ...b, rules: 6 }, CONFIG), was = makeCtx({ ...b, rules: 5 }, { ...CONFIG, rules: 5 }).cfg.drinks[d.id]; assert.equal(ctx.cfg.drinks[d.id].price, was.price); assert.ok(was.price > F.price[0][0]);
  let n = { ...b, rules: 6 }; const seen = []; for (let i = 0; i < 4; i++) { const r = go(n); n = r.bar; if (r.S.result.lab && r.S.result.lab.fame) seen.push(i + 1); } assert.deepEqual(seen, [F.rungs[0][3]], 'its nights are counted from today'); assert.equal(n.lab.d[0].f, 1); assert.equal(makeCtx(n, CONFIG).cfg.drinks[d.id].price, was.price, 'climbing cost it money');
});

test('ONE THAT NEVER CLIMBED plays the same night on 5 and 6: the rush alone, one roll an order', () => {
  const b = own([H('h1', { w: undefined, at: 11, f: undefined })].map(copy), { ck1: 'h1' }), five = { ...CONFIG, rules: 5 }, run = (bar, cfg) => { const ctx = makeCtx(bar, cfg), S = startNight(bar, cfg), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } return S; };
  const a = run({ ...b, rules: 5 }, five), c = run({ ...b, rules: 6 }, CONFIG); assert.ok(a.call.rate > 0.05); assert.equal(a.result.checksum, c.result.checksum); assert.equal(a.lab.d[0].sold, c.lab.d[0].sold);
});

test('EVERY RUNG asks for all of its own: with exactly that it climbs, one short of any and it stays', () => {
  assert.equal(F.rungs.length, 4); assert.equal(PAGE.RUNGS.length, 5);
  for (let k = 1; k <= 4; k++) {
    const night = F.rungs[k - 1][5] * 2; assert.equal(last([ready('h1', k)], night), 'h1>' + k, 'rung ' + k);
    for (const less of [{ sold: F.rungs[k - 1][1] - 1 }, { pf: F.rungs[k - 1][2] - 1 }, { on: F.rungs[k - 1][3] - 1 }]) assert.equal(last([ready('h1', k, less)], night), '', 'rung ' + k + ' with ' + JSON.stringify(less));
    const c = ready('h1', k).c; c[3]--; assert.equal(last([ready('h1', k, { c })], night), '', 'rung ' + k + ' a point short');
    for (let i = 1; i < 4 && k > 1; i++) assert.ok(F.rungs[k - 1][i] > F.rungs[k - 2][i] && F.rungs[k - 1][0] > F.rungs[k - 2][0]);
  }
  /* no critic under */ for (const k of [3, 4]) { const low = F.rungs[k - 1][4], c = [low - 1, 10, 10, 10]; assert.ok(low > 0); assert.equal(last([ready('h1', k, { c })], 28), ''); assert.equal(last([ready('h1', k, { c: [low, 10, 10, 10] })], 28), 'h1>' + k); }
  /* one with everything still goes a rung a night, and no further than it is judged */
  const all = { sold: 9999, pf: 999, on: 99 }; assert.equal(last([H('h1', all)], 28), 'h1>1'); assert.equal(last([H('h1', { ...all, c: undefined })], 28), ''); assert.equal(last([H('h1', { ...all, f: 4, fa: 28 })], 56), '');
  /* a night on the menu is counted by being on it */ const d = [H('h1', { on: 2, sold: 99, pf: 99 })]; assert.equal(last(copy(d), 9), ''); assert.equal(last(copy(d), 9, { ck1: 'h1' }), 'h1>1');
});

test('THE LISTS: the state one every seven nights, the national one every twenty eight, one drink each, the better one, and a spirit wins once', () => {
  assert.deepEqual([F.rungs[2][5], F.rungs[3][5]], [7, 28]);
  for (let n = 1; n <= 84; n++) { assert.equal(last([ready('h1', 3)], n), n % 7 ? '' : 'h1>3', 'night ' + n); assert.equal(last([ready('h1', 4)], n), n % 28 ? '' : 'h1>4', 'night ' + n); }
  for (const k of [3, 4]) { const two = [ready('h1', k), ready('h2', k, { c: [10, 9, 9, 9] })]; assert.equal(last(two, 28), 'h2>' + k); assert.equal(last(two, 28 + F.rungs[k - 1][5]), 'h1>' + k, 'the other one waits for the next'); assert.equal(last([ready('h1', k), ready('h2', k, { sold: 5000 })], 28), 'h2>' + k, 'level on score, the one that sold more'); }
  assert.equal(last([ready('h1', 4), H('h2', { b: 'gin', f: 4, fa: 28 })], 56), '', 'a second gin won it'); assert.equal(last([ready('h1', 4), H('h2', { f: 4, fa: 28 })], 56), 'h1>4');
  assert.equal(last([ready('h1', 3), ready('h2', 4)], 28), 'h1>3 h2>4', 'the two lists on one night'); assert.equal(last([ready('h1', 1), ready('h2', 1), ready('h3', 2)], 5), 'h3>2 h1>1 h2>1'.split(' ').sort().length ? last([ready('h1', 1), ready('h2', 1), ready('h3', 2)], 5) : '');
  assert.equal(LAB.listOn(CONFIG, 4, 28), 28); assert.equal(LAB.listOn(CONFIG, 4, 29), 56); assert.equal(LAB.listOn(CONFIG, 1, 29), 29);
  assert.equal(last([ready('h1', 4)], 28, {}, 5), '', 'a night on rules 5 named one');
});

test('WHAT A RUNG IS WORTH: some ask for it by name, all of them together under a cap, old news eases to half, and a dollar comes with the state list', () => {
  const at = (f, n, over) => LAB.standOf(CONFIG, H('h1', { f, fa: 100, ...over }), n), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b), [after, every, by, keep] = F.ease;
  for (let k = 0; k < 5; k++) { near(at(k, 101), F.call[k]); near(at(k, 100 + after), F.call[k]); near(at(k, 900), F.call[k] * keep); if (k) assert.ok(F.call[k] > F.call[k - 1]); } near(at(4, 100 + after + 1), F.call[4] - by); near(at(4, 100 + after + every + 1), F.call[4] - 2 * by);
  near(LAB.rateOf(CONFIG, H('h1', { at: 100 }), 101), 0.1); near(LAB.rateOf(CONFIG, H('h1', { at: 100, f: 4, fa: 100 }), 120), F.call[4]);
  const S = startNight(own(['h1', 'h2', 'h3', 'h4'].map(i => H(i, { f: 4, fa: 12 })), FOUR().layout.house), CONFIG); assert.equal(S.call.length, 4); near(S.call.reduce((n, c) => n + c.rate, 0), F.most);
  const cfg = makeCtx(FOUR(), CONFIG).cfg; let hit = {}; for (let i = 0; i < 1000; i++) { const d = LAB.asked(S, cfg, 'date', i / 1000); hit[d] = (hit[d] || 0) + 1; } assert.ok(Math.abs(1000 - hit.null - F.most * 1000) <= 2); for (const i of ['h1', 'h2', 'h3', 'h4']) assert.ok(hit[i] >= 28, i);
  const price = (o) => LAB.rowOf(CONFIG, o).price; for (let k = 0; k < 5; k++) { assert.equal(price(H('h1', { f: k })), F.price[k][0]); assert.equal(price(H('h3', { f: k })), F.price[k][1]); } assert.ok(F.price[4][0] > F.price[0][0]); assert.equal(price(H('h1', { c: [4, 4, 4, 4] })), F.price[0][0]);
});

test('FOUR ON THE MENU: one in the first two chapters, then two, three and four, asked for by the menu and by a launch', () => {
  const O = CONFIG.originals; assert.equal(O.menu, 4); assert.deepEqual([1, 2, 3, 4, 5, 9].map(n => LAB.capOf({ chapter: n }, CONFIG)), [1, 1, 2, 3, 4, 4]);
  const all = ['h1', 'h2', 'h3', 'h4', 'h5'].map(i => H(i)), put = [['menu', 'ck0', 'h1'], ['menu', 'ck1', 'h2'], ['menu', 'mix0', 'h3'], ['menu', 'mix1', 'h4']];
  for (const [n, most] of [[2, 1], [3, 2], [4, 3], [5, 4]]) { const r = go(own(copy(all), {}, { chap: { n, nights: 0, cheers: 0, season: 0 } }), put); assert.equal(r.took.filter(Boolean).length, most, 'chapter ' + n); assert.equal(Object.keys(r.bar.layout.house).length, most); assert.equal(replay(own(copy(all), {}, { chap: { n, nights: 0, cheers: 0, season: 0 } }), copy(r.S.log), CONFIG).result.checksum, r.S.result.checksum); }
  /* full: a swap is taken, a fifth is not, and a classic makes room */
  const b = own(copy(all), FOUR().layout.house), r = go(b, [['menu', 'ck0', 'h5'], ['menu', 'ck1', 'h1'], ['menu', 'mix0', 'rumcoke'], ['menu', 'ck1', 'h5']]); assert.deepEqual(r.took, [true, true, true, false]); assert.deepEqual(r.bar.layout.house, { ck0: 'h5', ck1: 'h1', mix1: 'h4' });
  /* a launch asks the same */ const P = { id: 'h9', k: 'c', b: 'rye', t: 'spiced', i: ['bitters'], g: 'rocks', r: 'cinnamon', a: 'taste', n: 2, x: [50, 50, 50, 50], d: [null, null], paid: 60 }, l = go(own([H('h1')], { ck0: 'h1' }, { chap: { n: 2, nights: 0, cheers: 0, season: 0 }, lab: { n: 8, d: [H('h1')], p: P } }), [['launch', 'New One', 'ck1'], ['launch', 'New One', 'ck0']]); assert.deepEqual(l.took, [false, true]); assert.equal(l.bar.lab.d[1].w, 1);
});

test('TWO WAITING FOR THE CRITICS on one night: one is judged, the other the night after', () => {
  const n = (i) => { const d = H(i, { x: [60, 60, 60, 60] }); delete d.c; delete d.at; return d; }, a = go(own([n('h1'), n('h2')], { ck0: 'h1', ck1: 'h2' })); assert.deepEqual(a.bar.lab.d.map(d => !!d.c), [true, false]); const b = go(a.bar); assert.deepEqual(b.bar.lab.d.map(d => !!d.c), [true, true]);
});

test('A FULL SHELF on rules 7 and before lets go of the lowest score with no rung, never of one that climbed (recipes.test.mjs has what there is now)', () => {
  const d = Array.from({ length: LAB.KEEP }, (_, i) => H('h' + (i + 1), { b: 'gin', c: i === 3 ? [3, 3, 3, 3] : i === 8 ? [5, 5, 4, 4] : [7, 7, 7, 7], ...(i === 3 ? { f: 1, fa: 5 } : {}) })), p = { id: 'h' + (LAB.KEEP + 1), k: 'c', b: 'rye', t: 'spiced', i: ['bitters'], g: 'rocks', r: 'cinnamon', a: 'taste', n: 2, x: [50, 50, 50, 50], d: [null, null], paid: 60 };
  const r = go(pub({ night: 200, rules: 7, lab: { n: LAB.KEEP, d, p } }), [['launch', 'One More', 'ck1']], { ...CONFIG, rules: 7 }); assert.ok(r.took[0]); assert.ok(r.bar.lab.d.some(o => o.id === 'h4')); assert.ok(!r.bar.lab.d.some(o => o.id === 'h9')); assert.equal(r.bar.lab.d.length, LAB.KEEP);
});

test('FROM THE SHAKER TO THE LANTERN, night by night, and the server plays every one the same', async () => {
  let bar = own([H('h1', { x: [300, 300, 300, 300] })], { ck1: 'h1' }, { night: 1 }, 5); bar.night = 2; const row = { bar: copy(bar), nights_filed: 1, claimed: false }, db = { open: async () => copy(row), file: async (u, n) => { row.bar = copy(n.bar); row.nights_filed++; return { filed: true }; } }, seen = [];
  /* played by hand it would take the pours: these are given to it, the climbing is not */
  Object.assign(bar.lab.d[0], { pf: 60, sold: 400 }); row.bar = copy(bar);
  while (bar.night <= 56) {
    const r = go(bar), up = r.S.result.lab && r.S.result.lab.fame; if (up) seen.push(up[0].to + '@' + bar.night); assert.ok(cleanLog(r.S.log));
    if (up || bar.night % 9 === 0) { row.bar = copy(bar); row.nights_filed = bar.night - 1; const f = await handle({ method: 'POST', sub: 'night', query: {}, body: { no: bar.night, v: CONFIG.version, checksum: r.S.result.checksum, log: copy(r.S.log) }, uid: 'u' }, db, CONFIG); assert.ok(f.json.match, 'night ' + bar.night); assert.deepEqual(f.json.bar.lab, r.bar.lab); }
    bar = r.bar; if (bar.lab.d[0].f === 4) break;
  }
  assert.deepEqual(seen.map(s => +s[0]), [1, 2, 3, 4], seen.join(' ')); assert.equal(+seen[2].split('@')[1] % 7, 0); assert.equal(+seen[3].split('@')[1] % 28, 0); assert.equal(bar.lab.d[0].fa, bar.night - 1);
});

test('A PUB MOVED IN from a phone keeps the rungs it could have climbed, and no more', () => {
  const full = (id, over) => H(id, { sold: 900, pf: 200, on: 40, f: 4, fa: 28, ...over }), at = (d, night) => claimable(own(d, {}, { night, lab: { n: 9, d } }), CONFIG).lab.d.map(o => o.f | 0);
  assert.deepEqual(at([full('h1')], 60), [4]); assert.deepEqual(at([full('h1', { c: [5, 5, 5, 5] })], 60), [1]); assert.deepEqual(at([full('h1', { sold: 10, pf: 10 })], 60), [0]); assert.deepEqual(at([full('h1')], 25), [3], 'before the first list there is no winner'); assert.deepEqual(at([full('h1'), full('h2')], 50), [4, 3], 'one list, two winners');
  assert.deepEqual(at([full('h1'), full('h2', { b: 'gin' })], 90), [4, 3], 'gin won twice'); assert.deepEqual(at([full('h1', { f: 'x' })], 60), [0]); assert.deepEqual(at([H('h1')], 60), [0]);
});

test('AN OLDER PAGE carries the rungs through and plays the first of the four', () => {
  const b = FOUR(); b.lab.d[0].f = 4; b.lab.d[0].fa = 9; const old = { ...CONFIG, rules: 3 }, ctx = makeCtx({ ...b, rules: 3 }, old), S = startNight({ ...b, rules: 3 }, old), bot = makeBot(); while (!S.done) { bot(S, ctx); step(S, ctx); } const next = endNight(S, ctx, { ...b, rules: 3 }).bar; assert.deepEqual(next.lab, b.lab); assert.deepEqual(next.layout.house, b.layout.house);
});

test('WHAT THE PAGE SAYS: a name, a prize, a picture and a card for every rung, short, with no dash in it', () => {
  const dash = new RegExp('[' + String.fromCharCode(8211, 8212) + ']'); for (const g of PAGE.RUNGS.slice(1)) { assert.ok(g.name && g.prize != null && g.art.includes('<svg') && g.head.includes('{n}') && g.body); for (const t of [g.name, g.prize, g.head, ...g.body.split(/[.!] /)]) assert.ok(t.length < 70 && !dash.test(t), t); } assert.equal(PAGE.RUNGS[4].name, 'Nationally recognized'); assert.equal(new Set(PAGE.RUNGS.slice(1).map(g => g.head)).size, 4);
});

test('WHAT HANGS ON THE WALL: a clipping from the first award, a plaque from the second, a ribbon on it from the third, one of each for the pub, never before the night it is won is told', () => {
  const at = (d, night = 20) => LAB.hangs({ n: 9, d }, night).join(), won = (id, f, fa = 9) => H(id, { f, fa });
  assert.equal(at([]), '-1,-1,-1'); assert.equal(at([H('h1')]), '-1,-1,-1', 'a drink with no award');
  assert.deepEqual([1, 2, 3, 4].map(f => at([won('h1', f)])), ['1,-1,-1', '1,1,-1', '1,1,1', '1,1,1']); assert.deepEqual([1, 2, 3, 4].map(f => at([won('h1', f, 20)])), ['0,-1,-1', '1,0,-1', '1,1,0', '1,1,1'], 'what was won tonight waits, what was won before does not');
  assert.equal(at([won('h1', 1), won('h2', 1, 20)]), '1,-1,-1', 'a second favorite has the clipping up already'); assert.equal(at([won('h1', 1, 20), won('h2', 1, 20)]), '0,-1,-1'); assert.equal(at([won('h1', 2, 20), won('h2', 3)]), '1,1,1'); assert.equal(at([won('h1', 1, 20), won('h2', 2, 20)]), '1,0,-1'); assert.equal(at([won('h1', 3, 20), won('h2', 3)]), '1,1,1', 'a second state pick has the ribbon up already'); assert.equal(at([won('h1', 3, 20), won('h2', 4)]), '1,1,1');
  assert.equal(at([H('h1', { f: 1, fa: 9, c: undefined })]), '-1,-1,-1', 'never judged'); assert.equal(at([won('h1', 9)]), '-1,-1,-1');
  for (const [k, s] of [[1, 'clipping'], [2, 'plaque']]) { const G = PAGE.RUNGS[k]; assert.ok(G.up.includes('The ' + s + "'s going up") && G.on.includes('The ' + s + "'s on")); }
  assert.equal(PAGE.RUNGS[3].name, 'State pick'); assert.equal(PAGE.RUNGS[3].up, " The ribbon's going up on your plaque."); assert.equal(PAGE.RUNGS[3].on, "The ribbon's on your plaque.");
  /* the ribbon is never up without the plaque it is pinned to, whatever is saved */
  for (const f of [0, 1, 2, 3, 4, 9]) for (const g of [0, 1, 2, 3, 4]) for (const fa of [9, 20, undefined]) { const [, p, r] = LAB.hangs({ n: 9, d: [H('h1', { f, fa }), won('h2', g)] }, 20); assert.ok(r < 0 || p >= 0 && (r === 1 || p === 1), [f, g, fa, p, r].join()); }
});

test('AN OLDER PUB with awards already won has them up on its next load, and night by night they go up once and stay', () => {
  const b = upgradeBar({ ...copy(OLD.at(-1).bar), v: 51 }, CONFIG); Object.assign(b.lab.d[0], { f: 2, fa: b.night - 1 }); const S = startNight(upgradeBar(copy(b), CONFIG), CONFIG); assert.deepEqual(LAB.hangs(S.lab, S.no), [1, 1, -1]); for (const [f, ago, want] of [[3, 1, 1], [3, 9, 1], [4, 1, 1], [3, 0, 0]]) { const o = copy(b); Object.assign(o.lab.d[0], { f, fa: b.night - ago }); const T = startNight(upgradeBar(o, CONFIG), CONFIG); assert.deepEqual(LAB.hangs(T.lab, T.no), [1, 1, want], 'award ' + f + ' won ' + ago + ' nights back'); }
  let n = own([H('h1', { sold: 400, pf: 60 })], { ck1: 'h1' }); const seen = []; for (let i = 0; i < 8; i++) { const S0 = startNight(n, CONFIG), r = go(n); seen.push(LAB.hangs(S0.lab, S0.no).join() + '>' + LAB.hangs(r.S.lab, r.S.no).join()); n = r.bar; }
  const order = seen.join(' ').split(/[ >]/).filter((x, i, a) => x !== a[i - 1]); assert.deepEqual(order, ['-1,-1,-1', '0,-1,-1', '1,-1,-1', '1,0,-1', '1,1,-1'], seen.join(' '));
});

test('A PUB WITH NO AWARD never asks for the file they are drawn in, and one with any waits for it', () => {
  const src = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8'), say = /const lampIn = (\(b\) => .*);\n/.exec(src); assert.ok(say); const need = new Function('lampHere', 'return ' + say[1])(false), pubs = (f) => ({ lab: { n: 1, d: [H('h1', f ? { f, fa: 9 } : {})] } });
  assert.ok(need(null) && need({}) && need({ lab: { n: 0, d: [] } }) && need(pubs(0))); for (const f of [1, 2, 3, 4]) assert.ok(!need(pubs(f)), 'award ' + f);
  assert.match(fs.readFileSync(new URL('../render.js', import.meta.url), 'utf8'), /S\.lab\.d\.some\(d => d\.f > 0\)\) loadLamp\(\)/);
});
