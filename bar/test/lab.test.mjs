/* Run The Pub: ORIGINALS, the ground under them. A drink a pub made up is a row in the night's own copy of the drinks (`cfgFor`), laid over a line by
 * `layout.house`, on rules 4. `old-nights3.json` was played by the game as it was before (config 49, rules 3), with prices, a special and a house drink set. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, cfgFor, plugLab, onMenu, coasterList, priceOf, markRange, glassFor, recipeOf, wellOf, rulesIn } from '../sim.js';
import { buildMap } from '../map.js';
import * as LAB from '../lab.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { handle, claimable } from '../../functions/_bar/api.js';

const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights3.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x));
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
const did = (S, ctx, ...c) => { const n = S.log.length; cmd(S, ctx, ...c); return S.log.length > n; };

/* a drink made by hand: gin, lemon, syrup and soda, a tall glass, scored by the four */
const H = (id, over) => ({ id, nm: 'Low Embers', k: 'c', b: 'gin', t: 'bright', i: [['gin', 3], ['lemon', 1], ['syrup', 1], ['soda', 3]], g: 'tall', r: 'lemon', c: [7, 6, 7, 7], at: 9, sold: 12, ...over });
/* a pub in Chapter 3 with a crew, the mixers and the cocktail station */
const pub = (over, seed = 77) => { const b = { ...newBar(CONFIG, seed), night: 13, cash: 3000, rep: 4.4, built: { tap3: 1, mixers: 1, kitchen: 1, cocktails: 1 }, hires: { server: 1 }, chap: { n: 3, nights: 2, cheers: 3, season: 0 }, ...over }; return b; };
const own = (drinks = [H('h1')], house = { ck1: 'h1' }, seed) => { const b = pub({ lab: { n: drinks.length, d: drinks } }, seed); b.layout.house = house; return b; };
/* the whole night, by the auto-player. `at` is called every tick */
function play(bar, at) { const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (!S.done && S.tick < 60000) { bot(S, ctx); step(S, ctx); if (at) at(S, ctx); } assert.ok(S.done); return { S, ctx, bar: endNight(S, ctx, bar).bar }; }
const db = (bar) => { const row = { bar: copy(bar), nights_filed: bar.night - 1, claimed: false }; return { row, open: async () => copy(row), file: async (u, n) => { row.bar = copy(n.bar); row.nights_filed++; return { filed: true }; } }; };
const file = (d, bar, S, v = CONFIG.version) => handle({ method: 'POST', sub: 'night', query: {}, body: { no: bar.night, v, checksum: S.result.checksum, log: copy(S.log) }, uid: 'u' }, d, CONFIG);

test('a night played on rules 3 replays to the same checksum, take, cash and menu', () => {
  assert.equal(CONFIG.rules, 4); assert.ok(OLD.length >= 4); assert.ok(OLD.some(o => o.bar.layout.board.star) && OLD.some(o => o.bar.layout.board.own) && OLD.some(o => o.bar.layout.menu));
  for (const o of OLD) {
    assert.equal(rulesIn(o.log, CONFIG), 3);
    const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r, 'night ' + o.bar.night + ' would be refused');
    assert.equal(r.S.rules, 3); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night + ' came out different'); assert.equal(r.result.take, o.take);
    const { bar } = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)); assert.equal(bar.cash, o.cash); assert.deepEqual(bar.layout.board, o.board); assert.equal(bar.rules, 4, 'the next night is not on the new rules');
    assert.ok(!('lab' in bar) && !('house' in bar.layout), 'a pub that never made a drink was given a lab');
  }
});

