/* Run The Pub: what the floor and the Staff page say about bartender's choice and crew careers.      node --test bar/test/choice.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../config.js';
import { newBar, startNight, makeCtx, command, step, careerOf, payOf } from '../sim.js';
import { plugLab } from '../sim.js';
import * as LAB from '../lab.js';
import { needs, owedOf } from '../touch.js';

plugLab(LAB);
const D = (i, b, t, r, l) => ({ id: 'h' + i, nm: 'Glass ' + i, k: 'c', ...(l ? { l } : {}), b, t, i: r, g: 'tall', r: 'lemon', a: 'taste', x: [60, 50, 40, 60], w: 1, sold: 0, pf: 0, c: [6, 6, 6, 5], at: 2 });
const pub = () => ({ ...newBar(CONFIG, 91), night: 9, cash: 500, rep: 4, all: 1, built: { tap3: 1, mixers: 1 }, layout: { ...newBar(CONFIG, 91).layout, house: { mix0: 'h1' } }, lab: { n: 2, d: [D(1, 'vodka', 'bright', [['vodka', 3], ['lemon', 1], ['soda', 3]], 'rail'), D(2, 'whiskey', 'smoky', [['whiskey', 3], ['lemon', 1], ['soda', 3]], 'rail')] } });

test('nothing in the room counts or lights the best answer for somebody who left it to you, until you pick', () => {
  const bar = pub(), ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG), p = { id: 7, state: 'want', taken: true, want: 'h1', name: 'Nell Harker', seat: 0, place: 0, x: 3, y: 3, pat: 60, patMax: 60, ch: { who: 'nell', t: 'smoky', best: 'h1' } };
  S.phase = 'service'; S.patrons.push(p); assert.equal(owedOf(S, ctx, 'h1'), 0); p.ch.d = 'h1'; assert.equal(owedOf(S, ctx, 'h1'), 1); delete p.ch.d; p.ch.done = 1; assert.equal(owedOf(S, ctx, 'h1'), 1, 'an answered one who orders again is any other guest');
  p.ch = { who: 'nell', t: 'smoky' }; assert.equal(owedOf(S, ctx, 'h1'), 1, 'nothing of theirs can be made: it is the menu they get, and that is lit'); assert.ok(needs(S, ctx, { act: 'x' }));
});

test('the Staff page: every job, in words, with the wage the game would pay. A hidden job is never named before it is open', async () => {
  const els = []; globalThis.document = { createElement: () => { const e = {}; els.push(e); return e; }, head: { appendChild() {} } };
  const { createCareers } = await import('../careers.js'), J = CONFIG.careers.jobs, TOP = CONFIG.careers.at[CONFIG.careers.at.length - 1], said = [];
  const bar = { ...pub(), hires: { server: 1, bartender: 1 }, crew: { server: { name: 'Rosa', look: 1, wage: 60, st: { speed: 5, skill: 5, charm: 5 } }, bartender: { name: 'Milo', look: 2, wage: 80, st: { speed: 5, skill: 5, charm: 5 } } } }, ctx = makeCtx(bar, CONFIG), S = startNight(bar, CONFIG);
  const C = createCareers({ S, CONFIG, money: (n) => '$' + Math.round(n), row: (a, b, c, d, no) => '<button class="item" ' + d + '>' + a + ' ' + b + ' ' + c + '</button>', an: (w) => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w, portrait: () => '', uniform: () => null, roleLook: () => 1, banner: (t) => said.push(t), render() {}, later() {} });
  const see = (role) => { C.tap({ jobs: role }); const t = C.box(role) + C.jobs(role); C.tap({ jobs: role }); return t + C.jobs(role); };
  for (const role of ['server', 'bartender']) for (const a of Object.keys(J)) for (const b of Object.keys(J)) for (const top of [0, 1]) {
    S.career[role] = { j: a, p: { [a]: top ? TOP : 5, [b]: top ? TOP : 0 } }; const c = careerOf(S, CONFIG, role), t = see(role), was = JSON.stringify(S.career[role]); assert.ok(!/undefined|NaN|null/.test(t), a + ' ' + b + ': ' + t);
    for (const j in J) if (J[j].hidden && !c.can.includes(j) && !c.known.some(k => k.job === j) && j !== c.job) assert.ok(!t.includes(J[j].name) && !t.includes(J[j].does), j + ' is named and is not open');
    for (const j of c.can) { assert.ok(t.includes('data-job="' + role + ':' + j + '"')); const S2 = { ...S, career: { ...S.career, [role]: { j, p: { ...S.career[role].p, [j]: S.career[role].p[j] || 0 } } } }; assert.ok(t.includes('$' + Math.round(payOf(S2, CONFIG, role)) + ' a night'), j + ' does not say its wage'); }
    if (Object.keys(J).some(j => J[j].hidden && !c.can.includes(j) && j !== c.job && J[j].from.some(f => c.known.some(k => k.job === f && k.level === CONFIG.careers.at.length)))) assert.match(t, /There's more to this one/);
    assert.equal(JSON.stringify(S.career[role]), was, 'looking changed something');
  }
  /* the tap is the game's own command, it is free, and it is said once */
  S.career.bartender = { j: 'bartender', p: { bartender: TOP } }; assert.ok(C.tap({ job: 'bartender:mixologist' })); step(S, ctx); assert.equal(S.career.bartender.j, 'mixologist'); assert.equal(S.spent || 0, 0); const f = S.fx.find(f => f.k === 'hired'); if (f) { assert.ok(C.promoted(f)); assert.match(said.pop(), /Milo is a Mixologist now!/); assert.ok(!C.promoted(f)); }
  assert.ok(!C.promoted({ k: 'hired', id: 'cook', text: 'Cook' }), 'somebody new is not a promotion'); assert.ok(C.promoted({ k: 'hired', id: 'bartender', text: CONFIG.hires.bartender.name + ' trained' }));
  /* the night card: every level of every trade has its line */
  for (const role of Object.keys(CONFIG.hires)) for (let level = 2; level <= CONFIG.careers.at.length; level++) { const t = C.went({ careers: [{ role, job: Object.keys(J)[0], level, opens: ['mixologist'] }] }); assert.ok(!/undefined/.test(t), role + level + t); assert.match(t, /Staff page/); }
  assert.equal(C.went({}), '');
  /* a pub on the older rules has none of it */
  delete S.career; assert.equal(C.box('server') + C.jobs('server'), '');
});

