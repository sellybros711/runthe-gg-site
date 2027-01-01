/* Run The Pub: THE SHOP BEFORE YOU OPEN (the owner, 2026-12-29: "I want to be able to see the tabs before I open the bar as well"). Rules 7. What is bought before the
 * sign is flipped is in the room, the crew, the menu and the crowd of that same night, as if it was bought the evening before. What the night had settled already stays:
 * who was coming, the weather, the event, the goal, the asks. `old-nights5.json` was played by the game as it was before (config 52, rules 6). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, cashNow, shopNow, weatherOf, dayOf, liveMap, crewStats } from '../sim.js';
import * as LAB from '../lab.js';
import { makeBot } from '../bot.js';
import { createStore } from '../store.js';
import { runNights } from '../headless.mjs';
import { handle } from '../../functions/_bar/api.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';

const OLD = JSON.parse(fs.readFileSync(new URL('./old-nights5.json', import.meta.url), 'utf8')), copy = (x) => JSON.parse(JSON.stringify(x)), SIX = { ...CONFIG, rules: 6 };
const begin = (bar, cfg = CONFIG) => ({ ctx: makeCtx(bar, cfg), S: startNight(bar, cfg) });
/* sent and taken in one tick: true when the rules took it */
const did = (n, ...c) => { const k = n.S.log.length; command(n.S, ...c); step(n.S, n.ctx); return n.S.log.length > k; };
const finish = (n) => { const bot = makeBot(); while (!n.S.done && n.S.tick < 60000) { bot(n.S, n.ctx); step(n.S, n.ctx); } assert.ok(n.S.done, 'the night never ended'); assert.equal(n.S.stuck, 0, 'a guest was stuck'); return n; };
const toService = (n) => { const bot = makeBot(); while (n.S.phase === 'open' && n.S.tick < 4000) { bot(n.S, n.ctx); step(n.S, n.ctx); } assert.equal(n.S.phase, 'service'); return n; };
/* a pub well on its way, with everything there is to change */
function pub(night = 11, more = {}) {
  const b = upgradeBar({ ...newBar(CONFIG, 62), night, cash: 60000, rep: 4.2, built: { tap3: 1, jukebox: 1, mixers: 1, cocktails: 1 }, chap: { n: 3, nights: 1, cheers: 1, season: 0 }, hires: { server: 1, security: 1 }, door: [4, 5], gift: { n: 7, happy: 1 }, ...more }, CONFIG);
  b.layout.stool5 = b.layout.stool6 = b.layout.wide = 1;
  b.layout.items.push({ uid: 20, id: 'table4', gx: 5, gy: 7, rot: 0 }, { uid: 21, id: 'table4', gx: 8, gy: 6, rot: 0 }, { uid: 22, id: 'piano', spot: 'back1' }, { uid: 23, id: 'dogx', spot: 'zz' }); b.layout.items = b.layout.items.filter(o => o.id !== 'dogx'); b.layout.nextUid = 30;
  return b;
}
const OTTO = { id: 'gloria', st: { talent: 7, charm: 7 }, wage: 60, days: [4, 5], n: 2, photo: 0 }, WORK = { id: 'h1', k: 'c', b: 'whiskey', t: 'bright', i: ['lemon', 'soda'], g: 'tall', r: 'lemon', a: 'taste', d: [null, null], n: 0, x: [0, 0, 0, 0], paid: 100 };