test('a night left part way through on rules 3 comes back the same, and is finished on them', () => {
  for (const o of OLD) {
    const bar = upgradeBar(copy(o.bar), CONFIG), r = resume(bar, copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.ok(r); assert.equal(midSum(r.S), o.mid.sum); assert.equal(r.S.rules, 3);
    let i = o.mid.n; while (!r.S.done && r.S.tick < 60000) { while (i < o.log.length && o.log[i][0] === r.S.tick) command(r.S, ...o.log[i++].slice(1)); step(r.S, r.ctx); }
    assert.equal(r.S.result.checksum, o.checksum);
  }
});

test('WITH NO LAB NOTHING CHANGED: the same commands on rules 3 and on 4 are the same night to the last number', () => {
  for (const o of OLD) {
    const on4 = copy(o.log); on4[0] = [0, 'rules', 4]; const r = replay({ ...copy(o.bar), rules: 4 }, on4, CONFIG);
    assert.equal(r.S.rules, 4); assert.equal(r.result.checksum, o.checksum); assert.equal(r.ctx.cfg, CONFIG, 'a pub with no lab was given a copy of the numbers');
    const { bar } = endNight(r.S, r.ctx, upgradeBar({ ...copy(o.bar), rules: 4 }, CONFIG)); assert.equal(bar.cash, o.cash); assert.ok(!('lab' in bar));
  }
});

test('AN ORIGINAL IS A ROW in the night\'s own copy of the drinks, and never in the shared one', () => {
  const was = JSON.stringify(CONFIG.drinks), bar = own(), ctx = makeCtx(bar, CONFIG), D = ctx.cfg.drinks.h1;
  assert.notEqual(ctx.cfg, CONFIG); assert.ok(!('h1' in CONFIG.drinks)); assert.equal(ctx.cfg.drinks.lager, CONFIG.drinks.lager);
  assert.equal(D.name, 'Low Embers'); assert.deepEqual([D.line, D.kind, D.how, D.glass, D.price, D.buzz], ['shaker', 'cocktail', 'build', 'tall', 14, 20]);
  assert.equal(D.cost, 2.2); assert.equal(recipeOf(ctx.cfg, D).length, 4); assert.equal(glassFor(ctx.cfg, D), 'tall'); assert.ok(D.likes.date > D.likes.regular);
  assert.equal(ctx.map.stations.ck1.drink, 'h1'); assert.equal(buildMap(bar.layout).stations.ck1.drink, 'martini'); assert.equal(ctx.map.stations.ck0.drink, 'oldfash');
  assert.ok(onMenu(ctx.cfg, bar.built, bar.layout).includes('h1') && !onMenu(ctx.cfg, bar.built, bar.layout).includes('martini')); assert.ok(!onMenu(CONFIG, bar.built, bar.layout).includes('h1'));
  assert.ok(wellOf(ctx, 'cocktails').includes('lemon')); assert.equal(coasterList(ctx.cfg).length, coasterList(CONFIG).length, 'an Original was given a coaster');
  play(bar); assert.equal(JSON.stringify(CONFIG.drinks), was, 'a night changed the drinks every pub shares');
});

test('what it is priced at follows its scores, and a long one can go on the rail', () => {
  const at = (c, l) => LAB.rowOf(CONFIG, H('h1', { c, l })).price;
  assert.deepEqual([undefined, [4, 4, 4, 4], [5, 5, 5, 5], [7, 7, 6, 6], [8, 8, 8, 7], [9, 9, 9, 9]].map(c => at(c)), [12, 12, 13, 14, 15, 16]);
  assert.deepEqual([undefined, [5, 5, 5, 5], [9, 9, 9, 9]].map(c => at(c, 'rail')), [9, 10, 13]);
  assert.equal(at([11, 9, 9, 9]), 12, 'a score that is not one counted'); assert.equal(at([9.5, 9, 9, 9]), 12);
  const r = makeCtx(own([H('h1', { l: 'rail', i: [['rum', 3], ['cola', 3]], g: 'coupe' })], { mix0: 'h1' }), CONFIG); assert.equal(r.map.stations.mix0.drink, 'h1');
  const D = r.cfg.drinks.h1; assert.deepEqual([D.kind, D.glass, glassFor(r.cfg, D), D.buzz], ['mixed', 'tall', 'tall', 18]);
  assert.equal(LAB.howOf([['gin', 1], ['campari', 1], ['sweetverm', 1]]), 'stir'); assert.equal(LAB.howOf([['vodka', 2], ['espresso', 2]]), 'shake'); assert.equal(LAB.howOf([['rum', 2], ['lime', 1], ['soda', 3]]), 'build');
});

test('every ingredient, glass, crowd and tag an Original can have is one the game knows', () => {
  for (const i of Object.keys(LAB.SPIRITS).concat(Object.keys(LAB.PARTNERS))) assert.ok(CONFIG.ingredients[i], i);
  for (const g of LAB.GLASSES) assert.ok(CONFIG.glasses.racks[glassFor(CONFIG, { kind: 'cocktail', glass: g })], g);
  const tags = new Set(Object.keys(CONFIG.vibes.names)); for (const w in LAB.WAYS) { for (const k of LAB.WAYS[w][0]) assert.ok(CONFIG.patrons.kinds[k], w + ' ' + k); assert.ok(tags.has(LAB.WAYS[w][1]), w); }
});

test('A NIGHT WITH ONE ON THE MENU is ordered, poured and paid for, and replays', () => {
  const orig = own(), a = play(orig), sold = (r) => r.S.used.lemon || 0;
  let b = orig, n = 0; for (let i = 0; i < 5; i++) { const r = play(b); n += sold(r); b = r.bar; } assert.ok(n >= 5, 'five nights and hardly one was sold: ' + n); assert.equal(a.S.stuck, 0); assert.equal(a.S.rules, 4);
  assert.ok(!a.S.used.dryverm, 'the drink under it was poured too');
  assert.equal(replay(copy(orig), copy(a.S.log), CONFIG).result.checksum, a.S.result.checksum);
  assert.deepEqual(a.bar.lab, orig.lab); assert.deepEqual(a.bar.layout.house, { ck1: 'h1' }); assert.ok(!a.bar.coasters.includes('d:h1'));
  runNights({ nights: 5, bar: own(), check: true });
});

test('it comes back the same from every phase of the night', () => {
  const bar = own(), log = [], seen = {}; const a = play(bar, (S) => { const k = S.phase + (S.player.at === 'ck1' && S.player.pouring ? ' at the pour' : ''); if (!S.done && (!seen[k] || S.tick % 700 === 0)) { seen[k] = 1; log.push({ k, tick: S.tick, n: S.log.length, sum: midSum(S), all: JSON.stringify({ ...S, queue: [] }) }); } });
  for (const k of ['open', 'service', 'service at the pour', 'last', 'closing', 'closed', 'after']) assert.ok(seen[k], 'never saw ' + k);
  for (const m of log) { const r = resume(copy(bar), copy(a.S.log.slice(0, m.n)), m.tick, CONFIG); assert.ok(r, m.k + ' was thrown away'); assert.equal(midSum(r.S), m.sum, m.k); assert.equal(JSON.stringify({ ...r.S, queue: [] }), m.all, m.k + ' came back different'); }
});

test('THE SERVER plays the same night, and two pubs one after the other never see each other\'s drinks', async () => {
  const A = own([H('h1', { c: [9, 9, 9, 9] })], { ck1: 'h1' }, 5), B = own([H('h1', { nm: 'Stool Two', b: 'rum', i: [['rum', 3], ['lime', 1], ['syrup', 1]], g: 'coupe', t: 'tropical', c: undefined })], { ck0: 'h1' }, 5), N = pub({}, 5);
  const alone = [A, B, N].map(b => play(b)), da = db(A), dn = db(N), dB = db(B);
  assert.notEqual(alone[0].S.result.checksum, alone[1].S.result.checksum);
  for (const [d, b, p] of [[da, A, alone[0]], [dB, B, alone[1]], [dn, N, alone[2]]]) { const r = await file(d, b, p.S); assert.equal(r.status, 200); assert.ok(r.json.match, 'the server and the page disagreed'); assert.deepEqual(copy(r.json.bar), copy(p.bar)); }
  assert.ok(!Object.keys(CONFIG.drinks).some(d => /^h\d/.test(d))); assert.ok(!('lab' in dn.row.bar)); assert.equal(da.row.bar.lab.d[0].nm, 'Low Embers'); assert.equal(dB.row.bar.lab.d[0].nm, 'Stool Two');
  assert.equal(makeCtx(A, CONFIG).cfg.drinks.h1.price, 16); assert.equal(makeCtx(B, CONFIG).cfg.drinks.h1.price, 12); assert.ok(!makeCtx(N, CONFIG).cfg.drinks.h1);
});

test('A NIGHT ON RULES 3 IGNORES ALL OF IT: the classic pours, and the lab is carried through untouched', async () => {
  const bar = own(), plain = { ...copy(bar) }; delete plain.lab; delete plain.layout.house;
  const three = { ...CONFIG, rules: 3 }, ctx = makeCtx({ ...plain, rules: 3 }, three), S = startNight({ ...plain, rules: 3 }, three), bot = makeBot(); while (!S.done) { bot(S, ctx); step(S, ctx); }
  assert.deepEqual(S.log[0], [0, 'rules', 3]);
  const r = replay(copy(bar), copy(S.log), CONFIG); assert.equal(r.result.checksum, S.result.checksum); assert.equal(r.ctx.map.stations.ck1.drink, 'martini'); assert.equal(r.ctx.cfg, CONFIG);
  const f = await file(db(bar), bar, S, 49); assert.ok(f.json.match); assert.deepEqual(f.json.bar.lab, bar.lab); assert.deepEqual(f.json.bar.layout.house, bar.layout.house); assert.equal(f.json.bar.rules, 4);
  /* and rules 1 */
  assert.equal(cfgFor(CONFIG, 1, bar).drinks.h1, undefined);
});

test('AN OLDER PAGE, with no lab.js at all, loads the pub, plays its night and keeps every field', () => {
  const bar = own([H('h1'), H('h2', { zz: 'from later' })]); bar.lab.book = 'a1'; bar.layout.board.marks = { h1: 2, lager: 1 }; bar.layout.board.star = 'h1';
  plugLab(null);
  try {
    const three = { ...CONFIG, rules: 3 }, up = upgradeBar(copy(bar), three); assert.deepEqual(up.lab, bar.lab); assert.deepEqual(up.layout.house, bar.layout.house); assert.equal(up.rules, 3);
    const ctx = makeCtx(up, three), S = startNight(up, three), bot = makeBot(); while (!S.done) { bot(S, ctx); step(S, ctx); }
    const next = endNight(S, ctx, up).bar; assert.deepEqual(next.lab, bar.lab); assert.deepEqual(next.layout.house, bar.layout.house); assert.deepEqual(next.layout.board.marks, { h1: 2, lager: 1 }); assert.equal(next.layout.board.star, 'h1');
    /* and on today's rules a pub with a lab does not start without it: never a night that quietly plays without its drinks */
    assert.throws(() => makeCtx({ ...up, rules: 4 }, CONFIG), /lab/); assert.throws(() => startNight({ ...up, rules: 4 }, CONFIG), /lab/); assert.throws(() => resume(up, [[0, 'rules', 4]], 5, CONFIG), /lab/);
    assert.ok(startNight(pub(), CONFIG), 'a pub with no lab does not wait for one');
  } finally { plugLab(LAB); }
});

test('A LAB IS MENDED, NEVER EMPTIED: a drink this page cannot read is kept and not poured', () => {
  const odd = [H('h2', { i: [['mezcal', 3], ['lime', 1]], b: 'mezcal' }), H('h3', { i: [['gin', 3], ['pineapple', 1]] }), H('h4', { t: 'cosmic' }), H('h5', { k: 'b' }), H('h6', { i: [['gin', 3], ['gin', 1]] }), H('h7', { i: [['gin', -1], ['lime', 1]] }), H('h8', { i: 'gin' }), H('h9', { g: 'boot' }), H('h10', { i: [['gin', 3], ['constructor', 1]] })];
  const bar = own([H('h1'), ...odd], { ck1: 'h3', ck0: 'h1', tap0: 'h1', zz: 'h1' }), up = upgradeBar(copy(bar), CONFIG); assert.deepEqual(up.lab, { ...bar.lab }); assert.deepEqual(up.layout.house, bar.layout.house);
  const ctx = makeCtx(up, CONFIG); assert.deepEqual(Object.keys(ctx.cfg.drinks).filter(d => /^h\d/.test(d)), ['h1']); assert.equal(ctx.map.stations.ck1.drink, 'martini'); assert.equal(ctx.map.stations.ck0.drink, 'h1'); assert.equal(ctx.map.stations.tap0.drink, 'lager');
  assert.deepEqual(play(up).bar.lab, up.lab);
  /* a mess is no lab, and what is not a drink goes */
  for (const bad of [5, 'x', [], true]) { const b = upgradeBar({ ...pub(), lab: bad }, CONFIG); assert.ok(!('lab' in b)); assert.ok(startNight(b, CONFIG)); }
  { const b = pub(); b.layout.house = 'ck1'; assert.ok(!('house' in upgradeBar(b, CONFIG).layout)); }
  assert.deepEqual(LAB.tidy({ n: 1, d: [null, 4, H('x'), H('h7'), H('h7', { nm: 'Twice' }), {}] }), { n: 7, d: [H('h7')] }); assert.deepEqual(LAB.tidy({}), { n: 0, d: [] });
});

test('THE MENU COMMANDS take one: put on a line, priced, the special, and a classic clears it. It has a name already, so it is never the house drink', () => {
  const bar = own([H('h1'), H('h2', { nm: 'First Light' })]), ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0);
  const L = S.layout; assert.deepEqual(markRange(ctx.cfg, 'h1'), [-4, 7]);
  assert.ok(did(S, ctx, 'mark', 'h1', 3)); assert.ok(!did(S, ctx, 'mark', 'h1', 8)); assert.ok(did(S, ctx, 'star', 'h1')); assert.ok(!did(S, ctx, 'dub', 'h1', 'Nope'));
  assert.ok(!did(S, ctx, 'menu', 'ck0', 'h1'), 'one drink on two lines'); assert.ok(!did(S, ctx, 'menu', 'tap0', 'h2'), 'a cocktail on a tap'); assert.ok(!did(S, ctx, 'menu', 'ck0', 'h9'));
  assert.ok(did(S, ctx, 'menu', 'ck0', 'h2')); assert.deepEqual(L.house, { ck1: 'h1', ck0: 'h2' }); assert.ok(!Object.values(L.menu || {}).some(d => /^h\d/.test(d)), 'an Original went in layout.menu: an older page stops on it');
  assert.ok(did(S, ctx, 'menu', 'ck0', 'oldfash'), 'the classic under it is one tap away'); assert.deepEqual(L.house, { ck1: 'h1' }); assert.equal(L.menu.ck0, 'oldfash');
  cmd(S, ctx, 'end'); const next = endNight(S, ctx, bar).bar, N = startNight(next, CONFIG), c2 = makeCtx(next, CONFIG); assert.equal(priceOf(N, c2.cfg, 'h1'), 17); assert.equal(next.layout.board.star, 'h1'); assert.equal(replay(bar, S.log, CONFIG).result.checksum, S.result.checksum);
  const r = play(next); assert.equal(replay(next, r.S.log, CONFIG).result.checksum, r.S.result.checksum);
});

