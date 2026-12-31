/* Run The Pub: ORIGINALS, the drinks a pub made up itself. (WHY.md) */

/* (WHY.md) */
let T = null;
export function lend(tools) { T = tools; }

/* THE EIGHT DIRECTIONS (WHY.md) */
export const WAYS = {
  bright: [['date', 'bach'], 'cocktail'], garden: [['date', 'wine'], 'wine'], tropical: [['bach', 'party'], 'party'], sweet: [['party', 'date'], 'party'],
  bitter: [['cocktail', 'wine'], 'cocktail'], spiced: [['regular', 'afterwork'], 'pub'], smoky: [['cocktail', 'regular'], 'dive'], midnight: [['cocktail', 'party'], 'lounge'],
};
const WAY = Object.keys(WAYS);
/* THE SPIRITS (WHY.md) */
export const SPIRITS = {
  vodka: [1, [2, 1, 1, 1, 0, 0, -2, 2], ['espresso', 'cranberry', 'coffee'], ['sweetverm', 'campari']], gin: [1, [2, 2, 0, -2, 2, 0, 0, -2], ['tonic', 'campari', 'dryverm'], ['cola', 'coffee']],
  rum: [1, [1, 0, 2, 2, -2, 1, 0, 1], ['lime', 'cola'], ['dryverm', 'campari']], tequila: [1, [2, 1, 2, 0, 0, 0, 1, -2], ['lime', 'triplesec'], ['cola', 'sweetverm']],
  whiskey: [1, [1, 0, -2, 1, 0, 2, 1, 0], ['lemon', 'gingerale'], ['cranberry', 'tonic']], bourbon: [1, [0, 0, -2, 2, 1, 2, 1, 1], ['bitters', 'sweetverm'], ['tonic', 'lime']],
  rye: [1, [0, -2, -2, 0, 2, 2, 1, 1], ['sweetverm', 'bitters', 'campari'], ['cranberry']],
};
/* THE PARTNERS (WHY.md) */
export const PARTNERS = {
  lime: ['sour', 0.2, 1, ['bright', 'tropical'], ['midnight']], lemon: ['sour', 0.2, 1, ['bright', 'garden'], ['midnight']], cranberry: ['sour', 0.2, 2, ['bright'], ['smoky']],
  syrup: ['sweet', 0.1, 1, ['sweet'], ['bitter']], triplesec: ['sweet', 0.5, 1, ['bright', 'sweet'], []], coffee: ['sweet', 0.6, 1, ['midnight', 'sweet'], ['bright', 'tropical']], sweetverm: ['sweet', 0.4, 1, ['spiced', 'bitter'], ['tropical']],
  dryverm: ['bitter', 0.4, 1, ['garden'], ['tropical', 'sweet']], campari: ['bitter', 0.5, 1, ['bitter', 'smoky'], ['sweet']], aperol: ['bitter', 0.5, 1, ['bitter', 'bright'], ['midnight']], bitters: ['bitter', 0.1, 0.5, ['spiced', 'bitter'], []], espresso: ['bitter', 0.4, 2, ['midnight', 'smoky'], ['bright', 'tropical', 'garden']],
  cola: ['long', 0.2, 3, ['midnight', 'spiced'], ['garden'], 'sweet'], soda: ['long', 0.1, 3, ['bright', 'garden'], ['sweet']], tonic: ['long', 0.2, 3, ['garden', 'bitter'], ['sweet', 'midnight'], 'bitter'],
  gingerale: ['long', 0.2, 3, ['sweet', 'spiced'], [], 'sweet'], gingerbeer: ['long', 0.3, 3, ['spiced', 'smoky'], ['garden'], 'sweet'], bubbly: ['long', 0.8, 3, ['garden', 'midnight'], ['smoky']],
};
export const GLASSES = ['rocks', 'tall', 'mug', 'martini', 'coupe', 'wine'], LONG = ['tall', 'mug', 'wine'];
export const GARNISH = { lime: ['bright', 'tropical'], lemon: ['bright', 'garden', 'bitter'], orange: ['bitter', 'spiced'], cherry: ['sweet', 'midnight'], mint: ['garden', 'tropical'], salt: ['bright', 'smoky'], cinnamon: ['spiced', 'smoky'], coffee: ['midnight'] };
/* RULES 9: how it is made. Add to the end */
export const TECHS = ['build', 'shake', 'stir', 'muddle', 'flame'];
export const STATS = ['taste', 'looks', 'kick', 'twist'];
/* (WHY.md) */
export const WORDS = [['great', 5, [1.35, 1.15, 1.1, 1.1]], ['good', 3, [1.15, 1.05, 1.05, 1]], ['fine', 1, [1, 1, 1, 1]], ['odd', -99, [0.7, 0.9, 1, 1.4]]];
const POURS = { 2: 1, 3: 1.1, 4: 1.2 };
/* (WHY.md) */
export const PRICES = [[0, 12, 9], [20, 13, 10], [26, 14, 11], [31, 15, 12], [36, 16, 13]];
export const RULES = { pour: 0.8, spirit: 3, buzz: { shaker: 20, rail: 18 }, like: { base: 0.8, per: 25, love: 0.6, max: 3 }, tag: { shaker: 2, rail: 1 }, parts: 8 };
/* AN IDEA (WHY.md) */
export const IDEA = { base: 2, per: 0.8, you: 5, aim: 0.2, trained: 1.1, rushed: 0.6, flow: 1.25, streak: 3, dress: [0.8, 1, 1.2], again: 0.6, taste: 3 };
/* THE TWO SMALL QUESTIONS (WHY.md) */
export const ASKS = [{ push: [0.85, 1, 1.6, 1], smooth: [1.3, 1, 0.7, 1], leave: [1, 1, 1, 1] }, { dress: [1, 1.6, 1, 1], odd: [0.8, 1, 1, 1.6], simple: [1.15, 1, 1, 1] }];
/* THE FOUR CRITICS (WHY.md) */
export const CRITICS = [['hettie', [0.55, 0.15, 0.1, 0.2]], ['barnaby', [0.35, 0.05, 0.45, 0.15]], ['odette', [0.25, 0.5, 0.05, 0.2]], ['iggy', [0.2, 0.15, 0.15, 0.5]]];
const JUDGE = { curve: [10.3, 50], cup: 0.5, mood: 1.6, cosy: 0.5, oddOff: -0.5, cheap: 0.5, dear: -1, gap: 2, dressed: 1, bare: -1, newTry: 0.5, odd: 1, copy: -2, last: 3, first: 1, floor: 3 };
/* (WHY.md) */
const TASTER = { regular: 0, date: 1, wine: 1, fans: 2, party: 2, bach: 2, afterwork: 3, cocktail: 3 };
/* (WHY.md) */
export const KEEP = 24, SOLD_MOST = 60, NIGHT_MOST = 400;   // points one stat can get in a night

const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), cents = (n) => Math.round(n * 100) / 100;
/* (WHY.md) */
export const totalOf = (d) => (Array.isArray(d.c) && d.c.length === 4 && d.c.every(n => Number.isInteger(n) && n >= 1 && n <= 10) ? d.c.reduce((a, b) => a + b, 0) : 0);

/* (WHY.md) */
export function readable(cfg, d) {
  if (d.k !== 'c' || typeof d.nm !== 'string' || !d.nm || !has(WAYS, d.t) || !GLASSES.includes(d.g) || !Array.isArray(d.i) || d.i.length < 2 || d.i.length > 4) return false;
  const seen = [];
  for (let n = 0; n < d.i.length; n++) {
    const p = d.i[n]; if (!Array.isArray(p) || typeof p[1] !== 'number' || !(p[1] > 0 && p[1] <= RULES.parts) || seen.includes(p[0]) || !has(cfg.ingredients, p[0]) || !has(n ? PARTNERS : SPIRITS, p[0])) return false;
    seen.push(p[0]);
  }
  return true;
}
/* (WHY.md) */
export function howOf(i) { const is = (r) => i.some(p => PARTNERS[p[0]] && PARTNERS[p[0]][0] === r); return is('long') ? 'build' : is('sour') || i.some(p => p[0] === 'espresso') ? 'shake' : 'stir'; }