/* EVERY COMMAND OF THE FIVE TABS. The pub it is for, and what is different about that very night */
const ALL = [
  ['buy a kitchen', {}, [['buy', 'kitchen']], (n) => { assert.ok(n.ctx.built.kitchen); }],
  ['buy a bigger tray', {}, [['buy', 'tray4']], (n) => assert.ok(n.S.built.tray4)],
  ['a level', {}, [['level', 'stools'], ['level', 'door']], (n) => assert.equal(n.ctx.layout.lv.stools, 2)],
  ['knock out a wall', {}, [['expand', 'wide2']], (n) => assert.equal(n.ctx.map.w, 16)],
  ['a longer bar', {}, [['expand', 'barExt']], (n, was) => assert.equal(n.S.seats.length, was + 2)],
  ['the patio, and a table on it', {}, [['expand', 'patio'], ['place', 'picnic', 14, 5, 0]], (n, was) => { assert.ok(n.ctx.map.patio); assert.equal(n.S.seats.length, was + 6); }],
  ['a table', {}, [['place', 'table4', 5, 3, 0]], (n, was) => assert.equal(n.S.seats.length, was + 4)],
  ['move one, sell one', {}, [['move', 20, 9, 9, 0], ['remove', 21]], (n, was) => assert.equal(n.S.seats.length, was - 4)],
  ['a TV and a clock on the wall', {}, [['hang', 'tvwall', 'e', 3], ['hang', 'clock', 'e', 4.25]], (n) => assert.ok(n.ctx.layout.items.some(o => o.id === 'tvwall'))],
  ['a big piece in the corner', {}, [['stand', 'fireplace', 'corner']], null],
  ['a big piece put away', {}, [['stow', 22]], (n) => assert.ok(!n.ctx.layout.items.some(o => o.id === 'piano'))],
  ['new walls', {}, [['style', 'walls', 'wood']], null],
  ['clothes, the name on the sign', {}, [['wear', 'shirt', 'denim'], ['rename', 'The Early Bird']], (n) => assert.equal(n.S.layout.name, 'The Early Bird')],
  ['more glasses', {}, [['glasses', 'pint'], ['glasses', 'pint']], (n) => assert.equal(n.S.clean.pint, CONFIG.glasses.racks.pint.n + 2 * CONFIG.glasses.buy.n)],
  ['train the server', {}, [['train', 'server', 'laps']], (n) => assert.ok(n.S.staff.find(V => V.role === 'server').st.speed >= crewStats(CONFIG, n.S.crew, 'server').speed + 1)],
  ['let the server go', {}, [['fire', 'server']], (n) => assert.ok(!n.S.staff.some(V => V.role === 'server'))],
  ['a night on the door', {}, [['door', 3, 1]], (n) => assert.ok(n.S.staff.some(V => V.job === 'door'))],
  ['the house act plays tonight', { act: OTTO }, [['act', 'days', 3, 1]], (n) => assert.equal(n.S.show && n.S.show.id, 'gloria')],
  ['the house act is let go', { act: { ...OTTO, days: [3] } }, [['act', 'fire']], (n) => assert.equal(n.S.show, null)],
  ['the menu', {}, [['menu', 'tap0', 'ipa']], (n) => assert.equal(n.ctx.map.stations.tap0.drink, 'ipa')],
  ['one price, a section, an old page\'s group', {}, [['mark', 'amber', 2], ['marks', 'cocktail', 'dear'], ['price', 'beer', 'cheap'], ['mark', 'lager', 2]], (n) => assert.equal(n.S.layout.board.marks.lager, 2)],
  ['the special, and the house drink', {}, [['star', 'amber'], ['dub', 'lager', 'Harbour Gold']], (n) => assert.equal(n.S.layout.board.star, 'amber')],
  ['happy hour', {}, [['promo', 'happy', 1]], (n) => assert.ok(n.S.arrivals.some(a => a.by === 'h'))],
  ['happy hour called off', { promo: { happy: 1 } }, [['promo', 'happy', 0]], (n) => assert.ok(!n.S.arrivals.some(a => a.by === 'h'))],
  ['the one on the house', {}, [['promo', 'treat', 1]], (n) => assert.ok(n.S.arrivals.some(a => a.by === 'h'))],
  ['a drink of your own, begun', { lab: { n: 1, d: [] } }, [['create', 'c', 'whiskey', 'bright', 'lemon+soda', 'tall:lemon:taste']], (n) => assert.ok(n.S.auto && n.S.auto[0].n === 1 && n.S.lab.p.n === 1, 'its first session did not run as the sign went round')],
  ['its question', { lab: { n: 0, d: [], p: { ...WORK, n: 1, x: [30, 30, 30, 30] } } }, [['craft'], ['advise', 1, 'push']], (n) => { assert.equal(n.S.lab.p.d[0], 'push'); assert.equal(n.S.lab.p.n, 2); assert.ok(!n.S.auto); }],
  ['it is scrapped', { lab: { n: 0, d: [], p: { ...WORK, n: 1, x: [30, 30, 30, 30] } } }, [['scrap']], (n) => assert.ok(!n.S.lw)],
  ['it is named and on the menu', { lab: { n: 0, d: [], p: { ...WORK, n: 3, x: [90, 90, 90, 90] } } }, [['launch', 'Low Embers', 'ck1'], ['launch', 'Late Embers']], (n) => { assert.equal(n.S.lc && n.S.lc.id, 'h1', 'tonight is not launch night'); assert.equal(n.ctx.map.stations.ck1.drink, 'h1'); assert.equal(n.ctx.cfg.drinks.h1.name, 'Late Embers'); }],
];
/* and these are for tomorrow, whenever you ask: today's rule, kept */
const TOMORROW = [
  ['an ad for a hire', {}, [['advertise', 'bartender', 'paper']], (S) => assert.equal(S.adOut.role, 'bartender'), (next) => assert.ok(startNight(next, CONFIG).applicants.agent)],
  ['an ad for an act', {}, [['act', 'ad', 'paper']], (S) => assert.ok(S.actOut), (next) => assert.ok(startNight(next, CONFIG).actList.agent)],
  ['a booking', {}, [['book', 'gloria']], (S) => assert.equal(S.booking, 'gloria'), (next) => assert.equal(startNight(next, CONFIG).event, 'gloria')],
];

