/* Run The Pub: the sums behind the making of a drink, and nothing else. No drawing, no page, no three: `making.js` and `awardsnight.js` ask for it
 * (`late`), and `test/making.test.mjs` runs it in node. */

export const STATS = ['taste', 'looks', 'kick', 'twist'];
export const clamp = (k, a = 0, b = 1) => Math.max(a, Math.min(b, k));
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
export const easeOut = (k) => 1 - Math.pow(1 - clamp(k), 3);
/* out past the end a little and back: how things arrive here */
export const back = (k, s = 1.5) => { k = clamp(k) - 1; return 1 + (s + 1) * k * k * k + s * k * k; };
export const mix = (a, b, k) => a + (b - a) * k;
/* up over `a` seconds, held, down over the last `b` of `n` */
export const swell = (t, n, a, b = a) => ease(t / a) * ease((n - t) / b);

/* how full a glass on the meter stands: the same curve as the bars on a drink's page (labpage.js `stats`), so the two never disagree */
export const fillOf = (x) => clamp(1.03 * x / (x + 50));

/* `v` points shared out over `n` that fly, whole ones, the odd ones first. Nobody flies with nothing */
export function split(v, n) {
  v = Math.max(0, Math.round(v)); n = Math.max(1, Math.min(Math.round(n) || 1, v || 1));
  return Array.from({ length: n }, (_, i) => Math.floor(v / n) + (i < v % n ? 1 : 0));
}

/* THE METER NEVER GETS AHEAD OF THE POINTS. The rules add a point the moment somebody has the idea. The page shows it when it lands. So what is shown is
   what the rules say less what is still in the air, and once the air is empty the two are the same, whatever was missed on the way. */
export function createTally(x) {
  const T = { x: (x || [0, 0, 0, 0]).slice(0, 4), air: [0, 0, 0, 0],
    set(to) { for (let i = 0; i < 4; i++) T.x[i] = Math.max(0, +to[i] || 0); },
    fly(i, v) { T.air[i] += v; },
    land(i, v) { T.air[i] = Math.max(0, T.air[i] - v); },
    ground() { T.air.fill(0); },
    shown: (i) => Math.max(0, T.x[i] - T.air[i]),
    all: () => T.x.map((_, i) => T.shown(i)) };
  return T;
}

/* A POINT IN THE AIR: up off whoever had it, a breath, and away to its glass, over the rim and in. `k` runs 0 to 1. Gives [x, y, how big] */
export const HOP = 0.34, REST = 0.46;
export function flight(k, x0, y0, x1, y1, hop = 44, lean = 0) {
  if (k <= REST) { const h = back(k / HOP, 1.9), s = clamp(k / (HOP * 0.6)); return [x0 + lean * easeOut(k / REST), y0 - hop * h, back(s, 2.4)]; }
  const u = clamp((k - REST) / (1 - REST)), e = u * u * (2.2 - 1.2 * u), ax = x0 + lean, ay = y0 - hop, cx = mix(ax, x1, 0.62), cy = Math.min(ay, y1) - 46 - Math.abs(x1 - ax) * 0.06;
  const a = (1 - e) * (1 - e), b = 2 * e * (1 - e), c = e * e;
  return [a * ax + b * cx + c * x1, a * ay + b * cy + c * y1, mix(1, 0.62, e)];
}

/* SEVERAL THINGS AT ONCE ARE ONE CARD. `list` is [{ kind: 'classic' | 'unlock', id, name, line }]. A classic found is the headline, and what it opened
   goes under it. The same thing told twice is told once. */
export function stackOf(list, most = 6) {
  const seen = new Set(), L = list.filter(e => { const k = e.kind + ':' + e.id; return seen.has(k) ? false : seen.add(k); });
  const classics = L.filter(e => e.kind === 'classic'), rest = L.filter(e => e.kind !== 'classic');
  return { classics, news: rest.slice(0, most), more: Math.max(0, rest.length - most),
    head: classics.length === 1 ? 'You found the ' + classics[0].name : classics.length ? listOf(classics.map(c => c.name)) : '',
    sub: rest.length ? 'New: ' + listOf(rest.slice(0, most).map(e => e.name.toLowerCase()).concat(rest.length > most ? [(rest.length - most) + ' more'] : [])) : '' };
}
/* gin, rum and tonic */
export const listOf = (w) => w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1];

/* AWARDS NIGHT: who came where. The best score first. Yours goes ahead of a rival's on a tie (the house is kind), and two rivals level keep their order.
   `entries` is [{ name, drink, score, mine }] */
export const placesOf = (entries) => entries.map((e, i) => [e, i]).sort((a, b) => b[0].score - a[0].score || !!b[0].mine - !!a[0].mine || a[1] - b[1]).map(([e], i) => ({ ...e, place: i + 1 }));
export const ordinal = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/* when each thing happens on the stage, in seconds from the curtain. `last` is the place counted down first (5) */
export const NIGHT = { open: 1.5, each: 0.95, roll: 2.3, after: 3.1 };
export function beats(n) {
  const out = []; let t = NIGHT.open; for (let p = n; p > 2; p--) { out.push([t, p]); t += NIGHT.each; }
  const roll = t, win = t + NIGHT.roll; return { calls: out, roll, win, end: win + NIGHT.after };
}

/* WHICH WAY IT IS MADE, when the rules do not say (`p.m`): citrus is shaken, mint is muddled, an orange peel is flamed over a short one, all spirit is stirred, the rest is built */
export const WAYS = ['build', 'shake', 'stir', 'muddle', 'flame'];
export function wayOf(p) {
  if (!p) return 'build'; for (const w of [p.h, p.m]) if (WAYS.includes(w)) return w; const i = p.i || [], has = (...a) => a.some(x => i.includes(x));
  return has('mint') ? 'muddle' : has('lemon', 'lime', 'cranberry') ? 'shake' : p.r === 'orange' && p.g !== 'tall' ? 'flame' : has('soda', 'cola', 'tonic', 'gingerale', 'gingerbeer', 'bubbly') ? 'build' : 'stir';
}
