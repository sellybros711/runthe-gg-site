/* The entertainment: one-night bookings, the house act, and what the dog is called. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../config.js';
import { cfgFor, newBar, startNight, makeCtx, step, command as queue, gamesChance, endNight, replay, upgradeBar, eventsFor, unlockInfo, actStay, actTip, actWage, actOff, actsFor, actPlace, cashNow, cleanName, NAME_MAX } from '../sim.js';
import { makeBot } from '../bot.js';
import { cleanLog } from '../../functions/_bar/api.js';

/* a command is taken on the next step, and only one that did something is logged */
const command = (S, ...c) => { const ctx = makeCtx({ layout: S.layout, built: S.built, hires: S.hires }, C), n = S.log.length; queue(S, ...c); step(S, S.ctxT || ctx); return S.log.length > n; };
const J = (x) => JSON.parse(JSON.stringify(x));
/* chapter two with a piano and a stage. Night 15 is a Monday, and none of these are big nights */
function pub(day, act, book) {
  const b = newBar(C, 5); b.night = 15 + day; b.cash = 2000; b.chap = { n: 2, nights: 0, cheers: 0, season: 0 }; b.hires = { server: 1 }; b.built = { tap3: 1, jukebox: 1 };
  b.layout.wide = 1; b.layout.items = [{ uid: 1, id: 'piano', spot: 'corner' }, { uid: 2, id: 'stage', gx: 10, gy: 2, rot: 0 }, { uid: 3, id: 'dog', gx: 8, gy: 9, rot: 0, fin: Object.keys(C.items.dog.styles)[0] }]; b.layout.nextUid = 4;
  b.act = act || null; if (book) b.booked = { [b.night]: book }; return b;
}
const otto = (o) => ({ id: 'otto', st: { talent: 8, charm: 8 }, wage: 50, days: [4, 5], n: 0, photo: 0, ...o });
function play(b, then) {
  const ctx = makeCtx(b, C), S = startNight(b, C), bot = makeBot(); let did = false; Object.defineProperty(S, 'ctxT', { value: ctx, enumerable: false });
  while (!S.done && S.tick < 40000) { if (S.phase === 'after' && !did) { did = true; if (then) then(S, ctx); } bot(S, ctx); step(S, ctx); }
  assert.ok(S.done, 'the night ended'); return { S, ctx, end: endNight(S, ctx, b), b };
}

test('the house act is paid only for the nights they play', () => {
  const on = startNight(pub(4, otto()), C), off = startNight(pub(1, otto()), C), none = startNight(pub(4), C);
  assert.equal(on.wages - none.wages, 50); assert.ok(on.show && on.show.house && on.show.id === 'otto');
  assert.equal(off.show, null); assert.equal(off.wages, startNight(pub(1), C).wages);
  assert.equal(actOff(C, otto(), on.layout, 1, null), 'day');
});

test('no piano, no pianist, and no wage', () => {
  const b = pub(4, otto()); b.layout.items = b.layout.items.filter(o => o.id !== 'piano');
  const S = startNight(b, C); assert.equal(S.show, null); assert.equal(S.wages, startNight(pub(4), C).wages);
});

test('a booked night is the house act\'s night off, unpaid, and a big night they play', () => {
  const plain = startNight(pub(4), C).wages;
  for (const ev of ['trivia', 'watch', 'karaoke', 'gloria', 'teddy']) {
    const S = startNight(pub(4, otto(), ev), C); assert.equal(S.event, ev); assert.equal(S.wages, plain, ev);
    if (C.events[ev].act) assert.deepEqual([S.show.id, S.show.house], [ev, 0]); else assert.equal(S.show, null);
  }
  let big = null; for (let n = 15; n < 140 && !big; n++) { const b = pub(0, otto({ days: [0, 1, 2, 3, 4, 5, 6] })); b.night = n; b.built.tv = 1; b.layout.items.push({ uid: 9, id: 'table4', gx: 5, gy: 8, rot: 0 }); const S = startNight(b, C); if (S.event && C.events[S.event].big) big = S; }
  assert.ok(big, 'a big night came'); assert.ok(big.show && big.show.house, 'and the house act played it');
});