test('OLD NIGHTS on rules 6 come back the same to the checksum, whole or part way through, and no older night can be shopped in before it opens', () => {
  assert.ok(OLD.length >= 6 && OLD.some(o => o.log.some(c => c[0] === 0 && c[1] === 'hire')) && OLD.some(o => o.log.some(c => c[0] === 0 && c[1] === 'act')));
  for (const o of OLD) {
    assert.deepEqual(o.log[0], [0, 'rules', 6]); const r = replay(copy(o.bar), copy(o.log), CONFIG); assert.ok(r); assert.equal(r.result.checksum, o.checksum, 'night ' + o.bar.night); assert.equal(r.result.take, o.take);
    const e = endNight(r.S, r.ctx, upgradeBar(copy(o.bar), CONFIG)).bar; assert.equal(e.cash, o.cash); assert.equal(e.rules, CONFIG.rules, 'the next night is not on the new rules');
    const m = resume(upgradeBar(copy(o.bar), CONFIG), copy(o.log.slice(0, o.mid.n)), o.mid.tick, CONFIG); assert.equal(midSum(m.S), o.mid.sum); assert.equal(m.S.rules, 6);
  }
  for (const rules of [1, 2, 3, 4, 5, 6]) for (const [what, more, cmds] of ALL.concat(TOMORROW)) { const b = { ...upgradeBar(copy(pub(11, more)), CONFIG), rules }, n = begin(b, { ...CONFIG, rules: 7 }); assert.ok(!shopNow(n.S)); for (const c of cmds) if (!/^(wear|rename)$/.test(c[0])) assert.ok(!did(n, ...c), what + ' was taken before opening on rules ' + rules); }
});

test('A NIGHT WITH NOTHING BOUGHT is the same night on 6 and 7', () => {
  for (const b of [newBar(CONFIG, 5), pub(), pub(12, { act: { ...OTTO, days: [0, 1, 2, 3, 4, 5, 6] } }), OLD[4].bar, OLD.at(-1).bar]) {
    const six = finish(begin({ ...upgradeBar(copy(b), CONFIG), rules: 6 }, SIX)), seven = finish(begin({ ...upgradeBar(copy(b), CONFIG), rules: 7 })); assert.equal(seven.S.rules, 7);
    assert.equal(seven.S.result.checksum, six.S.result.checksum); assert.deepEqual(seven.S.log.slice(1), six.S.log.slice(1));
  }
});

/* the night the evening before: the same things bought after close, then the next night begun */
function evening(more, cmds) {
  const n = begin(pub(10, more)), bot = makeBot(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); } did(n, 'lockup'); if (n.S.card) did(n, 'pick', 0);
  const m = n.S.lab && copy(n.S.lab); return { n, m, end: (c) => { for (const q of c) assert.ok(did(n, ...q), 'after close it is refused: ' + q); did(n, 'end'); assert.ok(n.S.done); return endNight(n.S, n.ctx, pub(10, more)).bar; } };
}
const heads = (S, by) => S.arrivals.filter(a => a.by === by).reduce((k, a) => k + a.n, 0);

