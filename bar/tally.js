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
  const T = { x: (x || [0, 0, 0, 0]).slice(0, 4), air: [0, 0, 0, 0], was: [0, 0, 0, 0],   // `was`: what it has read already. It never reads less, however late the rules count a point
    set(to) { for (let i = 0; i < 4; i++) T.x[i] = Math.max(0, +to[i] || 0); },
    fly(i, v) { T.air[i] += v; },
    land(i, v) { T.air[i] = Math.max(0, T.air[i] - v); },
    ground() { T.air.fill(0); },
    shown: (i) => (T.was[i] = Math.max(T.was[i], T.x[i] - T.air[i])),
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

/* a camera that holds all of `pts` ([x, y, height, radius in metres]) in `rect` of the screen ([left, top, right, bottom], `W` by `H`), as near as it can. `a`: the side of them it is on, `tilt`: how far it looks down.
 * Gives where it is and looks as render.js wants it (`look` is a place, and `at` is how far from it in metres), and `px(x, y, h)`: where a place is on the screen, and how many pixels a metre is there */
export function fit({ a, tilt, fov, W, H, pts, rect, min = 3 }) {
  const w = ([x, y, h]) => [(x - 4) / 0.8, h, (7 - y) / 0.8], s = ([x, y, z]) => [x * 0.8 + 4, 7 - z * 0.8, y], F = H / 2 / Math.tan(fov * Math.PI / 360), c = Math.cos(tilt), d = [Math.cos(a) * c, Math.sin(tilt), -Math.sin(a) * c], l = Math.hypot(d[0], d[2]), r = [d[2] / l, 0, -d[0] / l], u = [r[2] * d[1], r[0] * d[2] - r[2] * d[0], -r[0] * d[1]];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], P = pts.map(p => [w(p), p[3] || 0]), T = [0, 1, 2].map(k => P.reduce((n, p) => n + p[0][k], 0) / P.length); let D = 8;
  const at = () => T.map((v, k) => v + d[k] * D), see = (p) => { const C = at(), v = p.map((q, k) => q - C[k]), z = -dot(v, d); return [W / 2 + F * dot(v, r) / z, H / 2 - F * dot(v, u) / z, F / z]; };
  for (let n = 0; n < 40; n++) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [p, R] of P) { const [x, y, k] = see(p); x0 = Math.min(x0, x - R * k); x1 = Math.max(x1, x + R * k); y0 = Math.min(y0, y - R * k); y1 = Math.max(y1, y + R * k); }
    const X = ((x0 + x1) - (rect[0] + rect[2])) / 2 * D / F, Y = ((y0 + y1) - (rect[1] + rect[3])) / 2 * D / F; for (let k = 0; k < 3; k++) T[k] += r[k] * X - u[k] * Y; D = Math.max(min, D * Math.max((x1 - x0) / (rect[2] - rect[0]), (y1 - y0) / (rect[3] - rect[1])) ** 0.8);
  }
  const L = s(T); return { at: [L[0] + d[0] * D, L[1] - d[2] * D, L[2] + d[1] * D], look: L, fov, D, px: (x, y, h) => see(w([x, y, h])) };
}
/* where up to seven stand, the front ones first and from the middle out. On a tall screen two or three rows, on a wide one a row, or two from five up. Whoever is behind stands on beer crates. [x, y, lift, row] */
export function placesFor(n, tall) {
  const rows = tall ? [[1], [2], [2, 1], [2, 2], [2, 2, 1], [2, 2, 2], [2, 3, 2]][n - 1] : [[1], [2], [3], [4], [3, 2], [3, 3], [4, 3]][n - 1], mid = 6.55, out = [], up = tall ? 0.66 : 0.56;
  rows.forEach((m, k) => { const wide = tall ? (m > 2 ? 0.62 : n < 3 ? 0.62 : 0.68) : 0.76, off = !tall && m === rows[0] && k ? 0.5 : 0, row = Array.from({ length: m }, (_, i) => [tall ? 1.6 - k * 0.33 : 1.55 - k * 0.45, mid + (i - (m - 1) / 2 + off) * wide, k * up]); out.push(...row.sort((p, q) => Math.abs(p[1] - mid) - Math.abs(q[1] - mid) || p[1] - q[1]).map(p => [...p, k])); });
  return out;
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

/* a number from 0 to 1 that is always the same for the same things: the drawing's own dice, so a session watched twice is the same session, and no two are alike */
export function diceOf(...a) {
  let h = 2166136261; for (const c of a.join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/* WHEN EACH IDEA COMES, in seconds from where `beats` begin: [{ t, pay }], and `end`. It starts slow and picks up. A held breath (`run` or `hush`) lasts from `t` to `pay`, and its length
   never says which of the two it is: it is thrown before that is looked at. `part` is how much of a session these are (a question cuts it in two), `lead` is before the first */
export const SESSION = { body: 15, open: 1.7, pours: 2.1, close: 3 };
export function pace(beats, { seed = '', at = 0, part = 1, lead = 0 } = {}) {
  const held = beats.filter(b => b.run || b.hush).length, z = held > 2 ? 0.8 : 1, H = beats.map((b, i) => (b.run || b.hush ? (2.2 + diceOf(seed, 'held', at + i) * 1.1) * z : 0)), after = 1.7 * z, sips = beats.filter(b => b.sip).length * 0.7, plain = beats.length - held;
  const left = SESSION.body * part - lead - H.reduce((a, b) => a + b, 0) - held * after - sips, budget = clamp(left, plain * 0.38, plain * 1.75), w = []; let k = 0; for (const b of beats) w.push(b.run || b.hush ? 0 : mix(1.6, 0.6, plain > 1 ? k++ / (plain - 1) : 0.4)); const all = w.reduce((a, b) => a + b, 0) || 1, out = []; let t = lead;
  beats.forEach((b, i) => { if (H[i]) { out.push({ t, pay: t + H[i] }); t += H[i] + after; } else { out.push({ t, pay: t + (b.sip ? 0.7 : 0) }); t += w[i] / all * budget + (b.sip ? 0.7 : 0); } });
  return { at: out, end: t };
}
/* how near a glass is to the best one so far: 0 a long way off, 1 at the line. Nothing once it is past, and nothing with no line to beat */
export const nearTo = (x, best) => !best || x >= best ? 0 : clamp(1 - (best - x) / Math.max(4, best * 0.16));