test('what an act keeps in the room stays under the one cap with the games', () => {
  assert.ok(Math.abs(actStay(C, { talent: 1 }) - C.acts.stay[0]) < 1e-9 && Math.abs(actStay(C, { talent: 10 }) - C.acts.stay[1]) < 1e-9);
  const ctx = (items) => ({ cfg: C, layout: { items: items.map((id, i) => ({ uid: i, id })) } }), top = C.acts.stay[1];
  assert.equal(gamesChance(ctx([])), 0); assert.equal(gamesChance(ctx([]), top), top); assert.equal(gamesChance(ctx(['darts'].filter(id => C.games[id])), top) <= C.games.max, true);
  const all = Object.keys(C.games).filter(k => k !== 'max');
  /* on the old rules the games alone could fill the cap. Since the living bar they are played, not a chance of one more (the owner, 2026-12-29), and the act still counts under it */
  const was = (items) => ({ ...ctx(items), cfg: cfgFor(C, 1) }); assert.equal(gamesChance(was(all), top), C.games.max); assert.equal(gamesChance(was([...all, ...all]), top), C.games.max);
  assert.ok(gamesChance(ctx(all), top) > top && gamesChance(ctx(all), top) <= C.games.max);
});

test('charm adds to tips, and more on a busy day of the week', () => {
  const st = { talent: 8, charm: 8 }; assert.ok(actTip(C, st, 5) > actTip(C, st, 0)); assert.ok(actTip(C, { talent: 8, charm: 2 }, 5) < actTip(C, st, 5));
  assert.equal(startNight(pub(5, otto()), C).show.tip, actTip(C, st, 5)); assert.ok(actWage(C, st) > actWage(C, { talent: 2, charm: 2 }));
  assert.equal(C.acts.room.length, 7);
});

test('bookings need the piano and the stage, and money comes back if the place has gone', () => {
  const b = pub(1), info = (x) => unlockInfo(C, x.night, x.built, x.hires, x.layout, 2, x.chap, x.flags);
  const has = (x, id) => eventsFor(C, info(x), x.night).some(e => e.id === id && e.ok);
  assert.ok(has(b, 'gloria') && has(b, 'teddy'));
  const c = pub(1); c.layout.items = []; assert.ok(!has(c, 'gloria') && !has(c, 'teddy'));
  const d = pub(1, null, 'gloria'); d.layout.items = []; const S = startNight(d, C); assert.equal(S.event, null); assert.equal(S.show, null); assert.equal(S.bank, d.cash + C.events.gloria.cost);
});

test('the ad, June\'s list, the hire, the days, and the replay agrees with all of it', () => {
  let b = pub(0), r = play(b, (S) => {
    assert.ok(!command(S, 'act', 'hire', 0)); const cash = S.spent;
    assert.ok(command(S, 'act', 'ad', 'paper')); assert.equal(S.spent - cash, C.recruit.ads.paper.cost); assert.ok(!command(S, 'act', 'ad', 'paper'), 'one ad at a time');
    assert.ok(!command(S, 'advertise', 'barback', 'sign'), 'and one ad on the board');
  });
  assert.equal(replay(b, r.S.log, C).result.checksum, r.S.result.checksum);
  b = r.end.bar; const S0 = startNight(b, C); assert.ok(S0.actList.agent, 'June has a list'); const n = S0.actList.list.length; assert.ok(n > 0); for (const a of S0.actList.list) assert.ok(C.acts.who[a.id] && a.wage === actWage(C, a.st));
  r = play(b, (S) => {
    assert.ok(command(S, 'act', 'hire', 0)); assert.deepEqual(S.act.days, C.acts.days); assert.equal(S.actList, null);
    assert.ok(command(S, 'act', 'days', 2, 1)); assert.ok(!command(S, 'act', 'days', 2, 1)); assert.ok(command(S, 'act', 'days', 5, 0)); assert.ok(!command(S, 'act', 'days', 9, 1)); assert.deepEqual(S.act.days, [2, 4]);
  });
  const again = replay(b, r.S.log, C); assert.equal(again.result.checksum, r.S.result.checksum); assert.deepEqual(again.S.act, r.S.act);
  b = r.end.bar; const w = startNight(b, C); assert.ok(w.show && w.show.house, 'Wednesday is ticked'); const p = play(b); assert.equal(p.end.bar.act.n, 1); assert.equal(replay(b, p.S.log, C).result.checksum, p.S.result.checksum); assert.equal(p.S.result.show.wage, b.act.wage);
  const q = play(p.end.bar, (S) => { assert.ok(command(S, 'act', 'fire')); assert.equal(S.act, null); }); assert.equal(q.end.bar.act, null);
});

