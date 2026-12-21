#!/usr/bin/env node
/* Sportegories' deeper answer pool (arcade/sportegories-deep.js) proves what it promised:
 *
 *   1. It moves no board. Every daily board from 60 days back to 400 ahead is built with and
 *      without the deep file loaded, and each is identical: letter, categories, the answers the
 *      game would show, and the typeahead.
 *   2. Nothing but Sportegories loads it: no other page or script names the file.
 *   3. The version the page asks for (DEEP_V in arcade/sportegories.js) is the file's own, and the
 *      generator's, and the file is what the generator writes today.
 *   4. Colleges are written the way the conference categories read them: a school whose name
 *      starts with a Power 4 school's is either that school's own spelling in D.conf or on the
 *      reviewed list of different schools (scripts/sportegories-deep-colleges.json).
 *   5. The fixtures from the report that started it: DeMarco Murray.
 *
 *   node scripts/check-sportegories-deep.mjs
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createContext, runInContext } from 'node:vm';
import path from 'node:path';

let bad = 0;
const fail = (m) => { console.error('  FAIL ' + m); bad++; };
const ok = (m) => console.log('  ok   ' + m);
const load = (f) => { const raw = readFileSync(f, 'utf8'); return JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf(';'))); };
const D = load('arcade/sportegories-data.js');
const X = load('arcade/sportegories-deep.js');

function engine(withDeep) {
  const box = { console, Math, String, Object, Array, JSON, Date, RegExp, Promise };
  box.self = box; box.window = box; box.globalThis = box;
  createContext(box);
  runInContext(readFileSync('arcade/sportegories.js', 'utf8'), box);
  const S = box.RTG_SPORTEGORIES;
  S.setData(JSON.parse(JSON.stringify(D)));
  if (withDeep) { box.RTG_SPORTEGORIES_DEEP = X; S.setDeep(X); }
  return S;
}

// 1. no board moves
{
  const A = engine(false), B = engine(true);
  const day = (o) => new Date(Date.UTC(2026, 11, 5) + o * 864e5).toISOString().slice(0, 10);
  let n = 0, moved = 0;
  for (let o = -60; o <= 400; o++) {
    const d = day(o), a = A.daily(d), b = B.daily(d);
    const sig = (S, p) => JSON.stringify({ l: p.letter, c: p.cats, ans: p.cats.map((_, i) => S.answersFor(p, i, 6)) });
    if (sig(A, a) !== sig(B, b)) { moved++; if (moved < 4) fail(`the ${d} board differs with the deep file loaded`); }
    n++;
  }
  for (const pre of ['ma', 'de', 'jo', 'mi', 'sm']) if (JSON.stringify(A.suggest(pre, 20)) !== JSON.stringify(B.suggest(pre, 20))) fail(`typeahead "${pre}" differs with the deep file loaded`);
  if (!moved) ok(`${n} daily boards, their answers and the typeahead are identical with and without the deep file`);
}

// 2. nothing else loads it
{
  const allowed = new Set(['arcade/sportegories.js', 'arcade/sportegories-deep.js', 'scripts/build-sportegories-deep.mjs', 'scripts/check-sportegories-deep.mjs', 'scripts/sportegories-deep-colleges.json']);
  const files = execFileSync('git', ['ls-files', '*.html', '*.js', '*.mjs', '*.json'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter(Boolean);
  const hits = files.filter((f) => !allowed.has(f) && !f.startsWith('.github/') && statSync(f).size < 4e7 && readFileSync(f, 'utf8').includes('sportegories-deep'));
  if (hits.length) fail('the deep file is named outside Sportegories: ' + hits.join(', ')); else ok('only arcade/sportegories.js loads the deep file');
}

// 3. versions and freshness
{
  const src = readFileSync('arcade/sportegories.js', 'utf8');
  const page = +(/var DEEP_V = (\d+);/.exec(src) || [])[1];
  const gen = +(/export const DEEP_V = (\d+);/.exec(readFileSync('scripts/build-sportegories-deep.mjs', 'utf8')) || [])[1];
  if (page !== X.v || gen !== X.v) fail(`DEEP_V: page ${page}, generator ${gen}, file ${X.v}: move them together`); else ok(`DEEP_V ${X.v} in the page, the generator and the file`);
  const before = readFileSync('arcade/sportegories-deep.js', 'utf8');
  execFileSync('node', ['scripts/build-sportegories-deep.mjs'], { stdio: 'ignore' });
  const after = readFileSync('arcade/sportegories-deep.js', 'utf8');
  if (before !== after) fail('arcade/sportegories-deep.js is stale: run node scripts/build-sportegories-deep.mjs (and bump DEEP_V)'); else ok('the deep file is what the generator writes today');
}

// 4. colleges in the conference categories' spelling
{
  const conf = new Set(Object.values(D.conf).flat());
  const reviewed = new Set(JSON.parse(readFileSync('scripts/sportegories-deep-colleges.json', 'utf8')).different);
  const n = (s) => s.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\b(the|university|of|college)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const schools = [...conf].filter((c) => !c.includes(';')).map(n).filter((s) => s.length > 2);
  const fresh = X.cols.filter((c) => !conf.has(c) && !reviewed.has(c) && schools.some((s) => n(c) === s || n(c).startsWith(s + ' ')));
  if (fresh.length) fail('colleges to review (the same Power 4 school spelled another way, or a different school): ' + fresh.join('; '));
  else ok(`${X.cols.length} colleges: every one that looks like a Power 4 school is its own spelling or a reviewed different school`);
}

// 5. the report's fixtures
{
  const S = engine(true);
  const at = (label) => D.cats.findIndex((c) => c.l === label);
  const cases = [
    ['Played at a Big 12 school', true], ['Played for the Dallas Cowboys', true], ['NFL Running Back', true],
    ['Running Back who played for 3+ teams', true],
    // accepted on purpose: Oklahoma is in the SEC list, and the conference map has no years (by design)
    ['Played at an SEC school', true],
    ['Played for the Green Bay Packers', false], ['Active NFL Running Back', false],
  ];
  const puz = { letter: 'M', cats: cases.map(([l]) => ({ i: at(l) })) };
  if (puz.cats.some((c) => c.i < 0)) fail('a fixture category is gone: ' + cases.filter(([l]) => at(l) < 0).map(([l]) => l).join(', '));
  const got = await S.deep(puz, cases.map((_, i) => ({ i, text: 'DeMarco Murray' })), null);
  cases.forEach(([l, want], i) => { if (!!got[i] !== want) fail(`DeMarco Murray for "${l}": ${got[i] ? 'accepted' : 'not accepted'}, should be ${want ? 'accepted' : 'not accepted'}`); });
  if (got[0] && (got[0].rarity.tier !== 'Rare' || got[0].player.idx !== -1)) fail('a deep answer should score Rare and carry no index');
  const once = await S.deep({ letter: 'M', cats: [{ i: at('NFL Running Back') }, { i: at('Played for the Dallas Cowboys') }] }, [{ i: 0, text: 'DeMarco Murray' }, { i: 1, text: 'DeMarco Murray' }], {});
  if (Object.keys(once).length !== 1) fail('one typed name scored twice on one card');
  if (!bad) ok('DeMarco Murray: Big 12, Cowboys, Running Back, 3+ teams and SEC (pinned) accepted; Packers and Active refused; Rare; one name, one answer');
}

if (bad) { console.error(`\nsportegories deep: ${bad} problem(s)`); process.exit(1); }
console.log('sportegories deep ok');
