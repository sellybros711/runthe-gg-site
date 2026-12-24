/* Run The Pub: the regulars who remember, the coasters, and what the night card says about tomorrow.
 *
 *   node --test bar/test/regulars.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { newBar, upgradeBar, startNight, step, endNight, makeCtx, command, replay, resume, midSum, heartsOf, toNextHeart, visitMax, dueOn, dayOf, usualOf, usualUp, coasterList, coastersFor, weatherOf, rentNight, cashNow, needsOf, unlockInfo, stationOpen, recipeOf, wellOf, groupOf, lastChapter } from '../sim.js';
import { tomorrowOf } from '../tomorrow.js';
import { coasterArt, keepArt } from '../icons.js';
import { makeBot } from '../bot.js';
import { runNights } from '../headless.mjs';
import { handle, claimable } from '../../functions/_bar/api.js';
import { memoryDb } from '../../functions/_bar/db-supabase.js';

const R = CONFIG.regulars, IDS = Object.keys(R.list), TOP = R.hearts[R.hearts.length - 1];
const at = (h) => (h ? R.hearts[h - 1] : 0);
const night = (bar) => ({ ctx: makeCtx(bar, CONFIG), S: startNight(bar, CONFIG) });
const play = (S, ctx, done, bot = makeBot(), max = 40000) => { while (!done(S) && S.tick < max) { bot && bot(S, ctx); step(S, ctx); } };
const cmd = (S, ctx, ...a) => { command(S, ...a); step(S, ctx); };
/* a pub open for service with nobody due but the ones a test puts in */
function quiet(bar) {
  const { ctx, S } = night(bar);
  play(S, ctx, s => s.phase === 'service'); S.arrivals = [];
  return { ctx, S };
}
/* one regular in, sat down and wanting their first drink */
function sit(bar, who) {
  const { ctx, S } = quiet(bar);
  S.arrivals = [{ at: S.t, kind: 'regular', n: 1, who }];
  play(S, ctx, s => s.patrons.some(p => p.who === who && p.state === 'want'), null, S.tick + 400);
  const p = S.patrons.find(q => q.who === who); assert.ok(p && p.state === 'want', who + ' never ordered');
  p.pat = p.patMax = 999;
  return { ctx, S, p };
}
/* hold and let go in the green (or each ingredient at its line) at the station you stand at */
function pour(S, ctx, bot = makeBot()) {
  const n = S.perfect;
  for (let i = 0; i < 900 && S.player.at; i++) {
    const P = S.player, D = CONFIG.drinks[ctx.map.stations[P.at].drink];
    if (!D.recipe) { if (!P.pouring) command(S, 'pour'); else if (P.fill >= CONFIG.pour.good + 0.02) command(S, 'stop'); step(S, ctx); if (S.perfect > n) return; continue; }
    bot(S, ctx); step(S, ctx); if (S.perfect > n) return;
  }
}

test('eight regulars, each with a name, a stool of their own, days, a usual the pub can pour, a keepsake and a face', () => {
  assert.equal(IDS.length, 8);
  assert.deepEqual([...new Set(IDS.map(id => R.list[id].stool))].sort(), [0, 1, 2, 3, 4, 5, 6, 7], 'two regulars want one stool');
  assert.equal(new Set(IDS.map(id => R.list[id].keep.id)).size, IDS.length);
  for (const id of IDS) {
    const r = R.list[id];
    assert.ok(r.days.length >= 2 && r.days.every(d => d >= 0 && d < 7) && r.usual.every(d => CONFIG.drinks[d]), id);
    assert.ok(keepArt(r.keep.id).includes('<path') || keepArt(r.keep.id).includes('<circle'), id + ' leaves a keepsake with no picture');
    for (const c of [8211, 8212]) assert.ok(!JSON.stringify(r).includes(String.fromCharCode(c)));
    /* a new pub already pours something they call the usual */
    assert.ok(usualOf(makeCtx(newBar(CONFIG, 1), CONFIG), id), id + ' has no usual in a new pub');
  }
  /* somebody comes every night of the week, and never a crowd of them */
  for (let n = 1; n <= 7; n++) { const d = dueOn(CONFIG, n, {}); assert.ok(d.length >= 2 && d.length <= 4, 'night ' + n + ' has ' + d.length); }
  /* the ones the story knows wear the same face in the morning (the page draws a visitor from their id) */
  for (const id of IDS) if (CONFIG.story.cast[id]) assert.equal(R.list[id].look, [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7), id + ' has two faces');
  assert.ok(!IDS.some(id => R.list[id].name === CONFIG.story.cast.agent.name), 'a regular shares a name with the hiring agent');
});