/* A DRINK AS A ROW OF (WHY.md) */
export function rowOf(cfg, d) {
  const line = d.l === 'rail' ? 'rail' : 'shaker', T = totalOf(d), R = RULES, [love, vibe] = WAYS[d.t], likes = {}, tags = { cocktail: R.tag[line] };
  const F = cfg.originals.fame, rail = line === 'rail' ? 1 : 0; let price = 0; if (d.w && F) price = F.price[rungOf(d)][rail]; else for (const p of PRICES) if (T >= p[0]) price = p[rail + 1];
  let cost = R.pour + SPIRITS[d.i[0][0]][0]; for (const p of d.i.slice(1)) cost += PARTNERS[p[0]][1];
  for (const k in cfg.patrons.kinds) likes[k] = cents(Math.min(R.like.max, R.like.base + T / R.like.per + (love.includes(k) ? R.like.love : 0)));
  tags[vibe] = (tags[vibe] || 0) + 1;
  return { name: d.nm, recipe: d.i.map(p => [p[0], p[1]]), how: howOf(d.i), glass: line === 'rail' && (!cfg.originals.unlock || !forRail(d.i.map(q => q[0]).slice(1), d.g)) ? 'tall' : d.g, price, buzz: R.buzz[line] + (d.z === 1 ? 1 : d.z === -1 ? -1 : 0),
    kind: line === 'rail' ? 'mixed' : 'cocktail', line, cost: cents(cost), likes, tags, own: 1, trim: d.r };
}
/* (WHY.md) */
export function rows(cfg, lab) { const out = {}; for (const d of tidy(lab).d) if (readable(cfg, d)) out[d.id] = rowOf(cfg, d); return out; }

/* A LAB AS IT WAS SAVED (WHY.md) */
export function tidy(lab) {
  const seen = new Set(), d = (Array.isArray(lab.d) ? lab.d : []).filter(o => o && typeof o === 'object' && /^h[1-9]\d{0,5}$/.test(o.id) && !seen.has(o.id) && seen.add(o.id));
  let n = Number.isInteger(lab.n) && lab.n > 0 ? lab.n : 0; for (const o of d) n = Math.max(n, +o.id.slice(1));
  const out = { ...lab, n, d };
  for (const q of ['p', 'q']) if (!lab[q] || typeof lab[q] !== 'object' || !/^h[1-9]\d{0,5}$/.test(lab[q].id)) delete out[q];
  if (out.q && !out.p) { out.p = out.q; delete out.q; }
  if (lab.ch && typeof lab.ch === 'object' && !Array.isArray(lab.ch)) { out.ch = {}; for (const k in lab.ch) if (Number.isInteger(lab.ch[k]) && lab.ch[k] > 0) out.ch[k] = lab.ch[k]; } else delete out.ch;
  if (Array.isArray(lab.tr) && lab.tr.length) out.tr = lab.tr.filter((n, i, a) => Number.isInteger(n) && n > 0 && a.indexOf(n) === i); else delete out.tr;
  if (!(Number.isInteger(lab.from) && lab.from > 0)) delete out.from;
  if (Array.isArray(lab.cl)) out.cl = lab.cl.filter((c, i, a) => typeof c === 'string' && a.indexOf(c) === i); else delete out.cl;
  if (typeof lab.book !== 'string') delete out.book; else out.book = (lab.book.match(/../g) || []).filter((k, i, a) => a.indexOf(k) === i).join('');
  return out;
}

/* ---------------------------------------------------------------- what goes with what */
const roleIs = (id, r) => { const P = PARTNERS[id]; return P[0] === r || P[5] === r; };
/* one of the odd ones that turns out to be brilliant, and what it opens. Rules 9 */
export const secretOf = (cfg, b, t, ids) => { const X = cfg.originals.pair && cfg.originals.secret.find(q => q[0] === b && ids.includes(q[1])); return X && matchOf(b, t, ids).word === 'odd' ? X : null; };
/* the word a drink is judged by */
export const wordOf = (cfg, b, t, ids) => (secretOf(cfg, b, t, ids) ? 'great' : matchOf(b, t, ids).word);
/* (WHY.md) */
export function matchOf(b, t, ids) {
  const S = SPIRITS[b], k = WAY.indexOf(t); let sum = S[1][k];
  for (const id of ids) { const P = PARTNERS[id]; sum += (P[3].includes(t) ? 1 : P[4].includes(t) ? -1 : 0) + (S[2].includes(id) ? 1 : S[3].includes(id) ? -1 : 0); }
  const bal = balOf(ids); sum += bal; return { sum, bal, word: WORDS.find(w => sum >= w[1])[0] };
}
function balOf(ids) {
  const n = (r) => ids.filter(id => (r === 'sour' || r === 'long' ? PARTNERS[id][0] === r : roleIs(id, r))).length, sour = n('sour'), sweet = n('sweet'), bitter = n('bitter'), long = n('long');
  /* (WHY.md) */
  return sour > 1 || long > 1 || sweet > 2 || bitter > 2 ? -2 : sour && !sweet && !long ? -1 : sweet && (sour || bitter) ? 1 : 0;
}
export const isLong = (ids) => ids.some(id => PARTNERS[id] && PARTNERS[id][0] === 'long');
/* (WHY.md) */
export function dressOf(d) { const ids = d.i.map(p => Array.isArray(p) ? p[0] : p); return (LONG.includes(d.g) === isLong(ids) ? 1 : 0) + (GARNISH[d.r] && GARNISH[d.r].includes(d.t) ? 1 : 0); }
/* (WHY.md) */
export const forRail = (ids, g, rules = 9) => rules > 8 ? ids.length <= 2 && (g === 'tall' || g === 'rocks' || g === 'mug') : g === 'tall' && ids.length <= 2 && ids.some(id => /long|sour/.test(PARTNERS[id][0]));
const ROLES = ['sour', 'bitter', 'sweet', 'long'], inOrder = (ids) => ids.slice().sort((a, b) => ROLES.indexOf(PARTNERS[a][0]) - ROLES.indexOf(PARTNERS[b][0]) || ids.indexOf(a) - ids.indexOf(b));
/* THE RECIPE (WHY.md) */
export function recipeOf(p) {
  const [one, two] = p.d || [], out = [[p.b, RULES.spirit + (one === 'push' ? 1 : 0)], ...inOrder(p.i).map(id => [id, PARTNERS[id][2]])];
  if (one === 'smooth') { let k = 1; for (let i = 2; i < out.length; i++) if (out[i][1] > out[k][1]) k = i; out[k][1]++; }
  if (two === 'simple' && out.length === 4) { let k = 1; for (let i = 2; i < out.length; i++) if (out[i][1] <= out[k][1]) k = i; out.splice(k, 1); }
  return out;
}
const idsOf = (d) => (Array.isArray(d.i) ? d.i : []).map(p => p[0]), sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
/* (WHY.md) */
export function classicOf(cfg, ids) { for (const d in cfg.drinks) { const D = cfg.drinks[d]; if (!D.own && D.recipe && sameSet(D.recipe.map(r => r[0]), ids)) return d; } return null; }
/* one of your own with the same pours in it */
export const madeBefore = (lab, ids) => (lab && lab.d || []).some(d => d.k === 'c' && sameSet(idsOf(d), ids));

