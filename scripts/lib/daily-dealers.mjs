/* The arcade's daily dealers, run in Node (the prebuilt daily puzzle,
 * games/arcade/features/2026-12-10-arcade-prebuilt-daily.md in the vault).
 *
 * Each game's page deals its day in the browser from the date alone. This loads
 * the SAME script files, in the page's own order, into a fresh VM context and
 * calls the same functions, so a prebuilt day is the day the page would deal.
 * There is no second copy of any dealer here: when a dealer changes, this
 * follows it. scripts/check-daily.mjs compares the two in a real browser.
 *
 * No preview flags: the builder deals what a player with no ?flags= override
 * sees. The page uses the prebuilt file only for such a player.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/* the page's script tags, read from its own HTML, so the order is the page's */
export function pageScripts(game) {
  const html = fs.readFileSync(path.join(ROOT, 'arcade', game, 'index.html'), 'utf8');
  const out = [];
  for (const m of html.matchAll(/<script src="([^"]+)"/g)) {
    const src = m[1];
    if (/^https?:/.test(src)) continue;
    const clean = src.split('?')[0];
    out.push(clean.startsWith('/') ? clean.slice(1) : path.posix.join('arcade', game, clean));
  }
  return out;
}

function context() {
  const ctx = { console, Math, Date, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  return vm.createContext(ctx);
}
function load(ctx, files) {
  for (const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
}

/* ---------------- the Daily Crossword ---------------- */
/* The files its dealing reads, in page order (arcade/crossword/index.html). The rest of the
   page (ads, auth, boards, result screens) has no part in which puzzle a date gets. */
const CW_NEED = ['puzzles.js', 'entities.js', 'former.js', 'stars.js', 'awards.js', 'supplement.js', 'cluebank.js',
  'primary.js', 'franchise.js', 'data.js', 'flags.js', 'fame.js', 'gen.js', 'mini-words.js', 'mini.js'];
let cwCtx = null;
function crosswordCtx() {
  if (cwCtx) return cwCtx;
  const files = pageScripts('crossword').filter(f => CW_NEED.includes(path.posix.basename(f)));
  if (files.length !== CW_NEED.length) throw new Error('crossword: expected ' + CW_NEED.join(',') + ', found ' + files.join(','));
  cwCtx = context(); load(cwCtx, files);
  return cwCtx;
}
/* dailyFor(dateStr) in arcade/crossword/index.html, in the same order: a hand-authored day,
   the dense mini behind its flag, the generator, the bank's rotation. */
export function crossword(dateStr) {
  const w = crosswordCtx();
  const LIST = (w.RTG_PUZZLES && w.RTG_PUZZLES.puzzles) || [];
  for (const p of LIST) if (p.id === dateStr) return p;
  if (w.RTG_CWMINI && w.RTGFlags && w.RTGFlags.on('densecw', dateStr)) { try { const m = w.RTG_CWMINI.forDate(dateStr); if (m) return m; } catch (e) {} }
  if (w.RTG_CWGEN) { try { const g = w.RTG_CWGEN.forDate(dateStr); if (g) return g; } catch (e) {} }
  if (w.RTG_PUZZLES && typeof w.RTG_PUZZLES.forDate === 'function') return w.RTG_PUZZLES.forDate(dateStr) || null;
  return LIST[0] || null;
}

/* ---------------- Sportegories ---------------- */
/* RTG_SPORTEGORIES.daily(dateStr) (arcade/sportegories.js), with the files the page loads
   before it: franchise.js and flags.js (labels and the date's flags) and the data file. */
const SPG_NEED = ['franchise.js', 'flags.js', 'sportegories-data.js', 'type.js', 'sportegories.js'];
let spgCtx = null;
function sportegoriesCtx() {
  if (spgCtx) return spgCtx;
  const files = pageScripts('sportegories').filter(f => SPG_NEED.includes(path.posix.basename(f)));
  if (files.length !== SPG_NEED.length) throw new Error('sportegories: expected ' + SPG_NEED.join(',') + ', found ' + files.join(','));
  spgCtx = context(); load(spgCtx, files);
  spgCtx.RTG_SPORTEGORIES.data();   // the engine reads its data lazily; the page calls data() first too
  return spgCtx;
}
export function sportegories(dateStr) {
  const SP = sportegoriesCtx().RTG_SPORTEGORIES;
  return SP.daily(dateStr);
}
export function sportegoriesAnswers(puz) {
  const SP = sportegoriesCtx().RTG_SPORTEGORIES;
  return puz.cats.map((c, i) => { try { return SP.answersFor(puz, i); } catch (e) { return null; } });
}
