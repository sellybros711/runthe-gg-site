/* Run The Pub: ORIGINALS, the ground under them. A drink a pub made up is a row in the night's own copy of the drinks (`cfgFor`), laid over a line by
 * `layout.house`, on rules 4, and made start to finish on rules 5. `old-nights3.json` was played by the game as it was before (config 49, rules 3), with prices, a special and a house drink set. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, cfgFor, plugLab, onMenu, coasterList, priceOf, markRange, glassFor, recipeOf, wellOf, rulesIn, nameOk, cleanName } from '../sim.js';
import { buildMap } from '../map.js';
import * as LAB from '../lab.js';
import * as PAGE from '../labpage.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { handle, claimable } from '../../functions/_bar/api.js';

const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights3.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x));
const cmd = (S, ctx, ...c) => { command(S, ...c); step(S, ctx); };
const did = (S, ctx, ...c) => { const n = S.log.length; cmd(S, ctx, ...c); return S.log.length > n; };

/* a drink made by hand: gin, lemon, syrup and soda, a tall glass, scored by the four */
const H = (id, over) => ({ id, nm: 'Low Embers', k: 'c', b: 'gin', t: 'bright', i: [['gin', 3], ['lemon', 1], ['syrup', 1], ['soda', 3]], g: 'tall', r: 'lemon', c: [7, 6, 7, 7], at: 9, sold: 12, ...over });
/* a pub in Chapter 3 with a crew, the mixers and the cocktail station */
const pub = (over, seed = 77) => { const b = { ...newBar(CONFIG, seed), night: 13, cash: 3000, rep: 4.4, built: { tap3: 1, mixers: 1, kitchen: 1, cocktails: 1 }, hires: { server: 1 }, chap: { n: 3, nights: 2, cheers: 3, season: 0 }, all: 1, ...over }; return b; };
const own = (drinks = [H('h1')], house = { ck1: 'h1' }, seed) => { const b = pub({ lab: { n: drinks.length, d: drinks } }, seed); b.layout.house = house; return b; };
/* the whole night, by the auto-player. `at` is called every tick */
function play(bar, at) { const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (!S.done && S.tick < 60000) { bot(S, ctx); step(S, ctx); if (at) at(S, ctx); } assert.ok(S.done); return { S, ctx, bar: endNight(S, ctx, bar).bar }; }
/* one being worked on */
const P = (over) => ({ id: 'h1', k: 'c', b: 'whiskey', t: 'bright', i: ['lime', 'soda'], g: 'tall', r: 'cherry', a: 'taste', n: 0, x: [0, 0, 0, 0], d: [null, null], paid: 200, ...over });
const CREATE = ['create', 'c', 'whiskey', 'bright', 'lime+soda', 'tall:lime:taste'];
/* a whole night, then these commands after hours, then tomorrow. Each says whether it was taken */
function go(bar, cmds = [], at) { const ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(), took = []; while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); if (at) at(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0); for (const c of cmds) took.push(did(S, ctx, ...c)); cmd(S, ctx, 'end'); assert.ok(S.done); return { S, ctx, took, bar: endNight(S, ctx, bar).bar }; }
const db = (bar) => { const row = { bar: copy(bar), nights_filed: bar.night - 1, claimed: false }; return { row, open: async () => copy(row), file: async (u, n) => { row.bar = copy(n.bar); row.nights_filed++; return { filed: true }; } }; };
const file = (d, bar, S, v = CONFIG.version) => handle({ method: 'POST', sub: 'night', query: {}, body: { no: bar.night, v, checksum: S.result.checksum, log: copy(S.log) }, uid: 'u' }, d, CONFIG);

test('a night played on rules 3 replays to the same checksum, take, cash and menu', () => {
  assert.equal(CONFIG.rules, 9); assert.ok(OLD.length >= 4); assert.ok(OLD.some(o => o.bar.layout.board.star) && OLD.some(o => o.bar.layout.board.own) && OLD.some(o => o.bar.layout.menu));
  for (const o of OLD) {
    assert.equal(rulesIn(o.log, CONFIG), 3);
    const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r, 'night ' + o.bar.night + ' would be refused');
    assert.equal(r.S.rules, 3); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night + ' came out different'); assert.equal(r.result.take, o.take);
    const { bar } = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)); assert.equal(bar.cash, o.cash); assert.deepEqual(bar.layout.board, o.board); assert.equal(bar.rules, 9, 'the next night is not on the new rules');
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