test('every regular whose day it is walks in, under their own name, once, in any pub', () => {
  for (let seed = 1; seed <= 12; seed++) for (const n of [1, 2, 5, 6, 7, 9]) {
    const bar = newBar(CONFIG, seed); bar.night = n; if (seed % 3 === 0) bar.tmr = { kinds: { regular: -3 }, crowd: 0.7 };
    const { ctx, S } = night(bar), due = dueOn(CONFIG, n, {}).map(d => d.id).sort(), seen = new Set(), names = [];
    assert.deepEqual(S.arrivals.filter(a => a.who).map(a => a.who).sort(), due);
    const bot = makeBot();
    while (S.phase !== 'closed' && S.tick < 40000) { bot(S, ctx); step(S, ctx); for (const p of S.patrons.concat(S.line)) if (p.who && !seen.has(p.who)) { seen.add(p.who); names.push(p.who); } }
    assert.deepEqual(names.slice().sort(), due, 'seed ' + seed + ' night ' + n);
  }
});

test('a regular takes their own stool, and people leave it for them while there is another', () => {
  const bar = newBar(CONFIG, 5), { S, p } = sit(bar, 'marisol');
  assert.equal(p.seat, R.list.marisol.stool);
  const { ctx, S: Q } = quiet(bar);
  Q.arrivals = [{ at: Q.t, kind: 'afterwork', n: 1 }, { at: Q.t + 60, kind: 'regular', n: 1, who: 'earl' }];
  play(Q, ctx, s => s.patrons.length === 1, null, Q.tick + 50);
  assert.notEqual(Q.patrons[0].seat, R.list.earl.stool, 'someone sat on stool one with Earl on his way');
  /* a stool the pub does not have: any seat will do */
  const o = sit(bar, 'otis'); assert.ok(o.p.seat >= 0 && o.S.seats.length <= R.list.otis.stool);
});

test('HEARTS: a visit earns its points for a drink, a perfect pour and being looked after, never loses any, and tops out', () => {
  const G = R.points;
  const visit = (start, f) => {
    const bar = newBar(CONFIG, 8); if (start) bar.regs = { earl: start };
    const { ctx, S, p } = sit(bar, 'earl'); f(S, ctx, p); play(S, ctx, s => !s.patrons.length, null, S.tick + 3000);
    return S.regs.earl || 0;
  };
  const drink = (S, ctx, p, pf) => { p.plan = 1; p.taken = true; S.player.tray = [{ d: p.want, q: pf ? 1 : 0.75, short: false, tm: 1, pf: pf ? 1 : 0 }]; cmd(S, ctx, 'use', 'p', p.id); play(S, ctx, () => p.drinks > 0, null, S.tick + 300); assert.equal(p.drinks, 1); };
  assert.equal(visit(0, (S, c, p) => drink(S, c, p, true)), visitMax(CONFIG), 'a perfect visit');
  assert.equal(visit(0, (S, c, p) => drink(S, c, p, false)), G.served + G.care, 'a visit with no perfect pour');
  assert.equal(visit(0, (S, c, p) => { p.pat = 0.05; }), 0, 'giving up earned points');
  assert.equal(visit(7, (S, c, p) => { p.pat = 0.05; }), 7, 'giving up lost points');
  assert.equal(visit(7, (S, c, p) => { drink(S, c, p, true); p.over = 1; }), 7 + G.served + G.perfect, 'over-served still counts as looked after');
  assert.equal(visit(7, (S, c, p) => { drink(S, c, p, true); p.thrown = true; }), 7, 'thrown out earned points');
  assert.equal(visit(TOP - 1, (S, c, p) => drink(S, c, p, true)), TOP, 'points ran past the top');
  /* the cab home counts once, when it comes */
  assert.equal(visit(0, (S, c, p) => { drink(S, c, p, true); p.buzz = 95; play(S, c, () => p.state === 'ride', null, S.tick + 400); assert.equal(S.regs.earl || 0, 0, 'counted before the cab'); cmd(S, c, 'use', 'p', p.id, 'cab'); }), visitMax(CONFIG));
  /* hearts climb with the points, and the way to the next one is said right */
  let last = 0; for (let n = 0; n <= TOP; n++) { const h = heartsOf(CONFIG, n); assert.ok(h === last || h === last + 1); if (h > last) assert.equal(n, R.hearts[last]); last = h; const left = toNextHeart(CONFIG, n); assert.ok(n === TOP ? left === 0 : heartsOf(CONFIG, n + left) === h + 1 && heartsOf(CONFIG, n + left - 1) === h); }
  assert.equal(last, R.hearts.length);
});

