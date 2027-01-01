/* Run The Pub: what a new pub starts with when its account has others. Pure, and only the server asks. */
import * as LAB from '../../bar/lab.js';

/* THE NEXT PUB (bar/WHY.md, "The next pub"): what a new one starts with, from the labs of the others. Drinks with their scores and none of the counts or awards */
export function carryFrom(cfg, labs) {
  const all = [], cl = new Set(), book = new Set(); for (const l of labs) if (l) { const L = LAB.tidy(l); for (const c of L.cl || []) cl.add(c); for (const k of (L.book || '').match(/../g) || []) book.add(k); for (const d of L.d) if (LAB.readable(cfg, d) && LAB.totalOf(d) && !all.some(o => o.d.nm.toLowerCase() === d.nm.toLowerCase())) all.push({ d, L }); }
  const top = all.slice().sort((a, b) => LAB.totalOf(b.d) - LAB.totalOf(a.d)).slice(0, cfg.originals.carry), keep = all.filter(a => top.includes(a)); if (!keep.length && !cl.size) return null;
  const at = (L, id) => { const i = keep.findIndex(a => a.L === L && a.d.id === id); return i < 0 ? null : 'h' + (i + 1); };
  const d = keep.map(({ d, L }, i) => { const o = { id: 'h' + (i + 1), nm: d.nm, k: 'c' }; for (const k of ['l', 'b', 't', 'i', 'g', 'r', 'a', 'x', 'z', 'h', 'cut']) if (d[k] !== undefined) o[k] = d[k]; const f = d.o && at(L, d.o); return { ...o, w: 1, ...(f ? { o: f } : {}), sold: 0, pf: 0, c: d.c.slice() }; });
  return { n: d.length, d, ...(d.length ? { from: d.length } : {}), ...(cl.size ? { cl: LAB.classicsOf(cfg).filter(c => cl.has(c)) } : {}), ...(book.size ? { book: [...book].join('') } : {}) };
}