test('EVERY COMMAND OF THE SHOP before you open: taken, there tonight as if it was bought last night, and the server plays the same night', async () => {
  for (const [what, more, cmds, look] of ALL) {
    /* the same pub twice: bought after close, or the next day before opening */
    const plain = evening(more, cmds).end([]), n = begin(plain), was = n.S.seats.length, cash = cashNow(n.S), night = JSON.stringify([n.S.event, n.S.goal, n.S.asks, n.S.card, n.S.day, n.S.rent, n.S.serviceS, n.S.tmr]);
    const same = !(more.lab && /question|named/.test(what)); if (!same) plain.lab = copy(more.lab);   // a night of work went by: put it back to what this one is about
    const early = same ? n : begin(plain);
    for (const c of cmds) assert.ok(did(early, ...c), what + ' is refused before opening: ' + c); 
    if (cmds.some(c => /^(buy|expand|level|glasses|train|create|hang|place|stand)$/.test(c[0]))) assert.ok(cashNow(early.S) < cash, what + ' cost nothing');
    toService(early); if (look) look(early, was);
    assert.equal(JSON.stringify([early.S.event, early.S.goal, early.S.asks, early.S.card, early.S.day, early.S.rent, early.S.serviceS, early.S.tmr]), night, what + ' changed what the night had settled');
    if (same) {
      const last = evening(more, cmds).end(cmds), S = startNight(last, CONFIG), ctx = makeCtx(last, CONFIG), E = early.S;
      assert.equal(cashNow(E), cashNow(S), what + ': another price'); assert.deepEqual(E.built, S.built); assert.deepEqual(copy(E.layout), copy(S.layout)); assert.deepEqual(early.ctx.seats, ctx.seats); assert.deepEqual(copy(early.ctx.map), copy(ctx.map)); assert.deepEqual(early.ctx.fun, ctx.fun);
      const crew = (q) => q.staff.map(V => [V.role, V.trained, V.name, V.look, V.st, V.job]); assert.deepEqual(crew(E), crew(S), what + ': another crew');
      for (const k of ['clean', 'wages', 'show', 'reserved', 'vibe', 'cookMul', 'foodMul', 'call', 'lc', 'places', 'fun', 'promo']) assert.deepEqual(copy({ v: E[k] }), copy({ v: S[k] }), what + ': ' + k + ' is not what it would have been');
      /* as many are coming as would have, for each reason */
      assert.deepEqual(copy(E.due), copy(S.due), what + ': another crowd'); for (const [by] of S.due) if (!/^(afterwork|party|r\d|h)$/.test(by)) assert.equal(heads(E, by), heads(S, by), what + ': ' + by);
    }
    finish(early); const db = memoryDb(); db.bars.set('u', { bar: copy(plain), nights_filed: 3, claimed: false });
    const r = await handle({ method: 'POST', sub: 'night', query: {}, body: { no: plain.night, v: CONFIG.version, checksum: early.S.result.checksum, log: early.S.log }, uid: 'u' }, db);
    assert.equal(r.status, 200, what + ' ' + JSON.stringify(r.json).slice(0, 200)); assert.ok(r.json.match, what + ': the server played another night'); const mine = endNight(early.S, early.ctx, plain).bar; assert.equal(r.json.bar.cash, mine.cash); assert.deepEqual(copy(r.json.bar.layout), copy(mine.layout));
  }
});