test('THE USUAL is one tap: no order to take, you walk to the tap, pour, and it is walked over; a stranger still has theirs taken', () => {
  for (const rules of [1, CONFIG.rules]) {
  const known = newBar(CONFIG, 12); known.rules = rules; known.regs = { earl: at(R.usualAt) };
  const { ctx, S, p } = sit(known, 'earl');
  assert.equal(p.want, 'lager'); assert.ok(p.taken && usualUp(p), 'Earl had to be asked');
  cmd(S, ctx, 'use', 'u', p.id);
  play(S, ctx, s => !!s.player.at, null, S.tick + 300);
  assert.equal(ctx.map.stations[S.player.at].drink, 'lager', 'the tap did not walk you to the lager');
  pour(S, ctx);
  play(S, ctx, () => p.drinks > 0, null, S.tick + 300);
  assert.equal(p.drinks, 1, 'the pour was not walked over'); assert.equal(p.perf, 1);
  /* it is already on the tray: straight to them */
  const b = sit(known, 'earl'); b.S.player.tray = [{ d: 'lager', q: 1, short: false, tm: 1 }];
  cmd(b.S, b.ctx, 'use', 'u', b.p.id); play(b.S, b.ctx, () => b.p.drinks > 0, null, b.S.tick + 300); assert.equal(b.p.drinks, 1);
  /* one that ran over stays with you to pour again */
  const c = sit(known, 'earl'); cmd(c.S, c.ctx, 'use', 'u', c.p.id); play(c.S, c.ctx, s => !!s.player.at, null, c.S.tick + 300);
  cmd(c.S, c.ctx, 'pour'); play(c.S, c.ctx, s => !s.player.pouring, null, c.S.tick + 100); assert.ok(c.S.player.at, 'a spilled pour was walked over');
  pour(c.S, c.ctx); play(c.S, c.ctx, () => c.p.drinks > 0, null, c.S.tick + 300); assert.equal(c.p.perf, 1, 'poured again after a spill, and not walked over');
  /* the phone rings mid pour and your hand lets go (the page's pause sends a stop): the short one is not walked over, the next one is */
  const cs = sit(known, 'earl'); cmd(cs.S, cs.ctx, 'use', 'u', cs.p.id); play(cs.S, cs.ctx, s => !!s.player.at, null, cs.S.tick + 300);
  cmd(cs.S, cs.ctx, 'pour'); play(cs.S, cs.ctx, s => s.player.fill > 0.4, null, cs.S.tick + 100); cmd(cs.S, cs.ctx, 'stop'); assert.ok(cs.S.player.at && cs.S.player.tray.length === 1 && !cs.p.drinks);
  pour(cs.S, cs.ctx); play(cs.S, cs.ctx, () => cs.p.drinks > 0, null, cs.S.tick + 300); assert.equal(cs.p.perf, 1, 'the short one went out, not the good one');
  /* a tap of your own calls it off */
  const d = sit(known, 'earl'); cmd(d.S, d.ctx, 'use', 'u', d.p.id); play(d.S, d.ctx, s => !!s.player.at, null, d.S.tick + 300);
  cmd(d.S, d.ctx, 'leave'); cmd(d.S, d.ctx, 'use', 'st', 'tap0'); play(d.S, d.ctx, s => !!s.player.at, null, d.S.tick + 300); pour(d.S, d.ctx);
  /* and since the living bar a drink somebody is waiting for is walked over, whoever tapped what */
  if (rules === 1) assert.ok(d.S.player.at, 'an old tap still pulled you away'); else { play(d.S, d.ctx, () => d.p.drinks > 0, null, d.S.tick + 300); assert.equal(d.p.drinks, 1); }
  /* no hearts yet: they wave like anyone, and the one tap does nothing */
  if (rules === 1) { const nb = newBar(CONFIG, 12); nb.rules = 1; const e = sit(nb, 'earl'); assert.equal(e.p.taken, false); const n = e.S.log.length; cmd(e.S, e.ctx, 'use', 'u', e.p.id); assert.equal(e.S.log.length, n); }
  /* the wait: a tap on the way to someone else is done next */
  const f = sit(known, 'earl'); cmd(f.S, f.ctx, 'use', 'p', f.p.id); cmd(f.S, f.ctx, 'then', 'u', f.p.id); assert.deepEqual(f.S.player.queue, [{ k: 'u', id: f.p.id }]);
  /* and a tap made while you walk to the tap to pour is taken at once, not lost when you get there */
  const g = sit(known, 'earl'); cmd(g.S, g.ctx, 'use', 'u', g.p.id); assert.ok(g.S.player.path.length); cmd(g.S, g.ctx, 'then', 'st', 'shot'); assert.deepEqual([g.S.player.task.id, g.S.player.queue.length], ['shot', 0]);
  }
});