/* THE NOTEBOOK (WHY.md) */
const CODE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789', ING = [...Object.keys(SPIRITS), ...Object.keys(PARTNERS)];
const keyOf = (a, b) => CODE[ING.indexOf(a)] + (WAYS[b] ? 'abcdefgh'[WAY.indexOf(b)] : CODE[ING.indexOf(b)]);
export function linesOf(b, t, ids) { return [keyOf(b, t), ...ids.flatMap(id => [keyOf(id, t), keyOf(b, id)])]; }
export const knows = (lab, a, b) => !!(lab && lab.book && (lab.book.match(/../g) || []).includes(keyOf(a, b)));
/* (WHY.md) */
export const lineSays = (a, b) => (SPIRITS[a] ? WAYS[b] ? SPIRITS[a][1][WAY.indexOf(b)] : SPIRITS[a][2].includes(b) ? 1 : SPIRITS[a][3].includes(b) ? -1 : 0 : PARTNERS[a][3].includes(b) ? 1 : PARTNERS[a][4].includes(b) ? -1 : 0);

/* (WHY.md) */
export const costOf = (cfg, chapter) => { const C = cfg.originals.cost; return C[Math.max(0, Math.min(C.length, chapter) - 1)]; };
/* WHAT IS OPEN, the one place that says (rules 9, WHY.md). `S` is a night or a stored pub */
const KINDS = { spirits: Object.keys(SPIRITS), mixins: Object.keys(PARTNERS), flavors: WAY, glasses: GLASSES, garnish: Object.keys(GARNISH), techniques: TECHS };
export const POINTS = (cfg, d) => { let n = 0; const t = totalOf(d); if (t) for (const g of cfg.originals.levels.give) if (t >= g[0]) n = g[1]; return n; };
/* the points each spirit (WHY.md) */
export function pointsOf(cfg, lab) { const P = {}; for (const d of lab && lab.d || []) { const n = POINTS(cfg, d); if (n) for (const id of new Set([...idsOf(d), d.t])) P[id] = (P[id] || 0) + n; } return P; }
export const levelAt = (cfg, n) => cfg.originals.levels.at.filter(k => (n || 0) >= k).length;
export function openOf(cfg, S) {
  const O = cfg.originals, U = O.unlock, out = {}, L = S.lab || {}, B = S.built || {}, P = U && !S.all ? pointsOf(cfg, L) : null, got = new Set();
  if (!U) return KINDS;
  for (const c of L.cl || []) for (const x of U.classics[c] || []) got.add(x);
  const lv = P || pointsOf(cfg, L); for (const [x, of, k] of U.levels) if (levelAt(cfg, lv[of]) >= k) got.add(x);
  for (const d of L.d || []) if (totalOf(d)) { const X = secretOf(cfg, d.b, d.t, idsOf(d).slice(1)); if (X) got.add(X[2]); }
  if (S.all) got.add('techniques:stir');
  for (const k in KINDS) out[k] = KINDS[k].filter(id => (k === 'glasses' && U.stem.includes(id) ? !!B.cocktails : S.all && k !== 'techniques' || (U.start[k] || []).includes(id) || got.has(k + ':' + id)));
  return out;
}
const flat = (o) => Object.keys(o).flatMap(k => o[k].map(id => k + ':' + id));
const asRow = (x) => { const [kind, id] = x.split(':'); return { kind, id }; };
/* what is open now that was not */
const opened = (was, now) => flat(now).filter(x => !was.includes(x)).map(asRow);
const newly = (S, was, cfg, at) => { const out = opened(was, openOf(cfg, S)); for (const u of out) T.fx(S, 'unlock', at[0], at[1], u.id, { kind: u.kind, id: u.id }); return out; };
/* THE CLASSICS there are to find, and which could be mixed tonight */
export const classicsOf = (cfg) => Object.keys(cfg.originals.unlock ? cfg.originals.unlock.classics : {});
const partsOf = (cfg, c) => cfg.drinks[c].recipe.map(r => r[0]), inHand = (o, ids) => ids.every(id => o.spirits.includes(id) || o.mixins.includes(id));
export const mixable = (cfg, S) => { const o = openOf(cfg, S), cl = S.lab && S.lab.cl || []; return classicsOf(cfg).filter(c => !cl.includes(c) && inHand(o, partsOf(cfg, c))); };
/* THE CLOSEST THINGS TO OPEN (WHY.md) */
export function nextOf(cfg, S, n = 3) {
  const O = cfg.originals, U = O.unlock; if (!U) return [];
  const o = openOf(cfg, S), on = new Set(flat(o)), P = pointsOf(cfg, S.lab), seen = new Set(), out = [];
  const put = (x, r) => { if (!on.has(x) && !seen.has(x)) { seen.add(x); out.push({ ...asRow(x), ...r }); } };
  const rows = []; for (const c of mixable(cfg, S)) for (const x of U.classics[c]) if (!on.has(x)) { rows.push([x, { how: 'classic', of: c, have: 0, need: 1 }, rows.length ? 3 : 0.9]); break; }
  for (const [x, of, k] of U.levels) if ([...o.spirits, ...o.mixins, ...o.flavors].includes(of)) { const need = O.levels.at[k - 1], have = P[of] || 0; rows.push([x, { how: 'level', of, level: k, have, need }, need - have]); }
  rows.sort((a, b) => a[2] - b[2]); for (const [x, r] of rows) put(x, r);
  if (!(S.built || {}).cocktails) for (const g of U.stem) put('glasses:' + g, { how: 'station', of: 'cocktails', have: 0, need: 1 });
  return out.slice(0, n);
}
/* THE RIGHT TECHNIQUE: 1 right, 0 no harm, -1 wrong. (WHY.md) */
export function techOf(h, ids, r) { if (!h) return 0; const own = howOf(ids.map(id => [id])); return h === own || h === 'muddle' && r === 'mint' || h === 'flame' && r === 'orange' ? 1 : h === 'build' && own === 'stir' ? 0 : -1; }
/* the one it takes when nobody picks */
export const plainTech = (cfg, S, ids) => { const h = howOf(ids.map(id => [id])); return openOf(cfg, S).techniques.includes(h) ? h : 'build'; };
/* THE FREE TEST MIX (WHY.md): one a night number, a spirit and up to three mix-ins that are open */
export function mixNot(S, cfg, b, ids) {
  const O = cfg.originals; if (!O.unlock || !T.shopNow(S)) return 'shut'; if (S.no < O.from) return 'early'; if (S.lab && S.lab.tm === S.no) return 'done';
  const o = openOf(cfg, S); if (!o.spirits.includes(b)) return 'spirit'; if (!ids.length || ids.some((id, i) => !o.mixins.includes(id) || ids.indexOf(id) !== i)) return 'partner'; return ids.length > 3 ? 'many' : '';
}
function testmix(S, ctx, b, ids) {
  const cfg = ctx.cfg; if (mixNot(S, cfg, b, ids)) return false;
  const L = S.lab || (S.lab = { n: 0, d: [] }), was = flat(openOf(cfg, S)), at = [ctx.map.stations.mix0.x, ctx.map.stations.mix0.y], c = classicOf(cfg, [b, ...ids]), yes = c && classicsOf(cfg).includes(c) && !(L.cl || []).includes(c);
  L.tm = S.no; note(L, ids.map(id => keyOf(b, id)));
  let n = ids.reduce((a, id) => a + lineSays(b, id), 0) + balOf(ids); const X = cfg.originals.secret.some(q => q[0] === b && ids.includes(q[1]));
  S.mixed = { b, i: ids, word: yes ? 'classic' : X && n < 0 ? 'hunch' : n > 1 ? 'great' : n > 0 ? 'good' : n < 0 ? 'odd' : 'fine', ...(c ? { d: c } : {}) };
  if (yes) { L.cl = [...(L.cl || []), c]; T.fx(S, 'classic', at[0], at[1], cfg.drinks[c].name, { id: c }); S.mixed.open = newly(S, was, cfg, at); }
  return true;
}
/* how many nights of work, and what it costs: the very first is on the house */
export const nightsOf = (cfg, p) => (cfg.originals.simple && p && p.i.length === 1 ? cfg.originals.simple : cfg.originals.nights);
export const costFor = (S, cfg) => (S.rules > 8 && !(S.lab && (S.lab.n > (S.lab.from | 0) || S.lab.p)) ? 0 : costOf(cfg, S.chapter));
/* two at once needs enough hands */
export const benches = (S, cfg) => (S.rules > 8 && T.handsOf(cfg, S.hires) >= cfg.originals.hands ? 2 : 1);
/* (WHY.md) */
/* A NO. 2: the same spirit and flavor as one that scored (WHY.md) */
export const canFollow = (cfg, lab, d) => !!cfg.originals.follow && !!d && !d.o && totalOf(d) >= cfg.originals.follow.from && ![...lab.d, lab.p, lab.q].some(o => o && o.o === d.id);
export const followName = (cfg, nm) => { const top = cfg.prices.nameMax, end = ' No. 2'; let w = nm.split(' '); while (w.length > 1 && (w.join(' ') + end).length > top) w.pop(); return w.join(' ').slice(0, top - end.length).trim() + end; };
export function whyNot(S, cfg, b, t, ids, g, r, a, h, of) {
  if (S.rules < 9 || !cfg.originals.unlock) return whyOld(S, cfg, b, t, ids, g, r, a);
  const L = S.lab || {}, o = openOf(cfg, S), O = cfg.originals;
  if (S.no < O.from) return 'early';
  if (L.p && (L.q || benches(S, cfg) < 2)) return 'busy';
  if (!o.spirits.includes(b)) return 'spirit';
  if (!ids.length) return 'partner';
  if (ids.length > (S.built.cocktails ? 3 : 2)) return 'many';
  if (ids.some((id, i) => !o.mixins.includes(id) || !has(cfg.ingredients, id) || ids.indexOf(id) !== i)) return 'partner';
  if (!o.flavors.includes(t)) return 'way';
  if (!o.glasses.includes(g)) return 'glass';
  if (!o.garnish.includes(r)) return 'garnish';
  if (h && !o.techniques.includes(h)) return 'tech';
  if (!STATS.includes(a)) return 'aim';
  if (of) { const d = (L.d || []).find(o => o.id === of); if (!d || !canFollow(cfg, L, d) || d.b !== b || d.t !== t || sameSet(idsOf(d).slice(1), ids)) return 'follow'; }
  const c = costFor(S, cfg); return c && T.cashNow(S) < c ? 'cash' : '';
}
/* (WHY.md) */
function whyOld(S, cfg, b, t, ids, g, r, a) {
  if (!S.built.mixers && !S.built.cocktails) return 'mixers';
  if (S.lab && S.lab.p) return 'busy';
  if (!has(SPIRITS, b)) return 'spirit';
  if (!ids.length) return 'partner';
  if (ids.length > (S.built.cocktails ? 3 : 2)) return 'many';
  if (ids.some((id, i) => !has(PARTNERS, id) || !has(cfg.ingredients, id) || ids.indexOf(id) !== i)) return 'partner';
  if (!has(WAYS, t)) return 'way';
  if (!S.built.cocktails && !ids.some(id => /long|sour/.test(PARTNERS[id][0]))) return 'long';
  if (!GLASSES.includes(g) || !S.built.cocktails && g !== 'tall') return 'glass';
  if (!has(GARNISH, r)) return 'garnish';
  if (!STATS.includes(a)) return 'aim';
  if (T.cashNow(S) < costOf(cfg, S.chapter)) return 'cash';
  return '';
}
export const ready = (S, cfg, q) => !!(S.lab && S.lab[pq(q)] && S.lab[pq(q)].n >= nightsOf(cfg, S.lab[pq(q)]));
/* the question that waits tonight: 1 or 2, or 0 */
/* the second one in the works is `q` */
const pq = (q) => (q === 'q' ? 'q' : 'p');
export const asking = (S, cfg, q) => { const p = S.lab && S.lab[pq(q)], n = p ? p.n : 0; if (S.rules > 8) return p && S.lw && S.lw.id === p.id && S.lw.ask || 0; return T.shopNow(S) && p && n >= 1 && n <= 2 && n < nightsOf(cfg, p) && !p.d[n - 1] && canWork(cfg, p) ? n : 0; };
/* (WHY.md) */
export const unnamed = (S) => { const d = S.lab && S.lab.d[S.lab.d.length - 1]; return d && !d.c && !d.rn ? d : null; };
/* how many of its own this pub can pour at once */
export const capOf = (S, cfg) => { const O = cfg.originals, C = O.menuBy; return Math.min(O.menu, C[Math.max(0, Math.min(C.length, S.chapter) - 1)]); };
/* why it cannot go on that line, or nothing */
export function lineNot(S, cfg, ids, g, line) {
  const kind = cfg.menu.lines[line]; if (kind !== 'shaker' && kind !== 'rail' || !T.lineOpen(cfg, S.built, line)) return 'closed';
  if (kind === 'rail' && !forRail(ids, g, S.rules)) return 'rail';
  return Object.keys(T.houseOf(cfg, S.layout)).filter(l => l !== line).length >= capOf(S, cfg) ? 'full' : '';
}
/* a name nothing else on any board has */
export function nameTaken(S, cfg, n, id) { const k = n.toLowerCase(); return Object.keys(cfg.drinks).some(d => d !== id && (cfg.drinks[d].name.toLowerCase() === k || (cfg.drinks[d].short || '').toLowerCase() === k)) || !!(S.lab && S.lab.d.some(o => o.id !== id && o.nm.toLowerCase() === k)); }
const canWork = (cfg, p) => p.k === 'c' && has(SPIRITS, p.b) && has(WAYS, p.t) && Array.isArray(p.i) && p.i.length > 0 && p.i.length < 4 && p.i.every(id => has(PARTNERS, id) && has(cfg.ingredients, id)) && Array.isArray(p.x) && p.x.length === 4 && p.x.every(v => Number.isFinite(v) && v >= 0) && Array.isArray(p.d) && Number.isInteger(p.n);

