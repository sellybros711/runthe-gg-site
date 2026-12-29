/* THE RECIPE BOOK (the owner, 2026-12-29: "After you make a drink, it should go into your recipe book. And you should be able to pull from your recipe book to put drinks onto
   the menu"). Rules 8: a finished drink is never lost, and only one on the menu that night can win. `old-nights6.json` was played by the game as it was before (config 53, rules 7).
   node --test bar/test/recipes.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, plugLab, rulesIn, menuOf } from '../sim.js';
import * as LAB from '../lab.js';
import { makeBot } from '../bot.js';
import { handle, claimable, cleanLog } from '../../functions/_bar/api.js';
import { memoryDb, supabaseDb } from '../../functions/_bar/db-supabase.js';
import { pack, unpack, FEW } from '../../functions/_bar/shelf.js';

plugLab(LAB);
const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights6.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x)), F = CONFIG.originals.fame, SEVEN = { ...CONFIG, rules: 7 }, EIGHT = { ...CONFIG, rules: 8 };
const cmd = (n, ...c) => { command(n.S, ...c); step(n.S, n.ctx); }, did = (n, ...c) => { const k = n.S.log.length; cmd(n, ...c); return n.S.log.length > k; };
const MADE = [['gin', 'bitter', [['gin', 3], ['campari', 1], ['syrup', 1]], 'coupe'], ['vodka', 'midnight', [['vodka', 3], ['coffee', 1], ['soda', 3]], 'tall'], ['whiskey', 'spiced', [['whiskey', 3], ['lemon', 1], ['gingerale', 3]], 'tall', 'rail'], ['rum', 'tropical', [['rum', 3], ['lime', 1], ['cola', 3]], 'tall', 'rail'], ['rye', 'spiced', [['rye', 4], ['sweetverm', 1], ['bitters', 0.5]], 'rocks']];
const H = (i, over) => { const [b, t, r, g, l] = MADE[(i - 1) % MADE.length]; return { id: 'h' + i, nm: 'Glass ' + i, k: 'c', ...(l ? { l } : {}), b, t, i: copy(r), g, r: 'lemon', a: 'taste', x: [60, 50, 40, 60], w: 1, sold: 0, pf: 0, c: [7, 7, 6, 7], at: 4, ...over }; };
const many = (n, over = {}) => Array.from({ length: n }, (_, i) => H(i + 1, over[i + 1]));
const pub = (over, house, seed = 77) => { const b = { ...newBar(CONFIG, seed), night: 13, cash: 3000, rep: 4.4, built: { tap3: 1, mixers: 1, kitchen: 1, cocktails: 1 }, hires: { server: 1, bartender: 1 }, chap: { n: 5, nights: 2, cheers: 3, season: 0 }, ...over }; if (house) b.layout.house = house; return b; };
const begin = (bar, cfg = CONFIG) => ({ S: startNight(bar, cfg), ctx: makeCtx(bar, cfg), bar });
const toShut = (n) => { const bot = makeBot(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); } cmd(n, 'lockup'); if (n.S.card) cmd(n, 'pick', 0); return n; };
const done = (n) => { cmd(n, 'end'); assert.ok(n.S.done); const next = endNight(n.S, n.ctx, n.bar).bar; assert.equal(replay(copy(n.bar), copy(n.S.log), CONFIG).result.checksum, n.S.result.checksum, 'the replay disagrees'); assert.ok(cleanLog(n.S.log)); return next; };
const night = (bar, before = [], after = [], cfg) => { const n = begin(bar, cfg), took = []; for (const c of before) took.push(did(n, ...c)); toShut(n); for (const c of after) took.push(did(n, ...c)); return { ...n, took, bar: done(n) }; };
const P = (over) => ({ id: 'h1', k: 'c', b: 'rye', t: 'spiced', i: ['bitters'], g: 'rocks', r: 'cinnamon', a: 'taste', n: 2, x: [50, 50, 50, 50], d: [null, null], paid: 60, ...over });

test('OLD NIGHTS on rules 7 come back the same to the checksum, the cash and every drink, whole or part way through: the full shelf and the win off the menu with them', () => {
  assert.ok(OLD.length >= 10 && OLD.some(o => o.log.some(c => c[1] === 'launch')) && OLD.some(o => o.bar.lab && o.bar.lab.d.length === LAB.KEEP && o.log.some(c => c[1] === 'launch')) && OLD.some(o => !o.bar.lab));
  let off = 0; for (const o of OLD) {
    assert.equal(rulesIn(o.log, CONFIG), 7); const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r); assert.equal(r.S.rules, 7); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night); assert.equal(r.result.take, o.take);
    const e = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)).bar; assert.equal(e.cash, o.cash); assert.deepEqual(e.lab || null, o.lab); assert.deepEqual(e.layout.house || null, o.house); assert.equal(e.rules, CONFIG.rules);
    for (const u of r.result.lab && r.result.lab.fame || []) if (!Object.values(o.bar.layout.house).includes(u.id)) off++;
    const m = resume(upgradeBar(copy(o.bar), CONFIG), copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.equal(midSum(m.S), o.mid.sum); assert.equal(m.S.rules, 7);
  }
  assert.ok(off > 0, 'no old night had a drink win from the cellar');
});

test('AN OLDER PUB brings every drink it finished, with all that is known of each', () => {
  for (const o of OLD) if (o.lab) { const b = upgradeBar({ ...copy(o.bar), v: 40, rules: undefined, lab: copy(o.lab) }, CONFIG); assert.deepEqual(b.lab.d, o.lab.d); assert.equal(startNight(b, CONFIG).lab.d.length, o.lab.d.length); }
});

test('WITH NOTHING NEW TO DECIDE a night is the same on 7 and 8, with drinks of its own or none', () => {
  for (const b of [pub(), pub({ lab: { n: 5, d: many(5, { 1: { sold: 90, pf: 12, on: 6 } }) } }, { ck0: 'h1', mix0: 'h3' })]) { const a = night({ ...copy(b), rules: 7 }, [], [], SEVEN), c = night({ ...copy(b), rules: 8 }, [], [], EIGHT); assert.equal(a.S.rules, 7); assert.equal(c.S.rules, 8); assert.equal(a.S.result.checksum, c.S.result.checksum); assert.deepEqual(a.bar.lab, c.bar.lab); }
});

test('OFF THE MENU IT IS KEPT, counts, awards, price and all, and goes on from there when it is back', () => {
  const was = { sold: 88, pf: 21, on: 9, f: 1, fa: 5 }, b = pub({ seed: 4, lab: { n: 2, d: many(2, { 1: was }) } }, { ck0: 'h1' }); b.layout.board.marks.h1 = 2;
  const off = night(b, [], [['menu', 'ck0', 'oldfash']]); assert.deepEqual(off.took, [true]); assert.ok(!off.bar.layout.house); const d1 = off.bar.lab.d[0]; assert.ok(d1.sold > 88 && d1.on === 10 && d1.f === 1, JSON.stringify(d1));
  let n = off.bar; for (let i = 0; i < 3; i++) n = night(n).bar; assert.deepEqual(n.lab.d[0], d1, 'three nights in the book changed it');
  const back = night(n, [], [['menu', 'ck1', 'h1']]); assert.deepEqual(back.took, [true]); assert.deepEqual(back.bar.lab.d[0], d1); const on = night(back.bar); assert.ok(on.bar.lab.d[0].sold > d1.sold); assert.equal(on.bar.lab.d[0].on, 11); assert.equal(on.bar.layout.board.marks.h1, 2);
});

test('NEVER LOST: twenty five, forty, and every new one, whatever they scored', () => {
  for (const k of [LAB.KEEP, 40]) {
    const d = many(k, { 9: { c: [1, 1, 1, 1] } }), r = night(pub({ night: 200, lab: { n: k, d, p: P({ id: 'h' + (k + 1) }) } }, { ck0: 'h1' }), [], [['launch', 'One More', 'ck1'], ['menu', 'ck1', 'martini']]);
    assert.deepEqual(r.took, [true, true]); assert.equal(r.bar.lab.d.length, k + 1); assert.deepEqual(r.bar.lab.d.slice(1, k), d.slice(1)); assert.equal(r.bar.lab.d[k].nm, 'One More', 'taken off before the critics came, and gone');
    const s = night(r.bar, [], [['menu', 'ck1', 'h' + (k + 1)]]), t = night(s.bar); assert.ok(LAB.totalOf(t.bar.lab.d[k]) > 0, 'the critics never came for it');
  }
});

test('FULL: another is refused, a swap on the same line is one command, and off one line and on another is two', () => {
  const at = (n) => ({ n, nights: 0, cheers: 0, season: 0 }), b = () => pub({ chap: at(3), lab: { n: 5, d: many(5) } }, { ck0: 'h1', mix0: 'h3' }); assert.equal(LAB.capOf({ chapter: 3 }, CONFIG), 2);
  const r = night(b(), [], [['menu', 'ck1', 'h2'], ['menu', 'ck0', 'h2'], ['menu', 'mix0', 'whiskeycola'], ['menu', 'ck1', 'h5']]); assert.deepEqual(r.took, [false, true, true, true]); assert.deepEqual(r.bar.layout.house, { ck0: 'h2', ck1: 'h5' }); assert.equal(r.bar.lab.d.length, 5);
  /* both in the one tick, as the page sends them */ const n = toShut(begin(b())); command(n.S, 'menu', 'mix0', 'whiskeycola'); command(n.S, 'menu', 'ck1', 'h2'); step(n.S, n.ctx); assert.deepEqual(n.S.layout.house, { ck0: 'h1', ck1: 'h2' }); done(n);
});