test('WHOEVER WAS COMING STILL COMES, in the same order and never sooner: what was bought adds to the list, and the regulars, the cast and the weather are who they were', () => {
  const names = (S) => S.arrivals.filter(a => a.who || a.pal || a.cast).map(a => a.who || a.pal || a.cast).sort().join();
  for (const night of [5, 8, 11, 13, 20]) {
    const b = pub(night), n = begin(b), first = copy(n.S.arrivals), who = names(n.S), wx = weatherOf(CONFIG, n.S.no, n.S.seed); let seen = null;
    for (const c of [['expand', 'wide2'], ['level', 'door'], ['level', 'open'], ['level', 'door'], ['promo', 'happy', 1]]) assert.ok(did(n, ...c)); assert.deepEqual(copy(n.S.arrivals), first, 'the list moved while you were shopping');
    const bot = makeBot(); while (n.S.phase === 'open') { bot(n.S, n.ctx); seen = n.S; step(n.S, n.ctx); } assert.equal(seen.phase, 'service');
    const all = n.S.arrivals.concat([]); assert.equal(names(n.S), who); assert.ok(all.reduce((k, a) => k + a.n, 0) + n.S.guests > first.reduce((k, a) => k + a.n, 0), 'a bigger pub brought nobody more');
    { let i = 0; for (const a of first) { while (i < all.length && !(all[i].kind === a.kind && all[i].n === a.n && all[i].by === a.by && all[i].at >= a.at)) i++; assert.ok(i++ < all.length, 'somebody who was coming is not: ' + JSON.stringify(a)); } } assert.equal(weatherOf(CONFIG, n.S.no, n.S.seed), wx);
  }
  /* bought and taken back again is the night as it was */
  const b = pub(), n = begin(b), plain = begin(b); assert.ok(did(n, 'mark', 'amber', 2)); assert.ok(did(n, 'mark', 'amber', 0)); assert.ok(did(n, 'promo', 'happy', 1)); assert.ok(did(n, 'promo', 'happy', 0)); toService(n); toService(plain); assert.deepEqual(copy(n.S.arrivals), copy(plain.S.arrivals)); assert.equal(n.S.rng, plain.S.rng, 'shopping rolled the night\'s own dice');
  /* dear drinks put up after the list was made still keep some at home */
  const steep = begin(b); for (const f of ['beer', 'shot', 'mixed', 'cocktail']) did(steep, 'marks', f, 'dear'); toService(steep); const sum = (S) => S.arrivals.reduce((k, a) => k + a.n, 0) + S.guests; assert.ok(sum(steep.S) < sum(plain.S), 'steep prices put up before opening cost nobody');
});

test('A HIRE, A BOOKING AND AN ACT WANTED A DAY AHEAD keep today\'s rule: they are for tomorrow', () => {
  for (const [what, more, cmds, now, then] of TOMORROW) { const b = pub(11, more), n = begin(b); const staff = n.S.staff.length; for (const c of cmds) assert.ok(did(n, ...c), what); now(n.S); assert.equal(n.S.staff.length, staff); assert.equal(n.S.event, null); finish(n); then(endNight(n.S, n.ctx, b).bar); assert.equal(replay(b, n.S.log, CONFIG).result.checksum, n.S.result.checksum); }
});

test('JUNE WITH HER LIST and the shop, the same morning: the hire is on tonight and paid once', () => {
  const list = [{ name: 'Tash', look: 5, st: { speed: 6, skill: 6, charm: 6 }, fee: 100, wage: 60 }], b = pub(11, { adOut: { role: 'bartender', ad: 'paper', list } }), n = begin(b), wages = n.S.wages;
  assert.ok(did(n, 'place', 'table4', 5, 3, 0)); assert.ok(n.S.applicants.agent); assert.ok(did(n, 'hire', 'bartender', 0)); assert.equal(n.S.wages, wages + 60); assert.ok(n.S.staff.some(V => V.role === 'bartender' && V.name === 'Tash')); assert.ok(did(n, 'level', 'taps')); assert.equal(n.S.wages, wages + 60); assert.equal(n.S.staff.filter(V => V.role === 'bartender').length, 1);
  finish(n); assert.equal(replay(b, n.S.log, CONFIG).result.checksum, n.S.result.checksum);
});

test('THE ACT BOOKED FOR TONIGHT with nowhere left to play: the money is back when the sign is flipped, and not a moment before', () => {
  const b = pub(11, { booked: { 11: 'gloria' } }), n = begin(b); assert.equal(n.S.event, 'gloria'); assert.ok(n.S.show); const cash = cashNow(n.S);
  assert.ok(did(n, 'stow', 22)); assert.equal(n.S.show, null); assert.equal(n.S.event, 'gloria'); assert.ok(did(n, 'stand', 'piano', 'corner')); assert.ok(n.S.show, 'put back, and the night is on again');
  assert.ok(did(n, 'stow', n.S.layout.items.find(o => o.id === 'piano').uid)); toService(n); assert.equal(n.S.event, null); assert.equal(cashNow(n.S), cash + CONFIG.events.gloria.cost); finish(n); assert.equal(replay(b, n.S.log, CONFIG).result.checksum, n.S.result.checksum);
});

