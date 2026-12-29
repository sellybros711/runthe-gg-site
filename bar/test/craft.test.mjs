/* Run The Pub, rules 9: THE CRAFT. Combos that count, how a drink is made, what is open and what opens it, the test mix, the classics, and night one with three drinks.
 * `old-nights7.json` was played by the game as it was before (config 54, rules 8).      node --test bar/test/craft.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, rulesIn, cashNow, goalOf } from '../sim.js';
import * as LAB from '../lab.js';
import { CLASSICS } from '../lore.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { claimable, cleanLog } from '../../functions/_bar/api.js';
import { pack, unpack } from '../../functions/_bar/shelf.js';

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