const note = (L, keys) => { const know = L.book ? L.book.match(/../g) : []; for (const k of keys) if (!know.includes(k)) know.push(k); L.book = know.join(''); };
export function act(S, ctx, name, a, b, v, w, x) {
  const cfg = ctx.cfg; if (!T.shopNow(S) || !(S.rules > 4)) return false;
  if (name === 'create') {
    const ids = String(w || '').split('+'), [g, r, aim, h, of] = String(x || '').split(':'), own = S.rules > 8;
    if (a !== 'c' || whyNot(S, cfg, b, v, ids, g, r, aim, h, of)) return false;
    if (!S.lab) S.lab = { n: 0, d: [] };
    const paid = costFor(S, cfg), two = own && S.lab.p; S.spent += paid;
    S.lab[two ? 'q' : 'p'] = { id: 'h' + (Math.max(S.lab.n, two ? +two.id.slice(1) : 0) + 1), k: 'c', b, t: v, i: inOrder(ids), g, r, a: aim, n: 0, x: [0, 0, 0, 0], d: [null, null], paid, ...(own ? { h: h || plainTech(cfg, S, ids), ...(of ? { o: of } : {}) } : {}) };
    return true;
  }
  if (name === 'testmix') return testmix(S, ctx, String(a), String(b || '').split('+'));
  const L = S.lab, q = S.rules > 8 && (name === 'launch' ? v : a) === 'q' ? 'q' : 'p', p = L && L[q], gone = () => { delete L[q]; if (q === 'p' && L.q) { L.p = L.q; delete L.q; } };
  if (name === 'craft') { const k = a === 'q' ? 'q' : 'p'; if (craftNot(S, cfg, k)) return false; session(S, ctx, k); return true; }
  if (name === 'advise' && S.rules > 8) { if (!S.lw || !S.lw.ask || a !== S.lw.ask || !has(ASKS[a - 1], b)) return false; wrap(S, ctx, b); return true; }
  if (name === 'advise') { if (!a || a !== asking(S, cfg, q) || !has(ASKS[a - 1], b)) return false; p.d[a - 1] = b; return true; }
  if (name === 'scrap') { if (!p) return false; if (!p.n && !(S.lw && S.lw.ask && S.lw.id === p.id)) S.spent -= Math.floor((p.paid || 0) / 2); if (S.rules > 8 && S.lw && S.lw.id === p.id) S.lw = undefined; gone(); return true; }
  if (name !== 'launch' || q === 'q' && !p) return false;
  const n = T.cleanName(a, cfg.prices.nameMax).trim(); if (!n || !T.nameOk(a)) return false;
  if (!ready(S, cfg, q)) { const d = unnamed(S); if (!d || d.nm === n || nameTaken(S, cfg, n, d.id)) return false; d.nm = n; d.rn = 1; ctx.cfg = T.cfgFor(cfg, S.rules, { lab: L }); return true; }
  const i = recipeOf(p), ids = i.slice(1).map(q => q[0]), cut = S.rules > 8 && p.i.find(id => !ids.includes(id)); if (nameTaken(S, cfg, n) || lineNot(S, cfg, ids, p.g, b)) return false;
  const d = { id: p.id, nm: n, k: 'c', ...(cfg.menu.lines[b] === 'rail' ? { l: 'rail' } : {}), b: p.b, t: p.t, i, g: p.g, r: p.r, a: p.a, x: p.x.slice(), ...(S.rules > 5 ? { w: 1 } : {}), ...(p.d[0] === 'push' ? { z: 1 } : p.d[0] === 'smooth' ? { z: -1 } : {}), ...(p.h && S.rules > 8 ? { h: p.h } : {}), ...(p.o && S.rules > 8 ? { o: p.o } : {}), ...(cut ? { cut } : {}), sold: 0, pf: 0 };
  /* (WHY.md) */
  if (S.rules < 8 && L.d.length >= KEEP) { const low = L.d.filter(o => !Object.values(S.layout.house || {}).includes(o.id)).sort((o, q) => (S.rules > 5 ? rungOf(o) - rungOf(q) : 0) || totalOf(o) - totalOf(q))[0]; if (low) L.d = L.d.filter(o => o !== low); }
  const was = T.menuOf(cfg, S.layout)[b]; if (S.layout.board.star === was) S.layout.board.star = null;
  L.d.push(d); L.n = Math.max(L.n, +d.id.slice(1)); gone(); note(L, linesOf(d.b, d.t, ids));
  S.layout.house = { ...S.layout.house, [b]: d.id };
  ctx.cfg = T.cfgFor(cfg, S.rules, { lab: L });   // it is a drink from now on: it can be priced and starred this same evening
  return true;
}

