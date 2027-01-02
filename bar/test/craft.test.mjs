/* Run The Pub, rules 9: THE CRAFT. Combos that count, how a drink is made, what is open and what opens it, the test mix, the classics, and night one with three drinks.
 * `old-nights7.json` was played by the game as it was before (config 54, rules 8).      node --test bar/test/craft.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, rulesIn, cashNow, goalOf, careerOf, payOf, asksNow, statsOf, trainList, trainNot } from '../sim.js';
import * as LAB from '../lab.js';
import { CLASSICS } from '../lore.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { claimable, cleanLog, handle } from '../../functions/_bar/api.js';
import { pack, unpack } from '../../functions/_bar/shelf.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';
import { carryFrom } from '../../functions/_bar/carry.js';

const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights7.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x)), O = CONFIG.originals, U = O.unlock;
const begin = (bar) => ({ ctx: makeCtx(bar, CONFIG), S: startNight(bar, CONFIG), bar });
const did = (n, ...c) => { const k = n.S.log.length; command(n.S, ...c); step(n.S, n.ctx); return n.S.log.length > k; };
const toShut = (n) => { const bot = makeBot(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); } did(n, 'lockup'); if (n.S.card) did(n, 'pick', 0); return n; };
const done = (n) => { did(n, 'end'); assert.ok(n.S.done); const next = endNight(n.S, n.ctx, n.bar).bar; assert.equal(replay(copy(n.bar), copy(n.S.log), CONFIG).result.checksum, n.S.result.checksum, 'the replay disagrees'); assert.ok(cleanLog(n.S.log)); return next; };
const night = (bar, cmds = []) => { const n = toShut(begin(bar)), took = cmds.map(c => did(n, ...c)); return { ...n, took, bar: done(n) }; };
const H = (i, over) => ({ id: 'h' + i, nm: 'Glass ' + i, k: 'c', b: 'whiskey', t: 'bright', i: [['whiskey', 4], ['lemon', 1]], g: 'rocks', r: 'lemon', a: 'taste', x: [60, 50, 40, 60], w: 1, sold: 0, pf: 0, c: [6, 6, 6, 5], at: 2, ...over });
const has = (o, x) => { const [k, id] = x.split(':'); return o[k].includes(id); };
/* a pub on its second night, with nothing built */
const second = (over = {}) => ({ ...newBar(CONFIG, 91), night: 2, cash: 300, ...over });

test('OLD NIGHTS on rules 8 come back the same to the checksum, the cash and every drink, whole or part way through', () => {
  assert.ok(OLD.length >= 10 && OLD.some(o => o.log.some(c => c[1] === 'launch')) && OLD.some(o => !o.bar.lab));
  for (const o of OLD) {
    assert.equal(rulesIn(o.log, CONFIG), 8); const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r); assert.equal(r.S.rules, 8); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night); assert.equal(r.result.take, o.take);
    const e = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)).bar; assert.equal(e.cash, o.cash); assert.deepEqual(e.lab || null, o.lab); assert.deepEqual(e.layout.house || null, o.house); assert.equal(e.rules, CONFIG.rules);
    const m = resume(upgradeBar(copy(o.bar), CONFIG), copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.equal(midSum(m.S), o.mid.sum); assert.equal(m.S.rules, 8);
  }
});

test('AN OLDER PUB ONLY GAINS: every part it could use is open, its rail pours what it poured, and its drinks and awards are as they were', () => {
  let rail = 0; for (const o of OLD) {
    const b = upgradeBar({ ...copy(o.bar), rules: 9 }, CONFIG), S = startNight(b, CONFIG), ctx = makeCtx(b, CONFIG), open = LAB.openOf(CONFIG, S); assert.equal(b.nine, 1); assert.deepEqual(b.lab, o.bar.lab);
    if (b.built.mixers) { rail++; assert.equal(b.all, 1); for (const k of ['spirits', 'mixins', 'flavors', 'garnish']) assert.equal(open[k].length, Object.keys({ spirits: LAB.SPIRITS, mixins: LAB.PARTNERS, flavors: LAB.WAYS, garnish: LAB.GARNISH }[k]).length, k); for (const t of ['build', 'shake', 'stir']) assert.ok(open.techniques.includes(t)); }
    else assert.ok(!b.all);
    const was = o.bar.layout.menu || {}, mine = b.layout.house || {}; if (b.built.mixers) { if (!mine.mix0) assert.equal(ctx.map.stations.mix0.drink, was.mix0 || 'rumcoke'); if (!mine.mix1) assert.equal(ctx.map.stations.mix1.drink, was.mix1 || 'vodsoda'); }
    assert.deepEqual(upgradeBar(copy(b), CONFIG), b, 'loading it twice changed it');
  }
  assert.ok(rail > 3);
});

test('NIGHT ONE pours three things: beer first, then the first mixed drink, and amber is there the next day', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const n = begin(newBar(CONFIG, seed)), M = n.ctx.map.stations, open = Object.keys(CONFIG.menu.lines).filter(l => (!M[l].needs || n.S.built[M[l].needs]));
    assert.deepEqual(open, ['tap0', 'shot', 'mix0']); assert.deepEqual(open.map(l => M[l].drink), ['lager', 'shot', 'whiskeycola']);
    const wants = [], seen = new Set(), bot = makeBot(); while (n.S.phase !== 'closed' && n.S.tick < 40000) { bot(n.S, n.ctx); step(n.S, n.ctx); for (const p of n.S.patrons) for (const d of p.round ? p.round.map(o => o.d) : p.want ? [p.want] : []) if (!seen.has(p.id)) { seen.add(p.id); wants.push(d); } }
    assert.equal(wants[0], 'lager', 'seed ' + seed); assert.ok(n.S.result.served > 0);
    const two = begin({ ...newBar(CONFIG, seed), night: 2 }); assert.ok(!two.ctx.map.stations.tap1.needs);
  }
  assert.equal(LAB.whyNot(startNight(newBar(CONFIG, 3), CONFIG), CONFIG, 'whiskey', 'bright', ['lemon'], 'tall', 'lemon', 'taste'), 'early');
});

test('THE FIRST DRINK IS ON THE HOUSE, on night two, with nothing built, and two nights of work make it', () => {
  const C = ['create', 'c', 'whiskey', 'bright', 'lemon', 'rocks:lemon:taste:shake'];
  const a = night(second(), [C, C]); assert.deepEqual(a.took, [true, false]); assert.equal(a.bar.cash, night(second()).bar.cash); assert.equal(a.bar.lab.p.h, 'shake'); assert.equal(LAB.nightsOf(CONFIG, a.bar.lab.p), 2); assert.equal(LAB.nightsOf(CONFIG, { i: ['lemon', 'syrup'] }), 3);
  const b = night(a.bar, [['launch', 'Too Soon', 'mix0']]); assert.deepEqual(b.took, [false]); const c = night(b.bar, [['launch', 'Porch Light', 'mix0']]); assert.deepEqual(c.took, [true]); assert.equal(c.bar.lab.d[0].h, 'shake');
  const d = night(c.bar, [C]); assert.ok(LAB.totalOf(d.bar.lab.d[0]) >= 4); assert.ok(d.S.used.lemon > 0, 'nobody was poured one'); assert.ok(d.bar.lab.p && d.bar.lab.p.paid === O.cost[0], 'the second one is at the listed price');
  assert.ok(d.S.result.lab.open.some(u => u.id === 'gingerale'), JSON.stringify(d.S.result.lab.open)); assert.ok(LAB.openOf(CONFIG, d.bar).mixins.includes('gingerale'));
});

test('WHAT IS OPEN: one place says, a new pub starts with a handful, and a create asks for nothing else', () => {
  const S = startNight(second(), CONFIG), open = LAB.openOf(CONFIG, S); assert.deepEqual({ ...open }, { spirits: ['vodka', 'whiskey'], mixins: ['lime', 'lemon', 'syrup', 'cola', 'soda'], flavors: ['bright', 'sweet', 'spiced'], glasses: ['rocks', 'tall'], garnish: ['lime', 'lemon', 'cherry'], techniques: ['build', 'shake'] });
  const why = (...a) => LAB.whyNot(S, CONFIG, ...a), ok = ['whiskey', 'bright', ['lemon'], 'tall', 'lemon', 'taste', 'shake']; assert.equal(why(...ok), '');
  assert.equal(why('gin', ...ok.slice(1)), 'spirit'); assert.equal(why('whiskey', 'smoky', ...ok.slice(2)), 'way'); assert.equal(why('whiskey', 'bright', ['mezcal'], ...ok.slice(3)), 'partner'); assert.equal(why('whiskey', 'bright', ['bitters'], ...ok.slice(3)), 'partner'); assert.equal(why('whiskey', 'bright', [], ...ok.slice(3)), 'partner'); assert.equal(why('whiskey', 'bright', ['lemon', 'syrup', 'cola'], ...ok.slice(3)), 'many');
  assert.equal(why('whiskey', 'bright', ['lemon'], 'coupe', 'lemon', 'taste', 'shake'), 'glass'); assert.equal(why('whiskey', 'bright', ['lemon'], 'tall', 'mint', 'taste', 'shake'), 'garnish'); assert.equal(why(...ok.slice(0, 6), 'flame'), 'tech'); assert.equal(why(...ok.slice(0, 5), 'luck', 'shake'), 'aim');
  const C = { ...S, built: { cocktails: 1 } }, o = LAB.openOf(CONFIG, C); for (const g of U.stem) assert.ok(o.glasses.includes(g)); assert.equal(LAB.whyNot(C, CONFIG, 'whiskey', 'bright', ['lemon', 'syrup', 'cola'], 'coupe', 'lemon', 'taste', 'shake'), '');
});

