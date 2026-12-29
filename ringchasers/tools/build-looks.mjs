/* Turns the fetched facts and the hand set file into looks-data.js: node tools/build-looks.mjs (after tools/fetch-looks.mjs)
   A number is only kept when a source ties it to the man in that season. In order:
   r  the club's own page for that season lists him with it, and his page does not disagree
   i  his page lists one number for his whole career (career_number only: for a man still playing the page gives just today's number, which says nothing about earlier years)
   w  Wikidata ties the number to that club
   n  no roster line, or one that gives two numbers, but the seasons right before and after with the same club have the same number
   Anything else is left blank. */
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const HERE = fileURLToPath(new URL('.', import.meta.url)), C = HERE + '.cache/', SITE = process.env.PLAYERS || '/home/user/runthe-gg-site/hoops/data/players.json';
const J = f => JSON.parse(fs.readFileSync(f)), all = J(SITE), teams = J(SITE.replace('players.json', 'teams.json')).teams, page = J(C + 'joined.json'), rost = J(C + 'rosters.json'), wdNum = J(C + 'numbers.json');
const A62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', Y = y => A62[y - 1973];
const flat = s => (s || '').replace(/\u0131/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&nbsp;|_/g, ' ').toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[^a-z ]/g, '').replace(/\b(jr|sr|ii|iii|iv)\b/g, ' ').replace(/\s+/g, ' ').trim();
const clean = s => (s || '').replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, ''), last = s => s.split(' ').slice(-1)[0];
function tmpl(w, i) { let d = 0; for (let k = i; k < w.length - 1; k++) { const t = w[k] + w[k + 1]; if (t === '{{') { d++; k++; } else if (t === '}}') { d--; k++; if (!d) return w.slice(i, k + 1); } } return ''; }
const strip = s => { let o = ''; for (let k = 0; k < s.length; k++) { if (s[k] === '{' && s[k + 1] === '{') { const t = tmpl(s, k); if (!t) break; k += t.length - 1; } else o += s[k]; } return o; };
const field = (box, n) => { const m = box.match(new RegExp('\\|\\s*' + n + '\\s*=([^\\n]*)', 'i')); return m ? m[1].trim() : ''; };
/* the seasons, by the same rule as make-data.js: of two clubs in a year, the one he played more games for. Named by the year they start in. */
const men = {}, bySeason = {}; for (const x of all) (bySeason[x.s] ||= []).push(x);
for (const s of Object.keys(bySeason)) { const m = {}; for (const x of bySeason[s]) if (!m[x.i] || m[x.i].g < x.g) m[x.i] = x; for (const x of Object.values(m)) { if (s - 1 < 1974) continue; (men[x.i] ||= { n: x.n, r: {} }).r[s - 1] = x.t; } }
const inGame = Object.keys(men).length; for (const x of all) if (x.s === 1974) (men[x.i] ||= { n: x.n, r: {} }).r[1973] ||= x.t;
/* rosters */
const line = {}, stat = { rows: 0, noParse: [], matched: 0, clash: 0, clashes: [] };
for (const k in rost) {
  const w = clean(rost[k].w), P = [], club = k.slice(0, 3), y = +k.slice(3) - 1;
  for (const m of w.matchAll(/\{\{\s*player[23]?\s*\|/gi)) { const t = tmpl(w, m.index), f = {}; for (const q of t.slice(2, -2).split('|').slice(1)) { const e = q.indexOf('='); if (e > 0) f[q.slice(0, e).trim().toLowerCase()] = q.slice(e + 1).trim(); } const name = [f.first, f.last].filter(Boolean).join(' ') || f.name || ''; if (name) P.push({ name: flat(name), link: f.link ? f.link.toLowerCase() : (name + (f.dab ? ' (' + f.dab + ')' : '')).toLowerCase(), num: (f.num || '').replace(/&nbsp;/g, ' ').trim(), lb: +f.lbs || 0 }); }
  if (P.length < 6) { /* a few pages use a plain table: number, then name */ const at = w.search(/==+ *[^=\n]*roster/i), sec = at < 0 ? '' : w.slice(at).split(/\n==[^=]/)[0]; for (const row of sec.split(/\n\|-/)) { const c = row.split(/\n[|!]|\|\||!!/).map(q => q.trim()).filter(Boolean), n = c.findIndex(q => /^'*#?\d{1,2}'*$/.test(q)); if (n < 0 || n > 1 || !c[n + 1]) continue; const l = c[n + 1].match(/\[\[([^\]|]+)\|?([^\]]*)\]\]/), name = l ? l[2] || l[1] : c[n + 1]; if (/[a-z]{2}/i.test(name)) P.push({ name: flat(name), link: (l ? l[1] : name).toLowerCase(), num: c[n].replace(/\D/g, '') }); } }
  if (P.length < 6) { stat.noParse.push(rost[k].t); continue; } stat.rows += P.length;
  const here = [...new Set(all.filter(x => x.s === y + 1 && x.t === club).map(x => x.i))], left = new Set(here), used = new Set(), take = (i, p) => { line[i + y + club] = p; left.delete(i); used.add(p); };
  for (const i of here) { const p = P.find(p => !used.has(p) && p.link === (page[i].t || '').toLowerCase()); if (p) take(i, p); }
  for (const i of [...left]) { const c = P.filter(p => !used.has(p) && (p.name === flat(men[i]?.n) || p.name === flat(page[i].t))); if (c.length === 1) take(i, c[0]); }
  for (const i of [...left]) { const l = last(flat(page[i].t)), c = P.filter(p => !used.has(p) && last(p.name) === l), d = [...left].filter(q => last(flat(page[q].t)) === l); if (c.length === 1 && d.length === 1) { c[0].loose = 1; take(i, c[0]); } }
}
/* per man */
const FULL = {}; for (const c in teams) FULL[teams[c].full] = 1; const out = [], tally = { r: 0, i: 0, w: 0, n: 0, blank: 0 }; let sameNext = 0, pairs = 0; const near = { inch: v => v, cm: v => v / 2.54 };
for (const i in men) {
  const w = clean(page[i].w), at = w.search(/\{\{\s*Infobox/i), box = at < 0 ? '' : tmpl(w, at) || w.slice(at), m = men[i], F = page[i].f;
  let h = +field(box, 'height_ft') * 12 + (parseFloat(field(box, 'height_in')) || 0); if (!h) h = (parseFloat(field(box, 'height_m')) * 100 || parseFloat(field(box, 'height_cm')) || 0) / 2.54;
  if (!h) { const q = F.find(f => f.h); if (q) h = { Q174728: q.h / 2.54, Q11573: q.h * 100 / 2.54, Q218593: +q.h, Q3710: q.h * 12 }[q.hu] || 0; }
  let lb = parseFloat(field(box, 'weight_lbs?')) || parseFloat(field(box, 'weight_kg')) * 2.20462 || 0; if (!lb) { const q = F.find(f => f.m); if (q) lb = { Q11570: q.m * 2.20462, Q100995: +q.m }[q.mu] || 0; }
  h = Math.round(h); lb = Math.round(lb); if (h < 62 || h > 92) h = 0; if (lb < 130 || lb > 360) lb = 0;
  const nums = [...new Set(strip(field(box, 'career_number')).match(/\b\d{1,2}\b/g) || [])], years = Object.keys(m.r).map(Number).sort((a, b) => a - b), got = {};
  for (const y of years) {
    const p = line[i + y + m.r[y]], c = p ? p.num.match(/\d{1,2}/g) || [] : [], u = [...new Set(c)];
    if (u.length === 1 && (!nums.length ? !p.loose : nums.includes(u[0]))) got[y] = [u[0], 'r'];
    else if (u.length === 1 && nums.length) { stat.clash++; stat.clashes.push(`${m.n} ${y} ${m.r[y]} roster ${u[0]} page ${nums}`); }
    else if (u.length > 1) { /* two numbers that season: not clear, so blank */ }
    else if (nums.length === 1) got[y] = [nums[0], 'i'];
    else { const q = [...new Set((wdNum[i] || []).filter(q => q.t === teams[m.r[y]].full && (!q.s || q.s <= y + 1) && (!q.e || q.e >= y + 1)).map(q => q.n))]; if (q.length === 1 && (!nums.length || nums.includes(q[0]))) got[y] = [q[0], 'w']; }
  }
  years.forEach((y, k) => { const a = years[k - 1], b = years[k + 1]; if (a && m.r[a] === m.r[y] && got[a]?.[1] === 'r' && got[y]?.[1] === 'r') { pairs++; if (got[a][0] === got[y][0]) sameNext++; } const p = line[i + y + m.r[y]]; if (!got[y] && (!p || (p.num.match(/\d{1,2}/g) || []).length > 1 && got[a] && p.num.match(/\d{1,2}/g).includes(got[a][0])) && a && b && m.r[a] === m.r[y] && m.r[b] === m.r[y] && got[a] && got[b] && got[a][0] === got[b][0]) got[y] = [got[a][0], 'n']; });
  let runs = '', prev = ''; for (const y of years) { const g = got[y], v = g ? (g[0] === '00' ? 'oo' : g[0].padStart(2, '0')) + g[1] : '---'; tally[g ? g[1] : 'blank']++; if (v !== prev) runs += Y(y) + v; prev = v; }
  out.push([i, h ? A62[h - 62] : '-', lb ? A62[Math.floor(lb / 62)] + A62[lb % 62] : '--', runs, page[i].t === m.n ? '' : page[i].t]);
}
/* hand set */
const N = {}; for (const i in men) (N[flat2(men[i].n)] ||= []).push(i); function flat2(s) { return s.replace(/\u0131/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, ''); }
const hand = {}, bad = []; for (const l of fs.readFileSync(HERE + 'looks-hand.txt', 'utf8').split('\n')) {
  if (!l || l[0] === '#') continue; const k = l.indexOf(': '), who = l[0] === '=' ? l.slice(k + 2).split(', ') : [l.slice(0, k)], spec = l[0] === '=' ? l.slice(2, k) : l.slice(k + 2), [base, ...ch] = spec.split(' | '), [t, h, c, b, g = ''] = base.split(' ');
  const code = t + h + c + b + g.replace('.', '') + ch.map(x => { const [yy, ...q] = x.split(' '), [a, z] = yy.split('-').map(Number), o = Object.fromEntries(q.map(s => [s[0], s.slice(1).replace('.', '')])); if (!(a <= z)) bad.push('years: ' + l); return '|' + A62[Math.max(0, a - 1973)] + Y(z) + ['h', 'c', 'b', 'g'].filter(s => s in o).map(s => s + o[s]).join(''); }).join('');
  for (const n of who) { const [nm, id] = n.split('@'), m = id ? [id] : N[flat2(nm)] || []; if (m.length !== 1 || !men[m[0]]) bad.push((m.length ? 'more than one ' : 'nobody called ') + n); else if (hand[m[0]]) bad.push('twice: ' + n); else hand[m[0]] = code; }
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
fs.writeFileSync(HERE + '../looks-data.js', `/* Made by tools/build-looks.mjs. Do not edit by hand: change tools/looks-hand.txt and run it again. looks.js reads this.
   men: id, height, weight, number runs, page title when it is not his name. Same order as RAW.men in data.js. hand: set by hand, no photos. */
window.LOOKS=${JSON.stringify({ src: { h: 'his encyclopedia page, or Wikidata', r: 'the club season page roster', i: 'his encyclopedia page', w: 'Wikidata', n: 'the seasons either side at the same club' }, men: out.map(r => r.join('|').replace(/\|$/, '')).join('\n'), hand: { by: 'hand', d: hand } })};\n`);
fs.writeFileSync(C + 'build-report.json', JSON.stringify(stat, null, 1));
console.log(out.length + ' men (' + inGame + ' in the game), ' + Object.keys(hand).length + ' set by hand, ' + (fs.statSync(HERE + '../looks-data.js').size / 1024).toFixed(0) + ' KB'); console.log('number from', tally); console.log('rosters read ' + (Object.keys(rost).length - stat.noParse.length) + ', not readable ' + stat.noParse.length + ', number clashes left blank ' + stat.clash + ', same number next season ' + (sameNext / pairs * 100).toFixed(1) + '% of ' + pairs);