test('hired in the morning, on one of their days, they play that night', () => {
  const b = pub(4); b.actList = { ad: 'paper', list: actsFor(C, 5, 'paper', 0, b.layout, null) }; const S = startNight(b, C), was = S.wages;
  assert.ok(command(S, 'act', 'hire', 0)); assert.ok(S.show && S.show.house); assert.equal(S.wages, was + S.act.wage);
});

test('an ad brings only acts there is a place for, and nobody twice', () => {
  const b = pub(0); for (let k = 0; k < 40; k++) { const l = actsFor(C, 9, 'agency', k, b.layout, null); assert.equal(new Set(l.map(a => a.id)).size, l.length); }
  b.layout.items = [b.layout.items[0]]; for (let k = 0; k < 20; k++) for (const a of actsFor(C, 9, 'agency', k, b.layout, null)) assert.equal(C.acts.who[a.id].kind, 'piano');
});

test('the house act is no hand behind the bar and does not count as a hire', () => {
  const b = pub(4, otto()), i = (x) => unlockInfo(C, x.night, x.built, x.hires, x.layout, 2, x.chap, x.flags).hires; assert.equal(i(b), i(pub(4))); assert.ok(!C.hires.act);
});

test('enough nights in, their photo goes on the wall, once, and waits when the wall is full', () => {
  const b = pub(4, otto({ n: C.acts.photoAt - 1 })), r = play(b), f = r.end.bar.layout.items.filter(o => o.id === 'frame');
  assert.equal(f.length, 1); assert.equal(f[0].fin, 'otto'); assert.equal(r.S.result.show.photo, 1); assert.equal(r.end.bar.act.photo, 1);
  const n = r.end.bar; n.act.days = [0, 1, 2, 3, 4, 5, 6]; assert.equal(play(n).end.bar.layout.items.filter(o => o.id === 'frame').length, 1);
  const full = pub(4, otto({ n: C.acts.photoAt })); full.layout.items.push({ uid: 50, id: 'frame', wall: 'x', at: -1 }); full.layout.items.pop();
  const ctx = makeCtx(full, C); let u = 60; for (const w of ctx.map.wallSlots) full.layout.items.push({ uid: u++, id: 'plant2' in C.items ? 'plant2' : 'poster', wall: w.wall, at: w.at });
  const kept = play(full); assert.equal(kept.end.bar.layout.items.filter(o => o.id === 'frame').length, 0); assert.equal(kept.end.bar.act.photo, 0, 'it waits');
});

test('nobody can buy the photo or change who is in it', () => {
  play(pub(4, otto({ n: 9 })), (S) => { const f = S.layout.items.find(o => o.id === 'frame'); assert.ok(f); assert.ok(!command(S, 'hang', 'frame', f.wall, f.at)); assert.ok(!command(S, 'restyle', f.uid, 'teddy')); });
});

