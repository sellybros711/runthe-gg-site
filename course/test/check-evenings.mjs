#!/usr/bin/env node
/* Run The Course: every surface gives the evening the same one answer.
 *
 *   node course/test/check-evenings.mjs [seeds 541,1082] [evenings 9]
 *
 * The page on its source scripts, at 390x844. Each evening: the result's line, the evening line, the price that is lit, the top of Build, and where a tap on the
 * line lands (the Staff page, or the place's card open on that very thing). Then it buys it, and asks again, until the answer is to save. A tester found them
 * at odds on four evenings of nine (2026-12-26). The days themselves are played by the bot, with the page out of the way. */
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { CONFIG } from '../config.js';
import { MAP } from '../map.js';
import { newCourse } from '../sim.js';
let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = createRequire(import.meta.url)(p)); break; } catch (e) { /* the next */ } }
if (!chromium) { console.error('playwright is not installed'); process.exit(2); }
const seeds = (process.argv[2] || '541,1082').split(',').map(Number), evenings = +(process.argv[3] || 9), wait = ms => new Promise(r => setTimeout(r, ms)), low = t => String(t).toLowerCase();
const s = await serve(0); s.over.set('/course/', fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace('src="main.js.min.js?', 'src="main.js?'));
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let checks = 0; const wrong = [], ok = (good, what) => { checks++; if (!good) { wrong.push(what); console.log('  WRONG: ' + what); } };

for (const seed of seeds) {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), p = await context.newPage(), errors = []; p.on('pageerror', e => errors.push(String(e.message)));
  await p.route(/cdn\.jsdelivr\.net|supabase\.co|\/arcade\/auth(-ui)?\.js/, r => r.abort());
  await p.addInitScript(v => { window.RTG_AUTH = { state: () => ({ ready: true, resolved: true, signedIn: false }), token: () => null, onChange() {}, boot() {} }; if (!localStorage.getItem('rtc_course_v1')) localStorage.setItem('rtc_course_v1', v); }, JSON.stringify({ course: newCourse(CONFIG, MAP, seed), queue: [], uid: null, lost: false }));
  const till = (f, a, ms) => p.waitForFunction(f, a, { timeout: ms || 60000 }), clear = () => till(() => !document.querySelector('.veil.on')), press = id => p.evaluate(i => document.getElementById(i).click(), id), best = () => p.evaluate(() => window.__course.best());
  /* the hiring agent's list comes up when it reaches you: decided later */
  const agent = () => till(() => { const b = document.getElementById('crew').classList.contains('on') && [...document.querySelectorAll('#crewActs button')].find(e => /later/.test(e.textContent)); if (b) b.click(); return !window.__course.agent() && !document.querySelector('.veil.on'); }, null, 120000);
  await p.goto('http://localhost:' + s.port + '/course/', { waitUntil: 'commit' }); await till(() => window.__course && window.__course.state() && window.__course.state().tick > 0);
  if (await p.evaluate(() => !document.getElementById('home').hidden)) { await p.click('#homePlay'); await till(() => document.getElementById('home').hidden); }
  for (let d = 1; d <= evenings; d++) {
    await p.evaluate(async () => { const C = window.__course, m = await import('/course/sim.js'), { makeBot } = await import('/course/bot.js'), b = makeBot(), S = C.state(), x = C.ctx(); if (S.sit && S.sit.pick < 0) S.sit.pick = 0; while (S.phase !== 'after') { b(S, x); m.step(S, x); } });
    await till(() => document.getElementById('results').classList.contains('on') && !document.getElementById('results').classList.contains('fresh'));
    const said = await p.evaluate(() => { const e = document.getElementById('resLesson'); return { line: e.hidden ? '' : e.textContent, goal: document.getElementById('resNextGoal').textContent, best: window.__course.best().text }; }), at = 'seed ' + seed + ' evening ' + d;
    console.log(at + ': ' + said.goal + ' | ' + said.line); ok(/^Goal tomorrow: (about )?\$[\d,]+\. [^.%]+\.$/.test(said.goal), at + ': the goal line: ' + said.goal); ok(low(said.line).includes(low(said.best)), at + ': the result: ' + JSON.stringify(said));
    await p.click('#afterBtn'); await wait(800); await agent();
    for (let k = 0; k < 14; k++) {
      await p.evaluate(() => { const S = window.__course.state(); S.player.mode = 'walk'; if (S.plot) { for (const q of S.plot.pts) q.done = true; S.plot.left = 0; } }); await till(() => !Object.values(window.__course.state().pads).some(q => q.st === 'building')); await wait(300);
      await till(() => { const l = window.__course.line(); return !l.now && !l.waiting.length && l.text === window.__course.goal().text; }, null, 30000).catch(() => {}); await wait(400);
      const want = await best(), cost = want.cost ? '$' + want.cost.toLocaleString('en-US') : '', see = await p.evaluate(() => { const C = window.__course, out = { line: document.getElementById('goalText').textContent, lit: [...document.querySelectorAll('.price.on.best')].map(e => e.textContent), night: C.night().map(n => n.pid) };
        document.getElementById('nightBuild').click(); const b = document.getElementById('bookBest'), n = document.querySelector('#bookList .go.now'); out.slot = b ? b.textContent : ''; out.row = n ? n.textContent : ''; document.getElementById('closeBook').click(); return out; }); await clear();
      const place = want.pid && !want.staff, build = place ? see.row.includes(cost) && cost || see.slot.includes(want.text) : see.slot.includes(want.text) && !see.row;
      ok((!want.text || low(see.line).includes(low(want.text))) && (!want.text || build) && (place ? see.lit.every(t => t.includes(cost)) && see.night.includes(want.pid) : !see.lit.length), at + ': they disagree: ' + JSON.stringify([want, see]));
      if (!want.kind) break;
      await press('goalText');
      if (want.staff) { ok(await till(() => document.getElementById('staff').classList.contains('on'), null, 6000).then(() => true, () => false), at + ': a tap on "' + see.line + '" should open Staff'); await press('closeStaff'); }
      else { const up = await till(() => document.getElementById('place').classList.contains('on')).then(() => true, () => false), card = up && await p.evaluate(() => document.getElementById('placeBuy').textContent); ok(up && card.includes(cost), at + ': a tap on "' + see.line + '" should open its card on that: ' + card); await press('closePlace');
        /* and stood on it, with the card closed, a tap opens it again */
        if (k === 0) { await clear(); await wait(400); await press('goalText'); ok(await till(() => document.getElementById('place').classList.contains('on'), null, 6000).then(() => true, () => false), at + ': stood on the pad, a tap on the line did nothing'); await press('closePlace'); } }
      await clear(); await p.evaluate(async w => { const C = window.__course, S = C.state(), m = await import('/course/sim.js'); m.command(S, 'buy', w.kind, w.id); }, want); await wait(500);
      const now = await best(); ok(now.kind !== want.kind || now.id !== want.id || now.cost !== want.cost, at + ': bought, and still the answer: ' + JSON.stringify(want)); if (now.kind === want.kind && now.id === want.id && now.cost === want.cost) break;
    }
    const no = await p.evaluate(() => window.__course.state().no); await press('endDay'); await till(n => window.__course.state().no > n && !document.getElementById('results').classList.contains('on'), no);
  }
  ok(!errors.length, 'seed ' + seed + ': page errors: ' + errors.slice(0, 3).join(' | ')); await context.close();
}
await browser.close(); await s.close(); console.log(wrong.length ? wrong.length + ' of ' + checks + ' wrong' : 'Every evening agrees: ' + checks + ' checks'); process.exit(wrong.length ? 1 : 0);