test('LEVELS come from the drinks that were judged and nothing else: a point each, two from 26, three from 31', () => {
  const at = (...T) => LAB.pointsOf(CONFIG, { d: T.map((c, i) => H(i + 1, { c })) }).whiskey; assert.equal(at([6, 6, 6, 7]), 1); assert.equal(at([7, 7, 6, 6]), 2); assert.equal(at([8, 8, 8, 7]), 3); assert.equal(at([6, 6, 6, 7], [8, 8, 8, 7], [7, 7, 7, 7]), 6); assert.equal(at(undefined), undefined);
  assert.deepEqual([undefined, 0, 1, 2, 3, 6, 9, 10, 99].map(n => LAB.levelAt(CONFIG, n)), [1, 1, 2, 2, 3, 4, 4, 5, 5]);
  /* and every level is worth a little */ const p = { ...H(9), id: 'h9', x: [0, 0, 0, 0], n: 1, d: [null, null], i: ['lemon'] }, lab = (n) => ({ n, d: Array.from({ length: n }, (_, i) => H(i + 1)) }); const m = [0, 1, 4, 12].map(n => LAB.timesOf(lab(n), CONFIG, p)[1]); assert.ok(m[0] < m[1] && m[1] < m[2] && m[2] < m[3] && m[3] < m[0] * 1.25, m.join());
});

test('NO PUB CAN GET STUCK: everything a classic opens, levels open too, from nothing, with or without the cocktail station', () => {
  const all = [...new Set([...Object.values(U.classics).flat(), ...U.levels.map(l => l[0])])]; for (const x of Object.values(U.classics).flat()) assert.ok(U.levels.some(l => l[0] === x), x + ' has no way round');
  const kinds = { spirits: LAB.SPIRITS, mixins: LAB.PARTNERS, flavors: LAB.WAYS, garnish: LAB.GARNISH }; for (const k in kinds) for (const id in kinds[k]) assert.ok(U.start[k].includes(id) || all.includes(k + ':' + id), k + ' ' + id + ' never opens'); for (const t of LAB.TECHS) assert.ok(U.start.techniques.includes(t) || all.includes('techniques:' + t), t); for (const g of LAB.GLASSES) assert.ok(U.start.glasses.includes(g) || U.stem.includes(g) || all.includes('glasses:' + g), g);
  /* a player who picks at random and never test mixes, with the worst scores there are */
  const took = []; for (let seed = 1; seed <= 10; seed++) {
    let r = seed * 7919; const rnd = (n) => { r = (r * 1103515245 + 12345) % 2147483648; return Math.floor(r / 2147483648 * n); }, S = { built: {}, lab: { n: 0, d: [] } }, of = (l) => l[rnd(l.length)]; let k = 0, idle = 0;
    for (; k < 900; k++) { const o = LAB.openOf(CONFIG, S); if (all.every(x => has(o, x))) break; const n = LAB.nextOf(CONFIG, S); assert.ok(n.length > 0 && n.every(u => u.need > u.have), 'nothing to go for with ' + k + ' made'); const b = of(o.spirits), i = [of(o.mixins)]; if (rnd(2)) { const j = of(o.mixins); if (j !== i[0]) i.push(j); } S.lab.d.push(H(k + 1, { b, t: of(o.flavors), i: [[b, 3], ...i.map(q => [q, 1])], c: [1, 1, 1, 1] })); }
    assert.ok(k < 900, 'stuck without ' + all.filter(x => !has(LAB.openOf(CONFIG, S), x))); took.push(k);
  }
  assert.ok(Math.max(...took) < 260, took.join());
});

test('nextOf names what is closest, what for and how far, and never something already open', () => {
  const S = second({ lab: { n: 1, d: [H(1)] } }), N = LAB.nextOf(CONFIG, S), o = LAB.openOf(CONFIG, S); assert.equal(N.length, 3); assert.equal(N[0].how, 'classic'); assert.ok(N.some(u => u.how === 'level'));
  for (const u of LAB.nextOf(CONFIG, S, 99)) { assert.ok(!o[u.kind].includes(u.id)); assert.ok(['level', 'classic', 'station'].includes(u.how) && u.need > u.have && u.of); }
  assert.ok(LAB.nextOf(CONFIG, S, 99).some(u => u.how === 'station'));
});

test('THE TEST MIX: one a night number, free, from what is open. It finds a classic or says how two things get on', () => {
  const n = begin(second()), cash = cashNow(n.S); for (const c of [['testmix', 'gin', 'tonic'], ['testmix', 'vodka', ''], ['testmix', 'vodka', 'soda+soda'], ['testmix', 'vodka', 'lime+lemon+syrup+cola'], ['testmix', 'constructor', 'soda'], ['testmix']]) assert.ok(!did(n, ...c), c.join());
  assert.equal(LAB.mixNot(n.S, CONFIG, 'gin', ['soda']), 'spirit'); assert.equal(LAB.mixNot(n.S, CONFIG, 'vodka', ['tonic']), 'partner'); assert.equal(LAB.mixNot(n.S, CONFIG, 'vodka', ['lime', 'lemon', 'syrup', 'cola']), 'many');
  assert.ok(did(n, 'testmix', 'vodka', 'soda')); assert.equal(cashNow(n.S), cash); assert.deepEqual(n.S.mixed.word, 'classic'); assert.equal(n.S.mixed.d, 'vodsoda'); assert.deepEqual(n.S.mixed.open, [{ kind: 'spirits', id: 'gin' }, { kind: 'mixins', id: 'tonic' }]); assert.deepEqual(n.S.lab.cl, ['vodsoda']); assert.ok(LAB.openOf(CONFIG, n.S).spirits.includes('gin'));
  assert.ok(LAB.knows(n.S.lab, 'vodka', 'soda')); assert.equal(LAB.mixNot(n.S, CONFIG, 'whiskey', ['cola']), 'done'); assert.ok(!did(n, 'testmix', 'whiskey', 'cola'), 'two in one night');
  toShut(n); assert.ok(!did(n, 'testmix', 'whiskey', 'cola'), 'the same night number after close'); const next = done(n); assert.equal(next.lab.tm, 2); assert.ok(!next.lab.p && next.lab.d.length === 0, 'a classic was made into a drink of theirs');
  const m = begin(next); assert.ok(did(m, 'testmix', 'whiskey', 'cola')); assert.ok(['great', 'good', 'fine', 'odd'].includes(m.S.mixed.word)); assert.deepEqual(m.S.lab.cl, ['vodsoda']);
  const one = begin(newBar(CONFIG, 4)); assert.equal(LAB.mixNot(one.S, CONFIG, 'vodka', ['soda']), 'early'); assert.ok(!did(one, 'testmix', 'vodka', 'soda'));
  const busy = begin(second()), bot = makeBot(); while (busy.S.phase !== 'service') { bot(busy.S, busy.ctx); step(busy.S, busy.ctx); } assert.equal(LAB.mixNot(busy.S, CONFIG, 'vodka', ['soda']), 'shut'); assert.ok(!did(busy, 'testmix', 'vodka', 'soda'));
});

test('FIFTEEN CLASSICS, every one can be found, each opens something, and there are words for all of them', () => {
  const L = LAB.classicsOf(CONFIG); assert.equal(L.length, 15); assert.deepEqual(Object.keys(CLASSICS).sort(), L.slice().sort()); const dash = new RegExp('[' + String.fromCharCode(8211, 8212) + ']');
  for (const c in CLASSICS) { assert.ok(CLASSICS[c].clue.length < 90 && CLASSICS[c].lore.length < 110, c); assert.ok(!dash.test(CLASSICS[c].clue + CLASSICS[c].lore)); assert.ok(!CLASSICS[c].clue.toLowerCase().includes(CONFIG.drinks[c].name.toLowerCase()), 'the clue gives away ' + c); }
  for (const c of L) { const r = CONFIG.drinks[c].recipe.map(q => q[0]); assert.equal(LAB.classicOf(CONFIG, r), c); assert.ok(r.length <= 4 && LAB.SPIRITS[r[0]] && r.slice(1).every(i => LAB.PARTNERS[i]), c); }
  const S = { built: {}, no: 9, lab: { n: 1, d: [H(1)], cl: [] } }; let n = 0; for (; n < 40; n++) { const m = LAB.mixable(CONFIG, S); if (!m.length) break; S.lab.cl.push(m[0]); } assert.equal(S.lab.cl.length, 15, 'left: ' + L.filter(c => !S.lab.cl.includes(c)));
});

test('A CLASSIC YOU FOUND IS YOURS TO SELL, with nothing to pay, once its line is open', () => {
  const b = (cl) => second({ night: 8, cash: 2000, built: { tap3: 1, mixers: 1 }, lab: { n: 0, d: [], cl } });
  const a = night(b(['gintonic']), [['menu', 'mix0', 'gintonic'], ['menu', 'mix1', 'margarita']]); assert.deepEqual(a.took, [true, false]); assert.equal(a.bar.cash, night(b(['gintonic'])).bar.cash);
  const c = night(b([]), [['menu', 'mix0', 'gintonic']]); assert.deepEqual(c.took, [false]); assert.deepEqual(night(b(['martini']), [['menu', 'ck0', 'martini']]).took, [false]);
});

