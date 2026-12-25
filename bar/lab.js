/* Run The Pub: ORIGINALS, the drinks a pub made up itself. Rules, one file, and both sides run it: the page and the server.
 *
 * `sim.js` has to stay small for the first load and whole for the server, so what only a pub with a `lab` needs is here and plugs in (`plugLab`). The server
 * plugs it in as it starts. The page asks for it through late.js, and a pub with a `lab` never begins a night before it has come (`needLab` in main.js).
 * It is as pure as the sim: no clock, no DOM, no dice of its own, sums and comparisons only. It imports nothing.
 *
 * `bar.lab` is { n: drinks ever started, d: [a drink, ...] } and `layout.house` is { a line: a drink's id }. A drink is
 *   { id: 'h3', nm: its name, k: 'c' (a cocktail), l: 'rail' when it is a long one for the speed rail, b: the spirit, t: the direction, i: [[ingredient, parts], ...],
 *     g: the glass, r: the garnish, z: 1 kick pushed, -1 smoothed out, c: [the four critics' scores], sold, pf, at }
 * An Original is never in `layout.menu`: a page from before this would look there, find a drink it has never heard of and stop. */

/* what a pour of each costs, and what it is in a glass. An ingredient that is not here cannot be in an Original (yet) */
export const SPIRITS = { vodka: 1, gin: 1, rum: 1, tequila: 1, whiskey: 1, bourbon: 1, rye: 1 };
export const PARTNERS = {
  lime: ['sour', 0.2], lemon: ['sour', 0.2], cranberry: ['sour', 0.2], syrup: ['sweet', 0.1], triplesec: ['sweet', 0.5], coffee: ['sweet', 0.6], sweetverm: ['sweet', 0.4],
  dryverm: ['bitter', 0.4], campari: ['bitter', 0.5], aperol: ['bitter', 0.5], bitters: ['bitter', 0.1], espresso: ['bitter', 0.4],
  cola: ['long', 0.2], soda: ['long', 0.1], tonic: ['long', 0.2], gingerale: ['long', 0.2], gingerbeer: ['long', 0.3], bubbly: ['long', 0.8],
};
/* the eight directions: who loves it, and what it makes the pub read as */
export const WAYS = {
  bright: [['date', 'bach'], 'cocktail'], garden: [['date', 'wine'], 'wine'], tropical: [['bach', 'party'], 'party'], sweet: [['party', 'date'], 'party'],
  bitter: [['cocktail', 'wine'], 'cocktail'], spiced: [['regular', 'afterwork'], 'pub'], smoky: [['cocktail', 'regular'], 'dive'], midnight: [['cocktail', 'party'], 'lounge'],
};
export const GLASSES = ['rocks', 'tall', 'mug', 'martini', 'coupe', 'wine'];
/* the listed price goes by the critics' total: [at least, on a cocktail line, on the rail]. Before they have been in it is the first row */
export const PRICES = [[0, 12, 9], [20, 13, 10], [26, 14, 11], [31, 15, 12], [36, 16, 13]];
export const RULES = { pour: 0.8, buzz: { shaker: 20, rail: 18 }, like: { base: 0.8, per: 25, love: 0.6, max: 3 }, tag: { shaker: 2, rail: 1 }, parts: 8 };

/* the best this many are kept, and no night sells more of one than this (a moved pub is held to both) */
export const KEEP = 24, SOLD_MOST = 60;

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), cents = (n) => Math.round(n * 100) / 100;
/* the critics' total out of 40, 0 before they have been in */
export const totalOf = (d) => (Array.isArray(d.c) && d.c.length === 4 && d.c.every(n => Number.isInteger(n) && n >= 1 && n <= 10) ? d.c.reduce((a, b) => a + b, 0) : 0);

/* can this game pour it? One it cannot read (made by a newer page) is kept as it is and not poured */
export function readable(cfg, d) {
  if (d.k !== 'c' || typeof d.nm !== 'string' || !d.nm || !has(WAYS, d.t) || !GLASSES.includes(d.g) || !Array.isArray(d.i) || d.i.length < 2 || d.i.length > 4) return false;
  const seen = [];
  for (let n = 0; n < d.i.length; n++) {
    const p = d.i[n]; if (!Array.isArray(p) || typeof p[1] !== 'number' || !(p[1] > 0 && p[1] <= RULES.parts) || seen.includes(p[0]) || !has(cfg.ingredients, p[0]) || !has(n ? PARTNERS : SPIRITS, p[0])) return false;
    seen.push(p[0]);
  }
  return true;
}
/* built over ice when it is long, shaken with a sour or espresso, else stirred */
export function howOf(i) { const is = (r) => i.some(p => PARTNERS[p[0]] && PARTNERS[p[0]][0] === r); return is('long') ? 'build' : is('sour') || i.some(p => p[0] === 'espresso') ? 'shake' : 'stir'; }

/* A DRINK AS A ROW OF `CONFIG.drinks`: from here on it is a drink like any other, and grading, glasses, tips, buzz, hires and crowds work as they are.
   `own` marks it: the coasters leave it out, and it can only be put on a line through `layout.house` */
export function rowOf(cfg, d) {
  const line = d.l === 'rail' ? 'rail' : 'shaker', T = totalOf(d), R = RULES, [love, vibe] = WAYS[d.t], likes = {}, tags = { cocktail: R.tag[line] };
  let price = 0; for (const p of PRICES) if (T >= p[0]) price = p[line === 'rail' ? 2 : 1];
  let cost = R.pour + SPIRITS[d.i[0][0]]; for (const p of d.i.slice(1)) cost += PARTNERS[p[0]][1];
  for (const k in cfg.patrons.kinds) likes[k] = cents(Math.min(R.like.max, R.like.base + T / R.like.per + (love.includes(k) ? R.like.love : 0)));
  tags[vibe] = (tags[vibe] || 0) + 1;
  return { name: d.nm, recipe: d.i.map(p => [p[0], p[1]]), how: howOf(d.i), glass: line === 'rail' ? 'tall' : d.g, price, buzz: R.buzz[line] + (d.z === 1 ? 1 : d.z === -1 ? -1 : 0),
    kind: line === 'rail' ? 'mixed' : 'cocktail', line, cost: cents(cost), likes, tags, own: 1 };
}
/* every one this pub has that can be poured, by id: what `cfgFor` lays into the night's own copy of the drinks */
export function rows(cfg, lab) { const out = {}; for (const d of tidy(lab).d) if (readable(cfg, d)) out[d.id] = rowOf(cfg, d); return out; }

/* A LAB AS IT WAS SAVED, mended. Nothing is ever dropped for being strange: a drink from a newer page stays as it is, and so does any field this one does not know.
   What is not a drink at all, or has a number another one has, goes */
export function tidy(lab) {
  const seen = new Set(), d = (Array.isArray(lab.d) ? lab.d : []).filter(o => o && typeof o === 'object' && /^h[1-9]\d{0,5}$/.test(o.id) && !seen.has(o.id) && seen.add(o.id));
  let n = Number.isInteger(lab.n) && lab.n > 0 ? lab.n : 0; for (const o of d) n = Math.max(n, +o.id.slice(1));
  return { ...lab, n, d };
}