test('WITH NO LAB NOTHING CHANGED: the same commands on rules 3, 4, 5 and 6 are the same night to the last number', () => {
  for (const o of OLD) {
    for (const n of [4, 5, 6]) {
    const on = copy(o.log); on[0] = [0, 'rules', n]; const r = replay({ ...copy(o.bar), rules: n }, on, CONFIG);
    assert.equal(r.S.rules, n); assert.equal(r.result.checksum, o.checksum); assert.equal(r.ctx.cfg, cfgFor(CONFIG, n), 'a pub with no lab was given a copy of the numbers');
    const { bar } = endNight(r.S, r.ctx, upgradeBar({ ...copy(o.bar), rules: n }, CONFIG)); assert.equal(bar.cash, o.cash); assert.ok(!('lab' in bar));
    }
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
  let b = orig, n = 0; for (let i = 0; i < 5; i++) { const r = play(b); n += sold(r); b = r.bar; } assert.ok(n >= 5, 'five nights and hardly one was sold: ' + n); assert.equal(a.S.stuck, 0); assert.equal(a.S.rules, 9);
  assert.ok(!a.S.used.dryverm, 'the drink under it was poured too');
  assert.equal(replay(copy(orig), copy(a.S.log), CONFIG).result.checksum, a.S.result.checksum);
  assert.deepEqual({ ...a.bar.lab.d[0], sold: 0, pf: 0 }, { ...orig.lab.d[0], sold: 0, pf: 0, on: 1 }); assert.deepEqual(a.bar.layout.house, { ck1: 'h1' }); assert.ok(!a.bar.coasters.includes('d:h1'));
  runNights({ nights: 5, bar: own(), check: true });
});

test('it comes back the same from every phase of the night', () => {
  const bar = { ...own([H('h1', { c: [10, 10, 10, 10], at: 12 })]), hires: {} }, log = [], seen = {}; const a = play(bar, (S) => { const k = S.phase + (S.player.at === 'ck1' && S.player.pouring ? ' at the pour' : ''); if (!S.done && (!seen[k] || S.tick % 700 === 0)) { seen[k] = 1; log.push({ k, tick: S.tick, n: S.log.length, sum: midSum(S), all: JSON.stringify({ ...S, queue: [] }) }); } });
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
  const r = replay(copy(bar), copy(S.log), CONFIG); assert.equal(r.result.checksum, S.result.checksum); assert.equal(r.ctx.map.stations.ck1.drink, 'martini'); assert.equal(r.ctx.cfg, cfgFor(CONFIG, 3));
  const f = await file(db(bar), bar, S, 49); assert.ok(f.json.match); assert.deepEqual(f.json.bar.lab, bar.lab); assert.deepEqual(f.json.bar.layout.house, bar.layout.house); assert.equal(f.json.bar.rules, 9);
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
  { const n = play(up).bar.lab; assert.deepEqual(n.d.slice(1), up.lab.d.slice(1)); assert.deepEqual({ ...n.d[0], sold: 0, pf: 0 }, { ...up.lab.d[0], sold: 0, pf: 0, on: 1 }); }
  /* a mess is no lab, and what is not a drink goes */
  for (const bad of [5, 'x', [], true]) { const b = upgradeBar({ ...pub(), lab: bad }, CONFIG); assert.ok(!('lab' in b)); assert.ok(startNight(b, CONFIG)); }
  { const b = pub(); b.layout.house = 'ck1'; assert.ok(!('house' in upgradeBar(b, CONFIG).layout)); }
  assert.deepEqual(LAB.tidy({ n: 1, d: [null, 4, H('x'), H('h7'), H('h7', { nm: 'Twice' }), {}] }), { n: 7, d: [H('h7')] }); assert.deepEqual(LAB.tidy({}), { n: 0, d: [] });
});

test('THE MENU COMMANDS take one: put on a line, priced, the special, and a classic clears it. It has a name already, so it is never the house drink', () => {
  const bar = { ...own([H('h1'), H('h2', { nm: 'First Light' })]), chap: { n: 2, nights: 2, cheers: 3, season: 0 } }, ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0);
  const L = S.layout; assert.deepEqual(markRange(ctx.cfg, 'h1'), [-4, 7]);
  assert.ok(did(S, ctx, 'mark', 'h1', 3)); assert.ok(!did(S, ctx, 'mark', 'h1', 8)); assert.ok(did(S, ctx, 'star', 'h1')); assert.ok(!did(S, ctx, 'dub', 'h1', 'Nope'));
  assert.ok(!did(S, ctx, 'menu', 'ck0', 'h1'), 'one drink on two lines'); assert.ok(!did(S, ctx, 'menu', 'tap0', 'h2'), 'a cocktail on a tap'); assert.ok(!did(S, ctx, 'menu', 'ck0', 'h9'));
  assert.ok(!did(S, ctx, 'menu', 'ck0', 'h2'), 'two of your own on the menu at once in Chapter 2'); assert.ok(did(S, ctx, 'menu', 'ck1', 'h2')); assert.deepEqual(L.house, { ck1: 'h2' }); assert.ok(did(S, ctx, 'menu', 'ck1', 'h1')); assert.ok(did(S, ctx, 'star', 'h1')); assert.ok(!Object.values(L.menu || {}).some(d => /^h\d/.test(d)), 'an Original went in layout.menu: an older page stops on it');
  assert.ok(did(S, ctx, 'menu', 'ck1', 'martini'), 'the classic under it is one tap away'); assert.ok(!('house' in L)); assert.equal(L.menu.ck1, 'martini'); assert.equal(L.board.star, null); assert.ok(did(S, ctx, 'menu', 'ck0', 'h1')); assert.ok(did(S, ctx, 'star', 'h1'));
  cmd(S, ctx, 'end'); const next = endNight(S, ctx, bar).bar, N = startNight(next, CONFIG), c2 = makeCtx(next, CONFIG); assert.equal(priceOf(N, c2.cfg, 'h1'), 17); assert.equal(next.layout.board.star, 'h1'); assert.equal(replay(bar, S.log, CONFIG).result.checksum, S.result.checksum);
  const r = play(next); assert.equal(replay(next, r.S.log, CONFIG).result.checksum, r.S.result.checksum);
});

test('A PUB MOVED IN FROM A DEVICE: names are asked about, scores are scores, and nobody sold more than a pub can', () => {
  const bar = own([H('h1', { nm: 'shit' }), H('h2', { nm: '  <b>Fine</b>  ', c: [10, 10, 10, 99], sold: 1e6, pf: 1e9 }), H('h3', { nm: 7 })]), b = claimable(bar, CONFIG); assert.ok(b);
  assert.equal(b.lab.d[0].nm, 'House drink'); assert.ok(!/[<>]/.test(b.lab.d[1].nm) && b.lab.d[1].nm.length <= CONFIG.prices.nameMax); assert.equal(b.lab.d[1].c, undefined); assert.equal(b.lab.d[1].sold, 12 * LAB.SOLD_MOST); assert.ok(b.lab.d[1].pf <= b.lab.d[1].sold); assert.equal(b.lab.d[2].nm, '7'); assert.deepEqual(b.lab.d[0].c, [7, 6, 7, 7]);
  assert.equal(claimable(own(Array.from({ length: LAB.KEEP + 1 }, (_, i) => H('h' + (i + 1)))), CONFIG), null); assert.equal(claimable(own([H('h999')]), CONFIG), null);
  assert.ok(!('lab' in claimable(pub(), CONFIG)));
  /* and what it was working on is worked on by nobody but the pub */
  const w = own([]); delete w.layout.house; w.lab.p = P({ x: [1e6, 5, 5, 5], n: 2 }); assert.ok(claimable(w, CONFIG).lab.p.x[0] <= 2 * LAB.NIGHT_MOST);
});