/* (WHY.md) */
export function begin(S, ctx, bar) {
  const cfg = ctx.cfg, L = S.lab = JSON.parse(JSON.stringify(bar.lab)), nine = S.rules > 8;
  if (!nine && L.p && L.p.n < cfg.originals.nights && canWork(cfg, L.p)) S.lw = { rng: T.mixSeed(S.seed, 7919 + +L.p.id.slice(1)), k: 0, n: 0, tk: 0, heard: [], got: [0, 0, 0, 0] };
  const H = T.houseOf(cfg, S.layout), on = [];
  for (const line in H) {
    if (!T.lineOpen(cfg, S.built, line)) continue;
    const d = L.d.find(o => o.id === H[line]);
    /* LAUNCH NIGHT (WHY.md) */
    if (!d.c) { if (S.lc && S.rules > 5) continue; const g = { rng: T.mixSeed(bar.seed, 104729 + +d.id.slice(1)) }; S.lc = { id: d.id, cups: [], mood: CRITICS.map(() => (T.rngNext(g) - 0.5) * JUDGE.mood) }; }
    else if (S.rules > 5) on.push(d);
    else { const rate = hypeOf(cfg, d, S.no); if (rate > 0) S.call = { id: d.id, rate }; }
  }
  if (on.length) { const all = callsOf(cfg, on, S.no); if (all.length) S.call = all; }
  S.bc = undefined; if (nine && cfg.originals.choice && Object.keys(H).some(l => T.lineOpen(cfg, S.built, l))) choosers(S, cfg, L);
}
/* BARTENDER'S CHOICE (rules 9. WHY.md) */
const BUTS = { sweet: 'Not too sweet.', strong: 'Not too strong.', long: 'Nothing tall.' };
const butOk = (k, d) => { const ids = idsOf(d).slice(1); return !k || (k === 'sweet' ? !ids.some(id => PARTNERS[id][0] === 'sweet') : k === 'strong' ? isLong(ids) || d.z === -1 : !isLong(ids)); };
function choosers(S, cfg, L) {
  const C = cfg.originals.choice, ids = Object.keys(C.who), ch = L.ch || {}, mates = ids.filter((id, i) => ch[id] >= C.hits && (S.no + i) % C.every === 0).map(id => ({ who: id, reg: 1, at: 0 })), g = { rng: T.mixSeed(S.seed, 5381) }, due = [];
  if (S.no >= C.from) for (let k = 0, n = T.rngNext(g) < C.two ? 2 : 1; k < n; k++) {
    /* somebody you have already pleased is likelier to be back */
    const left = ids.filter(id => !(ch[id] >= C.hits) && !due.some(q => q.who === id)), again = left.filter(id => ch[id]), r = T.rngNext(g), from = again.length && T.rngNext(g) < 0.6 ? again : left; if (!from.length) break;
    due.push({ who: from[Math.floor(r * from.length)], at: S.serviceS * (C.at[k] + T.rngNext(g) * 0.15) });
  }
  if (due.length || mates.length) S.bc = { rng: g.rng, due: due.concat(mates), log: [] };
}
/* the next one through the door on their own is them */
export function comes(S, ctx, kind) { const B = S.bc, i = B ? B.due.findIndex(q => q.at <= S.t) : -1; return i < 0 || kind === 'bach' ? null : B.due.splice(i, 1)[0]; }
/* what they feel like. Mostly something you have made */
export function asksFor(S, ctx, p, q) {
  const cfg = ctx.cfg, C = cfg.originals.choice, B = S.bc; p.name = C.who[q.who]; if (q.reg) { p.ch = { who: q.who, reg: 1 }; p.tipUp = (p.tipUp || 1) * C.regular; return; }
  const can = S.lab.d.filter(d => !pickNot(S, cfg, d.id)), pick = (l) => l[Math.floor(T.rngNext(B) * l.length)], book = T.rngNext(B) < C.book, t = book && can.length ? pick(can).t : pick(openOf(cfg, S).flavors);
  const those = can.filter(d => d.t === t), buts = Object.keys(BUTS).filter(k => those.some(d => butOk(k, d))), say = T.rngNext(B) < C.but && can.length >= C.butFrom && buts.length ? pick(buts) : '';
  p.ch = { who: q.who, t, ...(say ? { no: say } : {}) }; if (can.length) p.ch.best = bestOf(S, cfg, p.ch, can.map(d => d.id));
}
export const wishOf = (ch) => 'Something ' + ch.t + '.' + (ch.no ? ' ' + BUTS[ch.no] : '') + ' You pick.';
/* why a drink from the book cannot be poured tonight, or nothing */
export function pickNot(S, cfg, id) { const d = S.lab && S.lab.d.find(o => o.id === id), D = d && cfg.drinks[id]; if (!D || !D.own) return 'book'; return !S.built.cocktails && (d.i.length > 3 || (cfg.originals.unlock.stem || []).includes(D.glass)) ? 'station' : ''; }
/* how well a drink answers: 2 is it, 1 is near, 0 is not. A classic is near at best */
export function fitOf(S, cfg, ch, id) {
  const d = S.lab.d.find(o => o.id === id), D = cfg.drinks[id]; if (d && d.t === ch.t) return butOk(ch.no, d) ? 2 : 1;
  const ids = d ? idsOf(d) : (D.recipe || []).map(r => r[0]); return SPIRITS[ids[0]] && ids.length > 1 && ids.slice(1).every(q => PARTNERS[q]) && matchOf(ids[0], ch.t, ids.slice(1)).sum > 2 ? 1 : 0;
}
/* the best answer there is in a list of drinks */
export function bestOf(S, cfg, ch, list) { let b = null, n = -1; for (const id of list) { const d = S.lab.d.find(o => o.id === id), k = fitOf(S, cfg, ch, id) * 100 + (d ? 1 + totalOf(d) : 0); if (k > n) { n = k; b = id; } } return b; }
const SAYS = [['Well. I drank it.', 'That is certainly a drink.', 'Bold. Wrong, but bold.', 'I asked for a drink and got a plot twist.'], ['Close! I like it.', 'Not quite, but I am not sending it back.'], ['That is the one!', 'How did you know?', 'You read my mind.']];
/* it is in their hand: what they make of it, and what it earns */
export function answered(S, ctx, p, d, price, tip) {
  const C = ctx.cfg.originals.choice, ch = p.ch, k = fitOf(S, ctx.cfg, ch, d), L = S.lab, l = SAYS[k]; ch.done = 1; let made = 0;
  if (k === 2) { const h = L.ch || (L.ch = {}); h[ch.who] = Math.min(C.hits, (h[ch.who] | 0) + 1); made = h[ch.who] === C.hits ? 1 : 0; }
  const t = k === 2 ? price * C.tip : k ? tip : 0, hits = L.ch && L.ch[ch.who] | 0; S.bc.log.push({ who: ch.who, d, k, tip: Math.round(t), hits, ...(made ? { reg: 1 } : {}) });
  T.say(S, p, made ? 'You always know. This is my place now.' : l[(p.id + S.no) % l.length]); T.fx(S, 'choice', p.x, p.y, p.name, { id: p.id, who: ch.who, d, fit: k, tip: Math.round(t), hits, ...(made ? { reg: 1 } : {}) });
  return t;
}
/* (WHY.md) */
export function hypeOf(cfg, d, night) { const [from, per, top, keep] = cfg.originals.hype, T0 = totalOf(d); let r = Math.max(0, Math.min(top, (T0 - from) * per)); if (!T0 || !Number.isInteger(d.at)) return 0; for (let n = d.at + 1; n < night && r > 0.0005; n++) r *= keep; return r > 0.0005 ? r : 0; }
/* (WHY.md) */
export function callOf(S, cfg, kind, C = S.call) { const over = Math.max(0, S.layout.board.marks[C.id] || 0), c = cfg.originals.priceCools; return c && over ? C.rate / (1 + c * cfg.prices.bite.orders * T.biteOf(cfg, kind, C.id, over)) : C.rate; }
/* (WHY.md) */
export function asked(S, cfg, kind, roll) { for (const C of [].concat(S.call)) { roll -= callOf(S, cfg, kind, C); if (roll < 0) return C.id; } return null; }