test('A BIG NIGHT ON THE CARD STAYS ON whatever you sell, and one that was not on does not begin the same day', () => {
  let night = 0, id = null; for (let k = 8; k < 60 && !night; k++) { const i = CONFIG.bigOrder[Math.floor((k - 1) / 7) % CONFIG.bigOrder.length]; if (i === 'gameday' && dayOf(k) === CONFIG.events[i].day) { night = k; id = i; } }
  if (!night) { for (let k = 8; k < 60 && !night; k++) { const i = CONFIG.bigOrder[Math.floor((k - 1) / 7) % CONFIG.bigOrder.length]; if (dayOf(k) === CONFIG.events[i].day && CONFIG.events[i].unlock.tvs) { night = k; id = i; } } }
  assert.ok(night); const tvs = [0, 1, 2].map(i => ({ uid: 60 + i, id: 'tvwall', wall: 'e', at: 3 + 1.25 * i })), seats = [0, 1, 2, 3].map(i => ({ uid: 70 + i, id: 'table4', gx: 4 + (i % 2) * 5, gy: 2 + Math.floor(i / 2) * 7, rot: 0 }));
  const b = pub(night, { booked: { [night]: id } }); b.layout.items.push(...tvs, ...seats); const n = begin(b); assert.equal(n.S.event, id); for (const t of tvs) assert.ok(did(n, 'remove', t.uid)); toService(n); assert.equal(n.S.event, id);
  const c = pub(night); c.layout.items.push(...seats); const m = begin(c); assert.equal(m.S.event, null); for (const t of tvs) assert.ok(did(m, 'hang', 'tvwall', t.wall, t.at)); toService(m); assert.equal(m.S.event, null);
});

test('BOOKED BEFORE OPENING, and then a big night came up for the same day: the big night is on, and the booking is paid back', () => {
  let night = 0; for (let k = 8; k < 90 && !night; k++) { const i = CONFIG.bigOrder[Math.floor((k - 1) / 7) % CONFIG.bigOrder.length]; if (dayOf(k) === CONFIG.events[i].day && CONFIG.events[i].unlock.table && !CONFIG.events[i].unlock.tvs) night = k; } assert.ok(night);
  const b = pub(night - 1, { built: { tap3: 1, jukebox: 1, tv: 1 } }); b.layout.items = b.layout.items.filter(o => !/^table/.test(o.id)); const n = begin(b), ev = Object.keys(CONFIG.events).find(id => did(n, 'book', id)); assert.ok(ev, 'nothing could be booked'); const cash = cashNow(n.S); assert.ok(did(n, 'place', 'table4', 5, 7, 0)); assert.equal(cashNow(n.S), cash - CONFIG.items.table4.cost);
  const bot = makeBot(); while (n.S.phase !== 'closed') { bot(n.S, n.ctx); step(n.S, n.ctx); } assert.ok(n.S.nextBig); assert.equal(n.S.booking, null); finish(n); assert.equal(replay(b, n.S.log, CONFIG).result.checksum, n.S.result.checksum);
});

