/* How old everybody is, for careers.js: node tools/build-careers.mjs
   One letter a man, in the order of RAW.men in data.js: how old he turned in the year of his draft (or, with no draft, of his first season), counted from 15. A dash is a man whose birthday nobody here knows: the model then guesses, and says so (est).
   Birthdays come from prospects.js, and for men still playing from the site's own roster file. Run it after data.js or prospects.js changes. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const need = createRequire(import.meta.url), H = fileURLToPath(new URL('../', import.meta.url)); globalThis.window = globalThis; need(H + 'data.js'); need(H + 'prospects.js');
const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', born = new Map(); let at = -1;
for (const s of PROSPECTS.men.split('|')) { let k = 0; while (s[k] === '.') { at += 61; k++; } at += A.indexOf(s[k]); const d = s.slice(k + 1); if (d[0] !== '-') born.set(at, new Date(Date.UTC(1930, 0, 1) + ((A.indexOf(d[0]) * 62 + A.indexOf(d[1])) * 62 + A.indexOf(d[2])) * 864e5).getUTCFullYear()); }
const now = new Map(), twice = new Set(); for (const l of Object.values(JSON.parse(fs.readFileSync(H + '../hoops/data/rosters.json')).clubs)) for (const m of l) { if (now.has(m.n)) twice.add(m.n); now.set(m.n, m.b); }
const names = {}; for (const m of RAW.men) names[m[0]] = (names[m[0]] || 0) + 1; let known = 0, odd = [];
const s = RAW.men.map((m, i) => { const first = 1974 + A.indexOf(m[3][0]), from = m[1] || first; let b = born.get(i); if (!b && names[m[0]] === 1 && !twice.has(m[0]) && m[3].length && 1974 + A.indexOf(m[3][m[3].length - 17]) > 2018) b = now.get(m[0]); if (!b) return '-'; const a = from - b; if (a < 17 || a > 36) { odd.push(`${m[0]} ${a}`); return '-'; } known++; return A[a - 15]; }).join('');
const F = H + 'careers.js', t = fs.readFileSync(F, 'utf8'), n = t.replace(/(\/\*AGES\*\/')[^']*'/, `$1${s}'`); fs.writeFileSync(F, n); console.log(`${known} of ${RAW.men.length} birthdays known`, odd.join(', '));
