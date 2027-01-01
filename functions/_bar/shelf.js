/* Run The Pub: the recipe book as it is stored.
 *
 * A pub keeps every drink it ever finished, and a stored pub has to stay under the 32,000 bytes its table takes (`bar_bars_bar_ck` in supabase/193_bar.sql).
 * A drink written out in full is about 560 of those bytes, so a well furnished pub would have filled up at about twenty, and from then on no night of it could
 * be filed. So a pub with more than a few has the ones that are off the menu written small, one short line each (about 80 bytes), in `lab.shelf`. It is done on
 * the way into the database and undone on the way out (db-supabase.js), and nothing else ever sees it: not the rules, not the page.
 *
 * NOTHING IS LOST BY IT. A drink that does not come back word for word is left written out, and so is one this game does not know. A line it cannot read
 * stays in `shelf` as it is. A word that is not in WORDS is written as it is, so a new spirit needs nothing here. New WORDS and new PARTS go at the END: the
 * place of each is what is stored. */
export const FEW = 8;
const PARTS = 'id nm l b t g r a i x c at sold pf on f fa w z rn h o cut'.split(' '), MARKS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789abcdefghijklmnopqrstuvwxyz';
const WORDS = ('vodka gin rum tequila whiskey bourbon rye lime lemon cranberry syrup triplesec coffee sweetverm dryverm campari aperol bitters espresso cola soda tonic gingerale gingerbeer bubbly '
  + 'bright garden tropical sweet bitter spiced smoky midnight rocks tall mug martini coupe wine orange cherry mint salt cinnamon taste looks kick twist rail build shake stir muddle flame').split(' ');
const mark = (w) => { const i = WORDS.indexOf(w); return i < 0 ? w : MARKS[i]; }, word = (m) => (m.length > 1 ? m : WORDS[MARKS.indexOf(m)]), b36 = (n) => n.toString(36), n36 = (t) => parseInt(t, 36);
/* its number, its name, six words, what is poured (halves, so a dash of bitters is 1), its four stats, its four scores, then a number each */
const HOW = { id: [(v) => v.slice(1), (t) => 'h' + t], h: [mark, word], cut: [mark, word], o: [(v) => v.slice(1), (t) => 'h' + t], nm: [(v) => v, (t) => t], i: [(v) => v.map(p => mark(p[0]) + b36(p[1] * 2)).join(':'), (t) => t.split(':').map(p => [word(p.slice(0, -1)), n36(p.slice(-1)) / 2])], x: [(v) => v.map(b36).join(':'), (t) => t.split(':').map(n36)], c: [(v) => v.map(b36).join(''), (t) => [...t].map(n36)] };
const how = (j) => HOW[PARTS[j]] || (j < 8 ? [mark, word] : [b36, n36]);
const write = (d) => PARTS.map((k, j) => (d[k] === undefined ? '' : how(j)[0](d[k]))).join().replace(/,+$/, '');
const read = (s) => { const d = { k: 'c' }; s.split(',').forEach((t, j) => { if (t) d[PARTS[j]] = how(j)[1](t); }); return d; };
function small(d) {
  try { const s = write(d), o = read(s); if (s.includes(';')) return ''; for (const k in { ...d, ...o }) if (JSON.stringify(d[k]) !== JSON.stringify(o[k])) return ''; return s; } catch (e) { return ''; }
}
const whole = (s) => { try { const d = read(s); return write(d) === s && /^h[1-9]\d*$/.test(d.id) && d.i && d.c ? d : null; } catch (e) { return null; } };

/* on the way in. What is on the menu, and what the critics have not tried, stays written out */
export function pack(bar) {
  const L = bar && bar.lab; if (!L || !Array.isArray(L.d) || L.d.length <= FEW) return bar;
  const on = Object.values(bar.layout && bar.layout.house || {}), d = [], away = L.shelf ? [L.shelf] : [];
  for (const o of L.d) { const s = !o || on.includes(o.id) || !o.c ? '' : small(o); if (s) away.push(s); else d.push(o); }
  return away.length ? { ...bar, lab: { ...L, d, shelf: away.join(';') } } : bar;
}
/* on the way out: the book in the order it was made */
export function unpack(bar) {
  const L = bar && bar.lab; if (!L || typeof L.shelf !== 'string') return bar;
  const d = Array.isArray(L.d) ? L.d.slice() : [], left = [];
  for (const s of L.shelf.split(';')) { const o = whole(s); if (!o) left.push(s); else if (!d.some(q => q && q.id === o.id)) d.push(o); }
  const no = (o) => (o && +String(o.id).slice(1)) || 0, lab = { ...L, d: d.sort((a, b) => no(a) - no(b)) };
  if (left.length) lab.shelf = left.join(';'); else delete lab.shelf;
  return { ...bar, lab };
}