test('THE WALL COMES DOWN WHILE YOU WALK TO THE ICE: you still get there, guests sit at the new tables, and nobody is stuck', () => {
  const b = pub(); const n = begin(b); command(n.S, 'use', 'st', 'sign'); step(n.S, n.ctx); command(n.S, 'use', 'st', 'ice'); for (let i = 0; i < 6; i++) step(n.S, n.ctx);
  assert.ok(did(n, 'expand', 'barExt')); assert.ok(did(n, 'expand', 'wide2')); for (let i = 0; i < 5; i++) assert.ok(did(n, 'place', 'table4', 12 + (i % 2) * 2, 2 + Math.floor(i / 2) * 3, 0)); assert.equal(n.ctx.map.w, liveMap(n.S).w);
  for (let i = 0; i < 200 && !n.S.iced; i++) step(n.S, n.ctx); assert.ok(n.S.iced, 'the walk to the ice was lost'); assert.ok(did(n, 'buy', 'kitchen'), 'with the ice in, the shop is still open until the sign is flipped');
  toService(n); assert.ok(!did(n, 'level', 'stools') && !did(n, 'place', 'plant', 12, 11, 0) && !did(n, 'mark', 'lager', 1), 'the shop was open in service');
  const far = new Set(), bot = makeBot(); while (!n.S.done && n.S.tick < 60000) { bot(n.S, n.ctx); step(n.S, n.ctx); for (const p of n.S.patrons) if (p.seat >= 0 && n.ctx.seats[p.seat].x > 12) far.add(p.id); } assert.ok(far.size > 3, 'nobody sat past the old wall'); assert.equal(n.S.stuck, 0); assert.equal(replay(b, n.S.log, CONFIG).result.checksum, n.S.result.checksum);
});

test('WHAT ASKS FOR NIGHTS counts the nights behind you, not the one you are about to open', () => {
  const D = CONFIG.drinks, [d, k] = Object.keys(D).filter(d => D[d].unlock && Object.keys(D[d].unlock).length === 1 && D[d].unlock.nights && D[d].line === 'tap').map(d => [d, D[d].unlock.nights])[0], line = 'tap0';
  assert.ok(!did(begin(pub(k)), 'menu', line, d), 'a night early'); assert.ok(did(begin(pub(k + 1)), 'menu', line, d));
});

test('SAVED BEFORE OPENING with things bought: a refresh has them all, another phone has them, and the server takes the night', async () => {
  const db = memoryDb(), io = (method, sub, body, query = {}) => handle({ method, sub, body, query, uid: 'u' }, db), fetchFn = async (u, o) => { const q = new URL(u, 'http://x'), r = await io(o.method, q.pathname.split('/').pop(), o.body ? JSON.parse(o.body) : null, Object.fromEntries(q.searchParams)); return { status: r.status, json: async () => copy(r.json) }; };
  const box = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }, shop = (storage) => createStore({ cfg: CONFIG, fetchFn, storage, auth: () => ({ token: 't', userId: 'u' }), randomSeed: () => 77 });
  const b = pub(); db.bars.set('u', { bar: copy(b), nights_filed: 10, claimed: false }); const one = box(), A = shop(one); await A.sync(); const bar = A.bar(), n = begin(bar);
  for (const c of [['expand', 'wide2'], ['place', 'table4', 12, 6, 0], ['menu', 'tap0', 'ipa'], ['create', 'c', 'whiskey', 'bright', 'lemon+soda', 'tall:lemon:taste'], ['train', 'server', 'laps']]) assert.ok(did(n, ...c), c.join()); for (let i = 0; i < 40; i++) step(n.S, n.ctx);
  A.keepMid(n.S.tick, n.S.log, midSum(n.S)); assert.equal(await A.sendMid(), 'sent');
  const again = shop(one), m = again.mid(), r = resume(again.bar(), m.log, m.tick, CONFIG); assert.equal(midSum(r.S), midSum(n.S)); assert.equal(JSON.stringify({ ...r.S, queue: [] }), JSON.stringify({ ...n.S, queue: [] })); assert.deepEqual(copy(r.ctx.map), copy(n.ctx.map));
  const B = shop(box()); await B.sync(); const m2 = B.mid(); assert.ok(m2, 'the other phone has nothing of it'); const other = resume(B.bar(), m2.log, m2.tick, CONFIG); assert.equal(other.S.layout.wide2, 1); assert.equal(cashNow(other.S), cashNow(n.S)); assert.equal(other.S.phase, 'open');
  finish(other); const end = endNight(other.S, other.ctx, B.bar()); assert.equal(await B.finish(end.bar, end.result, other.S.log), 'saved'); assert.equal(db.bars.get('u').bar.night, 12); assert.equal(db.bars.get('u').bar.cash, end.bar.cash); assert.equal(db.bars.get('u').bar.career.server.n, 1); assert.ok(db.bars.get('u').bar.lab.p.n === 1, 'the work did not count tonight');
});

