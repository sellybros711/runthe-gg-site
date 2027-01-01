/* EVERY WORD A PLAYER CAN READ, with where it is: node tools/copy-list.mjs [file] [--json]
   It walks the source of every file that puts words on a screen, takes out each string and each piece of a page between two tags, and leaves out what is only code (a class, a selector, a key, a color).
   A {} is a slot the game fills. copy-check.mjs reads the same list. It would rather list a little too much than miss a line */
import { readFileSync } from 'fs'; import { fileURLToPath } from 'url'; import { dirname, join } from 'path';
export const HOME = join(dirname(fileURLToPath(import.meta.url)), '..'), FILES = ['index.html', 'start.js', 'keep.js', 'ui.js', 'board.js', 'decide.js', 'trade-page.js', 'office.js', 'flow.js', 'yearend.js', 'parts.js', 'places.js', 'home.js', 'court.js', 'arena.js', 'arena-page.js', 'stands.js', 'crowd.js', 'night.js', 'refs.js', 'drills.js', 'sim.js', 'game.js', 'voices.js', 'huddle.js', 'roles.js', 'film.js', 'roles-page.js', 'voices-lines.js', 'booth.js', 'promises.js', 'awards.js', 'awards-lines.js', 'records.js', 'reveals.js', 'draft-night.js', 'depth.js', 'hall.js', 'club-maker.js', 'pool.js', 'teams.js', 'scout.js', 'account.js', 'decades.js', 'dev.js', 'dev-page.js', 'guide.js', 'gm-lines.js', 'offseason.js', 'money.js', 'schedule.js', 'box.js'];
const slash = p => !p || /[=(,:;!&|?{}\[+\-*%<>~^]|return|=>/.test(p);
/* every string literal of a script: [line, text]. A template gives its own words with {} for each slot, and what is inside a slot is read on its own */
export function strings(src) {
  const out = []; let i = 0, line = 1, last = ''; const step = () => { if (src[i] === '\n') line++; return src[i++]; };
  const code = end => { let deep = 0; for (; i < src.length;) { const c = src[i]; if (c === '/' && src[i + 1] === '*') { while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) step(); i += 2; continue; } if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && slash(last)) { i++; let set = 0; while (i < src.length && (src[i] !== '/' || set) && src[i] !== '\n') { if (src[i] === '\\') i++; else if (src[i] === '[') set = 1; else if (src[i] === ']') set = 0; i++; } i++; while (/[a-z]/.test(src[i])) i++; last = ')'; continue; }
    if (c === '\'' || c === '"') { const at = line, k = i; i++; let s = ''; while (src[i] !== c) { if (src[i] === '\\') { i++; s += src[i] === 'n' ? '\n' : src[i]; i++; } else s += step(); } i++; out.push([at, s, src.slice(Math.max(0, k - 24), k), src.slice(i, i + 3)]); last = ')'; continue; }
    if (c === '`') { const at = line, k = i; i++; let s = ''; while (src[i] !== '`') { if (src[i] === '\\') { i++; s += step(); } else if (src[i] === '$' && src[i + 1] === '{') { i += 2; s += '{}'; code('}'); i++; } else s += step(); } i++; out.push([at, s, src.slice(Math.max(0, k - 24), k), '']); last = ')'; continue; }
    if (c === '{') deep++; if (c === '}') { if (!deep && end) return; deep--; } if (/\S/.test(c)) last = /[a-z]/i.test(c) && src.slice(Math.max(0, i - 5), i + 1) === 'return' ? 'return' : c; step(); } };
  code(); return out; }
/* is it something to read? */
const CODE = /^(?:[a-z][\w-]*|[\w-]*[_/#.=<>\[\]][\w-]*|\W*)$|[;{}] ?[a-z-]+:|^\.|=>|^#|^\[|^M\d|^\d|px|var\(|^rgba?\(|^[A-Z]{1,5}$|^(?:[a-zA-Z~@?] ?-?\d)[\d ,.>a-zA-Z~@?-]*$|^[.#|]+$|^ ?[a-z]{1,3}\d?$|^:|^[a-z]+-[a-z-]+|translate|querySelector|^(?:Graduate|Archivo|Seg|ArrowLeft|Escape|Enter)$/;
export function lines(file) {
  let src; try { src = readFileSync(join(HOME, file), 'utf8'); } catch (e) { return []; } if (file.endsWith('.html')) return [...src.matchAll(/<title>([^<]+)|aria-label="([^"]+)/g)].map(m => ({ file, line: src.slice(0, m.index).split('\n').length, text: m[1] || m[2] }));
  const out = []; for (const [line, raw, before, after] of strings(src)) {
    if (/console\.\w+\($|[$.]\$?\($|\bon\($|getContext\($|createElement\($|rng\($|fx\($|classList\.\w+\($|mode: $|RegExp\($|===? $|!== $|case $|includes\($/.test(before) || /^\]|^ in /.test(after) && !/[ .]/.test(raw)) continue;
    const bits = raw.includes('<') ? [...raw.matchAll(/aria-label="([^"]+)"/g)].map(m => m[1]).concat(raw.replace(/<style.*?<\/style>/gs, '').replace(/<[^>]*>?/g, '\u0001').split('\u0001')) : booth(file, raw) ? raw.split('|') : [raw];
    for (let t of bits) { t = t.replace(/\s+/g, ' ').trim(); if (t.length < 2 || !/[A-Za-z]{2}/.test(t.replace(/\{\w*\}/g, '')) || CODE.test(t) && !/^[A-Z][a-z]+$/.test(t)) continue; if (/[^\w]\{\}[a-z-]*["=]|^[a-z]+(-[a-z{}]+)+$|\w="|\{\}px|^[a-z0-9{} ]+$/.test(t) && !/[A-Z.?!,]/.test(t) && t.split(' ').length < 3) continue; out.push({ file, line, text: t }); } }
  return out; }
const booth = (f, s) => /^(booth|gm-lines)\.js$/.test(f) && s.includes('|');
export const all = () => FILES.flatMap(lines);
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) { const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null, L = (only ? [only] : FILES).flatMap(lines); if (process.argv.includes('--json')) console.log(JSON.stringify(L)); else { let f = ''; for (const l of L) { if (l.file !== f) console.log(`\n== ${f = l.file}`); console.log(`${String(l.line).padStart(4)}  ${l.text}`); } const u = new Set(L.map(l => l.text)); console.log(`\n${L.length} pieces of text, ${u.size} different ones, in ${new Set(L.map(l => l.file)).size} files`); } }