test('the dog\'s name is cleaned as the pub\'s name is, and goes with it', () => {
  assert.equal(cleanName('  Bi<b>scuit   \u2603 the "Great" & long name '), 'Bibscuit the Great'.slice(0, NAME_MAX).trim());
  const b = pub(0), r = play(b, (S) => {
    assert.ok(command(S, 'petname', 3, '<Biscuit>')); assert.equal(S.layout.items.find(o => o.uid === 3).called, 'Biscuit'); assert.ok(!command(S, 'petname', 3, 'Biscuit')); assert.ok(!command(S, 'petname', 1, 'Joe'), 'a piano has no name');
    assert.ok(command(S, 'stow', 3)); const at = [[8, 9], [7, 9], [9, 9], [6, 8]]; assert.ok(at.some(([x, y]) => command(S, 'place', 'dog', x, y, 0))); assert.equal(S.layout.items.find(o => o.id === 'dog').called, 'Biscuit');
  });
  assert.equal(replay(b, r.S.log, C).result.checksum, r.S.result.checksum); assert.equal(r.end.bar.layout.items.find(o => o.id === 'dog').called, 'Biscuit');
});

test('an older pub loads with no act and no name, and an act this page cannot read is no act', () => {
  const b = pub(0); for (const k of ['act', 'actOut', 'actList']) delete b[k]; const u = upgradeBar(J(b), C); assert.equal(u.act, null); assert.equal(u.actOut, null); startNight(u, C);
  for (const bad of [{ id: 'nobody', st: {} }, 'x', { id: 'otto' }, 7]) assert.equal(upgradeBar({ ...J(b), act: bad }, C).act, null);
  const odd = upgradeBar({ ...J(b), act: { id: 'otto', st: { talent: 99 }, days: [1, 9, 'x'] } }, C).act; assert.deepEqual([odd.st.talent, odd.st.charm, odd.days], [10, C.recruit.mid, [1]]);
});

test('the server takes a log with every new command in it, and plays the same night', () => {
  const b = pub(0); b.built.tv = 1; const r = play(b, (S) => { assert.ok(command(S, 'book', 'gloria')); assert.ok(command(S, 'petname', 3, 'Biscuit')); assert.ok(command(S, 'act', 'ad', 'sign')); });
  const sent = cleanLog(J(r.S.log)); assert.ok(sent, 'the log is one the server reads'); for (const c of ['book', 'petname', 'act']) assert.ok(sent.some(l => l[1] === c), c);
  assert.equal(replay(b, sent, C).result.checksum, r.S.result.checksum); assert.equal(r.end.bar.booked[r.end.bar.night], 'gloria');
});