test('A PAGE FROM BEFORE THIS picks up a night that was shopped in: it is played without the shopping, never lost', () => {
  const b = pub(), n = begin(b); did(n, 'place', 'table4', 5, 3, 0); did(n, 'wear', 'shirt', 'denim'); for (let i = 0; i < 10; i++) step(n.S, n.ctx);
  const r = resume(b, copy(n.S.log), n.S.tick, SIX); assert.ok(r, 'the night was thrown away'); assert.equal(r.S.rules, 6); assert.equal(r.S.seats.length, startNight(b, CONFIG).seats.length); const S = finish(r).S; assert.equal(replay(b, S.log, CONFIG).result.checksum, S.result.checksum, 'and what it files is not what it played');
});

test('ANYTHING AT ALL BEFORE OPENING, forty nights of it: every night ends, nobody is stuck, the cash is never less than nothing and the server agrees', () => {
  let r = 12345; const rnd = (n) => { r = (Math.imul(r, 1103515245) + 12345) & 0x7fffffff; return r % n; }, of = (a) => a[rnd(a.length)], I = CONFIG.items, taken = new Set();
  let b = pub(9, { act: OTTO });
  for (let k = 0; k < 40; k++) {
    const n = begin(b);
    for (let i = 0; i < 40; i++) {
      const L = n.S.layout, uid = (of(L.items) || {}).uid, m = liveMap(n.S), c = of([['buy', of(Object.keys(CONFIG.economy.upgrades))], ['expand', of(Object.keys(CONFIG.expand))], ['level', of(Object.keys(CONFIG.upgrade.pieces))], ['place', of(Object.keys(I)), 4 + rnd(m.w - 4), 2 + rnd(10), rnd(2)], ['hang', of(Object.keys(I)), of(['b', 'e']), of(m.wallSlots).at], ['stand', of(Object.keys(I)), of(m.spots).id], ['move', uid, 4 + rnd(m.w - 4), 2 + rnd(10), 0], ['remove', uid], ['stow', uid],
        ['fire', of(['server', 'security', 'cook'])], ['hire', of(Object.keys(CONFIG.hires))], ['train', of(Object.keys(CONFIG.hires)), of(Object.keys(CONFIG.training.acts))], ['door', rnd(7), rnd(2)], ['act', 'days', rnd(7), rnd(2)], ['glasses', of(Object.keys(CONFIG.glasses.racks))], ['menu', of(Object.keys(CONFIG.menu.lines)), of(Object.keys(CONFIG.drinks))], ['mark', of(Object.keys(CONFIG.drinks)), rnd(5) - 2], ['star', of(Object.keys(CONFIG.drinks))], ['promo', 'happy', rnd(2)], ['create', 'c', 'gin', 'garden', 'lime+tonic', 'tall:lime:twist'], ['launch', 'Drink ' + k, of(['ck0', 'ck1', 'mix0'])], ['scrap'], ['book', of(Object.keys(CONFIG.events))], ['use', 'st', 'ice'], ['goto', 1 + rnd(12), 1 + rnd(12)]]);
      if (did(n, ...c)) taken.add(c[0]); assert.ok(cashNow(n.S) >= 0, c.join());
    }
    if (k % 5 === 0) n.S.log.length > 1 && assert.equal(midSum(resume(b, copy(n.S.log), n.S.tick, CONFIG).S), midSum(n.S)); finish(n); assert.equal(replay(b, copy(n.S.log), CONFIG).result.checksum, n.S.result.checksum, 'night ' + k);
    b = JSON.parse(JSON.stringify(endNight(n.S, n.ctx, b).bar)); b.cash = Math.max(b.cash, 9000); b.night = 9 + (k % 20);
  }
  assert.ok(taken.size > 19, 'too few kinds were ever taken: ' + [...taken]);
});

test('THE AUTO-PLAYER, left with the morning to shop in, does eight nights and every replay matches', () => { const { results } = runNights({ nights: 8, seed: 3, check: true, early: true }); assert.equal(results.length, 8); assert.ok(results.some(r => r.log && r.log.some(c => c[1] !== 'rules' && c[0] < 40 && /^(expand|buy|level|place|glasses)$/.test(c[1]))), 'it never bought a thing before opening'); });