test('lab.js is rules: pure, on its own, and in on the server from the start', () => {
  const src = fs.readFileSync(new URL('../lab.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); assert.ok(!/^import /m.test(src)); for (const bad of ['Math.random', 'Math.pow', 'Math.exp', 'Math.log', 'Date', 'document', 'window']) assert.ok(!src.includes(bad), bad);
  assert.match(fs.readFileSync(new URL('../../functions/_bar/api.js', import.meta.url), 'utf8'), /plugLab\(LAB\)/);
});

test('THE PAGE WAITS FOR IT everywhere a pub comes in, and puts its drinks on the page\'s own table for the night alone', () => {
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8'), play_ = fs.readFileSync(new URL('../play.js', import.meta.url), 'utf8');
  assert.match(main, /await needLab\(bar, store\);/); assert.match(main, /c\[1\] === 'create'/, 'a kept night that started one is played again without its rules'); assert.match(main, /late\('\.\/lab\.js\?v=\d+'\)/); assert.match(play_, /await hub\.needLab\(/);
  /* begin: the table is cleared before the rules read it, and filled after */
  const b = main.slice(main.indexOf('function begin() {'), main.indexOf('function bankGifts')); assert.ok(b.indexOf('showOwn();') >= 0 && b.indexOf('showOwn();') < b.indexOf('makeCtx(') && b.indexOf('showOwn(ctx') > b.indexOf('resume('));
});

/* ================================================================ making one */
test('EVERY TABLE ROW HAS A KNOWN INGREDIENT, and each half of a line knows the other', () => {
  const ways = Object.keys(LAB.WAYS);
  for (const b in LAB.SPIRITS) { const [cost, row, up, down] = LAB.SPIRITS[b]; assert.ok(cost > 0); assert.equal(row.length, ways.length); for (const id of up.concat(down)) assert.ok(LAB.PARTNERS[id], b + ' ' + id); assert.ok(!up.some(id => down.includes(id))); }
  for (const id in LAB.PARTNERS) { const [role, cost, n, up, down] = LAB.PARTNERS[id]; assert.ok(['sour', 'sweet', 'bitter', 'long'].includes(role) && cost > 0 && n > 0, id); for (const w of up.concat(down)) assert.ok(ways.includes(w), id + ' ' + w); assert.ok(CONFIG.ingredients[id]); }
  for (const r in LAB.GARNISH) for (const w of LAB.GARNISH[r]) assert.ok(ways.includes(w)); for (const w of ways) assert.ok(Object.values(LAB.GARNISH).some(l => l.includes(w)), 'nothing suits ' + w);
  assert.equal(new Set(Object.keys(LAB.SPIRITS).concat(Object.keys(LAB.PARTNERS))).size, 25);
});

test('what goes with what: the classics behave, an odd mix buys twist with taste, and every spirit has a great one', () => {
  const m = (b, t, ...i) => LAB.matchOf(b, t, i).word;
  assert.equal(m('gin', 'bitter', 'campari', 'sweetverm'), 'great'); assert.equal(m('rye', 'spiced', 'sweetverm', 'bitters'), 'great'); assert.equal(m('vodka', 'midnight', 'coffee', 'espresso'), 'great'); assert.equal(m('gin', 'sweet', 'campari', 'sweetverm'), 'odd');
  assert.equal(LAB.matchOf('rum', 'bright', ['lime', 'lemon']).bal, -2); assert.equal(LAB.matchOf('rum', 'bright', ['lime']).bal, -1); assert.equal(LAB.matchOf('rum', 'bright', ['lime', 'syrup']).bal, 1); assert.equal(LAB.matchOf('rum', 'bright', ['lime', 'soda']).bal, 0);
  const ids = Object.keys(LAB.PARTNERS); for (const b in LAB.SPIRITS) assert.ok(Object.keys(LAB.WAYS).some(t => ids.some((x, i) => ids.some((y, j) => j > i && m(b, t, x, y) === 'great'))), b);
  const odd = LAB.WORDS.find(w => w[0] === 'odd')[2], fine = LAB.WORDS.find(w => w[0] === 'fine')[2]; assert.ok(odd[3] > fine[3] && odd[0] < fine[0]);
});

test('CREATE: what it takes, what it costs, and every way it is refused', () => {
  const t = go(pub()), S = { ...t.S, phase: 'after', result: t.S.result }; const why = (over, ...a) => LAB.whyNot({ ...S, ...over }, CONFIG, ...a), ok = ['gin', 'bright', ['lemon', 'syrup'], 'coupe', 'lemon', 'taste'];
  assert.equal(why({}, ...ok), ''); assert.equal(why({ built: {}, rules: 8 }, ...ok), 'mixers'); assert.equal(why({ built: {} }, ...ok), 'glass'); assert.equal(why({ no: 1 }, ...ok), 'early'); assert.equal(why({}, ...ok, 'blend'), 'tech'); assert.equal(why({ bank: -9999, lab: { n: 1, d: [] } }, ...ok), 'cash'); assert.equal(why({ bank: -9999 }, ...ok), '', 'the first is on the house'); assert.equal(why({ lab: { n: 0, d: [], p: P() } }, ...ok), 'busy');
  assert.equal(why({}, 'mezcal', ...ok.slice(1)), 'spirit'); assert.equal(why({}, 'gin', 'cosmic', ...ok.slice(2)), 'way'); assert.equal(why({}, 'gin', 'bright', ['lemon', 'lemon'], 'coupe', 'lemon', 'taste'), 'partner'); assert.equal(why({}, 'gin', 'bright', ['gin'], 'coupe', 'lemon', 'taste'), 'partner'); assert.equal(why({}, 'gin', 'bright', ['constructor'], 'coupe', 'lemon', 'taste'), 'partner'); assert.equal(why({}, 'gin', 'bright', ['lime', 'syrup', 'soda', 'cola'], 'coupe', 'lemon', 'taste'), 'many');
  assert.equal(why({}, 'gin', 'bright', ['lemon'], 'boot', 'lemon', 'taste'), 'glass'); assert.equal(why({}, 'gin', 'bright', ['lemon'], 'coupe', 'umbrella', 'taste'), 'garnish'); assert.equal(why({}, 'gin', 'bright', ['lemon'], 'coupe', 'lemon', 'luck'), 'aim');
  /* the mixers alone make long drinks in a tall glass */
  const rail = { built: { mixers: 1 } }; assert.equal(why(rail, 'gin', 'bitter', ['campari', 'sweetverm'], 'tall', 'lemon', 'taste'), '', 'the rail takes any two since rules 9'); rail.rules = 8; assert.equal(why(rail, ...ok), 'glass'); assert.equal(why(rail, 'gin', 'bright', ['lemon', 'syrup', 'soda'], 'tall', 'lemon', 'taste'), 'many'); assert.equal(why(rail, 'gin', 'bitter', ['campari', 'sweetverm'], 'tall', 'lemon', 'taste'), 'long'); assert.equal(why(rail, 'gin', 'garden', ['tonic'], 'tall', 'lemon', 'taste'), '');
  const one = { lab: { n: 1, d: [] } }, a = go(pub(one), [CREATE, CREATE, ['create', 'b', 'lager', 'crisp', 'easy', 'slow:kick'], ['advise', 1, 'push'], ['launch', 'Too Soon', 'ck1']]); assert.deepEqual(a.took, [true, false, false, false, false]);
  const b = go(pub(one), []); { const f = go(pub(), [CREATE]); assert.equal(f.bar.cash, go(pub()).bar.cash, 'the first one cost money'); assert.equal(f.bar.lab.p.paid, 0); } assert.equal(b.bar.cash - a.bar.cash, CONFIG.originals.cost[2]); assert.deepEqual(a.bar.lab, { n: 1, d: [], p: P({ id: 'h2', r: 'lime', h: 'build' }) }); assert.ok(!('lab' in go(pub()).bar));
  /* let go before a night is worked: half of it back. After that, nothing */
  const c = go(pub(one), [CREATE, ['scrap'], ['scrap']]); assert.deepEqual(c.took, [true, true, false]); assert.equal(b.bar.cash - c.bar.cash, CONFIG.originals.cost[2] / 2); const d = go(a.bar, []), e = go(a.bar, [['scrap']]); assert.equal(d.bar.cash, e.bar.cash); assert.ok(!e.bar.lab.p);
  for (const x of [a, c, e]) assert.equal(replay(x === e ? a.bar : pub(one), copy(x.S.log), CONFIG).result.checksum, x.S.result.checksum);
});

test('THREE NIGHTS OF WORK, the two questions, a name, launch night and the four cards, and the server plays every one of them the same', async () => {
  let bar = pub({}, 21); const d = db(bar), step_ = async (cmds) => { const r = go(bar, cmds), f = await file(d, bar, r.S); assert.equal(f.status, 200); assert.ok(f.json.match, 'night ' + bar.night + ': the server disagreed'); assert.deepEqual(copy(f.json.bar), copy(r.bar)); assert.deepEqual(r.took, cmds.map(() => true), 'night ' + bar.night); bar = r.bar; return r; };
  await step_([CREATE]); const one = await step_([['advise', 1, 'push']]); assert.equal(one.S.result.lab.work.n, 1); assert.equal(bar.lab.p.n, 1); assert.ok(bar.lab.p.x.every(v => v >= 0) && bar.lab.p.x[0] > 10);
  const n = one.S.log.length; assert.ok(n > 5); const got = one.S.lw.got.reduce((a, b) => a + b); assert.equal(got, bar.lab.p.x.reduce((a, b) => a + b));
  await step_([['advise', 2, 'dress']]); await step_([['launch', 'Low Embers', 'ck1'], ['launch', 'First Light', 'ck1'], ['mark', 'h1', 2], ['star', 'h1']]);
  assert.deepEqual(bar.layout.house, { ck1: 'h1' }); assert.ok(!bar.lab.p); assert.equal(bar.lab.n, 1); assert.equal(bar.lab.d[0].nm, 'First Light'); assert.deepEqual(bar.lab.d[0].i, [['whiskey', 4], ['lime', 1], ['soda', 3]]); assert.equal(bar.lab.d[0].z, 1);
  assert.equal(makeCtx(bar, CONFIG).cfg.drinks.h1.price, 12);
  const L = await step_([]); assert.equal(L.S.result.lab.cards.c.length, 4); assert.ok(L.S.lc.cups.length > 0, 'nobody poured one on launch night'); assert.deepEqual(bar.lab.d[0].c, L.S.result.lab.cards.c); assert.equal(bar.lab.d[0].at, bar.night - 1); assert.ok(bar.lab.d[0].sold > 0);
  const after = await step_([]); assert.ok(!(after.S.result.lab || {}).cards, 'the critics came twice'); assert.equal(rulesIn(after.S.log, CONFIG), 9);
});

test('a night with work in it comes back the same from every phase, and so does the evening it is named', () => {
  for (const [bar, cmds] of [[pub({ lab: { n: 0, d: [], p: P({ n: 1, x: [20, 9, 9, 9], d: ['smooth', null] }) } }), [['advise', 2, 'odd']]], [pub({ lab: { n: 0, d: [], p: P({ n: 2 }) } }), [['launch', 'Stool Two', 'ck0'], ['star', 'h1']]]]) {
    const at = [], a = go(bar, cmds, (S) => { if (S.tick % 211 === 0) at.push([S.tick, S.log.length, JSON.stringify({ ...S, queue: [] }), S.phase]); }); assert.ok(at.some(q => q[3] === 'service') && at.length > 8);
    for (const [tick, n, all] of at) { const r = resume(copy(bar), copy(a.S.log.slice(0, n)), tick, CONFIG); assert.equal(JSON.stringify({ ...r.S, queue: [] }), all, 'tick ' + tick); }
    const last = a.S.tick - 1, r = resume(copy(bar), copy(a.S.log.slice(0, -1)), last, CONFIG); assert.deepEqual(r.S.lab, a.S.lab); assert.deepEqual(r.S.layout, a.S.layout);
  }
});

test('THE NIGHT\'S OWN DICE ARE NEVER TOUCHED BY THE WORK: guests, orders and money are the same with a project as without', () => {
  const a = go(pub()), b = go(pub({ lab: { n: 0, d: [], p: P() } })); assert.ok(b.S.result.lab.work); for (const k of ['take', 'tips', 'served', 'guests', 'stars', 'turned', 'ticks']) assert.equal(a.S.result[k], b.S.result[k], k); assert.equal(a.S.rng, b.S.rng);
});

test('IDEAS: as many as there are hands, spread through service, none lost, bigger from better people, and the answers count from then on', () => {
  const C = CONFIG.originals; assert.deepEqual([0, 1, 3, 5, 9].map(h => LAB.ideasFor(CONFIG, h)), [5, 7, 11, 14, 14]);
  const at = [], r = go(pub({ lab: { n: 0, d: [], p: P() } }), [], (S) => { for (const f of S.fx) if (/^(idea|thimble|inspired|ppoint)$/.test(f.k) && !at.some(q => q.n === f.n)) at.push({ ...f, t: S.t, ph: S.phase, len: S.serviceS }); });
  const ideas = at.filter(f => f.k === 'idea'); assert.equal(ideas.length, C.ideas[0] + C.ideas[1]); assert.deepEqual([...new Set(ideas.map(f => f.who))].sort(), ['server', 'you']); assert.equal(at.filter(f => f.k === 'thimble').length, C.tasters); assert.equal(at.reduce((n, f) => n + f.v, 0), r.S.lw.got.reduce((a, b) => a + b));
  for (let i = 1; i < ideas.length; i++) assert.ok(Math.abs(ideas[i].t - ideas[i - 1].t - ideas[0].len / ideas.length) < 1.1, 'the ideas come in a lump');
  const crew = (n) => ({ hires: { server: 1, bartender: 1 }, crew: Object.fromEntries(['server', 'bartender'].map(k => [k, { name: 'A', look: 1, wage: 20, st: { speed: n, skill: n, charm: n } }])) }), sum = (o) => go(pub({ lab: { n: 0, d: [], p: P() }, ...o })).bar.lab.p.x.reduce((a, b) => a + b);
  assert.ok(sum(crew(9)) > sum(crew(2)) * 1.3);
  const T_ = (d) => LAB.timesOf({ d: [] }, CONFIG, P({ d })), base = T_([null, null]); assert.deepEqual(T_(['leave', null]), base); assert.ok(T_(['push', null])[2] > base[2] && T_(['push', null])[0] < base[0]); assert.ok(T_(['smooth', null])[0] > base[0]); assert.ok(T_([null, 'dress'])[1] > base[1]); assert.ok(T_([null, 'odd'])[3] > base[3]);
  /* the same idea again is worth less twist */
  assert.ok(LAB.timesOf({ d: [H('h1', { i: [['whiskey', 3], ['soda', 3], ['lime', 1]] })] }, CONFIG, P())[3] < base[3]);
});

test('the recipe you end up pouring: spirit, sour, bitter, sweet, long, and what the answers did to it', () => {
  const R = (over) => LAB.recipeOf(P({ i: ['soda', 'syrup', 'campari'], b: 'gin', ...over }));
  assert.deepEqual(R({}), [['gin', 3], ['campari', 1], ['syrup', 1], ['soda', 3]]); assert.deepEqual(R({ d: ['push', null] })[0], ['gin', 4]); assert.deepEqual(R({ d: ['smooth', null] })[3], ['soda', 4]);
  assert.deepEqual(R({ d: [null, 'simple'] }).length, 3); assert.equal(LAB.recipeOf(P({ d: [null, 'simple'] })).length, 3, 'a drink of three pours lost one');
  for (const p of [P(), P({ d: ['push', 'odd'] })]) assert.ok(LAB.readable(CONFIG, { ...H('h1'), i: LAB.recipeOf(p) }));
});

test('THE NAME: asked of the same filter as the pub\'s, never one the game sells, never one of your own, and changed once before the critics', () => {
  const bar = pub({ lab: { n: 1, d: [H('h1', { nm: 'Old Dog' })], p: P({ id: 'h2', n: 2 }) } }), r = go(bar, [['launch', 'shit', 'ck1'], ['launch', 'sh1t', 'ck1'], ['launch', '  ', 'ck1'], ['launch', '<<>>', 'ck1'], ['launch', 'NEGRONI', 'ck1'], ['launch', 'spritz', 'ck1'], ['launch', 'old dog', 'ck1'], ['launch', 'Stool Two', 'tap0'], ['launch', 'Stool Two', 'wine0'], ['launch', 'Stool Two', 'mix0'], ['launch', 'Old Dog'], ['launch', 'shit'], ['launch', 'Hank\'s Coat'], ['launch', 'Third Go']]);
  assert.deepEqual(r.took.slice(0, 9), Array(9).fill(false)); assert.deepEqual(r.took.slice(9), [true, false, false, true, false]);
  const d = r.bar.lab.d[1]; assert.equal(d.nm, 'Hank\'s Coat'); assert.equal(d.l, 'rail'); assert.deepEqual(r.bar.layout.house, { mix0: 'h2' }); assert.equal(makeCtx(r.bar, CONFIG).cfg.drinks.h2.kind, 'mixed');
  assert.equal(replay(bar, copy(r.S.log), CONFIG).result.checksum, r.S.result.checksum);
  const long = go(pub({ lab: { n: 0, d: [], p: P({ n: 2 }) } }), [['launch', 'The Longest Name Ever Put On A Board', 'ck1']]); assert.ok(long.bar.lab.d[0].nm.length <= CONFIG.prices.nameMax); assert.ok(long.bar.lab.d[0].nm.length > 5);
});

test('AS MANY OF YOUR OWN AS THE CHAPTER GIVES, whatever is asked and whatever was saved (fame.test.mjs has the four)', () => {
  assert.equal(CONFIG.originals.menuBy[1], 1); const early = { n: 2, nights: 2, cheers: 3, season: 0 };
  const two = own([H('h1'), H('h2', { nm: 'Two' })], { ck0: 'h1', ck1: 'h2' }), ctx = makeCtx(two, CONFIG); assert.deepEqual([ctx.map.stations.ck0.drink, ctx.map.stations.ck1.drink], ['h1', 'h2']); { const five = makeCtx({ ...two, rules: 5 }, { ...CONFIG, rules: 5 }); assert.deepEqual([five.map.stations.ck0.drink, five.map.stations.ck1.drink], ['h1', 'martini']); }
  const r = go(pub({ chap: early, lab: { n: 1, d: [H('h1')], p: P({ id: 'h2', n: 2 }) }, layout: { ...pub().layout, house: { ck0: 'h1' } } }), [['launch', 'Second', 'ck1'], ['launch', 'Second', 'ck0']]); assert.deepEqual(r.took, [false, true]); assert.deepEqual(r.bar.layout.house, { ck0: 'h2' }); assert.equal(r.bar.lab.d.length, 2);
});

test('THE FOUR CRITICS: each wants something else, price and glass count, a copy bores Iggy, and the first is taken warmly', () => {
  const lc = { cups: [], mood: [0, 0, 0, 0] }, d = H('h2', { b: 'whiskey', t: 'bright', i: [['whiskey', 3], ['lime', 1], ['soda', 3]], g: 'coupe', r: 'cherry', x: [60, 60, 60, 60], c: undefined }), was = H('h1', { b: 'whiskey', t: 'bright' }), J = (o, l = lc, m = 0, lab = { d: [was] }) => LAB.judge(CONFIG, { d: [...lab.d, o] }, o, l, m).c;
  const base = J(d); assert.ok(base.every(n => n >= 1 && n <= 10)); assert.ok(J({ ...d, x: [200, 60, 60, 60] })[0] > base[0]); assert.ok(J({ ...d, x: [60, 60, 300, 60] })[1] > base[1]); assert.ok(J({ ...d, x: [60, 300, 60, 60] })[2] > base[2]); assert.ok(J({ ...d, x: [60, 60, 60, 300] })[3] > base[3]);
  assert.ok(J(d, lc, 2)[1] < base[1]); assert.ok(J({ ...d, g: 'tall', r: 'lime' })[2] > base[2] + 1); assert.ok(J({ ...d, t: 'garden' })[3] >= base[3]);
  const cup = { cups: [1, 1, 1, 1], mood: [0, 0, 0, 0] }, bad = { cups: [-1, -1, -1, -1], mood: [0, 0, 0, 0] }; assert.ok(J(d, cup).reduce((a, b) => a + b) > J(d, bad).reduce((a, b) => a + b));
  const neg = { ...d, b: 'gin', i: [['gin', 3], ['campari', 1], ['sweetverm', 1]], x: [100, 100, 100, 100] }, not = { ...neg, i: [['gin', 3], ['campari', 1], ['syrup', 1]] }; assert.equal(LAB.classicOf(CONFIG, ['gin', 'sweetverm', 'campari']), 'negroni'); assert.ok(J(neg)[3] <= J(not)[3] - 1);
  const first = J({ ...d, x: [0, 0, 0, 0] }, bad, 9, { d: [] }); assert.ok(first.every(n => n >= 3)); assert.ok(J({ ...d, x: [0, 0, 0, 0] }, bad, 9)[2] < 3);
  /* why, in keys the page has words for */
  assert.ok(LAB.judge(CONFIG, { d: [was, neg] }, neg, cup, 3).y[3].includes('copy')); assert.ok(LAB.judge(CONFIG, { d: [was, neg] }, neg, cup, 3).y[1].includes('dear'));
  /* the mood is drawn from the pub and the drink, so the night opened again changes nothing */
  const b = own([H('h1', { c: undefined, x: [40, 40, 40, 40] })]); assert.deepEqual(startNight(b, CONFIG).lc, startNight({ ...copy(b), night: 14 }, CONFIG).lc);
});

test('THE SPREAD of three crews stays inside the design\'s table (section 5.3), the two warm rules and the bonus for a first try aside', () => {
  const crew = (k, n) => ({ hires: Object.fromEntries(k.map(r => [r, 1])), crew: Object.fromEntries(k.map(r => [r, { name: 'A', look: 1, wage: 20, st: { speed: n, skill: n, charm: n } }])) });
  /* [the pub, the drink, low, middle, high]. Since rules 9 the pairing counts */
  const rows = [['alone, a fine mix', { hires: {} }, { b: 'gin', t: 'tropical', i: ['lime', 'syrup'], g: 'coupe', r: 'cherry' }, 16, 18, 20], ['alone, a good mix', { hires: {} }, { b: 'whiskey', t: 'bright', i: ['lime', 'soda'], g: 'tall', r: 'cherry' }, 19, 21, 23], ['two hires at 4, great', crew(['server', 'bartender'], 4), { b: 'gin', t: 'bitter', i: ['campari', 'sweetverm', 'soda'], g: 'tall', r: 'orange' }, 27, 29, 31]];
  for (const [name, over, o, lo, mid, hi] of rows) {
    const all = []; for (let k = 0; k < 9; k++) { let bar = pub({ ...over, lab: { n: 1, d: [H('h1', { b: o.b, t: o.t })], p: P({ id: 'h2', ...o }) } }, 300 + k * 41); for (let i = 0; i < 3; i++) bar = go(bar).bar; const p = bar.lab.p; assert.equal(p.n, 3); const d = { ...H('h2'), ...o, i: LAB.recipeOf(p), x: p.x, c: undefined }; for (let q = 0; q < 6; q++) all.push(LAB.judge(CONFIG, { d: [bar.lab.d[0], d] }, d, { cups: [], mood: [0, 1, 2, 3].map(z => ((k * 7 + q * 5 + z * 3) % 16) / 10 - 0.75) }, 0).c.reduce((a, b) => a + b)); }
    all.sort((a, b) => a - b); const at = (q) => all[Math.floor(q * (all.length - 1))]; assert.ok(Math.abs(at(0.5) - mid) <= 2 && at(0.1) >= lo - 1 && at(0.9) <= hi + 2, name + ': ' + [at(0.1), at(0.5), at(0.9)] + ' against ' + [lo, mid, hi]);
  }
});

test('HYPE: a rush after the critics that fades, none for a poor one, and a price over the listed one puts some of them off', () => {
  const C = CONFIG.originals, h = (c, n) => LAB.hypeOf(CONFIG, H('h1', { c, at: 10 }), n), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' is not ' + b);
  near(h([6, 6, 5, 5], 11), 0.03); near(h([7, 7, 7, 6], 11), 0.055); near(h([10, 10, 10, 10], 11), 0.1); assert.equal(h([4, 4, 4, 4], 11), 0); near(h([7, 7, 7, 6], 12), 0.055 * 0.85); assert.ok(h([7, 7, 7, 6], 14) > 0.03 && h([7, 7, 7, 6], 60) === 0); assert.equal(LAB.hypeOf(CONFIG, H('h1', { c: undefined }), 11), 0);
  const sold = (at) => { let n = 0; for (let k = 0; k < 6; k++) n += play(own([H('h1', { c: [10, 9, 9, 10], at })], { ck1: 'h1' }, 40 + k)).bar.lab.d[0].sold - 12; return n; }; assert.ok(sold(12) > sold(undefined) * 1.3, 'nobody asks for it by name');
  assert.equal(C.priceCools, 1); const S = { call: { id: 'h1', rate: 0.1 }, layout: { board: { marks: { h1: 5 } } } }, cfg = makeCtx(own(), CONFIG).cfg, off = { ...cfg, originals: { ...C, priceCools: 0 } }, at = (n, k = 'date') => { S.layout.board.marks.h1 = n; return LAB.callOf(S, cfg, k); };
  assert.equal(LAB.callOf(S, off, 'date'), 0.1); assert.equal(at(0), 0.1); assert.equal(at(-3), 0.1, 'a cheap one is asked for by name more than its fame'); assert.ok(at(1) < 0.1 && at(1) > 0.08 && at(3) < at(1) && at(7) < at(3) && at(7) < 0.07 && at(7) > 0.02, [at(1), at(3), at(7)].join()); assert.ok(at(5, 'regular') < at(5, 'date'), 'who minds a price more is not put off more');
});

test('THE NOTEBOOK fills by making, and stays', () => {
  const r = go(pub({ lab: { n: 0, d: [], p: P({ n: 2 }) } }), [['launch', 'One', 'ck1']]), L = r.bar.lab; assert.equal(L.book.length, 2 * 5); assert.ok(LAB.knows(L, 'whiskey', 'bright') && LAB.knows(L, 'whiskey', 'lime') && LAB.knows(L, 'lime', 'bright') && LAB.knows(L, 'soda', 'bright')); assert.ok(!LAB.knows(L, 'gin', 'bright') && !LAB.knows(L, 'lime', 'tropical'));
  assert.equal(LAB.lineSays('whiskey', 'tropical'), -2); assert.equal(LAB.lineSays('lime', 'tropical'), 1); assert.equal(LAB.lineSays('gin', 'cola'), -1); assert.equal(LAB.lineSays('gin', 'lime'), 0); assert.deepEqual(LAB.tidy({ n: 1, d: [], book: 'AaAaBb' }).book, 'AaBb'); assert.ok(!('book' in LAB.tidy({ n: 1, d: [], book: 7 })));
  const again = go({ ...r.bar, lab: { ...L, d: [] } }); assert.equal(again.bar.lab.book, L.book);
});

test('a project this page cannot read waits: it is not worked, not lost, and can be let go', () => {
  for (const p of [P({ b: 'mezcal' }), P({ i: ['honey'] }), P({ t: 'cosmic' }), P({ k: 'b' }), P({ x: 'no' })]) { const b = pub({ lab: { n: 0, d: [], p } }), r = go(b, [CREATE]); assert.deepEqual(r.took, [false]); assert.deepEqual(r.bar.lab.p, p); assert.deepEqual(go(b, [['scrap']]).took, [true]); }
});

test('WHAT THE PAGE SAYS: names to start from that the filter takes, four critics with three lines for each band, and a word for every reason', () => {
  const sold = new Set(Object.values(CONFIG.drinks).flatMap(d => [d.name, d.short]).filter(Boolean).map(n => n.toLowerCase())), all = Object.values(PAGE.NAMES).flat(), dash = new RegExp('[' + String.fromCharCode(8211, 8212) + ']');
  assert.deepEqual(Object.keys(PAGE.NAMES), Object.keys(LAB.WAYS)); for (const w in PAGE.NAMES) assert.equal(PAGE.NAMES[w].length, 10, w); assert.equal(new Set(all).size, all.length);
  for (const n of all) { assert.ok(n.length <= CONFIG.prices.nameMax, n + ' is too long'); assert.equal(cleanName(n, CONFIG.prices.nameMax), n); assert.ok(nameOk(n), n); assert.ok(!sold.has(n.toLowerCase()), n); }
  for (const [id] of LAB.CRITICS) { const c = PAGE.CRITICS[id]; assert.ok(c.name && c.paper && c.wants && c.art); assert.deepEqual(c.says.map(b => b.length), [3, 3, 3]); for (const t of c.says.flat()) assert.ok(t.length < 70 && !dash.test(t) && !/tycoon/i.test(t), t); }
  assert.deepEqual(Object.keys(PAGE.SIPS), LAB.STATS); for (const k in PAGE.SIPS) assert.equal(PAGE.SIPS[k].length, 3);
  const src = fs.readFileSync(new URL('../lab.js', import.meta.url), 'utf8'), keys = new Set([...src.matchAll(/say\(\d, J\.\w+, '(\w+)'\)/g)].map(m => m[1]).concat('cup', 'cupbad')); assert.ok(keys.size >= 10); for (const k of keys) assert.ok(PAGE.WHY[k], k);
});

test('A NIGHT ON RULES 4 (the few days between the ground and the drinks): one pours, and nothing is worked on, scored or asked for by name', () => {
  const bar = own([H('h1', { c: undefined, x: [50, 50, 50, 50] })]); bar.lab.p = P({ id: 'h2' }); const four = { ...CONFIG, rules: 4 }, ctx = makeCtx({ ...bar, rules: 4 }, four), S = startNight({ ...bar, rules: 4 }, four), bot = makeBot(); while (S.phase !== 'closed') { bot(S, ctx); step(S, ctx); } cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0); assert.ok(!did(S, ctx, 'scrap')); cmd(S, ctx, 'end');
  assert.deepEqual(S.log[0], [0, 'rules', 4]); assert.ok(!S.lab && !S.lw && !S.lc && !S.call && !S.result.lab); const r = replay(copy(bar), copy(S.log), CONFIG); assert.equal(r.S.rules, 4); assert.equal(r.ctx.map.stations.ck1.drink, 'h1'); assert.equal(r.result.checksum, S.result.checksum);
  const next = endNight(r.S, r.ctx, bar).bar; assert.deepEqual(next.lab, bar.lab); assert.equal(next.rules, 9);
});

test('lab.js is behind the loading screen for a pub that has one, so it stays small: with it the biggest pub still starts inside its limit', () => {
  const kb = gzipSync(fs.readFileSync(new URL('../lab.js', import.meta.url))).length / 1024; assert.ok(kb < 15.5, 'lab.js is ' + kb.toFixed(1) + ' KB');
});

test('YOUR LOOK CHANGED IN THE MIDDLE OF A NIGHT with an Original pouring and another being worked on: it replays, it resumes, and the server plays the same night', async () => {
  const W = CONFIG.wardrobe.shirt, bar = own([H('h1', { x: [90, 60, 60, 60], c: undefined })]); bar.lab.p = P({ id: 'h2', n: 1 }); const now = bar.layout.me && bar.layout.me.shirt, mine = Object.keys(W).filter(id => id !== now && !W[id].cost && !W[id].unlock && !W[id].gift), dear = Object.keys(W).find(id => W[id].cost && !W[id].gift);
  bar.layout.owned = bar.layout.owned.concat('me:shirt:' + dear); const put = mine[0] || dear, ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), bot = makeBot(); let at = 0, mid = null;
  while (!S.done) { if (S.phase === 'service' && S.t > 60 && !at) { at = S.tick; command(S, 'wear', 'shirt', put); } bot(S, ctx); step(S, ctx); if (at && S.tick === at + 200) mid = { tick: S.tick, n: S.log.length, all: JSON.stringify({ ...S, queue: [] }) }; }
  assert.ok(S.log.some(c => c[0] === at && c[1] === 'wear' && c[3] === put), 'it was not taken in the middle of the night'); assert.equal(S.layout.me.shirt, put); assert.ok(S.result.lab.work && S.result.lab.cards);
  const r = replay(copy(bar), copy(S.log), CONFIG); assert.equal(r.result.checksum, S.result.checksum); const m = resume(copy(bar), copy(S.log.slice(0, mid.n)), mid.tick, CONFIG); assert.equal(JSON.stringify({ ...m.S, queue: [] }), mid.all);
  const f = await file(db(bar), bar, S); assert.equal(f.status, 200); assert.ok(f.json.match); const next = endNight(S, ctx, bar).bar; assert.deepEqual(copy(f.json.bar), copy(next)); assert.equal(next.layout.me.shirt, put); assert.deepEqual(next.lab.d[0].c, S.result.lab.cards.c); assert.equal(next.lab.p.n, 2);
});