test('BEFORE YOU OPEN it counts tonight, and while the doors are open nothing moves', () => {
  const b = pub({ seed: 5, lab: { n: 2, d: many(2) } }), n = begin(b); while (n.S.applicants) step(n.S, n.ctx); assert.ok(did(n, 'menu', 'ck1', 'h1')); assert.equal(n.ctx.map.stations.ck1.drink, 'h1');
  const bot = makeBot(); while (n.S.phase === 'open') { bot(n.S, n.ctx); step(n.S, n.ctx); } for (const c of [['menu', 'ck1', 'martini'], ['menu', 'ck0', 'h2']]) assert.ok(!did(n, ...c), 'in service: ' + c); while (n.S.phase !== 'last') { bot(n.S, n.ctx); step(n.S, n.ctx); } assert.ok(!did(n, 'menu', 'ck1', 'martini'));
  while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); } assert.ok(!did(n, 'menu', 'ck1', 'martini'), 'before the doors are locked'); cmd(n, 'lockup'); assert.ok(did(n, 'menu', 'ck1', 'martini')); if (n.S.card && n.S.picked === null) cmd(n, 'pick', 0); const next = done(n); assert.ok(next.lab.d[0].sold > 0 && next.lab.d[0].on === 1);
  /* on 7 and before the same command is as it was */ const o = begin({ ...pub({ lab: { n: 2, d: many(2) } }), rules: 6 }, { ...CONFIG, rules: 6 }); assert.ok(!did(o, 'menu', 'ck1', 'h1'));
});

