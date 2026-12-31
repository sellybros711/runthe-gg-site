#!/usr/bin/env node
/* THE STAFF TAB, in a real browser at three sizes. Run by check-browser.mjs, or alone: node bar/test/crew-browser.mjs [390|844|1440]
 * SHOTS=folder keeps a picture of each step.
 *
 *   it opens on one list of everybody, you first: a face, a name, the job and level, what they do. A thumb high each, and hiring is under it
 *   a row opens their own page: job, level and a bar, skills with numbers, pay, then what you can do. So does a tap on them in the room, before you open and after you close. Never in a night
 *   a new job: free, with what it does and pays. A hidden one is never named before it is open
 *   training: a list with the price and what goes up, and why not where it cannot be done. One is picked, watched, and the numbers end on what the game says they are
 *   the pages say nothing in the words of a spreadsheet, and on a computer nothing is under 15 px
 * Until the rules of training are in sim.js the page is served one with made-up ones, so the pages can be checked. With the real ones there, the real ones are used. */
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../config.js';

const SIZES = [['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }], ['phone 844x390', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }], ['desktop 1440x900', { viewport: { width: 1440, height: 900 } }]];
const who = (name, look, wage, speed, skill, charm) => ({ name, look, st: { speed, ...(skill ? { skill } : {}), ...(charm ? { charm } : {}) }, wage });
const PUB = { v: 3, seed: 15, night: 9, cash: 2600, rep: 4.4, all: 1, built: { tap3: 1, mixers: 1, kitchen: 1 }, feats: [], promo: {}, chap: { n: 2, nights: 2, cheers: 3, season: 0 }, layout: { nextUid: 20, items: [] }, door: [4, 5],
  hires: { server: 1, bartender: 1, cook: 1, security: 1 }, crew: { server: who('Rosa', 4242, 60, 5, 5, 6), bartender: who('Milo', 90210, 80, 5, 6, 4), cook: who('Teddy', 777, 50, 6, 5), security: who('Bridget', 3131, 70, 4, 0, 7) },
  career: { server: { j: 'server', p: { server: 9 } }, bartender: { j: 'bartender', p: { bartender: 26 } }, cook: { j: 'cook', p: { cook: 2 } }, security: { j: 'security', p: { security: 11 } } } };
/* made up, and in the shapes of the real ones */
const MADE_UP = String.raw`
const TR_ = [['laps', 'Tray laps', 'Round the room with a full tray. No spills.', 60, ['speed'], 1], ['tasting', 'Tasting flight', 'Six small glasses. One honest opinion.', 90, ['skill'], 1], ['lesson', 'Charm lesson', 'A regular teaches the art of the wink.', 80, ['charm'], 1], ['velvet', 'Night at the Velvet Hour', 'See how the other half pours.', 9000, ['speed', 'skill', 'charm'], 1], ['cooking', 'Cooking class', 'Burn it here so you don\'t burn it there.', 120, ['skill'], 0, 'Needs a bigger kitchen.'], ['mic', 'Open mic turn', 'Two minutes. One joke. Good luck.', 110, ['charm'], 0, 'Opens in Chapter 3.']];
export function trainNot(S, cfg, role, act) { if (!(S.phase === 'after' || S.phase === 'open')) return 'shut'; if (!S.hires[role]) return 'none'; if (S.trNo_ && S.trNo_[role]) return 'done'; if (!act) return ''; const a = TR_.find(a => a[0] === act); return !a ? 'job' : !a[5] ? 'locked' : cashNow(S) < a[3] ? 'cash' : ''; }
export function trainList(S, cfg, role) { const own = cfg.hires[role].stats; return TR_.map(a => ({ id: a[0], name: a[1], blurb: a[2], price: a[3], skills: a[4].filter(k => own.includes(k)), gain: [1, 2, 4], points: 2, open: a[5], ...(a[6] ? { need: a[6] } : {}), not: trainNot(S, cfg, role, a[0]) })).filter(a => a.skills.length); }
function trainDo_(S, cfg, role, act) { if (trainNot(S, cfg, role, act)) return false; const a = trainList(S, cfg, role).find(a => a.id === act), was = statsOf(S, cfg, role), up = {}, from = {}, to = {}; for (const k of a.skills) { up[k] = act === 'laps' ? 4 : 2; from[k] = was[k]; S.crew[role].st[k] += up[k]; to[k] = statsOf(S, cfg, role)[k]; } (S.trNo_ = S.trNo_ || {})[role] = 1; S.spent += a.price;
  S.tr = { role, act, up, ...(act === 'laps' ? { big: 1 } : {}), from, to, points: 2, paid: a.price }; fx(S, 'trained', 4, 4, S.crew[role].name, { role, act, up }); return true; }
`;

export async function crew({ browser, base, ok, notes }, only) {
  for (const [size, vp] of SIZES) {
    if (only && !size.split(' ')[1].startsWith(only)) continue;
    const name = 'the staff tab, ' + size, wide = !vp.hasTouch, context = await browser.newContext(vp), page = await context.newPage(); page.on('pageerror', e => ok(false, name + ': ' + (e.stack || e.message))); await page.route(/cdn\.jsdelivr\.net|supabase\.co/, r => r.abort());
    const src = fs.readFileSync(new URL('../sim.js', import.meta.url), 'utf8'), real = /export (const|function) trainList/.test(src);
    if (!real) await page.route(/\/bar\/sim\.js/, r => r.fulfill({ contentType: 'text/javascript', body: src.replace("case 'train': {", "case 'train': { if (S.rules > 8) return trainDo_(S, cfg, a, b);") + MADE_UP }));
    await page.addInitScript((bar) => { try { if (!localStorage.getItem('rtbar.v2')) localStorage.setItem('rtbar.v2', JSON.stringify({ bar, queue: [], uid: null, start: { seed: bar.seed, night: bar.night }, kept: true })); } catch (e) {} }, PUB);
    const S = (f, a) => page.evaluate(f, a), until = (f, a, ms = 90000) => page.waitForFunction(f, a, { timeout: ms, polling: 50 }).then(() => true, () => false);
    let n = 0; const shot = async (w) => { n++; await page.waitForTimeout(500); if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, size.split(' ')[1] + '-staff-' + String(n).padStart(2, '0') + '-' + w + '.png') }); };
    const touch = (x, y) => wide ? page.mouse.click(x, y) : page.touchscreen.tap(x, y);
    const tap = async (sel) => { let at = null; for (let i = 0; i < 100 && !at; i++) { at = await S((sel) => { const e = document.querySelector(sel); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, on = document.elementFromPoint(x, y); return on && (e.contains(on) || on === e) ? [x, y] : null; }, sel); if (!at) await page.waitForTimeout(100); } if (ok(!!at, name + ': could not tap ' + sel)) await touch(...at); };
    const words = () => S(() => document.getElementById('deco').innerText.replace(/\s+/g, ' ')), head = () => S(() => document.getElementById('decoTitle').textContent);
    const plain = async (w) => { const t = await words(), bad = /\b(stats?|XP|slot|track|proc|ratings?|rated|shifts?)\b|undefined|NaN|null/i.exec(t); ok(!bad, name + ': ' + w + ' says "' + (bad && bad[0]) + '"'); const H = Object.values(CONFIG.careers.jobs).filter(j => j.hidden).map(j => j.name).find(h => t.toLowerCase().includes(h.toLowerCase())); ok(!H, name + ': ' + w + ' names a hidden job: ' + H);
      const r = await S((wide) => { const L = document.getElementById('decoList'), l = L.getBoundingClientRect(); return { over: L.scrollWidth - L.clientWidth, low: [...L.querySelectorAll('button')].filter(b => b.offsetWidth && b.offsetHeight < 44).map(b => b.innerText.slice(0, 20)), small: !wide ? [] : [...L.querySelectorAll('*')].filter(e => !e.closest('svg') && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15).map(e => e.textContent.slice(0, 24)) }; }, wide); ok(r.over <= 1 && !r.low.length && !r.small.length, name + ': ' + w + ': ' + JSON.stringify(r)); };

    await page.goto(base + '?noopening', { waitUntil: 'load' }); ok(await until(() => window.__bar && document.body.classList.contains('ready') && !document.getElementById('loading'), null, 300000), name + ': the home never came up'); await S(() => window.__bar.play()); await until(() => !window.__bar.home());
    ok(await until(() => performance.getEntriesByType('resource').some(e => /\/crewpage\.js/.test(e.name) && e.responseEnd > 0), null, 120000), name + ': crewpage.js never came'); await page.waitForTimeout(1500);

    /* the page's own copy of the rules */
    await S(async () => { const M = await import(performance.getEntriesByType('resource').map(e => e.name).find(n => /\/sim\.js/.test(n))); window.__skills = (role) => M.statsOf(window.__bar.state(), window.__bar.ctx().cfg, role); });

    /* ---- in the room, before you open */
    const at = (role) => S((role) => { const V = window.__bar.state().staff.find(V => V.role === role); if (!V) return null; const p = window.__bar.crewAt(role); return [p.x, p.y]; }, role);
    const inRoom = async (role, nm, when) => { const p = await at(role); if (!ok(!!p, name + ': ' + nm + ' is not in the room ' + when)) return; if (when === 'after close') await shot('room-after'); await touch(...p); ok(await until((nm) => window.__bar.deco().open && document.getElementById('decoTitle').textContent === nm, nm, 10000), name + ': a tap on ' + nm + ' ' + when + ' does not open their page: ' + await head()); await tap('#decoClose'); await until(() => !window.__bar.deco().open); await page.waitForTimeout(400); };
    await inRoom('server', 'Rosa', 'before you open');

    /* ---- the list */
    await tap('#decoTabs [data-top="staff"]'); ok(await until(() => document.querySelectorAll('#decoList .pRow').length === 5), name + ': not everybody is on the list'); await until(() => [...document.querySelectorAll('#decoList .pRow img')].every(i => i.classList.contains('on'))); await shot('list');
    { const r = await S(() => { const L = document.getElementById('decoList'), rows = [...L.querySelectorAll('.pRow')], hire = [...L.querySelectorAll('h4')].find(h => /hire/i.test(h.textContent)); return { t: rows.map(e => e.innerText.replace(/\s+/g, ' ').trim()), h: Math.min(...rows.map(e => e.offsetHeight)), under: rows.every(e => e.compareDocumentPosition(hire) & 4), pics: rows.every(e => e.querySelector('img').naturalWidth > 0) }; });
      ok(/^You The boss/.test(r.t[0]) && /Rosa Server · Level 2 Takes orders/.test(r.t[1]) && /Milo Bartender · Level 5 .*New job!/.test(r.t[2]) && r.h >= 80 && r.under && r.pics, name + ': the list: ' + JSON.stringify(r)); } await plain('the list');

    /* ---- one person */
    await tap('[data-who="server"]'); ok(await until(() => !!document.querySelector('.pTop')) && await head() === 'Rosa', name + ': her page did not open'); await until(() => document.querySelector('.pBig img').classList.contains('on')); await shot('person'); await plain('her page');
    { const t = await words(), s = await S(() => window.__skills('server')); ok(/Level 2 of 5/.test(t) && /Level 3 in \d+ more nights? of work/.test(t) && /Pay: \$\d+ a night/.test(t) && ['Speed', 'Skill', 'Charm'].every((k, i) => t.includes(k + ' ') && t.includes(Math.round(s[k.toLowerCase()]) + ' of 10')) && /Change job/.test(t) && /Let Rosa go/.test(t), name + ': her page says ' + t); }
    ok(await S(() => document.getElementById('decoList').scrollTop) === 0, name + ': her page does not open at the top');

    /* ---- training */
    await tap('[data-crew="train"]'); ok(await until(() => document.querySelectorAll('.trRow').length >= 3) && await head() === 'Train Rosa', name + ': no list of things to train'); await shot('train'); await plain('the list of things to train');
    { const r = await S(() => [...document.querySelectorAll('.trRow')].map(e => ({ t: e.innerText.replace(/\s+/g, ' '), off: e.getAttribute('aria-disabled') === 'true', why: !!e.querySelector('.why') }))); ok(r.every(a => /\+\d/.test(a.t) && (/\$\d/.test(a.t) || /Locked/.test(a.t)) && a.off === a.why) && r.some(a => !a.off) && r.some(a => a.off), name + ': a row does not say its price, what goes up, or why not: ' + JSON.stringify(r)); }
    { const cash = await S(() => document.getElementById('decoCash').textContent), before = await S(() => window.__skills('server')); await tap('.trRow:not([aria-disabled])'); ok(await until(() => !!document.querySelector('.trShow')), name + ': it is not watched'); await until(() => [...document.querySelectorAll('.trShow img')].every(i => i.classList.contains('on'))); await shot('watch'); ok(await until(() => document.querySelector('.trBig.on') && [...document.querySelectorAll('.plus')].every(e => e.classList.contains('on'))), name + ': the numbers never came'); await page.waitForTimeout(700); await shot('up');
      const r = await S(() => { const T = window.__bar.state().tr, now = window.__skills('server'); return { T, now, page: Object.fromEntries([...document.querySelectorAll('[data-skill]')].map(e => [e.dataset.skill, [+e.querySelector('strong span').textContent, +e.querySelector('.plus').textContent.slice(1)]])), cash: document.getElementById('decoCash').textContent, big: document.querySelector('.trBig').textContent }; });
      ok(Object.keys(r.T.up).length && Object.keys(r.T.up).every(k => r.page[k][0] === Math.round(r.now[k]) && r.page[k][1] === r.T.up[k] && Math.round(r.now[k]) === Math.round(before[k]) + r.T.up[k]) && r.cash !== cash && /clicked/.test(r.big) === !!r.T.big, name + ': what was watched is not what happened: ' + JSON.stringify(r)); await plain('watching it'); }
    await tap('.trDone'); ok(await until(() => /Rosa has trained/.test(document.getElementById('decoList').textContent)), name + ': her page does not say she has trained'); ok(await S(() => document.querySelector('[data-crew="train"]').getAttribute('aria-disabled') === 'true'), name + ': she can train twice'); await shot('trained'); await plain('her page after');

    /* ---- the door, and you */
    await tap('[data-crew="all"]'); await tap('[data-who="security"]'); ok(await until(() => document.querySelectorAll('.gig').length === 7), name + ': no nights to tick for the door'); { const was = await S(() => window.__bar.state().door.length); await tap('.gig:not(.on)'); ok(await until((n) => window.__bar.state().door.length === n + 1, was), name + ': a tick did nothing'); await page.waitForTimeout(300); ok(await head() === 'Bridget', name + ': a tick left the page'); } await plain('the door\'s page');
    await tap('[data-crew="all"]'); await tap('[data-who="me"]'); ok(await until(() => /Change your clothes/.test(document.getElementById('decoList').textContent)), name + ': your own page is empty'); await shot('you'); await plain('your page');

    /* ---- a new job */
    await tap('[data-crew="all"]'); await tap('[data-who="bartender"]'); await until(() => !!document.querySelector('[data-jobs="bartender"]')); await shot('new-job'); await tap('[data-jobs="bartender"]'); ok(await until(() => !!document.querySelector('[data-job="bartender:mixologist"]')), name + ': the new job is not on the page'); await S(() => document.querySelector('[data-jobs="bartender"]').scrollIntoView({ block: 'start' })); await shot('jobs'); await plain('the list of jobs');
    { const t = await S(() => document.querySelector('.crJobs').innerText.replace(/\s+/g, ' ')); ok(/It's free/.test(t) && /more to this one/.test(t) && /Pay is \$\d+ a night/.test(t), name + ': the list of jobs: ' + t); }
    await tap('[data-job="bartender:mixologist"]'); ok(await until(() => window.__bar.state().career.bartender.j === 'mixologist'), name + ': they did not take the job'); ok(await until(() => /Milo is a Mixologist now!/.test(document.getElementById('banner').textContent)), name + ': it is not said'); ok(await until(() => /Mixologist · Level 1/.test(document.querySelector('.pTop').innerText)), name + ': their page still has the old job'); await shot('mixologist'); ok(await S(() => window.__bar.state().career.bartender.p.bartender) === 26, name + ': they lost what they knew');

    /* ---- somebody let go: asked twice, and never remembered from another page */
    await tap('[data-fire="bartender"]'); await until(() => /Sure\?/.test(document.getElementById('decoList').textContent)); await tap('[data-crew="all"]'); await tap('[data-who="bartender"]'); await page.waitForTimeout(300); ok(!/Sure\?/.test(await words()), name + ': it was still half way to letting him go'); await tap('[data-fire="bartender"]'); await page.waitForTimeout(250); await tap('[data-fire="bartender"]'); ok(await until(() => !window.__bar.state().hires.bartender && document.querySelectorAll('#decoList .pRow').length === 4), name + ': he was not let go, or the page did not go back to the list'); await tap('#decoClose'); await until(() => !window.__bar.deco().open);

    /* ---- in a night a tap on somebody is not their page. After close it is */
    await S(() => { window.__bar.auto(true); }); await until(() => window.__bar.state().phase === 'service'); await S(() => window.__bar.auto(false)); await page.waitForTimeout(600); { const p = await at('server'); await touch(...p); await page.waitForTimeout(500); ok(!await S(() => window.__bar.deco().open), name + ': the shop opened in a night'); }
    await S(() => { const B = window.__bar, S = B.state(); S.patrons.length = 0; S.phase = 'after'; S.player.at = null; S.player.path = []; S.player.x = 1.4; S.player.y = 8; }); await until(() => document.body.classList.contains('after')); await page.waitForTimeout(1500); await inRoom('server', 'Rosa', 'after close');
    await context.close();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const require = createRequire(import.meta.url); let chromium = null; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright', '/root/node-tools/node_modules/playwright']) { try { ({ chromium } = require(p)); break; } catch (e) {} }
  const { serve } = await import('./serve.mjs'), s = await serve(0), browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), bad = [];
  await crew({ browser, base: 'http://localhost:' + s.port + '/bar/', ok: (c, w) => { if (!c) { bad.push(w); console.log('  ' + w); } return c; }, notes: [] }, process.argv[2]).catch(e => bad.push(String(e.stack || e)));
  await browser.close(); await s.close(); if (bad.length) { console.error('Run The Pub, the staff tab: ' + bad.length + ' problem(s)'); for (const b of bad) console.error('  ' + b); process.exit(1); } console.log('Run The Pub, the staff tab: ok');
}