test('HOW IT IS MADE: citrus is shaken, all spirits stirred, long ones built, mint muddled, orange flamed. The wrong way costs and somebody says so', () => {
  const T = LAB.techOf; assert.equal(T('shake', ['lemon', 'syrup']), 1); assert.equal(T('stir', ['lemon']), -1); assert.equal(T('stir', ['sweetverm', 'bitters']), 1); assert.equal(T('shake', ['sweetverm']), -1); assert.equal(T('build', ['sweetverm']), 0); assert.equal(T('build', ['soda']), 1); assert.equal(T('shake', ['soda']), -1); assert.equal(T('muddle', ['lime', 'soda'], 'mint'), 1); assert.equal(T('muddle', ['soda'], 'lime'), -1); assert.equal(T('flame', ['bitters'], 'orange'), 1); assert.equal(T('flame', ['cola'], 'cherry'), -1); assert.equal(T(undefined, ['soda']), 0);
  const j = (h) => LAB.judge(CONFIG, { d: [H(1), H(2, { h })] }, H(2, { h, x: [70, 70, 70, 70] }), { cups: [], mood: [0, 0, 0, 0] }, 0), sum = (h) => j(h).c.reduce((a, b) => a + b); assert.ok(sum('shake') >= sum(undefined) && sum(undefined) > sum('stir')); assert.ok(j('shake').y[1].includes('tech') && j('stir').y[1].includes('techbad'));
});

test('COMBOS COUNT: the same crew and the same work, and a great pairing beats a fine one by about six and an odd one by about twelve', () => {
  const D = { great: ['whiskey', 'spiced', ['bitters', 'gingerale']], odd: null }; void D; const by = {}; for (const b of ['whiskey', 'gin', 'vodka', 'rum']) for (const t in LAB.WAYS) for (const i in LAB.PARTNERS) for (const k in LAB.PARTNERS) if (i < k) { const w = LAB.matchOf(b, t, [i, k]).word; if (!LAB.secretOf(CONFIG, b, t, [i, k])) (by[w] = by[w] || []).push([b, t, [i, k]]); }
  const base = [46, 40, 38, 40], mean = {}; for (const w in by) { let n = 0; for (const [b, t, i] of by[w]) { const p = { id: 'h2', b, t, i, g: 'tall', r: 'lemon', a: 'taste', x: base, d: [null, null] }, m = LAB.timesOf({ d: [] }, CONFIG, p), d = { ...p, i: [[b, 3], ...i.map(q => [q, 1])], x: base.map((v, k) => Math.round(v * m[k])) }; n += LAB.judge(CONFIG, { d: [H(1, { b, t }), d] }, d, { cups: [], mood: [0, 0, 0, 0] }, 0).c.reduce((a, q) => a + q); } mean[w] = n / by[w].length; }
  const say = JSON.stringify(mean), up = (w, lo, hi) => assert.ok(mean[w] - mean.fine > lo && mean[w] - mean.fine < hi, w + ' ' + say); up('great', 4.5, 8); up('good', 1.8, 4.5); up('odd', -8, -4);
  /* nothing is ever under one from each */ const worst = LAB.judge(CONFIG, { d: [H(1), H(2)] }, H(2, { x: [0, 0, 0, 0], h: 'flame', i: [['whiskey', 4], ['cranberry', 1]], t: 'tropical', r: 'cinnamon', c: undefined }), { cups: [-1, -1, -1, -1], mood: [-1, -1, -1, -1] }, 9).c; assert.ok(worst.every(v => v >= 1));
});

test('SECRETLY BRILLIANT: an odd pairing or two goes over as a great one, and opens something rare', () => {
  assert.ok(O.secret.length >= 6 && O.secret.length <= 8); for (const [b, i, x] of O.secret) {
    assert.ok(LAB.lineSays(b, i) < 0, b + ' ' + i + ' is not odd'); assert.ok(U.levels.some(l => l[0] === x), x); const t = Object.keys(LAB.WAYS).find(w => LAB.secretOf(CONFIG, b, w, [i])); assert.ok(t, b + ' ' + i + ' is never the odd one'); assert.equal(LAB.wordOf(CONFIG, b, t, [i]), 'great');
    const S = { built: {}, lab: { n: 1, d: [H(1, { b, t, i: [[b, 3], [i, 1]] })] } }; assert.ok(has(LAB.openOf(CONFIG, S), x), x); assert.ok(!has(LAB.openOf(CONFIG, { built: {}, lab: { n: 1, d: [H(1, { b, t, i: [[b, 3], [i, 1]], c: undefined })] } }), x), 'before anybody tasted it');
  }
});

test('A PUB SENT IN cannot say it found what it could not have, or that everything is open', () => {
  const b = (over) => copy({ ...newBar(CONFIG, 7), night: 4, ...over }), all = LAB.classicsOf(CONFIG);
  const c = claimable(b({ lab: { n: 0, d: [], cl: all, tm: 90 } }), CONFIG); assert.ok(c.lab.cl.length <= 3 && !c.lab.cl.includes('mule') && !('tm' in c.lab)); assert.deepEqual(claimable(b({ lab: { n: 0, d: [], cl: ['espresso', 'nothing'] } }), CONFIG).lab.cl, undefined);
  assert.ok(!claimable(b({ all: 1 }), CONFIG).all); assert.ok(claimable(b({ all: 1, night: 9, built: { mixers: 1 } }), CONFIG).all); const p = claimable(b({ lab: { n: 0, d: [], p: { id: 'h1', k: 'c', b: 'vodka', t: 'bright', i: ['soda'], g: 'tall', r: 'lime', a: 'taste', n: 9, x: [9999, 0, 0, 0], d: [null, null] } } }), CONFIG); assert.equal(p.lab.p.n, 2); assert.equal(p.lab.p.x[0], 2 * LAB.NIGHT_MOST);
});

test('it is stored small and comes back whole, how it was made with it', () => {
  const lab = { n: 20, d: Array.from({ length: 20 }, (_, i) => H(i + 1, { h: LAB.TECHS[i % 5], ...(i ? { o: 'h' + i } : {}) })), cl: ['vodsoda'] }, b = { ...second(), lab }; const s = pack(copy(b)); assert.ok(s.lab.shelf); assert.deepEqual(unpack(copy(s)).lab, lab);
});

test('PLAYED BY THE AUTO-PLAYER: eight nights from nothing, every replay the same, nobody stuck', () => { const { results } = runNights({ nights: 8, seed: 5, check: true }); assert.equal(results.reduce((a, r) => a + r.stuck, 0), 0); void goalOf; });

const crew = (roles, n = 5, over = {}) => ({ hires: Object.fromEntries(roles.map(r => [r, 1])), crew: Object.fromEntries(roles.map(r => [r, { name: 'Sam', look: 1, wage: 40, st: { speed: n, skill: n, charm: n } }])), ...over });
const PJ = (id, over) => ({ id, k: 'c', b: 'whiskey', t: 'bright', i: ['lemon', 'syrup'], g: 'rocks', r: 'lemon', a: 'taste', h: 'shake', n: 0, x: [0, 0, 0, 0], d: [null, null], paid: 0, ...over });
/* a night with everything that flew past */
const watch = (bar) => { const n = begin(bar), bot = makeBot(), fx = [], had = new Set(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); for (const f of n.S.fx) if (!had.has(f.n)) { had.add(f.n); fx.push({ ...f }); } } n.S.result; return { ...n, fx }; };

test('INSPIRED is a run of three to five, once a session at most, more often with better people and better jobs. And every session has a held breath in it', () => {
  let near = 0; const count = (over, n = 160) => { let k = 0; for (let s = 0; s < n; s++) { const { S, ctx } = begin({ ...second(over), seed: 500 + s, lab: { n: 0, d: [], p: PJ('h1') } }); command(S, 'craft'); step(S, ctx); const B = S.lw.beats, hot = B.filter(b => b.run); assert.ok(hot.length <= 1); for (const b of hot) { assert.ok(b.run >= O.burst.n[0] && b.run <= O.burst.n[1] && b.v >= 3 && b.v % (b.run + 1) === 0); k++; }
    const hush = B.filter(b => b.hush); near += hush.length; assert.ok(hush.length <= 2 && hot.length + hush.length > 0, 'nothing to hold your breath for'); assert.ok(!hot.length || hush.every(b => B.indexOf(b) < B.indexOf(hot[0])), 'a near one after the run'); assert.ok(B.every(b => LAB.STATS.includes(b.stat) && Number.isInteger(b.v) && b.v > 0 && b.who && !(b.run && b.hush))); } return k / n; };
  const poor = count(crew(['server', 'bartender'], 2)), good = count(crew(['server', 'bartender'], 9)); assert.ok(good > poor && poor > 0, poor + ' ' + good); assert.ok(near > 0);
  const mad = count({ ...crew(['server', 'bartender'], 9), career: { bartender: { j: 'madmix', p: { bartender: 26, cook: 26, madmix: 0 } } } }); assert.ok(mad > good * 1.3, good + ' ' + mad);
});

test('A PERFECT POUR BY YOU is saved up, ten at most, and goes in first at the next session, where you aimed', () => {
  const n = toShut(begin({ ...second(), night: 12, rep: 4, lab: { n: 1, d: [], p: PJ('h2', { a: 'looks' }) } })), S = n.S; assert.ok(S.perfect > 0); assert.equal(S.pours, Math.min(O.pours, S.perfect)); assert.ok(!S.fx.some(f => /^(idea|thimble|inspired|ppoint)$/.test(f.k)));
  const saved = S.pours, next = done(n); assert.equal(next.pours, saved); const m = begin(next); assert.equal(m.S.pours, saved); assert.ok(did(m, 'craft')); assert.equal(m.S.pours, 0); const w = m.S.lw; assert.equal(w.pours, saved); assert.equal(w.aim, 'looks');
  assert.equal(w.to.looks, w.from.looks + saved + w.beats.filter(b => b.stat === 'looks').reduce((a, b) => a + b.v, 0)); assert.equal(toShut(begin({ ...second(), pours: 9 })).S.pours, 10); assert.equal(upgradeBar({ ...second(), pours: 4000 }, CONFIG).pours, 10); assert.equal(claimable({ ...copy(second()), pours: 4000 }, CONFIG).pours, 10);
});