test('REWARDS: tips grow a step a heart, a friend walks in with them, and never more friends than config says', () => {
  const tip = (h) => { const bar = newBar(CONFIG, 3); if (h) bar.regs = { dot: at(h) }; const { ctx, S, p } = sit(bar, 'dot'); p.taken = true; S.player.tray = [{ d: p.want, q: 1, short: false, tm: 1 }]; p.buzz = 0; cmd(S, ctx, 'use', 'p', p.id); play(S, ctx, () => p.drinks > 0, null, S.tick + 300); return p.tip; };
  const base = tip(0);
  for (let h = 1; h <= R.hearts.length; h++) assert.ok(Math.abs(tip(h) / base - (1 + R.tipStep * (h - 1))) < 1e-9, 'heart ' + h);
  assert.ok(R.tipStep * (R.hearts.length - 1) <= 0.5, 'an old friend tips more than half as much again');
  const all = Object.fromEntries(IDS.map(id => [id, TOP]));
  for (let n = 1; n <= 14; n++) {
    const bar = newBar(CONFIG, n); bar.night = n; bar.regs = all;
    const S = startNight(bar, CONFIG), pals = S.arrivals.filter(a => a.pal), due = dueOn(CONFIG, n, all);
    assert.equal(pals.length, Math.min(R.friends, due.length)); assert.deepEqual(pals.map(a => a.pal).sort(), due.filter(d => d.friend).map(d => d.id).sort());
    assert.ok(!dueOn(CONFIG, n, Object.fromEntries(IDS.map(id => [id, at(R.friendAt) - 1]))).some(d => d.friend), 'a friend came too soon');
  }
});

test('an older pub loads with no hearts and no coasters, and a broken save is mended', () => {
  const old = newBar(CONFIG, 7); delete old.regs; delete old.coasters;
  const b = upgradeBar(old, CONFIG); assert.deepEqual(b.regs, {}); assert.deepEqual(b.coasters, []);
  const { results, bar } = runNights({ nights: 2, bar: old, check: true }); assert.equal(results.length, 2); assert.ok(Object.keys(bar.regs).length > 0);
  const bad = upgradeBar({ ...newBar(CONFIG, 7), regs: { earl: 9999, dot: -4, hank: 'x', nobody: 5, ruth: 2.5 }, coasters: ['d:lager', 'd:lager', 'd:water', 'zz', 4] }, CONFIG);
  assert.deepEqual(bad.regs, { earl: TOP }); assert.deepEqual(bad.coasters, ['d:lager']);
  assert.deepEqual(upgradeBar({ ...newBar(CONFIG, 7), regs: null, coasters: {} }, CONFIG).coasters, []);
});

