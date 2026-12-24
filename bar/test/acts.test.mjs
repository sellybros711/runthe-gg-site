/* The entertainment: one-night bookings, the house act, and what the dog is called. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG as C } from '../config.js';
import { newBar, startNight, makeCtx, step, command as queue, gamesChance, endNight, replay, upgradeBar, eventsFor, unlockInfo, actStay, actTip, actWage, actOff, actsFor, cleanName, NAME_MAX } from '../sim.js';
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
  const all = Object.keys(C.games).filter(k => k !== 'max'); assert.equal(gamesChance(ctx(all), top), C.games.max); assert.equal(gamesChance(ctx([...all, ...all]), top), C.games.max);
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
