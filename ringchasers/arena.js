/* RING CHASERS: THE ARENA, piece by piece. The rules only, and no page in here: it runs in node too.
   Eight pieces, bought one at a time and in any order. Each does ONE small thing, and this table is the only place that says what, how much and for how much.
   What a club has is S.house, a level for each piece, and nothing writes it but start() and buy(). S.arena is how far the seats have come, 0 to 2, for whoever asks how big the building is
   (the promises, the voices). It follows from the upper deck and is never set by hand.
   How it looks is in stands.js (inside) and home.js (from the street). Who sits in it is crowd.js. The page is arena-page.js.
   THE BALANCE: before this there were three sizes of arena, 420 and then 1100 for 6000 more seats. The seats still cost about that and still pay for about everything. Courtside and food pay a little,
   and the rest cost money and give back something that is not money. Nobody wins with seats: all of the fan section is worth less than one more win a season. tools/arena.mjs holds it */
(function (root) {
const BASE = 9000, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* n: its name. lv: what each level is called. cost: thousands of dollars. run: what each level adds to the bills every stretch. fx: what it does at each level, all of it and not on top of the last. does: [before, after, what it is] around the number */
const P = {
  board: { n: 'Big board', lv: ['Hanging board', 'Video board', 'Giant screens'], cost: [60, 110, 190], run: [2, 3, 4], fx: [10, 25, 45], does: ['+', '', 'new fans every stretch'] },
  deck: { n: 'Upper deck', lv: ['Higher rows', 'Upper deck', 'Suites', 'Top deck'], cost: [250, 330, 400, 500], run: [18, 22, 25, 29], fx: [1500, 3000, 4500, 6000], does: ['+', '', 'seats'] },
  front: { n: 'Courtside', lv: ['Courtside seats', 'Baseline seats', 'Front row club'], cost: [50, 80, 130], run: [2, 2, 3], fx: [.01, .02, .035], pc: 1, does: ['+', '%', 'ticket money'] },
  floor: { n: 'Floor', lv: ['New boards', 'Club paint', 'Show floor'], cost: [50, 80, 130], run: [2, 2, 3], fx: [.5, 1, 1.5], does: ['+', '', 'energy for each starter, every stretch'] },
  sound: { n: 'Lights and sound', lv: ['Spotlights', 'Light ribbon', 'Light show'], cost: [50, 70, 110], run: [2, 3, 4], fx: [150, 350, 600], does: ['+', '', 'people at every home game'] },
  food: { n: 'Food', lv: ['Popcorn', 'Hot dogs', 'Food hall'], cost: [50, 70, 110], run: [2, 2, 3], fx: [.05, .1, .16], cash: 1, does: ['+', '', 'every stretch'] },
  section: { n: 'Fan section', lv: ['Fan block', 'Drums', 'Big flags'], cost: [50, 80, 130], run: [2, 2, 3], fx: [.2, .4, .6], does: ['+', '', 'points in every home game'] },
  out: { n: 'Outside', lv: ['New square', 'Statue', 'Fountain'], cost: [50, 90, 150], run: [2, 2, 3], fx: [.08, .16, .25], pc: 1, does: ['-', '%', 'fans lost after a bad stretch'] }
}, KEYS = Object.keys(P), none = () => Object.fromEntries(KEYS.map(k => [k, 0]));
/* what the old arena was, in pieces: the same seats, no dearer to run, and worth at least what was paid for it */
const WAS = [{}, { deck: 2, board: 1 }, { deck: 4, board: 2, front: 1, sound: 1, food: 1, out: 1 }];
const lv = (S, k) => (S.house && S.house[k]) || 0, most = k => P[k].cost.length, fx = (S, k, at) => { const l = at == null ? lv(S, k) : at; return l ? P[k].fx[l - 1] : 0; }, settle = S => { S.arena = lv(S, 'deck') / 2; return S; };
/* a run with no pieces: a new one, or one from before there were any. And a save is somebody's file, so what is in it is read with care */
function start(S) { if (!S.house || typeof S.house !== 'object') S.house = { ...none(), ...WAS[clamp(Math.round(+S.arena || 0), 0, 2)] }; for (const k of KEYS) S.house[k] = clamp(Math.floor(+S.house[k] || 0), 0, most(k)); return settle(S); }
const seats = S => BASE + fx(S, 'deck'), /* the table is in units of a cap of PAY.BASE. This is dollars of the season: what level l + 1 costs */ costAt = (S, k, l) => root.PAY ? root.PAY.neat(P[k].cost[l] * root.PAY.scale(S.year)) : P[k].cost[l], next = (S, k) => lv(S, k) < most(k) ? costAt(S, k, lv(S, k)) : null, run = (S, k) => (k ? [k] : KEYS).reduce((a, k) => a + P[k].run.slice(0, lv(S, k)).reduce((x, y) => x + y, 0), 0), left = S => KEYS.filter(k => next(S, k) != null), worth = S => KEYS.reduce((a, k) => a + P[k].cost.slice(0, lv(S, k)).reduce((x, y) => x + y, 0), 0);
/* what comes back on it from a promise that was kept: on the upper deck, which always costs at least that much */
const back = (S, k) => { const v = (S.perk && S.perk.build) || 0; return k === 'deck' && v ? Math.min(v, next(S, k) || 0) : 0; }, price = (S, k) => next(S, k) == null ? null : next(S, k) - back(S, k);
function buy(S, k) { const c = price(S, k); if (c == null || S.cash < c) return false; if (back(S, k)) S.perk.build = 0; root.BOOKS.put(S, 'build', -c, k); S.house[k]++; settle(S); return true; }
/* the food a full night of people buys, over a stretch: about what is on the page is what the bank gets (sim.js, verdict) */
const food = (S, people, nights, dear, at) => Math.round(people * nights / 1000 * fx(S, 'food', at) * dear);
/* the number a page shows, from the one the game plays. crowd: { draw, home, dear } for the food, from the last stretch or what the next should bring */
function says(S, k, at, crowd) { const p = P[k], v = fx(S, k, at), n = p.cash ? food(S, crowd.draw, crowd.home, crowd.dear, at) : p.pc ? +(v * 100).toFixed(1) : v; return { v: n, cash: !!p.cash, a: p.does[0], b: p.does[1], what: p.does[2] }; }
/* somebody else's building, made up from the club and the year: what they had by then, and never grander than the years allow */
function theirs(t, year) { let h = 7; for (const c of String(t)) h = h * 31 + c.charCodeAt(0) >>> 0; const era = clamp((year - 1974) / 45, 0, 1), o = none(); KEYS.forEach((k, i) => { h = Math.imul(h ^ h >>> 13, 1274126177) + i >>> 0; o[k] = clamp(Math.round(most(k) * (.3 + era * .55) + (h % 100 / 100 - .5) * 1.6), k === 'deck' ? 2 : 0, most(k)); }); return o; }
root.ARENA = { P, KEYS, BASE, WAS, MOST: BASE + P.deck.fx[3], none, lv, most, fx, start, seats, costAt, next, price, back, run, left, worth, buy, food, says, theirs };
})(typeof window !== 'undefined' ? window : globalThis);