test('ONLY ONE ON THE MENU THAT NIGHT CAN WIN: the lists pass over the book, and go to the next best that is pouring', () => {
  const ready = (i, k, over) => { const [score, sold, pf, on] = F.rungs[k - 1]; return H(i, { c: [0, 1, 2, 3].map(q => Math.floor((score + q) / 4)), sold, pf, on, ...(k > 1 ? { f: k - 1, fa: 1 } : {}), ...over }); };
  const last = (d, no, house, rules) => { const S = { rules, no, lab: { n: 9, d }, layout: { house, board: { marks: {} } }, built: { mixers: 1, cocktails: 1 } }; return (LAB.close(S, { cfg: makeCtx(pub({ lab: { n: 9, d } }, house), CONFIG).cfg }).fame || []).map(u => u.id + '>' + u.to).join(' '); };
  for (const k of [1, 2, 3, 4]) { const d = () => [ready(1, k)]; assert.equal(last(d(), 28, {}, 7), 'h1>' + k); assert.equal(last(d(), 28, {}, 8), '', 'award ' + k + ' went to one in the book'); assert.equal(last(d(), 28, { ck0: 'h1' }, 8), 'h1>' + k); }
  for (const k of [3, 4]) assert.equal(last([ready(1, k, { c: [10, 10, 10, 10] }), ready(2, k)], 28, { ck1: 'h2' }, 8), 'h2>' + k);
  /* on a line whose station is not there it does not pour */ { const S = { rules: 8, no: 28, lab: { n: 9, d: [ready(1, 3)] }, layout: { house: { ck0: 'h1' }, board: { marks: {} } }, built: { mixers: 1 } }; assert.ok(!LAB.close(S, { cfg: makeCtx(pub({ lab: { n: 9, d: [ready(1, 3)] } }), CONFIG).cfg }).fame); }
});