test('COASTERS: the list is finite, each one can be won, each is counted once, and it has a picture', () => {
  const L = coasterList(CONFIG), ids = L.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
  const poured = Object.keys(CONFIG.drinks).filter(d => CONFIG.drinks[d].line);
  assert.equal(ids.length, poured.length + IDS.length + CONFIG.bigOrder.length);
  for (const c of L) assert.ok(coasterArt(CONFIG, c).length > 200, c.id);
  /* every drink: put on its line in a pub that has it all, poured perfect twice, and counted once */
  const built = Object.fromEntries(Object.keys(CONFIG.economy.upgrades).map(k => [k, 1])), last = lastChapter(CONFIG);
  for (const d of poured) {
    const D = CONFIG.drinks[d], line = Object.keys(CONFIG.menu.lines).find(l => CONFIG.menu.lines[l] === D.line), bar = newBar(CONFIG, 2);
    bar.built = { ...built }; bar.layout.menu = { [line]: d };
    const { ctx, S } = quiet(bar), P = S.player;
    for (let k = 0; k < 2; k++) {
      cmd(S, ctx, 'use', 'st', line); play(S, ctx, s => !!s.player.at, null, S.tick + 300); assert.equal(ctx.map.stations[P.at].drink, d);
      if (D.recipe) {
        /* a touch of each, then the ratio set right by hand: this test is about the coaster, not the thumb */
        for (const st of recipeOf(CONFIG, D)) { cmd(S, ctx, 'pour', st.ing); step(S, ctx); cmd(S, ctx, 'stop'); P.parts.find(a => a[0] === st.ing)[1] = CONFIG.recipe.line * CONFIG.pour.full * st.r; }
        cmd(S, ctx, 'mix');
      }
      else { cmd(S, ctx, 'pour'); while (P.pouring && P.fill < CONFIG.pour.good + 0.03) step(S, ctx); cmd(S, ctx, 'stop'); }
      assert.equal(S.perfect, k + 1, d + ' was not perfect'); P.tray = [];
    }
    assert.deepEqual(S.coasters, ['d:' + d]); assert.deepEqual(S.newCoasters, ['d:' + d]);
    /* and nothing its checklist asks for is out of reach: a chapter there is, nights, an upgrade there is, a vibe under half */
    const u = D.unlock || {}; assert.ok((u.chapter || 1) <= last && (!u.built || CONFIG.economy.upgrades[u.built]) && Object.values(u.vibe || {}).every(v => v < 0.5), d + ' can never be unlocked');
  }
  /* a drink only a story choice opens is not held against a pub that chose otherwise */
  const rare = L.filter(c => c.rare); assert.ok(rare.length >= 1);
  assert.equal(coastersFor(CONFIG, [], {}).length, L.length - rare.length);
  for (const c of rare) { assert.equal(coastersFor(CONFIG, [], { [CONFIG.drinks[c.of].unlock.flag]: 1 }).length, L.length - rare.length + 1); assert.ok(coastersFor(CONFIG, [c.id], {}).some(x => x.id === c.id)); }
  /* every regular, at the heart they bring a friend, and no sooner */
  for (const who of IDS) for (const [pts, won] of [[at(R.friendAt) - visitMax(CONFIG) - 1, 0], [at(R.friendAt) - 1, 1], [TOP, 0]]) {
    const bar = newBar(CONFIG, 4); bar.regs = { [who]: pts }; if (pts === TOP) bar.coasters = ['r:' + who];
    const { ctx, S, p } = sit(bar, who); p.taken = true; p.plan = 1; S.player.tray = [{ d: p.want, q: 1, short: false, tm: 1, pf: 1 }]; cmd(S, ctx, 'use', 'p', p.id); play(S, ctx, s => !s.patrons.length, null, S.tick + 3000);
    assert.equal(S.newCoasters.filter(c => c === 'r:' + who).length, won, who + ' at ' + pts);
  }
});

test('COASTERS: running a big night wins its coaster, once', () => {
  for (const id of CONFIG.bigOrder) {
    const ev = CONFIG.events[id], bar = newBar(CONFIG, 6); bar.night = ev.day + 1 + 7 * CONFIG.bigOrder.indexOf(id); bar.booked = { [bar.night]: id };
    const a = runNights({ nights: 1, bar, check: true }); assert.equal(a.results[0].event, id); assert.ok(a.results[0].coasters.includes('n:' + id));
    const again = runNights({ nights: 1, bar: { ...bar, coasters: ['n:' + id] }, check: true }); assert.ok(!again.results[0].coasters.includes('n:' + id));
  }
});