test('TWO IN THE WORKS from four hands, each at three quarters, a session each, and the second moves up when the first is done', () => {
  const C = (b) => ['create', 'c', b, 'bright', 'lemon', 'rocks:lemon:taste:shake'], four = ['server', 'bartender', 'server2'];
  assert.deepEqual(night(second({ ...crew(['server']), cash: 900 }), [C('whiskey'), C('vodka')]).took, [true, false]);
  const a = night(second({ ...crew(four), cash: 1900 }), [C('whiskey'), C('vodka'), C('vodka'), ['craft'], ['craft', 'q'], ['craft'], ['craft', 'q']]); assert.deepEqual(a.took, [true, true, false, true, true, false, false]); assert.equal(a.bar.lab.p.id, 'h1'); assert.equal(a.bar.lab.q.id, 'h2'); assert.equal(a.bar.lab.p.paid, 0); assert.equal(a.bar.lab.q.paid, O.cost[0]);
  assert.equal(a.S.lw.id, 'h2'); assert.equal(a.S.lw.beats.filter(b => !b.sip).length, Math.round(LAB.ideasFor(CONFIG, 3) * O.split));
  const m = begin(a.bar); for (const [c, ok] of [[['craft', 'q'], 1], [['craft'], 0], [['advise', 2, 'odd'], 0], [['advise', 1, 'smooth'], 1], [['craft'], 1], [['advise', 1, 'push'], 1]]) assert.equal(did(m, ...c), !!ok, c.join()); assert.deepEqual([m.S.lab.p.n, m.S.lab.q.n, m.S.lab.p.d[0], m.S.lab.q.d[0]], [2, 2, 'push', 'smooth']);
  toShut(m); const lw = [['launch', 'Second Of Two', 'mix0', 'q'], ['launch', 'First Of Two', 'mix0'], ['launch', 'Nothing There', 'mix0', 'q']].map(c => did(m, ...c)); assert.deepEqual(lw, [true, true, false]); assert.ok(!m.S.lab.p && !m.S.lab.q); done(m);
  const d = night(a.bar, [['scrap', 'q']]); assert.deepEqual(d.took, [true]); assert.ok(d.bar.lab.p && !d.bar.lab.q);
});

test('A SESSION: never in a night, one a night number, the question waits, the rest of it follows the answer, and all of it adds up', () => {
  const bar = second({ ...crew(['server', 'bartender'], 6), cash: 900, lab: { n: 1, d: [H(1, { x: [50, 20, 30, 40] })] } }), C = ['create', 'c', 'whiskey', 'sweet', 'lemon+syrup', 'rocks:cherry:taste:shake'], sum = (o) => LAB.STATS.map(k => o[k]);
  assert.equal(LAB.craftNot(begin(bar).S, CONFIG), 'none'); const n = begin(bar); let mid = 0; const bot = makeBot(); assert.ok(did(n, ...C)); assert.equal(LAB.craftNot(n.S, CONFIG), ''); assert.ok(did(n, 'craft')); const w = n.S.lw;
  assert.deepEqual([w.id, w.n, w.of, w.last, w.ask, w.auto], ['h2', 1, 3, 0, undefined, undefined]); assert.deepEqual(sum(w.from), [0, 0, 0, 0]); assert.deepEqual(sum(w.to), n.S.lab.p.x); assert.equal(LAB.craftNot(n.S, CONFIG), 'done'); assert.ok(!did(n, 'craft'));
  assert.ok(did(n, 'level', 'stools') || true); assert.equal(n.S.lw.id, 'h2', 'shopping threw the session away');
  while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); if (n.S.phase === 'service' && !mid) { mid = 1; assert.equal(LAB.craftNot(n.S, CONFIG), 'shut'); assert.ok(!did(n, 'craft')); assert.deepEqual(n.S.lab.p.x, sum(w.to)); } } assert.deepEqual(n.S.lab.p.x, sum(w.to), 'something was added in the night'); assert.ok(!n.S.auto && !(n.S.result.lab || {}).auto);
  did(n, 'lockup'); if (n.S.card) did(n, 'pick', 0); assert.ok(!did(n, 'craft'), 'two on one night number'); const two = begin(done(n)); assert.equal(two.S.lw, undefined); assert.ok(did(two, 'craft')); const v = two.S.lw, half = v.beats.length, was = copy(v.beats);
  assert.equal(v.ask, 1); assert.equal(LAB.asking(two.S, CONFIG), 1); assert.equal(two.S.lab.p.n, 1); assert.equal(LAB.craftNot(two.S, CONFIG), 'ask'); assert.deepEqual(sum(v.to), two.S.lab.p.x);
  const other = resume(copy(two.bar), copy(two.S.log), two.S.tick, CONFIG); assert.equal(JSON.stringify(other.S.lw), JSON.stringify(two.S.lw), 'a refresh lost the question'); assert.ok(did(two, 'advise', 1, 'smooth')); assert.ok(did({ ...two, S: other.S, ctx: other.ctx }, 'advise', 1, 'push'));
  assert.deepEqual(two.S.lw.asked, { q: 1, a: 'smooth', at: half }); assert.equal(two.S.lw.ask, undefined); assert.deepEqual(copy(two.S.lw.beats.slice(0, half)), was); assert.deepEqual(copy(other.S.lw.beats.slice(0, half)), was); assert.notDeepEqual(copy(two.S.lw.to), copy(other.S.lw.to)); assert.equal(two.S.lab.p.n, 2);
  for (const S of [two.S, other.S]) { const o = S.lw; LAB.STATS.forEach(k => assert.equal(o.to[k], o.from[k] + (k === o.aim ? o.pours : 0) + o.beats.filter(b => b.stat === k).reduce((a, b) => a + b.v, 0))); }
  const three = begin(done(toShut(two))); assert.ok(did(three, 'craft')); assert.equal(three.S.lw.last, 1); assert.equal(three.S.lw.ask, 2); assert.ok(did(three, 'advise', 2, 'simple')); assert.equal(LAB.craftNot(three.S, CONFIG), 'ready'); assert.ok(LAB.ready(three.S, CONFIG)); done(toShut(three));
  assert.deepEqual({ ...LAB.bestSoFar({ d: [H(1, { x: [50, 20, 30, 40] }), H(2, { x: [10, 60, 30, 5] }), { id: 'h3' }] }) }, { taste: 50, looks: 60, kick: 30, twist: 40, total: 140 }); assert.equal(LAB.bestSoFar({ d: [] }), null); assert.equal(LAB.bestSoFar(undefined), null); assert.ok(LAB.fillOf(0) === 0 && LAB.fillOf(9999) < 1);
});

test('NOBODY LOSES A SESSION: what is due at the sign runs by itself with no answer, a question left waiting is answered with none, and an older pub\'s half made drink goes on', () => {
  const p = (over) => second({ lab: { n: 0, d: [], p: PJ('h1', over) } }), a = night(p({ n: 1, x: [30, 30, 30, 30], paid: 60 })); assert.deepEqual(a.S.auto, [{ id: 'h1', n: 2, of: 3, last: 0 }]); assert.deepEqual(a.S.result.lab.auto, a.S.auto); assert.equal(a.bar.lab.p.n, 2); assert.equal(a.bar.lab.p.d[0], null); assert.equal(a.S.lw.auto, 1);
  const fx = begin(p({ n: 2 })), seen = []; const bot = makeBot(); while (fx.S.phase === 'open') { bot(fx.S, fx.ctx); step(fx.S, fx.ctx); for (const f of fx.S.fx) if (f.k === 'worked') seen.push({ ...f }); } assert.equal(seen.length, 1); assert.equal(seen[0].last, 1); assert.ok(seen[0].text); assert.ok(LAB.ready(fx.S, CONFIG));
  const left = begin(p({ n: 1 })); assert.ok(did(left, 'craft')); toShut(left); assert.ok(!left.S.auto); assert.deepEqual([left.S.lab.p.n, left.S.lw.asked.a], [2, null]); done(left);
  const eve = toShut(begin(second({ cash: 900, night: 5, lab: { n: 0, d: [], p: PJ('h1', { n: 0 }) } }))); eve.S.lab.p.s = 0; assert.equal(eve.S.lab.p.n, 1); assert.ok(did(eve, 'craft')); assert.equal(eve.S.lw.ask, 1);
  did(eve, 'end'); assert.ok(eve.S.done); assert.equal(eve.S.lab.p.n, 2);
  const s = begin(p({ n: 1 })); assert.ok(did(s, 'craft')); assert.ok(did(s, 'scrap')); assert.ok(!s.S.lw && !s.S.lab.p); done(toShut(s));
  for (const o of OLD.filter(o => o.lab && o.lab.p && o.lab.p.n < 3)) { const b = { ...upgradeBar({ ...copy(o.bar), lab: copy(o.lab) }, CONFIG), rules: 9 }, k = b.lab.p.n, m = begin(upgradeBar(b, CONFIG)); assert.equal(LAB.craftNot(m.S, CONFIG), k >= LAB.nightsOf(CONFIG, b.lab.p) ? 'ready' : ''); }
  const same = night(second(crew(['server']))), busy = night(second({ ...crew(['server']), lab: { n: 0, d: [], p: PJ('h1') } })); assert.equal(same.S.result.take, busy.S.result.take, 'its dice are the night\'s');
});

