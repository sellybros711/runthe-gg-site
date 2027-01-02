/* Puts tools/looks-hand.txt into looks-data.js and leaves the fetched facts (numbers, sizes, pages) as they are: node tools/hand-looks.mjs
   build-looks.mjs does both, and needs the pages fetched first. This needs nothing but the two files. */
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('../', import.meta.url)), rd = f => fs.readFileSync(D + f, 'utf8'); globalThis.window = globalThis; for (const f of ['data.js', 'looks-data.js', 'looks.js']) (0, eval)(rd(f));
const A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', Y = y => A62[y - 1973], ids = lookIds(), known = new Set(ids), N = {}, hand = {}, bad = [];
const flat = s => s.replace(/\u0131/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ''); RAW.men.forEach((m, k) => (N[flat(m[0])] ||= []).push(ids[k])); /* two men who stopped before 1974 and are in the looks only */ N['jerry west'] = ['westje01']; N['oscar robertson'] = ['roberos01'];
for (const l of rd('tools/looks-hand.txt').split('\n')) {
  if (!l || l[0] === '#') continue; const k = l.indexOf(': '), who = l[0] === '=' ? l.slice(k + 2).split(', ') : [l.slice(0, k)], spec = l[0] === '=' ? l.slice(2, k) : l.slice(k + 2), [base, ...ch] = spec.trim().split(' | '), [t, h, c, b, g = ''] = base.split(' ');
  const code = t + h + c + b + g.replace('.', '') + ch.map(x => { const [yy, ...q] = x.split(' '), [a, z] = yy.split('-').map(Number), o = Object.fromEntries(q.map(s => [s[0], s.slice(1).replace('.', '')])); if (!(a <= z)) bad.push('years: ' + l); return '|' + A62[Math.max(0, a - 1973)] + Y(z) + ['h', 'c', 'b', 'g'].filter(s => s in o).map(s => s + o[s]).join(''); }).join('');
  for (const n of who) { const [nm, id] = n.split('@'), m = id ? [id] : N[flat(nm)] || []; if (m.length !== 1 || !known.has(m[0])) bad.push((m.length ? 'more than one ' : 'nobody called ') + n); else if (hand[m[0]]) bad.push('twice: ' + n); else hand[m[0]] = code; }
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
const src = rd('looks-data.js'), at = src.indexOf('window.LOOKS='); LOOKS.hand.d = hand; fs.writeFileSync(D + 'looks-data.js', src.slice(0, at) + 'window.LOOKS=' + JSON.stringify(LOOKS) + ';\n'); console.log(Object.keys(hand).length + ' men set by hand');