/* THE LADDER (WHY.md) */
export const rungOf = (d) => (Number.isInteger(d.f) && d.f > 0 && d.f < 5 && totalOf(d) ? d.f : 0);
/* WHAT HANGS IN THE ROOM (WHY.md) */
export const hangs = (lab, night) => [1, 2, 3].map(k => { const on = lab.d.filter(d => rungOf(d) >= k); return on.length ? +on.some(d => rungOf(d) > k || d.fa !== night) : -1; });
/* (WHY.md) */
export function asksOf(cfg, lab, d, k) {
  const [score, sold, pf, on, low] = cfg.originals.fame.rungs[k - 1], out = [['score', totalOf(d), score], ['sold', d.sold | 0, sold], ['pf', d.pf | 0, pf], ['on', d.on | 0, on]];
  if (low) out.push(['low', totalOf(d) ? Math.min(...d.c) : 0, low]);
  if (k === 4) out.push(['new', lab.d.some(o => o !== d && o.b === d.b && rungOf(o) === 4) ? 0 : 1, 1]);
  return out;
}
/* (WHY.md) */
export const listOn = (cfg, k, night) => { const n = cfg.originals.fame.rungs[k - 1][5]; return Math.ceil(night / n) * n; };
/* (WHY.md) */
export function standOf(cfg, d, night) { const F = cfg.originals.fame, [after, every, by, keep] = F.ease, c = F.call[rungOf(d)]; return Math.max(c * keep, c - by * Math.max(0, Math.ceil((night - (d.fa | 0) - after) / every))); }
export const rateOf = (cfg, d, night) => Math.max(hypeOf(cfg, d, night), standOf(cfg, d, night)) * (d.o && cfg.originals.follow ? cfg.originals.follow.call : 1);
/* (WHY.md) */
export function callsOf(cfg, on, night) { const out = on.map(d => ({ id: d.id, rate: rateOf(cfg, d, night) })).filter(c => c.rate > 0), all = out.reduce((n, c) => n + c.rate, 0), top = cfg.originals.fame.most; if (all > top) for (const c of out) c.rate *= top / all; return out; }
/* (WHY.md) */
function climb(S, cfg) {
  const L = S.lab, up = [], on = [], H = T.houseOf(cfg, S.layout); for (const l in H) if (T.lineOpen(cfg, S.built, l)) { const d = L.d.find(o => o.id === H[l]); d.on = (d.on | 0) + 1; on.push(d); }
  for (let k = 4; k; k--) {
    if (listOn(cfg, k, S.no) !== S.no) continue;
    const who = L.d.filter(d => (S.rules < 8 || on.includes(d)) && rungOf(d) === k - 1 && !up.some(u => u.id === d.id) && asksOf(cfg, L, d, k).every(a => a[1] >= a[2]));
    for (const d of k < 3 ? who : who.sort((a, b) => totalOf(b) - totalOf(a) || b.sold - a.sold).slice(0, 1)) up.push({ id: d.id, to: k });
  }
  for (const u of up) { const d = L.d.find(o => o.id === u.id); d.f = u.to; d.fa = S.no; }
  return up.reverse();
}