test('STORED SMALL: a big book fits where a pub is kept, comes back word for word, and the server plays it as the page does', async () => {
  const odd = [{ id: 'h50', k: 'zz', nm: 'From later' }, H(51, { b: 'zebra', i: [['zebra', 3], ['lime', 1]] }), H(52, { zz: [1] }), H(53, { nm: 'A, B; C' }), H(54, { c: undefined, rn: 1 }), H(55, { z: -1, sold: 12345, c: [10, 10, 1, 10], f: 4, fa: 28 })].map(copy);
  const b = copy(pub({ lab: { n: 60, d: many(40, { 3: { on: 7 } }).concat(odd), book: 'AaBb', later: { a: 1 }, p: P({ id: 'h61' }) } }, { ck0: 'h1', mix0: 'h3' })), p = pack(b); assert.deepEqual(unpack(copy(p)), b); assert.deepEqual(p.lab.d.map(d => d.id), ['h1', 'h3', 'h50', 'h52', 'h53', 'h54']); assert.ok(JSON.stringify(p.lab).length < JSON.stringify(b.lab).length / 2.5); assert.ok(p.lab.shelf.length < 42 * 80, p.lab.shelf.length + ' letters');
  /* few of them, or none, are stored as they always were */ for (const n of [0, 1, FEW]) { const q = pub({ lab: { n, d: many(n) } }); assert.equal(pack(q), q); } assert.equal(pack(newBar(CONFIG, 1)).lab, undefined); assert.equal(unpack(null), null);
  /* a line nobody can read is never dropped, by either way through */ { const q = copy(p); q.lab.shelf += ';9z,Zed,,A,b,h,m,s,A6,1,1,1,1,1,1,1,1,1,1,1,1,1;?!'; const o = unpack(q); assert.equal(o.lab.d.length, b.lab.d.length); assert.equal(o.lab.shelf, '9z,Zed,,A,b,h,m,s,A6,1,1,1,1,1,1,1,1,1,1,1,1,1;?!'); assert.ok(pack(o).lab.shelf.startsWith(o.lab.shelf + ';')); assert.deepEqual(unpack(pack(o)).lab, o.lab); assert.deepEqual(upgradeBar(o, CONFIG).lab.shelf, o.lab.shelf); }
  /* a thousand nights of drinks at the size one really is */ { const big = copy(pub({ lab: { n: 200, d: many(200, {}).map(d => ({ ...d, nm: 'Under the Elm', sold: 400, pf: 50, on: 21, f: 2, fa: 130 })) } })); assert.ok(JSON.stringify(pack(big)).length < 24000, 'too big to store: ' + JSON.stringify(pack(big)).length); }
  /* through the server, night after night */
  const db = memoryDb(), call = (m, sub, body) => handle({ method: m, sub, body, query: {}, uid: 'u' }, db, CONFIG); await call('GET', 'state'); let bar = pub({ night: 150, lab: { n: 30, d: many(30) } }, { ck0: 'h1' }); Object.assign(db.bars.get('u'), { bar: pack(copy(bar)), filed: 149 });
  assert.deepEqual((await call('GET', 'state')).json.bar.lab, bar.lab); assert.ok(db.bars.get('u').bar.lab.shelf);
  for (const c of [[['menu', 'ck1', 'h30'], ['menu', 'ck0', 'h17']], [['menu', 'ck0', 'oldfash']]]) { const r = night(bar, [], c); assert.ok(r.took.every(Boolean)); const f = await call('POST', 'night', { no: bar.night, v: CONFIG.version, checksum: r.S.result.checksum, log: copy(r.S.log) }); assert.equal(f.status, 200); assert.ok(f.json.match); assert.deepEqual(f.json.bar.lab, r.bar.lab); assert.ok(db.bars.get('u').bar.lab.d.length < 4); bar = r.bar; }
  assert.deepEqual((await call('GET', 'state')).json.bar.lab, bar.lab);
});