test('KEEP IT SIMPLE leaves a mix-in out, and the drink says which one: on the menu, in the short form, in the next pub and in a pub moved in', () => {
  const made = (d, i = ['lemon', 'syrup', 'soda']) => { const r = night({ ...second({ built: { cocktails: 1 }, lab: { n: 0, d: [], p: PJ('h1', { n: 3, i, d: ['leave', d] }) } }), night: 9 }, [['launch', 'Plain Jane', 'ck0']]); assert.deepEqual(r.took, [true]); return r.bar.lab.d[0]; };
  const d = made('simple'); assert.equal(d.i.length, 3); assert.ok(['lemon', 'syrup', 'soda'].includes(d.cut) && !d.i.some(p => p[0] === d.cut)); for (const o of [made('odd'), made(null), made('simple', ['lemon', 'syrup'])]) assert.ok(!('cut' in o));
  const lab = { n: 12, d: Array.from({ length: 12 }, (_, i) => H(i + 1, { h: 'shake', ...(i % 2 ? { cut: 'lime' } : {}), nm: 'Jane ' + i })) }, b = { ...second(), night: 40, lab }, s = pack(copy(b)); assert.ok(s.lab.shelf.split(';').length > 9); assert.deepEqual(unpack(copy(s)).lab, lab);
  assert.equal(carryFrom(CONFIG, [lab]).d[1].cut, 'lime'); const c = claimable({ ...copy(b), lab: { ...copy(lab), d: copy(lab.d).map((o, i) => (i === 3 ? { ...o, cut: 'lemon' } : i === 5 ? { ...o, cut: 'glue' } : o)) } }, CONFIG).lab.d; assert.equal(c[1].cut, 'lime'); assert.ok(!('cut' in c[3]) && !('cut' in c[5]));
});

test('CAREERS: a point a shift, two more with a drink in the works, and twelve nights or so to the top', () => {
  const K = CONFIG.careers; let b = second({ ...crew(['server'], 4), cash: 5000 }); b = upgradeBar(b, CONFIG); assert.deepEqual(b.career.server, { j: 'server', p: { server: 0 } });
  const a = night(b).bar; assert.equal(a.career.server.p.server, K.shift); assert.equal(night({ ...b, lab: { n: 0, d: [], p: PJ('h1') } }).bar.career.server.p.server, K.shift + K.craft);
  const top = K.at[K.at.length - 1]; assert.ok(Math.ceil(top / (K.shift + K.craft)) <= 12 && top / K.shift >= 12);
  assert.equal(upgradeBar(second(crew(['server'], 6)), CONFIG).career.server.p.server, K.at[1]); assert.equal(upgradeBar(second(crew(['server'], 9)), CONFIG).career.server.p.server, K.at[2]); assert.equal(upgradeBar(second({ ...crew(['server'], 4), hires: { server: 2 } }), CONFIG).career.server.p.server, K.at[1], 'the old training is a level');
});

test('A BETTER JOB opens at the top of the one before, a second trade can be learned, and two of them open what nobody was told about', () => {
  const at = (p, j = 'bartender') => second({ ...crew(['bartender'], 4), career: { bartender: { j, p } } }), P = (j, r = 'bartender') => ['promote', r, j];
  assert.deepEqual(night(at({ bartender: 25 }), []).bar.career.bartender.p, { bartender: 26 });
  assert.deepEqual(night(at({ bartender: 10 }), [P('mixologist'), P('madmix'), P('bartender'), P('bouncer'), P('cook', 'server'), P('cook')]).took, [false, false, false, false, false, true]);
  const a = night(at({ bartender: 26 }), [P('mixologist')]); assert.deepEqual(a.took, [true]); assert.deepEqual(a.bar.career.bartender, { j: 'mixologist', p: { bartender: 26, mixologist: 0 } });
  const b = night(at({ bartender: 26, cook: 25 }, 'cook'), [P('madmix')]); assert.deepEqual(b.took, [true]); assert.deepEqual(b.S.result.careers, [{ role: 'bartender', job: 'cook', level: 5, opens: ['chef', 'madmix'] }]);
  const S = begin(at({ bartender: 26, cook: 0 }, 'cook')).S, c = careerOf(S, CONFIG, 'bartender'); assert.equal(c.level, 1); assert.ok(c.can.includes('mixologist') && !c.can.includes('madmix') && !c.can.includes('chef')); assert.deepEqual(c.known, [{ job: 'bartender', level: 5 }, { job: 'cook', level: 1 }]);
  assert.deepEqual(night(at({ bartender: 3 }), [['promote', 'bartender', 'cook'], ['promote', 'bartender', 'bartender']]).took, [true, true], 'and back again');
  for (const j in CONFIG.careers.jobs) if (CONFIG.careers.jobs[j].hidden) assert.equal(CONFIG.careers.jobs[j].from.length, 2);
});

test('A LEVEL is a little better and a little dearer, never past ten or the cap, and each better job does what it says', () => {
  const S = (p, j = 'bartender', n = 5) => begin(second({ ...crew(['bartender'], n), career: { bartender: { j, p } } })).S, V = (s) => s.staff[0].st.skill;
  assert.equal(V(S({ bartender: 0 })), 5); assert.ok(V(S({ bartender: 26 })) > 5.5 && V(S({ bartender: 26 })) < 6.5); assert.ok(payOf(S({ bartender: 26 }), CONFIG, 'bartender') > 40 && payOf(S({ bartender: 26 }), CONFIG, 'bartender') <= 50); assert.equal(payOf(S({ bartender: 0 }), CONFIG, 'bartender'), 40);
  assert.ok(V(S({ bartender: 26, cook: 26, chef: 26, mixologist: 26, barback: 26, madmix: 26 }, 'madmix')) <= 5 + CONFIG.careers.most); assert.equal(V(S({ bartender: 26 }, 'bartender', 10)), 10);
  assert.equal(S({ bartender: 26, server: 26, security: 26, host: 0 }, 'host').crewTip, CONFIG.careers.jobs.host.tips); assert.equal(S({ bartender: 26, barback: 26, oneband: 0 }, 'oneband').staff[0].both, 1); assert.ok(!S({ bartender: 26 }).staff[0].both);
});

test('A CAREER NOBODY COULD HAVE HAD goes back to the start when a pub is moved in, and a job that is not open is not kept', () => {
  const b = { ...second({ ...crew(['bartender'], 4) }), career: { bartender: { j: 'madmix', p: { bartender: 26, cook: 26, madmix: 26 } } } }, c = claimable(copy(b), CONFIG); assert.deepEqual(c.career.bartender, { j: 'bartender', p: { bartender: 0 } });
  assert.deepEqual(claimable({ ...copy(b), night: 40, career: { bartender: { j: 'chef', p: { bartender: 9, chef: 20, boss: 9 } }, ghost: { j: 'cook', p: { cook: 1 } } } }, CONFIG).career, { bartender: { j: 'bartender', p: { bartender: 9 } } });
});

/* a pub with a small book: one on the rail, the others not */
const booked = (over = {}) => ({ ...second(), night: 9, cash: 500, rep: 4, all: 1, layout: { ...newBar(CONFIG, 91).layout, house: { mix0: 'h1' } }, lab: { n: 3, d: [H(1, { l: 'rail' }), H(2, { b: 'rye', t: 'smoky', i: [['rye', 3], ['campari', 1]] }), H(3, { b: 'rum', t: 'sweet', i: [['rum', 3], ['syrup', 1], ['cola', 3]], g: 'tall' })] }, ...over });
/* play it out. `on` is asked every tick */
const run = (bar, on = () => {}) => { const n = begin(bar), bot = makeBot(), fx = [], had = new Set(); while (n.S.phase !== 'closed') { if (!on(n)) bot(n.S, n.ctx); step(n.S, n.ctx); for (const f of n.S.fx) if (!had.has(f.n)) { had.add(f.n); fx.push({ ...f }); } } did(n, 'lockup'); if (n.S.card) did(n, 'pick', 0); return { ...n, fx, bar: done(n) }; };

test('BARTENDER\'S CHOICE: one or two a night from the third, only with one of your own on the menu, and a good answer earns double its price', () => {
  let asked = 0, fits = 0, away = 0; for (let k = 0; k < 24; k++) {
    const r = run({ ...booked(), seed: 300 + k }), log = r.S.bc.log; assert.ok(log.length <= 2); asked += log.length; assert.deepEqual(r.S.result.lab && r.S.result.lab.choice || [], log);
    for (const c of log) { const D = r.ctx.cfg.drinks[c.d]; if (c.k === 2) { fits++; assert.equal(c.tip, D.price * O.choice.tip); assert.ok(r.bar.lab.ch[c.who] >= 1); } else if (!c.k) assert.equal(c.tip, 0); if (c.d !== 'h1' && D.own) away++; }
    assert.ok(!r.ctx.map.stations.bc0 && !r.ctx.map.stations.bc1); assert.equal(r.S.result.stuck, 0);
  }
  assert.ok(asked >= 20 && fits >= asked * 0.6 && away >= 3, [asked, fits, away].join());
  assert.equal(begin({ ...booked(), night: 2 }).S.bc, undefined); const none = booked(); delete none.layout.house; assert.equal(begin(none).S.bc, undefined, 'nothing of your own on the menu');
});