/* who has ideas: you, then everyone on shift */
function team(S, cfg) {
  const out = [{ who: 'you', r: {}, you: 1 }]; for (const V of S.staff) out.push({ who: V.role, r: V.st || {}, tr: V.trained });
  if (S.hires.cook) out.push({ who: 'cook', r: T.statsOf(S, cfg, 'cook'), tr: S.hires.cook > 1 });
  return out;
}
export const ideasFor = (cfg, hands) => { const [base, each, most] = cfg.originals.ideas; return Math.min(most, base + each * hands); };
/* everything a point is times, whoever had it */
export function timesOf(lab, cfg, p) {
  const ids = recipeOf(p).slice(1).map(q => q[0]), m = WORDS.find(w => w[0] === wordOf(cfg, p.b, p.t, ids))[2].slice(), one = ASKS[0][p.d[0]], two = ASKS[1][p.d[1]], pours = POURS[ids.length + 1] || 1;
  for (let i = 0; i < 4; i++) m[i] *= pours * (one ? one[i] : 1) * (two ? two[i] : 1);
  m[1] *= IDEA.dress[dressOf(p)]; if (madeBefore(lab, [p.b, ...ids])) m[3] *= IDEA.again;
  const O = cfg.originals; if (O.unlock) {
    /* what the pub has learned about each part, and how it is made */
    const P = pointsOf(cfg, lab), up = (id) => levelAt(cfg, P[id]) - 1, h = techOf(p.h, ids, p.r), k = (1 + O.levels.add * (up(p.b) + up(p.t) + ids.reduce((a, id) => a + up(id), 0) / ids.length)) * (h ? O.tech[h > 0 ? 'good' : 'bad'][0] : 1);
    for (let i = 0; i < 4; i++) m[i] *= k;
  }
  return m;
}
function add(S, w, i, n) { S.lab.p.x[i] += n; w.got[i] += n; }
/* the next idea there is: whose, for what and how much */
function think(S, cfg, w, p, times) {
  const all = team(S, cfg), g = all[w.k % all.length], K = IDEA, aim = STATS.indexOf(p.a), of = (k) => (typeof g.r[k] === 'number' ? g.r[k] : K.you);
  let r = T.rngNext(w), i = 0; for (; i < 3; i++) { const q = 0.2 + (i === aim ? K.aim : 0); if (r < q) break; r -= q; }
  const rate = [of('skill'), (of('skill') + of('charm')) / 2, of('speed'), of('charm')][i]; w.k++;
  return { g, i, skill: of('skill'), v: Math.max(1, Math.round((K.base + K.per * rate) * timesOf(S.lab, cfg, p)[i] * (g.tr ? K.trained : 1) * times(g))) };
}
/* rules 5 to 8: one at a time, all through the night */
function idea(S, ctx, w) {
  const cfg = ctx.cfg, K = IDEA, late = S.patrons.filter(q => q.state === 'want' && q.pat < q.patMax * 0.5).length > T.handsOf(cfg, S.hires), { g, i, v } = think(S, cfg, w, S.lab.p, (g) => (late ? K.rushed : g.you && S.streak >= K.streak ? K.flow : 1));
  add(S, w, i, v); const V = S.staff.find(o => o.role === g.who), at = V ? [V.x, V.y] : g.you ? [S.player.x, S.player.y] : [ctx.map.stations.pass.x, ctx.map.stations.pass.y];
  T.fx(S, 'idea', at[0], at[1], STATS[i], { v, who: g.who });
}

/* THE SESSION (rules 9. WHY.md): a drink is worked on while the shop is open, never in a night. `S.lw` is all of it, for the page to play */
export const craftNot = (S, cfg, q) => {
  const p = S.lab && S.lab[pq(q)]; if (!(S.rules > 8) || !T.shopNow(S)) return 'shut'; if (!p) return 'none'; if (S.lw && S.lw.ask) return 'ask';
  return !canWork(cfg, p) ? 'parts' : p.n >= nightsOf(cfg, p) ? 'ready' : p.s === S.no ? 'done' : '';
};
const named = (x) => Object.fromEntries(STATS.map((k, i) => [k, x[i]])), beingMade = (L, id) => [L.p, L.q].find(p => p && p.id === id);
function session(S, ctx, q, auto) {
  const cfg = ctx.cfg, O = cfg.originals, L = S.lab, p = L[pq(q)], of = nightsOf(cfg, p), n = p.n + 1, pours = Math.min(O.pours, S.pours | 0), two = [L.p, L.q].every(o => o && canWork(cfg, o) && o.n < nightsOf(cfg, o));
  const w = S.lw = { id: p.id, n, of, last: n === of ? 1 : 0, aim: p.a, pours, beats: [], from: named(p.x), to: null, ...(auto ? { auto: 1 } : {}), rng: T.mixSeed(S.seed, 7919 + +p.id.slice(1)), k: 0, tk: 0, ideas: Math.round(ideasFor(cfg, team(S, cfg).length - 1) * (two ? O.split : 1)) };
  p.s = S.no; p.x[STATS.indexOf(p.a)] += pours; S.pours = 0; if (L.ws !== S.no) { L.ws = S.no; L.wk = (L.wk | 0) + 1; }
  if (n > 1 && !p.d[n - 2]) { w.ask = n - 1; beats(S, cfg, w, p, Math.ceil(w.ideas / 2)); w.to = named(p.x); if (!auto) return; }
  wrap(S, ctx, null);
}
function beats(S, cfg, w, p, till) {
  const B = cfg.originals.burst, sips = cfg.originals.tasters;
  while (w.k < till) {
    const { g, i, v, skill } = think(S, cfg, w, p, () => 1), b = { who: g.who, stat: STATS[i], v }; if (!w.r2) w.r2 = T.mixSeed(w.rng, 6007);
    /* INSPIRED, on dice of its own, once a session. And the times it nearly was */
    const g2 = { rng: w.r2 }, C = T.careerOf(S, cfg, g.who), roll = T.rngNext(g2) / ((B.base + B.per * skill) * (C ? C.spark : 1)), more = B.n[0] + Math.floor(T.rngNext(g2) * (B.n[1] - B.n[0] + 1)), had = w.beats.some(o => o.run); w.r2 = g2.rng;
    if (roll < 1 && !had) { b.run = more; b.v += v * more; } else if (!had && roll < B.near && w.beats.filter(o => o.hush).length < 2) b.hush = 1; else if (!(w.low < roll)) { w.low = roll; w.lowAt = w.beats.length; }
    p.x[i] += b.v; w.beats.push(b);
    /* somebody has a taste of it as it comes together */
    if (w.k > w.ideas - sips && w.tk < sips) { const all = team(S, cfg), k = Math.floor(T.rngNext(w) * 4), who = all[(w.k + w.tk) % all.length].who; w.tk++; p.x[k] += IDEA.taste; w.beats.push({ who, stat: STATS[k], v: IDEA.taste, sip: 1 }); }
  }
}
/* the rest of it, with an answer or with none */
function wrap(S, ctx, a) {
  const w = S.lw, L = S.lab, p = beingMade(L, w.id); if (w.ask) { w.asked = { q: w.ask, a, at: w.beats.length }; if (a) p.d[w.ask - 1] = a; delete w.ask; }
  beats(S, ctx.cfg, w, p, w.ideas); if (!w.beats.some(b => b.run || b.hush)) w.beats[w.lowAt].hush = 1; w.to = named(p.x); p.n++;
}
/* you walked away from a question: no answer is a fine answer */
export function settle(S, ctx) { if (S.rules > 8 && S.lw && S.lw.ask) wrap(S, ctx, null); }
/* THE SIGN GOES ROUND: whatever is still due today is done without you */
export function opening(S, ctx) {
  if (!(S.rules > 8)) return; settle(S, ctx);
  for (const q of ['p', 'q']) if (!craftNot(S, ctx.cfg, q)) { session(S, ctx, q, 1); const { id, n, of, last } = S.lw, r = { id, n, of, last }; (S.auto || (S.auto = [])).push(r); T.fx(S, 'worked', S.player.x, S.player.y, last ? 'It\'s finished. Name it after close.' : 'The crew worked on it without you.', r); }
}
/* the line to beat: the most points any drink in the book has */
export function bestSoFar(lab) { const l = (lab && lab.d || []).map(d => d.x).filter(x => Array.isArray(x) && x.length === 4 && x.every(v => v >= 0)); return l.length ? { ...named(STATS.map((_, i) => Math.max(...l.map(x => x[i])))), total: Math.max(...l.map(x => x.reduce((a, b) => a + b, 0))) } : null; }
/* how full to draw a glass */
export const fillOf = (v) => (v > 0 ? v / (v + JUDGE.curve[1]) : 0);
/* (WHY.md) */
function thimble(S, ctx, w) {
  const says = (q) => TASTER[q.kind] || 0, all = S.patrons.filter(q => !q.who && !q.cast && !q.cut && /^(drink|rest|settle|want|play)$/.test(q.state)), others = all.filter(q => !w.heard.includes(says(q))), from = others.length ? others : all;
  const r = T.rngNext(w), q = from[Math.floor(r * from.length)], i = q ? says(q) : Math.floor(r * 4);
  w.tk++; w.heard.push(i); add(S, w, i, IDEA.taste); if (q) T.fx(S, 'thimble', q.x, q.y, STATS[i], { id: q.id, v: IDEA.taste });
}
/* (WHY.md) */
export function tick(S, ctx) {
  const w = S.lw, O = ctx.cfg.originals; count(S, ctx, w);
  if (w.k < w.n && S.t >= S.serviceS * (w.k + 0.5) / w.n) idea(S, ctx, w); else if (w.tk < O.tasters && S.t >= S.serviceS * (w.tk + 0.7) / O.tasters) thimble(S, ctx, w);
}
function count(S, ctx, w) { if (!w.n) w.n = ideasFor(ctx.cfg, team(S, ctx.cfg).length - 1); }
/* one of them is in a guest's hand */
export function served(S, c) { const d = S.lab && S.lab.d.find(o => o.id === c.d); if (!d) return; d.sold = (d.sold | 0) + 1; if (c.pf) d.pf = (d.pf | 0) + 1; if (S.lc && S.lc.id === c.d && S.lc.cups.length < 4) S.lc.cups.push(c.pf ? 1 : c.short ? -1 : 0); }

