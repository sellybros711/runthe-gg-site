#!/usr/bin/env node
/* Run The Course: the first month, played four ways, and what each is worth. An experiment's tool (2026-12-24, a basic staff from day one).
 *
 *   node course/tools/firstweek.mjs [--seeds 8] [--days 30] [--who watch,hand,manage,both,bot] [--dir folder] [--each]
 *
 *   bot      the goal line's bot, as ever
 *   watch    nobody at the controls, and nothing bought
 *   hand     walks to the station the line asks help for, stays there until another asks; buys nothing
 *   manage   never steps in; spends after hours as the goal line says
 *   both     hand and manage
 *
 * Real seconds are the page's own clock, worked out the way main.js calm() does: fast when the sim says nobody needs you and no hands are on it. */
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const dir = path.resolve(arg('dir', path.join(path.dirname(new URL(import.meta.url).pathname), '..'))), at = f => import(pathToFileURL(path.join(dir, f)).href);
const { CONFIG } = await at('config.js'), { MAP } = await at('map.js'), sim = await at('sim.js'), { makeBot } = await at('bot.js');
process.argv.forEach((a, i) => { if (a !== '--set') return; for (const one of process.argv[i + 1].split(',')) { const [k, v] = one.split('='), p = k.split('.'), last = p.pop(); let o = CONFIG; for (const q of p) o = o[q]; if (o[last] === undefined) throw new Error('no such number: ' + k); o[last] = +v; } });
const seeds = +arg('seeds', 8), days = +arg('days', 30), mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), sh = CONFIG.shift, TICK = 1 / sh.tick;
const HELP = /^(checkin|sendoff|sendoff2|keys|snack|halfway|bev)$/, JOBS = { checkin: 'clerk', sendoff: 'starter', sendoff2: 'starter', keys: 'attendant', snack: 'cook', halfway: 'grill', range: 'range_hand', bev: 'driver' };
function day(c, who) {
  const ctx = sim.makeCtx(c, CONFIG, MAP), S = sim.startShift(c, CONFIG, MAP), bot = makeBot(), full = who === 'bot', hand = full || /^(hand|both)/.test(who), buys = full || /^(manage|both)/.test(who);
  let real = 0, fast = 0, handT = 0, pace = 1, evening = 0, helped = 0, last = '';
  while (!S.done) {
    if (S.phase === 'after') { if (buys) bot(S, ctx); else if (!S.log.some(e => e[1] === 'end')) sim.command(S, 'end'); evening++; }
    else if (full) bot(S, ctx);
    else if (hand) { const g = sim.goalOf(S, ctx); if (HELP.test(g.key) || S.player.mode !== 'walk') { bot(S, ctx); if (g.key !== last) { helped++; last = g.key; } } else if (!buys || true) last = ''; }
    const p = S.player, afoot = p.go || p.dir >= 0 || p.vx !== 0 || p.vy !== 0, yours = S.work.id && !(sim.runs ? sim.runs(S, JOBS[S.work.id]) : S.staff[JOBS[S.work.id]]);
    if (S.phase === 'open' || S.phase === 'dawn') {
      if (afoot) handT = sh.handsS; else handT -= TICK / pace;
      const calm = handT <= 0 && !afoot && (S.phase === 'dawn' ? !!S.staff.greenskeeper : !yours && sim.handsFree(S, ctx, sh.aheadS));
      pace = calm ? Math.min(sh.fastSpeed, pace + sh.fastSpeed * TICK / pace) : 1; real += TICK / pace; if (pace > 1) fast += TICK;
    } else if (S.phase === 'closing') real += TICK / sh.closeSpeed;
    sim.step(S, ctx);
  }
  const lost = { counter: 0, tee: 0, course: 0 }; for (const n of S.notes) if (n.why in lost) lost[n.why]++;
  const e = sim.endShift(S, ctx, c); return { S, r: e.result, c: e.course, real, lost, helped };
}
if (arg('ask')) { /* one job, three ways: the same course played on for a fortnight with nobody in it, a poor choice and a good one. Nothing is bought and nobody steps in */
  const role = arg('ask'), from = +arg('from', 8), who = { nobody: null, poor: { hus: 2, foc: 2, cha: 2, gro: 2, hcp: 26, pot: 5 }, good: { hus: 3, foc: 3, cha: 4, gro: 3, hcp: 8, pot: 7 } }, need = CONFIG.economy.staff[role].at;
  for (const k in who) { const T = [], St = [], W = [], D = [], L = [];
    for (let s = 1; s <= seeds; s++) { let c = sim.newCourse(CONFIG, MAP, s * 541); for (let d = 1; d < from; d++) c = day(c, 'both').c; delete c.staff[role]; delete c.crew[role]; delete c.pools[role]; if (need) c.unlocks[need] = 'done';
      if (who[k]) { c.staff[role] = 1; c.crew[role] = Object.assign({ name: 'Al B.', look: 1, fee: 0, up: '', down: '' }, who[k]); }
      for (let d = 0; d < 14; d++) { const x = day(c, 'watch'); c = x.c; T.push(x.r.cash); W.push(x.r.goalMet ? 1 : 0); D.push(x.r.duds); L.push(role === 'seller' ? x.r.gear : x.r.lessons); } St.push(c.stars); }
    console.log(role + ' from day ' + from + ', ' + k.padEnd(7) + ' $' + mean(T).toFixed(0) + ' a day (this job $' + mean(L).toFixed(1) + ')  stars after 14 days ' + mean(St).toFixed(2) + '  won ' + Math.round(mean(W) * 100) + '%  unhappy pupils a day ' + mean(D).toFixed(1)); }
  process.exit(0);
}
const usd = n => '$' + Math.round(n).toLocaleString('en-US');
for (const who of arg('who', 'watch,hand,manage,both').split(',')) {
  const D = Array.from({ length: days + 1 }, () => []), up = [];
  for (let k = 1; k <= seeds; k++) {
    let c = sim.newCourse(CONFIG, MAP, k * 541), pub = 0;
    for (let d = 1; d <= days; d++) { const x = day(c, who); c = x.c; if (!pub && c.tier !== 'muni') pub = d; D[d].push({ cash: c.cash, stars: c.stars, take: x.r.cash, goal: x.r.goal, won: x.r.goalMet ? 1 : 0, real: x.real, lost: x.lost, groups: x.r.rounds + x.r.walkOffs, crew: Object.keys(c.staff).length, helped: x.helped, buys: x.S.log.filter(e => e[1] === 'buy').map(e => e[2] + ' ' + e[3]) }); }
    up.push(pub || '-');
  }
  console.log('\n== ' + who + '   Public on day: ' + up.join(' '));
  console.log('day   cash     take/goal     won  stars groups lost: counter tee course  helped  real s  crew');
  const say = (name, l) => console.log(name.padEnd(6) + usd(mean(l.map(v => v.cash))).padStart(7) + (usd(mean(l.map(v => v.take))) + '/' + usd(mean(l.map(v => v.goal)))).padStart(14) + (Math.round(mean(l.map(v => v.won)) * 100) + '%').padStart(7) + mean(l.map(v => v.stars)).toFixed(2).padStart(6) + mean(l.map(v => v.groups)).toFixed(1).padStart(7)
    + ['counter', 'tee', 'course'].map(w => mean(l.map(v => v.lost[w])).toFixed(1).padStart(w === 'counter' ? 14 : 5)).join('') + mean(l.map(v => v.helped)).toFixed(1).padStart(10) + Math.round(mean(l.map(v => v.real))).toString().padStart(8) + mean(l.map(v => v.crew)).toFixed(1).padStart(6));
  for (let d = 1; d <= Math.min(10, days); d++) { say('d' + d, D[d]); if (process.argv.includes('--each')) console.log('       ' + D[d][0].buys.join(', ')); }
  for (const [a, b] of [[1, 2], [3, 7], [8, 14], [15, 21], [22, 30]]) if (b <= days) say(a + '-' + b, D.slice(a, b + 1).flat());
  if (days > 10) say('d' + days, D[days]);
}
