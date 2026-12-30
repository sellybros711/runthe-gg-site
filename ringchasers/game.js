/* RUN THE RAFTERS: THE GAME ITSELF, one trip down the floor at a time. No page in here: it runs in node too.
   Every game the club plays is played by trip(): the nights you only hear about, the series, and the big night you watch. There is one set of odds, so what
   you watch is what the calendar is made of (tools/games.js holds the two side by side).
   HOW GOOD THE MEN ARE IS NOT DECIDED HERE. sim.js adds up the men, how drilled they are and the building, and hands over one number, edge: points a night. A trip only spends it.
   The rest (who shoots, what he shoots, who fouls whom) is measured against the club's own average, so it moves points between men and minutes and never adds any.
   WHO A TEAM IS, IS DECIDED HERE AND NOWHERE ELSE: see PERK. That is the one thing that makes points, and it makes them out of baskets, stops and boards you can see and count.
   A trip ends with a shot, a turnover, a whistle or the horn. A second chance after a rebound is a trip of its own. */
(function (root) {
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
/* THE YEARS. pace: trips a side. to: thrown away. orb: misses got back. three: share of shots from behind the line, and how many of them drop. foul, reach: how
   often a shooter is hit, and a man without one. mid, hook, step, oop: how much a year liked each. v: what a trip of each way to play is worth beside the others.
   ast: how often a basket off a pass is written down as an assist. tm: rebounds that go to the club and to no man (off a knee, out of bounds). SOLVE=1 node tools/balance.js score makes adj, ast and tm.
   sec, adj, adj3, tw, swap: seconds a trip, and what makes the pace, the scoring, the
   line and a point of edge come out right. They were solved for, not chosen: after a change to a shot or a set, run tools/games.js and look */
const YEARS = [
  [1974, { pace: 104.5, to: .1511, orb: .3028, three: 0, p3: 0, foul: 1.0427, reach: .1165, mid: 1.5, hook: 1.7, step: .2, oop: .2, adj: -.0965, ast: .671, tm: .015, sec: 16.5918, swap: 1.4335, adj3: 0, tw: 1, v: [.059, -.012, -.055, -.051, -.117] }],
  [1979, { pace: 103, to: .1504, orb: .3258, three: .032, p3: .28, foul: 1.3257, reach: .0995, mid: 1.42, hook: 1.4, step: .25, oop: .35, adj: -.0581, ast: .701, tm: .019, sec: 16.6728, swap: 1.3952, adj3: -.0098, tw: .0702, v: [.069, .004, -.061, -.037, -.113] }],
  [1986, { pace: 100.8, to: .1378, orb: .3297, three: .055, p3: .31, foul: 1.4987, reach: .0883, mid: 1.35, hook: 1.1, step: .35, oop: .55, adj: -.0546, ast: .731, tm: .018, sec: 17.1337, swap: 1.3749, adj3: -.033, tw: .4575, v: [.059, -.003, -.055, -.045, -.119] }],
  [1991, { pace: 96.6, to: .1351, orb: .3243, three: .09, p3: .335, foul: 1.6231, reach: .0807, mid: 1.3, hook: .9, step: .45, oop: .65, adj: -.0475, ast: .732, tm: .03, sec: 16.8132, swap: 1.4603, adj3: -.0308, tw: .6666, v: [.078, .016, -.04, -.024, -.104] }],
  [1995, { pace: 91.8, to: .1425, orb: .3132, three: .2, p3: .366, foul: 1.8243, reach: .0912, mid: 1.15, hook: .8, step: .5, oop: .7, adj: -.0825, ast: .776, tm: .073, sec: 18.2116, swap: 1.5602, adj3: -.0355, tw: .774, v: [.075, .013, -.032, -.026, -.067] }],
  [2003, { pace: 90.5, to: .1412, orb: .288, three: .187, p3: .347, foul: 1.6438, reach: .09, mid: 1.2, hook: .65, step: .6, oop: .75, adj: -.0905, ast: .75, tm: .075, sec: 18.5567, swap: 1.5885, adj3: -.0336, tw: .8141, v: [.081, .011, -.032, -.017, -.076] }],
  [2010, { pace: 92.1, to: .1355, orb: .2637, three: .222, p3: .358, foul: 1.8497, reach: .0792, mid: 1.05, hook: .6, step: .7, oop: .85, adj: -.0792, ast: .722, tm: .055, sec: 18.5899, swap: 1.6635, adj3: -.0382, tw: .7689, v: [.083, .021, -.037, -.023, -.082] }],
  [2015, { pace: 95.8, to: .1334, orb: .233, three: .285, p3: .354, foul: 1.7693, reach: .0774, mid: .8, hook: .5, step: .85, oop: .95, adj: -.0679, ast: .722, tm: .037, sec: 17.4641, swap: 1.7662, adj3: -.0411, tw: .7222, v: [.079, .018, -.023, -.01, -.08] }],
  [2019, { pace: 100, to: .1287, orb: .2192, three: .385, p3: .358, foul: 1.677, reach: .0833, mid: .5, hook: .45, step: 1, oop: 1, adj: -.0728, ast: .723, tm: .063, sec: 16.3981, swap: 1.8856, adj3: -.0326, tw: .744, v: [.056, .017, -.028, .006, -.07] }],
  [2024, { pace: 98.8, to: .1207, orb: .2411, three: .42, p3: .36, foul: 1.7018, reach: .0637, mid: .42, hook: .45, step: 1, oop: 1, adj: .0051, ast: .761, tm: .004, sec: 16.8493, swap: 1.9002, adj3: -.0326, tw: .7832, v: [.049, .012, -.025, -.002, -.057] }]
];
const eras = {}; function eraOf(y) { if (eras[y]) return eras[y]; let i = 0; while (i < YEARS.length - 1 && YEARS[i + 1][0] <= y) i++; const [a, A] = YEARS[i], [b, B] = YEARS[Math.min(i + 1, YEARS.length - 1)], t = b > a ? clamp((y - a) / (b - a), 0, 1) : 0, o = {}; for (const k in A) o[k] = Array.isArray(A[k]) ? A[k].map((v, i) => v + (B[k][i] - v) * t) : A[k] + (B[k] - A[k]) * t; if (y < 1979) o.three = 0; return eras[y] = o; }

/* THE SHOTS. [how often it drops for an average man, the skill it takes, how often he is hit taking it, where: rim, post, mid or three, how often a miss of it was blocked] */
const SHOT = {
  layup: [.575, 'I', .20, 'rim', .19], finger: [.555, 'P', .17, 'rim', .17], reverse: [.53, 'P', .15, 'rim', .12], dunk: [.90, 'I', .13, 'rim', .5], oop: [.84, 'I', .08, 'rim', .1], putback: [.56, 'I', .16, 'rim', .16],
  hook: [.455, 'I', .11, 'post', .06], fade: [.42, 'S', .07, 'post', .05], turn: [.435, 'I', .10, 'post', .10], floater: [.43, 'P', .06, 'mid', .05], pullup: [.405, 'S', .03, 'mid', .05], step: [.405, 'S', .03, 'mid', .02], catch2: [.43, 'S', .025, 'mid', .05],
  catch3: [.005, 'S', .012, 'three', .02], corner3: [.025, 'S', .010, 'three', .02], pull3: [-.03, 'S', .012, 'three', .02], step3: [-.02, 'S', .014, 'three', .01], deep3: [-.05, 'S', .006, 'three', 0], heat: [-.02, 'S', .006, 'three', 0]
}, THREE = k => SHOT[k][3] === 'three';
/* WHAT EACH SET LOOKS FOR. big, guard and wing: which shots a man of that sort gets out of it, and how much. A set nobody on the floor can finish is not run */
const SET = {
  brk: { sets: { break: 1 } }, half: { sets: { horns: 1, flex: .9, give: .8, back: .55, iso: .75 } }, pnr: { sets: { pnr: 1 } }, post: { sets: { post: 1 } }, three: { sets: { kick: 1, pindown: .9 } }
}, GETS = {
  break: { big: { layup: .8, dunk: 1, oop: .5, catch3: .3 }, guard: { layup: 1, finger: .7, dunk: .35, reverse: .25, floater: .15, pull3: .5, catch3: .4 }, wing: { layup: 1, finger: .4, dunk: 1, oop: .35, catch3: .8 } },
  pnr: { big: { dunk: 1, layup: 1, oop: .75, catch2: .9, catch3: .9, floater: .25, hook: .3 }, guard: { pullup: 1.1, floater: .9, layup: .6, finger: .4, step: .35, pull3: 1, step3: .4 }, wing: { catch2: .8, corner3: 1.2, catch3: .6, layup: .35, pullup: .4 } },
  horns: { big: { catch2: 1.2, hook: .3, dunk: .4, oop: .4, layup: .5, catch3: .6 }, guard: { pullup: 1, floater: .7, layup: .5, reverse: .3, pull3: .7 }, wing: { catch2: 1, reverse: .4, layup: .5, catch3: .7, corner3: .5 } },
  flex: { big: { layup: 1, dunk: .5, catch2: 1, turn: .3 }, guard: { catch2: 1.2, reverse: .5, layup: .6, catch3: .6 }, wing: { catch2: 1.2, layup: .8, reverse: .4, dunk: .2, catch3: .6 } },
  give: { big: { layup: .8, dunk: .8, hook: .3 }, guard: { layup: 1, finger: .7, reverse: .5, floater: .4, pull3: .1 }, wing: { layup: 1, dunk: .6, reverse: .4, oop: .3, catch2: .2 } },
  back: { big: { layup: .7, dunk: .8, oop: .5 }, guard: { layup: 1, reverse: .6, finger: .3 }, wing: { layup: .9, dunk: .6, oop: .5, reverse: .3 } },
  iso: { big: { fade: .8, layup: .5, dunk: .4, turn: .4, step: .3, pull3: .2 }, guard: { step: .9, pullup: 1.2, layup: .7, finger: .3, floater: .4, step3: .7, deep3: .16, pull3: .4 }, wing: { pullup: 1, step: .7, fade: .8, layup: .6, dunk: .5, step3: .5, pull3: .3 } },
  post: { big: { fade: .8, turn: 1, hook: 1.2, layup: .8, dunk: .5 }, guard: { catch2: .7, reverse: .5, catch3: 1, fade: .25, corner3: .6 }, wing: { fade: 1, turn: .7, catch2: .4, layup: .3, reverse: .3, catch3: .7, corner3: .5 } },
  kick: { big: { catch2: .8, catch3: .8, dunk: .3 }, guard: { catch3: 1, corner3: .7, catch2: .5, floater: .35, layup: .3 }, wing: { corner3: 1.1, catch3: .8, catch2: .5, layup: .25 } },
  pindown: { big: { catch2: 1, catch3: .6 }, guard: { catch2: 1, catch3: 1.1, corner3: .3, pullup: .4 }, wing: { catch2: 1, catch3: 1, corner3: .4, pullup: .3 } },
  inb: { big: { layup: .8, oop: .5, turn: .8, hook: .5, catch2: .4 }, guard: { catch2: 1, catch3: 1, pullup: .6, layup: .3, corner3: .4 }, wing: { catch2: 1, catch3: .9, corner3: .5, oop: .25, fade: .4, layup: .3 } }
};
/* the same, laid out for speed: by set and by sort of man, [shots inside the line, how much of each], and behind it */
const LOOKS = {}; for (const k in GETS) { LOOKS[k] = {}; for (const m in GETS[k]) LOOKS[k][m] = [false, true].map(t => { const l = Object.keys(GETS[k][m]).filter(q => THREE(q) === t); return { l, w: l.map(q => GETS[k][m][q]) }; }); } const SETS = {}; for (const k in SET) SETS[k] = { l: Object.keys(SET[k].sets), w: Object.values(SET[k].sets) };
const FIT3 = { break: .75, pnr: .95, horns: .9, flex: .5, give: .1, back: 0, iso: .9, post: .7, kick: 1.9, pindown: 1.5, inb: 1 };
const SKN = { brk: 'P', half: 'S', pnr: 'P', post: 'I', three: 'S' }, IN = { PG: 74, SG: 77, SF: 79, PF: 81, C: 83 }, tallest = {};
const inches = (m, y) => { const k = m.i; if (k in tallest) return tallest[k]; let h = null; if (typeof root.look === 'function' && String(k)[0] === 'r') h = (root.look(k, y) || {}).h; return tallest[k] = h || IN[m.p] || 78; };
/* AT THE LINE. The site's file has no free throw numbers, so a man's Shooting stands in, less for the ones who live at the rim: 53% to 91% */
const line = m => clamp(.535 + (m.S - 40) * .0058 - (m.I > 82 && m.S < 74 ? .06 : 0) + (m.p === 'PG' || m.p === 'SG' ? .02 : 0), .5, .91);
const sort = m => m.p === 'C' || m.p === 'PF' ? 'big' : m.p === 'PG' || m.p === 'SG' ? 'guard' : 'wing';
/* WHAT A TEAM'S NAME DOES TO A TRIP. Three steps for each way to play (drills.js has the words). side().pk says which of them a club has and how strongly, 1 is all of it.
   plan: a trip that would have been something else becomes this one, in p of the trips it could happen on. when: live (a rebound or a steal), steal, block, made (after a basket), any (any trip that is not in a hurry).
   sys, set: what they run. who: big, trail, shoot, guard, wing, any or hot. shots: what goes up, the first of them the year and the set allow. q: how much better it is than the same shot on any other trip
   on: inside a set they were running anyway. Everything else is a rule in trip(), and its size is here: q for a shot, to for a turnover, orb for a board, fl for a whistle, ft for a free throw.
   tune: how often a step shows is fixed, and how much good it does is sized by year, because the same step has to be worth about the same in 1974 and in 2019. Solved for by tools/perks.js, not chosen */
const PERK = {
  brk1: { plan: 'live', p: .24, sys: 'brk', set: 'break', q: .06 }, brk2: { on: 'break', p: .45, who: 'trail', shots: ['catch3', 'layup'], q: .18 }, brk3: { plan: 'made', p: .18, sys: 'brk', set: 'break', q: .08 },
  half1: { plan: 'any', p: .2, sys: 'half', set: 'kick', who: 'shoot', shots: ['corner3', 'catch3', 'catch2'], q: .08 }, half2: { to: .11 }, half3: { plan: 'any', p: .13, sys: 'half', set: 'back', who: 'any', shots: ['layup', 'reverse', 'dunk'], q: .07 },
  pnr1: { plan: 'any', p: .06, sys: 'pnr', set: 'pnr', who: 'big', shots: ['dunk', 'layup', 'oop'], q: .06 }, pnr2: { plan: 'any', p: .13, sys: 'pnr', set: 'pnr', who: 'guard', shots: ['pullup', 'layup', 'floater'], q: .14, cov: 'switch' }, pnr3: { plan: 'any', p: .13, sys: 'pnr', set: 'pnr', who: 'wing', shots: ['corner3', 'catch2'], q: .09 },
  post1: { plan: 'any', p: .18, sys: 'post', set: 'post', who: 'big', q: .1 }, post2: { fl: .24 }, post3: { q: .05 },
  three1: { plan: 'any', p: .15, sys: 'three', set: 'kick', who: 'shoot', shots: ['corner3', 'catch2'], q: .07 }, three2: { q: .07, more: 1 }, three3: { plan: 'any', p: .4, sys: 'three', set: 'pindown', who: 'hot', shots: ['catch3', 'catch2'], q: .09 },
  man1: { q: .025 }, man2: { p: .55, q: .08 }, man3: { q: .065 }, zone1: { q: .045 }, zone2: { orb: .15 }, zone3: { p: .2, q: .14 }, press1: { to: .035 }, press2: { plan: 'steal', p: .75, sys: 'brk', set: 'break', q: .1 }, press3: { to: .05 },
  reb1: { orb: .045 }, reb2: { p: .3, q: .12 }, reb3: { orb: .17 }, clu1: { ft: .09, to: .28 }, clu2: { p: .35, q: .11 }, clu3: { q: .08 }, deep1: { q: .035 }, deep2: { q: .035 }, deep3: { q: .045 },
  gun1: { plan: 'any', p: .15, sys: 'brk', set: 'break', who: 'shoot', shots: ['pull3', 'catch3', 'floater', 'layup'], q: .08 }, gun2: { on: 'break', p: .45, who: 'trail', shots: ['catch3', 'pull3', 'layup'], q: .19 }, gun3: { q: .045 },
  tower1: { q: .045, blk: .2 }, tower2: { p: .24 }, tower3: { plan: 'block', p: .6, sys: 'brk', set: 'break', q: .08 }
}, PLANS = Object.keys(PERK).filter(k => PERK[k].plan), ONS = Object.keys(PERK).filter(k => PERK[k].on), CRUNCH = 360, TUNE = [1974, 1995, 2019], TUNED = /*TUNED*/{ brk1: [0.5,0.46,0.51], brk2: [0.66,1.12,1.03], brk3: [0.59,0.65,0.86], half1: [0.75,0.49,0.62], half2: [0.58,0.39,0.7], half3: [0.6,0.5,0.45], pnr1: [0.2,0.29,0.22], pnr2: [0.72,1.03,1.42], pnr3: [1.54,0.81,1.33], post1: [0.66,0.69,0.54], post2: [0.63,0.53,0.28], post3: [0.52,0.84,0.91], three1: [0.58,0.43,0.55], three2: [0.54,0.33,0.64], three3: [0.77,0.78,0.75], man1: [0.57,0.37,0.42], man2: [0.15,0.6,0.15], man3: [0.36,0.74,0.81], zone1: [0.55,0.97,0.65], zone2: [0.51,0.63,0.66], zone3: [0.63,0.58,0.59], press1: [0.88,0.82,0.61], press2: [0.5,0.59,0.92], press3: [0.73,0.71,0.53], reb1: [0.55,0.55,0.39], reb2: [0.66,0.53,0.84], reb3: [0.57,0.67,0.83], clu1: [0.78,0.96,1.09], clu2: [1.05,0.89,0.66], clu3: [0.93,0.95,0.77], deep1: [0.79,0.66,0.45], deep2: [0.85,1.28,1.01], deep3: [0.86,0.58,0.53], gun1: [0.37,0.72,0.87], gun2: [0.15,1.16,1.12], gun3: [0.29,0.78,0.86], tower1: [0.59,0.91,0.71], tower2: [1.26,0.68,0.56], tower3: [1.51,2.73,1.38] }/*END*/;
const tuned = (k, y) => { const t = TUNED[k]; if (!t) return 1; const i = y < TUNE[1] ? 0 : 1, u = clamp((y - TUNE[i]) / (TUNE[i + 1] - TUNE[i]), 0, 1); return t[i] + (t[i + 1] - t[i]) * u; };
/* what the bench gives up when it takes something away: their boards, a kind of shot for the other side, your own break or your own rim */
const EVENED = .024;    // every club has a name now, and most of them put points on the board. This much comes off every shot, theirs and yours, so the year still scores like the year
const NOLINE = .13;   // before the line a man left open is only two points, so he has to be more open to be worth the pass
const COST = { orb: .025, rim: .018, out: .015, run: .6, myrim: .023, legs: .009 };
/* a man for a night */
const suit = (m, k, y) => ({ m, k, kind: sort(m), h: inches(m, y), ft: line(m), u: Math.pow(Math.max(2.5, m.pts + 3), .86) * (k > 4 ? .9 : 1), rl: root.ROLES ? root.ROLES.kit(m, y) : null, nat: root.ROLES ? root.ROLES.born(m, y) : null, pf: 0, pts: 0, fg: 0, fga: 0, fta: 0, ftm: 0, reb: 0, ast: 0, stl: 0, blk: 0, run: 0, gone: 0 });
/* WHO GETS THE BALL. A man's part of the points, the rebounds and the assists is what he does in real life (sim.js, does), times what his role has changed since he had it from the league, and no more: a weak club's
   best man does not get everybody's shots. What the eight of them are short of a club's points is spread over all of them by minutes (want), and past TOPS a man is guarded by two and gets HARD of the rest.
   share() then finds how often each has to be picked to come out there, over the fives of a night (FIVES) and the plays they run, so a big man still scores on post ups and a guard on the break.
   PAYS: what a turn with the ball is worth to him: more to a big man near the rim, and more to a scorer than to the rest */
const FIVES = [[.5, []], ...[1, 2, 5, 6].map(h => [.125, [0, 1, 2].map(i => (i * 2 + h) % 5)])], MINS = [30, 30, 36, 36, 36, 24, 24, 24], TOPS = 30, HARD = .8, PAYS = p => ({ big: 1.05, guard: .97, wing: .98 })[p.kind] * (.76 + .0105 * Math.min(TOPS, p.t));
const seats = P => FIVES.map(([w, out]) => { const on = P.slice(0, 5); out.forEach((k, i) => { if (P[5 + i]) on[k] = P[5 + i]; }); return [w, on.map(p => p.k), out.length > 0]; });
function share(F, G, want) { const n = want.length, all = want.reduce((a, b) => a + b, 0) || 1, w = want.map(v => v / all + 1e-4); for (let it = 0; it < 6; it++) { const got = Array(n).fill(0); for (const [f, on, deep] of F) for (const [m, g] of G) { let t = 0; for (const i of on) t += w[i] * g[i] * (deep ? g.d[i] : 1); for (const i of on) got[i] += f * m * w[i] * g[i] * (deep ? g.d[i] : 1) / t; } for (let i = 0; i < n; i++) if (got[i] > 0) w[i] *= clamp((want[i] / all + 1e-4) / got[i], .2, 5); } return w; }
/* how well a man goes with a play: the skill it takes */
const goesWith = (q, sk, sys) => (q.rl && q.rl.sys && q.rl.sys[sys] || 1) * Math.pow(Math.max(6, q.m[sk] - 42) / 30, sys === 'post' ? 1.9 : 1.15) * (sys === 'post' && q.kind === 'guard' ? .35 : 1);
/* A CLUB FOR A NIGHT. men: the five in their places and then the bench. can: how well it runs each thing, 0 to 1 (SIM.runs, and nothing else says so). def: what it guards in. lean: what they go to more tonight.
   pk: what their name puts on the floor, { step: how strongly }. sig: a set of their own { n, set }. cost: what the bench gave up tonight to take something away (COST) */
const RUNS = .7, POWER = 1.15, LEANED = 2, OFFS = ['brk', 'half', 'pnr', 'post', 'three'];
function side(o, year, era) {
  const E = eraOf(year);
  const P = o.men.map((m, k) => suit(m, k, year)); if (root.ROLES) root.ROLES.dress(P); const five = P.slice(0, 5), mix = OFFS.map(s => Math.pow(Math.max(.07, o.can[s] * era(s, year)), POWER) * (o.lean && o.lean.includes(s) ? LEANED : 1)), tot = mix.reduce((a, b) => a + b, 0);
  { const n = P.length, F = seats(P), up = (p, k) => (p.rl && p.rl[k] || 1) / (p.nat && p.nat[k] || 1), mins = MINS.slice(0, n).reduce((a, b) => a + b, 0), flat = l => { l.d = P.map(() => 1); return [[1, l]]; };
    const pts = P.map(p => Math.max(2, p.m.pts) * up(p, 'u')), short = Math.max(0, E.pace * 1.08 - pts.reduce((a, b) => a + b, 0)); P.forEach((p, i) => { const v = pts[i] + short * MINS[i] / mins; p.t = v > TOPS ? TOPS + (v - TOPS) * HARD : v; });
    const G_ = OFFS.map((s, i) => { const g = P.map(p => goesWith(p, SKN[s], s)); g.d = P.map(p => p.k > 4 && p.rl && p.rl.bu || 1); return [mix[i] * (i ? 1 : .5) / mix.reduce((a, b) => a + b, 0), g]; }); share(F, G_, P.map(p => p.t / PAYS(p))).forEach((v, i) => { P[i].w = v; });
    const st = o.st || P.map(p => [Math.pow(Math.max(8, p.m.I - 40), 1.4), Math.pow(Math.max(6, p.m.P - 38), 1.8) * (p.kind === 'guard' ? 1.6 : 1)]); share(F, flat(P.map(() => 1)), P.map((p, i) => Math.max(.3, st[i][0]) * up(p, 'rb'))).forEach((v, i) => { P[i].wr = v; }); share(F, flat(P.map(() => 1)), P.map((p, i) => Math.max(.2, st[i][1]) * up(p, 'pa'))).forEach((v, i) => { P[i].wa = v; }); }
  const sum = P.reduce((a, p) => a + p.t, 0), av = f => P.reduce((a, p) => a + p.t * f(p), 0) / sum;
  /* a break is an easier two than a post up. So what a club runs a lot of is taken back out here, evenly, from all of it */
  const wt = mix.map((m, i) => m * (i ? 1 : RUNS)), all = wt.reduce((a, b) => a + b, 0), tilt = E.v ? wt.reduce((a, w, i) => a + w * E.v[i], 0) / all : 0;
  const pk = {}, on_ = {}; for (const k in o.pk || {}) { on_[k] = o.pk[k]; pk[k] = o.pk[k] * tuned(k, year); }
  return { pk, often: on_, log: {}, sig: o.sig || null, cost: o.cost || null, star: P.slice(0, 5).sort((a, b) => b.t - a.t)[0], stop: five.slice().sort((a, b) => b.m.D - a.m.D)[0], P, tilt, on: five, five, can: o.can, def: o.def || 'man', lean: o.lean || null, mix, at: { S: av(p => p.m.S), P: av(p => p.m.P), I: av(p => p.m.I), D: five.reduce((a, p) => a + p.m.D, 0) / 5, ft: av(p => p.ft) }, crisp: OFFS.reduce((a, s, i) => a + mix[i] * o.can[s], 0) / tot, pts: 0, tf: 0, tf2: 0, to: 2, sys: { brk: [0, 0], half: [0, 0], pnr: [0, 0], post: [0, 0], three: [0, 0] }, st: { poss: 0, fga: 0, tpa: 0, tpm: 0, fgm: 0, fta: 0, ftm: 0, pf: 0, tov: 0, orb: 0, reb: 0 }, shots: {}, sets: {} };
}
/* a game about to start. edge: how many points a night the first club is better by. close: what its closing is worth when it is tight */
function open(r, year, era, us, th, edge, close) { const tip = r() < .5 ? 0 : 1; return { r, year, E: eraOf(year), T: [side(us, year, era), side(th, year, era)], edge, close: close || 0, q: 1, t: 720, s: tip, first: tip, live: 0, orb: 0, out: 0, dead: 1, aft: 0, clu: 0, over: 0, boost: 1, wait: null, shift: -1, late: { up3: 0, chase: 0, chased: 0, got: 0 }, slack: 0 }; }
const copy = G => ({ ...G, late: { ...G.late }, T: G.T.map(T => { const M = new Map(T.P.map(p => [p, { ...p }])); return { ...T, P: T.P.map(p => M.get(p)), on: T.on.map(p => M.get(p)), five: T.five.map(p => M.get(p)), star: M.get(T.star), stop: M.get(T.stop), hot: T.hot ? M.get(T.hot) : null, log: {}, st: { ...T.st }, sys: Object.fromEntries(Object.entries(T.sys).map(([k, v]) => [k, v.slice()])), shots: {}, sets: {} }; }) });

/* WHO IS OUT THERE. The five start and finish each half, and the bench gets its minutes in between. Five fouls and a man sits until the last two minutes. Six and he is done.
   A club in front at the end puts its free throw shooters on the floor */
const SIT = 5, OUT = 6, BACK = 120;
function lineup(G, force, live) {
  const h = G.q < 4 ? (G.q - 1) * 2 + (G.t > 360 ? 0 : 1) : G.q === 4 ? G.t > 480 ? 6 : 7 : 8; if (h === G.shift && !force || live && G.q >= 4) return; G.shift = h; const deep = h === 1 || h === 2 || h === 5 || h === 6; G.deep = deep;
  for (let s = 0; s < 2; s++) { const T = G.T[s], lead = T.pts - G.T[1 - s].pts, end = G.q >= 4 && G.t <= BACK, able = p => p.pf < OUT && (p.pf < SIT || end); let on = T.five.slice();
    if (deep) for (let i = 0; i < 3; i++) { const b = T.P[5 + i]; if (b && able(b)) on[(i * 2 + h) % 5] = b; }
    for (let k = 0; k < 5; k++) if (!able(on[k])) { const l = T.P.filter(p => !on.includes(p) && able(p)); l.sort((a, b) => (b.m.o - (b.kind === on[k].kind ? 0 : 5)) - (a.m.o - (a.kind === on[k].kind ? 0 : 5))); if (l[0]) on[k] = l[0]; }
    if (G.q >= 4 && G.t < 50 && lead > 0 && lead < 11) { const k = [0, 1, 2, 3, 4].sort((a, b) => on[a].ft - on[b].ft)[0], l = T.P.filter(p => !on.includes(p) && able(p)).sort((a, b) => b.ft - a.ft)[0]; if (l && l.ft > on[k].ft + .07) on[k] = l; }
    T.on = on; }
}
/* T: the club that has been fouling. Its next foul is two free throws: the fifth of a quarter, or the second inside two minutes */
const bonus = (G, T) => T.tf > 3 || G.q >= 4 && G.t <= 120 && T.tf2 > 0;
function whistle(G, T, p) { if (++p.pf >= SIT) G.check = 1; T.tf++; T.st.pf++; }
const hard = (G, T) => { const b = bonus(G, T); if (G.q >= 4 && G.t <= 120) T.tf2++; return b; };
const NEED = (G, s) => G.T[1 - s].pts - G.T[s].pts;
/* the points one more point of make rate is worth over a trip, and how hard a lead leans back on itself: men in front ease off and men behind do not */
const EASE = .0058, SKILL = .0024, STOP = .0014, CRISP = .10;

/* counted when it goes in, and counted only when it was the name that did it. The rest are counted every time */
const COUNT_MADE = new Set(['brk1', 'half1', 'pnr1', 'post3', 'reb2', 'deep1', 'deep2']), COUNT_BAND = new Set(['man1', 'zone1', 'man2', 'tower1', 'deep3', 'gun3', 'clu3']);
const PV = new Float64Array(16);
/* ONE TRIP. o: an order from the bench. { m, sys, set, three, p }: this man, this way, and it goes in p of the time. { d: 'foul' | 'line' | 'trap' | 'play' }: how to guard this one */
function trip(G, o) {
  const r = G.r, s = G.s, A = G.T[s], D = G.T[1 - s], E = G.E, late = G.q >= 4, lead = A.pts - D.pts, t = G.t, t0 = t; if (G.shift < 0 || G.dead && (G.check || late && t < 125)) { lineup(G, true); G.check = 0; } else lineup(G, false, !G.dead);
  const on = A.on, dn = D.on, b = { side: s, us: s === 0, q: G.q, t0, t1: t, sys: null, set: null, sh: null, pass: null, dm: null, by: null, shot: null, val: 0, n: 0, made: false, how: 'miss', fl: null, ft: null, reb: null, ro: 0, ankle: 0, cov: null, off: on, dfn: dn, def: D.def, inb: G.out, second: G.orb, quick: 0, hold: 0, first: !G.orb && !G.out, timeout: 0, last: false, pk: null, pks: 0, sig: null, ordered: !!(o && o.m) };
  if (b.first) A.st.poss++; if (o && o.timeout && A.to > 0) { A.to--; b.timeout = 1; b.inb = 2; }
  /* TIMEOUT TO MOVE IT UP. Tied or behind late, after they score */
  else if (late && t < 32 && t > 2 && lead <= 0 && lead >= -4 && A.to > 0 && G.dead && b.first && !G.out && !(o && o.m)) { A.to--; b.timeout = 1; b.inb = 2; }
  const RL = root.ROLES && !root.ROLES.off ? root.ROLES : null, of = (q, k) => q.rl && q.rl[k] || 1, has = (l, k) => RL ? RL.sum(l, k) : 0;   // what the men's roles do to this trip (roles.js). of: one man's share of something. has: what those on the floor add up to
  const pick = (l, f) => { const n = l.length; let x = 0; for (let i = 0; i < n; i++) x += PV[i] = f(l[i], i); let y = r() * x; for (let i = 0; i < n; i++) if ((y -= PV[i]) < 0) return l[i]; return l[n - 1]; };
  /* A STEP SHOWS. T: whose it is. n counts it, gain is what it was worth against the same trip without it. b.pk is the one the booth and the page may point at */
  const a = A.pk, d_ = D.pk, note = (T, k, n, pts, gain, show) => { const l = T.log[k] || (T.log[k] = [0, 0, 0]); l[0] += n; l[1] += pts; l[2] += gain; if (show && (!b.pk || show > 1)) { b.pk = k; b.pks = T === A ? s : 1 - s; } }, crunch = late && t <= CRUNCH && Math.abs(lead) <= 12;
  const end = (turn, live, secs) => { G.t = Math.max(0, t - secs); b.t1 = G.t; if (turn) { G.s = 1 - s; G.orb = 0; G.out = 0; } G.live = live ? live === true ? 1 : live : 0; G.aft = turn && !live && b.n > 0 ? 1 : 0; G.dead = live ? 0 : 1; b.s = [G.T[0].pts, G.T[1].pts]; if (G.t <= 0) horn(G, b); return b; };
  const shoot = (p, n) => { const l = []; for (let i = 0; i < n; i++) { const f1 = crunch && a.clu1 ? PERK.clu1.ft * a.clu1 : 0, z = r(), ok = z < p.ft + f1; if (f1 && ok) note(A, 'clu1', 1, 1, z >= p.ft ? 1 : 0, 1); p.fta++; A.st.fta++; if (ok) { p.ftm++; p.pts++; A.st.ftm++; A.pts++; b.n++; } l.push(ok); } b.ft = l; b.fp = p; return l[n - 1]; };
  const misses = secs => { /* the last one stayed out, and it is loose */ const og = r() < .13, T = og ? A : D, m = pick(T.on, q => q === b.fp ? .02 : q.wr); m.reb++; T.st.reb++; b.reb = m; b.ro = og ? 1 : 0; if (og) { A.st.orb++; G.orb = 1; G.out = 0; return end(false, true, secs + .8); } return end(true, true, secs + .8); };

  /* THEY FOUL ON PURPOSE. Behind and running out of clock, a club puts the worst shooter it can catch on the line */
  const chase = late && lead > 0 && !(o && (o.d === 'play' || o.d === 'trap')) && t > 1.2 && (lead <= 2 ? t < 23.5 : lead === 3 ? t < 30 : lead <= 6 ? t < 48 : lead <= 8 ? t < 38 : false), want = o && o.d === 'foul';
  /* UP THREE, seconds left: foul before he can shoot one, or stay on the line */
  const up3 = late && lead === -3 && E.three > 0 && t < 9 && t > 1.5 && !b.second && (want || !(o && o.d) && !(o && o.m) && r() < (G.year < 1995 ? .1 : .3)), line3 = late && lead === -3 && t < 26 && E.three > 0 && !up3 && (o && o.d === 'line' || !(o && o.d) && r() < .6);
  if (chase || up3 || want && lead > 0) {
    const p = pick(on, q => (.35 + Math.pow(1.05 - q.ft, 1.6) * 6) * (q.kind === 'guard' ? 1.5 : 1)), f = pick(dn, q => q.pf >= OUT - 1 ? .15 : 1), secs = Math.min(t - .6, (up3 ? 1.4 : 1.6) + r() * (up3 ? 2.4 : 3.6)); G.t = t - secs; const two = hard(G, D); whistle(G, D, f); Object.assign(b, { sh: p, dm: f, by: f, how: 'foul', set: G.out || b.timeout ? 'inb' : 'hold', sys: 'half', fl: { by: f, kind: up3 ? 'up3' : 'chase', pf: f.pf } }); if (up3) G.late.up3++; else { G.late.chase++; G.late.on = 1 - s; }
    if (!two) { G.out = 1; G.dead = 1; G.orb = 0; return end(false, false, secs); } const ok = shoot(p, 2); G.out = 0; G.orb = 0; if (!ok) return misses(secs); return end(true, false, secs);
  }
  /* HOW LONG THEY TAKE. In front late you hold it. Behind you hurry. With about 35 seconds left you go early to get the ball back, and with one shot left you take all of the clock */
  const sel = o && o.m, trail = late && lead < 0; let secs; const norm = () => { const u = Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.28318 * r()); return clamp(G.pace + 5.2 * u, 4.5, 23.6); }; if (!G.pace) G.pace = E.sec;
  if (b.second) { const z = r(), up = a.reb2 ? PERK.reb2.p * A.often.reb2 : 0; if (b.second === 1 && z >= .42 && z < .42 + up) note(A, 'reb2', 0, 0, .25, 1); secs = b.second === 1 && z < .42 + up ? 1 : 4 + r() * 8; } else secs = norm() * (G.out ? .6 : 1);
  if (!b.second) { if (late && t < 28 && (lead >= 0 || lead >= -3 && t < 26) || !late && t < 27) { if (!(late && lead > 0)) { secs = Math.max(1, t - (trail ? 2.5 + r() * 4 : .6 + r() * 2.6)); b.hold = 1; } else secs = Math.min(23.5, t); } else if (t > 28 && t < 44 && !(late && lead > 3)) { secs = Math.max(3, t - 33 - r() * 2); b.quick = 2; } else if (trail && (t < 150 && lead <= -6 || t < 75 && lead <= -4)) { secs = 4 + r() * 6; b.quick = 1; } else if (late && lead > 0 && t < 110) { secs = 17 + r() * 6.4; b.hold = 2; } }
  secs = Math.min(secs, t); if (t - secs < .35) b.last = true;
  /* WHAT THEY RUN, AND WHO FOR */
  const run_ = (G.live && !G.orb ? 1.35 : .14) * (1 + has(on, 'run')); let sys = sel ? o.sys || 'half' : null, p = sel ? on.find(q => q.m === o.m) || on[0] : null, set = sel ? o.set || null : null, shot = null;
  const put = b.second === 1 && secs === 1; let pk = null, saw = 0; if (put) { sys = 'second'; set = 'second'; shot = 'putback'; const l = G.got && on.includes(G.got) ? G.got : null; p = l || pick(on, q => Math.pow(Math.max(5, q.m.I - 45), 2)); }
  /* what their name makes of this trip */
  if (!sel && !put && !b.last && !b.second && !G.out && !b.timeout && !b.hold) { let y = r(); for (const k of PLANS) if (a[k]) { const Q = PERK[k], w = Q.plan, can = w === 'any' ? !(k === 'three3' && !(A.hot && A.hot.run > 1 && on.includes(A.hot))) : w === 'live' ? G.live > 0 : w === 'steal' ? G.live === 2 : w === 'block' ? G.live === 3 : G.aft; if (!can) continue; let q = Q.p * A.often[k]; if (Q.sys === 'brk' && A.cost === 'run') q *= COST.run; if ((y -= q) < 0) { pk = k; sys = Q.sys; set = Q.set; break; } } }
  if (A.sig && !sel && !put && !b.second && !pk && (b.timeout || late && !b.last && !G.out && t < CRUNCH && r() < .12)) { b.sig = A.sig.n; set = A.sig.set; sys = A.sig.sys; }
  if (!sys) { const hold = b.hold ? .02 : A.cost === 'run' ? COST.run : 1; const m = A.mix, z = m[0] * run_ * hold; let y = r() * (z + m[1] + m[2] + m[3] + m[4]) - z, i = 0; while (y >= 0 && i < 4) y -= m[++i]; sys = OFFS[i]; }
  /* they are back already, so it is a half court trip after all */
  if (sys === 'brk' && d_.man2 && !sel && r() < PERK.man2.p * D.often.man2) { const m = A.mix; let y = r() * (m[1] + m[2] + m[3] + m[4]), i = 0; while (y >= 0 && i < 4) y -= m[++i]; sys = OFFS[i]; set = null; pk = null; saw = 1; note(D, 'man2', 1, 0, .2, 1); }
  if (!set) { set = G.out || b.timeout ? 'inb' : null; if (!set) { const S = SETS[sys]; set = S.l.length === 1 ? S.l[0] : pick(S.l, (q, i) => S.w[i] * (b.hold && q === 'iso' ? 3 : 1)); } if (set === 'break') { secs = Math.min(secs, 3.5 + r() * 4); b.last = t - secs < .35; } } else if (pk && set === 'break') secs = Math.min(secs, 3.5 + r() * 4);
  if (!pk && !sel && !put && !b.sig) { let y = r(); for (const k of ONS) if (a[k] && PERK[k].on === set && (y -= PERK[k].p * A.often[k]) < 0) { pk = k; break; } }
  if (!pk && !p && crunch && a.clu2 && on.includes(A.star) && !put && r() < PERK.clu2.p * A.often.clu2) p = A.star;
  if (!pk && !p && !put && crunch && RL) { const z = on.find(q => q.rl && q.rl.late); if (z && r() < z.rl.late) p = z; }
  if (pk && PERK[pk].who) { const w = PERK[pk].who, f = { big: q => q.kind === 'big' ? Math.pow(Math.max(5, q.m.I - 45), 1.5) : .001, trail: q => q.kind === 'guard' ? .001 : Math.pow(Math.max(4, q.m.S - 45), 1.6), shoot: q => q.kind === 'big' ? .001 : Math.pow(Math.max(4, q.m.S - 45), 1.8), guard: q => q.kind === 'guard' ? Math.pow(Math.max(5, q.m.P - 45), 1.5) : .001, wing: q => q.kind === 'wing' ? 1 : .001, any: q => Math.pow(Math.max(5, q.m.P - 40), 1.3) }[w]; p = w === 'hot' ? A.hot : pick(on, f); }
  if (!p) p = pick(on, q => q.w * goesWith(q, SKN[sys], sys) * (G.deep && q.k > 4 ? of(q, 'bu') : 1));
  const def = b.def = set === 'break' ? 'man' : D.def, k = on.indexOf(p); let dm = RL ? RL.cover(A, D, p, Math.max(0, k)) : dn[Math.max(0, k)];
  /* A SHOOTER WHO CANNOT MISS takes one nobody drew up */
  if (!put) {
    const hot = p.run >= 3 && !sel && (E.three ? r() < .22 : false), must3 = sel ? !!o.three : late && lead <= -3 && t < 30 && E.three > 0 || trail && lead <= -6 && t < 90 && r() < .5, no3 = sel && !o.three || !E.three;
    const g = LOOKS[set][p.kind], tend = Math.pow(Math.max(3, p.m.S - 44) / 28, 1.5) * (p.kind === 'big' ? E.three > .3 ? .62 : .2 : 1.12) * of(p, 't3'), has3 = g[1].l.length > 0, fit3 = FIT3[set]; const big3 = a.three2 && p.kind === 'big' ? 1 + PERK.three2.more * a.three2 : 1, open3 = d_.zone1 ? 1 + .12 * d_.zone1 : 1; let three = !no3 && has3 && (must3 || r() < clamp(E.three * E.tw * tend * big3 * open3 * fit3 * (line3 ? .45 : 1), 0, .92)); if (must3 && !no3) three = true; if (no3) three = false;
    const L_ = pk && PERK[pk].shots && !(must3 && pk) ? PERK[pk].shots.filter(q => GETS[set][p.kind][q] && (!THREE(q) || E.three)) : null; if (L_ && L_.length) shot = THREE(L_[0]) && !/^(brk2|gun)/.test(pk) ? L_[0] : L_.length > 1 ? pick(L_, (q, i) => i ? THREE(q) ? .5 : .25 : 1) : L_[0]; else if (hot && !no3) { shot = 'heat'; } else { const G_ = g[three ? 1 : 0];
      shot = !G_.l.length ? three ? 'catch3' : 'pullup' : pick(G_.l, (q, i) => { const z = SHOT[q][3]; let v = G_.w[i]; if (z === 'mid' || z === 'post') v *= q === 'floater' ? .75 + .3 * (2 - E.mid) : E.mid; if (q === 'hook') v *= E.hook; else if (q === 'oop') v *= E.oop; else if (q === 'step') v *= E.step * 1.6; else if (q === 'step3' || q === 'deep3') v *= E.step; if (q === 'dunk' || q === 'oop') v *= .52 * clamp((p.h - 73) / 7, .08, 1.35) * clamp((p.m.I - 38) / 32, .2, 1.4) * (p.m.y > 11 ? .55 : 1); if (q === 'fade' || q === 'step' || q === 'step3') v *= clamp((p.m.S - 50) / 26, .15, 1.6); if (q === 'deep3') v *= clamp((p.m.S - 76) / 12, 0, 1.6); if (q === 'floater' || q === 'finger') v *= clamp((p.m.P - 48) / 26, .3, 1.5); return p.rl && p.rl.sh ? v * (p.rl.sh[q] || 1) : v; }); }
  }
  /* nobody drives on them. He pulls up instead */
  if (d_.tower2 && !sel && !put && set !== 'break' && SHOT[shot][3] === 'rim' && r() < PERK.tower2.p * d_.tower2) { const l = ['pullup', 'floater', 'catch2', 'turn', 'hook'].filter(q => GETS[set][p.kind][q]); if (l.length) { shot = l[0]; if (pk && !PERK[pk].plan) pk = null; note(D, 'tower2', 1, 0, .2, 1); } }
  { const z = !sel && !put && set !== 'break' && SHOT[shot][3] === 'rim' ? has(dn, 'det') : 0; if (z && r() < z) { const l = ['pullup', 'floater', 'catch2', 'turn', 'hook'].filter(q => GETS[set][p.kind][q]); if (l.length) shot = l[0]; } }
  b.sys = sys; b.set = set; b.sh = p; b.shot = shot; b.val = THREE(shot) ? 3 : 2; b.cap = line3 ? 1 : 0;
  if (set === 'pnr') { const y = G.year, sw = clamp((y - 1998) / 40, .06, .5), q = r(); b.cov = def === 'zone' ? 'drop' : q < sw ? 'switch' : q < sw + .3 ? 'drop' : 'hedge'; if (pk && PERK[pk].cov) b.cov = PERK[pk].cov; b.role = p.kind === 'big' ? /catch/.test(shot) ? 'pop' : 'roll' : p.kind === 'guard' ? 'keep' : 'spot'; }
  if (!put) { const l = on.filter(q => q !== p); b.pass = pick(l, q => q.wa); if (set === 'iso' || set === 'pnr' && b.role === 'keep') b.pass = on.filter(q => q !== p).sort((x, y) => y.m.P - x.m.P)[0]; } else b.pass = null;
  if (set === 'pnr' && b.cov === 'switch' && b.role === 'keep') { const l = dn.filter(q => q.kind === 'big'); dm = l[0] || dm; } b.dm = dm;
  /* CROSSED UP. A man with the ball and the feet, against one who cannot stay with him */
  const live = set === 'iso' || set === 'pnr' && b.role === 'keep' || set === 'kick' && p === b.pass; if (live && /pullup|step|step3|pull3|layup|floater/.test(shot) && !b.last && r() < clamp(.03 + (p.m.P - dm.m.D + 12) / 260, .015, .22)) b.ankle = 1;

  const lift = .05 * ((A.can.reb || 0) - (D.can.reb || 0));
  /* THE ODDS OF THIS ONE. Everything is beside the club's own average, but for the edge */
  const mine = s === 0 ? 1 : -1, N = E.pace, gone = ((G.q - 1) * 720 + 720 - Math.min(720, t)) / 2880, exp = G.edge * Math.min(1, gone) + (G.slack || 0), dev = (G.T[0].pts - G.T[1].pts - exp) * mine; let epp = mine * G.edge * G.boost / 2 / N - clamp(dev, -24, 24) * EASE;
  if (G.close && late && t <= 240 && Math.abs(lead) <= 6) { const v = G.close * .13; epp += mine * v; G.clu += v; }
  epp -= (A.at.ft - .765) * .26 + A.tilt + lift * .47; if (pk && PERK[pk].plan && E.v) epp -= Math.min(0, E.v[OFFS.indexOf(sys)] - A.tilt);   // a trip their name chose is never a worse kind of trip than the one it took the place of
  let to = E.to * (def === 'press' ? 1.22 : def === 'zone' ? .96 : 1) * (b.second ? .5 : 1) * (set === 'break' ? .8 : 1); if (sys !== 'second') { const z = clamp(1 - .35 * (A.can[sys] - A.crisp), .6, 1.4); to *= z; } epp += (to - E.to * (b.second ? .5 : 1)) * 1.28; if (RL) to = Math.max(.02, to * (1 - has(on, 'to')) + (b.second ? .5 : 1) * has(dn, 'take'));
  /* turnovers their names make and save. The band between the two odds is what the name did */
  const safe = (a.half2 ? PERK.half2.to * a.half2 : 0) + (a.clu1 && crunch ? PERK.clu1.to * a.clu1 : 0), trap = (d_.press1 && G.aft && !b.second ? PERK.press1.to * d_.press1 : 0), late4 = d_.press3 && late ? PERK.press3.to * d_.press3 : 0, to0 = to * (1 - Math.min(.7, safe)); const to1 = to0 + trap + late4; if (o && o.d === 'trap') { to += .12; epp += .16; }
  const S = SHOT[shot], sk = S[1], ql = sys === 'second' ? 0 : CRISP * (A.can[sys] - A.crisp); b.crisp = sys === 'second' ? .5 : A.can[sys]; b.stop = D.can[def] || 0;
  /* what their names do to the shot itself: [whose, which step, how much, does it count when it changes nothing] */
  const X = [], z_ = S[3], rim = z_ === 'rim', add = (T, k, v) => { if (v) X.push([T, k, v]); }; if (!sel) {
    if (pk && !saw) add(A, pk, PERK[pk].q * a[pk] + (!E.three && /3/.test((PERK[pk].shots || '')[0]) ? NOLINE : 0)); if (b.sig) X.push([A, 'sig', .08]); const old = G.q >= 3;
    if (a.three2) { if (p.kind === 'big' && !rim) add(A, 'three2', PERK.three2.q * a.three2); else if (rim && p.kind !== 'big') add(A, 'three2', PERK.three2.q * .4 * a.three2); }
    if (a.post3 && old && (rim || z_ === 'post')) add(A, 'post3', PERK.post3.q * a.post3 * (late ? 1.4 : 1)); if (a.reb2 && put) add(A, 'reb2', PERK.reb2.q * a.reb2); if (a.deep1 && G.deep && !A.five.includes(p)) add(A, 'deep1', PERK.deep1.q * a.deep1 * 2); if (a.deep2 && G.q === 3) add(A, 'deep2', PERK.deep2.q * a.deep2); if (a.clu2 && crunch && p === A.star) add(A, 'clu2', PERK.clu2.q * a.clu2);
    if (d_.man1 && !rim) add(D, 'man1', PERK.man1.q * d_.man1); if (d_.man2 && set === 'break') add(D, 'man2', PERK.man2.q * d_.man2); if (d_.man3 && p === A.star) add(D, 'man3', PERK.man3.q * d_.man3); if (d_.zone1 && rim) add(D, 'zone1', PERK.zone1.q * d_.zone1); if (d_.tower1 && rim) add(D, 'tower1', PERK.tower1.q * d_.tower1); if (d_.deep3 && late) add(D, 'deep3', PERK.deep3.q * d_.deep3); if (d_.gun3 && late) add(D, 'gun3', PERK.gun3.q * d_.gun3); if (d_.clu3 && crunch) add(D, 'clu3', PERK.clu3.q * d_.clu3);
    if (d_.zone3 && !put && !b.second && set !== 'break' && !b.quick && !b.last && r() < PERK.zone3.p * D.often.zone3) { secs = Math.min(t, Math.max(secs, 19 + r() * 4.5)); add(D, 'zone3', PERK.zone3.q * d_.zone3); b.hold = b.hold || 3; } }
  const names = X.reduce((x, l) => x + (l[0] === A ? l[2] : -l[2]), 0), gave = (D.cost === 'rim' && rim ? COST.rim : 0) + (D.cost === 'out' && !rim ? COST.out : 0) + (D.cost === 'legs' ? COST.legs : 0) - (A.cost === 'myrim' && rim ? COST.myrim : 0);
  /* the same roll with and without him: a make only his name made, or a miss only theirs forced */
  const credit = (z, made) => { for (const [T, k, v] of X) { const mine_ = T === A; /* the room a shooting big man makes is worth something to the others too, but only his own shot is counted and called */ const his = k !== 'three2' || p.kind === 'big'; if (mine_) note(T, k, !his || COUNT_MADE.has(k) && !made ? 0 : 1, made ? b.val : 0, made && z >= q - v && !(PERK[k] || 0).plan ? b.val : 0, his ? 1 : 0); else if (!made) note(T, k, COUNT_BAND.has(k) ? z < q + v ? 1 : 0 : 1, 0, z < q + v ? b.val : 0, z < q + v ? 1 : 0); } };
  let q = (b.val === 3 ? E.p3 + S[0] + E.adj3 : S[0] + E.adj) + (p.m[sk] - A.at[sk]) * SKILL * (b.val === 3 ? 1.35 : 1) - (dm.m.D - D.at.D) * STOP + ql + epp / E.swap + (b.ankle ? .1 : 0) - (line3 && b.val === 3 ? .07 : 0) - (b.last && secs < 3 ? .1 : 0) - (secs < 1.5 && !put ? .12 : 0) + names + gave - EVENED + (RL && !sel ? RL.odds(G, b, A, D, p, dm, z_, set, crunch) : 0); q = clamp(q, .04, .97); b.odds = q;
  const give = (how, by) => { b.how = how; b.by = by; A.st.tov++; if (by) by.stl++; return end(true, how === 'stolen' || how === 'strip' ? 2 : false, Math.max(1, secs * (how === 'strip' ? .9 : .7))); };
  A.sets[set] = (A.sets[set] || 0) + 1; const log = A.sys[sys]; if (log) log[0]++;
  /* AN ORDER FROM THE BENCH is settled by the odds that were on the button, and nothing else */
  if (sel) { q = o.p; const z = r(); if (r() >= q) { p.run = 0; if (z < .14) return give(r() < .5 ? 'strip' : 'stolen', dm); A.st.fga++; p.fga++; if (b.val === 3) A.st.tpa++; A.shots[shot] = (A.shots[shot] || 0) + 1; if (z < .3 && S[4]) { b.how = 'blocked'; b.by = dn.slice().sort((x, y) => y.m.I - x.m.I)[0]; b.by.blk++; } return board(secs, z < .3 ? 1.1 : 1); } }
  else {
    const zt = r(); if (safe && zt >= to0 && zt < to) note(A, a.half2 ? 'half2' : 'clu1', a.half2 ? 1 : 0, 0, 1.05); if (zt < to1) { if (zt >= to0) note(D, zt < to0 + trap ? 'press1' : 'press3', 1, 0, 1.05, 2); if (pk && PERK[pk].plan && PERK[pk].sys === 'brk') note(A, pk, 0, 0, -.5); const z = r(), by = pick(dn, q => of(q, 'stl') * Math.pow(Math.max(5, q.m.D - 40), 1.6)); if (z < .34) return give('stolen', by); if (z < .60) { return give('strip', dm); } if (z < .75 && set !== 'iso' && !put) { whistle(G, A, p); A.tf--; b.fl = { by: p, kind: 'charge', pf: p.pf }; return give('charge', null); } return give('lost', null); }
    /* a whistle away from a shot. Two free throws once they are over the limit, or the ball on the side */
    if (!put && r() < E.reach * (def === 'press' ? 1.15 : 1)) { const f = r() < .5 ? dm : pick(dn, () => 1), at = Math.max(1, secs * .6); G.t = t - at; const two = hard(G, D); whistle(G, D, f); b.how = 'foul'; b.fl = { by: f, kind: 'reach', pf: f.pf }; b.by = f; A.sets[set]--; if (log) log[0]--; if (!two) { G.orb = 0; G.out = 1; return end(false, false, at); } G.orb = 0; G.out = 0; const ok = shoot(p, 2); return ok ? end(true, false, at) : misses(at); }
  }
  p.fga++; A.st.fga++; if (b.val === 3) A.st.tpa++; A.shots[shot] = (A.shots[shot] || 0) + 1; const zq = r(), made = sel ? true : zq < q, h0 = S[2] * E.foul * (made ? .30 : 1.25) * (o && o.d === 'line' ? .6 : 1) * of(p, 'fl'), h1 = a.post2 && (rim || z_ === 'post') ? 1 + PERK.post2.fl * a.post2 : 1, zh = r(), hit = !sel && zh < h0 * h1; if (hit && a.post2 && (rim || z_ === 'post')) note(A, 'post2', 1, 0, zh >= h0 ? made ? .75 : .8 : 0, zh >= h0 ? 2 : 1);
  if (!sel && !(hit && !made)) credit(zq, made); if (pk && PERK[pk].plan && !(hit && !made)) note(A, pk, 0, 0, (made ? b.val : 0) - 1.02);
  if (made && set === 'break' && a.brk1 && pk !== 'brk1') note(A, 'brk1', 1, b.val, 0, 1);
  if (made) { p.fg++; if (++p.run > 1) A.hot = p; p.pts += b.val; A.pts += b.val; b.n = b.val; A.st.fgm++; if (b.val === 3) A.st.tpm++; if (log) log[1] += b.val; b.made = true; b.how = 'made'; if (b.pass && set !== 'iso' && !b.ankle && !(set === 'pnr' && b.role === 'keep') && r() < E.ast) { b.pass.ast++; b.ast = b.pass; } } else p.run = 0; if (RL && !sel) RL.show(b, A, D, p, dm, z_, crunch, G.deep);
  if (hit) { const f = S[3] === 'rim' && r() < .55 ? pick(dn, z => Math.pow(Math.max(5, z.m.I - 40), 1.5)) : dm; G.t = Math.max(.1, t - secs); hard(G, D); whistle(G, D, f); b.fl = { by: f, kind: made ? 'and1' : 'shot', pf: f.pf }; b.by = f; G.orb = 0; G.out = 0; if (!made) { p.fga--; A.st.fga--; if (b.val === 3) A.st.tpa--; b.how = 'foul'; } const v = made ? 1 : b.val, z = shoot(p, v), at = Math.min(secs, t - .1); if (log && !made) log[1] += b.n; return z ? end(true, false, at) : misses(at); }
  if (made) return end(true, false, secs);
  if (r() < S[4] + (d_.tower1 && rim ? PERK.tower1.blk * d_.tower1 : 0)) { b.how = 'blocked'; if (d_.tower1 && rim) note(D, 'tower1', 1, 0, 0, 2); b.by = pick(dn, z => Math.pow(Math.max(5, z.m.I - 45), 2) * (z === dm ? 1.6 : 1) * of(z, 'blk')); b.by.blk++; if (RL && !b.rk) RL.show(b, A, D, p, dm, z_, crunch, G.deep); }
  return board(secs, 1);
  /* OFF THE IRON. Somebody gets it */
  function board(secs, k) { const base = (E.orb + lift + has(on, 'orb') - has(dn, 'drb') - (A.cost === 'orb' ? COST.orb : 0)) * (b.how === 'blocked' ? 1.4 : 1) * k * (sel ? .7 : 1), more = a.reb1 && !sel ? PERK.reb1.orb * a.reb1 : 0, less = Math.min(.7, (d_.zone2 ? PERK.zone2.orb * d_.zone2 : 0) + (d_.reb3 ? PERK.reb3.orb * d_.reb3 : 0)), zo = r(), live_ = t - secs > .35, og = live_ && zo < (base + more) * (1 - less); if (live_ && more && og && zo >= base * (1 - less)) note(A, 'reb1', 1, 0, 1, 1); if (live_ && less && !og && zo < base + more) note(D, d_.reb3 ? 'reb3' : 'zone2', 1, 0, 1, 1); const T = og ? A : D, m = t - secs > .35 ? pick(T.on, q => q.wr) : null; b.reb = m; b.ro = og ? 1 : 0; if (m && r() >= E.tm) { m.reb++; T.st.reb++; } if (og && m && m.rl && m.m.mine && m.rl.orb && m.rl.lv) b.rk = { k: m.rl.k, p: m, how: 'board' }; if (og) { A.st.orb++; G.orb = b.how === 'blocked' ? 2 : 1; G.out = 0; G.got = m; return end(false, true, secs + .7); } return end(true, b.how === 'blocked' || d_.tower3 && rim ? 3 : true, secs + (m ? .8 : 0)); }
}
/* the end of a quarter. Tied after four and they play five more, as often as it takes */
function horn(G, b) { b.horn = 1; const [a, c] = G.T; G.orb = 0; G.out = 0; G.live = 0; G.dead = 1; if (G.q >= 4 && a.pts !== c.pts) { G.over = 1; return; } if (G.q >= 4) { b.tied = 1; G.ot = (G.ot || 0) + 1; for (const T of G.T) T.to = Math.max(T.to, 2); } G.q++; G.t = G.q > 4 ? 300 : 720; G.shift = -1; for (const T of G.T) { T.tf = 0; T.tf2 = 0; } G.s = G.q > 4 ? G.r() < .5 ? 0 : 1 : G.q === 4 ? G.first : 1 - G.first; if (G.q > 4) b.tip = G.s; }   // who won the tip gets the ball back in the fourth
const play = (G, until) => { while (!G.over && !(until && until(G))) trip(G); return G; };
/* what the rest of it would come to, played many times over from here. The odds on a button come from this */
function odds(G, o, n, r) { let w = 0; for (let i = 0; i < n; i++) { const C = copy(G); C.r = r; trip(C, o); while (!C.over && C.q <= G.q) trip(C); w += C.T[0].pts > C.T[1].pts ? 1 : C.T[0].pts === C.T[1].pts || C.q > G.q ? .5 : 0; } return w / n; }
root.GAME = { PERK, TUNED, tuned, COST, trip, play, open, copy, odds, eraOf, YEARS, SHOT, GETS, SET, THREE, line, inches, suit, bonus, lineup, SIT, OUT, BACK, OFFS, NEED };
})(typeof window !== 'undefined' ? window : globalThis);