test('THE GLASS IN YOUR HAND is not your answer: saying hello to somebody who leaves it to you, with a drink for somebody else on the tray, hands them nothing', () => {
  let met = 0; for (let k = 0; k < 20 && met < 6; k++) {
    const n = begin({ ...booked(), seed: 300 + k }), bot = makeBot(), who = () => n.S.patrons.find(p => asksNow(p) && p.state === 'want' && !p.taken && p.ch.best); let p = null;
    while (n.S.phase !== 'closed' && !(p = who())) { bot(n.S, n.ctx); step(n.S, n.ctx); } if (!p) continue; const P = n.S.player; command(n.S, 'leave'); step(n.S, n.ctx); P.parts = []; P.at = P.task = null; P.queue = [];
    P.tray = [{ d: p.want, q: 1, pf: 1, g: n.ctx.cfg.drinks[p.want].glass }]; command(n.S, 'then', 'p', p.id); for (let i = 0; i < 300 && !p.taken; i++) step(n.S, n.ctx); assert.ok(p.taken); met++; for (let i = 0; i < 15; i++) step(n.S, n.ctx);
    assert.ok(!p.ch.done && p.state === 'want' && P.tray.length === 1, 'they were handed what was on the tray before you could pick'); assert.equal(n.S.bc.log.filter(c => c.who === p.ch.who).length, 0);
    /* picked, and it happens to be the one in your hand: then it is theirs on the next visit */
    assert.ok(did(n, 'choice', p.id, 'h1')); if (P.tray[0].d === 'h1') { command(n.S, 'then', 'p', p.id); for (let i = 0; i < 300 && !p.ch.done; i++) step(n.S, n.ctx); assert.ok(p.ch.done, 'picked and in hand, and not handed over'); }
  }
  assert.ok(met >= 3, met + ' met');
});

test('THE WRONG DRINK costs a tip and a laugh, never a star; the crew step in when you do not; and the command is refused when it should be', () => {
  const find = (n) => n.S.patrons.find(p => asksNow(p) && p.state === 'want'); let wrong = 0, crewed = 0;
  for (let k = 0; k < 14; k++) {
    let sent = 0; const bad = run({ ...booked(), seed: 300 + k }, (n) => { const p = find(n); if (!p || p.ch.d || sent) return false; const d = ['h1', 'h2', 'h3'].find(d => LAB.fitOf(n.S, n.ctx.cfg, p.ch, d) === 0); if (!d) return false; if (!sent) { assert.ok(!did(n, 'choice', p.id, 'h9')); assert.ok(!did(n, 'choice', p.id, 'lager')); assert.ok(!did(n, 'choice', 9999, d)); const o = n.S.patrons.find(q => q !== p && !q.ch); if (o) assert.ok(!did(n, 'choice', o.id, d)); } sent = did(n, 'choice', p.id, d) ? 1 : 0; return true; });
    for (const c of bad.S.bc.log) if (!c.k) { wrong++; assert.equal(c.tip, 0); assert.ok(!(bad.bar.lab.ch || {})[c.who]); }
  }
  assert.ok(wrong >= 3, 'nobody was let down');
  for (let k = 0; k < 14; k++) { const r = run({ ...booked(crew(['bartender', 'server'], 6)), seed: 300 + k, night: 9 }, (n) => { const p = find(n); return !!p && n.S.patrons.filter(q => q.state === 'want').length === 1; }); crewed += r.S.bc.log.filter(c => c.d === 'h1' || !/^h/.test(c.d)).length; assert.equal(r.S.result.stuck, 0); }
  assert.ok(crewed > 0, 'the crew left them standing');
});

test('THREE GOOD ANSWERS for the same guest and they are a regular: in every other night, and one of yours in hand', () => {
  const ids = Object.keys(O.choice.who); let made = 0; for (let k = 0; k < 40 && !made; k++) { const r = run({ ...booked(), seed: 700 + k, lab: { ...booked().lab, ch: Object.fromEntries(ids.map(i => [i, 2])) } }); const m = r.S.bc.log.find(c => c.reg); if (m) { made++; assert.equal(r.bar.lab.ch[m.who], 3); assert.ok(r.fx.some(f => f.k === 'choice' && f.reg && f.who === m.who)); } } assert.ok(made);
  const all = { ...booked().lab, ch: Object.fromEntries(ids.map(i => [i, 3])) }, n = begin({ ...booked(), lab: all }); assert.deepEqual(n.S.bc.due.map(q => q.who), ids.filter((_, i) => (9 + i) % O.choice.every === 0)); const seen = new Set(), had = new Set(), bot = makeBot(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); for (const p of n.S.patrons) if (p.ch && p.ch.reg) { seen.add(p.name); if (p.lastDrink === 'h1') had.add(p.name); } } assert.ok(seen.size && had.size);
});

test('A HOSTILE CLAIM keeps no more pleased guests than its nights had', () => {
  const lab = { ...booked().lab, ch: Object.fromEntries(Object.keys(O.choice.who).map(i => [i, 99])) }; assert.equal(claimable({ ...booked(), night: 3, lab }, CONFIG).lab.ch, undefined); const c = claimable({ ...booked(), night: 5, lab: { ...lab, ch: { ...lab.ch, ghost: 3 } } }, CONFIG).lab.ch; assert.equal(Object.values(c).reduce((a, b) => a + b, 0), 4); assert.ok(!c.ghost);
});

test('A NO. 2: same spirit, same flavor, something changed, one each, from 26, and judged against the first', () => {
  const one = H(1, { c: [7, 7, 6, 6], l: 'rail' }), b = (d, over) => second({ all: 1, night: 9, cash: 900, lab: { n: 1, d: [d] }, ...over }), C = (over = {}) => { const o = { b: 'whiskey', t: 'bright', i: 'lemon+syrup', of: 'h1', ...over }; return ['create', 'c', o.b, o.t, o.i, 'rocks:lemon:taste:shake:' + o.of]; };
  assert.deepEqual(night(b(one), [C({ i: 'lemon' }), C({ b: 'rye' }), C({ t: 'sweet' }), C({ of: 'h7' }), C()]).took, [false, false, false, false, true]); assert.deepEqual(night(b(H(1, { c: [6, 6, 6, 7] })), [C()]).took, [false]);
  const a = night(b(one), [C()]).bar; assert.equal(a.lab.p.o, 'h1'); assert.ok(!LAB.canFollow(CONFIG, a.lab, a.lab.d[0])); a.lab.p.n = 3; const c = night(a, [['launch', LAB.followName(CONFIG, 'Glass 1'), 'mix0']]).bar; assert.equal(c.lab.d[1].o, 'h1'); assert.equal(c.lab.d[1].nm, 'Glass 1 No. 2');
  assert.ok(!LAB.canFollow(CONFIG, { d: [one, H(2, { o: 'h1', c: [8, 8, 8, 8] })] }, H(2, { o: 'h1', c: [8, 8, 8, 8] })), 'never a No. 3'); assert.ok(LAB.followName(CONFIG, 'Porch Light Down').length <= CONFIG.prices.nameMax);
  const two = H(2, { o: 'h1', i: [['whiskey', 4], ['lemon', 1], ['syrup', 1]], c: undefined }), lc = { cups: [], mood: [0, 0, 0, 0] }, J = (x) => LAB.judge(CONFIG, { d: [one, two] }, { ...two, x }, lc, 0), plain = (x) => LAB.judge(CONFIG, { d: [one, two] }, { ...two, x, o: undefined }, lc, 0), T4 = (j) => j.c.reduce((p, q) => p + q);
  const hi = [120, 110, 100, 110], lo = [10, 10, 10, 10]; assert.ok(J(hi).y[0].includes('beat') && T4(J(hi)) === T4(plain(hi)) + O.follow.beat); assert.ok(J(lo).y[0].includes('short') && T4(J(lo)) === T4(plain(lo)));
  const d = H(3, { c: [8, 8, 7, 7], at: 8 }); assert.equal(LAB.rateOf(CONFIG, { ...d, o: 'h1' }, 9), LAB.rateOf(CONFIG, d, 9) * O.follow.call);
});

test('AWARDS NIGHT is every twenty eighth: a trophy and half the takings, a number to beat, or a nudge', () => {
  const at = (c, over = {}) => second({ night: 28, cash: 100, rep: 4, lab: { n: 1, d: [H(1, { c, at: 20 })] }, ...over }), A = O.awards;
  const w = night(at([10, 10, 10, 10])), r = w.S.result.awards; assert.equal(r.won, 1); assert.equal(r.pay, Math.round(w.S.result.take * A.pay)); assert.equal(r.rivals.length, 4); assert.ok(r.rivals.every(q => A.bars.includes(q.name) && q.c <= 38) && new Set(r.rivals.map(q => q.name)).size === 4); assert.deepEqual(w.bar.lab.tr, [28]);
  const l = night(at([4, 4, 4, 4])); assert.equal(l.S.result.awards.won, 0); assert.ok(l.S.result.awards.beat >= A.from); assert.ok(!l.bar.lab.tr); assert.equal(w.bar.cash - l.bar.cash, r.pay, 'nothing but the prize is different');
  assert.deepEqual(night(at([10, 10, 10, 10], { lab: { n: 1, d: [H(1, { c: [10, 10, 10, 10], at: undefined })] } })).S.result.awards, { none: 1 }, 'one from another pub, or another season'); assert.deepEqual(night(second({ night: 28 })).S.result.awards, { none: 1 }); assert.ok(!night(at([9, 9, 9, 9], { night: 27 })).S.result.awards); assert.equal(night(w.bar).bar.lab.tr.length, 1);
  let won = 0; for (let s = 0; s < 60; s++) { const g = begin({ ...at([8, 8, 8, 8]), seed: s }); g.S.phase = 'x'; won += LAB.awards(g.S, CONFIG, 100).won; } assert.ok(won > 12 && won < 42, 'a 32 wins ' + won + ' of 60');
});