test('TOMORROW: what the night card says is what the next night brings, over many pubs and whatever is done after close', () => {
  let bigs = 0, friends = 0, wets = 0, rents = 0, nears = 0, seen = 0;
  const rich = (seed) => { const b = newBar(CONFIG, seed); b.cash = 4000; b.night = 8 + (seed % 21); b.built = { tap3: 1, jukebox: 1, tv: 1, kitchen: 1, mixers: 1 }; b.hires = { server: 1 }; b.chap = { n: 2, nights: 1, cheers: 1, season: 0 }; Object.assign(b.layout, { stool5: 1, stool6: 1, wide: 1 });
    b.layout.items.push({ uid: 70, id: 'tvwall', wall: 'e', at: 4.25 }, { uid: 74, id: 'tvwall', wall: 'e', at: 5.5 }); let u = 80; for (const [x, y] of [[5, 3], [5, 6], [9, 3], [9, 6], [9, 9]]) b.layout.items.push({ uid: u++, id: 'table4', gx: x, gy: y, rot: 0 }); b.layout.nextUid = 99;
    b.regs = Object.fromEntries(IDS.map((id, i) => [id, (seed * 5 + i * 7) % (TOP + 1)])); return b; };
  for (let seed = 1; seed <= 60; seed++) {
    let bar = seed % 2 ? newBar(CONFIG, seed * 31) : rich(seed);
    for (let k = 0; k < (seed % 2 ? 3 : 2); k++) {
      const { ctx, S } = night(bar), bot = makeBot();
      play(S, ctx, s => s.phase === 'closed', bot);
      const T = JSON.parse(JSON.stringify(tomorrowOf(CONFIG, bar, S))); seen++;
      cmd(S, ctx, 'lockup');
      /* the most awkward things a player can do before morning: sell every TV and table, let the staff go, price out the door, try to book over it */
      if (seed % 4 === 0) { for (const it of S.layout.items.slice()) cmd(S, ctx, 'remove', it.uid); for (const h of Object.keys(S.hires)) cmd(S, ctx, 'fire', h); cmd(S, ctx, 'price', 'beer', 'dear'); for (const id in CONFIG.events) cmd(S, ctx, 'book', id); }
      if (S.card) cmd(S, ctx, 'pick', 1 % CONFIG.story.cards[S.card].choices.length);
      if (S.phase !== 'done') { if (seed % 4 === 0) cmd(S, ctx, 'end'); else play(S, ctx, s => s.done, bot, S.tick + 4000); }
      assert.ok(S.done);
      const next = endNight(S, ctx, bar).bar, N = night(next);
      assert.equal(T.night, next.night); assert.equal(T.day, CONFIG.week.days[dayOf(next.night)]);
      assert.equal(T.weather, weatherOf(CONFIG, N.S.no, N.S.seed), 'the weather');
      if (T.weather !== 'clear') wets++;
      assert.equal(T.rent, N.S.rent > 0); if (T.rent) rents++;
      if (T.big) { bigs++; assert.equal(N.S.event, T.big, 'seed ' + seed + ': ' + T.big + ' was promised and did not come'); assert.equal(N.S.booking, null); }
      else if (T.short) assert.ok(T.short.needs.length > 0);
      /* everyone the card named walks in, with the friend it said, and nobody it did not name */
      const who = new Map(), pals = new Set(), b2 = makeBot();
      while (N.S.phase !== 'closed' && N.S.tick < 40000) { b2(N.S, N.ctx); step(N.S, N.ctx); for (const p of N.S.patrons.concat(N.S.line)) { if (p.who) who.set(p.who, p.hearts); if (p.pal) pals.add(p.pal); } }
      assert.deepEqual([...who.keys()].sort(), T.due.map(d => d.id).sort(), 'seed ' + seed + ' night ' + next.night);
      const said = T.due.filter(d => d.friend).map(d => d.id).sort(); friends += said.length;
      assert.deepEqual([...pals].sort(), said, 'the friends, seed ' + seed + ' night ' + next.night);
      for (const d of T.due) if (d.near) { nears++; assert.equal(heartsOf(CONFIG, Math.min(TOP, next.regs[d.id] || 0) + visitMax(CONFIG)) > d.hearts, true); }
      bar = next;
    }
  }
  assert.ok(seen >= 150 && bigs >= 5 && friends > 20 && wets > 20 && rents >= 4 && nears > 50, [seen, bigs, friends, wets, rents, nears].join());
});