test('whoever is let go from their own page: the page goes back to the list, and nothing asks for their name', async () => {
  const el = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, scrollTop: 0 }; globalThis.document = { createElement: () => ({}), head: { appendChild() {} }, getElementById: () => el, querySelector: () => null };
  const { createCrewPage } = await import('../crewpage.js'), id = Object.keys(CONFIG.acts.who)[0], bar = { ...pub(), hires: { server: 1 } }, S = startNight(bar, CONFIG); S.act = { id, st: { talent: 5, charm: 5 }, wage: 50, days: [], n: 0 };
  const P = createCrewPage({ S, CONFIG, money: String, cash: () => 0, row: () => '', portrait: () => '', uniform: () => null, roleLook: () => 1, careers: { shut() {}, box: () => '', jobs: () => '' }, render() {}, later() {}, snap: {}, sound: {}, sparkle() {}, me: () => [1, {}], LOOKS: { [id]: [1, {}] }, $: () => el, goLook() {}, NIGHTS: () => [], goRow: () => '', calmed() {}, jobs: () => ['server'] });
  for (const [who, leave, name] of [['act', () => { S.act = null; }, CONFIG.acts.who[id].name], ['server', () => { delete S.hires.server; }, 'Your server']]) { P.see(who); assert.equal(P.title(), name); leave(); assert.equal(P.title(), ''); assert.equal(P.page(), null); }
});

test('somebody\'s own page: every skill in every job says what it is for, and every thing to train has its pictures', async () => {
  const { FOR, DOING } = await import('../crewpage.js'), { jobOf } = await import('../sim.js');
  for (const role in CONFIG.hires) for (const k of CONFIG.hires[role].stats) assert.ok(FOR[jobOf(CONFIG, role)][k], role + ' ' + k); for (const k of CONFIG.acts.job.stats) assert.ok(FOR.act[k], k);
  for (const a in CONFIG.training.acts) assert.equal((DOING[a] || []).length, 2, a);
});
