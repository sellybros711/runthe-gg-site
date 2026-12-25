/* The town's side of the story (story.js): a headline every day, and a scene only on a milestone. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse, startShift, step, endShift, makeCtx, castOf } from '../sim.js';
import { makeBot } from '../bot.js';
import { paperOf, beatsOf } from '../story.js';

/* the two dashes the site never shows, built from their code points */
const DASH = [String.fromCharCode(8211), String.fromCharCode(8212)];

function day(c) {
  const ctx = makeCtx(c, CONFIG, MAP), S = startShift(c, CONFIG, MAP), bot = makeBot();
  while (!S.done) { bot(S, ctx); step(S, ctx); }
  return endShift(S, ctx, c);
}

test('every day has a headline, and a scene comes only on a milestone', () => {
  let c = newCourse(CONFIG, MAP, 5), scenes = 0;
  for (let d = 1; d <= 30; d++) {
    const end = day(c), p = paperOf(c, end.course, end.result, CONFIG, castOf), b = beatsOf(c, end.course, end.result, CONFIG);
    assert.ok(p.head && p.sub.includes(end.result.rounds + ' round'), 'day ' + d);
    for (const t of [p.head, p.sub].concat(...b.map(x => x.lines))) assert.ok(!DASH.some(ch => t.includes(ch)) && !/undefined|NaN/.test(t), t);
    if (d === 1) assert.ok(b.some(x => x.who === 'Walt'), 'Walt hands you the keys on day 1');
    if (d === 10) assert.ok(b.some(x => x.lines[0].startsWith('10 days')));
    assert.ok(b.length <= 3, b.length + ' scenes on day ' + d);
    scenes += b.length;
    c = end.course;
  }
  /* the first month is the busiest for milestones: about two days in three have one. Seeds 1, 2, 5 and 6 count 21 or 22, each a building, a hole, a star or a tier */
  assert.ok(scenes >= 3 && scenes <= 24, scenes + ' scenes in 30 days');
});

test('going Public and a new hole are the paper\'s lead, with the mayor on hand', () => {
  const before = newCourse(CONFIG, MAP, 5), after = JSON.parse(JSON.stringify(before));
  after.tier = 'public';
  const r = { no: 40, rounds: 9, stars0: 3.2, stars: 3.3, low: 20, cash: 900, goal: 800, goalMet: true, walkOffs: 0, opened: [], regs: [] };
  assert.equal(paperOf(before, after, r, CONFIG, castOf).head, 'Local course goes ' + CONFIG.economy.tiers.public.name);
  assert.ok(beatsOf(before, after, r, CONFIG).some(b => b.who === 'Mayor Dee'));
  const h = Object.assign({}, r, { opened: [7] });
  assert.equal(paperOf(before, before, h, CONFIG, castOf).head, 'Hole 7 opens tomorrow');
});

test('a shared card prints a course name only if it is clean, by the site\'s own list', async () => {
  const { nameOk } = await import('../share.js');
  assert.equal(nameOk('Maple Hills'), true);
  assert.equal(nameOk('Sh1t Creek'), false, 'leetspeak folds');
  assert.equal(nameOk('f u c k links'), false, 'spacing folds');
});

test('the gate sign in a shared picture never shows a blocked name: capture gets the clean words, or none', async () => {
  const { signFor } = await import('../share.js');
  assert.equal(signFor('Maple Hills'), 'Maple Hills');
  assert.equal(signFor('Sh1t Creek'), '', 'a blocked name: the sign shows the chapter instead');
  assert.equal(signFor(''), '');
  const main = fs.readFileSync(new URL('../main.js', import.meta.url), 'utf8');
  assert.match(main, /R\.capture\(S, ctx, m\.signFor\(S\.brand\.name\)\)/, 'the share card captures with signFor');
});
