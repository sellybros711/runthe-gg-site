#!/usr/bin/env node
/* Run The Pub: nights with no renderer.
 *
 *   node bar/headless.mjs --nights 20            twenty nights in a row, print each
 *   node bar/headless.mjs --seed 7 --json
 *   node bar/headless.mjs --craft random         who makes the drinks: random, careful (the usual), expert, or none
 *   node bar/headless.mjs --train                the crew are trained too, out of what is left over (with any --craft, none as well)
 *   node bar/headless.mjs --early                the shopping is done the next day, before the sign is flipped
 *
 * The player is the goal line bot (bot.js). Every night is replayed from its
 * command log and must give the same checksum. Exits 1 on a stuck patron, a
 * night that never closes, or a replay that disagrees. Used for balancing too. */
import { CONFIG } from './config.js';
import { MAP } from './map.js';
import { newBar, goalOf, startNight, step, endNight, makeCtx, replay, plugLab, command } from './sim.js';
import * as LAB from './lab.js';
import { makeBot } from './bot.js';
import { makeCrafter } from './craftbot.js';

plugLab(LAB);
export function runNights({ nights = 20, seed = 1, cfg = CONFIG, map = MAP, bar = null, pourAt = null, check = false, early = false, craft = null, train = false, maxTicks = 40000 } = {}) {
  let b = bar || newBar(cfg, seed);
  const out = [], crafter = (craft || train) && makeCrafter({ how: craft || 'none', seed, train });
  for (let i = 0; i < nights; i++) {
    const ctx = makeCtx(b, cfg, map), S = startNight(b, cfg, map), bot = makeBot({ pourAt }), made = new Set();
    /* --early: nothing is bought after close. The same auto-player reads the same goal line before it opens, as if it was still after hours */
    if (early) { const buyer = makeBot(), later = () => ({ ...S, phase: 'after', card: null }), shops = () => !/^(end|use|pick)$/.test(goalOf(later(), ctx).act); while (S.applicants) { bot(S, ctx); step(S, ctx); } for (let k = 0; k < 40 && shops(); k++) { buyer(later(), ctx); step(S, ctx); } if (crafter) while (crafter(S, ctx, made)) step(S, ctx); }
    if (crafter && craft && !early && b.lab) { while (S.applicants) { bot(S, ctx); step(S, ctx); } while (crafter(S, ctx, made, 1)) step(S, ctx); }   // the morning's session
    /* the crew come before a level of the taps or the lamps, which is what the goal line does with money to spare */
    while (!S.done && S.tick < maxTicks) { if (train && !early && S.phase === 'after' && (!S.card || S.picked !== null) && goalOf(S, ctx).act === 'level' && crafter.teach(S, ctx, made)) { step(S, ctx); continue; } if (crafter && !early && S.phase === 'after' && (!S.card || S.picked !== null) && goalOf(S, ctx).act === 'end' && crafter(S, ctx, made)) { step(S, ctx); continue; } if (early && S.phase === 'after') { if (S.card && S.picked === null) command(S, 'pick', 0); command(S, 'end'); } else bot(S, ctx); step(S, ctx); }
    if (!S.done) throw new Error('night ' + S.no + ' never ended (phase ' + S.phase + ', ' + S.patrons.length + ' patrons in)');
    const end = endNight(S, ctx, b);
    if (check) {
      const again = replay(b, S.log, cfg, map);
      if (!again || again.result.checksum !== S.result.checksum) throw new Error('night ' + S.no + ': the replay disagrees with the night');
    }
    out.push({ ...end.result, logLen: S.log.length, ...(early ? { log: S.log } : {}) });
    b = end.bar;
  }
  return { bar: b, results: out };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/^.*[\\/]/, ''))) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
  const { bar, results } = runNights({ nights: +arg('nights', 20), seed: +arg('seed', 1), pourAt: arg('pour', null) == null ? null : +arg('pour'), check: true, early: process.argv.includes('--early'), craft: arg('craft', 'careful') === 'none' ? null : arg('craft', 'careful'), train: process.argv.includes('--train') });
  if (process.argv.includes('--json')) console.log(JSON.stringify({ bar, results }, null, 1));
  else {
    console.log('night guests served  take  tips  goal      safe  gaveup  over  turned  waste  stars  rep   bought        cash  stuck  min  ch ✓  card');
    for (const r of results) console.log(String(r.no).padStart(5), String(r.guests).padStart(6), String(r.served).padStart(6), ('$' + r.take).padStart(5), ('$' + r.tips).padStart(5),
      (r.goalMet ? 'met ' : 'miss') + ('$' + r.goal).padStart(5), String(r.safe).padStart(5), String(r.gaveUp).padStart(7), String(r.overServed).padStart(5), String(r.turned).padStart(7),
      String(r.waste).padStart(6), r.stars.toFixed(1).padStart(6), r.rep.toFixed(2).padStart(5), (r.bought.join(',') || '-').padEnd(12), ('$' + r.cashAfter).padStart(6), String(r.stuck).padStart(6),
      (r.ticks / 600).toFixed(1).padStart(5), String(r.chap.n + (r.chap.season ? 's' + r.chap.season : '')).padStart(3), String(r.cheersWon).padStart(2), (r.card || '-') + (r.chapterUp ? '  > ' + r.chapterUp : ''));
  }
  const stuck = results.reduce((a, r) => a + r.stuck, 0);
  console.log(results.length + ' nights. Stuck patrons: ' + stuck + '. Every replay matched.');
  if (stuck) process.exit(1);
}