test('A PUB MOVED IN FROM A DEVICE: names are asked about, scores are scores, and nobody sold more than a pub can', () => {
  const bar = own([H('h1', { nm: 'shit' }), H('h2', { nm: '  <b>Fine</b>  ', c: [10, 10, 10, 99], sold: 1e6, pf: 1e9 }), H('h3', { nm: 7 })]), b = claimable(bar, CONFIG); assert.ok(b);
  assert.equal(b.lab.d[0].nm, 'Original'); assert.ok(!/[<>]/.test(b.lab.d[1].nm) && b.lab.d[1].nm.length <= CONFIG.prices.nameMax); assert.equal(b.lab.d[1].c, undefined); assert.equal(b.lab.d[1].sold, 12 * LAB.SOLD_MOST); assert.ok(b.lab.d[1].pf <= b.lab.d[1].sold); assert.equal(b.lab.d[2].nm, '7'); assert.deepEqual(b.lab.d[0].c, [7, 6, 7, 7]);
  assert.equal(claimable(own(Array.from({ length: LAB.KEEP + 1 }, (_, i) => H('h' + (i + 1)))), CONFIG), null); assert.equal(claimable(own([H('h999')]), CONFIG), null);
  assert.ok(!('lab' in claimable(pub(), CONFIG)));
});