test('tomorrow is said in the words of the config, and an event it offers can be booked', () => {
  const bar = newBar(CONFIG, 41); bar.night = 8; bar.cash = 500; let u = 80; for (const y of [3, 6, 9]) bar.layout.items.push({ uid: u++, id: 'table2', gx: 5, gy: y, rot: 0 });
  const { ctx, S } = night(bar); play(S, ctx, s => s.phase === 'closed');
  const T = tomorrowOf(CONFIG, bar, S); assert.deepEqual(T.book, ['trivia']); assert.ok(CONFIG.week.says.some(s => s.text === T.crowd));
  cmd(S, ctx, 'lockup'); cmd(S, ctx, 'book', T.book[0]); assert.equal(S.booking, 'trivia');
});

test('the server plays the regulars too: a filed night with the usual in it gives the bar the page has', async () => {
  const db = memoryDb(), U = 'u1', seed = 77; let bar = newBar(CONFIG, seed), usuals = 0;
  await handle({ method: 'GET', sub: 'state', body: null, query: { seed: String(seed) }, uid: U }, db);
  for (let n = 1; n <= 6; n++) {
    const { ctx, S } = night(bar), bot = makeBot(); let busy = 0;
    while (S.phase !== 'closed' && S.tick < 40000) {
      /* a player who taps the usual when they see it, and follows the goal line the rest of the time */
      const p = !S.player.at && !S.player.task && !S.player.tray.length && S.phase === 'service' && S.patrons.find(q => usualUp(q) && q.seat >= 0 && ctx.seats[q.seat].kind === 'stool' && S.clean.pint > 0);
      if (busy) busy--; if (p && !busy) { command(S, 'then', 'u', p.id); usuals++; busy = 60; } else if (!busy || S.player.at) bot(S, ctx);
      step(S, ctx);
    }
    /* left part way and picked up again: the same night */
    if (n === 4) { const back = resume(bar, S.log, S.tick, CONFIG); assert.ok(back); assert.equal(midSum(back.S), midSum(S)); assert.deepEqual(back.S.regs, S.regs); assert.deepEqual(back.S.coasters, S.coasters); }
    cmd(S, ctx, 'lockup'); if (S.card) cmd(S, ctx, 'pick', 0); cmd(S, ctx, 'end');
    const end = endNight(S, ctx, bar), log = JSON.parse(JSON.stringify(S.log));
    const again = replay(bar, log, CONFIG); assert.ok(again && again.result.checksum === S.result.checksum);
    const r = await handle({ method: 'POST', sub: 'night', body: { no: n, v: CONFIG.version, checksum: end.result.checksum, log }, query: {}, uid: U }, db);
    assert.equal(r.status, 200, JSON.stringify(r.json)); assert.equal(r.json.match, true);
    assert.deepEqual(JSON.parse(JSON.stringify(r.json.bar)), JSON.parse(JSON.stringify(end.bar)));
    bar = end.bar;
  }
  assert.ok(usuals > 3, 'the usual was tapped ' + usuals + ' times'); assert.ok(Object.keys(bar.regs).length >= 6 && bar.coasters.length >= 3);
});

test('a claim holds the regulars and the coasters to what the nights played could have earned', () => {
  const b = newBar(CONFIG, 9); b.night = 3; b.regs = { earl: 6 }; b.coasters = ['d:lager']; assert.ok(claimable(b));
  assert.equal(claimable({ ...b, regs: { earl: TOP } }), null, 'five hearts after two nights');
  const full = { ...newBar(CONFIG, 9), night: 200, regs: Object.fromEntries(IDS.map(id => [id, TOP])), coasters: coasterList(CONFIG).map(c => c.id) };
  assert.ok(claimable(full)); assert.ok(JSON.stringify({ r: full.regs, c: full.coasters }).length < 1500, 'the regulars and coasters take too much of the save');
});

test('the light and the pictures never reach the sim: tomorrow and the icons are read by nobody in it', () => {
  const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8');
  assert.ok(!/tomorrow\.js|icons\.js/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')));
});
