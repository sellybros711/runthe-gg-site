/* RING CHASERS: HOW GOOD THE PEOPLE ON YOUR STAFF ARE, and how they get better. No page in here: it runs in node too. Its pages are in staff-page.js.
   THREE TIERS, and five LEVELS in each. The tier is who he is: what he costs, where he starts and how far he can go. A level is bought with Game film (train), one at a time.
   ONE SCALE of nine steps lies under all of it (STARTS: the step a tier starts on), and a step is a quarter of what SIM.lvl counts in. So the best there is, step 9, is lvl 3: as good as the best staff ever was in this game, and no better.
   EVERY RULE ASKS SIM.lvl(S, job) for a number from 1 to 3, with quarters, or 0 for nobody. Nothing else says how good he is.
   SERVICE: every SIM.GROW seasons here he goes up a tier and UP levels, for free, and his pay stays (raised).
   IN THE SAVE: S.staff[job] = { lv: the tier, l: the level, pay, with, film: what was spent on him }. One from before there were tiers has no l: he is then what he always was (OLD). */
(function (root) {
const TIER = ['', 'Novice', 'Proven', 'Elite'], STARTS = [0, 1, 3, 5], OLD = [0, 1, 3, 5], TOP = 5, UP = 2, COST = [0, 0, 30, 40, 50, 60];   // COST: the film for that level
const level = w => w.l || OLD[w.lv], at = (lv, l) => 1 + (STARTS[lv] + l - 2) / 4, of = w => w ? at(w.lv, level(w)) : 0, tier = w => TIER[w.lv];
/* the same man at another level, and at the best he can be before he goes up a tier */
const as = (w, l) => ({ ...w, l }), best = w => as(w, TOP), up = w => level(w) < TOP ? as(w, level(w) + 1) : null, price = w => COST[level(w) + 1] || 0;
/* what the years with you do. FREE: a scout only gets as far as Proven by them, as he always did. Hands back what he would be, or nothing when there is no way up */
const FREE = { scouts: 2 }, raised = (w, job) => { const t = FREE[job] || 3; return w.lv < t || t === 3 && level(w) < TOP ? { ...w, lv: Math.min(3, w.lv + 1), l: Math.min(TOP, level(w) + UP) } : null; };
/* in how many summers that is */
const wait = w => root.SIM.GROW - w.with % root.SIM.GROW;
/* WHAT HE DOES, in the numbers a page shows, and every one of them is the engine's. main is the one that goes up with every level */
const X = () => root.SIM, pc = v => Math.round(v * 100 + 1e-9);
const does = (job, w) => { const v = of(w), C = root.SCOUT; return job === 'trainer' ? { main: pc(X().SAFE * v), energy: X().CARE * v, men: Math.floor(v) } : job === 'teacher' ? { main: pc(X().TEACH * v), drills: 1 } : job === 'head' ? { main: pc((X().HEAD[0] + X().HEAD[1] * v) / X().HEAD[2]) } : { main: pc(1 - between(C.CAN, v) / C.CAN[0]), own: pc(1 - X().closer(v)), trips: C.TRIPS[Math.floor(v)] }; };
/* why he cannot be trained now: nobody, top, film, or nothing */
const no = (S, job) => { const w = S.staff[job]; return !w ? 'nobody' : !up(w) ? 'top' : S.film < price(w) ? 'film' : ''; };
/* one level, paid for. Hands back { was, now, cost, got: the drills he brought with it }, or nothing when it cannot be done */
function train(S, job) { if (no(S, job)) return null; const w = S.staff[job], cost = price(w), was = { ...w }, n = S.got.length; if (!root.FILM.spend(S, cost)) return null; w.l = level(w) + 1; w.film = (w.film || 0) + cost; S.staffFilm = (S.staffFilm || 0) + cost; root.SIM.staffed(S, job); return { was, now: { ...w }, cost, got: S.got.slice(n).filter(q => q.why === w.n).map(q => q.id) }; }
/* somebody else for the list of a season (SIM.hirable): an Elite who has it all to learn. Nobody when there is one on it who knows it already */
const young = (l, mk, n) => n && !l.some(c => c.lv === 3) ? [...l, mk(n, 3, { l: 1 })] : l;
/* a number a table has by whole levels, for a level between two of them */
const between = (l, v) => { v = Math.max(0, Math.min(l.length - 1, v)); const a = Math.floor(v), q = v - a; return q ? l[a] + (l[a + 1] - l[a]) * q : l[a]; };
/* an Elite with it all to learn: no better today than a Proven one, and dearer. Only for somebody who means to train him */
const learner = w => w.lv === 3 && level(w) === 1;
root.STAFF = { does, learner, between, TIER, STARTS, TOP, UP, COST, level, at, of, tier, as, best, up, price, raised, wait, no, train, young };
})(typeof window !== 'undefined' ? window : globalThis);