test('THE REAL DATABASE CALLS store it small and hand it back whole', async () => {
  const sent = [], b = copy(pub({ lab: { n: 20, d: many(20) } }, { ck0: 'h1' })), db = supabaseDb({ SUPABASE_URL: 'https://x', SUPABASE_SERVICE_ROLE: 'k' }, async (u, o) => { sent.push([u.split('/').pop(), JSON.parse(o.body)]); return { ok: true, json: async () => ({ bar: sent.at(-1)[1].p_bar, nights_filed: 1 }) }; });
  assert.deepEqual((await db.open('u', 1, b)).bar, b); await db.file('u', { no: 1, bar: b }); await db.claim('u', b); await db.reset('u', b); assert.equal(sent.length, 4); for (const [n, a] of sent) { assert.ok(a.p_bar.lab.shelf && a.p_bar.lab.d.length === 1, n); assert.deepEqual(unpack(a.p_bar), b); }
});

test('A PUB MOVED IN brings its whole book, and no more than its nights could make', () => {
  const at = (n, night) => claimable(pub({ night, lab: { n, d: many(n) } }), CONFIG); assert.equal(at(40, 130).lab.d.length, 40); assert.equal(at(100, 320).lab.d.length, 100); assert.equal(at(40, 20), null);
  const won = claimable(pub({ night: 200, lab: { n: 30, d: many(30).map(d => ({ ...d, sold: 200, pf: 20, on: 8, f: 1, fa: 9 })) } }), CONFIG); assert.equal(won.lab.d.filter(d => d.f === 1).length, 30, 'only so many may have the first award');
});

test('THE BOOK COMES LATE, sends only the menu\'s own command, and what it calls a classic is always there to go back on', () => {
  const src = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), rb = src('recipes.js'); assert.deepEqual([...new Set([...rb.matchAll(/command\(lent\.S, '([a-z]+)'/g)].map(m => m[1]))], ['menu']);
  for (const f of ['main.js', 'play.js', 'lab.js', 'menu.js']) assert.ok(!/recipes\.js/.test(src(f)), f + ' asks for the book: it is not to be in a start'); assert.match(src('labpage.js'), /const warm = \(\) => \(rbComing = rbComing \|\| late\('\.\/recipes\.js\?v=\d+'\)/);
  const dash = new RegExp('[' + String.fromCharCode(8211, 8212) + ']'); assert.ok(!dash.test(rb)); assert.ok(!/['> ]rungs?[ <.']/i.test(rb.replace(/\/\*[\s\S]*?\*\//g, '').replace(/rungOf|RUNGS/g, '')));
  /* the drinks a line starts with cost nothing and wait on nothing, and there is one a line: a line that loses yours is never left without */ const M = CONFIG.menu; for (const l in M.lines) if (/shaker|rail/.test(M.lines[l])) { const d = CONFIG.drinks[M.start[l]]; assert.ok(d && !d.intro && (!d.unlock || d.unlock.built === M.needs[l]) && d.line === M.lines[l], l); }
  assert.equal(menuOf(CONFIG, pub().layout).ck0, 'oldfash');
});