test('a photo can be put away and hung again for nothing, and it is kept when the act goes', () => {
  const b = pub(4, otto({ n: C.acts.photoAt - 1 })), b2 = play(b).end.bar, f = b2.layout.items.find(o => o.id === 'frame'); assert.ok(f);
  const r = play(b2, (S) => {
    const cash = S.spent; assert.ok(command(S, 'stow', f.uid)); assert.ok(!S.layout.items.some(o => o.id === 'frame')); assert.deepEqual(S.layout.away.filter(o => o.id === 'frame'), [{ id: 'frame', fin: 'otto' }]);
    assert.ok(!command(S, 'hang', 'frame', f.wall, f.at, 'teddy'), 'nobody else\'s photo is there'); assert.ok(command(S, 'hang', 'clock', f.wall, f.at), 'its place on the wall is free'); assert.ok(!command(S, 'hang', 'frame', f.wall, f.at, 'otto'), 'and taken now');
    const map = makeCtx({ layout: S.layout, built: S.built, hires: S.hires }, C).map, w = map.wallSlots.find(w => !(w.wall === f.wall && w.at === f.at) && !S.layout.items.some(o => o.wall === w.wall && Math.abs(o.at - w.at) < 0.1));
    assert.ok(command(S, 'act', 'fire')); assert.equal(S.act, null); assert.equal(S.layout.away.filter(o => o.id === 'frame').length, 1, 'the act has gone and the photo has not');
    const paid = S.spent; assert.ok(command(S, 'hang', 'frame', w.wall, w.at, 'otto')); assert.equal(S.spent, paid); assert.equal(S.layout.items.find(o => o.id === 'frame').fin, 'otto'); assert.ok(!S.layout.away.some(o => o.id === 'frame')); assert.ok(cash <= paid);
    assert.ok(!command(S, 'hang', 'frame', f.wall, f.at, 'otto'), 'there is one of it'); assert.ok(command(S, 'stow', S.layout.items.find(o => o.id === 'frame').uid));
  });
  assert.equal(replay(b2, r.S.log, C).result.checksum, r.S.result.checksum); const kept = upgradeBar(J(r.end.bar), C); assert.deepEqual(kept.layout.away.filter(o => o.id === 'frame'), [{ id: 'frame', fin: 'otto' }]);
  /* hired again: the photo is theirs already, so there is never a second */
  kept.act = null; kept.actList = { ad: 'paper', list: [{ id: 'otto', st: { talent: 5, charm: 5 }, fee: 10, wage: 30 }] }; kept.cash = 500;
  const again = play(kept, (S) => { assert.ok(command(S, 'act', 'hire', 0)); assert.equal(S.act.photo, 1); }); again.end.bar.act.n = C.acts.photoAt + 2; again.end.bar.act.photo = 0; again.end.bar.act.days = [0, 1, 2, 3, 4, 5, 6];
  const last = play(again.end.bar); assert.equal(last.end.bar.layout.items.concat(last.end.bar.layout.away).filter(o => o.id === 'frame').length, 1); assert.equal(last.S.result.show ? last.S.result.show.photo : 0, 0);
});

test('two photos put away are told apart by who is in them', () => {
  const b = pub(4); b.layout.away = [{ id: 'frame', fin: 'otto' }, { id: 'frame', fin: 'teddy' }];
  play(b, (S) => { const w = makeCtx({ layout: S.layout, built: S.built, hires: S.hires }, C).map.wallSlots[0]; assert.ok(command(S, 'hang', 'frame', w.wall, w.at, 'teddy')); assert.deepEqual(S.layout.away, [{ id: 'frame', fin: 'otto' }]); assert.equal(S.layout.items.find(o => o.id === 'frame').fin, 'teddy'); });
});

/* ---------------------------------------------------------------- the DJ, the comic and the band (the owner: "Let's do all of them, more acts first") */
const NEW = ['halfpast', 'nora', 'wetcoats'];
/* chapter three with a wall out, a stage and `n` tables for four: six stools and four seats each. The same Monday */
function big(day, act, book, n = 5) {
  const b = pub(day, act, book); b.chap = { n: 3, nights: 0, cheers: 0, season: 0 }; b.layout.stool5 = b.layout.stool6 = 1; b.layout.items = b.layout.items.filter(o => o.id !== 'dog');
  [[5, 2], [5, 5], [5, 8], [8, 5], [8, 8]].slice(0, n).forEach(([x, y], i) => b.layout.items.push({ uid: 10 + i, id: 'table4', gx: x, gy: y, rot: 0 })); b.layout.nextUid = 30; return b;
}
const infoOf = (x) => unlockInfo(C, x.night, x.built, x.hires, x.layout, x.chap.n, x.chap, x.flags);
const can = (x, id) => eventsFor(C, infoOf(x), x.night).some(e => e.id === id && e.ok), why = (x, id) => eventsFor(C, infoOf(x), x.night).find(e => e.id === id).why;

