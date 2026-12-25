/* THE NEXT STEP (sim.js nextStep): one thing to do next toward the chapter. It must name something real, in a sane
   order, and every step it hands the auto-player must be one the game accepts. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { MAP, buildMap, seatsOf } from '../map.js';
import { newBar, upgradeBar, startNight, step, makeCtx, command, goalOf, nextStep, cashNow, nextChapter, chapNow, needsOf, unlockInfo } from '../sim.js';
import { makeBot } from '../bot.js';

function afterHours(bar) {
  const ctx = makeCtx(bar, CONFIG, MAP), S = startNight(bar, CONFIG, MAP), bot = makeBot();
  for (let i = 0; i < 40000 && S.phase !== 'closed'; i++) { bot(S, ctx); step(S, ctx); }
  command(S, 'lockup'); step(S, ctx);
  if (S.card && S.picked === null) { command(S, 'pick', 0); step(S, ctx); }
  return { ctx, S };
}
/* buy the step the way the auto-player does: one command, or two for a hire (the ad, then the pick) */
function take(S, ctx, st) {
  if (st.act === 'expand') command(S, 'expand', st.id);
  else if (st.act === 'place') command(S, 'place', st.id, st.gx, st.gy, 0);
  else if (st.act === 'hang') command(S, 'hang', st.id, st.wall, st.at);
  else if (st.act === 'level') command(S, 'level', st.id);
  else if (st.act === 'glasses') command(S, 'glasses', st.id);
  else if (st.act === 'pad') { S.built[st.id] = 1; S.spent += st.cost; }   // a pad is walked to: here it is simply paid for
  else if (st.act === 'hire') { if (st.pick >= 0) command(S, 'hire', st.id, st.pick); else command(S, 'advertise', st.id, st.ad); }
  step(S, ctx);
  /* the agent brings the list in the morning: here the morning is now, and the list is read after hours */
  if (S.adOut) { S.applicants = S.adOut; S.adOut = null; }
}

test('a new pub is pointed at a stool first, and told what it has when it cannot pay', () => {
  const bar = newBar(CONFIG, 4); bar.cash = 2000;
  const { S } = afterHours(bar);
  const st = nextStep(S, CONFIG);
  assert.equal(st.id, 'stool5'); assert.equal(st.act, 'expand'); assert.ok(st.afford);
  assert.ok(st.text.includes('$' + CONFIG.expand.stool5.cost), 'the step does not show the price the game charges');
  const poor = newBar(CONFIG, 4); poor.cash = -2000;
  const P = afterHours(poor).S, ps = nextStep(P, CONFIG);
  assert.ok(!ps.afford && ps.text.includes('You have $' + cashNow(P) + '.'), 'a step that cannot be paid for does not say what you have: ' + ps.text);
});

/* the after hours tabs are the way into the shop: a step ends by naming the one it is bought in, in words play.js can set on their own line */
const TAB = { pad: 'Build', expand: 'Build', glasses: 'Staff', hire: 'Staff', place: 'Furnish', hang: 'Furnish', level: 'Levels' };
const names = (st) => { const m = /(?:It is in|They are in|Go to) (\w+)\.$/.exec(st.text); return m && m[1] === TAB[st.act]; };

test('every step is one the game accepts, and following them meets what the chapters ask of money', () => {
  const bar = newBar(CONFIG, 6); bar.cash = 60000;
  const { ctx, S } = afterHours(bar);
  const seen = [];
  for (let i = 0; i < 80; i++) {
    const st = nextStep(S, CONFIG);
    if (st.act === 'end' || st.kind === 'level') break;
    assert.ok(st.afford, 'with the cash to hand a step was not affordable: ' + st.text);
    assert.ok(names(st), 'a step does not name the tab it is bought in: ' + st.text);
    const before = JSON.stringify([S.built, S.hires, S.layout, S.applicants, S.spent]);
    take(S, ctx, st);
    assert.notEqual(JSON.stringify([S.built, S.hires, S.layout, S.applicants, S.spent]), before, 'the game refused the step: ' + st.text);
    seen.push(st.kind + ':' + st.id);
  }
  const u = nextChapter(CONFIG, chapNow(S)).unlock, info = unlockInfo(CONFIG, S.no, S.built, S.hires, S.layout, S.chapter, chapNow(S), S.flags);
  const left = needsOf(CONFIG, u, info).filter(n => !n.ok).map(n => n.label);
  assert.ok(left.every(l => /nights|cheers/.test(l)), 'the steps ran out with something still to buy: ' + left.join(', ') + ' after ' + seen.join(' '));
  { const st = nextStep(S, CONFIG); assert.ok(st.act === 'end' || names(st), 'spare cash does not say where levels are: ' + st.text); }
  assert.ok(/more (night|cheer)/.test(nextStep({ ...S, bank: S.bank - 1e6 }, CONFIG).text), 'with nothing left to buy the step does not count the nights and cheers');
});

