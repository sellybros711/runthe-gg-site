#!/usr/bin/env node
/* Run The Course: write the small copies of the game's scripts, which are what a player downloads.
 *
 *   npm install --prefix ~/.cache/course-build esbuild@0.25.12      once a machine
 *   node course/build/min.mjs                                       after any change to a course script
 *
 *   node course/build/min.mjs <a folder>            the tool is in another folder (or set COURSE_TOOLS)
 *   node course/build/min.mjs --where main.js:2:51234    where a line and column of a player's error is in the source
 *
 * WHAT IT WRITES. Beside every script the page can load, main.js and all it reaches, a copy named <name>.min.js (sim.js.min.js) with
 * the comments, the spaces and the long local names gone. index.html loads main.js.min.js, and each copy asks for the other copies
 * under the SAME ?v= its source has. So a version is written where it always was, in the source's own import (and index.html for
 * main.js), and never here. The copies sit beside the sources because installed.js reads "./name.js?v=" from the page's own folder, and
 * a name that starts "main.js" as the page's version.
 *
 * THE SIM MUST NOT CHANGE BY ONE BIT: the server replays a day with the source and the page plays it with the copy. So only spaces,
 * comments and local names are touched. The minifier's rewriting of expressions is OFF (minifySyntax: no sum is folded, no constant is put in,
 * nothing is reordered or dropped), and so is changing property names. It would save 1 KB. test/min.test.mjs plays the same days with both.
 *
 * WHAT HOLDS IT. Each copy says which bytes of its source it was made from: scripts/check-cachebust.mjs fails when they are not the
 * source's now. test/min.test.mjs makes them all again and fails on any other byte. The tool's version is exact, so every machine writes the
 * same. The copies are committed, so nobody needs the tool to play or to deploy. The server, the tests and the tools import the source. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const COURSE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const TOOL = 'esbuild', VERSION = '0.25.12', FIRST = 'main.js', END = '.min.js';
export const toolsAt = () => path.resolve(process.env.COURSE_TOOLS || path.join(os.homedir(), '.cache/course-build'));
/* a script asked for beside the one that asks, with its version: import x from './a.js?v=1', import './a.js?v=1', import('./a.js?v=1') */
const ASKS = /(\bfrom\s*|\bimport\s*\(?\s*)(['"])\.\/([\w.-]+\.js)\?v=(\w+)\2/g;
const text = f => fs.readFileSync(path.join(COURSE, f), 'utf8');
export const asksOf = code => [...code.matchAll(ASKS)].map(m => m[3] + '?v=' + m[4]);

/* main.js and every script it reaches, now or later */
export function sources() {
  const all = [FIRST];
  for (const f of all) for (const a of asksOf(text(f))) { const n = a.split('?')[0]; if (!all.includes(n)) all.push(n); }
  return all.sort();
}
export function tool(at = toolsAt()) {
  let t = null; try { t = createRequire(path.join(at, 'x.js'))(TOOL); } catch (e) { return null; }
  if (t.version !== VERSION) throw new Error(TOOL + ' ' + t.version + ' is in ' + at + ', and the copies are made with ' + VERSION);
  return t;
}
/* one copy, in memory */
export function copyOf(t, f, map = false) {
  const src = text(f), out = t.transformSync(src.replace(ASKS, (_, k, q, n, v) => k + q + './' + n + END + '?v=' + v + q), {
    loader: 'js', format: 'esm', target: 'esnext', charset: 'utf8', legalComments: 'none', sourcemap: map && 'external', sourcefile: f,
    minifyWhitespace: true, minifyIdentifiers: true, minifySyntax: false, treeShaking: false, keepNames: false });
  /* each import on a line of its own, as check-cachebust.mjs reads them */
  const code = out.code.replace(/^(?:import[^;]*;\s*)+/, m => m.replace(/;\s*/g, ';\n'));
  const sha = crypto.createHash('sha256').update(fs.readFileSync(path.join(COURSE, f))).digest('hex').slice(0, 16);
  return { code: '/* made from ' + f + ' ' + sha + ' by course/build/min.mjs. Edit ' + f + ', not this */\n' + code, map: out.map, plain: out.code };
}

/* a line and column of a copy, back in its source. The map is made here when it is wanted: nothing is committed or served for it */
function where(t, at) {
  const m = /([\w.-]+?\.js)(?:\.min\.js)?(?:\?v=\w+)?:(\d+):(\d+)/.exec(at); if (!m) throw new Error('say it as main.js:2:51234');
  const { code, map, plain } = copyOf(t, m[1], true), flat = s => s.replace(/\n/g, '');
  /* the head line and the breaks after the imports are not in the map: count characters, without line ends */
  const lines = code.split('\n'), n = flat(lines.slice(1, +m[2] - 1).join('')).length + +m[3] - 1, segs = JSON.parse(map).mappings.split(';'), B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let line = 0, col = 0, best = null, before = 0;
  plain.split('\n').forEach((l, i) => {
    let c = 0;
    for (const s of (segs[i] || '').split(',')) {
      if (!s) continue; const v = []; let k = 0, x = 0;
      for (const ch of s) { const d = B.indexOf(ch); x += (d & 31) * 2 ** k; k += 5; if (!(d & 32)) { v.push(x % 2 ? -(x - 1) / 2 : x / 2); x = k = 0; } }
      c += v[0]; if (v.length > 3) { line += v[2]; col += v[3]; if (before + c <= n) best = [line + 1, col + 1]; }
    }
    before += l.length;
  });
  if (!best) throw new Error('nothing there');
  const says = text(m[1]).split('\n')[best[0] - 1]; console.log('course/' + m[1] + ':' + best.join(':') + '\n  ' + says.slice(Math.max(0, best[1] - 61), best[1] + 100).trim());
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const argv = process.argv.slice(2), w = argv.indexOf('--where'), ask = w >= 0 && argv.splice(w, 2)[1], at = argv[0] ? path.resolve(argv[0]) : toolsAt(), t = tool(at);
  if (!t) { console.error(TOOL + ' is not in ' + at + '. Run: npm install --prefix ' + at + ' ' + TOOL + '@' + VERSION); process.exit(2); }
  if (ask) where(t, ask);
  else {
    const all = sources(), made = all.map(f => [f + END, copyOf(t, f).code]); let was = 0, now = 0;   // all of them first: a source that does not parse writes nothing
    for (const f of fs.readdirSync(COURSE)) if (f.endsWith(END) && !made.some(m => m[0] === f)) fs.unlinkSync(path.join(COURSE, f));
    for (const [f, code] of made) { fs.writeFileSync(path.join(COURSE, f), code); now += Buffer.byteLength(code); }
    for (const f of all) was += Buffer.byteLength(text(f));
    console.log(all.length + ' copies made: ' + Math.round(was / 1024) + ' KB of source, ' + Math.round(now / 1024) + ' KB served. Now: node scripts/check-cachebust.mjs');
  }
}