test('THE NEXT PUB on an account starts with the book, the classics and the levels of the others, and none of the counts', async () => {
  const db = memoryDb(), call = (method, sub, body, query = {}) => handle({ method, sub, query, body, uid: 'u1' }, db), first = await call('GET', 'state', null, { slot: 1, seed: 5 }); assert.ok(!first.json.bar.lab, 'the first has nobody to ask'); assert.equal(db.bars.size, 1);
  const lab = { n: 5, d: [H(1, { c: [9, 8, 8, 8], sold: 80, pf: 9, f: 2, fa: 4, on: 9 }), H(2, { nm: 'Half Done', c: undefined, at: undefined }), H(4, { nm: 'Glass 1 No. 2', o: 'h1', i: [['whiskey', 4], ['lemon', 1], ['syrup', 1]], c: [7, 7, 6, 6] })], cl: ['vodsoda'], ch: { nell: 3 }, tr: [28], book: 'EaEH', p: PJ('h5') };
  db.bars.get('u1').bar = pack({ ...db.bars.get('u1').bar, night: 30, lab }); db.bars.get('u1').filed = 29;
  const r = await call('GET', 'state', null, { slot: 2, seed: 6 }), L = r.json.bar.lab; assert.equal(r.json.bar.night, 1); assert.equal(r.json.bar.cash, newBar(CONFIG, 6).cash); assert.deepEqual(L.d.map(d => [d.id, d.nm, d.sold, d.pf, d.f, d.at, d.o]), [['h1', 'Glass 1', 0, 0, undefined, undefined, undefined], ['h2', 'Glass 1 No. 2', 0, 0, undefined, undefined, 'h1']]);
  assert.deepEqual(L.cl, ['vodsoda']); assert.ok(!L.ch && !L.tr && !L.p); assert.equal(L.from, 2); assert.deepEqual(LAB.pointsOf(CONFIG, L), LAB.pointsOf(CONFIG, { d: [lab.d[0], lab.d[2]] })); assert.deepEqual((await call('GET', 'state', null, { slot: 2, seed: 9 })).json.bar, r.json.bar, 'asked again it is the same pub'); assert.equal(db.bars.size, 2);
  /* its first night is any first night, its first drink is still on the house, and the server files both */
  let bar = r.json.bar; const plain = { ...bar }; delete plain.lab; const n1 = toShut(begin(bar)); assert.equal(n1.S.result.take, toShut(begin(plain)).S.result.take); bar = done(n1); const f = await call('POST', 'night', { slot: 2, no: 1, v: CONFIG.version, checksum: n1.S.result.checksum, log: n1.S.log }); assert.ok(f.json.match); assert.deepEqual(copy(f.json.bar), copy(bar));
  assert.equal(LAB.costFor(startNight({ ...bar }, CONFIG), CONFIG), 0); const n2 = night(bar, [['create', 'c', 'whiskey', 'bright', 'lemon', 'rocks:lemon:taste:shake'], ['menu', 'mix0', 'h1']]); assert.equal(n2.took[0], true); assert.equal(n2.bar.lab.p.id, 'h3');
  const again = await call('POST', 'reset', { slot: 2, seed: 8 }); assert.equal(again.json.bar.night, 1); assert.equal(again.json.bar.lab.d.length, 2);
  assert.equal(carryFrom(CONFIG, [{ n: 300, d: Array.from({ length: 300 }, (_, i) => H(i + 1, { nm: 'D' + i })) }]).d.length, O.carry);
  const broke = { ...db, slots: async () => { throw new Error('down'); } }; const t = await handle({ method: 'GET', sub: 'state', query: { slot: 3, seed: 2 }, uid: 'u1' }, broke); assert.equal(t.status, 200); assert.ok(!t.json.bar.lab);
});

test('A PUB MOVED IN cannot hand itself a book, levels, trophies or a No. 2 it never made', async () => {
  const fake = Array.from({ length: 40 }, (_, i) => H(i + 1, { nm: 'Fake ' + i, c: [10, 10, 10, 10], at: undefined })), b = { ...second(), night: 4, lab: { n: 40, from: 40, d: fake, cl: ['vodsoda', 'mojito'], tr: [28, 56] } }, c = claimable(copy(b), CONFIG); assert.equal(c.lab.d.length, 0); assert.ok(!c.lab.tr); assert.deepEqual(LAB.pointsOf(CONFIG, c.lab), {}); assert.ok((c.lab.cl || []).length <= 1);
  assert.equal(claimable({ ...copy(b), lab: { ...b.lab, from: undefined } }, CONFIG), null, 'forty drinks in three nights');
  assert.equal(claimable({ ...copy(b), night: 60, lab: { n: 1, d: [H(1, { c: [4, 4, 4, 4], at: 27 })], tr: [28, 56, 9000, 13] } }, CONFIG).lab.tr, undefined); assert.deepEqual(claimable({ ...copy(b), night: 60, lab: { n: 1, d: [H(1, { c: [8, 8, 8, 8], at: 27 })], tr: [28, 56] } }, CONFIG).lab.tr, [28]);
  const o = claimable({ ...copy(b), night: 60, lab: { n: 4, d: [H(1, { c: [4, 4, 4, 4] }), H(2, { o: 'h1' }), H(3, { c: [8, 8, 8, 8] }), H(4, { o: 'h3' }), H(5, { o: 'h3' })] } }, CONFIG).lab.d; assert.deepEqual(o.map(d => d.o), [undefined, undefined, undefined, 'h3', undefined]);
  /* and one that really did start with a book keeps it when this phone's pub is the one chosen */
  const db = memoryDb(), call = (method, sub, body, query = {}) => handle({ method, sub, query, body, uid: 'u2' }, db); await call('GET', 'state', null, { slot: 1, seed: 5 }); db.bars.get('u2').bar = { ...db.bars.get('u2').bar, night: 9, lab: { n: 1, d: [H(1)] } }; db.bars.get('u2').filed = 8;
  const mine = (await call('GET', 'state', null, { slot: 2, seed: 6 })).json.bar; assert.equal(mine.lab.from, 1); const kept = await call('POST', 'replace', { slot: 2, bar: { ...mine, night: 3, lab: { ...mine.lab, from: 2, n: 2, d: [...mine.lab.d, H(2, { nm: 'Slipped In', c: [10, 10, 10, 10] })] } } }); assert.equal(kept.status, 200); assert.deepEqual(kept.json.bar.lab.d.map(d => d.nm), ['Glass 1']);
});

test('A PUB MOVED IN with nonsense in its sessions plays on: nothing breaks, the pours are ten at most and the crew learn no more than anyone', () => {
  for (const [wk, s, pours] of [[-9e9, 5, -7], ['x', 'x', 1e9], [9e9, 99, 'ten']]) { const c = claimable(copy({ ...second(), night: 5, pours, lab: { n: 0, d: [], wk, ws: {}, p: PJ('h1', { n: 1, x: [1e9, -5, 'z', 30], s }) } }), CONFIG);
    assert.ok(!('wk' in c.lab) && !(c.pours > 10) && !(c.pours < 0)); assert.equal(runNights({ nights: 3, bar: c, seed: 1, check: true, craft: 'careful' }).bar.lab.n >= 1, true); }
  assert.equal(claimable(copy({ ...second(), night: 5, lab: { n: 0, d: [], wk: 2 } }), CONFIG).lab.wk, 2);
});

test('A PUB WITH EVERYTHING stays under what its table takes', () => {
  const ids = Object.keys(O.choice.who), J = Object.keys(CONFIG.careers.jobs), b = { ...second(), night: 200, all: 1, built: Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1])), hires: Object.fromEntries(Object.keys(CONFIG.hires).map(k => [k, 2])), crew: Object.fromEntries(Object.keys(CONFIG.hires).map(k => [k, { name: 'Bartholomew', look: 1048575, wage: 100, st: { speed: 10, skill: 10, charm: 10 } }])), career: Object.fromEntries(Object.keys(CONFIG.hires).map(k => [k, { j: 'host', p: Object.fromEntries(J.map(j => [j, 26])), t: { speed: 3, skill: 3, charm: 3 }, n: 99, s: 199 }])),
    lab: { n: 142, from: 100, d: Array.from({ length: 140 }, (_, i) => H(i + 1, { nm: 'Sixteen Long ' + i, i: [['whiskey', 4], ['lemon', 1], ['syrup', 1], ['soda', 3]], sold: 4000, pf: 900, h: 'muddle', x: [180, 180, 180, 180], ...(i > 100 ? { o: 'h' + (i - 90) } : {}) })), cl: LAB.classicsOf(CONFIG), ch: Object.fromEntries(ids.map(i => [i, 3])), tr: [28, 56, 84, 112, 140, 168, 196], book: 'EaEH'.repeat(60), p: PJ('h141', { x: [400, 400, 400, 400] }), q: PJ('h142', { x: [400, 400, 400, 400] }) } };
  const s = JSON.stringify(pack(upgradeBar(b, CONFIG))).length; assert.ok(s < 32000 - 6000, s + ' bytes'); assert.deepEqual(unpack(pack(b)).lab.d, b.lab.d);
});

test('A PLAYER WHO MAKES DRINKS: ten nights with every replay the same, nobody stuck, and drinks made, named and served', () => {
  for (const [craft, seed] of [['random', 3], ['expert', 5]]) { const { bar, results } = runNights({ nights: 10, seed, craft, check: true }); assert.equal(results.reduce((n, r) => n + r.stuck, 0), 0); assert.ok(bar.lab && bar.lab.d.length > 0 && bar.lab.d.some(d => d.sold > 0), craft); assert.ok((bar.lab.cl || []).length > 0 || craft === 'random'); }
});

