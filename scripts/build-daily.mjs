#!/usr/bin/env node
/* Build the arcade's prebuilt daily puzzles (games/arcade/features/2026-12-10-arcade-prebuilt-daily.md
 * in the vault).
 *
 *   node scripts/build-daily.mjs                  yesterday to two days ahead (UTC), the spread of
 *                                                 "today" across time zones
 *   node scripts/build-daily.mjs 2026-12-10       one day
 *   node scripts/build-daily.mjs 2026-12-01 2026-12-31
 *   node scripts/build-daily.mjs --force ...      rewrite days that have passed (normally kept)
 *
 * Writes arcade/daily/<game>/<date>.json with the day's deal from the game's own dealer
 * (scripts/lib/daily-dealers.mjs). A day that has passed is never rewritten unless --force:
 * once a day has been played, its file is the record of it.
 *
 * Games so far: the Daily Crossword and Sportegories. Alma Mater and Career Path deal inside
 * their pages' own scripts, so they come once their dealers are in files of their own.
 * No page reads these files yet. scripts/check-daily.mjs proves they match the pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ROOT, crossword, sportegories, pageScripts } from './lib/daily-dealers.mjs';

const args = process.argv.slice(2);
const force = args.includes('--force');
const dates = args.filter(a => /^\d{4}-\d{2}-\d{2}$/.test(a));

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const today = iso(new Date());
let from, to;
if (dates.length === 0) { from = addDays(today, -1); to = addDays(today, 2); }
else { from = dates[0]; to = dates[1] || dates[0]; }
if (from > to) { console.error('from is after to'); process.exit(2); }

/* The data a day was dealt from: a short hash of the files the dealer read. A file whose hash
   differs from today's build was dealt from older data. */
function dataHash(game, names) {
  const h = crypto.createHash('sha256');
  for (const f of pageScripts(game).filter(f => names.includes(path.posix.basename(f)))) h.update(fs.readFileSync(path.join(ROOT, f)));
  return h.digest('hex').slice(0, 12);
}

const GAMES = {
  crossword: {
    deal: (d) => crossword(d),
    data: () => dataHash('crossword', ['puzzles.js', 'entities.js', 'former.js', 'stars.js', 'awards.js', 'supplement.js', 'cluebank.js', 'primary.js', 'franchise.js', 'data.js', 'flags.js', 'fame.js', 'gen.js', 'mini-words.js', 'mini.js']),
  },
  sportegories: {
    deal: (d) => sportegories(d),
    data: () => dataHash('sportegories', ['franchise.js', 'flags.js', 'sportegories-data.js', 'type.js', 'sportegories.js']),
  },
};

let wrote = 0, kept = 0, same = 0;
for (const [game, g] of Object.entries(GAMES)) {
  const dir = path.join(ROOT, 'arcade', 'daily', game);
  fs.mkdirSync(dir, { recursive: true });
  const data = g.data();
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const file = path.join(dir, d + '.json');
    if (fs.existsSync(file) && d < today && !force) { kept++; continue; }
    const deal = g.deal(d);
    if (!deal) { console.error(game + ' ' + d + ': the dealer gave nothing'); process.exit(1); }
    const body = JSON.stringify({ v: 1, game, date: d, data, deal }) + '\n';
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8') === body) { same++; continue; }
    fs.writeFileSync(file, body); wrote++;
  }
}
console.log(`daily: ${from} to ${to}, wrote ${wrote}, unchanged ${same}, kept ${kept} past day(s)`);