test('each of the three opens on its own terms, and the row says which one is missing', () => {
  for (const id of NEW) assert.ok(can(big(1), id), id);
  const two = big(1); two.chap.n = 2; assert.ok(can(two, 'halfpast')); assert.match(why(two, 'nora'), /chapter 3/); assert.match(why(two, 'wetcoats'), /chapter 3/);
  const bare = big(1); bare.layout.items = bare.layout.items.filter(o => o.id !== 'stage'); for (const id of NEW) assert.match(why(bare, id), /stage/, id);
  const small = big(1, null, null, 4), seats = infoOf(small).seats; assert.ok(seats < C.events.wetcoats.unlock.seats); assert.ok(can(small, 'nora')); assert.match(why(small, 'wetcoats'), new RegExp(C.events.wetcoats.unlock.seats + ' seats \\(you have ' + seats + '\\)'));
  /* the booking and the house act ask for the same things */
  for (const id of NEW) { const k = C.acts.kinds[C.acts.who[id].kind], u = C.events[id].unlock; assert.equal(k.place, 'stage'); assert.equal(u.stage, 1); assert.equal(u.seats, k.seats); assert.equal(u.chapter, k.chapter || C.acts.job.chapter); assert.ok(C.acts.booked[id]); assert.equal(C.items.frame.styles[id], C.acts.who[id].name); }
});

test('each of the three is booked, plays the next night, and the server plays the same nights', () => {
  for (const id of NEW) {
    const b = big(0), r = play(b, (S) => { const cash = cashNow(S); assert.ok(command(S, 'book', id), id); assert.equal(cash - cashNow(S), C.events[id].cost); });
    const sent = cleanLog(J(r.S.log)); assert.ok(sent.some(l => l[1] === 'book' && l[2] === id)); assert.equal(replay(b, sent, C).result.checksum, r.S.result.checksum, id);
    const n = r.end.bar; assert.equal(n.booked[n.night], id); const p = play(n); assert.deepEqual([p.S.result.show.id, p.S.result.show.house], [id, 0]); assert.ok(p.S.result.show.tips > 0); assert.equal(replay(n, cleanLog(J(p.S.log)), C).result.checksum, p.S.result.checksum, id);
  }
});

test('the story chapter is what opens an act, and a pub short of it is refused', () => {
  const b = big(0); b.chap.n = 2; play(b, (S) => { for (const id of ['nora', 'wetcoats']) assert.ok(!command(S, 'book', id), id); assert.ok(command(S, 'book', 'halfpast')); });
  play(big(0, null, null, 4), (S) => { const cash = cashNow(S); assert.ok(!command(S, 'book', 'wetcoats')); assert.equal(cashNow(S), cash); });
});

test('a band booked for a room that has lost its seats is off, and the money comes back', () => {
  const b = big(1, null, 'wetcoats', 4), S = startNight(b, C); assert.equal(S.event, null); assert.equal(S.show, null); assert.equal(S.bank, b.cash + C.events.wetcoats.cost);
  const ok = startNight(big(1, null, 'wetcoats'), C); assert.equal(ok.show.id, 'wetcoats');
});

test('an ad brings the three only to a pub they can play', () => {
  const seen = (b, ch) => { const all = new Set(); for (let k = 0; k < 60; k++) for (const a of actsFor(C, 9, 'agency', k, b.layout, null, ch)) { all.add(a.id); assert.equal(a.wage, actWage(C, a.st, C.acts.who[a.id].kind)); } return NEW.filter(id => all.has(id)); };
  assert.deepEqual(seen(big(0), 3), NEW); assert.deepEqual(seen(big(0), 2), ['halfpast']); assert.deepEqual(seen(big(0, null, null, 4), 3), ['halfpast', 'nora']);
  const none = big(0); none.layout.items = none.layout.items.filter(o => o.id !== 'stage'); assert.deepEqual(seen(none, 3), []);
});