/* THE FOUR SCORES (WHY.md) */
export function judge(cfg, lab, d, lc, mark) {
  const J = JUDGE, st = (Array.isArray(d.x) && d.x.length === 4 && d.x.every(v => v >= 0) ? d.x : [0, 0, 0, 0]).map(v => Math.min(10, J.curve[0] * v / (v + J.curve[1]))), ids = idsOf(d), O = cfg.originals, secret = secretOf(cfg, d.b, d.t, ids.slice(1)), word = wordOf(cfg, d.b, d.t, ids.slice(1)), dress = dressOf({ ...d, i: ids.slice(1) }), h = O.tech ? techOf(d.h, ids.slice(1), d.r) : 0;
  const before = lab.d.filter(o => o !== d && o.k === 'c'), first = !before.some(o => o.c), copy = !!classicOf(cfg, ids) || before.slice(-J.last).some(o => sameSet(idsOf(o), ids));
  const y = CRITICS.map(() => []), up = [0, 0, 0, 0], say = (i, n, k) => { up[i] += n; y[i].push(k); };
  if (d.t === 'sweet' || d.t === 'spiced') say(0, J.cosy, 'cosy'); if (word === 'odd') { say(0, J.oddOff, 'oddbad'); say(3, J.odd, 'odd'); }
  if (mark <= -J.gap) say(1, J.cheap, 'cheap'); else if (mark >= J.gap) say(1, J.dear, 'dear');
  if (dress === 2) say(2, J.dressed, 'dressed'); else if (!dress) say(2, J.bare, 'bare');
  if (!before.some(o => o.b === d.b && o.t === d.t)) say(3, J.newTry, 'new'); if (copy) say(3, J.copy, 'copy');
  /* rules 9: the pairing counts with all four of them, and so does how it was made */
  if (O.pair) { for (let i = 0; i < 4; i++) up[i] += O.pair[word]; if (secret) y[3].push('secret'); else if (word !== 'fine') y[0].push(word === 'odd' ? 'pairbad' : 'pair'); }
  /* a No. 2 is held up against the first */
  const one = O.follow && d.o ? lab.d.find(o => o.id === d.o) : null;
  if (h) say(1, O.tech[h > 0 ? 'good' : 'bad'][1], h > 0 ? 'tech' : 'techbad');
  const c = CRITICS.map(([, share], i) => {
    const cup = lc.cups[i] || 0; if (cup) y[i].push(cup > 0 ? 'cup' : 'cupbad');
    const v = share.reduce((n, q, k) => n + q * st[k], 0) + up[i] + cup * J.cup + lc.mood[i] + (first && !i ? J.first : 0);
    return Math.max(first ? J.floor : 1, Math.min(10, Math.round(v)));
  });
  if (one && totalOf(one)) { if (c.reduce((n, v) => n + v, 0) > totalOf(one)) { c[0] = Math.min(10, c[0] + O.follow.beat); y[0].push('beat'); } else y[0].push('short'); }
  return { c, y, st };
}
/* AWARDS NIGHT (WHY.md) */
export function awards(S, cfg, take) {
  const A = cfg.originals.awards, L = S.lab, no = S.no / A.every, best = (L ? L.d : []).filter(d => totalOf(d) && d.at > S.no - A.every).sort((a, b) => totalOf(b) - totalOf(a) || (b.sold | 0) - (a.sold | 0))[0]; if (!best) return { none: 1 };
  const g = { rng: T.mixSeed(S.seed, 28001) }, names = A.bars.slice(), rivals = []; for (let i = 0; i < 4; i++) rivals.push({ name: names.splice(Math.floor(T.rngNext(g) * names.length), 1)[0], c: Math.min(38, A.from + Math.min(A.most, (no - 1) * A.more) + Math.floor(T.rngNext(g) * (A.roll + 1))) });
  rivals.sort((a, b) => b.c - a.c); const won = totalOf(best) >= rivals[0].c, pay = won ? Math.round(take * A.pay) : 0;
  if (won) { L.tr = [...(L.tr || []), S.no]; S.prize = pay; } return { id: best.id, nm: best.nm, c: totalOf(best), rivals, won: won ? 1 : 0, pay, ...(won ? {} : { beat: rivals[0].c }) };
}
/* LAST CALL FOR IT (WHY.md) */
export function close(S, ctx) {
  const L = S.lab, out = {};
  if (S.rules > 8) { delete L.wk; if (S.auto) out.auto = S.auto; }
  else if (S.lw) { const w = S.lw, p = L.p; count(S, ctx, w); while (w.k < w.n) idea(S, ctx, w); while (w.tk < ctx.cfg.originals.tasters) thimble(S, ctx, w); p.n++; out.work = { id: p.id, n: p.n, got: w.got.slice(), x: p.x.slice() }; }
  if (S.lc) { const nine = S.rules > 8, was = nine && flat(openOf(ctx.cfg, S)), d = L.d.find(o => o.id === S.lc.id), j = judge(ctx.cfg, L, d, S.lc, S.layout.board.marks[d.id] || 0); d.c = j.c; d.at = S.no; S.lc.y = j.y; S.lc.st = j.st; out.cards = { id: d.id, c: j.c }; if (nine) { const o = newly(S, was, ctx.cfg, [S.player.x, S.player.y]); if (o.length) out.open = o; } }
  if (S.rules > 5) { const up = climb(S, ctx.cfg); if (up.length) out.fame = up; }
  if (S.bc && S.bc.log.length) out.choice = S.bc.log.slice();
  return out;
}