test('lab.js is rules: pure, on its own, and in on the server from the start', () => {
  const src = fs.readFileSync(new URL('../lab.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); assert.ok(!/^import /m.test(src)); for (const bad of ['Math.random', 'Math.pow', 'Math.exp', 'Math.log', 'Date', 'document', 'window']) assert.ok(!src.includes(bad), bad);
  assert.match(fs.readFileSync(new URL('../../functions/_bar/api.js', import.meta.url), 'utf8'), /plugLab\(LAB\)/);
});

test('THE PAGE WAITS FOR IT everywhere a pub comes in, and puts its drinks on the page\'s own table for the night alone', () => {
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8'), play_ = fs.readFileSync(new URL('../play.js', import.meta.url), 'utf8');
  assert.match(main, /await needLab\(bar\);/); assert.match(main, /late\('\.\/lab\.js\?v=\d+'\)/); assert.match(play_, /await hub\.needLab\(/);
  /* begin: the table is cleared before the rules read it, and filled after */
  const b = main.slice(main.indexOf('function begin() {'), main.indexOf('function bankGifts')); assert.ok(b.indexOf('showOwn();') >= 0 && b.indexOf('showOwn();') < b.indexOf('makeCtx(') && b.indexOf('showOwn(ctx') > b.indexOf('resume('));
});