/* over 48 pubs drink makers are 0.3 of a night ahead (WHY.md, "What a drink costs"). Eight can only tell to about half a night. At the prices rules 8 had they were 0.9 behind */
test('MAKING DRINKS NEVER HOLDS A PUB BACK: chapter 3 comes as soon for somebody who makes them, over eight pubs', () => {
  const at = (craft) => { let sum = 0; for (let seed = 1; seed <= 8; seed++) { const r = runNights({ nights: 20, seed, craft }).results, k = r.find(o => o.chap.n >= 3); sum += k ? k.no : 21; } return sum; };
  const none = at(null), careful = at('careful'); assert.ok(careful <= none + 4, 'chapter 3 came on night ' + careful / 8 + ' and not ' + none / 8);
});

/* TRAINING (rules 9) */
const M = CONFIG.training, staffed = (over = {}) => second({ night: 6, cash: 9000, chap: { n: 3, nights: 0, cheers: 0, season: 0 }, built: { kitchen: 1 }, ...crew(['server', 'cook', 'barback'], 4), ...over }), T = (role, act) => ['train', role, act], sum = (o) => Object.values(o).reduce((n, v) => n + v, 0);
test('TRAINING: paid for, always worth something, for good, and once a day each: after close and again before opening', () => {
  const b = upgradeBar(staffed(), CONFIG), plain = night(b), a = night(b, [T('server', 'laps'), T('server', 'lesson'), T('cook', 'cooking')]); assert.deepEqual(a.took, [true, false, true]);
  const C = a.bar.career.server, up = C.t.speed; assert.ok(up >= 1 && up <= M.acts.laps.gain[2]); assert.equal(C.n, 1); assert.equal(C.s, 6); assert.equal(C.p.server, CONFIG.careers.shift + M.points); assert.equal(plain.bar.cash - a.bar.cash, M.acts.laps.cost + M.acts.cooking.cost);
  assert.deepEqual(a.S.tr.role, 'cook'); assert.equal(sum(a.S.tr.up), sum(a.bar.career.cook.t)); assert.equal(a.S.result.checksum, plain.S.result.checksum, 'it touched the night that was over');
  const n = begin(a.bar); assert.ok(Math.abs(statsOf(n.S, CONFIG, 'server').speed - 4 - up) < 1, 'gone the next day'); const was = statsOf(n.S, CONFIG, 'server').charm; assert.ok(did(n, ...T('server', 'lesson')), 'not again the next morning'); assert.ok(!did(n, ...T('server', 'laps')));
  const V = n.S.staff.find(V => V.role === 'server'); assert.ok(V.st.charm >= was + 1, 'not better that same night'); assert.deepEqual(Object.keys(n.S.tr.up), ['charm']); assert.equal(n.S.tr.to.charm, V.st.charm); assert.ok(n.S.tr.paid > M.acts.lesson.cost, 'the second one costs more'); toShut(n); done(n);
  /* the same luck however often the page is loaded */ const luck = () => { const n = toShut(begin(b)); did(n, ...T('server', 'laps')); return JSON.stringify(n.S.tr); }; assert.equal(luck(), luck());
});
test('TRAINING says why not, never sells a skill nobody has, and lists what is open first', () => {
  const S = (over, morning) => { const n = begin(staffed(over)); if (!morning) toShut(n); return n; }, not = (n, ...c) => trainNot(n.S, CONFIG, ...c), n = S();
  assert.equal(not(n, 'server'), ''); assert.equal(not(n, 'bartender'), 'none'); assert.equal(not(n, 'you'), 'none'); assert.equal(not(n, 'cook', 'laps'), ''); assert.equal(not(n, 'cook', 'lesson'), 'job'); assert.equal(not(n, 'server', 'cooking'), 'job'); assert.equal(not(n, 'server', 'juggling'), 'job'); assert.equal(not(n, 'server', 'toString'), 'job');
  assert.equal(not(n, 'server', 'mic'), 'locked'); assert.equal(not(n, 'server', 'book'), 'locked'); assert.equal(not(n, 'server', 'velvet'), ''); assert.equal(not(S({ chap: { n: 2, nights: 0, cheers: 0, season: 0 } }), 'server', 'velvet'), 'locked'); assert.equal(not(S({ cash: 0 }, 1), 'server', 'velvet'), 'cash'); assert.equal(not(S({}, 1), 'server', 'laps'), '');
  const full = { career: { server: { j: 'server', p: { server: 0 }, t: { speed: M.most }, n: 3, s: 2 } } }; assert.equal(not(S(full), 'server', 'laps'), 'top'); assert.equal(not(S(crew(['server'], 10)), 'server', 'laps'), 'top');
  for (const role of ['server', 'cook', 'barback']) { const l = trainList(n.S, CONFIG, role), has = CONFIG.hires[role].stats; assert.ok(l.length > 3, role); assert.ok(l.every(a => a.skills.length && a.skills.every(k => has.includes(k)) && a.price > 0 && a.points === M.points && (a.open ? !a.need && a.not !== 'locked' : /^(Opens|Find|Needs) .+\.$/.test(a.need) && a.not === 'locked'))); assert.ok(l.every((a, i) => !i || l[i - 1].open >= a.open)); }
  const a = trainList(n.S, CONFIG, 'server').find(a => a.id === 'velvet'), cash = cashNow(n.S); assert.ok(did(n, ...T('server', 'velvet'))); assert.equal(cash - cashNow(n.S), a.price); assert.equal(not(n, 'server'), 'done'); assert.equal(not(n, 'server', 'laps'), 'done'); assert.deepEqual(trainList(n.S, CONFIG, 'bartender'), []);
  const o = begin(staffed()), bot = makeBot(); while (o.S.phase !== 'service') { bot(o.S, o.ctx); step(o.S, o.ctx); } assert.equal(not(o, 'server'), 'shut'); assert.ok(!did(o, ...T('server', 'laps'))); assert.ok(!did(S(), 'train', 'server'), 'the old one-step training is still sold');
});
test('EVERY TRAINING there is can be had by somebody, and no skill goes past the cap or past ten however much is spent', () => {
  const all = { layout: { ...newBar(CONFIG, 91).layout }, lab: { n: 0, d: [], cl: LAB.classicsOf(CONFIG) }, ...crew(['server', 'bartender', 'security', 'cook', 'barback'], 8) }; all.layout.items = all.layout.items.concat({ uid: 900, id: 'stage', gx: 5, gy: 0, r: 0 });
  const n0 = begin(staffed(all)), can = new Set(Object.keys(all.hires).flatMap(r => trainList(n0.S, CONFIG, r).filter(a => a.open).map(a => a.id))); assert.deepEqual([...can].sort(), Object.keys(M.acts).sort()); assert.equal(trainList(n0.S, CONFIG, 'security').some(a => a.id === 'door'), true);
  let b = staffed(all), last = 0; for (let k = 0; k < 14; k++) { b.cash = 90000; const n = begin(b); for (const r in all.hires) { const a = trainList(n.S, CONFIG, r).find(a => !a.not); if (a) { const was = statsOf(n.S, CONFIG, r); assert.ok(did(n, ...T(r, a.id))); assert.ok(sum(n.S.tr.up) > 0); for (const s in n.S.tr.up) assert.ok(n.S.tr.to[s] > was[s] && n.S.tr.to[s] <= 10); if (r === 'server') { assert.ok(n.S.tr.paid > last); last = n.S.tr.paid; } } } toShut(n); b = done(n); }
  for (const r in all.hires) { assert.ok(Object.values(b.career[r].t).every(v => v >= 1 && v <= M.most)); assert.ok(trainList(begin(b).S, CONFIG, r).every(a => !a.open || a.not === 'top'), r); }
});
test('TRAINING IS KEPT on the server and by an older pub, goes with whoever leaves, and nobody can move in with more than the nights allow', async () => {
  const b = upgradeBar(staffed(), CONFIG), n = toShut(begin(b)); did(n, ...T('server', 'laps')); did(n, ...T('barback', 'tasting')); const page = done(n), D = memoryDb(); D.bars.set('u1', { bar: copy(b), nights_filed: 5, claimed: false });
  const f = await handle({ method: 'POST', sub: 'night', body: { no: 6, v: CONFIG.version, checksum: n.S.result.checksum, log: copy(n.S.log) }, query: {}, uid: 'u1' }, D); assert.equal(f.status, 200); assert.ok(f.json.match); assert.deepEqual(copy(f.json.bar.career), copy(page.career)); assert.deepEqual(upgradeBar(copy(page), CONFIG).career, page.career);
  assert.deepEqual(claimable(copy(page), CONFIG).career, page.career); for (const bad of [{ n: 99 }, { s: 99 }, { t: { speed: 3, skill: 3, charm: 3 }, n: 1 }]) assert.ok(!claimable({ ...copy(page), career: { ...copy(page.career), server: { ...copy(page.career.server), ...bad } } }, CONFIG).career.server.t, JSON.stringify(bad));
  assert.deepEqual(upgradeBar({ ...copy(page), career: { server: { j: 'server', p: { server: 3 }, t: { speed: 99, skill: -4, charm: 'x', luck: 3 }, n: 5, s: 'y' } } }, CONFIG).career.server, { j: 'server', p: { server: 3 }, t: { speed: M.most }, n: 5, s: 0 });
  assert.ok(!night(page, [['fire', 'server']]).bar.career.server); const r = runNights({ nights: 12, seed: 4, craft: 'random', train: true, check: true }); assert.ok(Object.values(r.bar.career).some(c => c.n > 0)); assert.equal(r.results.reduce((n, o) => n + o.stuck, 0), 0);
});