test('staff come before more seats once someone can be hired, and the lines are short and plain', () => {
  const bar = newBar(CONFIG, 7); bar.cash = 60000;
  bar.built = { tap3: 1, jukebox: 1, tv: 1 }; bar.chap = { n: 2, nights: 0, cheers: 0, season: 0 };
  Object.assign(bar.layout, { stool5: 1, stool6: 1 });
  bar.layout.items.push({ uid: 50, id: 'table4', gx: 4, gy: 3, rot: 0 }, { uid: 51, id: 'table4', gx: 4, gy: 6, rot: 0 }); bar.layout.nextUid = 60;
  const { ctx, S } = afterHours(upgradeBar(bar, CONFIG));
  let st = nextStep(S, CONFIG);
  for (let i = 0; i < 12 && (st.kind === 'build' || st.kind === 'glasses' || st.id === 'barExt'); i++) { take(S, ctx, st); st = nextStep(S, CONFIG); }
  assert.equal(st.kind, 'hire', 'with two tables and a server to hire, the step was ' + st.text);
  for (let i = 0; i < 60 && st.act !== 'end'; i++) {
    assert.ok(st.text.length <= 90, 'a step too long for the goal line: ' + st.text);
    assert.ok(!st.text.includes(String.fromCharCode(8211)) && !st.text.includes(String.fromCharCode(8212)) && st.line && /^[A-Z]/.test(st.line), 'a step line is not plain: ' + st.line);
    if (st.kind === 'level') break;
    take(S, ctx, st); st = nextStep(S, CONFIG);
  }
});

test('the goal line after hours is the next step, and the auto-player can act on it', () => {
  const bar = newBar(CONFIG, 9); bar.cash = 3000;
  const { ctx, S } = afterHours(bar);
  const g = goalOf(S, ctx), st = nextStep(S, CONFIG);
  assert.equal(g.text, st.text); assert.equal(g.act, 'expand');
  const bot = makeBot(); let n = 0;
  for (let i = 0; i < 4000 && !S.done; i++) { bot(S, ctx); step(S, ctx); n++; }
  assert.ok(S.done, 'the auto-player never opened tomorrow');
  assert.ok(S.layout.stool5 && S.layout.stool6, 'the auto-player did not buy the stools the goal line named');
  assert.ok(seatsOf(buildMap(S.layout), S.layout, CONFIG.items).length >= 6);
});

import { goalOfNight, handsOf, rackSize } from '../sim.js';
test('the goal follows your staff: seats nobody can serve do not raise it, and a pair of hands does', () => {
  const g = CONFIG.economy.goal, late = 60;
  assert.equal(handsOf(CONFIG, {}), 1); assert.equal(handsOf(CONFIG, { server: 1, security: 1, cook: 1, barback: 1 }), 2); assert.equal(handsOf(CONFIG, { server: 1, server2: 1, bartender: 2 }), 4);
  /* alone, twenty seats ask what six do */
  assert.equal(goalOfNight(CONFIG, late, 20, 1), goalOfNight(CONFIG, late, g.perHand, 1));
  assert.ok(goalOfNight(CONFIG, late, 20, 2) > goalOfNight(CONFIG, late, 20, 1), 'a server did not raise the goal of a room with tables');
  assert.equal(goalOfNight(CONFIG, late, 6, 3), goalOfNight(CONFIG, late, 6, 1), 'staff raised the goal of a room with no more seats');
  assert.ok(goalOfNight(CONFIG, late, 200, 20) <= Math.round(g.max * g.seatCap));
  /* the night uses it */
  const bar = newBar(CONFIG, 3); bar.night = late;
  bar.layout.items.push({ uid: 60, id: 'table4', gx: 5, gy: 4, rot: 0 }, { uid: 61, id: 'table4', gx: 5, gy: 8, rot: 0 }, { uid: 62, id: 'table4', gx: 7, gy: 4, rot: 0 });
  const alone = startNight(upgradeBar(bar, CONFIG), CONFIG, MAP).goal, staffed = startNight(upgradeBar({ ...bar, hires: { server: 1 } }, CONFIG), CONFIG, MAP).goal;
  assert.ok(staffed > alone, 'the night goal ignored the server: ' + alone + ' and ' + staffed);
});

test('the next step buys glasses for a room that outgrew its rack, and puts someone who pours first', () => {
  const bar = newBar(CONFIG, 7); bar.cash = 60000;
  bar.built = { tap3: 1, jukebox: 1, tv: 1 }; bar.chap = { n: 2, nights: 0, cheers: 0, season: 0 };
  Object.assign(bar.layout, { stool5: 1, stool6: 1 });
  [[4, 3], [4, 6], [4, 9], [6, 4]].forEach((p, i) => bar.layout.items.push({ uid: 50 + i, id: 'table4', gx: p[0], gy: p[1], rot: 0 })); bar.layout.nextUid = 60;
  const { ctx, S } = afterHours(upgradeBar(bar, CONFIG));
  let st = nextStep(S, CONFIG);
  for (let i = 0; i < 20 && (st.kind === 'build' || st.id === 'barExt'); i++) { take(S, ctx, st); st = nextStep(S, CONFIG); }
  assert.equal(st.kind, 'glasses'); assert.equal(st.id, 'pint');
  assert.ok(st.text.includes('$' + CONFIG.glasses.racks.pint.cost));
  const before = rackSize(CONFIG, S.built, 'pint', S.glassBuy);
  take(S, ctx, st);
  assert.equal(rackSize(CONFIG, S.built, 'pint', S.glassBuy), before + CONFIG.glasses.buy.n);
  for (let i = 0; i < 20 && st.kind !== 'hire'; i++) { take(S, ctx, st); st = nextStep(S, CONFIG); }
  assert.equal(st.kind, 'hire'); assert.equal(st.id, 'server', 'the first hire was not someone who pours: ' + st.id);
});