test('the three as a house act: hired off the list, paid by the size of the act, no show without the seats, and a photo of each', () => {
  for (const id of NEW) {
    const kind = C.acts.who[id].kind, st = { talent: 7, charm: 7 }, wage = actWage(C, st, kind); assert.ok(wage > actWage(C, st), id + ' asks no more than a piano'); assert.ok(wage < C.events[id].cost, id + ' costs less than a booking');
    const b = big(3); b.actList = { ad: 'paper', list: [{ id, st, fee: 60, wage }] };
    const h = play(b, (S) => { assert.ok(command(S, 'act', 'hire', 0)); assert.equal(S.act.id, id); }); assert.equal(replay(b, cleanLog(J(h.S.log)), C).result.checksum, h.S.result.checksum);
    const n = h.end.bar; n.act.n = C.acts.photoAt - 1; const p = play(n); assert.equal(p.S.result.show.id, id); assert.equal(p.S.result.show.wage, wage); assert.equal(p.S.result.show.photo, 1); assert.equal(p.end.bar.layout.items.find(o => o.id === 'frame').fin, id);
    assert.equal(replay(n, cleanLog(J(p.S.log)), C).result.checksum, p.S.result.checksum);
  }
  const act = { id: 'wetcoats', st: { talent: 7, charm: 7 }, wage: 100, days: [4], n: 0, photo: 0 }, small = big(4, act, null, 4), S = startNight(small, C); assert.equal(actPlace(C, small.layout, 'band'), false); assert.equal(actOff(C, act, small.layout, 4, null), 'place'); assert.equal(S.show, null); assert.equal(S.wages, startNight(big(4, null, null, 4), C).wages);
});

test('the bigger the act the more it moves, and a weekend beats a weekday for every one of them', () => {
  const st = { talent: 8, charm: 8 }, t = (k, d) => actTip(C, st, d, k); for (const k in C.acts.kinds) assert.ok(t(k, 5) > t(k, 0), k);
  assert.ok(t('band', 5) > t('dj', 5) && t('dj', 5) > t('guitar', 5)); assert.ok(t('band', 5) > t('comic', 5)); assert.ok(t('comic', 0) / t('comic', 5) > t('dj', 0) / t('dj', 5), 'a DJ is for the weekend'); assert.equal(t('piano', 3), actTip(C, st, 3));
  const cost = (id) => C.events[id].cost; for (const id in C.events) if (C.events[id].act && id !== 'wetcoats') assert.ok(cost('wetcoats') > cost(id));
});

test('a page from before an act skips it: booked, on the payroll, on June\'s list and in a frame', () => {
  const old = { ...C, events: { ...C.events }, acts: { ...C.acts, who: { ...C.acts.who }, kinds: { ...C.acts.kinds } } }; for (const id of NEW) { delete old.events[id]; delete old.acts.who[id]; } for (const k of ['dj', 'comic', 'band']) delete old.acts.kinds[k];
  const b = big(4, { id: 'nora', st: { talent: 7, charm: 7 }, wage: 70, days: [4], n: 3, photo: 1 }, 'wetcoats'); b.layout.items.push({ uid: 25, id: 'frame', wall: 'b', at: 6.5, fin: 'nora' });
  b.actList = { ad: 'paper', list: [{ id: 'halfpast', st: { talent: 5, charm: 5 }, fee: 20, wage: 40 }, { id: 'otto', st: { talent: 5, charm: 5 }, fee: 20, wage: 30 }] };
  const u = upgradeBar(J(b), old), ctx = makeCtx(u, old), S = startNight(u, old), bot = makeBot(); assert.equal(S.event, null); assert.equal(S.show, null); assert.equal(S.act, null);
  const send = (...c) => { const n = S.log.length; queue(S, ...c); step(S, ctx); return S.log.length > n; };
  assert.ok(!send('act', 'hire', 0), 'nobody it does not know is hired'); assert.equal(S.actList.list.length, 2, 'and the list keeps its order'); assert.ok(send('act', 'hire', 1)); assert.equal(S.act.id, 'otto');
  while (!S.done && S.tick < 40000) { bot(S, ctx); step(S, ctx); } assert.ok(S.done); assert.equal(endNight(S, ctx, u).bar.layout.items.find(o => o.uid === 25).fin, 'nora', 'the photo is kept');
});
