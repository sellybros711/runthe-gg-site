/* Run The Course: the simulation.
 *
 * One state object, advanced on a fixed tick. Pure and deterministic: no
 * DOM, no clock, no Math.random, and only the maths rng.js allows. The page,
 * the headless script, the tests and the server all run this file. The
 * renderer only reads the state.
 *
 *   newCourse(cfg, map, seed)        a new course: the persistent record
 *   startShift(course, cfg, map)     the state of one shift, from a course
 *   command(S, type, a, b)           queue a player action (the only way in)
 *   step(S, ctx)                     one tick
 *   endShift(S, ctx)                 the result, and the course after it
 *   replay(course, log, cfg, map)    a whole shift from its command log
 *   goalOf(S, ctx)                   the one line that says what to do next
 *
 * ctx is { cfg, map, route, fx }: the config, the map, the route graph built
 * from the open holes, and an optional callback the page uses for effects.
 *
 * Golfers never path-find. They walk a graph made from the hole list, hold a
 * tee until the hole ahead is clear, and a watchdog moves on any group that
 * has not advanced in cfg.shift.watchdogS. A group can never block the course. */
import { rngNext, rngPick, mixSeed, HEADINGS, dist, clamp, checksum } from './rng.js?v=3';
import { holeGeom, holeStrokes } from './shot.js?v=4';

/* ---- the round and the route, both made from the list of open holes ---- */

/* Which holes a round plays, in order: every open hole, once (the owner, 2026-11-30: golfers
   play the course once, not the same holes again). A nine is played twice for an 18 hole tee time. */
/* How far up the chapters a tier is (muni 0, public 1, semi 2): a place of one chapter stays open in every chapter after it. */
export function tierRank(cfg, id) { let n = 0, t = cfg.economy.tiers[id]; while (t && t.after && n < 20) { n++; t = cfg.economy.tiers[t.after]; } return t ? n : -1; }
export function roundPlan(openOrds, twice) {
  const n = openOrds.length, out = openOrds.slice();
  return n >= 9 && n < 18 && twice ? out.concat(openOrds) : out;
}

/* The holes as built: a hole with layouts (map.layouts) is drawn and played on its chosen one, or
   its classic one until it is chosen. The rest are the map's own. */
export function holesOf(map, layouts, designs, cfg) {
  return map.holes.map(h => {
    const all = map.layouts && map.layouts[h.ord], own = designs && cfg ? designDecode(designs[h.ord], cfg) : null;
    if (!all && !(own && own.length)) return h;
    const key = all ? (layouts && all[layouts[h.ord]] ? layouts[h.ord] : 'classic') : null, l = all ? all[key] : h;
    return { ord: h.ord, par: l.par, template: h.template, line: l.line, hazards: (l.hazards || []).concat(own || []), layout: key, own: own || [] };
  });
}

/* RECORDS (config trophies): kept with the course, cleaned when read. `low` is the lowest round on each number of
   open holes, since a longer course plays longer. */
export function recordsOf(v) {
  const r = v && typeof v === 'object' ? v : {}, n = k => { const x = Number(r[k]); return x >= 0 && x < 1e12 ? Math.floor(x) : 0; }, low = {};
  if (r.low && typeof r.low === 'object') for (const k in r.low) { const h = k | 0, x = Number(r.low[k]); if (h >= 1 && h <= 18 && String(h) === k && x > 0 && x < 1000) low[k] = Math.floor(x); }
  const st = Number(r.stars), told = Number.isInteger(r.told) && r.told >= 0 && r.told < 1024 ? { told: r.told } : null;   // (none: a save from before it was kept, toldOf)
  return Object.assign({ low, cash: n('cash'), rounds: n('rounds'), golfers: n('golfers'), aces: n('aces'), wins: n('wins'), streak: n('streak'), best: n('best'), tourneys: n('tourneys'), champs: n('champs'), seasons: n('seasons'), coty: n('coty'), tour: n('tour'), stars: st > 0 && st <= 5 ? Math.round(st * 100) / 100 : 0 }, told);
}
/* THE TOWN'S SCENES THAT COULD COME ROUND AGAIN (story.js beatsOf): each is said once a course. Most remember themselves (a building stays up, a chapter stays reached, a rating
   is in the records as the best yet). These would not, so the night writes them down in the records (`told`, a bit each):
     tellsOf   what of it happened today, from the course before, the course after and the day's result
     toldOf    what was said before today. A save from before this was kept is read for what it must already have heard */
export const TELLS = { beat: 1, back: 2, shop: 4, members: 8, trained: 16 };
export function tellsOf(before, after, r, cfg) {
  const crew = c => (c && c.crew) || {}, staff = c => (c && c.staff) || {}, a = crew(before), b = crew(after), start = Object.keys(cfg.economy.training.raw.crew), T = TELLS; let n = 0;
  if (r.rival && r.stars0 < r.rival && r.stars >= r.rival) n |= T.beat;
  if (r.rival && r.stars0 >= r.rival && r.stars < r.rival) n |= T.back;
  if (staff(after).seller && !staff(before).seller && !(a.clerk && a.clerk.both)) n |= T.shop;
  if (!(before.members > 0) && after.members > 0) n |= T.members;
  if (start.every(k => a[k] && a[k].raw) && start.some(k => b[k] && !b[k].raw && b[k].name === a[k].name)) n |= T.trained;
  return n;
}
export function toldOf(c, cfg) {
  const rec = c.records || {}, T = TELLS; if (Number.isInteger(rec.told)) return rec.told;
  const crew = c.crew || {}, raw = k => !!(crew[k] && crew[k].raw); let n = 0;
  if ((c.shiftsFiled | 0) >= cfg.rival.fromDay && rec.stars >= rivalStars(cfg, cfg.rival.fromDay, 'muni')) n |= T.beat | T.back;
  if ((c.staff || {}).seller || ((c.work || {}).seller | 0) > 0) n |= T.shop;
  if (c.members > 0 || tierRank(cfg, c.tier) >= tierRank(cfg, cfg.members.from)) n |= T.members;
  if (!Object.keys(cfg.economy.training.raw.crew).every(raw)) n |= T.trained;
  return n;
}
/* the trophies a course has: every one whose record has reached its mark */
/* MILESTONES: how far a course is toward one (a number, or 0 and 1 for a chapter or a place), and whether it is there */
export function milestoneOf(m, c, cfg) {
  const R = cfg.regulars;
  let v = 0;
  if (m.kind === 'holes') v = (c.holes || []).filter(h => h.open).length;
  else if (m.kind === 'tier') v = tierRank(cfg, c.tier) >= tierRank(cfg, m.at) ? 1 : 0;
  else if (m.kind === 'stars') v = Math.floor((Number(c.stars) || 0) * 100) / 100;
  else if (m.kind === 'members') v = c.members | 0;
  else if (m.kind === 'regulars') { for (const id in c.regs || {}) if ((c.regs[id].n | 0) >= R.becomeAt) v++; }
  else if (m.kind === 'staff') v = Object.keys(c.staff || {}).filter(k => cfg.economy.staff[k] && !(c.crew && c.crew[k] && c.crew[k].raw)).length;   // somebody still in training is not one yet
  else if (m.kind === 'built') v = c.unlocks && c.unlocks[m.at] === 'done' ? 1 : 0;
  else if (m.kind === 'level') { for (const id in c.levels || {}) { const u = cfg.economy.upgrades[id]; if (u && (c.levels[id] | 0) >= (u.max || cfg.economy.upgradeMax)) v++; } }   // how many things are maxed
  const goal = typeof m.at === 'number' ? m.at : 1;
  return { v, goal, done: v >= goal };
}
/* YOUR GOLFER'S CLOTHES. A saved wardrobe, cleaned: one known item a slot worn (else the starting one), and the bought ones. */
export const itemOf = (cfg, slot, id) => cfg.wardrobe.items.find(i => i.slot === slot && i.id === id) || null;
export function wardrobeOf(v, cfg) {
  const W = cfg.wardrobe, wear = {}, w = v && v.wear && typeof v.wear === 'object' ? v.wear : {};
  for (const slot in W.slots) wear[slot] = typeof w[slot] === 'string' && itemOf(cfg, slot, w[slot]) ? w[slot] : W.start[slot];
  const owned = v && Array.isArray(v.owned) ? v.owned.filter((k, i, a) => typeof k === 'string' && a.indexOf(k) === i && W.items.some(x => x.cost && x.slot + ':' + x.id === k)) : [];
  return { wear, owned };
}
/* Is an item theirs? Free, earned by what the course has done, or bought. `c` is a course or a shift (both carry the fields). */
export function hasItem(c, cfg, it) {
  if (it.cost) return (c.wardrobe && c.wardrobe.owned || []).includes(it.slot + ':' + it.id);
  if (it.mile) return Array.isArray(c.miles) && c.miles.includes(it.mile);
  if (it.trophy) return trophiesOf(recordsOf(c.records), c.shiftsFiled | 0, cfg).includes(it.trophy);
  if (it.tier) return tierRank(cfg, c.tier) >= tierRank(cfg, it.tier);
  if (it.coty) return (recordsOf(c.records).coty | 0) >= it.coty;
  return true;
}
/* WEAR: put an item on. One that is for sale is bought first, standing at the Pro Shop, with the cash for it. */
function wear(S, ctx, slot, id) {
  const cfg = ctx.cfg, it = itemOf(cfg, slot, id);
  if (!it || !cfg.wardrobe.slots[slot]) return;
  const view = { wardrobe: S.wardrobe, miles: S.miles, records: S.records, shiftsFiled: S.no - 1, tier: S.tier };
  if (!hasItem(view, cfg, it)) {
    if (!it.cost || placeAt(S, ctx) !== 'shop' || S.cash < it.cost) return;
    S.cash -= it.cost; S.tally.spent += it.cost; S.wardrobe.owned.push(slot + ':' + id);
    if (ctx.fx) ctx.fx('outfit', ctx.map.places.shop.x, ctx.map.places.shop.y, slot + ':' + id);
  }
  S.wardrobe.wear[slot] = id;
}
/* what a member pays a day, and how many fit a hole, in this chapter */
export function membersOf(cfg, tier) { const M = cfg.members, t = (M.byTier || {})[tier] || {}; return { dues: t.dues || M.dues, perHole: t.perHole || M.perHole }; }
/* what each of yours pays this morning, and the most you can hold: the Members' Lounge adds to both (S is a shift) */
export const duesOf = (S, cfg, l) => membersOf(cfg, S.tierDay).dues + cfg.economy.upgrades.lounge.dues * ((l || levelOf(S, cfg, 'lounge')) - 1);
export const seatsOf = (S, cfg, l) => membersOf(cfg, S.tier).perHole * S.open.length + cfg.economy.upgrades.lounge.seats * ((l || levelOf(S, cfg, 'lounge')) - 1);
/* RECRUITING. A saved crew, cleaned: who holds each job. And the candidates waiting, and the ads out. */
const NAME = /^[A-Za-z .']{1,24}$/;
function personOf(v, cfg) {
  const R = cfg.recruit, n = (x, lo, hi) => (Number.isInteger(x) && x >= lo && x <= hi ? x : null);
  if (!v || typeof v !== 'object' || typeof v.name !== 'string' || !NAME.test(v.name)) return null;
  const pot = n(v.pot, 1, 10), fee = n(v.fee, 0, 1000000), look = n(v.look, 0, 999), lk = look === null ? 0 : look;
  /* FIVE SKILLS (the owner, 2026-12-04): hustle, focus, charm, groundskeeping, each 1 to 5, and a golf handicap (lower
     is better). A person saved before them had speed and attention: those are their hustle and focus, and the rest
     comes from who they are (their look), so it is the same on the page and the server. */
  let hus = n(v.hus, 1, 5), foc = n(v.foc, 1, 5), cha = n(v.cha, 1, 5), gro = n(v.gro, 1, 5), hcp = n(v.hcp, R.golf.best, R.golf.worst);
  if (hus === null) hus = n(v.spd, 1, 5);
  if (foc === null) foc = n(v.att, 1, 5);
  if (hus === null || foc === null || pot === null || fee === null) return null;
  if (cha === null || gro === null || hcp === null) { const G = { rng: mixSeed(4409, lk + 1) };
    const c2 = 1 + Math.floor(rngNext(G) * 5), g2 = 1 + Math.floor(rngNext(G) * 5), h2 = R.golf.fresh[0] + Math.floor(rngNext(G) * (R.golf.fresh[1] - R.golf.fresh[0] + 1));
    if (cha === null) cha = c2; if (gro === null) gro = g2; if (hcp === null) hcp = h2; }
  const who = { name: v.name, look: lk, hus, foc, cha, gro, hcp, pot, fee, up: R.strengths[v.up] ? v.up : '', down: R.flaws[v.down] ? v.down : '' };
  if (v.raw) who.raw = 1;   // in training (config training.raw). Nobody else has the field, so an older save reads as it did
  if (v.both) who.both = 1;  // a clerk from before the shop was a job of its own: they run it too (toJobs)
  return who;
}
/* a skill of a person, 1 to 5. Golf is read off the handicap: every `per` strokes is a point. */
export function skillOf(c, cfg, k) { if (k !== 'golf') return c[k]; const g = cfg.recruit.golf; return clamp(5 - Math.floor(c.hcp / g.per), 1, 5); }
/* the two skills a job leans on: the first sets the pace, the second how soon they notice */
export const skillsOf = (cfg, role) => cfg.economy.staff[role].skills;
export function crewOf(v, cfg) { const out = {}; if (v && typeof v === 'object') for (const k in v) { const p = cfg.economy.staff[k] ? personOf(v[k], cfg) : null; if (p) out[k] = p; } return out; }
export function poolsOf(v, cfg) {
  const out = {};
  if (v && typeof v === 'object') for (const k in v) { const c = cfg.economy.staff[k] && v[k] && Array.isArray(v[k].c) ? v[k].c.slice(0, 8).map(x => personOf(x, cfg)).filter(Boolean) : []; if (c.length) out[k] = { c }; }
  return out;
}
export function postsOf(v, cfg) { const out = {}; if (v && typeof v === 'object') for (const k in v) if (cfg.economy.staff[k] && cfg.recruit.methods.some(m => m.id === v[k])) out[k] = v[k]; return out; }
/* the candidates an ad brings, from the course's own seed, the day and the job: the same list on the page and the server */
export function candidates(cfg, seed, no, role, methodId) {
  const R = cfg.recruit, m = R.methods.find(x => x.id === methodId), roles = Object.keys(cfg.economy.staff), T = cfg.tourney, out = [];
  if (!m || !cfg.economy.staff[role]) return out;
  const G = { rng: mixSeed(mixSeed(seed, 7331 + roles.indexOf(role) * 97), no * 31 + R.methods.indexOf(m)) }, ups = Object.keys(R.strengths), downs = Object.keys(R.flaws);
  const stat = q => clamp(Math.round(1 + q * 0.4 + (rngNext(G) - 0.5) * 1.6), 1, 5);
  let tries = 0;
  const sk = skillsOf(cfg, role), turn = Math.floor(rngNext(G) * R.kinds.length);
  for (let i = 0; i < m.n; i++) {
    const K = R.kinds[(turn + i) % R.kinds.length], q = m.q[0] + rngNext(G) * (m.q[1] - m.q[0]), up1 = k => (sk.includes(k) ? K.job : K.rest) / 0.4, hus = stat(q + up1('hus')), foc = stat(q + up1('foc')), cha = stat(q + up1('cha')), gro = stat(q + up1('gro'));
    const golf = sk[0] === 'golf' ? R.golf.teach + K.job * R.golf.per / 2 : 0;   // a lesson asks for a golfer
    const hcp = clamp(Math.round(R.golf.worst - 4 - q * R.golf.perQ - golf + (rngNext(G) - 0.5) * R.golf.spread), R.golf.best, R.golf.worst), who = { hus, foc, cha, gro, hcp };
    let pot = clamp(Math.round(5.5 + q * 0.5 + K.pot + (rngNext(G) - 0.5) * 1.5), 4, 10);
    const up = rngNext(G) < 0.3 + 0.05 * q ? ups[Math.floor(rngNext(G) * ups.length)] : '', down = rngNext(G) < 0.75 - 0.06 * q ? downs[Math.floor(rngNext(G) * downs.length)] : '';
    pot = clamp(pot + (up ? R.strengths[up].pot || 0 : 0) + (down ? R.flaws[down].pot || 0 : 0), 2, 10);
    const fee = Math.round(cfg.economy.staff[role].cost * (0.4 + 0.12 * (skillOf(who, cfg, sk[0]) + skillOf(who, cfg, sk[1])) + 0.18 * (pot - 4)) * (1 + (down ? R.flaws[down].fee || 0 : 0)) / 5) * 5;
    const name = T.first[Math.floor(rngNext(G) * T.first.length)] + ' ' + T.last[Math.floor(rngNext(G) * T.last.length)] + '.';
    if (out.some(c => c.name === name) && tries++ < 40) { i--; continue; }   // no two candidates share a name
    out.push({ name, look: Math.floor(rngNext(G) * 1000), hus, foc, cha, gro, hcp, pot, fee, up, down });
  }
  return out;
}
/* THE THREE STEPS OF TRAINING (config economy.training). S.staff[role] is the step a hire is on, 1 to 3 (0: nobody). */
export const stepOf = (S, cfg, role) => Math.min(cfg.economy.training.steps.length, S.staff[role] | 0);
/* A TRAINEE holds the job but does not run it: they are slow, and the player may be needed. `runs`: somebody who has the job in hand */
export const isRaw = (S, role) => !!S.staff[role] && !!S.crew && !!S.crew[role] && !!S.crew[role].raw;
export const runs = (S, role) => !!S.staff[role] && !isRaw(S, role);
/* the people a new course starts with */
/* WHAT A TRAINING MAKES OF SOMEBODY, apart from the step itself: no longer a trainee, and `pro.trainHcp` strokes better (training is time on the range too). The purchase
   (buy) and the page's preview of it both ask here, so what the button promises is what comes. Somebody from before people had names has nothing to change. */
export function trainedOf(cfg, who) {
  if (!who) return null;
  const c = Object.assign({}, who, { hcp: Math.max(cfg.recruit.golf.best, who.hcp - cfg.pro.trainHcp) }); delete c.raw; return c;
}
/* somebody new to a basic job: who they are comes from the course's own seed, the day and the job, so the page and the server meet the same person */
function newcomer(cfg, seed, no, role, crew) {
  const W = cfg.economy.training.raw.comes, T = cfg.tourney, keys = Object.keys(cfg.recruit.skills), G = { rng: mixSeed(mixSeed(seed, 9173 + Object.keys(cfg.economy.staff).indexOf(role) * 131), no) }, one = l => l[Math.floor(rngNext(G) * l.length)], from = r => r[0] + Math.floor(rngNext(G) * (r[1] - r[0] + 1));
  const c = { name: '', look: Math.floor(rngNext(G) * 1000), hus: from(W.skill), foc: from(W.skill), cha: from(W.skill), gro: from(W.skill), hcp: from(W.hcp), pot: one(W.pots), fee: 0, up: '', down: '', raw: 1 };
  c[one(keys)] = W.knack;
  for (let i = 0; i < 20; i++) { c.name = one(T.first) + ' ' + one(T.last) + '.'; let same = false; for (const r in crew) if (crew[r] && crew[r].name.split(' ')[0] === c.name.split(' ')[0]) same = true; if (!same) break; }
  return c;
}
/* A BASIC JOB IS NEVER LEFT STANDING (the owner, 2026-12-24): when its building goes up, and when somebody leaves it, somebody in training takes it */
function fill(S, cfg, role) { if (S.staff[role] || !cfg.economy.staff[role].station) return false; S.staff[role] = 1; S.crew[role] = newcomer(cfg, S.seed0, S.no, role, S.crew); return true; }
const comesWith = (cfg, pad) => { for (const role in cfg.economy.staff) { const h = cfg.economy.staff[role], pid = h.station ? placeOfJob(cfg, role) : null; if (pid && seatOf(cfg, cfg.economy.places[pid], role) === pad) return role; } return null; };   // whose job a building is
function firstCrew(cfg, seed) { const W = cfg.economy.training.raw.crew, crew = {}, staff = {}; for (const role in W) { crew[role] = seed === null ? Object.assign({}, W[role], { raw: 1 }) : newcomer(cfg, seed, 0, role, crew); staff[role] = 1; } return { staff, crew }; }
const expert = (S, cfg, role) => stepOf(S, cfg, role) === cfg.economy.training.steps.length;
/* how a hire works: their pace and beat to notice from their step, skills and traits; `am` and `pm` are their pace by time of day */
export function crewFx(S, cfg, role) {
  const eco = cfg.economy, G = eco.training, R = cfg.recruit, st = Math.max(0, stepOf(S, cfg, role) - 1), c = S.crew && S.crew[role];
  const u = c && c.up ? R.strengths[c.up] : null, d = c && c.down ? R.flaws[c.down] : null, k = t => (u && u[t] || 0) + (d && d[t] || 0);
  const sk = skillsOf(cfg, role), one = c ? skillOf(c, cfg, sk[0]) : 3, two = c ? skillOf(c, cfg, sk[1]) : 3;   /* the job's own two skills */
  const raw = c && c.raw && G.raw.takes[role] ? cfg.shift.rings[eco.staff[role].station] / (G.raw.takes[role] - G.raw.delay) : 0;   // a trainee's own pace: what makes the job take them `takes`
  const pace = (raw || eco.staffSpeed * G.pace[st]) * (1 + R.spd * (one - 3)) * (1 + k('pace'));
  return { pace, am: pace * (1 + k('am')), pm: pace * (1 + k('pm')), delay: Math.max(0.2, (raw ? G.raw.delay : eco.staffDelayS * G.delay[st]) * (1 - R.att * (two - 3)) * (1 + k('delay'))) };
}
function crewSet(S, cfg) { S.crewNew = true; S.cx = {}; for (const role in cfg.economy.staff) S.cx[role] = crewFx(S, cfg, role); if (S.fx) applyLevels(S, cfg); }
/* WHAT A HIRE BRINGS TO A JOB (config recruit.perks): each of the job's rows, as { k, stat, v }, v signed */
export function perksOf(c, cfg, role) {
  const out = [];
  if (c) for (const [k, stat, per] of cfg.recruit.perks[role] || []) { const d = skillOf(c, cfg, k) - 3; if (d) out.push({ k, stat, v: per * d * (d < 0 ? cfg.recruit.under : 1) }); }
  return out;
}
/* THE WHOLE CREW (config recruit.team): each row as { k, stat, v, avg } from the average across everyone hired */
export function teamOf(S, cfg) {
  const out = [], who = []; for (const role in S.staff) if (S.staff[role] && S.crew && S.crew[role]) who.push(S.crew[role]);
  if (who.length) for (const [k, stat, per] of cfg.recruit.team) { let t = 0; for (const c of who) t += skillOf(c, cfg, k); const avg = t / who.length; if (avg !== 3) out.push({ k, stat, v: per * (avg - 3) * (avg < 3 ? cfg.recruit.under : 1), avg }); }
  return out;
}
/* everything the crew's skills add, by what it moves */
function crewSum(S, cfg) {
  const P = {};
  for (const role in S.staff) if (S.staff[role] && S.crew && S.crew[role]) for (const p of perksOf(S.crew[role], cfg, role)) P[p.stat] = (P[p.stat] || 0) + p.v;
  for (const p of teamOf(S, cfg)) P[p.stat] = (P[p.stat] || 0) + p.v;
  if (!S.staff.seller && S.staff.clerk && S.crew && S.crew.clerk && S.crew.clerk.both) for (const p of perksOf(S.crew.clerk, cfg, 'seller')) P[p.stat] = (P[p.stat] || 0) + p.v;   // one person, both jobs
  return P;
}
const STAFFING = { post: 1, cand: 1, pass: 1, train: 1, move: 1, fire: 1 };
/* a place's first building, and where a job is worked (a place built in steps has one of them for each) */
export const buildOf = pl => (pl.steps ? pl.steps[0] : pl.build || null);
const seatOf = (cfg, pl, role) => cfg.economy.staff[role].at || buildOf(pl);
/* every job at a place, and the place a job is at */
export const jobsOf = pl => pl.jobs || (pl.hire ? [pl.hire] : []);
export function placeOfJob(cfg, role) { const P = cfg.economy.places; for (const pid in P) if (jobsOf(P[pid]).includes(role)) return pid; return null; }
/* WHO RUNS THE SHOP: the Shop Attendant, or a clerk from before the jobs were split, who does both. Null: nobody, and it sells nothing */
export function shopBy(S) {
  if (S.staff.seller) return { role: 'seller', who: S.crew.seller || null };
  return S.staff.clerk && S.crew.clerk && S.crew.clerk.both ? { role: 'clerk', who: S.crew.clerk } : null;
}
/* THE RACKS IN FRONT OF THE SHOP ARE SOLID TO YOU (2026-12-25): the ones that are out, as one box, for there is no room to walk between two. Null: none are out.
   Guests are walked by the paths, which go by in front of them */
const RACKS = { x: 0, y: 0, w: 0, d: 0 };
export function racksOut(S, map) {
  if (!map.racks || !shopBy(S)) return null;
  let x0 = 1e9, x1 = -1e9; const lv = S.levels.shop || 1;
  for (const r of map.racks) if (lv >= r.level) { x0 = Math.min(x0, r.x - r.w / 2); x1 = Math.max(x1, r.x + r.w / 2); RACKS.y = r.y; RACKS.d = r.d; }
  RACKS.x = (x0 + x1) / 2; RACKS.w = x1 - x0; return x1 > x0 ? RACKS : null;
}
/* dollars a golfer spends there, at this level with whoever that is */
function gearOf(S, cfg, perk) {
  const by = shopBy(S), H = cfg.economy.shop; if (!by) return 0;
  return Math.max(0, H.base + cfg.economy.upgrades.shop.sells * extra(S, cfg, 'shop') + perk) * (by.who && by.who.raw ? H.raw : H.sells[Math.max(1, stepOf(S, cfg, by.role)) - 1]) * cfg.economy.tiers[S.tierDay].fee * priceOf(cfg, S.price).spend;
}
/* THE STAFF ROSTER, for the page's Staff section: every job on the course in the config's order. `open` is whether the
   job is there to be worked; `need` names the place to build when it is not. `items` are that job's choices (the same
   ones its place card holds), bought with `buy` from anywhere. */
export function staffRoster(S, ctx) {
  const cfg = ctx.cfg, eco = cfg.economy, out = [];
  for (const role in eco.staff) {
    const pid = placeOfJob(cfg, role); if (!pid) continue;
    const pl = eco.places[pid], open = jobOpen(S, cfg, role), h = eco.staff[role];
    const e = { role, name: h.name, pid, place: pl.name, open, hidden: !shown(S, cfg, pid), need: open ? '' : seatOf(cfg, pl, role) ? eco.pads[seatOf(cfg, pl, role)].name : pl.name, who: S.crew[role] || null, level: S.staff[role] | 0, items: [] };
    if (open) for (const it of placeCard(S, ctx, pid).items) if ((STAFFING[it.kind] || it.kind === 'hire' || it.kind === 'job') && (it.role === role || it.id === role || String(it.id).indexOf(role + ':') === 0)) e.items.push(it);
    out.push(e);
  }
  return out;
}
/* is a job there to be worked: its place shows, is built, and its chapter has come */
export function jobOpen(S, cfg, role) {
  const eco = cfg.economy;
  for (const pid in eco.places) { const pl = eco.places[pid]; if (!jobsOf(pl).includes(role)) continue;
    const at = seatOf(cfg, pl, role); return shown(S, cfg, pid) && (!at || (S.pads[at] && S.pads[at].st === 'done')) && (!pl.chapter || tierRank(cfg, S.tierDay) >= tierRank(cfg, pl.chapter)); }
  return false;
}
/* how far training can take whoever holds a job */
/* a handicap as a golfer writes it: -12 gets twelve strokes, 0 is scratch, +2 gives two back */
export const hcpText = h => (h > 0 ? '-' + h : h < 0 ? '+' + -h : '0');
/* LESSONS (config pro). `teachers` are the jobs that give them, with somebody in them and their place standing.
     lessonWorth what one lesson from this person is worth (`pay`, in dollars) and the share of pupils it helps (`good`)
     lessonDeal  what a day of it would bring on today's sheet, before anybody is put in the job: `pupils`, `pay` a day, and how many of them it is `lost` on
   A pupil is a golfer checking in (takeLessons), and each one's day is their own: the same golfer, teacher and seed is the same lesson. */
export const TEACH = ['putter', 'pro'];
export const teaches = (S, cfg, role) => !!S.staff[role] && jobOpen(S, cfg, role);
export function lessonWorth(S, cfg, role, c, step) {
  const P = cfg.pro, hcp = c ? c.hcp : P.maxHcp, cha = c ? c.cha - 3 : 0, able = clamp((P.lostHcp - hcp) / (P.lostHcp - P.maxHcp), 0, 1), green = role === 'pro' && S.pads[P.green] && S.pads[P.green].st === 'done';
  const worth = (P.least + (1 - P.least) * able) * (1 + P.stroke * Math.max(0, P.maxHcp - hcp)) * (1 + P.charm * cha) * cfg.economy.training.lessons[Math.max(1, step | 0) - 1] * (green ? 1 + P.putting : 1);
  return { pay: (P.day[S.tierDay] || P.day.muni) * P.share[role] / P.most * worth, good: clamp(P.lost + (P.sure - P.lost) * able + P.liked * cha, 0, 1) };
}
export function lessonDeal(S, cfg, role, c, step) {
  let n = 0; for (const g of S.groups) for (const t of g.golfers) n += cfg.pro.want[t] || 0;
  const pupils = Math.min(cfg.pro.most, Math.round(n)), one = lessonWorth(S, cfg, role, c, step), lost = Math.round(pupils * (1 - one.good));
  return { pupils, pay: Math.round(pupils * one.pay), lost, good: one.good };
}
/* a group checks in: who of it wants a lesson, who gets one, whom it helps. Kept on the group as bits, one a golfer */
function takeLessons(S, g, ctx) {
  const cfg = ctx.cfg; let R = null;
  for (let k = 0; k < TEACH.length; k++) {
    const role = TEACH[k]; if (!teaches(S, cfg, role)) continue;
    if (!R) R = { rng: mixSeed(S.seed, 6151 + g.id * 7) };
    const one = lessonWorth(S, cfg, role, S.crew[role], stepOf(S, cfg, role)); let n = 0, took = 0, bad = 0;
    for (let i = 0; i < g.size; i++) { const a = rngNext(R), b = rngNext(R); if (a >= (cfg.pro.want[g.golfers[i]] || 0) || S.taught[k] >= cfg.pro.most) continue; S.taught[k]++; n++; took |= 1 << i; if (b >= one.good) bad |= 1 << i; }
    if (!n) continue;
    if (k) { g.sp = took; g.sb = bad; } else { g.pp = took; g.pb = bad; }
    let no = 0; for (let i = 0; i < g.size; i++) if (bad & 1 << i) no++;
    const pay = Math.round(n * one.pay); S.tally.lessons += pay; S.tally.pupils += n; S.tally.duds += no; S.taughtBad[k] += no; extra$(S, ctx, pay, ctx.map.counter);
  }
}
/* dollars a golfer the shop would take with this person in it, before anybody is hired or moved */
export function shopDeal(S, cfg, who, step) { let n = 0; for (const p of perksOf(who, cfg, 'seller')) n += p.v; return gearOf(Object.assign({}, S, { staff: Object.assign({}, S.staff, { seller: step }), crew: Object.assign({}, S.crew, { seller: who }) }), cfg, n); }
/* for the picture, read only: who is teaching where, and which golfers of which group are their pupils */
export function lessonsNow(S, cfg) {
  return TEACH.filter(r => teaches(S, cfg, r)).map(role => { const k = TEACH.indexOf(role), at = cfg.economy.staff[role].teaches, pupils = [];
    for (const g of S.groups) { const m = k ? g.sp : g.pp, b = k ? g.sb : g.pb; for (let i = 0; i < g.size; i++) if (m & 1 << i) pupils.push({ g: g.id, i, helped: !(b & 1 << i) }); }
    return { role, at, who: S.crew[role] || null, taught: S.taught[k], most: cfg.pro.most, pupils }; });
}
/* and the shop: who runs it, and what each group bought there today */
export function shopNow(S) { const by = shopBy(S); return { open: !!by, role: by ? by.role : '', who: by ? by.who : null, sold: S.tally.gear, to: S.groups.filter(g => g.gear > 0).map(g => ({ g: g.id, spent: g.gear })) }; }
/* the highest step a person can reach: from `training.pot` of potential they can become an Expert, else they stop one short */
export const topOf = (c, cfg) => (c && c.pot < cfg.economy.training.raw.pot ? 1 : c && c.pot < cfg.economy.training.pot ? cfg.economy.training.steps.length - 1 : cfg.economy.training.steps.length);
/* what the next step costs a hire at step l */
export function trainCost(cfg, role, l, who) { if (who && who.raw) return cfg.economy.training.raw.cost[role] || cfg.economy.staff[role].cost; return Math.round(cfg.economy.staff[role].cost * (cfg.economy.training.cost[l - 1] || 0) / 5) * 5; }
/* FROM TEN LEVELS TO THREE STEPS, AND NO MARSHAL (the owner, 2026-12-22). A course from before (no `rules` mark) is brought
   over once, both clubs: what each hire's training cost buys the highest step it covers, and the change comes back in
   cash. The Marshal's job is gone, and the fee, the ad and the training paid for it come back too. `news` says so on the
   first morning (endShift drops it). The page and the server both run this, on the raw save, so they agree. */
export function toSteps(c, cfg) {
  const eco = cfg.economy, T = eco.training, W = T.was, near = n => Math.round(n / 5) * 5;
  if ((c.rules | 0) >= W.rules) return c;
  c.rules = W.rules;
  const news = { back: 0, gone: false, steps: false }, paid = (cost, l) => { let n = 0, k = cost; for (let i = 1; i < l; i++) { k *= W.train; n += near(k); } return n; };
  for (const q of [c, c.away]) {
    if (!q || typeof q !== 'object') continue;
    const was = q.staff && typeof q.staff === 'object' ? q.staff : {}, staff = {}; let back = 0;
    for (const role in was) {
      const l = was[role] === true ? 1 : Number.isInteger(was[role]) ? Math.min(W.max, was[role]) : 0;
      if (l < 1) continue;
      if (role === 'marshal') { const m = q.crew && q.crew.marshal, fee = m && Number.isInteger(m.fee) && m.fee >= 0 && m.fee <= 10000 ? m.fee : W.marshal; back += fee + W.ad + paid(W.marshal, l); news.gone = true; continue; }
      if (!eco.staff[role]) continue;
      let st = 1, left = paid(eco.staff[role].cost, l);
      while (st < T.steps.length && left >= trainCost(cfg, role, st)) { left -= trainCost(cfg, role, st); st++; }
      staff[role] = st; back += left; if (l > 1) news.steps = true;
    }
    /* an ad out for a Marshal, or candidates waiting to be one: the ad's price back */
    const M = cfg.recruit.methods, out = q.posts && M.find(m => m.id === q.posts.marshal), list = q.pools && q.pools.marshal && Array.isArray(q.pools.marshal.c) ? q.pools.marshal.c.length : 0, by = list ? M.find(m => m.n >= list) : null;
    if (out) { back += out.cost; news.gone = true; } if (by) { back += by.cost; news.gone = true; }
    for (const k of ['crew', 'posts', 'pools', 'work']) if (q[k] && typeof q[k] === 'object') delete q[k].marshal;
    q.staff = staff; if (back) q.cash = (Number(q.cash) || 0) + back; news.back += back;
  }
  if (news.steps || news.gone) c.news = news;
  return c;
}
/* FEWER, BIGGER UPGRADES (the owner, 2026-12-22, "Yes to all three"; config economy.merged). A course from before is brought over once,
   both clubs, after toSteps: every retired ladder's money comes back, a hole's levels buy as many of its three steps as they paid
   for, boots and a cart become Getting around, a bent hole goes back to its own line and is paid back. The buildings all stand: they
   are the steps of Food, Practice and the Tournament Grounds now. The page and the server both run this, on the raw save. */
export function toPlaces(c, cfg) {
  const eco = cfg.economy, W = eco.merged, near = n => Math.round(n / 5) * 5;
  if ((c.rules | 0) >= W.rules) return c;
  c.rules = W.rules;
  const news = c.news && typeof c.news === 'object' ? c.news : { back: 0, gone: false, steps: false };
  const paid = (cost, v) => { const l = Number.isInteger(v) ? Math.min(W.max, v) : 1; let n = 0, k = cost; for (let i = 1; i < l; i++) { n += near(k); k *= W.growth; } return n; };
  const buys = (id, cash) => { let l = 1; const top = eco.upgrades[id].max; while (l < top && cash >= upgradeCost(cfg, id, l)) { cash -= upgradeCost(cfg, id, l); l++; } return [l, cash]; };
  for (const q of [c, c.away]) {
    if (!q || typeof q !== 'object') continue;
    const L = q.levels && typeof q.levels === 'object' ? Object.assign({}, q.levels) : {}; let back = 0;
    for (const id in W.gone) { back += paid(W.gone[id], L[id]); delete L[id]; }
    { let n = 0; for (const id in W.go) { n += paid(W.go[id], L[id]); delete L[id]; } const [l, left] = buys('go', n); back += left; if (l > 1) L.go = l; }
    for (const id in eco.upgrades) { const u = eco.upgrades[id]; if (!u.hole || L[id] === undefined) continue; const [l, left] = buys(id, paid(W.hole[u.band], L[id])); back += left; if (l > 1) L[id] = l; else delete L[id]; }
    if ((L.shop | 0) > 1 && (L.clubhouse | 0) < L.shop) L.clubhouse = Math.min(eco.upgradeMax, L.shop);
    if (q.shapes && typeof q.shapes === 'object') for (const k in q.shapes) if (/^-?[0-2]:-?[01]$/.test(q.shapes[k]) && q.shapes[k] !== '0:0') back += W.shape;
    delete q.shapes; q.levels = L;
    if (back) { q.cash = (Number(q.cash) || 0) + back; news.back += back; news.merged = true; }
  }
  if (news.merged) c.news = news;
  return c;
}
/* every step an older save takes, in order: the page (migrateCourse) and the server (functions/_course/api.js) both start here */
/* THE FRONT DESK AND THE SHOP ARE TWO JOBS (the owner, 2026-12-24). A clerk hired before that did both, and goes on doing both: they are marked `both` until
   somebody else takes either job or they move. One from before people had names gets one. No other job is filled or emptied. */
function toJobs(c, cfg) {
  const H = cfg.economy.shop; if ((c.rules | 0) >= H.rules) return c;
  c.rules = H.rules;
  for (const q of [c, c.away]) {
    if (!q || typeof q !== 'object' || !q.staff || !q.staff.clerk) continue;
    if (!q.crew || typeof q.crew !== 'object') q.crew = {};
    const W = H.was, had = personOf(q.crew.clerk, cfg);
    q.crew.clerk = Object.assign(had || { name: W.name, look: 902, hus: W.skill, foc: W.skill, cha: W.skill, gro: W.skill, hcp: W.hcp, pot: W.pot, fee: 0, up: '', down: '' }, { both: 1 });
  }
  return c;
}
/* THE HALFWAY HOUSE IS A STOP (the owner, 2026-12-24), and a stop needs somebody. A course that built one before that had its sales with nobody there, and
   the cook's training lifted them. So somebody is at the window on the first morning, as far along as the cook is, and nothing is paid for it. */
function toHalfway(c, cfg) {
  const H = cfg.economy.halfway; if ((c.rules | 0) >= H.rules) return c;
  c.rules = H.rules;
  for (const q of [c, c.away]) {
    if (!q || typeof q !== 'object' || !q.unlocks || q.unlocks.halfway !== 'done' || (q.staff && q.staff.grill)) continue;
    if (!q.staff || typeof q.staff !== 'object') q.staff = {}; if (!q.crew || typeof q.crew !== 'object') q.crew = {};
    const cook = personOf(q.crew.cook, cfg), who = newcomer(cfg, c.seed | 0, c.shiftsFiled | 0, 'grill', q.crew), step = q.staff.cook | 0;
    if (step && !(cook && cook.raw)) { delete who.raw; who.pot = Math.max(who.pot, cook ? cook.pot : H.pot); }
    q.staff.grill = Math.max(1, Math.min(cfg.economy.training.steps.length, step)); q.crew.grill = who;
  }
  return c;
}
export const bringForward = (c, cfg) => toHalfway(toJobs(toPlaces(toSteps(c, cfg), cfg), cfg), cfg);
export function milestonesOf(c, cfg) { return cfg.milestones.list.filter(m => milestoneOf(m, c, cfg).done).map(m => m.id); }
export function trophiesOf(rec, days, cfg) {
  return cfg.trophies.filter(t => (t.rec === 'days' ? days : rec[t.rec] || 0) >= t.at).map(t => t.id);
}
/* SIGNATURE HOLES (config economy.signature). A course's `sig`: `own` the holes rebuilt, `ord` the one closed for it now (0: none) and `left` the
   days it is still closed. `names` is what each hole bought since version 47 is called ({ 7: 'The Lost Bet' }), left out until there is one.
   Cleaned when read, on the page and the server: a course from before has none. */
export function sigOf(v, cfg) {
  const out = { own: [], ord: 0, left: 0 }, hole = n => Number.isInteger(n) && n >= 1 && n <= 18;
  if (!v || typeof v !== 'object') return out;
  if (Array.isArray(v.own)) for (const n of v.own) if (hole(n) && !out.own.includes(n)) out.own.push(n);
  if (hole(v.ord) && !out.own.includes(v.ord) && Number.isInteger(v.left) && v.left > 0) { out.ord = v.ord; out.left = Math.min(v.left, cfg.economy.signature.days); }
  if (v.names && typeof v.names === 'object') for (let n = 1; n <= 18; n++) if (typeof v.names[n] === 'string' && v.names[n] && v.names[n].length <= 40 && (n === out.ord || out.own.includes(n))) (out.names || (out.names = {}))[n] = v.names[n];
  return out;
}
/* what the next one costs, with `n` already yours */
export function sigCost(cfg, n) { const G = cfg.economy.signature; let c = G.cost; for (let i = 0; i < n; i++) c *= G.growth; return Math.round(c / 1000) * 1000; }
/* a signature hole's name: the course's own seed picks where in the list it starts, and `step` walks it, so no two holes share one (nor two clubs).
   With the course's `sig`, a hole already bought keeps the name it was bought with; one from before names were kept is read from the list of its day. */
export function sigName(cfg, seed, land, ord, sig) {
  const G = cfg.economy.signature, kept = sig && sig.names && sig.names[ord]; if (kept) return kept;
  const list = sig && (sig.ord === ord || sig.own.includes(ord)) ? G.was : G.names, n = list.length; return list[((mixSeed(seed, 60013) >>> 0) % n + (ord - 1 + (land === 'links' ? 18 : 0)) * G.step) % n];
}
/* is a hole closed on the next day played? */
const shutNext = S => S.sig.left - (S.shut ? 1 : 0) > 0;
/* the day it opens again. One bought tonight has all its closed days to come, one closed today has today behind it by then */
export const opensOn = S => S.no + S.sig.left + (S.shut ? 0 : 1);
/* a night of the works, and the hole that opens in the morning (0: none). `was` is whether it was closed today: one bought tonight has all its days to come */
function sigNight(g, was) { if (!g.ord || !was) return 0; g.left--; if (g.left > 0) return 0; const ord = g.ord; g.own.push(ord); g.ord = 0; g.left = 0; return ord; }
/* the yards a hole plays at */
export function yardsOf(h, cfg) {
  let y = 0;
  for (let i = 1; i < h.line.length; i++) y += dist(h.line[i - 1].x, h.line[i - 1].y, h.line[i].x, h.line[i].y) * cfg.shot.yardsPerUnit;
  return Math.round(y / 5) * 5;
}
/* ---- design mode: what the player places on a hole ---- */

/* A hole's design travels as a short string, one item a kind letter and a spot: "b:-25.5:21.6|w:..." */
const KIND = { b: 'bunker', t: 'trees', w: 'water' }, LETTER = { bunker: 'b', trees: 't', water: 'w' };
export function designDecode(str, cfg) {
  if (typeof str !== 'string' || !str) return [];
  if (str.length > 400) return null;
  const out = [];
  for (const part of str.split('|')) {
    const f = part.split(':'), type = KIND[f[0]], x = +f[1], y = +f[2];
    if (f.length !== 3 || !type || !(x === x) || !(y === y) || x < -500 || x > 500 || y < -500 || y > 500) return null;
    out.push({ type, x, y, r: cfg.design.kinds[type].r, own: true });
  }
  return out;
}
export function designEncode(list) {
  return list.map(z => LETTER[z.type] + ':' + (Math.round(z.x * 10) / 10) + ':' + (Math.round(z.y * 10) / 10)).join('|');
}
/* The points a hole has to spend: a base, and more for each level the hole has bought. */
export function designBudget(S, cfg, ord) { return cfg.design.points + cfg.design.perLevel * extra(S, cfg, 'hole_' + ord); }
export function designPoints(list, cfg) { let n = 0; for (const z of list) n += cfg.design.kinds[z.type].points; return n; }
/* Why a design cannot be built, or '' when it can. The hole is checked as built, without its old design. */
export function designCheck(S, ctx, ord, list) {
  const cfg = ctx.cfg, d = cfg.design, base = holesOf(ctx.map, S.layouts, null, cfg).find(h => h.ord === ord);
  if (!list) return 'bad';
  if (list.length > d.maxEach) return 'count';
  if (designPoints(list, cfg) > designBudget(S, cfg, ord)) return 'points';
  const line = base.line, tee = line[0], green = line[line.length - 1], fixed = base.hazards || [];
  for (let i = 0; i < list.length; i++) {
    const z = list[i];
    if (dist(z.x, z.y, tee.x, tee.y) < d.clearTee + z.r) return 'tee';
    if (dist(z.x, z.y, green.x, green.y) < ctx.map.draw.greenR + d.clearGreen + z.r) return 'green';
    let near = 1e9;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1], b = line[k], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy;
      let t = l2 > 0 ? ((z.x - a.x) * vx + (z.y - a.y) * vy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const e = dist(z.x, z.y, a.x + vx * t, a.y + vy * t); if (e < near) near = e;
    }
    if (near > d.near) return 'far';
    for (const f of fixed) if (dist(z.x, z.y, f.x, f.y) < z.r + f.r) return 'overlap';
    for (let j = 0; j < i; j++) if (dist(z.x, z.y, list[j].x, list[j].y) < z.r + list[j].r) return 'overlap';
  }
  return '';
}
/* What a hole's design adds to reviews, and how much longer it takes to play. */
function designFx(list, cfg) {
  const k = cfg.design.kinds, seen = {};
  let design = 0, slow = 0;
  for (const z of list) { design += k[z.type].design; slow += k[z.type].slow; seen[z.type] = 1; }
  if (seen.bunker && seen.trees && seen.water) design += cfg.design.variety;
  return { design, slow };
}
function design(S, ctx, ord, str) {
  const list = designDecode(str, ctx.cfg);
  if (S.phase !== 'after' || !S.open.includes(ord) || ord === S.sig.ord || !list || designCheck(S, ctx, ord, list)) return;
  if (list.length) S.designs[ord] = designEncode(list); else delete S.designs[ord];
  S.holes = holesOf(ctx.map, S.layouts, S.designs, ctx.cfg);
  if (ctx.fx) ctx.fx('design', 0, 0, ord);
}
export function buildRoute(map, openOrds, built) {
  const holes = {};
  for (const h of built || map.holes) {
    const segs = [];
    let len = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;   // and the box its line is in (crossesHole)
    for (const q of h.line) { if (q.x < x0) x0 = q.x; if (q.x > x1) x1 = q.x; if (q.y < y0) y0 = q.y; if (q.y > y1) y1 = q.y; }
    for (let i = 1; i < h.line.length; i++) {
      const l = dist(h.line[i - 1].x, h.line[i - 1].y, h.line[i].x, h.line[i].y);
      segs.push(l); len += l;
    }
    const tee = h.line[0], green = h.line[h.line.length - 1];
    holes[h.ord] = { ord: h.ord, par: h.par, line: h.line, segs, len, tee, green, x0, x1, y0, y1,
      wait: { x: tee.x + map.teeWait.dx, y: tee.y + map.teeWait.dy } };
  }
  return { holes, open: openOrds.slice(), first: openOrds[0], plan: roundPlan(openOrds, false), starts: null, turns: null };   // the last two: makeCtx
}
function onLine(h, f, out) {
  let d = clamp(f, 0, 1) * h.len;
  for (let i = 0; i < h.segs.length; i++) {
    if (d <= h.segs[i] || i === h.segs.length - 1) {
      const t = h.segs[i] > 0 ? d / h.segs[i] : 0;
      out.x = h.line[i].x + (h.line[i + 1].x - h.line[i].x) * t;
      out.y = h.line[i].y + (h.line[i + 1].y - h.line[i].y) * t;
      return out;
    }
    d -= h.segs[i];
  }
  return out;
}

/* ---- the course: what persists between shifts ---- */

export function newCourse(cfg, map, seed) {
  return openStart({
    schema: cfg.schema, rules: cfg.economy.halfway.rules, seed: seed | 0, name: 'Your Course', tier: 'muni', land: map.land || 'home', gm: 0, take: 0, days: 0, legacy: 0, price: 0,
    cash: cfg.economy.startCash, stars: cfg.stars.start, reviews: [], shiftsFiled: 0,
    unlocks: {}, levels: {}, staff: {}, pg: 0, baskets: cfg.economy.rangeBaskets, layouts: {}, designs: {}, cleared: [], regs: {}, tourney: { next: 0, n: 0, last: 0, big: 0, bn: 0, bl: 0 }, deco: [], brand: { name: '', club: 'orange', roof: 'green', wall: 'cream' }, records: recordsOf(null), wardrobe: wardrobeOf(null, cfg), crew: {}, pools: {}, posts: {}, sits: { seen: [] }, members: 0, miles: [], work: {}, season: { sum: 0, days: 0 }, sig: sigOf(null, cfg),
    holes: map.holes.map(h => ({ ord: h.ord, par: h.par, open: map.openAtStart.includes(h.ord),
      green: cfg.stars.greenStart, fairway: cfg.stars.fairwayStart }))
  }, cfg, map);
}
/* The holes a course opens with (map.openAtStart): open, their pads done, a hole with layouts on
   its Classic. A course from when it opened with three holes gets 4 to 6 the same way, and its money
   back for one it had bought but not yet opened. The page and the server both run this, so both
   start a shift from the same course. */
export function openStart(c, cfg, map) {
  if (!map || !Array.isArray(c.holes)) return c;
  if (!c.unlocks || typeof c.unlocks !== 'object') c.unlocks = {};
  if (!c.layouts || typeof c.layouts !== 'object') c.layouts = {};
  /* THE FIRST CREW (config training.raw): a course nobody has played yet has its three. Here, because an account's own new course is made in the
     database, with nobody. A course with a day filed is given nobody and loses nobody. A second club starts with three of its own */
  if (!(c.shiftsFiled > 0) && !(c.staff && Object.keys(c.staff).length)) Object.assign(c, firstCrew(cfg, (c.land || 'home') === 'home' ? null : c.seed));
  for (const ord of map.openAtStart) {
    const h = c.holes.find(x => x.ord === ord), id = 'hole_' + ord, pad = cfg.economy.pads[id], all = map.layouts && map.layouts[ord];
    if (!h) continue;
    if (pad && c.unlocks[id] !== 'done') {
      if (c.unlocks[id] && all) c.cash = Number(c.cash) + Math.round(pad.cost * cfg.economy.layouts[all[c.layouts[ord]] ? c.layouts[ord] : 'classic'].cost / 5) * 5;
      if (c.unlocks[id]) delete c.layouts[ord];
      c.unlocks[id] = 'done';
    }
    if (all && !all[c.layouts[ord]]) c.layouts[ord] = 'classic';
    if (!h.open) h.open = true;
    if (all) h.par = all[c.layouts[ord]].par;
  }
  return c;
}
/* A course from an older schema, brought forward. One step a version. */
/* A course made when the map had fewer holes gets the rest, closed, as a new course would have them. */
export function addHoles(holes, cfg, map) {
  if (!map) return holes;
  for (const h of map.holes) if (!holes.some(x => x.ord === h.ord)) holes.push({ ord: h.ord, par: h.par, open: false, green: cfg.stars.greenStart, fairway: cfg.stars.fairwayStart });
  holes.sort((a, b) => a.ord - b.ord);
  return holes;
}
/* TWO CLUBS (the owner, 2026-12-07: "hire a general manager of your first club so they can run it while you are
   working on the second one", "easily move between courses"). A course is the club you are AT: every field it had
   before, plus `land` (which property), `gm` (its General Manager's level, 0 for none), `take` (what a usual day
   there earns, a running average) and `days` (days you have run it). The club you are not at is `away`: the same
   fields, kept whole. What is yours wherever you are (CLUB_SHARED) stays on the course itself. Every caller hands in
   the home map; the land a course is on is looked up here, so the page, the tests and the server cannot disagree. */
export const landMap = (map, course) => (map && map.lands && course && map.lands[course.land]) || map;
const CLUB_SHARED = ['schema', 'rules', 'seed', 'name', 'shiftsFiled', 'records', 'wardrobe', 'miles', 'legacy', 'away'];
function clubOf(c) { const o = {}; for (const k in c) if (!CLUB_SHARED.includes(k)) o[k] = c[k]; return o; }
/* the share of its usual day a club sends you while you are away: by its manager's level, and by how many of its
   jobs are filled ("as long as you have the right staff hired") */
export function staffingOf(c, cfg) {
  const eco = cfg.economy; let need = 0, have = 0;
  for (const pid in eco.places) { const pl = eco.places[pid], role = pl.hire;
    if (!role || !eco.staff[role] || !eco.staff[role].station) continue;
    { const at = seatOf(cfg, pl, role); if (at && !(c.unlocks && c.unlocks[at] === 'done')) continue; }
    if (pl.chapter && tierRank(cfg, c.tier) < tierRank(cfg, pl.chapter)) continue;
    need++; if (c.staff && c.staff[role]) have++; }
  return need ? have / need : 0;
}
export function gmShare(cfg, level) { const G = cfg.clubs.gm; return level > 0 ? G.share[0] + (G.share[1] - G.share[0]) * (level - 1) / (G.max - 1) : 0; }
export function gmCost(cfg, level) { const G = cfg.clubs.gm; let c = G.cost; for (let i = 0; i < level; i++) c *= G.growth; return Math.round(c / 500) * 500; }
/* what the club you are not at does today: its take for you, and what a day without a manager costs it */
function awayDay(A, cfg) {
  const C = cfg.clubs, fill = staffingOf(A, cfg), managed = (A.gm | 0) > 0, take = Number(A.take) || 0;
  if (A.sig) { A.sig = sigOf(A.sig, cfg); const up = sigNight(A.sig, true); if (up) { const h = A.holes.find(x => x.ord === up); if (h) h.green = cfg.economy.turf.fine; } }   // the crew carries on without you
  if (!(A.days > 0)) return { land: A.land, income: 0, managed, fill, stars: A.stars, idle: true };   // never opened: nothing to run
  let income;
  if (managed) income = take * gmShare(cfg, A.gm | 0) * fill;
  else {
    income = take * C.unmanaged.share * fill;
    A.take = Math.max(Math.round(take * (1 - C.unmanaged.fade)), Math.min(take, C.unmanaged.least));   // the usual day fades, down to a least
    A.reviews = (A.reviews || []).map(v => (v <= C.unmanaged.floor ? v : Math.max(C.unmanaged.floor, Math.round((v - C.unmanaged.slip) * 100) / 100)));   // it slips to a floor, never through it
    A.stars = starsOf(A.reviews, cfg);
  }
  income = Math.round(income);
  return { land: A.land, income, managed, fill, stars: A.stars, idle: false };
}
/* the club the day was played at, as the night left it. On a night you travel, endShift's course is the other club
   and this one is its `away`: the day card, the paper and the town read this one. */
export function hereAfter(end) {
  if (!end.result.travel || !end.course.away) return end.course;
  const o = {}; for (const k of CLUB_SHARED) if (k !== 'away' && end.course[k] !== undefined) o[k] = end.course[k];
  return Object.assign(o, end.course.away);
}
/* both clubs, for the page: the one you are at first */
export function clubsOf(course, cfg) {
  const row = (c, here) => ({ land: c.land || 'home', here, name: (c.brand && c.brand.name) || cfg.clubs.lands[c.land || 'home'].name, cash: c.cash, stars: c.stars, tier: c.tier, gm: c.gm | 0, take: Number(c.take) || 0, days: c.days | 0, fill: staffingOf(c, cfg),
    holes: (c.holes || []).filter(h => h.open).length });
  const out = [row(course, true)]; if (course.away) out.push(row(course.away, false));
  return out;
}
export function migrateCourse(c, cfg, map) {
  if (!c || typeof c !== 'object') return null;
  if (!cfg.clubs.lands[c.land]) c.land = 'home';
  map = landMap(map, c);
  c.gm = c.gm > 0 ? c.gm | 0 : 0; c.legacy = c.legacy > 0 ? c.legacy | 0 : 0; c.take = c.take > 0 ? Math.round(c.take) : 0; c.days = typeof c.days === 'number' && c.days >= 0 ? c.days | 0 : (c.shiftsFiled | 0);   // a new club has had no days: 0 is real
  c.price = priceIx(cfg, c.price);
  if (c.away && (typeof c.away !== 'object' || !cfg.clubs.lands[c.away.land] || c.away.land === c.land || !Array.isArray(c.away.holes))) delete c.away;
  if (!c.schema) c.schema = 1;
  if (!c.levels || typeof c.levels !== 'object') c.levels = {};   // a course from before upgrades had levels
  if (!c.staff || typeof c.staff !== 'object') c.staff = {};      // and from before hires
  bringForward(c, cfg);                                           // and from before training had three steps, and places had theirs
  if (typeof c.pg !== 'number') c.pg = 0;
  if (typeof c.baskets !== 'number') c.baskets = cfg.economy.rangeBaskets;
  if (!c.layouts || typeof c.layouts !== 'object') c.layouts = {};     // and from before holes had layouts
  if (!c.designs || typeof c.designs !== 'object') c.designs = {};     // and from before design mode
  if (!Array.isArray(c.cleared)) c.cleared = [];                       // and from before obstacles
  if (!c.regs || typeof c.regs !== 'object') c.regs = {};              // and from before your regulars
  if (!c.tourney || typeof c.tourney !== 'object') c.tourney = { next: 0, n: 0, last: 0, big: 0, bn: 0, bl: 0 };   // and from before tournaments
  if (!Array.isArray(c.deco)) c.deco = [];                             // and from before decor
  c.brand = brandOf(c.brand, cfg);                                     // and from before names and colours
  c.records = recordsOf(c.records);                                    // and from before records
  if (!c.sits || !Array.isArray(c.sits.seen)) c.sits = { seen: [] };   // and from before situations
  if (!(c.members >= 0)) c.members = 0;                                  // and from before members
  if (!Array.isArray(c.miles)) c.miles = milestonesOf(c, cfg);
  c.crew = crewOf(c.crew, cfg); c.pools = poolsOf(c.pools, cfg); c.posts = postsOf(c.posts, cfg);   // and from before recruiting: old hires keep their jobs
  c.wardrobe = wardrobeOf(c.wardrobe, cfg);                              // and from before clothes
  if (!c.work || typeof c.work !== 'object') c.work = {};                  // and from before staff grew
  if (!c.season || typeof c.season !== 'object') { const d = (c.shiftsFiled | 0) % cfg.seasons.length; c.season = { sum: d * (Number(c.stars) || 0), days: d }; }   // and from before seasons: this one so far, at today's stars           // and from before milestones: what it has already reached pays nothing
  c.sig = sigOf(c.sig, cfg);                                            // and from before signature holes
  if (Array.isArray(c.holes)) addHoles(c.holes, cfg, map);             // and from before the map had all 18 holes
  openStart(c, cfg, map);                                               // and from when a course opened with three
  if (!cfg.economy.tiers[c.tier]) c.tier = 'muni';
  /* schema 1 is the first. A later schema adds its step here. */
  return c.schema === cfg.schema ? c : null;
}
export function starsOf(reviews, cfg) {
  const w = cfg.stars.window, r = reviews.slice(-w);
  let sum = cfg.stars.start * (w - r.length);
  for (const v of r) sum += v;
  return Math.round(sum / w * 100) / 100;
}
/* THE DAY'S GOAL (config economy.goal): a share of the club's usual day (`take`, the running average the night keeps), and `streak` more
   of it for every won day in a row, up to `most` of them. A course with no usual day yet is asked for `first` of the fees it has booked. */
export function goalFor(cfg, take, streak, booked, event, off, no) {   // off: what a closed hole takes off a usual day
  const G = cfg.economy.goal, n = streak < G.most ? streak : G.most;
  /* THE FIRST WEEK ASKS FOR THE TEE SHEET (config economy.goal.week): a share of the fees booked today, a little more each day. What you lose at the
     counter or on the tee is what loses the day, and a usual day of losing them is no easier to beat */
  const v = no && no <= G.week.length ? booked * G.week[no - 1] * (event === 'tourney' || event === 'champ' ? G.on[event] : 1) : take > 0 ? take * (G.share + G.streak * n) * (G.on[event] || 1) * (1 - (off || 0)) : booked * G.first;
  return Math.max(G.step, Math.floor(v / G.step) * G.step);
}
/* what that number was a share of, for the words about it: the fees on the tee sheet (`sheet`: the first week, and a club with no usual day yet) or the usual day */
export function goalBasis(S, cfg) {
  const G = cfg.economy.goal, week = S.land === 'home' && S.no <= G.week.length;
  return week ? { sheet: true, share: G.week[S.no - 1] } : S.take > 0 ? { sheet: false, share: G.share } : { sheet: true, share: G.first };
}
/* what the day asks of itself: the Championship is a tournament, and asks for more than one (config economy.goal.on) */
const goalKind = S => (S.champ ? 'champ' : S.event);
/* A CLUB'S USUAL DAY as the night leaves it (`take`): a running average, with a sale, an outing or a closed hole read as the day it would have been.
   A tournament says nothing about a usual day. `cash` is what the day took. */
function takeAfter(S, cfg, cash) {
  const day = Math.round(cash / (cfg.economy.goal.on[goalKind(S)] || 1) / (S.shut ? 1 - cfg.economy.signature.off : 1));
  return S.take > 0 ? S.event === 'tourney' ? S.take : Math.round(S.take * (1 - cfg.clubs.takeBlend) + day * cfg.clubs.takeBlend) : day;
}
const tookToday = S => S.tally.fees - S.tally.refunds + S.tally.tips + S.tally.extras;
/* the usual day a tournament booked now is measured against: tonight's, once the day's money is in. Before that, this morning's */
export const usualNext = (S, cfg) => (S.phase === 'after' ? takeAfter(S, cfg, tookToday(S)) : S.usual);
/* HOW LONG A SAVE IS (the page's evening line, and never a rule): what a usual day leaves in the purse, which is its takings, the members' dues and what the other club
   sends (`away`, that club as the course keeps it), and the days `short` dollars are away at that. 0: no usual day yet */
export const purseDay = (S, cfg, away) => usualNext(S, cfg) + (S.members > 0 ? S.members * duesOf(S, cfg) : 0) + (away ? awayDay(JSON.parse(JSON.stringify(away)), cfg).income : 0);
export function daysTo(S, cfg, short, away) { const d = purseDay(S, cfg, away); return short > 0 && d > 0 ? Math.ceil(short / d) : 0; }
/* ---- levels: everything that can be upgraded ---- */

/* Everything starts at level 1. The cart barn has no level until it is built. */
export function levelOf(S, cfg, id) {
  const u = cfg.economy.upgrades[id];
  if (!u) return 1;
  if (u.needs && (!S.pads[u.needs] || S.pads[u.needs].st !== 'done')) return 0;
  const l = S.levels[id] | 0;
  const top = u.max || cfg.economy.upgradeMax;
  return l < 1 ? 1 : l > top ? top : l;
}
/* What the next level costs: the base, grown once for each level already bought, to the nearest $5. */
export function upgradeCost(cfg, id, level) {
  const by = cfg.economy.upgrades[id].costs; if (by) return Math.round((by[level - 1] || 0) * (cfg.economy.upgrades[id].band || 1) / 5) * 5;   // a few big steps, each with its own price
  let c = cfg.economy.upgrades[id].cost;
  const k = cfg.economy.upgrades[id].growth || cfg.economy.upgradeGrowth;
  for (let i = 1; i < level; i++) c *= k;
  return Math.round(c / 5) * 5;
}
const extra = (S, cfg, id) => { const l = levelOf(S, cfg, id); return l > 1 ? l - 1 : 0; };
/* ---- the carts (config golfers.fleet) ---- */
/* how many carts a barn of this level holds, how a rider's hole compares with a walker's, and what a group needs */
export const fleetAt = (cfg, l) => (l > 0 ? cfg.golfers.fleet + cfg.economy.upgrades.cart_barn.carts * (l - 1) : 0);
const sells = (S, cfg, role) => cfg.economy.training.sells[Math.max(1, stepOf(S, cfg, role)) - 1] * priceOf(cfg, S.price).spend;   // a better cook or range hand sells more, and golfers who paid little for the round spend it on the rest
const moreCarts = (S, cfg) => cfg.economy.training.carts[Math.max(1, stepOf(S, cfg, 'attendant')) - 1];   // a trained attendant keeps more on the road
export const cartPace = (cfg, l) => Math.max(0.4, cfg.golfers.cartFactor - cfg.economy.upgrades.cart_barn.pace * (l > 1 ? l - 1 : 0));
export const cartsFor = (cfg, size) => Math.ceil(size / cfg.golfers.cartRiders);
const cartsAGroup = (cfg, full) => { const o = cfg.golfers.sizeOdds; if (full) return cartsFor(cfg, o.length); let n = 0; for (let i = 0; i < o.length; i++) n += o[i] * cartsFor(cfg, i + 1); return n; };
/* THE TEE SHEET THE COURSE CAN KEEP. A tee sends the next group once the last is out of the way. Groups that ride are out
   of the way sooner, so each one closes the gap. `ride` is how many groups the fleet carries (a cart counted once a day,
   so carts that come back early are a bonus the sheet never leans on), `k` what they leave of the walkers' gap, `slot`
   the ticks between tee times, `led` the groups a caddie carries for (they play as fast as riders) and `cap` how many fit before the last one. More tee times share the same carts, so the
   most that fit is found one at a time. */
export function sheetPlan(cfg, teeGap, starts, fleet, pace, full, slack, led) {
  const sh = cfg.shift, r = sh.tick, span = (sh.lastTeeS - sh.firstTeeS) * r, can = fleet / cartsAGroup(cfg, full) + (led || 0), P = { cap: 1, slot: 1, k: 1, ride: 0 };
  for (let c = 1; c < 200; c++) {
    const ride = can < c ? can : c, k = 1 - ride / c * (1 - pace), slot = Math.ceil(teeGap * k * (slack || sh.sheetSlack) / starts * r);
    if (Math.floor(span / slot) + 1 < c) break;
    P.cap = c; P.slot = slot; P.k = k; P.ride = Math.floor(ride);
  }
  return P;
}
/* WHAT THE BARN DOES, for its card and never for a rule: the fleet, the groups it carries, the tee times it opens and
   the average round, as the barn stands (level l) and one level on. The round is worked out from the holes' own times
   and the walk between them, at a usual group. */
const wayLen = (ctx, a, b) => { let n = 0, at = a; for (const q of walkway(ctx, a.x, a.y, b)) { n += dist(at.x, at.y, q.x, q.y); at = q; } return n; };   // the walk a group really takes
function roundAt(S, ctx, P, pace) {
  const cfg = ctx.cfg, g = cfg.golfers, plan = ctx.route.plan, H = ctx.route.holes; let hole = 0, way = 0, size = 0, speed = 0, whole = 1;
  for (let i = 0; i < g.sizeOdds.length; i++) size += g.sizeOdds[i] * g.sizeFactor[i];
  for (const p in g.paceOdds) speed += g.paceOdds[p] * Math.min(S.fx.slowest, g.paceFactor[p]);
  for (let i = 0; i < plan.length; i++) {
    hole += g.holeS[H[plan[i]].par] * S.paceK * size * speed * S.fx.swift * (1 + (S.slow[plan[i]] || 0));
    if (i) way += wayLen(ctx, H[plan[i - 1]].green, H[plan[i]].wait);
  }
  way += wayLen(ctx, ctx.map.waypoints.toTee[1], H[plan[0]].wait) + wayLen(ctx, H[plan[plan.length - 1]].green, ctx.map.shopExit);
  if (plan.length === 18) { const odds = cfg.economy.tiers[S.tierDay].typeOdds || g.typeOdds; let f = 0; for (const t in odds) f += odds[t] * g.types[t].full; whole = (1 + f) / 2; }   // some play one nine
  const share = P.cap ? P.ride / P.cap : 0, walkS = hole + way / cfg.shift.golferWalk, rideS = hole * pace + way / cfg.shift.golferCart;
  return whole * (walkS + (rideS - walkS) * share);
}
export function cartsAt(S, ctx, l) {
  const cfg = ctx.cfg, fleet = fleetAt(cfg, l) + (l > 0 ? moreCarts(S, cfg) : 0), pace = cartPace(cfg, l), P = sheetPlan(cfg, S.fx.teeGap, S.starts, fleet, pace, false, S.fx.slack, S.fx.caddies);
  return { level: l, fleet, groups: P.ride, cap: P.cap, roundS: roundAt(S, ctx, P, pace) };
}
/* how many groups asked for a time today, with one or without */
export const wantedOf = S => { let n = S.full; for (const g of S.groups) if (g.slot >= 0) n++; return n; };

/* ---- the greens (config economy.turf) ---- */
/* WHAT HOLDS THE GREENS UP: the greenskeeper's cut, how many greens they cut a dawn, what a mend by day gives back and how
   often, and the share of the wear that gets through (irrigation, and a careful greenskeeper). `o` asks "what if": a
   level or a step in place of the course's own, for a card. */
function turfOf(S, cfg, p, o) {
  const eco = cfg.economy, T = eco.training, L = eco.late, u = eco.upgrades, lv = id => (o && o[id] !== undefined ? o[id] : levelOf(S, cfg, id)), up = id => Math.max(0, lv(id) - 1);
  const st = Math.max(1, o && o.greenskeeper !== undefined ? o.greenskeeper : stepOf(S, cfg, 'greenskeeper')) - 1, raw = !(o && o.greenskeeper !== undefined && !o.raw) && isRaw(S, 'greenskeeper');
  return {
    cut: clamp(eco.turf.cut + u.shed.cut * up('shed') + T.cut[st] + p('cut'), 30, 100),
    greens: Math.max(1, (raw ? T.raw.greens : T.greens[st]) + (lv('fleet') ? L.greens : 0) + Math.round(p('greens'))),
    mend: eco.turf.mend + (lv('fleet') ? L.mend + u.fleet.mend * up('fleet') : 0), mendS: T.mendS[st] * (raw ? T.raw.mend : 1),
    soft: Math.max(0.1, (lv('irrigation') ? 1 - L.soft - u.irrigation.soft * up('irrigation') : 1) * (1 - p('wear')))
  };
}
/* WHAT GOLFERS MAKE OF THE GREENS (config economy.turf): `rateGreens` is the greens' part of a review, nothing at `bare` and all of it at `fine`;
   `shyOf` the share of tomorrow's groups that give up their time over greens that closed at `g` */
export const rateGreens = (cfg, g) => { const T = cfg.economy.turf; return clamp((g - T.bare) / (T.fine - T.bare), 0, 1); };
export const shyOf = (cfg, g) => { const T = cfg.economy.turf; return Math.min(T.shyMax, T.shy * Math.max(0, T.fine - g)); };
/* the points `n` golfers take off a green in a day: `wear` each, and `crowd` each past the first `rest` of them */
export const wearOf = (cfg, n) => { const T = cfg.economy.turf; return n <= T.rest ? n * T.wear : T.rest * T.wear + (n - T.rest) * T.crowd; };
/* golfers a green will see today, from the sheet as it is booked */
function feetOf(S, len) { let n = 0; for (const g of S.groups) if (g.slot >= 0) n += g.size * (g.n ? g.n / len : 1); return n; }
/* WHERE THE GREENS SETTLE, for a card and never for a rule: a fortnight of days like today with a greenskeeper, and the mean of
   the last week. `cut` is how many greens they cut a dawn, `mean` the greens through the day, `wear` what golfers take off
   each one. `o` is turfOf's "what if". */
export function greensAt(S, ctx, o) {
  const cfg = ctx.cfg, P = crewSum(S, cfg), F = turfOf(S, cfg, k => P[k] || 0, o), Tf = cfg.economy.turf, n = S.play.length, golfers = feetOf(S, ctx.route.plan.length);
  const top = Math.min(100, F.cut + Tf.over), v = Math.max(1, Math.floor(cfg.shift.openS / F.mendS)), wear = wearOf(cfg, golfers) * F.soft, G = S.play.map(() => F.cut);
  const night = cfg.stars.greenDecay * F.soft, base = S.play.map(ord => floorOf(S, cfg, ord));
  let sum = 0;
  const low = () => { let k = 0; for (let i = 1; i < n; i++) if (G[i] < G[k]) k = i; return k; };
  for (let d = 0; d < 14; d++) {
    for (let i = 0; i < n; i++) G[i] = Math.max(base[i], G[i] - night);
    for (let j = 0; j < F.greens; j++) { const k = low(); if (G[k] >= F.cut) break; G[k] = F.cut; }
    for (let j = 0; j < v; j++) {
      let all = 0; for (let i = 0; i < n; i++) { G[i] = Math.max(base[i], G[i] - wear / v); all += G[i]; }
      const k = low(); if (G[k] < top) G[k] = Math.min(top, G[k] + F.mend);
      if (d >= 7) sum += all / n;
    }
  }
  return { cut: Math.min(n, F.greens), of: n, fine: F.cut, mean: sum / (7 * v), wear, mends: v * F.mend, soft: F.soft, golfers };
}
/* THE THREE STEPS OF A HOLE (config economy.holeSteps): the step it is on (0 as it opened), and the least its green can be, a Tour green's floor */
export const holeStep = (S, cfg, ord) => extra(S, cfg, 'hole_' + ord);
const floorOf = (S, cfg, ord) => (holeStep(S, cfg, ord) >= 3 ? cfg.economy.holeSteps.floor : 0);
/* CACHE: the steps of the open holes, for the two things that ask on every hole every group plays (teeOff, holeOut). Worked out by
   applyLevels. A step only changes with S.levels, and the one line of the day that writes S.levels (buy, 'up') calls applyLevels next. */
const stepNow = (S, cfg, ord) => (S.plain ? holeStep(S, cfg, ord) : S.steps[ord]);
/* THE SAND a hole gets at its second step, in world units: one each side of the green, and by the landing of every shot. The renderer
   draws these and the shot model plays them, so what you see is what they are in. */
export function trapsOf(line, map) {
  const d = map.draw, out = [], g = line[line.length - 1], m = line[line.length - 2], gx = g.x - m.x, gy = g.y - m.y, gl = Math.sqrt(gx * gx + gy * gy) || 1, px = -gy / gl, py = gx / gl;
  for (const s of [-1, 1]) out.push({ type: 'bunker', x: g.x + px * s * (d.greenR + 1.9) - gx / gl * 1.2, y: g.y + py * s * (d.greenR + 1.9) - gy / gl * 1.2, r: 1.25 });
  for (let i = 1; i < line.length; i++) { const a = line[i - 1], c = line[i], s = i % 2 ? 1 : -1, l = Math.sqrt((c.x - a.x) * (c.x - a.x) + (c.y - a.y) * (c.y - a.y)) || 1;
    const x = a.x + (c.x - a.x) * 0.55 - (c.y - a.y) / l * s * (d.fairwayHalf + 1.6), y = a.y + (c.y - a.y) * 0.55 + (c.x - a.x) / l * s * (d.fairwayHalf + 1.6);
    out.push({ type: 'bunker', x, y, r: 1.55 }, { type: 'bunker', x: x + 1.2, y: y + 0.6, r: 1.05 }); }
  return out;
}
/* a hole as the shot model plays it, at the step it is on: from the second, its sand and its grown in rough */
export function geomOf(h, at, cfg, map) {
  if (!(at >= 2)) return holeGeom(h, cfg);
  const g = holeGeom(Object.assign({}, h, { hazards: (h.hazards || []).concat(trapsOf(h.line, map)) }), cfg); g.half = cfg.shot.fairwayHalf * cfg.economy.holeSteps.narrow; return g;
}
/* how the greens stand right now: the average, the worst one, and how many were left rough at dawn */
export function greensNow(S) { let t = 0, low = 0; for (const o of S.play) { t += S.greens[o]; if (!low || S.greens[o] < S.greens[low]) low = o; } return { mean: t / S.play.length, low, rough: S.rough.length }; }

/* The numbers the levels change, worked out when a shift starts and after each purchase. */
function applyLevels(S, cfg) {
  S.tgt.tick = -1; S.idle = 255;   // who wants a drink depends on the driver: every station is asked again (stationBits)
  S.feeBase = -1;                  // the holes' levels may have moved (feeOf)
  for (const g of S.groups) if (g.st === 'teeWait') g.wake = 0;   // and so may how long a group will wait: a replay works out every nap again (doze)
  const P = crewSum(S, cfg), p = k => P[k] || 0, plus = (x, k) => (x > 0 ? Math.max(0, x + p(k)) : 0);
  const u = cfg.economy.upgrades, sh = cfg.shift, g = cfg.golfers, e = id => extra(S, cfg, id), pr = priceOf(cfg, S.price), hot = (S.event === 'heat' ? cfg.events.heat.wait : 1) * (S.mods ? S.mods.pat : 1) * pr.pat;
  const name = pr.grand > 0 ? prestigeOf(S, cfg) : 0;   // what your name is worth, asked only on a day with a dear fee
  const F = turfOf(S, cfg, p), A = cfg.economy.practice, D = cfg.economy.food, dear = cfg.economy.tiers[S.tierDay].fee, up = id => !!S.pads[id] && S.pads[id].st === 'done';
  const warm = 1 - A.quick * stepsUp(S, cfg, 'practice');   // golfers who warmed up play quicker, and the tee sends the next group sooner for it
  S.fx = {
    walk: sh.walk * (1 + u.go.speed * e('go')), cart: sh.cart * (1 + u.go.speed * e('go')), mower: sh.mower + u.shed.mower * e('shed'),
    mow: Math.max(0.5, sh.rings.mow - u.shed.mow * e('shed')),
    checkin: sh.rings.checkin * Math.max(0.2, 1 - u.shop.checkin * e('shop')),
    sendoff: sh.rings.sendoff,
    patCounter: Math.max(5, g.patience.counter + p('patCounter')) * hot,
    patTee: Math.max(5, g.patience.tee1 + p('patTee')) * hot,
    teeGap: sh.teeGapS * warm,
    patCourse: Math.max(5, g.patience.course + p('patCourse')),
    /* a dear round is judged harder, less so the more your name is worth it (review) */
    worth: Math.min(1, name / cfg.economy.prestige.full) * S.quiet,
    /* the fee every golfer pays: the Clubhouse, the crew, and at a dear fee what your name is worth on a quiet course (prestigeOf) */
    feeAll: (1 + u.clubhouse.fee * e('clubhouse')) * (1 + p('fee')) * (S.mods ? S.mods.fee : 1) * (pr.fee + pr.grand * name * S.quiet),
    spend: pr.spend, shop: gearOf(S, cfg, p('gear')),   // dollars a golfer at the Pro Shop, dearer with each chapter. Nothing with nobody running it
    caddies: u.caddies.each * e('caddies'), cadPace: cartPace(cfg, levelOf(S, cfg, 'cart_barn')), field: 1 + u.first_tee.field * e('first_tee'),
    rental: levelOf(S, cfg, 'cart_barn') ? plus(cfg.economy.rentalBase + u.cart_barn.rental * e('cart_barn'), 'rental') * pr.spend : 0,
    fleet: Math.max(0, fleetAt(cfg, levelOf(S, cfg, 'cart_barn')) + (levelOf(S, cfg, 'cart_barn') ? moreCarts(S, cfg) : 0) + (S.mods ? S.mods.carts : 0)), pace: cartPace(cfg, levelOf(S, cfg, 'cart_barn')),
    swift: Math.max(0.5, 1 - p('pace')) * warm,
    tipMax: Math.max(0, cfg.economy.tipMax + u.clubhouse.tip * e('clubhouse') + p('tip')) * (S.mods ? S.mods.tip : 1) * pr.tip,
    love: p('love'),
    design: clamp(lookNow(S, cfg), 0, 1),
    /* Practice and Food (config economy.food): dollars a golfer, dearer with the chapter, more with whoever runs the place */
    practice: up('putting_green') ? plus(A.putting_green * dear + (up('short_game') ? A.short_game * dear : 0), 'practice') * sells(S, cfg, 'range_hand') : 0,
    range: up('driving_range') ? plus(A.driving_range * dear, 'range') * sells(S, cfg, 'range_hand') : 0,
    snack: up('snack_shack') ? plus(D.snack_shack * dear, 'snack') * sells(S, cfg, 'cook') * (S.event === 'heat' ? cfg.events.heat.snack : 1) : 0,
    bar: up('bar') ? plus(D.bar * dear, 'bar') * sells(S, cfg, 'cook') : 0,
    halfway: up('halfway') ? eachSpends(S, cfg, 'halfway') * (S.event === 'heat' ? cfg.events.heat.snack : 1) : 0,
    fed: D.fed * stepsUp(S, cfg, 'food'),
    /* the greens: the greenskeeper's cut, how many a dawn and how long each takes, the mending by day, and what the wear is times */
    gkCut: F.cut, gkGreens: F.greens, gkS: Math.min(5, (sh.dawnS - 4) / (F.greens + 1)), mend: F.mend, mendS: F.mendS, soft: F.soft,
    /* what an Expert adds to their job (config economy.training) */
    slowest: expert(S, cfg, 'starter') ? cfg.economy.training.slowest : 9, slack: expert(S, cfg, 'starter') ? cfg.economy.training.slack : sh.sheetSlack, bevMin: expert(S, cfg, 'driver') ? cfg.economy.training.bevMinS : cfg.economy.bevMinS,
    event: levelOf(S, cfg, 'pavilion') ? cfg.economy.late.pay + u.pavilion.pay * e('pavilion') : 0,
    sand: 0   // below
  };
  /* the holes' own steps: how much longer each takes, and how much of the course has its sand in play */
  let sand = 0; for (const ord of S.open) { const n = holeStep(S, cfg, ord); S.steps[ord] = n; S.slow[ord] = (S.slow0[ord] || 0) + (n ? cfg.economy.holeSteps.slow : 0); if (n > 1) sand++; }
  S.fx.sand = sand / S.open.length;
}
/* WHAT A GOLFER SPENDS at each building of Food and Practice, the day's own number and the card's: dearer with the chapter, more with
   whoever runs the place (config economy.food, economy.practice) */
export function eachSpends(S, cfg, id) {
  const e = cfg.economy, food = e.food[id] !== undefined, role = id === 'halfway' ? 'grill' : food ? 'cook' : 'range_hand', perk = SPENDS[id] ? crewSum(S, cfg)[SPENDS[id]] || 0 : 0;   // and whoever runs it brings their charm (config recruit.perks)
  return Math.max(0, (food ? e.food[id] : e.practice[id]) * e.tiers[S.tierDay].fee + perk) * sells(S, cfg, role);
}
const SPENDS = { snack_shack: 'snack', bar: 'bar', halfway: 'halfway', driving_range: 'range', putting_green: 'practice' };
/* how many of a place's steps stand */
export function stepsUp(S, cfg, pid) { let n = 0; for (const id of cfg.economy.places[pid].steps || []) if (S.pads[id] && S.pads[id].st === 'done') n++; return n; }
/* HOW THE COURSE LOOKS, 0 to 1 in a review: the gardens, the layouts, your own designs, decor, a tidy rough and a crew that knows
   grass. It can pass 1. A review stops there, but a good name does not (prestigeOf). `o` asks "what if", a level by its upgrade. */
export function lookNow(S, cfg, o) {
  const u = cfg.economy.upgrades, P = crewSum(S, cfg);
  return (P.design || 0) + cfg.stars.designNeutral + u.gardens.design * ((o && o.gardens ? o.gardens : levelOf(S, cfg, 'gardens')) - 1) + layoutDesign(S, cfg) + cfg.economy.obstacles.design * (S.tidy || 0) + decoLook(S, cfg);
}
/* PRESTIGE (config economy.prestige): what your name is worth, as a share more on a dear fee on a quiet day. */
export function prestigeOf(S, cfg, o) {
  const N = cfg.economy.prestige, u = cfg.economy.upgrades, lv = id => (o && o[id] ? o[id] : levelOf(S, cfg, id)) - 1;
  let holes = 0; for (const ord of S.open) holes += Math.max(0, lv('hole_' + ord)) / ((u['hole_' + ord].max || cfg.economy.upgradeMax) - 1);
  return Math.max(0, N.star * Math.max(0, S.stars0 - N.from) + N.look * (lookNow(S, cfg, o) - cfg.stars.designNeutral) + N.holes * holes / S.open.length + N.greens * (S.word - cfg.economy.turf.fine) + cfg.economy.signature.pres * (S.sig.own.length + (o && o.sig ? 1 : 0))
    + u.clubhouse.pres * lv('clubhouse') + u.lounge.pres * lv('lounge') + u.first_tee.pres * lv('first_tee'));
}
/* how quiet a day of `n` golfers over each green is: 1 up to `calm` of them, nothing left at `crowd` */
export const quietAt = (cfg, n) => { const N = cfg.economy.prestige; return clamp((N.crowd - n) / (N.crowd - N.calm), 0, 1); };
/* What the open holes' layouts add to the design part of a review. */
function layoutDesign(S, cfg) {
  let d = 0;
  for (const ord of S.open) {
    const k = S.layouts[ord]; if (k) d += cfg.economy.layouts[k].design;
    const own = S.designs && S.designs[ord] ? designDecode(S.designs[ord], cfg) : null; if (own) d += designFx(own, cfg).design;
  }
  return d;
}
/* THE TOURNAMENT GROUNDS (config championship.needs): the ones not built yet, and what a tournament day's gate is with
   the ones that are. Each one built adds `crowd` of the gate: more seats, more fans. */
export function groundsLeft(S, cfg) { return (cfg.championship.needs || []).filter(id => !S.pads[id] || S.pads[id].st !== 'done'); }
export function gateOf(S, cfg, base) {
  const C = cfg.championship, n = (C.needs || []).length - groundsLeft(S, cfg).length;
  return Math.round(base * (1 + (C.crowd || 0) * n));
}
/* WHAT A TOURNAMENT PAYS, and what it costs to book, against a usual day of `usual` (config tourney, championship): the day is paid by this
   and the card reads it, so the two cannot differ. `entry` is what the whole field pays between them, `gate` the crowd at a Tour Stop, `bonus`
   what the tour adds for a day to remember. `o` asks "what if": { tier } a chapter, { grounds } with every one of the grounds built. */
export function tourneyPay(S, cfg, champ, usual, o) {
  const T = champ ? cfg.championship : cfg.tourney, gate = champ ? T.gate : cfg.economy.tiers[(o && o.tier) || S.tier].gate || 0, full = { pads: {} };
  for (const id of cfg.championship.needs || []) full.pads[id] = { st: (o && o.grounds) || (S.pads[id] && S.pads[id].st !== 'open') ? 'done' : 'open' };   // one going up tonight is up by morning
  return { entry: Math.round(usual * T.entry * S.fx.field), gate: Math.round(gateOf(full, cfg, usual * gate) * S.fx.field), bonus: champ ? Math.round(usual * T.bonus) : 0, usual };
}
export function tourneyCost(cfg, usual) { const st = cfg.situations.step; return Math.max(st, Math.round(cfg.tourney.cost * usual / st) * st); }
/* WHEN ONE MAY BE BOOKED, and how many there have been, counting today's: the night has not written it down yet, and a second one was
   booked on the evening of the first (2026-12-24) */
const hosted = S => { const t = S.tourney, on = S.event === 'tourney'; return { n: (t.n | 0) + (on ? 1 : 0), last: on ? S.no : t.last | 0, bn: (t.bn | 0) + (S.champ ? 1 : 0), bl: S.champ ? S.no : t.bl | 0 }; };
/* WHAT A LEVEL ADDS, by name (config economy.looks): the thing the renderer draws when `id` reaches `level`. A level of 1,
   or an upgrade with nothing listed, adds nothing by name. */
export function lookOf(cfg, id, level) {
  const K = cfg.economy.looks, u = cfg.economy.upgrades[id];
  if (!K || !u || level < 2 || level > (u.max || cfg.economy.upgradeMax)) return '';
  const list = K[id] || (u.hole ? K.hole : null);
  return list ? list[level - 2] || '' : K.each[id] || '';
}
/* How each thing looks: -1 not built, else a tier that rises every cfg.economy.tierEvery levels. */
export function looksOf(S, cfg, out) {
  const every = cfg.economy.tierEvery;
  for (const id in cfg.economy.upgrades) { const l = levelOf(S, cfg, id); out[id] = l === 0 ? -1 : Math.floor((l - 1) / every); out[id + ':lv'] = l; }
  /* what grows without being bought: the buildings of a place built in steps, and the Starter's box (config economy.looks) */
  const K = cfg.economy.looks, grow = (id, l) => { out[id] = l === 0 ? -1 : Math.floor((l - 1) / every); out[id + ':lv'] = l; };
  for (const pid in cfg.economy.places) for (const id of cfg.economy.places[pid].steps || []) grow(id, S.pads[id].st === 'done' ? Math.min(cfg.economy.upgradeMax, 1 + K.step * stepsUp(S, cfg, pid)) : 0);
  grow('starter', K.starter[stepOf(S, cfg, 'starter')]);
  for (let n = 1; n <= 18; n++) out['hole_' + n] = out['hole_' + n + ':lv'] - 1;   // a hole's tier is its step
  for (let n = 1; n <= 18; n++) out['sig_' + n] = S.sig.own.includes(n) ? 2 : S.sig.ord === n ? 1 : 0;   // a signature hole, or one being made
  for (const id in cfg.economy.pads) if (cfg.economy.pads[id].kind === 'unlock') out[id + ':st'] = S.pads[id].st;
  for (const id in cfg.economy.staff) out['staff:' + id] = !!S.staff[id];
  return out;
}
/* THE GREEN FEE (config price). A club's `price` is a step off the usual fee: 0 is the usual one, below it cheaper,
   above it dearer. S.price is the step in force today (the usual one on a tournament day, whose field has paid its
   entry) and S.priceNext the one for tomorrow, which is the only thing a 'price' command changes: the tee sheet is
   booked before the day starts, so today's fee is fixed by the time anyone can see who came. */
export const priceIx = (cfg, v) => { const P = cfg.price; return Number.isInteger(v) && v >= -P.std && v < P.steps.length - P.std ? v : 0; };
export const priceOf = (cfg, v) => cfg.price.steps[cfg.price.std + priceIx(cfg, v)];
/* TOMORROW, AS IT WOULD BE IF THE NIGHT CAME NOW, for a card and never for a rule: the night and the morning are the sim's own (endShift, startShift),
   so what a card reads off it is what the day will do. What is left out is what nobody knows yet: tomorrow's event is not drawn, and a night you
   travel is read as one you stay. A tournament booked for tomorrow is left out too (`tourney` keeps it): its field pays by tourneyPay. `price` tries a fee, and
   `buy` a purchase made first (whatIf): the night runs with it, so what it does to the greens, the crowd and the prestige is all in there.
   Before the day's money is in, there is no tomorrow to read: a card then says today's numbers. */
export function tomorrowOf(S, ctx, course, o) {
  const cfg = ctx.cfg, c = endShift(Object.assign({}, o && o.buy ? whatIf(S, cfg, o.buy) : S, { travel: false }), ctx, course).course, calm = Object.assign({}, cfg, { events: Object.assign({}, cfg.events, { chance: 0 }) });
  if (!(o && o.tourney)) c.tourney = Object.assign({}, c.tourney, { next: 0, big: 0 });
  if (o && o.price !== undefined) c.price = o.price;
  return { S: startShift(c, calm, ctx.map, true), ctx: makeCtx(c, calm, ctx.map) };
}
/* the course with something changed and nothing else (`levels` by upgrade, `sig` a signature hole more, `tier` a chapter), its numbers worked out again as
   a purchase does (applyLevels), so the fee, the prestige and all that hangs on them move together */
export function whatIf(S, cfg, o) {
  const T = Object.assign({}, S, { feeBase: -1, levels: Object.assign({}, S.levels, o.levels), steps: S.steps.slice(), slow: Object.assign({}, S.slow), tgt: { tick: -1, v: [] }, groups: [] });
  if (o.sig) T.sig = Object.assign({}, S.sig, { own: S.sig.own.concat(o.sig) });
  if (o.tier) T.tier = T.tierDay = o.tier;
  applyLevels(T, cfg); T.groups = S.groups;
  return T;
}
/* every step as the page shows it: what a golfer would pay for the round tomorrow, and its crowd. After hours, with the course, each step is tomorrow
   itself at that fee (tomorrowOf); by day it is worked out from who wanted a time today, for the lesson that only asks which step is on */
export function priceList(S, ctx, course) {
  const cfg = ctx.cfg, P = cfg.price;
  if (course && S.phase === 'after') return P.steps.map((st, i) => {
    const step = i - P.std, m = tomorrowOf(S, ctx, course, { price: step }), T = m.S, fee = feeOf(T, m.ctx), want = wantedOf(T), name = st.grand * prestigeOf(T, cfg) * T.quiet;
    return { step, name: st.name, fee: Math.round(fee), book: st.book, spend: st.spend, groups: want - T.full, want, cap: T.sheet.cap, more: (fee - practiceFee(T, cfg)) * name / (st.fee + name), quiet: T.quiet, on: step === S.priceNext }; });
  const now = priceOf(cfg, S.price), base = (feeOf(S, ctx) - practiceFee(S, cfg)) / (now.fee + now.grand * prestigeOf(S, cfg) * S.quiet), name = prestigeOf(S, cfg);
  /* tomorrow's crowd at each step, from how many wanted a time today: a dear step on a quiet course is worth your name on top */
  const len = ctx.route.plan.length, booked = wantedOf(S) - S.full, each = booked ? feetOf(S, len) / booked : 0, want = wantedOf(S) / now.book;
  return P.steps.map((st, i) => { const n = Math.min(S.sheet.cap, want * st.book), quiet = quietAt(cfg, n * each), more = st.grand * name * quiet;
    return { step: i - P.std, name: st.name, fee: Math.round(base * (st.fee + more) + practiceFee(S, cfg) / now.spend * st.spend), book: st.book, spend: st.spend, groups: Math.round(n), want: Math.round(want * st.book), cap: S.sheet.cap, more: base * more, quiet, on: i - P.std === S.priceNext }; });
}
const practiceFee = (S, cfg) => (S.pg >= cfg.economy.practiceMinCondition ? S.fx.practice : 0);
/* The priced tee sheet. A dear day: some bookings never come (never a regular, the critic or a story's group), picked
   by each group's own number so the same seed cuts the same ones. A cheap day: more groups, from their own stream, so
   the usual sheet is the same sheet under them. */
function priceSheet(S, cfg) {
  /* the price moves how many WANT a time (the seated and the turned away alike). A dear day thins the turned away first,
     so a full sheet stays full until the fee really bites. A cheap day's extra groups take the free slots, and any
     past the last free slot are turned away too. */
  const k = priceOf(cfg, S.price).book, g = cfg.golfers, n = S.groups.length, want = n + S.full, T = S.sheet;
  if (k < 1) {
    const can = S.groups.filter(q => !q.reg && !q.critic).map(q => [mixSeed(S.seed, 2750159 + q.id) >>> 0, q]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
    let cut = Math.round(want * (1 - k)); const away = cut < S.full ? cut : S.full; S.full -= away; cut -= away;
    if (cut > can.length) cut = can.length;
    for (let i = 0; i < cut && n - i > 2; i++) { can[i][1].st = 'gone'; can[i][1].slot = -1; S.away++; }
  } else if (k > 1) {
    const more = Math.round(want * (k - 1)), keep = S.rng, odds = cfg.economy.tiers[S.tierDay].typeOdds || g.typeOdds, free = [];
    { const used = {}; for (const q of S.groups) used[q.slot] = 1; for (let j = 0; j < T.cap; j++) if (!used[j]) free.push(j); }
    S.rng = mixSeed(S.seed, 86028121);
    for (let i = 0; i < more; i++) {
      if (!free.length) { S.full++; continue; }
      const j = free.splice(Math.floor(rngNext(S) * free.length), 1)[0], q = addGroup(S, cfg, T.t0 + j * T.slot); q.slot = j;
      if (S.no <= g.gentleDays) { if (q.pace === 'verySlow') q.pace = 'slow'; } else { q.type = rngPick(S, odds); q.pm = g.types[q.type].patience; }
    }
    S.rng = keep;
  }
}
/* WORD OF THE GREENS: some groups with a time do not come, after greens that closed shaggy last night (S.word). Never a regular, the critic
   or a story's group, and picked by each group's own number, so the same seed loses the same ones. */
function shySheet(S, cfg) {
  const on = S.groups.filter(q => q.st === 'sched'), can = on.filter(q => !q.reg && !q.critic).map(q => [mixSeed(S.seed, 6700417 + q.id) >>> 0, q]).sort((a, b) => a[0] - b[0] || a[1].id - b[1].id);
  const cut = Math.min(can.length, on.length - 2, Math.round(on.length * shyOf(cfg, S.word)));
  for (let i = 0; i < cut; i++) { can[i][1].st = 'gone'; can[i][1].slot = -1; S.shy++; }
}
/* What one golfer pays for the round: each hole's fee at its level, the shop's share on top, and the cart. */
export function feeOf(S, ctx) {
  const cfg = ctx.cfg, u = cfg.economy.upgrades;
  /* CACHE: S.feeBase, the holes' own part of the fee (-1: work it out). It moves with S.levels (applyLevels clears it) and S.layouts
     (buy clears it). The plan, the chapter of the day and the Legacy stars are fixed for the day. */
  let f = S.feeBase;
  if (f < 0 || S.plain) {
    f = 0;
    for (const ord of ctx.route.plan) {
      const up = u['hole_' + ord], lay = S.layouts[ord] ? cfg.economy.layouts[S.layouts[ord]].fee : 0;
      f += cfg.economy.feePerHole * (1 + (up ? up.fee * extra(S, cfg, 'hole_' + ord) : 0)) * (1 + lay) * (S.sig.own.includes(ord) ? cfg.economy.signature.pays : 1);
    }
    if (S.shut) f *= 1 - cfg.economy.signature.off;   // every round costs less while a hole is closed
    f *= cfg.economy.tiers[S.tierDay].fee * (1 + S.legacy * cfg.clubs.legacyFee);   // a Legacy star for each club opened
    S.feeBase = f;
  }
  /* the cart, the snack and the range are paid where they are handed over, not here */
  return f * S.fx.feeAll + (S.pg >= cfg.economy.practiceMinCondition ? S.fx.practice : 0);
}

/* how long dawn lasts on a day: the first day's is a moment (config shift.day1) */
export const dawnOf = (cfg, no) => (no === 1 ? cfg.shift.day1.dawnS : cfg.shift.dawnS);
export function clockOf(S, cfg) {
  const sh = cfg.shift, r = sh.tick, dawn = (S.dawnS || sh.dawnS) * r, open = sh.openS * r;
  let h;
  if (S.tick < dawn) h = sh.clockOpen - 1 + S.tick / dawn;
  else h = sh.clockOpen + Math.min(1, (S.tick - dawn) / open) * (sh.clockClose - sh.clockOpen);
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 6) * 10;
  return hh + ':' + (mm < 10 ? '0' : '') + mm;
}

/* ---- one shift ---- */

/* A HINT FOR THE ENGINE, and nothing else: no value is changed by it. JavaScript engines keep whole numbers and decimals differently, and a
   field that has only ever held whole numbers changes the shape of its object the first day it holds a decimal. Everything compiled
   for the old shape is then thrown away in the middle of a day. So the first object of each kind has the fields that will one day hold a decimal
   given one, and its own number straight back. Once a kind: the shape is shared by every one made after it. */
const HINTED = {};
function decimals(kind, o, keys) { if (HINTED[kind] || !o) return; HINTED[kind] = true; for (const k of keys || Object.keys(o)) { const v = o[k]; if (typeof v === 'number') { o[k] = 0.5; o[k] = v; } } }

/* `lean` is a replay with nobody watching: the same day, without what is only for the eye (step, padsOf). `plain` turns every cache of
   the day off (stepNow, feeOf, and the walks' with makeCtx): the slow way, that the tests hold the quick one against. */
export function startShift(course, cfg, map, lean, plain) {
  map = landMap(map, course);
  const sh = cfg.shift, r = sh.tick, no = course.shiftsFiled + 1;
  const open = course.holes.filter(h => h.open).map(h => h.ord);
  const sig = sigOf(course.sig, cfg), shut = sig.ord && open.includes(sig.ord) ? sig.ord : 0;
  const S = {
    schema: cfg.schema, v: cfg.version, no, seed: mixSeed(course.seed, no), seed0: course.seed, rng: 0,
    tick: 0, phase: 'dawn', done: false, debug: false,
    tgt: { tick: -1, v: [undefined, undefined, undefined, undefined, undefined, undefined] }, cfg, tier: course.tier, tierDay: course.tier, layouts: Object.assign({}, course.layouts), designs: Object.assign({}, course.designs), slow: {}, slow0: {}, holes: null,
    cleared: (course.cleared || []).filter(id => (map.obstacles || []).some(o => o.id === id)), tidy: 0,
    brand: brandOf(course.brand, cfg), wardrobe: wardrobeOf(course.wardrobe, cfg), crew: crewOf(course.crew, cfg), pools: poolsOf(course.pools, cfg), posts: postsOf(course.posts, cfg), cx: null, miles: Array.isArray(course.miles) ? course.miles.slice() : [], records: recordsOf(course.records), members: course.members | 0, mods: { fee: 1, pat: 1, tip: 1, carts: 0 }, sit: null,
    deco: (course.deco || []).filter(d => Array.isArray(d) && cfg.decor.kinds[d[0]]).map(d => [d[0], +d[1], +d[2]]),
    cash: course.cash, cash0: course.cash, goal: 0, usual: 0, take: course.take > 0 ? course.take : 0, entry: 0,   // entry: what each golfer in a tournament's field pays. usual: what a plain day here brings, for what a decision pays and costs (payOf)
    stars: course.stars, stars0: course.stars, reviews: course.reviews.slice(),
    open, sig, shut, play: shut ? open.filter(o => o !== shut) : open, greens: {},   // play: the open holes a golfer can play today
    mow: {}, trod: {}, wore: {}, mended: {}, rough: [], gkN: 0, word: 0, shy: 0, away: 0,   // away: groups a dear fee kept home.
      // golfers over each green today, the points they took, the points mended; the greens left uncut at dawn
   
    player: { x: map.start.x, y: map.start.y, vx: 0, vy: 0, mode: 'walk', dir: -1, gx: 0, gy: 0, go: false, clear: true, still: false },
    cart: { x: map.cartPark.x, y: map.cartPark.y }, mower: { x: map.mowerPark.x, y: map.mowerPark.y },
    groups: [], queue: [], teeQ: {}, busy: {}, lastTee: [-1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9],
    pads: {}, plot: null, carts: course.unlocks.cart_barn === 'done', cartsOut: 0, cadOut: 0, quiet: 1, levels: Object.assign({}, course.levels), fx: null, padList: [], rising: null,
    staff: Object.assign({}, course.staff), auto: { checkin: 0, sendoff: 0, sendoff2: 0, keys: 0, snack: 0, range: 0, bev: 0, halfway: 0 }, gk: 0, gkAt: 0,
    pg: course.unlocks.putting_green === 'done' ? (course.pg || cfg.stars.greenStart) : -1, pgMow: 0, baskets: course.baskets, afterT: 0,
    land: course.land || 'home', gm: course.gm | 0, legacy: course.legacy | 0, hasAway: !!course.away, landNew: false, travel: false, price: 0, priceNext: priceIx(cfg, course.price),
    work: { id: null, t: 0 }, event: '', notes: [],
    tally: { revSum: 0, revN: 0, dues: 0, lessons: 0, events: 0, gate: 0, bonus: 0, rounds: 0, golfers: 0, fees: 0, refunds: 0, tips: 0, spent: 0, walkOffs: 0, roundS: 0, low: 0, stuck: 0, cutOff: 0, aces: 0, upgrades: 0, extras: 0, hires: 0, rode: 0, led: 0, rodeS: 0, rentals: 0, green0: 0, pupils: 0, duds: 0, gear: 0, came: 0 },
    log: [], pending: [], lean: !!lean && !plain, plain: !!plain, steps: [], feeBase: -1, near: -1, nextAt: 0, snackUp: false, rangeUp: false, bevUp: false, halfUp: false, idle: 255, busyBits: 0, next: 0, out: null, due: 0, waitN: 0, crewNew: true,
    /* set below, and named here so that every shift is an object of one shape from its first line: the engine throws away what it has compiled when a shape is new to it */
    taught: [0, 0], taughtBad: [0, 0],   // pupils at each place a lesson is given (TEACH), and how many of them it did not help
    dawnS: 0, paceK: 1, starts: 1, tee2: 0, rival: 0, tourney: null, champ: false, sheet: null, full: 0, regs: null, regDay: null, sits: null
  };
  S.rng = S.seed;
  S.dawnS = dawnOf(cfg, no);
  crewSet(S, cfg);
  S.holes = holesOf(map, S.layouts, S.designs, cfg);
  for (const h of S.holes) if (h.own && h.own.length) S.slow[h.ord] = S.slow0[h.ord] = designFx(h.own, cfg).slow;
  /* PACE: a round on the open holes takes at most roundS on the holes themselves, so a group that tees off by
     the last tee time is in by close however many holes the course has (the owner, 2026-11-30) */
  S.paceK = paceOf(S, cfg, map);
  { const p = roundPlan(S.open, false), st = startsOf(cfg, course.tier, p); S.starts = st.length; S.tee2 = st.length > 1 ? p[st[1]] : 0; }
  /* The day's event and each group's kind come from their own stream, so the tee sheet is the
     same sheet with or without them. */
  const ev = cfg.events, R2 = { rng: mixSeed(S.seed, 7919) };
  if (no >= ev.fromDay && rngNext(R2) < ev.chance) S.event = rngPick(R2, no >= cfg.rival.fromDay ? ev.oddsRival : ev.odds);
  S.rival = rivalStars(cfg, no, course.tier);
  /* a tournament booked for today is the day's event (the random draw above still runs, so its stream is unchanged) */
  S.tourney = Object.assign({ next: 0, n: 0, last: 0 }, course.tourney);
  if (S.tourney.next === no) S.event = 'tourney';
  S.champ = S.event === 'tourney' && S.tourney.big === no;   /* the Championship is a tournament day and more */
  for (const h of course.holes) if (h.open) { S.greens[h.ord] = S.event === 'rain' ? clamp(h.green - ev.rain.greens, floorOf(S, cfg, h.ord), 100) : no === 1 && h.green < sh.day1.green ? sh.day1.green : Math.max(h.green, floorOf(S, cfg, h.ord)); S.mow[h.ord] = 0; S.trod[h.ord] = 0; S.wore[h.ord] = 0; S.mended[h.ord] = 0; S.teeQ[h.ord] = []; S.busy[h.ord] = 0; }
  if (S.event === 'rain' && S.pg > 0) S.pg = clamp(S.pg - ev.rain.greens, 0, 100);
  for (const id in cfg.economy.pads) {
    const u = course.unlocks[id];
    S.pads[id] = { st: u || 'open', t: 0 };
    if (cfg.economy.pads[id].kind === 'hole' && u === 'clearing') S.plot = makePlot(S.holes, cfg.economy.pads[id].hole);
  }
  if (S.event !== 'tourney' && no >= cfg.price.fromDay) S.price = S.priceNext;
  S.tidy = tidyOf(S, map);
  /* how the greens closed last night, a green on average: what golfers heard about them (shySheet, prestigeOf). Nobody has heard a thing on a club's first day */
  if (course.days > 0) { const P = crewSum(S, cfg); let t = 0; for (const o of course.holes) if (o.open && o.ord !== shut) t += o.green; S.word = Math.min(100, t / S.play.length + cfg.stars.greenDecay * turfOf(S, cfg, k => P[k] || 0).soft); }
  else S.word = cfg.economy.turf.fine;
  applyLevels(S, cfg);
  S.padList = padsOf(S, cfg, map, false);
  /* The tee sheet: bookings scale with the star rating, and with the clubhouse. */
  const g = cfg.golfers;
  const n = Math.max(2, Math.round(g.groupsDay1 * (1 + g.bookingsPerStar * (course.stars - cfg.stars.start))
    * (1 + cfg.economy.upgrades.parking.bookings * extra(S, cfg, 'parking')) * (1 + (expert(S, cfg, 'clerk') ? cfg.economy.training.phone : 0)) * (S.event === 'outing' ? 1 + ev.outing.bookings : 1) * (1 + cfg.economy.tiers[S.tierDay].bookings)
    * rivalPull(cfg, course.stars, S.rival) * (S.event === 'sale' ? 1 - ev.sale.bookings : 1) * (S.champ ? cfg.championship.groups : S.event === 'tourney' ? cfg.tourney.groups : 1)));
  /* THE TEE SHEET IS TEE TIMES (the owner, 2026-12-11: "My groups are getting backed up on the first tee every time").
     A tee sends a group every `teeGap`, so the sheet is a row of slots that far apart with a little slack
     (shift.sheetSlack), shared between the starting tees, from the first tee time to the last. A booking takes a slot.
     Bookings past the last slot never come: the sheet is full (S.full counts them). Before this the sheet booked a
     group every 5 to 9 seconds onto a tee that sent one every 15, so a queue built on tee 1 however well it was run.
     CARTS OPEN TEE TIMES (2026-12-22): the fleet decides how close together the slots are (sheetPlan). */
  { const plan = sheetPlan(cfg, S.fx.teeGap, S.starts || 1, S.fx.fleet, S.fx.pace, S.event === 'tourney', S.fx.slack, S.fx.caddies), slot = plan.slot, cap = plan.cap, t0 = Math.round((S.dawnS + sh.firstTeeS) * r), m = n < cap ? n : cap;
    S.sheet = { slot, t0, cap, k: plan.k }; S.full = n - m;
    for (let i = 0; i < m; i++) { const j = m > 1 ? Math.round(i * (cap - 1) / (m - 1)) : 0, q = addGroup(S, cfg, t0 + j * slot + Math.round((rngNext(S) - 0.5) * 0.1 * slot)); q.slot = j; } }
  if (no === 1 && S.groups.length) { S.groups[0].arrive = 1; S.groups[0].adv = 1; }   // day one: the first group is walking in as you arrive
  if (no <= g.gentleDays) for (const q of S.groups) if (q.pace === 'verySlow') q.pace = 'slow';
  const odds = cfg.economy.tiers[S.tierDay].typeOdds || g.typeOdds;
  if (no > g.gentleDays) for (const q of S.groups) { q.type = rngPick(R2, odds); q.pm = g.types[q.type].patience; }
  if (S.event === 'critic') S.groups[Math.floor(rngNext(R2) * S.groups.length)].critic = true;
  regularsDay(S, cfg, course, no);
  situationDay(S, cfg, course, no);
  if (S.price) priceSheet(S, cfg);
  if (S.event !== 'tourney') shySheet(S, cfg);   // a tournament's field has paid its entry
  /* the field: every group a foursome, the extra golfers from their own stream */
  if (S.event === 'tourney') { const R4 = { rng: mixSeed(S.seed, 15485863) }; for (const q of S.groups) while (q.size < 4) { q.size++; q.golfers.push(rngPick(R4, cfg.golfers.tierOdds)); } }
  /* EIGHTEEN OR NINE: with all eighteen open, each group plays 18 at its kind's `full` share, else one nine (its own stream).
     A tournament's field plays the whole course. */
  const plen = roundPlan(open, false).length;
  if (plen === 18 && S.event !== 'tourney') { const R6 = { rng: mixSeed(S.seed, 49979687) }; for (const q of S.groups) q.n = rngNext(R6) < cfg.golfers.types[q.type].full ? 18 : 9; }
  /* A QUIET COURSE IS WORTH MORE at a dear fee: how many golfers each green will see is known once the sheet is booked */
  if (S.price > 0) { S.quiet = quietAt(cfg, feetOf(S, plen)); applyLevels(S, cfg); }
  /* MEMBERS pay their dues as the gates open, played or not */
  if (S.members > 0) { const d = S.members * duesOf(S, cfg); S.cash += d; S.tally.dues = d; }
  /* THE PAVILION hosts a private event every `every` days, paid as the gates open */
  if (S.fx.event > 0 && no % cfg.economy.late.every === 0) { S.cash += S.fx.event; S.tally.events = S.fx.event; }
  let booked = 0;
  if (!(course.take > 0) || no <= cfg.economy.goal.week.length) { for (const q of S.groups) if (q.st === 'sched') booked += q.size * (q.n ? q.n / plen : 1); booked *= feeOf(S, { cfg, route: { plan: roundPlan(open, false) } }); }
  S.goal = goalFor(cfg, course.take | 0, S.records.streak, booked, goalKind(S), S.shut ? cfg.economy.signature.off : 0, S.land === 'home' ? no : 0);
  S.usual = Math.round(course.take > 0 ? course.take * (S.shut ? 1 - cfg.economy.signature.off : 1) : booked);   // a club with no usual day yet has the fees it has booked, as its goal does
  /* A TOURNAMENT DAY: the field's entry fees, shared between its golfers, and a Tour Stop's crowd at the gates */
  if (S.event === 'tourney') { const pay = tourneyPay(S, cfg, S.champ, S.usual); let n = 0; for (const q of S.groups) if (q.st === 'sched') n += q.size; S.entry = pay.entry / Math.max(1, n); S.cash += pay.gate; S.tally.gate = pay.gate; }
  decimals('fx', S.fx); decimals('auto', S.auto); decimals('mods', S.mods); decimals('work', S.work); decimals('sheet', S.sheet, ['k']); decimals('player', S.player, ['x', 'y', 'vx', 'vy', 'gx', 'gy']);
  decimals('shift', S, ['cash', 'stars', 'stars0', 'rival', 'gk', 'pg', 'pgMow', 'paceK', 'quiet', 'word', 'feeBase']); decimals('tally', S.tally, ['spent', 'refunds', 'revSum', 'roundS', 'rodeS', 'green0']);
  decimals('group', S.groups[0], ['pm', 'x', 'y', 'wc', 'wt', 'wo', 'wk', 'ws']); for (const role in S.cx) { decimals('crew', S.cx[role]); break; }
  return S;
}
/* A SHORT HOLE SAVES ITS TIME (2026-12-22: the card said "Plays fast" and the round got slower, because the squeeze to
   roundS handed a Short hole's seconds to every other hole). The squeeze is worked out from the holes on their Classic
   layouts, or as built when that is longer, so a Short hole's seconds are saved and a Signature still fits. */
function paceOf(S, cfg, map) {
  const g = cfg.golfers, n = S.open.length, capS = g.roundS + (g.roundS18 - g.roundS) * (n > 9 ? (n - 9) / 9 : 0); let built = 0, usual = 0;
  for (const h of S.holes) if (S.open.includes(h.ord)) { const all = map.layouts && map.layouts[h.ord]; built += g.holeS[h.par]; usual += g.holeS[all ? all.classic.par : h.par]; }
  const parS = built > usual ? built : usual;
  return parS > capS ? capS / parS : 1;
}
function addGroup(S, cfg, arrive) {
  const g = cfg.golfers; arrive |= 0;   // a tick already: this only keeps it a whole number to the engine too (decimals)
  let rr = rngNext(S), size = 1;
  for (let i = 0; i < g.sizeOdds.length; i++) { size = i + 1; rr -= g.sizeOdds[i]; if (rr < 0) break; }
  const golfers = [];
  for (let i = 0; i < size; i++) golfers.push(rngPick(S, g.tierOdds));
  const grp = { id: S.groups.length + 1, size, golfers, pace: rngPick(S, g.paceOdds), look: Math.floor(rngNext(S) * 1000),
    type: 'regular', pm: 1, critic: false, mk: 0, ms: 0, mh: 0,
    st: 'sched', arrive, x: 0, y: 0, path: [], pi: 0, hi: 0, ord: 0, sent: false, paid: 0,
    s: 0, bev: -1, wc: 0, wt: 0, wo: 0, wk: 0, ws: 0, wh: 0, t0: 0, t1: 0, shots: null, scores: [], tot: null, check: 0, adv: arrive, si: 0, n: 0, wake: 0, hold: 0, cart: false, nc: 0, cad: false, slot: -1, reg: null,
    pp: 0, pb: 0, sp: 0, sb: 0, gear: 0 };   // the golfers of it who had a putting or a swing lesson, whom it did not help (bits), and what it bought in the shop
  S.groups.push(grp); S.due = 0;   // a replay looks at the whole sheet again (step)
  return grp;
}
function makePlot(holes, ord) {
  const h = holes.find(x => x.ord === ord), pts = [];
  for (let i = 1; i < h.line.length; i++) {
    const a = h.line[i - 1], b = h.line[i], l = dist(a.x, a.y, b.x, b.y), n = Math.max(1, Math.round(l / 6));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) pts.push({ x: a.x + (b.x - a.x) * k / n, y: a.y + (b.y - a.y) * k / n, done: false });
  }
  return { ord, pts, left: pts.length };
}

/* The only way a player changes anything: a command, stamped with its tick. */
export function command(S, type, a, b) {
  const c = b !== undefined ? [S.tick, type, a, b] : a !== undefined ? [S.tick, type, a] : [S.tick, type];
  S.log.push(c); S.pending.push(c);
}
function applyCommand(S, c, ctx) {
  const p = S.player, t = c[1];
  if (t === 'dir') { const h = c[2] | 0; p.dir = h >= 0 && h < 16 ? h : -1; p.go = false; }
  else if (t === 'goto') {
    const b = ctx.map.bounds, x = +c[2], y = +c[3];
    if (x === x && y === y) { p.gx = clamp(x, b.x0, b.x1); p.gy = clamp(y, b.y0, b.y1); p.go = true; p.dir = -1; }
  }
  else if (t === 'exit') { if (p.mode !== 'walk') { p.mode = 'walk'; p.clear = false; p.vx = 0; p.vy = 0; p.x += 1.8; p.go = false; p.dir = -1; } }
  else if (t === 'buy') buy(S, ctx, String(c[2]), String(c[3]));
  else if (t === 'end') { if (S.phase === 'after') S.done = true; }
  else if (t === 'design') design(S, ctx, c[2] | 0, String(c[3]));
  else if (t === 'deco') deco(S, ctx, String(c[2]), String(c[3]));
  else if (t === 'brand') brand(S, ctx, String(c[2]), String(c[3]));
  else if (t === 'wear') wear(S, ctx, String(c[2]), String(c[3]));
  else if (t === 'shape') { /* bending a hole was retired on 2026-12-22: a day filed before it still replays, and this one thing does nothing */ }
  else if (t === 'choose') choose(S, ctx, c[2] | 0);
  else if (t === 'undeco') undeco(S, ctx, c[2] | 0);
  else if (t === 'price') { if (S.no + 1 >= ctx.cfg.price.fromDay) S.priceNext = priceIx(ctx.cfg, c[2] | 0); }   // tomorrow's green fee
  else if (t === 'travel') { if (S.hasAway || S.landNew) S.travel = !!(c[2] | 0); }   // tomorrow starts at the other club
  else if (t === 'cash') { S.debug = true; S.cash += clamp(c[2] | 0, 0, 100000); }
  else if (t === 'spawn') { S.debug = true; addGroup(S, ctx.cfg, S.tick + 1); }
}

const TMP = { x: 0, y: 0 };

/* ONE TICK. Each part is a function of its own on purpose: an engine compiles a function whole and throws the whole of it away the first
   time a day does something new in it, so the parts that run every tick are kept apart from the ones that rarely do. */
export function step(S, ctx) {
  if (S.done) return;
  const sh = ctx.cfg.shift, r = sh.tick, dt = 1 / r;
  if (!S.lean || S.tick >= S.next) {   // a replay knows when the next command comes, and does not ask before then
    while (S.pending.length && S.pending[0][0] <= S.tick) applyCommand(S, S.pending.shift(), ctx);
    S.next = S.pending.length ? S.pending[0][0] : 1e9;
  }
  const dawnEnd = S.dawnS * r, openEnd = dawnEnd + sh.openS * r;
  if ((S.phase === 'dawn' && S.tick >= dawnEnd) || (S.phase === 'open' && S.tick >= openEnd)) turn(S, ctx, openEnd);

  movePlayer(S, ctx, dt);
  work(S, ctx, dt);
  hires(S, ctx, dt);
  let active = 0;
  if (S.phase === 'after') { S.idle = 0; if (S.lean) found(S, null, null, null); }   // after hours nobody is on the course, and the player may walk it for minutes
  else active = S.lean ? napGroups(S, ctx, dt) : allGroups(S, ctx, dt);
  if (S.rising) rise(S, ctx, dt);
  S.tick++;
  if (S.phase === 'closing') closing(S, ctx, active, openEnd + sh.closeMaxS * r);
  else if (S.phase === 'after') {
    /* AFTER HOURS. Nobody on the course and no clock the player can see: walk the property and
       spend. It ends on the player's word ('end'), or at afterMaxS so a shift is never endless. */
    if (S.tick >= S.afterT + sh.afterMaxS * r) S.done = true;
  }
}
/* the gates open, and close */
function turn(S, ctx, openEnd) {
  if (S.phase === 'dawn') { S.phase = 'open'; S.tally.green0 = greensNow(S).mean; if (S.staff.greenskeeper) for (const o of S.play) if (S.greens[o] < S.fx.gkCut) S.rough.push(o); }
  if (S.phase === 'open' && S.tick >= openEnd) { S.phase = 'closing'; if (S.sit && S.sit.pick < 0) choose(S, ctx, 0, true); }   // an open situation takes its first choice at close
}
/* THE GROUPS' TICK, in the order of the sheet. Says how many are still to finish. `idle` is what the hires and the player's ring can skip
   next tick (stationBits): whether anybody ended this one waiting for keys, for the snack shack, to be sent off, or on a tee out on the
   course. Only updateGroup puts a group in one of those. */
function allGroups(S, ctx, dt) {
  const all = S.groups, dog = ctx.cfg.shift.watchdogS * ctx.cfg.shift.tick, tick = S.tick; let active = 0, idle = 0;
  for (let i = 0, n = all.length; i < n; i++) {
    const g = all[i];
    if (g.st === 'gone') continue;
    active++;
    if (g.st === 'sched') { if (tick >= g.arrive) arriveGroup(S, g, ctx); continue; }
    updateGroup(S, g, ctx, dt);
    const st = g.st;
    if (st === 'teeWait') { if (g.hi === 0) { if (!g.sent) idle |= 6; } else if (g.wo >= S.fx.bevMin && g.bev !== g.hi) idle |= BITS.bev; }
    else if (st === 'keys') idle |= BITS.keys; else if (st === 'snack') idle |= BITS.snack; else if (st === 'halfway') idle |= BITS.halfway; else if (st === 'gone') continue;
    if (tick - g.adv > dog) moveOn(S, g, ctx);
  }
  S.idle = idle;
  return active;
}
/* The watchdog. Nothing legitimate waits this long, so this is a bug
   somewhere else, and the group is sent home rather than left standing. */
function moveOn(S, g, ctx) { S.tally.stuck++; release(S, g); leave(S, g, ctx, false); }
/* THE SAME TICK IN A REPLAY (lean), which walks only the groups out on the property, in the same order. The list is made again on each
   tick that somebody is due at the gate, so everyone else, still to come or long gone, costs nothing. And it leaves a group alone while
   nothing can happen to it: along a hole until it holes out (teeOff), and down a walk, whose steps are all taken at once (setOff, hurry).
   One that waits on a tee only counts the wait (doze). */
function napGroups(S, ctx, dt) {
  const tick = S.tick;
  if (!S.out || tick >= S.due) whoIsOut(S);
  const out = S.out, dog = ctx.cfg.shift.watchdogS * ctx.cfg.shift.tick;
  let idle = 0, dry = null, atKeys = null, atSnack = null, atHalf = null, soon = 1e9;   // soon: the first tick a group is sure to need (coast)
  for (let i = 0, n = out.length; i < n; i++) {
    const g = out[i], wake = g.wake;
    if (tick < wake) {
      const hold = g.hold;
      if (wake < soon) soon = wake;
      if (hold === 1 || hold === 4) { g.wo += dt; if (hold === 4) { idle |= 64; if (!dry || g.wo > dry.wo) dry = g; } }
      else if (hold > 1) { g.wt += dt; if (hold === 3) idle |= 6; }
      continue;
    }
    if (g.st === 'sched') { arriveGroup(S, g, ctx); continue; }
    updateGroup(S, g, ctx, dt);
    const st = g.st;
    if (st === 'teeWait') { if (g.hi === 0) { if (!g.sent) idle |= 6; } else if (g.wo >= S.fx.bevMin && g.bev !== g.hi) { idle |= 64; if (!dry || g.wo > dry.wo) dry = g; } }
    else if (st === 'keys') { idle |= 8; if (!atKeys) atKeys = g; } else if (st === 'snack') { idle |= 16; if (!atSnack) atSnack = g; } else if (st === 'halfway') { idle |= 128; if (!atHalf) atHalf = g; }
    else if (st === 'gone') { S.out = null; continue; }   // off the property: the list is made again without them
    if (g.wake > tick) { if (g.wake < soon) soon = g.wake; } else if (st !== 'toQueue' && st !== 'queue' && st !== 'toKeys' && st !== 'keys' && st !== 'snack' && st !== 'halfway') soon = tick;
    if (tick - g.adv > dog) moveOn(S, g, ctx);
  }
  S.idle = idle; S.nextAt = soon;
  found(S, dry, atKeys, atSnack, atHalf);
  return out.length + S.waitN;
}
function whoIsOut(S) {
  S.out = []; S.due = 1e9; S.waitN = 0;
  for (const g of S.groups) { if (g.st === 'sched' && S.tick < g.arrive) { S.waitN++; if (g.arrive < S.due) S.due = g.arrive; } else if (g.st !== 'gone') S.out.push(g); }
}
/* what scan would find next tick, found on the way */
function found(S, dry, keys, snack, half) { const t = S.tgt; t.tick = S.tick + 1; t.v[0] = dry; t.v[1] = half; t.v[2] = keys; t.v[3] = snack; t.v[4] = t.v[5] = undefined; }
/* what is going up, and only that (padsOf keeps the list) */
function rise(S, ctx, dt) {
  const cfg = ctx.cfg;
  for (let u = 0, up = S.rising; u < up.length; u++) {
    const id = up[u].id, pad = up[u].pad;
    if (pad.st === 'building') {
      pad.t -= dt;
      if (pad.t <= 0) { pad.st = 'done'; pad.t = 0; if (id === 'cart_barn') S.carts = true; if (id === 'putting_green') S.pg = cfg.stars.greenStart; { const r = comesWith(cfg, id); if (r && fill(S, cfg, r)) { S.tally.came++; crewSet(S, cfg); if (ctx.fx) ctx.fx('came', ctx.map.pads[id].x, ctx.map.pads[id].y, r); } } applyLevels(S, cfg); S.padList = padsOf(S, cfg, ctx.map, false); if (ctx.fx) ctx.fx('built', ctx.map.pads[id].x, ctx.map.pads[id].y, id); }
    }
  }
}
function closing(S, ctx, active, last) {
  /* the last group is in: the day's numbers are final, and after hours begins */
  if (active > 0 && S.tick >= last) { for (const g of S.groups) if (g.st !== 'gone') { S.tally.cutOff++; giveBack(S, g); g.st = 'gone'; } active = 0; }
  if (active === 0) {
    /* a day that met its goal is won, and a won day pays a bonus */
    const t = S.tally;
    if (t.fees - t.refunds + t.tips + t.extras >= S.goal) { t.bonus = Math.round(S.goal * ctx.cfg.economy.goalBonus); S.cash += t.bonus; }
    S.phase = 'after'; S.afterT = S.tick; if (ctx.fx) ctx.fx('closed', S.player.x, S.player.y, 0);
  }
}

function movePlayer(S, ctx, dt) {
  const p = S.player, sh = ctx.cfg.shift, map = ctx.map;
  if (p.still) { if (!p.go && p.dir < 0) return; p.still = false; S.near = -1; }   // a replay: standing where you stood, nothing here can change
  const speed = p.mode === 'cart' ? S.fx.cart : p.mode === 'mower' ? S.fx.mower : S.fx.walk;
  let wx = 0, wy = 0; const racks = racksOut(S, map);
  if (p.go) {
    if (racks) { TMP.x = p.gx; TMP.y = p.gy; pushOut(TMP, racks, 0.8); p.gx = TMP.x; p.gy = TMP.y; }   // a tap on a rack goes to the near side of it
    const d = dist(p.x, p.y, p.gx, p.gy);
    if (d < 0.5) p.go = false;
    else {
      /* Tap to travel walks straight, and round a building by its nearest corner. */
      let tx = p.gx, ty = p.gy;
      if (around(p, tx, ty, map.clubhouse, TMP) || around(p, tx, ty, map.shed, TMP) || (racks && around(p, tx, ty, racks, TMP))) { tx = TMP.x; ty = TMP.y; }
      const dd = dist(p.x, p.y, tx, ty) || 1;
      wx = (tx - p.x) / dd * speed; wy = (ty - p.y) / dd * speed;
      if (tx === p.gx && ty === p.gy && d < speed * dt) { wx = (p.gx - p.x) / dt; wy = (p.gy - p.y) / dt; }
    }
  } else if (p.dir >= 0) { wx = HEADINGS[p.dir][0] * speed; wy = HEADINGS[p.dir][1] * speed; }
  const k = p.mode === 'cart' ? sh.cartDrift : p.mode === 'mower' ? sh.mowerDrift : 1;
  p.vx += (wx - p.vx) * k; p.vy += (wy - p.vy) * k;
  if (p.vx * p.vx + p.vy * p.vy < 0.0004) { p.vx = 0; p.vy = 0; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  pushOut(p, map.clubhouse); pushOut(p, map.shed); if (racks) pushOut(p, racks, 0.76);
  p.x = clamp(p.x, map.bounds.x0, map.bounds.x1); p.y = clamp(p.y, map.bounds.y0, map.bounds.y1);
  if (p.mode === 'cart') { S.cart.x = p.x; S.cart.y = p.y; }
  else if (p.mode === 'mower') { S.mower.x = p.x; S.mower.y = p.y; }
  else {
    const ax = p.x - S.cart.x, bx = p.x - S.mower.x, near = !p.clear || ax < sh.enterR && ax > -sh.enterR || bx < sh.enterR && bx > -sh.enterR;   // most of a day you are nowhere near either
    const dc = near ? dist(p.x, p.y, S.cart.x, S.cart.y) : 1e9, dm = near ? dist(p.x, p.y, S.mower.x, S.mower.y) : 1e9;
    if (!p.clear) { if (dc > sh.leaveR && dm > sh.leaveR) p.clear = true; }
    else if (dc < sh.enterR) { p.mode = 'cart'; p.x = S.cart.x; p.y = S.cart.y; p.go = false; if (ctx.fx) ctx.fx('ride', p.x, p.y, 'cart'); }
    else if (dm < sh.enterR) { p.mode = 'mower'; p.x = S.mower.x; p.y = S.mower.y; p.go = false; if (ctx.fx) ctx.fx('ride', p.x, p.y, 'mower'); }
    else if (S.lean && !p.go && p.dir < 0 && p.vx === 0 && p.vy === 0) p.still = true;
  }
  if (p.mode === 'mower') mowing(S, ctx, dt);
}
/* Mowing: the mower on a green restores it after enough contact. */
function mowing(S, ctx, dt) {
  const p = S.player, map = ctx.map, R = map.draw.greenR;
  for (let i = 0; i < S.play.length; i++) {
    const ord = S.play[i], gr = ctx.route.holes[ord].green;
    if (S.greens[ord] < 100 && dist(p.x, p.y, gr.x, gr.y) <= R) {
      S.mow[ord] += dt;
      if (S.mow[ord] >= S.fx.mow) { S.greens[ord] = 100; S.mow[ord] = 0; if (ctx.fx) ctx.fx('mown', gr.x, gr.y, ord); }
    }
  }
  if (S.pg >= 0 && S.pg < 100 && dist(p.x, p.y, map.puttingGreen.x, map.puttingGreen.y) <= map.puttingGreen.r) {
    S.pgMow += dt;
    if (S.pgMow >= S.fx.mow) { S.pg = 100; S.pgMow = 0; if (ctx.fx) ctx.fx('mown', map.puttingGreen.x, map.puttingGreen.y, 0); }
  }
  if (S.plot && S.plot.left > 0) {
    for (const q of S.plot.pts) if (!q.done && dist(p.x, p.y, q.x, q.y) < 3) { q.done = true; S.plot.left--; }
    if (S.plot.left === 0) { for (const id in S.pads) if (S.pads[id].st === 'clearing') S.pads[id].st = 'building'; S.padList = padsOf(S, ctx.cfg, map, false); if (ctx.fx) ctx.fx('cleared', p.x, p.y, S.plot.ord); }
  }
}
/* Does the straight walk from (ax, ay) to (bx, by) cross the box, grown by m? */
function crosses(ax, ay, bx, by, box, m) {
  const x0 = box.x - box.w / 2 - m, x1 = box.x + box.w / 2 + m, y0 = box.y - box.d / 2 - m, y1 = box.y + box.d / 2 + m;
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  if (dx === 0) { if (ax <= x0 || ax >= x1) return false; }
  else { let a = (x0 - ax) / dx, b = (x1 - ax) / dx; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; }
  if (dy === 0) { if (ay <= y0 || ay >= y1) return false; }
  else { let a = (y0 - ay) / dy, b = (y1 - ay) / dy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; }
  return t0 < t1;
}
/* If the box is in the way, the corner to walk to first (into out). */
function around(p, gx, gy, box, out) {
  if (!crosses(p.x, p.y, gx, gy, box, 0.75)) return false;
  const m = 1.5, hw = box.w / 2 + m, hd = box.d / 2 + m;
  let best = 1e9, found = false;
  for (let i = 0; i < 4; i++) {
    const cx = box.x + (i & 1 ? hw : -hw), cy = box.y + (i & 2 ? hd : -hd);
    if (crosses(p.x, p.y, cx, cy, box, 0.75)) continue;
    const c = dist(p.x, p.y, cx, cy) + dist(cx, cy, gx, gy) + (crosses(cx, cy, gx, gy, box, 0.75) ? 1000 : 0);
    if (c < best) { best = c; out.x = cx; out.y = cy; found = true; }
  }
  return found;
}
function pushOut(p, box, room) {
  const m = room || 0.7, x0 = box.x - box.w / 2 - m, x1 = box.x + box.w / 2 + m, y0 = box.y - box.d / 2 - m, y1 = box.y + box.d / 2 + m;
  if (p.x <= x0 || p.x >= x1 || p.y <= y0 || p.y >= y1) return;
  const l = p.x - x0, rr = x1 - p.x, b = p.y - y0, t = y1 - p.y, mn = Math.min(l, rr, b, t);
  if (mn === l) p.x = x0; else if (mn === rr) p.x = x1; else if (mn === b) p.y = y0; else p.y = y1;
}

/* ---- stand-to-work rings ---- */

/* THE STATIONS. Each is a ring the player stands in to do the work, and each can be handed to a
   hire. A station exists once its place is built.
     checkin  the counter: check the group at the head of the queue in
     sendoff  tee 1: send the next group off
     keys     the cart barn: hand cart keys to the group waiting for them
     snack    the snack shack: serve the group waiting there
     range    the driving range: refill the ball baskets
     bev      the beverage cart: drinks for the group waiting longest on a tee out on the course
     halfway  the Halfway House, between two holes of the back nine: serve the group waiting there
   The drinks' one follows a group, so its ring is wherever that group is. */
const RINGS = ['checkin', 'sendoff', 'sendoff2', 'keys', 'snack', 'range', 'bev', 'halfway'], BITS = { checkin: 1, sendoff: 2, sendoff2: 4, keys: 8, snack: 16, range: 32, bev: 64, halfway: 128 };
/* WHICH STATIONS COULD HAVE WORK, as bits, without asking each one: a station left out has none for certain, and one that is in is
   then asked properly (ringCan). Seven stations were asked every tick of a day, and most of a day most of them are empty. */
function stationBits(S, ctx) {
  /* (`plain` asks every station that could be passed over. The counter and the range are always read here, as the tick stands when it is asked: that is the rule, not a shortcut) */
  let b = S.plain ? 222 : S.idle & 222;   // (255, "ask everybody again", also held the counter and the range: a basket taken in that same tick was seen a tick early)
  if (S.queue.length && S.groups[S.queue[0] - 1].st === 'queue') b |= 1;
  if (S.baskets < ctx.cfg.economy.rangeBaskets) b |= 32;
  return b;
}
/* The group out on the course most in need of drinks: waiting on a tee, longest, not served on this hole. */
function bevTarget(S) {
  let best = null;
  for (let i = 0; i < S.groups.length; i++) { const g = S.groups[i]; if (g.st === 'teeWait' && g.hi > 0 && g.bev !== g.hi && g.wo >= S.fx.bevMin && (!best || g.wo > best.wo)) best = g; }
  return best;
}
/* the second starting tee's ring: beside the 4th, or the 10th once all eighteen are open */
export const ring2 = (S, map) => (S.tee2 === 10 && map.teeRing10 ? map.teeRing10 : map.teeRing2);
function ringAt(S, map, id) {
  if (id === 'checkin') return map.counter;
  if (id === 'sendoff') return map.teeRing;
  if (id === 'sendoff2') return S.starts > 1 ? ring2(S, map) : null;
  if (id === 'keys') return S.carts ? map.keys.ring : null;
  if (id === 'snack') return upNow(S, 'snack_shack', S.snackUp) ? map.snack.ring : null;
  if (id === 'range') return upNow(S, 'driving_range', S.rangeUp) ? map.rangeRing : null;
  if (id === 'halfway') return upNow(S, 'halfway', S.halfUp) ? map.halfway.ring : null;
  return upNow(S, 'bev_cart', S.bevUp) ? target(S) : null;
}
/* The group that wants drinks, worked out once a tick: the player, every hire, the goal line and the page all
   ask, and each search walks every group. Nothing moves a group between those asks except a station's
   own work (ringDo), which clears this. Asking at the same tick from the same state gives the same answer,
   so the replay is unchanged. */
function target(S) {
  const t = S.tgt;
  if (t.tick !== S.tick || S.plain) fresh(S);
  if (t.v[0] === undefined) scan(S);
  return t.v[0];
}
/* the same cache holds the first group waiting at the keys, at the snack shack and at the Halfway House, and the next to send off each tee */
function fresh(S) { const t = S.tgt; t.tick = S.tick; for (let i = 0; i < 6; i++) t.v[i] = undefined; }
function waiting(S, st) {
  const t = S.tgt, k = st === 'keys' ? 2 : st === 'snack' ? 3 : 1;
  if (t.tick !== S.tick || S.plain) fresh(S);
  if (t.v[k] === undefined) scan(S);
  return t.v[k];
}
/* One walk over the groups for all four: the same answers as bevTarget and the first group in each state. */
function scan(S) {
  const t = S.tgt, min = S.fx.bevMin;
  let bev = null, keys = null, snack = null, half = null;
  for (let i = 0; i < S.groups.length; i++) {
    const g = S.groups[i], st = g.st;
    if (st === 'teeWait') {
      if (g.hi > 0 && g.bev !== g.hi && g.wo >= min && (!bev || g.wo > bev.wo)) bev = g;
    } else if (st === 'keys') { if (!keys) keys = g; } else if (st === 'snack') { if (!snack) snack = g; } else if (st === 'halfway') { if (!half) half = g; }
  }
  t.v[0] = bev; t.v[1] = half; t.v[2] = keys; t.v[3] = snack;
}
function ringCan(S, ctx, id) {
  if (id === 'checkin') { const h = S.queue.length ? S.groups[S.queue[0] - 1] : null; return !!h && h.st === 'queue'; }
  if (id === 'sendoff') return !!unsent(S, ctx, 0);
  if (id === 'sendoff2') return !!unsent(S, ctx, 1);
  if (id === 'keys') return !!waiting(S, 'keys');
  if (id === 'snack' || id === 'halfway') return !!waiting(S, id);
  if (id === 'bev') return !!ringAt(S, ctx.map, id);
  return S.baskets < ctx.cfg.economy.rangeBaskets;   // you can top the baskets up any time (a hire's own rule is in wants)
}
function ringSecs(S, cfg, id) { return id === 'checkin' ? S.fx.checkin : id === 'sendoff' || id === 'sendoff2' ? S.fx.sendoff : cfg.shift.rings[id]; }
function ringDo(S, ctx, id) {
  const map = ctx.map;
  S.tgt.tick = -1;
  if (id === 'checkin') checkIn(S, ctx);
  else if (id === 'sendoff' || id === 'sendoff2') { const k = id === 'sendoff' ? 0 : 1, g = unsent(S, ctx, k), at = k ? ring2(S, map) : map.teeRing; if (g) { g.sent = true; g.adv = S.tick; g.wake = 0; if (ctx.fx) ctx.fx('sent', at.x, at.y, g.id); } }
  else if (id === 'keys') { const g = waiting(S, 'keys'); if (g) { const pay = Math.round(g.size * S.fx.rental * kind(ctx, g).spend); g.cart = true; S.tally.rentals += pay; extra$(S, ctx, pay, map.keys.ring); toTee(S, g, ctx); } }
  else if (id === 'snack') { const g = waiting(S, 'snack'); if (g) { extra$(S, ctx, Math.round(g.size * S.fx.snack * kind(ctx, g).spend), map.snack.ring); toNext(S, g, ctx); } }
  else if (id === 'halfway') { const g = waiting(S, 'halfway'); if (g) { extra$(S, ctx, soldAt(S, ctx.cfg, g), map.halfway.ring); toNext(S, g, ctx); } }
  else if (id === 'range') { S.baskets = ctx.cfg.economy.rangeBaskets; if (ctx.fx) ctx.fx('filled', map.rangeRing.x, map.rangeRing.y, 0); }
  else {
    const g = bevTarget(S), eco = ctx.cfg.economy;
    if (g) { g.bev = g.hi; g.wake = 0; g.wo = g.wo > eco.bevCalmS ? g.wo - eco.bevCalmS : 0; extra$(S, ctx, Math.round(g.size * eco.bevSpend * S.fx.spend * kind(ctx, g).spend), g); }
  }
  S.tgt.tick = -1;   // and after: the work just done moved a group
}
/* what a group buys at the Halfway House, and what the groups nobody served there took away with them today: how many, and the dollars */
const soldAt = (S, cfg, g) => Math.round(g.size * S.fx.halfway * cfg.golfers.types[g.type].spend);
export function halfwayLost(S, cfg) { let n = 0, cash = 0; for (const g of S.groups) if (g.mh) { n++; cash += soldAt(S, cfg, g); } return { n, cash }; }
const kind = (ctx, g) => ctx.cfg.golfers.types[g.type];
function extra$(S, ctx, n, at) { if (n > 0) { S.cash += n; S.tally.extras += n; if (ctx.fx) ctx.fx('cash', at.x, at.y, n); } }

/* Every ring on the property and whether it has work right now, then every place's pad. */
export function stations(S, ctx, out, labels) {
  const map = ctx.map, sh = ctx.cfg.shift;
  out.length = 0;
  for (let i = 0; i < RINGS.length; i++) {
    const at = ringAt(S, map, RINGS[i]);
    if (at) out.push({ id: RINGS[i], x: at.x, y: at.y, r: sh.ringR, secs: ringSecs(S, ctx.cfg, RINGS[i]), can: ringCan(S, ctx, RINGS[i]) });
  }
  /* the pads change only when something is bought or built, so they are kept (padsOf) and only `can` is worked out here */
  const list = labels ? padsOf(S, ctx.cfg, map, true) : S.padList;
  for (let i = 0; i < list.length; i++) { const q = list[i]; q.can = S.cash >= q.cost; out.push(q); }
  return out;
}

/* ---- natural obstacles (the owner, 2026-11-30) ----
   Boulders, fallen trees, stumps and thick brush on the land (MAP.obstacles). One with `blocks` stands where something
   will be built, and must be cleared first. The rest are in the rough, and each one cleared lifts the design part of
   every review a little (CONFIG.economy.obstacles.design). Stand on one and pay: it is gone. Each costs its kind's
   price, that share more for every obstacle already cleared. */
function tidyOf(S, map) { let n = 0; for (const o of map.obstacles || []) if (!o.blocks && S.cleared.includes(o.id)) n++; return n; }
/* its pad is just in front of it (south, the camera's side), so you stand beside it, not in it */
export const obPad = o => ({ x: o.x, y: o.y - 2.8 });
function obstacleAt(S, ctx) { for (const o of ctx.map.obstacles || []) { const p = obPad(o); if (!S.cleared.includes(o.id) && obShown(S, ctx.cfg, o) && dist(S.player.x, S.player.y, p.x, p.y) <= ctx.cfg.shift.padR) return o; } return null; }
export function clearCost(S, cfg, o) { const k = cfg.economy.obstacles; return Math.round(k.kinds[o.kind].cost * (1 + k.growth * S.cleared.length) / 5) * 5; }
function blockerOf(S, ctx, padId) { for (const o of ctx.map.obstacles || []) if (o.blocks === padId && !S.cleared.includes(o.id)) return o; return null; }
function obstacleCard(S, ctx, pid) {
  const o = (ctx.map.obstacles || []).find(v => 'ob:' + v.id === pid);
  if (!o) return null;
  const k = ctx.cfg.economy.obstacles.kinds[o.kind], done = S.cleared.includes(o.id), cost = done ? 0 : clearCost(S, ctx.cfg, o);
  const at = obPad(o);
  return { id: pid, name: k.name, x: at.x, y: at.y, st: done ? 'done' : 'open', obstacle: true,
    items: [{ kind: 'clear', id: o.id, name: 'Clear the ' + k.name.toLowerCase(), cost, can: !done && S.cash >= cost, done, blocks: o.blocks || null }] };
}

/* ---- places: one pad each, and what its card offers ---- */

/* WHAT A CHAPTER OPENS, for its card and its first morning, read off the config: every place, building and upgrade that waits for it, the stages of an
   ad, the members, the tournament grounds' Championship, the signature holes, the second club. The holes come as one. `at` is the place to go and see */
export function opensAt(cfg, id) {
  const e = cfg.economy, out = [], holes = [], add = (name, at) => { if (!out.some(v => v.name === name)) out.push({ name, at: at || '' }); };
  const own = pl => pl.chapter === id || (pl.reveal && pl.reveal.tier === id), isHole = pl => pl.build && e.pads[pl.build].kind === 'hole';
  for (const pid in e.places) if (own(e.places[pid]) && isHole(e.places[pid])) { if (!holes.length) out.push({ name: '', at: pid }); holes.push(e.pads[e.places[pid].build].hole); }
  for (const pid in e.places) if (own(e.places[pid]) && !isHole(e.places[pid])) add(e.places[pid].name, pid);
  for (const pid in e.places) { const pl = e.places[pid];
    for (const k of pl.steps || []) if (!own(pl) && e.pads[k].chapter === id) add(e.pads[k].name, pid);
    for (const k of pl.ups || []) if (e.upgrades[k].tier === id) add(e.upgrades[k].name, pid); }
  if (holes.length) out.find(v => !v.name).name = holes.length > 1 ? 'Holes ' + holes[0] + ' to ' + holes[holes.length - 1] : 'Hole ' + holes[0];
  if (cfg.members.from === id) add('members');
  if (cfg.championship.tier === id) add(cfg.championship.name, 'clubhouse');
  if (e.signature.tier === id) add('signature holes');
  for (const m of cfg.recruit.methods) if (m.tier === id && e.tiers[id].after) add(m.name + ' ads');
  if (cfg.clubs.tier === id) add('a second club after a won season');
  return out;
}
/* What a place's card holds right now: something to build, things to level, someone to hire. */
export function placeCard(S, ctx, pid, noStaff) {   // noStaff: a pad's price never counts the staff, so padsOf leaves them out
  if (pid.startsWith('ob:')) return obstacleCard(S, ctx, pid);
  const cfg = ctx.cfg, eco = cfg.economy, pl = eco.places[pid], at = ctx.map.places[pid], items = [];
  if (!pl) return null;
  const first = buildOf(pl), pad = first ? eco.pads[first] : null;
  let st = first ? S.pads[first].st : 'done';
  /* a hole waits for the one before it to open */
  if (pl.chapter && tierRank(ctx.cfg, S.tierDay) < tierRank(ctx.cfg, pl.chapter)) return { id: pid, name: pl.name, x: at.x, y: at.y, st: 'locked', need: 'Go ' + eco.tiers[pl.chapter].name + ' first', items };
  if (pad && st === 'open' && pad.after && S.pads[pad.after].st !== 'done') return { id: pid, name: pl.name, x: at.x, y: at.y, st: 'locked', need: 'Open ' + eco.pads[pad.after].name + ' first', items };
  const block = pl.build && st === 'open' ? blockerOf(S, ctx, pl.build) : null;
  if (block) return { id: pid, name: pl.name, x: at.x, y: at.y, st: 'locked', need: 'Clear the ' + eco.obstacles.kinds[block.kind].name.toLowerCase() + ' first', items };
  const all = pad && pad.kind === 'hole' ? ctx.map.layouts[pad.hole] : null;
  /* a hole with layouts is bought in one of them; once open, it can be rebuilt to another after hours
     (the owner, 2026-11-30), which costs that layout's price and clears the hole's own design */
  const layoutItems = (kind, now) => {
    const k = cfg.shot.yardsPerUnit;
    for (const key in all) {
      if (key === now) continue;
      const l = all[key], cost = Math.round(pad.cost * eco.layouts[key].cost / 5) * 5, busy = S.sig.ord === pad.hole, late = kind === 'layout' && (S.phase !== 'after' || busy);
      let yards = 0;
      for (let i = 1; i < l.line.length; i++) yards += dist(l.line[i - 1].x, l.line[i - 1].y, l.line[i].x, l.line[i].y) * k;
      items.push({ kind, id: pl.build + ':' + key, name: eco.layouts[key].name + ' par ' + l.par, layout: key, hole: pad.hole, par: l.par, yards: Math.round(yards / 5) * 5,
        water: l.hazards.some(z => z.type === 'water'), cost, busy, locked: late, can: !late && S.cash >= cost, done: false });
    }
  };
  /* A PLACE BUILT IN STEPS: the next building it can put up, one at a time. One that waits for a chapter, or for the holes it feeds, says so */
  const next = pl.steps ? pl.steps.find(id => S.pads[id].st !== 'done') : null, rising = next && S.pads[next].st === 'building' ? next : null;
  if (next && !rising) { const b = eco.pads[next], need = b.chapter && tierRank(cfg, S.tierDay) < tierRank(cfg, b.chapter) ? 'Go ' + eco.tiers[b.chapter].name + ' first' : b.holes && S.open.length < b.holes ? 'Open all ' + b.holes + ' holes first' : '';
    items.push({ kind: 'build', id: next, name: b.name, cost: b.cost, step: pl.steps.indexOf(next) + 1, of: pl.steps.length, need, locked: !!need, can: !need && S.cash >= b.cost, done: false }); }
  if (all && st === 'open') layoutItems('build', null);
  else if (pl.build && st === 'open') items.push({ kind: 'build', id: pl.build, name: pad.name, cost: pad.cost, can: S.cash >= pad.cost, done: false });
  if (st === 'done') {
    if (all) layoutItems('layout', S.layouts[pad.hole] || 'classic');
    for (const id of pl.ups) {
      const up = eco.upgrades[id], top = up.max || eco.upgradeMax;
      if (up.tier && tierRank(cfg, S.tierDay) < tierRank(cfg, up.tier) && (S.levels[id] | 0) < 2) continue;   /* tour grade: not until its chapter */
      const l = levelOf(S, cfg, id), full = l >= top, cost = full ? 0 : upgradeCost(cfg, id, l);
      items.push({ kind: 'up', id, name: up.name, costs: !!up.costs, level: l, max: top, cost, can: !full && S.cash >= cost, done: full });
    }
    if (/^hole_/.test(pid)) { const it = sigItem(S, cfg, +pid.slice(5)); if (it) items.push(it); }
    if (!noStaff) for (const role of jobsOf(pl)) { if (!jobOpen(S, cfg, role)) continue;
      const h = eco.staff[role], has = !!S.staff[role], who = S.crew[role] || null, pool = S.pools[role], posted = S.posts[role], R = cfg.recruit;
      /* who holds the job, and their training (bought, up to their own potential) */
      if (has) {
        items.push({ kind: 'hire', id: role, name: who ? who.name + ' · ' + h.name : h.name, cost: 0, can: false, done: true, who });
        const l = stepOf(S, cfg, role), top = topOf(who, cfg), raw = !!(who && who.raw), full = !raw && l >= top, cost = trainCost(cfg, role, l, who);
        items.push({ kind: 'train', id: role, name: who ? who.name : h.name, level: raw ? 0 : l, max: top, raw, step: raw ? eco.training.raw.name : eco.training.steps[l - 1], next: full ? '' : eco.training.steps[raw ? 0 : l], cost: full ? 0 : cost, locked: false, can: !full && S.cash >= cost, done: full });
        /* MOVE OR LET GO (the owner, 2026-12-03): to any other job that is open on the course, swapping with whoever holds
           it; they keep their training. Or let them go, and the job is empty again. */
        for (const r2 in eco.staff) if (r2 !== role && jobOpen(S, cfg, r2)) items.push({ kind: 'move', id: role + ':' + r2, name: 'Move to ' + eco.staff[r2].name, cost: 0, can: true, done: false, role, to: r2, swap: !!S.staff[r2], choice: true });
        items.push({ kind: 'fire', id: role, name: 'Let ' + (who ? who.name : 'them') + ' go', cost: 0, can: true, done: false, role, choice: true });
      }
      /* RECRUITING: candidates waiting are hired (or sent home); else an ad is out; else post the job by a method */
      if (pool) {
        const low = pickOf(cfg, role, pool.c);
        pool.c.forEach((c, k) => items.push({ kind: 'cand', id: role + ':' + k, name: c.name, cost: c.fee, can: S.cash >= c.fee, done: false, who: c, role, job: h.name, replaces: has, choice: has || k !== low }));
        items.push({ kind: 'pass', id: role, name: 'Send them home', cost: 0, can: true, done: false, role, choice: true });
      } else if (posted) items.push({ kind: 'post', id: role + ':' + posted, name: 'Candidates for ' + h.name, cost: 0, can: false, done: true, role, waiting: true });
      else { let first = true; for (const m of R.methods) { if (tierRank(cfg, S.tierDay) < tierRank(cfg, m.tier)) continue;
        items.push({ kind: 'post', id: role + ':' + m.id, name: m.name, cost: m.cost, can: S.cash >= m.cost, done: false, role, job: h.name, n: m.n, replaces: has, choice: has || !first }); first = false; } }
    }
    if (pl.tier) {
      /* A SECOND CLUB: the land, once a Tour season is won, and a General Manager to run this one while you are away */
      { const C = cfg.clubs, own = S.hasAway || S.landNew;
        if (own || S.records.tour >= C.needTour) {
          if (!own) items.push({ kind: 'land', id: 'links', name: C.lands.links.buy, cost: C.landCost, can: S.cash >= C.landCost, done: false, choice: true });
          else items.push({ kind: 'land', id: 'links', name: C.lands[S.land === 'links' ? 'home' : 'links'].name, cost: 0, can: false, done: true, choice: true });
          const full = S.gm >= C.gm.max, cost = full ? 0 : gmCost(cfg, S.gm);
          if (own) items.push({ kind: 'gm', id: 'gm', name: 'General Manager', level: S.gm, max: C.gm.max, cost, can: !full && S.cash >= cost, done: full, share: gmShare(cfg, S.gm), next: full ? 0 : gmShare(cfg, S.gm + 1) });
        } }
      /* the next chapter: it needs the holes open and the stars, then the price */
      for (const id in eco.tiers) {
        const t = eco.tiers[id];
        if (t.after !== S.tier) continue;
        const ready = S.open.length >= t.holes && S.stars >= t.stars;
        items.push({ kind: 'tier', id, name: 'Go ' + t.name, cost: t.cost, holes: t.holes, stars: t.stars, have: S.open.length, locked: !ready, can: ready && S.cash >= t.cost, done: false });
      }
      if (S.tier !== S.tierDay) items.push({ kind: 'tier', id: S.tier, name: eco.tiers[S.tier].name + ' from tomorrow', cost: 0, can: false, done: true });
      /* THE CHAMPIONSHIP for tomorrow: from its chapter, once every `every` days, dearer each time */
      const tn = S.tourney, had = hosted(S), usual = usualNext(S, cfg), one = tn.next > S.no;   // with one booked, only that one is on the card
      { const C = cfg.championship;
        if ((!one || tn.big > S.no) && tierRank(cfg, S.tierDay) >= tierRank(cfg, C.tier)) {
          if (tn.big > S.no) items.push({ kind: 'champ', id: 'host', name: C.name + ' tomorrow', cost: 0, can: false, done: true, choice: true });
          else { const wait = had.bl ? had.bl + C.every - (S.no + 1) : 0, cost = champCost(cfg, had.bn, usual), needs = groundsLeft(S, cfg), shut = shutNext(S) ? S.sig.ord : 0;   /* the tour wants the grounds built first, and all eighteen */
            items.push({ kind: 'champ', id: 'host', name: 'Host ' + C.name, cost, wait: wait > 0 ? wait : 0, locked: wait > 0 || needs.length > 0 || shut > 0, shut, needs, pays: tourneyPay(S, cfg, true, usual, { grounds: true }) /* with the grounds it needs */, n: had.bn + 1, can: wait <= 0 && !shut && !needs.length && S.cash >= cost, done: false, choice: true }); } } }
      /* a tournament for tomorrow: from fromDay, once every `every` days */
      const T = cfg.tourney, name = tourneyName(cfg, had.n);
      if (one) { if (!(tn.big > S.no)) items.push({ kind: 'tourney', id: 'host', name: name + ' tomorrow', cost: 0, can: false, done: true }); }
      else { const wait = had.last ? had.last + T.every - (S.no + 1) : T.fromDay - (S.no + 1), cost = tourneyCost(cfg, usual); items.push({ kind: 'tourney', id: 'host', name: 'Host ' + the(name), cost, wait: wait > 0 ? wait : 0, shut: shutNext(S) ? S.sig.ord : 0, locked: wait > 0 || shutNext(S), pays: tourneyPay(S, cfg, false, usual), can: wait <= 0 && !shutNext(S) && S.cash >= cost, done: false }); }
    }
  }
  return { id: pid, name: pl.name, x: at.x, y: at.y, st, items, rising };
}
/* A SIGNATURE HOLE on its own hole's card: offered once the hole's steps are all built. One at a time, after hours, and never with a
   tournament booked for tomorrow: its field plays all the holes. `need` says what stands in the way (the page words `tourney` and `busy`). */
function sigItem(S, cfg, ord) {
  const G = cfg.economy.signature, id = 'hole_' + ord, own = S.sig.own.includes(ord), now = S.sig.ord === ord;
  if (!S.open.includes(ord) || holeStep(S, cfg, ord) < cfg.economy.upgrades[id].max - 1) return null;
  const it = { kind: 'sig', id, hole: ord, name: 'signature hole', title: sigName(cfg, S.seed0, S.land, ord, S.sig), n: S.sig.own.length, days: G.days, opens: 0, cost: 0, need: '', why: '', locked: false, can: false, done: own || now };
  if (now) it.opens = opensOn(S);
  if (it.done) return it;
  it.cost = sigCost(cfg, S.sig.own.length + (S.sig.ord ? 1 : 0));
  if (tierRank(cfg, S.tierDay) < tierRank(cfg, G.tier)) { it.why = 'tier'; it.need = 'Go ' + cfg.economy.tiers[G.tier].name + ' first'; }
  else if (S.sig.ord) { it.why = 'busy'; it.need = 'Hole ' + S.sig.ord + ' has the crew'; }
  else if (S.tourney.next > S.no) { it.why = 'tourney'; it.need = 'After the tournament'; }
  else if (S.phase !== 'after') { it.why = 'day'; it.need = 'After hours'; }
  it.locked = !!it.need; it.can = !it.need && S.cash >= it.cost;
  return it;
}
const isUp = (S, id) => !!S.pads[id] && S.pads[id].st === 'done', upNow = (S, id, kept) => (S.plain ? isUp(S, id) : kept);
/* Every place's pad as it stands now. `cost` is the cheapest thing left to buy there. */
function padsOf(S, cfg, map, labels) {
  const out = [], ctx = { cfg, map };
  S.near = -1;   // a ring may have come with it (ringOf)
  /* CACHE: the four places the stations ask about every tick. Every change to a pad ends in a call to padsOf (buy, movePlayer, step), and startShift makes the first */
  S.snackUp = isUp(S, 'snack_shack'); S.rangeUp = isUp(S, 'driving_range'); S.bevUp = isUp(S, 'bev_cart'); S.halfUp = isUp(S, 'halfway');
  S.rising = null; for (const id in S.pads) if (S.pads[id].st === 'building' && cfg.economy.pads[id].kind === 'unlock') { const up = { id, pad: S.pads[id] }; if (S.rising) S.rising.push(up); else S.rising = [up]; }   // every change to a pad comes through here
  if (S.lean) return out;   // the pads themselves are for the eye: a replay buys from the card (placeCard)
  for (const pid in cfg.economy.places) {
    if (!shown(S, cfg, pid)) continue;
    const card = placeCard(S, ctx, pid, true);
    let cost = Infinity;
    /* the pad's price is the cheapest thing to BUY there: a move, a goodbye, a job to assign and candidates to send home cost nothing and are not it */
    for (const it of card.items) if (!it.done && !it.need && it.cost < cost && !STAFFING[it.kind] && it.kind !== 'job') cost = it.cost;   // and the staff is run from the Staff section, never from a pad
    out.push({ id: 'place:' + pid, place: pid, x: card.x, y: card.y, r: cfg.shift.padR, pad: true, st: card.st, cost, can: false,
      label: !labels ? '' : card.st === 'open' ? 'Build ' + (card.items[0] && card.items[0].step ? card.items[0].name : card.name) + ' · ' + money(cost) : card.st === 'locked' ? card.name + ': ' + card.need.charAt(0).toLowerCase() + card.need.slice(1)
        : card.st === 'clearing' ? card.name + ': mow it clear' : card.st === 'building' ? card.name + (cfg.economy.pads[buildOf(cfg.economy.places[pid])].kind === 'hole' ? ': opens tomorrow' : ': building') : card.name });
  }
  for (const o of map.obstacles || []) {
    if (S.cleared.includes(o.id) || !obShown(S, cfg, o)) continue;
    const cost = clearCost(S, cfg, o), name = cfg.economy.obstacles.kinds[o.kind].name;
    const at = obPad(o);
    out.push({ id: 'place:ob:' + o.id, place: 'ob:' + o.id, x: at.x, y: at.y, r: cfg.shift.padR, pad: true, st: 'open', cost, can: false, label: labels ? 'Clear ' + name.toLowerCase() + ' · ' + money(cost) : '' });
  }
  return out;
}
/* THE STAGED REVEAL (config places `reveal`): is this place on the map yet? Anything already bought or built there
   keeps it shown. Worked out from the shift's own state, so the page and the server's replay agree. */
export function shown(S, cfg, pid) {
  const pl = cfg.economy.places[pid], r = pl && pl.reveal;
  if (!r) return true;
  for (const id of pl.steps || (pl.build ? [pl.build] : [])) if (S.pads[id] && S.pads[id].st !== 'open') return true;
  for (const id of pl.ups || []) if ((S.levels[id] | 0) > 1) return true;
  if (r.day && S.no < r.day) return false;
  if (r.built && (!S.pads[r.built] || S.pads[r.built].st !== 'done')) return false;
  if (r.tier && tierRank(cfg, S.tier) < tierRank(cfg, r.tier)) return false;
  if (r.ups) { let n = 0; for (const id in S.levels) n += (S.levels[id] | 0) > 1 ? (S.levels[id] | 0) - 1 : 0; if (n < r.ups) return false; }
  return true;
}
/* a rough obstacle shows from revealDay; one in the way of a place shows with that place */
export function obShown(S, cfg, o) {
  if (o.blocks) { for (const pid in cfg.economy.places) if (cfg.economy.places[pid].build === o.blocks) return shown(S, cfg, pid); return false; }   // (what stands where a place's later building goes is cleared by building it: buy)
  return S.no >= cfg.economy.obstacles.revealDay;
}
/* Which place is the player standing on? (the page opens its card) */
export function placeAt(S, ctx) {
  const p = S.player;
  if (p.mode === 'mower') return null;
  for (const pid in ctx.map.places) { const at = ctx.map.places[pid]; if (shown(S, ctx.cfg, pid) && dist(p.x, p.y, at.x, at.y) <= ctx.cfg.shift.padR) return pid; }
  const o = obstacleAt(S, ctx);
  if (o) return 'ob:' + o.id;
  return null;
}
/* Buying is a command like any other, and only from the place's own pad. */
function buy(S, ctx, kind, id) {
  const cfg = ctx.cfg, eco = cfg.economy;
  let pid = placeAt(S, ctx);
  /* THE STAFF IS RUN FROM ONE PLACE (the owner, 2026-12-11: "You should not have to post ads for different parts of your
     course. It should be its own section. A fully built out staff section where you put out ads, hire people, assign
     their roles, and train them"). Posting a job, hiring or sending home a candidate, training, moving and letting go
     are choices about a job, made from anywhere once that job is open. Everything else is still bought on its pad. */
  if (STAFFING[kind]) {
    const k = id.indexOf(':'), role = k < 0 ? id : id.slice(0, k);
    pid = jobOpen(S, cfg, role) ? placeOfJob(cfg, role) : null;
  }
  if (!pid) return;
  const card = placeCard(S, ctx, pid), it = card.items.find(v => v.kind === kind && v.id === id);
  if (!it || !it.can) return;
  S.cash -= it.cost; S.tally.spent += it.cost;
  if (kind === 'build') {
    const pid2 = it.layout ? id.slice(0, id.indexOf(':')) : id, pad = eco.pads[pid2];
    if (pad.kind === 'hole') { if (it.layout) { S.layouts[pad.hole] = it.layout; S.feeBase = -1; } S.holes = holesOf(ctx.map, S.layouts, S.designs, cfg); S.pads[pid2].st = 'clearing'; S.plot = makePlot(S.holes, pad.hole); }
    else { S.pads[pid2].st = 'building'; S.pads[pid2].t = pad.buildS; if (it.step) for (const o of ctx.map.obstacles || []) if (o.blocks === pid2 && !S.cleared.includes(o.id)) S.cleared.push(o.id); }
    if (ctx.fx) ctx.fx('pad', card.x, card.y, pid2, it);
  } else if (kind === 'layout') {
    const ord = it.hole;
    S.layouts[ord] = it.layout; S.feeBase = -1; delete S.designs[ord];
    S.holes = holesOf(ctx.map, S.layouts, S.designs, cfg);
    if (ctx.fx) ctx.fx('layout', card.x, card.y, ord, it);
  } else if (kind === 'sig') {
    (S.sig.names || (S.sig.names = {}))[it.hole] = it.title;   // its name is kept from here on, whatever the list says later
    S.sig.ord = it.hole; S.sig.left = it.days;   // closed from tomorrow
    if (ctx.fx) ctx.fx('sig', card.x, card.y, id, it);
  } else if (kind === 'clear') {
    S.cleared.push(id); S.tidy = tidyOf(S, ctx.map);
    applyLevels(S, cfg);
    if (ctx.fx) ctx.fx('clear', card.x, card.y, id, it);
  } else if (kind === 'land') {
    S.landNew = true;
    if (ctx.fx) ctx.fx('land', card.x, card.y, id);
  } else if (kind === 'gm') {
    S.gm = it.level + 1; S.tally.upgrades++;
    if (ctx.fx) ctx.fx('gm', card.x, card.y, id);
  } else if (kind === 'champ') {
    S.tourney.next = S.no + 1; S.tourney.big = S.no + 1;
    if (ctx.fx) ctx.fx('champ', card.x, card.y, id, it);
  } else if (kind === 'tourney') {
    S.tourney.next = S.no + 1;
    if (ctx.fx) ctx.fx('tourney', card.x, card.y, id);
  } else if (kind === 'tier') {
    S.tier = id;
    if (ctx.fx) ctx.fx('tier', card.x, card.y, id);
  } else if (kind === 'up') {
    S.levels[id] = it.level + 1; S.tally.upgrades++;
    if (id === 'lounge') S.members += eco.upgrades.lounge.seats;   // they were waiting for it: they pay from tomorrow
    applyLevels(S, cfg);
    if (ctx.fx) ctx.fx('up', card.x, card.y, id);
  } else if (kind === 'train') {
    const raw = isRaw(S, id); if (!raw) S.staff[id] = stepOf(S, cfg, id) + 1; S.tally.upgrades++;   // a trainee's first training is what makes them Trained
    if (S.crew[id]) S.crew[id] = trainedOf(cfg, S.crew[id]);
    if (ctx.fx) ctx.fx('train', card.x, card.y, id);
    crewSet(S, cfg);
  } else if (kind === 'move') {
    const a = it.role, b = it.to, la = S.staff[a], lb = S.staff[b], ca = S.crew[a], cb = S.crew[b];
    if (lb) { S.staff[a] = lb; if (cb) S.crew[a] = cb; else delete S.crew[a]; } else { delete S.staff[a]; delete S.crew[a]; }
    S.staff[b] = la; if (ca) S.crew[b] = ca; else delete S.crew[b];
    for (const r of [a, b]) if (S.crew[r] && S.crew[r].both) { S.crew[r] = Object.assign({}, S.crew[r]); delete S.crew[r].both; }   // whoever did both jobs takes one of them with them
    fill(S, cfg, a); crewSet(S, cfg);
    if (ctx.fx) ctx.fx('moved', card.x, card.y, b);
  } else if (kind === 'fire') {
    delete S.staff[it.role]; delete S.crew[it.role]; fill(S, cfg, it.role);
    crewSet(S, cfg);
    if (ctx.fx) ctx.fx('fired', card.x, card.y, it.role);
  } else if (kind === 'post') {
    S.posts[it.role] = id.slice(id.indexOf(':') + 1);
    if (ctx.fx) ctx.fx('post', card.x, card.y, it.role);
  } else if (kind === 'pass') {
    delete S.pools[it.role];
  } else if (kind === 'cand') {
    /* hired: the job is theirs at level 1 (whoever held it leaves, and their training with them) */
    S.staff[it.role] = 1; S.crew[it.role] = Object.assign({}, it.who); delete S.pools[it.role]; S.tally.hires++;
    if (it.role === 'seller' && S.crew.clerk && S.crew.clerk.both) { S.crew.clerk = Object.assign({}, S.crew.clerk); delete S.crew.clerk.both; }   // the shop is theirs now
    crewSet(S, cfg);
    if (ctx.fx) ctx.fx('hire', card.x, card.y, it.role);
  }
  S.padList = padsOf(S, cfg, ctx.map, false);
}

/* the next group waiting to be sent off starting tee k (0 is the first hole's) */
function unsent(S, ctx, k) {
  const t = S.tgt;
  if (t.tick !== S.tick || S.plain) fresh(S);
  if (t.v[4 + k] !== undefined) return t.v[4 + k];
  const r = ctx.route, q = k < r.starts.length ? S.teeQ[r.plan[r.starts[k]]] : null;
  t.v[4 + k] = null;
  if (q) for (let i = 0; i < q.length; i++) { const g = S.groups[q[i] - 1]; if (g.hi === 0 && !g.sent && g.s === r.starts[k]) { t.v[4 + k] = g; break; } }
  return t.v[4 + k];
}
/* which ring with work in it the player stands in, or null */
function ringOf(S, ctx) {
  const p = S.player, map = ctx.map;
  if (p.mode === 'mower') return null;
  let could = stationBits(S, ctx);
  if (!could) return null;
  const sh = ctx.cfg.shift, r2 = sh.ringR * sh.ringR;
  /* CACHE: S.near, the rings a player who is standing still stands in, as bits (-1: look again). Every ring but the drinks' (it follows
     a group) stays where it is. Cleared when the player moves (movePlayer) and when a pad changes (padsOf). */
  if (p.still) {
    if (S.near < 0) { S.near = 64; for (let i = 0; i < RINGS.length; i++) { const c = i === 6 ? null : ringAt(S, map, RINGS[i]); if (c && (p.x - c.x) * (p.x - c.x) + (p.y - c.y) * (p.y - c.y) <= r2) S.near |= 1 << i; } }
    could &= S.near;
  }
  /* with no golfers on the property (dawn, after hours) only the range can have work */
  if (S.phase !== 'open' && S.phase !== 'closing') could &= 32;
  if (could) for (let i = 0; i < RINGS.length; i++) {
    if (!(could & 1 << i)) continue;
    const c = ringAt(S, map, RINGS[i]);
    if (!c) continue;
    const dx = p.x - c.x, dy = p.y - c.y;       // squared: this runs for every ring, every tick
    if (dx * dx + dy * dy <= r2 && ringCan(S, ctx, RINGS[i])) return RINGS[i];
  }
  return null;
}
/* The player's own work: stand in a ring with work in it and the ring fills. */
function work(S, ctx, dt) {
  const w = S.work, at = ringOf(S, ctx);
  if (!at) { w.id = null; w.t = 0; return; }
  if (w.id !== at) { w.id = at; w.t = 0; }
  w.t += dt;
  if (w.t < ringSecs(S, ctx.cfg, at)) return;
  w.id = null; w.t = 0; S.auto[at] = 0;
  ringDo(S, ctx, at);
}
/* The hires: each watches one station, takes a beat to notice, and works slower than you do. */
/* the roles and the stations each one covers, as an array built once a context: this runs every tick */
function hireList(ctx) {
  if (!ctx.hireList) { const st = ctx.cfg.economy.staff; ctx.hireList = Object.keys(st).filter(role => st[role].station).map(role => ({ role, id: st[role].station, also: st[role].also || null, on: false, x: null, n: st[role].also ? 2 : 1, k0: RINGS.indexOf(st[role].station), k1: RINGS.indexOf(st[role].also), secs: ctx.cfg.shift.rings[st[role].station] || 0, bits: st[role].station === 'mow' ? 0 : BITS[st[role].station] | (st[role].also ? BITS[st[role].also] : 0) })); }
  return ctx.hireList;
}
function hires(S, ctx, dt) {
  if (S.phase === 'after' && !S.staff.range_hand) return;   // after hours only the range can still want a hand
  const could0 = stationBits(S, ctx) | S.busyBits, gk = S.staff.greenskeeper;
  /* nothing to serve, nobody part way through a job, and no green to walk to: the whole crew is at its post */
  if (!could0 && (!gk || S.phase === 'closing' || S.phase === 'after')) { if (gk) S.gkAt = 0; return; }
  const list = hireList(ctx), golfers = S.phase === 'open' || S.phase === 'closing';
  /* only the stations that could have work, and the ones a hire had started on (their beat is wiped when the work goes) */
  const could = could0, lean = S.lean;
  if (lean && S.crewNew) { S.crewNew = false; for (let h = 0; h < list.length; h++) { list[h].on = !!S.staff[list[h].role]; list[h].x = S.cx[list[h].role]; } }   // a replay looks the crew up once, and again when it changes (crewSet)
  for (let h = 0; h < list.length; h++) {
    const bits = list[h].bits;
    if (bits && !(could & bits)) continue;
    const role = list[h].role, id = list[h].id;
    /* once the gates close every station looks after the last groups by itself (config shift.closeSpeed), hired or not */
    if (!(lean ? list[h].on : S.staff[role]) && !(S.phase === 'closing' && id !== 'mow' && id !== 'range')) continue;
    if (!golfers && id !== 'mow' && id !== 'range') continue;     // nobody to serve: every other station is idle
    if (id === 'mow') {
      tendGreens(S, ctx, dt); continue;
    }
    const L = list[h], A = S.auto;
    for (let j = 0; j < L.n; j++) {
      const k = j ? L.k1 : L.k0;
      if (!wants(S, ctx, k)) { setAuto(A, k, 0); S.busyBits &= ~(1 << k); continue; }
      const t = getAuto(A, k) + dt; setAuto(A, k, t); S.busyBits |= 1 << k;
      const x = lean ? L.x : S.cx[role];   /* their pace by the time of day, and their beat to notice (crewFx) */
      if (t < x.delay) continue;           // still noticing, whatever the pace
      if (t >= x.delay + (L.k0 === 0 ? S.fx.checkin : L.k0 === 1 ? S.fx.sendoff : L.secs) / paceNow(S, ctx.cfg, x)) { setAuto(A, k, 0); ringDo(S, ctx, RINGS[k]); }
    }
  }
}
function tendGreens(S, ctx, dt) {
  /* the greenskeeper cuts at dawn, the worst green first, as many as they have time for (fx.gkGreens), and never quite
     as well as you. The putting green is on the way home and is always done. */
  if (S.phase === 'dawn') {
    if (!S.gkAt && S.gkN < S.fx.gkGreens) { let low = S.fx.gkCut; for (const ord of S.play) if (S.greens[ord] < low) { low = S.greens[ord]; S.gkAt = ord; } }   // where they are headed (crewWork)
    S.gk += dt;
    if (S.gk < S.fx.gkS) return;
    const ord = S.gkAt; S.gk = 0; S.gkAt = 0;
    if (ord) { if (S.greens[ord] < S.fx.gkCut) { S.greens[ord] = S.fx.gkCut; S.gkN++; const g = ctx.route.holes[ord].green; if (ctx.fx) ctx.fx('mown', g.x, g.y, ord); } }
    else if (S.pg >= 0 && S.pg < S.fx.gkCut) S.pg = S.fx.gkCut;
    return;
  }
  /* THROUGH THE DAY THEY MEND THE GREENS (the owner, 2026-12-11: a hired greenskeeper "just stand there motionless and
     don't actually do anything"). One green at a time, the worst one nobody is playing: every fx.mendS seconds it
     gains fx.mend, up to turf.over past the dawn cut. Never to your own 100. */
  if (S.phase !== 'open' || !S.staff.greenskeeper) { S.gkAt = 0; return; }
  { const top = Math.min(100, S.fx.gkCut + ctx.cfg.economy.turf.over);
    if (!S.gkAt) { let low = top; for (const ord of S.play) if (!S.busy[ord] && S.greens[ord] < low) { low = S.greens[ord]; S.gkAt = ord; } S.gk = 0; }
    if (!S.gkAt) return;
    S.gk += dt;
    if (S.gk < S.fx.mendS) return;
    const ord = S.gkAt, was = S.greens[ord]; S.gk = 0; S.gkAt = 0;
    if (was < top) { S.greens[ord] = Math.min(top, was + S.fx.mend); S.mended[ord] += S.greens[ord] - was; const g = ctx.route.holes[ord].green; if (ctx.fx) ctx.fx('tended', g.x, g.y, ord); } }
}
/* a hire's pace at this time of day (crewFx) */
function paceNow(S, cfg, x) {
  const sh = cfg.shift, t0 = S.dawnS * sh.tick, hour = S.tick < t0 ? sh.clockOpen - 1 : S.phase === 'open' ? sh.clockOpen + (S.tick - t0) / (sh.openS * sh.tick) * (sh.clockClose - sh.clockOpen) : sh.clockClose;
  return hour < cfg.recruit.amEnd ? x.am : hour >= cfg.recruit.pmStart ? x.pm : x.pace;
}
/* the count on each station, by its place in RINGS: eight plain fields, because a lookup by name every tick is most of what a hire costs */
function getAuto(A, k) { switch (k) { case 0: return A.checkin; case 1: return A.sendoff; case 2: return A.sendoff2; case 3: return A.keys; case 4: return A.snack; case 5: return A.range; case 7: return A.halfway; default: return A.bev; } }
function setAuto(A, k, v) { switch (k) { case 0: A.checkin = v; break; case 1: A.sendoff = v; break; case 2: A.sendoff2 = v; break; case 3: A.keys = v; break; case 4: A.snack = v; break; case 5: A.range = v; break; case 7: A.halfway = v; break; default: A.bev = v; } }
/* is there work for a hire at station k (its place in RINGS)? ringAt and ringCan in one, asked by number */
function wants(S, ctx, k) {
  switch (k) {
    case 0: return S.queue.length > 0 && S.groups[S.queue[0] - 1].st === 'queue';
    case 1: return !!unsent(S, ctx, 0);
    case 2: return S.starts > 1 && !!unsent(S, ctx, 1);
    case 3: return S.carts && !!waiting(S, 'keys');
    case 4: return upNow(S, 'snack_shack', S.snackUp) && !!waiting(S, 'snack');
    case 5: return upNow(S, 'driving_range', S.rangeUp) && S.baskets * 2 <= ctx.cfg.economy.rangeBaskets;   // you can top the baskets up any time; a hire waits until half are gone
    case 7: return upNow(S, 'halfway', S.halfUp) && !!waiting(S, 'halfway');
    default: return upNow(S, 'bev_cart', S.bevUp) && !!target(S);
  }
}
/* THE QUIET TICKS OF A REPLAY. Most ticks of a day only count: a wait, a hire's work, a walk to the counter. `coast` finds how many
   ticks from this one nothing else can happen in, takes them all at once and says how many (0: step the next one as ever). It keeps no
   cache: every number is asked fresh from the state as it stands. It never does anything a step decides: it stops short of every tick where one could
   (a command, a phase, an arrival, a wake, a patience, a job done), by a tick to spare where a sum of fractions is compared. What it does add
   it adds one tick at a time, in the order a step would, so every sum is the day's own to the last bit. */
const quiet = (from, to, dt) => Math.floor((to - from) / dt) - 1;   // ticks of dt that can be counted from one number and stay clear of the other
function count(v, dt, n) { for (let i = 0; i < n; i++) v += dt; return v; }
export function coast(S, ctx) {
  const tick = S.tick;
  if (S.nextAt <= tick || S.done || S.idle === 255 || S.crewNew || S.tgt.tick !== tick) return 0;   // something is due, or was just bought, hired or begun: a step looks at it first
  let n = clockRoom(S, ctx.cfg.shift);
  if (n > 0 && S.phase !== 'after') n = groupsRoom(S, ctx, n);
  if (n > 0) n = playerRoom(S, ctx, n);
  if (n > 0) n = hiresRoom(S, ctx, n);
  if (n > 0 && S.rising) for (const up of S.rising) if (up.pad.st === 'building') n = Math.min(n, quiet(0, up.pad.t, 1 / ctx.cfg.shift.tick));
  if (n < 1) return 0;
  return coastBy(S, ctx, n);
}
/* until the next command, and the next turn of the day: a phase turns at the start of a tick, the end of closing and of after hours at the end of one */
function clockRoom(S, sh) {
  const r = sh.tick, openAt = S.dawnS * r, closeAt = openAt + sh.openS * r, phase = S.phase;
  const n = Math.floor(phase === 'dawn' ? openAt : phase === 'open' ? closeAt : phase === 'closing' ? closeAt + sh.closeMaxS * r - 1 : S.afterT + sh.afterMaxS * r - 1);
  return (n < S.next ? n : S.next) - S.tick;
}
/* until the next arrival, and the first group with something to do */
function groupsRoom(S, ctx, n) {
  const out = S.out, sh = ctx.cfg.shift, dt = 1 / sh.tick, tick = S.tick;
  if (!out || (S.phase === 'closing' && out.length + S.waitN === 0)) return 0;
  if (S.due - tick < n) n = S.due - tick;
  for (let i = 0; i < out.length; i++) {
    const g = out[i]; let m = g.wake - tick;
    if (m <= 0) {   // awake: only these are nothing but a count, or a walk up to the counter or the barn
      const st = g.st;
      if (st === 'queue') m = quiet(g.wc, S.fx.patCounter * g.pm, dt);
      else if (st === 'keys') m = quiet(g.wk, ctx.cfg.economy.keysWaitS, dt);
      else if (st === 'snack') m = quiet(g.ws, ctx.cfg.economy.snackWaitS, dt);
      else if (st === 'halfway') m = quiet(g.wh, ctx.cfg.economy.halfwayWaitS, dt);
      else if ((st === 'toQueue' || st === 'toKeys') && g.pi < g.path.length) { const t = g.path[g.pi]; m = Math.floor(dist(g.x, g.y, t.x, t.y) / ((g.cart ? sh.golferCart : sh.golferWalk) * dt)) - 1; }
      else return 0;
      const dog = g.adv + sh.watchdogS * sh.tick - tick; if (dog < m) m = dog;
    }
    if (m < n) n = m;
    if (n < 1) return 0;
  }
  return n;
}
/* the player: standing still, at a ring or not; or walking, with no ring that could want them */
function playerRoom(S, ctx, n) {
  const p = S.player, w = S.work, bits = stationBits(S, ctx), rings = S.phase === 'open' || S.phase === 'closing' ? bits : bits & 32;
  if (p.still) {
    const at = rings & (S.near < 0 ? 255 : S.near) ? ringOf(S, ctx) : null;
    if (at !== w.id || at === 'bev') return 0;
    if (at) return Math.min(n, quiet(w.t, ringSecs(S, ctx.cfg, at), 1 / ctx.cfg.shift.tick));
    return bits & 64 && S.bevUp ? thirstRoom(S, ctx, n, 0) : n;
  }
  if (p.mode === 'mower' || w.id) return 0;   // on the mower they cut
  if (!rings) return n;
  /* only as far as they could come to a ring with work in it at twice their speed, or by a step onto the cart */
  const sh = ctx.cfg.shift, v = Math.sqrt(p.vx * p.vx + p.vy * p.vy), s = p.mode === 'cart' ? S.fx.cart : S.fx.walk, far = 2 / sh.tick * (v > s ? v : s);
  for (let i = 0; i < RINGS.length; i++) if (i !== 6 && rings & 1 << i) { const c = ringAt(S, ctx.map, RINGS[i]); if (c) n = Math.min(n, Math.floor((dist(p.x, p.y, c.x, c.y) - sh.ringR - sh.enterR) / far)); }
  return bits & 64 && S.bevUp ? thirstRoom(S, ctx, n, far) : n;
}
/* the drinks' ring follows whoever has waited longest, and that can pass from one to another: the player has to be clear of all of them */
function thirstRoom(S, ctx, n, far) {
  const p = S.player, sh = ctx.cfg.shift;
  for (const g of S.out) if (g.hold === 4 && S.tick < g.wake) { const d = dist(p.x, p.y, g.x, g.y) - sh.ringR; if (far > 0) n = Math.min(n, Math.floor((d - sh.enterR) / far)); else if (d <= 0) return 0; }
  return n;
}
/* the hires, as `hires` goes through them. ON is what they are counting: `bits` the stations, `gk` the greenskeeper (for coastBy, which comes straight after) */
const ON = { bits: 0, gk: false };
function hiresRoom(S, ctx, n) {
  const phase = S.phase, golfers = phase === 'open' || phase === 'closing', gkHired = S.staff.greenskeeper, could = stationBits(S, ctx) | S.busyBits;
  ON.bits = 0; ON.gk = false;
  if (phase === 'after' && !S.staff.range_hand) return n;   // nobody is at work
  if (!could && (!gkHired || phase === 'closing' || phase === 'after')) return gkHired && S.gkAt ? 0 : n;
  const list = hireList(ctx), F = S.fx, dt = 1 / ctx.cfg.shift.tick;
  for (let h = 0; h < list.length && n > 0; h++) {
    const L = list[h];
    if (L.bits && !(could & L.bits)) continue;
    if (!L.on && !(phase === 'closing' && L.id !== 'mow' && L.id !== 'range')) continue;
    if (!golfers && L.id !== 'mow' && L.id !== 'range') continue;
    if (L.id === 'mow') { n = greensRoom(S, ctx, n); continue; }
    const x = L.x, full = L.k0 === 0 ? F.checkin : L.k0 === 1 ? F.sendoff : L.secs;
    for (let j = 0; j < L.n; j++) {
      const k = j ? L.k1 : L.k0, t = getAuto(S.auto, k), begun = S.busyBits & 1 << k;
      if (!wants(S, ctx, k)) { if (t !== 0 || begun) return 0; continue; }
      if (!begun) return 0;
      ON.bits |= 1 << k; n = Math.min(n, quiet(t, x.delay + full / Math.max(x.pace, x.am, x.pm), dt));   // the quickest they ever are
    }
  }
  return n;
}
/* the greenskeeper: at a green, or with none to go to. About to choose one is a step's work. */
function greensRoom(S, ctx, n) {
  const F = S.fx, dt = 1 / ctx.cfg.shift.tick;
  if (S.phase === 'dawn') {
    if (!S.gkAt && S.gkN < F.gkGreens) for (const ord of S.play) if (S.greens[ord] < F.gkCut) return 0;
    ON.gk = true; return Math.min(n, quiet(S.gk, F.gkS, dt));
  }
  if (S.phase !== 'open') return S.gkAt ? 0 : n;
  if (S.gkAt) { ON.gk = true; return Math.min(n, quiet(S.gk, F.mendS, dt)); }
  const top = Math.min(100, F.gkCut + ctx.cfg.economy.turf.over);
  for (const ord of S.play) if (!S.busy[ord] && S.greens[ord] < top) return 0;
  return S.gk === 0 ? n : 0;
}
/* and take them: n ticks of counting and walking, and nothing else */
function coastBy(S, ctx, n) {
  const sh = ctx.cfg.shift, dt = 1 / sh.tick, tick = S.tick, p = S.player, w = S.work;
  if (!p.still) {   // stepping onto the cart or the mower ends it: the tick it happens on is a whole one
    const mode = p.mode; let i = 0;
    while (i < n && p.mode === mode && !p.still) { movePlayer(S, ctx, dt); i++; }
    if (p.mode !== mode) n = i;
  }
  if (w.id) w.t = count(w.t, dt, n);
  if (ON.gk) S.gk = count(S.gk, dt, n);
  if (ON.bits) for (let k = 0; k < RINGS.length; k++) if (ON.bits & 1 << k) setAuto(S.auto, k, count(getAuto(S.auto, k), dt, n));
  let dry = null;
  if (S.phase !== 'after') for (let i = 0, out = S.out; i < out.length; i++) {
    const g = out[i], st = g.st, hold = g.hold;
    if (tick < g.wake) {
      if (hold === 1 || hold === 4) { g.wo = count(g.wo, dt, n); if (hold === 4 && (!dry || g.wo > dry.wo)) dry = g; }
      else if (hold > 1) g.wt = count(g.wt, dt, n);
    }
    else if (st === 'keys') g.wk = count(g.wk, dt, n);
    else if (st === 'snack') g.ws = count(g.ws, dt, n);
    else if (st === 'halfway') g.wh = count(g.wh, dt, n);
    else {
      const speed = g.cart ? sh.golferCart : sh.golferWalk;
      for (let k = 0; k < n && g.pi < g.path.length; k++) walk(g, speed, dt);
      if (st === 'queue') g.wc = count(g.wc, dt, n);
    }
  }
  if (S.rising) for (const up of S.rising) if (up.pad.st === 'building') for (let i = 0; i < n; i++) up.pad.t -= dt;
  S.tick = tick + n; S.tgt.tick = S.tick; S.tgt.v[0] = dry;   // nobody moved: what was found for this tick stands for that one, but who has waited longest
  return n;
}
/* WHERE EACH HIRE'S WORK IS, AND WHETHER THEY ARE AT IT (for the page: the people are drawn walking to their work and
   doing it, never standing still). out[role] = { x, y, work }: the spot, or null for "at your post", and work true while
   the sim is counting their job down. For what they are doing: `id` the station, `g` the group being served (or the green's
   number), `k` how far through it from 0 to 1, `left` and `total` its seconds, `to` what the green will be. Reads only. */
export function crewWork(S, ctx, out) {
  const list = hireList(ctx), map = ctx.map;
  for (let h = 0; h < list.length; h++) {
    const role = list[h].role, id = list[h].id; let o = out[role];
    if (!o) o = out[role] = { x: 0, y: 0, at: false, work: false, id: '', g: 0, k: 0, left: 0, total: 0, to: 0 };
    o.at = false; o.work = false; o.g = 0; o.k = 0;
    if (!S.staff[role]) continue;
    if (id === 'mow') { if (S.gkAt) { const g = ctx.route.holes[S.gkAt].green, F = S.fx, dawn = S.phase === 'dawn', top = dawn ? F.gkCut : Math.min(100, F.gkCut + ctx.cfg.economy.turf.over); o.x = g.x; o.y = g.y; o.at = true; o.work = true;
      o.id = id; o.g = S.gkAt; o.total = dawn ? F.gkS : F.mendS; o.k = Math.min(1, S.gk / o.total); o.left = o.total - S.gk; o.to = Math.max(S.greens[S.gkAt], dawn ? top : Math.min(top, S.greens[S.gkAt] + F.mend)); } continue; }
    const sid = list[h].also && !(S.auto[id] > 0) && S.auto[list[h].also] > 0 ? list[h].also : id;
    if (!(S.auto[sid] > 0)) continue;
    const r = ringAt(S, map, sid);
    if (r) { o.x = r.x; o.y = r.y; o.at = true; o.work = true;
      const x = S.cx[role], q = sid === 'checkin' ? S.queue[0] : sid === 'range' ? 0 : (sid === 'sendoff' ? unsent(S, ctx, 0) : sid === 'sendoff2' ? unsent(S, ctx, 1) : sid === 'bev' ? target(S) : waiting(S, sid) || {}); o.id = sid; o.g = q && q.id || (sid === 'checkin' ? q || 0 : 0);
      o.total = x.delay + ringSecs(S, ctx.cfg, sid) / paceNow(S, ctx.cfg, x); o.k = Math.min(1, S.auto[sid] / o.total); o.left = Math.max(0, o.total - S.auto[sid]); }
  }
  return out;
}
function checkIn(S, ctx) {
  const eco = ctx.cfg.economy, g = S.groups[S.queue.shift() - 1], map = ctx.map;
  g.paid = Math.round(g.size * (S.entry > 0 ? S.entry * S.mods.fee : feeOf(S, ctx) * (g.n ? g.n / ctx.route.plan.length : 1)));
  S.cash += g.paid; S.tally.fees += g.paid;
  g.check = S.tick; g.adv = S.tick;
  /* the starting tee with fewer groups on their way to it or waiting at it */
  const r = ctx.route;
  let best = r.starts[0], least = 1e9;
  for (const s of r.starts) {
    let n = 0;
    for (const o of S.groups) if (o.hi === 0 && o.s === s && (o.st === 'toKeys' || o.st === 'keys' || o.st === 'toTee' || o.st === 'teeWait')) n++;
    if (n < least) { least = n; best = s; }
  }
  g.s = best; g.ord = r.plan[best];
  if (ctx.fx) ctx.fx('cash', map.counter.x, map.counter.y, g.paid);
  /* range balls: a basket a golfer, while there are baskets */
  if (S.fx.range > 0 && S.baskets > 0) { const n = g.size < S.baskets ? g.size : S.baskets; S.baskets -= n; extra$(S, ctx, Math.round(n * S.fx.range * kind(ctx, g).spend), map.rangeRing); }
  /* the Pro Shop: a glove, a hat, a sleeve of balls */
  if (S.fx.shop > 0) { g.gear = Math.round(g.size * S.fx.shop * kind(ctx, g).spend); S.tally.gear += g.gear; extra$(S, ctx, g.gear, { x: map.counter.x + 3, y: map.counter.y }); }
  if (!(S.entry > 0)) takeLessons(S, g, ctx);   // a tournament's field is here to play
  /* A CADDIE, if one is free: they carry the bags, so the group walks straight to the tee, plays as fast as one that rides, and tips
     more (settle). Nobody with a caddie takes a cart. */
  if (S.cadOut < S.fx.caddies) { S.cadOut++; g.cad = true; }
  /* A CART HAS TO BE IN THE BARN. With enough free, the group's carts are held for it and it stops for the keys on the way
     to the tee. With too few it walks, straight to the tee: nobody waits for a cart, and nobody is cross about it. */
  const need = cartsFor(ctx.cfg, g.size);
  if (!g.cad && S.carts && S.fx.fleet - S.cartsOut >= need) { g.nc = need; S.cartsOut += need; g.st = 'toKeys'; g.path = [map.waypoints.toTee[0], map.keys.spot]; g.pi = 0; }
  else { const w = map.waypoints.toTee; g.st = 'toTee'; g.path = w.concat(walkway(ctx, w[1].x, w[1].y, ctx.route.holes[g.ord].wait)); g.pi = 0; }
  requeue(S, ctx);
}
/* the carts go back in the barn: at the end of the round, or when a group gives up */
function giveBack(S, g) { S.cartsOut -= g.nc; g.nc = 0; g.cart = false; if (g.cad) { g.cad = false; S.cadOut--; } }
/* to the first tee, along the paths when the straight way crosses a hole (the 10th, from the clubhouse) */
function toTee(S, g, ctx) { const w = ctx.map.waypoints.toTee[1]; g.st = 'toTee'; g.adv = S.tick; g.path = [w].concat(walkway(ctx, w.x, w.y, ctx.route.holes[g.ord].wait)); g.pi = 0; }
function toNext(S, g, ctx) { g.st = 'toNext'; g.adv = S.tick; g.path = walkway(ctx, g.x, g.y, ctx.route.holes[g.ord].wait); g.pi = 0; }

/* THE TURN, for a group starting at plan index s: how many holes in it stops for the snack shack. The hole whose green
   is nearest the shack, so nobody crosses the property for a hot dog (2026-11-30); worked out once a shift. */
function turnOf(ctx, s, len) {
  const r = ctx.route, n = r.plan.length, m = len || n, spot = ctx.map.snack.spot, key = s * 100 + m;   // CACHE: r.turns, by the hole they start on and how many they play. The route is made once a day, so nothing clears it
  if (r.turns[key] === undefined || !ctx.walks) {
    let best = m >> 1, bd = 1e18;
    for (let hi = 1; hi < m; hi++) { const gr = r.holes[r.plan[(s + hi - 1) % n]].green, d = dist(gr.x, gr.y, spot.x, spot.y); if (d < bd) { bd = d; best = hi; } }
    r.turns[key] = best;
  }
  return r.turns[key];
}

/* THE HALFWAY HOUSE'S STOP (the owner, 2026-12-24: "Make it a real stop"), the same way: how many holes in a group that started at s stops there. Between
   two holes of the back nine and nowhere else, where the green is nearest its door, and never after the last hole. 0: this round has no such place in it. */
function halfOf(ctx, s, len) {
  const r = ctx.route, n = r.plan.length, m = len || n, spot = ctx.map.halfway.spot, key = s * 100 + m;   // CACHE: r.halfs, as r.turns
  if (r.halfs[key] === undefined || !ctx.walks) {
    let best = 0, bd = 1e18;
    for (let hi = 1; hi < m; hi++) { const a = r.plan[(s + hi - 1) % n], b = r.plan[(s + hi) % n]; if (a < 10 || b < 10) continue; const gr = r.holes[a].green, d = dist(gr.x, gr.y, spot.x, spot.y); if (d < bd) { bd = d; best = hi; } }
    r.halfs[key] = best;
  }
  return r.halfs[key];
}

/* ---- the walks: along the network of paths (map.paths), never across a hole ---- */
/* Every pair of points' shortest way, worked out once a shift (Floyd): nodes are the junctions and each hole's green and
   tee as built. */
export function pathNet(map, route) {
  const P = map.paths, N = {};
  if (!P) return null;
  for (const k in P.nodes) N[k] = P.nodes[k];
  for (const ord in route.holes) { const h = route.holes[ord]; N['g' + ord] = h.green; N['t' + ord] = h.wait; }
  const ids = Object.keys(N), n = ids.length, ix = {}, pts = ids.map(k => N[k]), adj = [];
  for (let i = 0; i < n; i++) { ix[ids[i]] = i; adj.push([]); }
  const pairs = P.edges.split(' ').filter(Boolean).map(e => e.split('-')).filter(([a, b]) => ix[a] !== undefined && ix[b] !== undefined);
  for (const [a, b] of pairs) { const i = ix[a], j = ix[b], d = dist(pts[i].x, pts[i].y, pts[j].x, pts[j].y); adj[i].push(j, d); adj[j].push(i, d); }
  /* The next step from any point toward b, worked out for b the first time a walk heads there (one search from b,
     on demand: a day asks for a few dozen walks, not every pair of points; the replay's cost, 2026-12-01). */
  const toward = new Map();
  const hop = (i, b) => {
    let T = toward.get(b);
    if (!T) { T = { nx: new Int16Array(n).fill(-1), D: new Float64Array(n).fill(1e18), done: new Uint8Array(n) }; T.D[b] = 0; T.nx[b] = b; toward.set(b, T); }
    /* only as far out as i: a point's own step is final once it is done, and the search goes on from there when a farther one asks */
    const { nx, D, done } = T;
    while (!done[i]) {
      let u = -1, best = 1e18;
      for (let k = 0; k < n; k++) if (!done[k] && D[k] < best) { best = D[k]; u = k; }
      if (u < 0) break;
      done[u] = 1;
      const A = adj[u];
      for (let k = 0; k < A.length; k += 2) { const v = A[k], w = best + A[k + 1]; if (w < D[v]) { D[v] = w; nx[v] = u; } }
    }
    return nx[i];
  };
  return { ids, pts, n, hop, edges: pairs.map(([a, b]) => [pts[ix[a]], pts[ix[b]]]) };
}
function nearestNode(net, x, y) { let best = 0, bd = 1e18; for (let i = 0; i < net.n; i++) { const d = dist(x, y, net.pts[i].x, net.pts[i].y); if (d < bd) { bd = d; best = i; } } return best; }
/* does the straight line from (x, y) to a point cross an open hole (away from its first and last steps)? */
function segDist(px, py, ax, ay, bx, by) { const vx = bx - ax, vy = by - ay, l2 = vx * vx + vy * vy, t = l2 > 0 ? clamp(((px - ax) * vx + (py - ay) * vy) / l2, 0, 1) : 0; return dist(px, py, ax + vx * t, ay + vy * t); }
function crossesHole(ctx, x, y, to) {
  const r = ctx.route, d = ctx.map.draw, n = Math.max(2, Math.ceil(dist(x, y, to.x, to.y) / 1.5));
  const m = d.fairwayHalf + 1, x0 = Math.min(x, to.x) - m, x1 = Math.max(x, to.x) + m, y0 = Math.min(y, to.y) - m, y1 = Math.max(y, to.y) + m;
  for (const ord of r.open) {
    const h = r.holes[ord];
    if (h.x1 < x0 || h.x0 > x1 || h.y1 < y0 || h.y0 > y1) continue;   // nowhere near this walk
    for (let k = 1; k < n; k++) {
      const px = x + (to.x - x) * k / n, py = y + (to.y - y) * k / n;
      if (dist(px, py, x, y) < 5 || dist(px, py, to.x, to.y) < 5) continue;   // the first and last steps: off a green, onto a tee
      for (let i = 1; i < h.line.length; i++) if (segDist(px, py, h.line[i - 1].x, h.line[i - 1].y, h.line[i].x, h.line[i].y) < d.fairwayHalf + 1) return true;
    }
  }
  return false;
}
/* the way from (x, y) to a point: straight there if that crosses no hole; otherwise to the nearest node, along the
   network, and on to the point */
function walkway(ctx, x, y, to) {
  /* the same walks come up all day (green 3 to tee 4, every group): each is worked out once a shift.
     CACHE: ctx.walks, by both ends to the quarter unit, as one number an end. The holes, the paths and the buildings a walk goes round are
     the context's own and it is made once a day (makeCtx), so nothing clears it. */
  if (!ctx.walks) return walkway1(ctx, x, y, to);
  const a = spotKey(x, y), b = spotKey(to.x, to.y);
  let from = ctx.walks.get(b); if (from === undefined) ctx.walks.set(b, from = new Map());
  let way = from.get(a); if (way === undefined) from.set(a, way = walkway1(ctx, x, y, to));
  return way;
}
/* a spot to the quarter unit, as a whole number no other spot has (the land is far less than 8192 units from side to side) */
const spotKey = (x, y) => (Math.round(x * 4) + 32768) * 65536 + Math.round(y * 4) + 32768;
export function netOf(ctx) { return ctx.net || (ctx.net = pathNet(ctx.map, ctx.route)); }
/* does the straight line from (x, y) to a point pass through a building (map.walls), with room for a group's width? */
function crossesWall(ctx, x, y, tx, ty) {
  const W = ctx.map.walls;
  if (!W) return false;
  const n = Math.max(2, Math.ceil(dist(x, y, tx, ty) / 0.75)), m = 1.3;
  for (const w of W) {
    const hw = w.w / 2 + m, hd = w.d / 2 + m;
    if ((x < w.x - hw && tx < w.x - hw) || (x > w.x + hw && tx > w.x + hw) || (y < w.y - hd && ty < w.y - hd) || (y > w.y + hd && ty > w.y + hd)) continue;   // wholly to one side
    for (let k = 0; k <= n; k++) { const px = x + (tx - x) * k / n, py = y + (ty - y) * k / n; if (px > w.x - hw && px < w.x + hw && py > w.y - hd && py < w.y + hd) return true; }
  }
  return false;
}
/* the nearest point of the network that can be walked to without passing through a building or over a hole: the
   nearest few are tried in turn (a walk used to take the nearest whatever lay between) */
function nearestClear(ctx, net, x, y) {
  let from = -1, wallFree = -1;
  for (let tries = 0; tries < 6; tries++) {
    let best = -1, bd = 1e18;
    for (let i = 0; i < net.n; i++) { const d = dist(x, y, net.pts[i].x, net.pts[i].y); if (d < bd && d > from) { bd = d; best = i; } }
    if (best < 0) break;
    from = bd;
    const q = net.pts[best];
    if (crossesWall(ctx, x, y, q.x, q.y)) continue;
    if (wallFree < 0) wallFree = best;
    if (!crossesHole(ctx, x, y, q)) return best;
  }
  return wallFree < 0 ? nearestNode(net, x, y) : wallFree;
}
function walkway1(ctx, x, y, to) {
  if (!crossesHole(ctx, x, y, to) && !crossesWall(ctx, x, y, to.x, to.y)) return [to];
  const net = netOf(ctx);
  if (!net) return [to];
  const a = nearestClear(ctx, net, x, y), b = nearestClear(ctx, net, to.x, to.y), out = [];
  if (a === b) return crossesWall(ctx, x, y, to.x, to.y) ? [net.pts[a], to] : [to];
  for (let i = a, guard = 0; i !== b && guard < 64; guard++) { out.push(net.pts[i]); i = net.hop(i, b); if (i < 0) return [to]; }
  out.push(net.pts[b]);
  if (dist(net.pts[b].x, net.pts[b].y, to.x, to.y) > 0.01) out.push(to);
  return out;
}

/* ---- groups ---- */

function arriveGroup(S, g, ctx) {
  const map = ctx.map;
  g.st = 'toQueue'; g.x = map.gate.x; g.y = map.gate.y; g.adv = S.tick;
  if (g.reg && ctx.fx) ctx.fx('regular', g.x, g.y, g.id);
  S.queue.push(g.id); requeue(S, ctx);
}
function requeue(S, ctx) {
  /* CACHE: ctx.spots, the place of each in the line at the counter, as a walk of one step. The map's own, and nobody writes to a path */
  const at = ctx.spots;
  for (let i = 0; i < S.queue.length; i++) {
    if (i === at.length || S.plain) { const q = ctx.map.queue; at[i] = [{ x: q.x + q.dx * i, y: q.y + q.dy * i }]; }
    const g = S.groups[S.queue[i] - 1];
    g.path = at[i]; g.pi = 0;
  }
}
function walk(g, speed, dt, S) {
  let left = speed * dt;
  if (S) g.adv = S.tick;   // on the way somewhere is not standing still: from the far end of the back nine a walk home is longer than the watchdog waits
  while (g.pi < g.path.length) {
    const t = g.path[g.pi], d = dist(g.x, g.y, t.x, t.y);
    if (d > left) {
      g.x += (t.x - g.x) / d * left; g.y += (t.y - g.y) / d * left;
      return false;
    }
    g.x = t.x; g.y = t.y; left -= d; g.pi++;
  }
  return true;
}
/* THE WHOLE WALK AT ONCE, for a replay: how many ticks a walk goes on before the one it ends on, by the very steps `walk` would take. Only
   for a walk nothing can change on the way (its path, its speed and its group are its own): never the line at the counter, which moves
   up, and never the way home past the shop, where a cart is handed in and the group slows down (hurry).
   CACHE: ctx.strides, the count for each walk by its path (walkway hands out the same one all day), one for walkers and one for riders,
   good only for the same start, which is checked. The config and the paths cannot change in a day, so nothing clears it. */
function strides(g, speed, dt, ctx) {
  const P = g.path, end = P.length, memo = g.cart ? ctx.strides.cart : ctx.strides.walk, w = memo.get(P);
  if (w !== undefined && w.x === g.x && w.y === g.y) return w.n;
  const full = speed * dt; let x = g.x, y = g.y, i = 0, n = 0;
  for (;;) {
    let left = full;
    while (i < end) {
      const t = P[i], d = dist(x, y, t.x, t.y);
      if (d > left) { x += (t.x - x) / d * left; y += (t.y - y) / d * left; break; }
      x = t.x; y = t.y; left -= d; i++;
    }
    if (i >= end) break;
    n++;
  }
  memo.set(P, { x: g.x, y: g.y, n });
  return n;
}
/* a group with a walk just given it: it is there, and asleep until the tick it arrives on. `from` is the tick of its first step. */
function setOff(S, g, ctx, from) {
  const sh = ctx.cfg.shift, end = g.path.length, n = strides(g, g.cart ? sh.golferCart : sh.golferWalk, 1 / sh.tick, ctx);
  if (end) { g.x = g.path[end - 1].x; g.y = g.path[end - 1].y; }
  g.pi = end; g.hold = 0; g.wake = from + n;
}
/* walk one tick; true when the group has arrived. A replay takes the whole walk on its first tick, and arrives on its last. */
function stroll(S, g, speed, dt, ctx) {
  if (!S.lean) return walk(g, speed, dt, S);
  if (g.pi === 0 && g.path.length) setOff(S, g, ctx, S.tick);
  return S.tick >= g.wake;
}
/* the way home, for a replay, after this tick's step: every whole tick that ends short of the next thing on it (the shop, then the gate) */
function hurry(S, g, ctx) {
  const sh = ctx.cfg.shift, full = (g.cart ? sh.golferCart : sh.golferWalk) * (1 / sh.tick), P = g.path, stop = g.pi <= g.si ? g.si : P.length - 1;
  let x = g.x, y = g.y, i = g.pi, k = 0;
  for (;;) {
    let left = full;
    while (i <= stop) {
      const t = P[i], d = dist(x, y, t.x, t.y);
      if (d > left) { x += (t.x - x) / d * left; y += (t.y - y) / d * left; break; }
      x = t.x; y = t.y; left -= d; i++;
    }
    if (i > stop) break;
    g.x = x; g.y = y; g.pi = i; k++;
  }
  g.hold = 0; g.adv = S.tick + k; g.wake = S.tick + k + 1;
}
/* the first in line at a tee may have somewhere to go: a replay wakes it (doze). Every line of the day that frees a hole or shortens a line calls it. */
function stir(S, ord) { const q = S.teeQ[ord]; if (q.length) S.groups[q[0] - 1].wake = 0; }
function release(S, g) {
  let i = S.queue.indexOf(g.id); if (i >= 0) S.queue.splice(i, 1);
  for (const ord in S.teeQ) { i = S.teeQ[ord].indexOf(g.id); if (i >= 0) S.teeQ[ord].splice(i, 1); if (S.busy[ord] === g.id) S.busy[ord] = 0; stir(S, ord); }
}
/* YOUR COURSE'S NAME AND COLOURS (config brand): what is saved, cleaned, and the command that changes one */
export function cleanName(v, cfg) {
  let out = '';
  for (const ch of String(v || '')) if (/[A-Za-z0-9 .'&]/.test(ch) && out.length < cfg.brand.nameMax) out += ch;
  return out.replace(/\s+/g, ' ').trim();
}
export function brandOf(b, cfg) {
  const B = cfg.brand, v = b && typeof b === 'object' ? b : {};
  return { name: cleanName(v.name, cfg), club: B.club[v.club] ? v.club : 'orange', roof: B.roof[v.roof] ? v.roof : 'green', wall: B.wall[v.wall] ? v.wall : 'cream' };
}
function brand(S, ctx, key, val) {
  const B = ctx.cfg.brand;
  if (key === 'name') S.brand.name = cleanName(val, ctx.cfg);
  else if ((key === 'club' || key === 'roof' || key === 'wall') && B[key][val]) S.brand[key] = val;
  else return;
  if (ctx.fx) ctx.fx('brand', 0, 0, key);
}

/* DECOR YOU PLACE (config decor). A piece goes where nothing else is: off every hole's line and green, every
   path, the buildings, the pads, the obstacles still standing and the other pieces. '' when it fits, or why not. */
const segTo = (x, y, a, b) => segDist(x, y, a.x, a.y, b.x, b.y);
const inRect = (x, y, o, pad) => x > o.x - o.w / 2 - pad && x < o.x + o.w / 2 + pad && y > o.y - o.d / 2 - pad && y < o.y + o.d / 2 + pad;
export function decoCheck(S, ctx, kind, x, y) {
  const cfg = ctx.cfg, D = cfg.decor, K = D.kinds[kind], map = ctx.map, b = map.bounds;
  if (!K || !(x === x) || !(y === y)) return 'bad';
  if (S.deco.length >= D.max) return 'full';
  const r = K.r + D.keep;
  if (x < b.x0 + 4 || x > b.x1 - 4 || y < b.y0 + 4 || y > b.y1 - 4 || (map.road && y < map.road.y + map.road.w / 2 + r + 2)) return 'edge';
  for (const h of S.holes || map.holes) {
    const ln = h.line;
    if (dist(x, y, ln[ln.length - 1].x, ln[ln.length - 1].y) < map.draw.greenR + 2 + r) return 'hole';
    for (let k = 1; k < ln.length; k++) if (segTo(x, y, ln[k - 1], ln[k]) < map.draw.fairwayHalf + 1.5 + r) return 'hole';
  }
  const P = map.paths, N = {};
  if (P) {
    for (const k in P.nodes) N[k] = P.nodes[k];
    for (const ord in ctx.route.holes) { const h = ctx.route.holes[ord]; N['g' + ord] = h.green; N['t' + ord] = h.wait; }
    for (const e of P.edges.split(' ')) { if (!e) continue; const [a, c] = e.split('-'); if (N[a] && N[c] && segTo(x, y, N[a], N[c]) < 1.4 + r) return 'path'; }
  }
  for (const o of [map.clubhouse, map.shed, map.parking, map.range]) if (o && inRect(x, y, o, r + 1.5)) return 'building';
  for (const o of [map.puttingGreen && { x: map.puttingGreen.x, y: map.puttingGreen.y, r: map.puttingGreen.r + 1 }, { x: map.snackShack.x, y: map.snackShack.y, r: 4 }, { x: map.gardens.x, y: map.gardens.y, r: 4.5 }, { x: map.counter.x, y: map.counter.y, r: 3 }, { x: map.queue.x, y: map.queue.y, r: 3 }])
    if (o && dist(x, y, o.x, o.y) < o.r + r) return 'building';
  for (const pid in map.places) { const at = map.places[pid]; if (dist(x, y, at.x, at.y) < cfg.shift.padR + 1 + r) return 'pad'; }
  for (const o of map.obstacles || []) if (!S.cleared.includes(o.id) && dist(x, y, o.x, o.y) < 2.5 + r) return 'obstacle';
  for (const d of S.deco) if (dist(x, y, d[1], d[2]) < r + D.kinds[d[0]].r) return 'overlap';
  return '';
}
/* the look of every piece, into the design part of a review */
function decoLook(S, cfg) {
  let n = 0;
  for (const d of S.deco || []) n += cfg.decor.kinds[d[0]].look;
  const v = n * cfg.decor.lookEach;
  return v < cfg.decor.lookMax ? v : cfg.decor.lookMax;
}
/* placing and taking away: after hours only, a command each, so the server's replay builds what the player built */
function deco(S, ctx, kind, at) {
  const K = ctx.cfg.decor.kinds[kind], i = at.indexOf(':'), x = Math.round(+at.slice(0, i) * 10) / 10, y = Math.round(+at.slice(i + 1) * 10) / 10;
  if (S.phase !== 'after' || !K || i < 0 || S.cash < K.cost || decoCheck(S, ctx, kind, x, y)) return;
  S.cash -= K.cost; S.tally.spent += K.cost; S.deco.push([kind, x, y]); applyLevels(S, ctx.cfg);
  if (ctx.fx) ctx.fx('deco', x, y, kind);
}
function undeco(S, ctx, i) {
  if (S.phase !== 'after' || i < 0 || i >= S.deco.length) return;
  const d = S.deco.splice(i, 1)[0], back = Math.round(ctx.cfg.decor.kinds[d[0]].cost * ctx.cfg.decor.refund);
  S.cash += back; applyLevels(S, ctx.cfg);
  if (ctx.fx) ctx.fx('undeco', d[1], d[2], back);
}

/* TOURNAMENTS (config tourney): the name of the nth, and the day's leaderboard from every golfer who finished */
/* what staging the next Championship costs, with `n` already staged, on a usual day of `usual` */
export function champCost(cfg, n, usual) { const C = cfg.championship; let c = C.cost * usual; for (let i = 0; i < n && i < C.most; i++) c *= C.growth; return Math.max(1000, Math.round(c / 1000) * 1000); }
/* a name in a sentence: 'the Spring Classic', and one that has its own article keeps the only one ('The Championship' is 'The Championship');
   `bare` is the name with no article, for after 'our first' */
export const the = name => (/^the /i.test(name) ? name : 'the ' + name);
export const bareName = name => name.replace(/^the /i, '');
export const tourneyName = (cfg, n) => cfg.tourney.names[n % cfg.tourney.names.length];
function boardOf(S, cfg) {
  const T = cfg.tourney, rows = [];
  /* each golfer in the field gets the next name: the first and last lists step at different rates, so no two
     match until the field is bigger than both lists together */
  let j = S.no * 3;
  for (const g of S.groups) {
    for (let i = 0; i < g.size; i++, j++) {
      if (!g.tot) continue;
      const reg = i === 0 && g.reg ? castOf(cfg, g.reg) : null;
      rows.push({ name: reg ? reg.name : T.first[(j * 7) % T.first.length] + ' ' + T.last[(j * 11) % T.last.length] + '.', score: g.tot[i], reg: reg ? reg.id : null, id: g.id * 10 + i });
    }
  }
  rows.sort((a, b) => a.score - b.score || a.id - b.id);
  return rows.slice(0, T.board);
}

/* THE RIVAL (config rival): its star rating on day `no`, 0 before it opens, and what it does to your bookings */
export function rivalStars(cfg, no, tier) {
  const R = cfg.rival;
  if (no < R.fromDay) return 0;
  const v = R.start + R.perDay * (no - R.fromDay), cap = R.cap[tier] || R.cap.muni;   /* every chapter has its own cap */
  return Math.round((v < cap ? v : cap) * 100) / 100;
}
export function rivalPull(cfg, stars, rival) {
  if (!rival) return 1;
  return 1 + clamp((stars - rival) * cfg.rival.swing, -cfg.rival.loss, cfg.rival.gain);
}

/* MANAGER SITUATIONS (config situations). Their own seed stream, so the tee sheet is the same with or without
   them. One may come up at dawn: one whose need is met and that was not seen in the last `rest` days. */
export const situationOf = (cfg, id) => cfg.situations.list.find(x => x.id === id) || null;
function situationDay(S, cfg, course, no) {
  const C = cfg.situations, R5 = { rng: mixSeed(S.seed, 32452843) }, seen = (course.sits && Array.isArray(course.sits.seen) ? course.sits.seen : []);
  S.sits = { seen: seen.filter(v => Array.isArray(v) && no - (v[1] | 0) < C.rest).map(v => [String(v[0]), v[1] | 0]) };
  if (no < C.fromDay || rngNext(R5) >= C.chance) return;
  const met = Object.keys(S.regs).filter(id => !S.regs[id].off && isRegular(S, cfg, id));
  const can = C.list.filter(x => {
    if (S.sits.seen.some(v => v[0] === x.id)) return false;
    const n = x.need || {};
    if (n.staff && !course.staff[n.staff]) return false;
    if (n.pad && course.unlocks[n.pad] !== 'done') return false;
    if (n.tier && course.tier !== n.tier) return false;
    if (n.reg && !met.length) return false;
    return true;
  });
  if (!can.length) return;
  const x = can[Math.floor(rngNext(R5) * can.length)];
  S.sit = { id: x.id, pick: -1, reg: x.need && x.need.reg ? met[Math.floor(rngNext(R5) * met.length)] : null };
  S.sits.seen.push([x.id, no]);
}
/* A DECISION'S MONEY (config situations): a share of the usual day, to the nearest few dollars and never nothing */
export function payOf(S, cfg, share) { const st = cfg.situations.step; return share > 0 ? Math.max(st, Math.round(share * S.usual / st) * st) : 0; }
/* WHAT A CHOICE WOULD DO, for its button and never for a rule: each number as `choose` below would leave it */
export function stakesOf(S, cfg, i) {
  const x = S.sit ? situationOf(cfg, S.sit.id) : null, ch = x && x.choices[i]; if (!ch) return null;
  const f = ch.fx || {}, mean = d => { let t = 0; for (const o of S.open) t += d ? clamp(S.greens[o] + d, floorOf(S, cfg, o), 100) : S.greens[o]; return t / S.open.length; };
  return { cost: payOf(S, cfg, ch.cost), cash: payOf(S, cfg, f.cash), greens: f.greens ? [mean(0), mean(f.greens)] : null, reviews: f.reviews || [], stars: [S.stars, f.reviews ? starsOf(S.reviews.concat(f.reviews), cfg) : S.stars],
    groups: f.groups | 0, fee: f.fee || 1, pat: f.pat || 1, tip: f.tip || 1, love: f.love | 0, carts: f.carts | 0, baskets: f.baskets === undefined ? -1 : f.baskets };
}
/* the player's choice, before the gates close (or the first one, at close): what it does happens now */
function choose(S, ctx, i, auto) {
  const cfg = ctx.cfg, sit = S.sit, x = sit ? situationOf(cfg, sit.id) : null, ch = x && x.choices[i], cost = ch ? payOf(S, cfg, ch.cost) : 0;
  if (!ch || sit.pick >= 0 || (!auto && S.phase !== 'dawn' && S.phase !== 'open') || S.cash < cost) return;
  sit.pick = i;
  const f = ch.fx || {}, r = cfg.shift.tick, pay = payOf(S, cfg, f.cash);
  S.cash += pay - cost; S.tally.extras += pay; S.tally.spent += cost;
  if (f.greens) for (const o of S.open) S.greens[o] = clamp(S.greens[o] + f.greens, floorOf(S, cfg, o), 100);
  /* the groups a choice adds walk in one after another from the tap, or from the gates opening when it is made at dawn: nobody comes to a
     closed counter, so nobody's patience runs before there is anybody to serve them */
  const from = S.phase === 'dawn' ? Math.ceil(S.dawnS * r) : S.tick;
  if (f.groups) for (let k = 0; k < f.groups; k++) { const g = addGroup(S, cfg, from + (k + 1) * 20 * r); g.pm = cfg.golfers.types[g.type].patience; }
  if (f.reviews) { for (const v of f.reviews) S.reviews.push(v); S.stars = starsOf(S.reviews, cfg); }
  for (const k of ['fee', 'pat', 'tip']) if (f[k]) S.mods[k] *= f[k];
  if (f.carts) S.mods.carts += f.carts;
  if (f.love && sit.reg && S.regs[sit.reg]) S.regs[sit.reg].love = clamp(S.regs[sit.reg].love + f.love, 0, 100);
  if (f.baskets !== undefined) S.baskets = f.baskets;
  applyLevels(S, cfg);
  if (ctx.fx) ctx.fx('chose', 0, 0, i);
}

/* YOUR REGULARS (config regulars). Their own seed stream, so the tee sheet, sizes and kinds are the same
   with or without them. Today: meet the next one in the cast every meetEvery days, then hand up to maxDay of
   those not sitting out a group each, the one met today first. */
export const castOf = (cfg, id) => cfg.regulars.cast.find(c => c.id === id) || null;
function regularsDay(S, cfg, course, no) {
  const RG = cfg.regulars, R3 = { rng: mixSeed(S.seed, 104729) };
  S.regs = {}; S.regDay = [];
  const had = course.regs || {};
  for (const c of RG.cast) if (had[c.id]) S.regs[c.id] = { n: had[c.id].n | 0, love: had[c.id].love | 0, off: had[c.id].off | 0 };
  if (no < RG.fromDay) return;
  let met = 0;
  for (const c of RG.cast) if (S.regs[c.id]) met++;
  let fresh = null;
  /* a stranger today: nobody knows their name until they stop to chat after the round (regMood) */
  if (met < RG.cast.length && (no - RG.fromDay) % RG.meetEvery === 0) { fresh = RG.cast[met]; S.regs[fresh.id] = { n: 0, love: RG.love.start, off: 0 }; }
  const can = [];
  for (const c of RG.cast) {
    const r = S.regs[c.id];
    if (!r || c === fresh) continue;
    if (r.off) { if (no < r.off) continue; r.off = 0; if (r.love < RG.love.back) r.love = RG.love.back; S.regDay.push({ id: c.id, ev: 'back' }); }
    can.push(c);
  }
  const pick = fresh ? [fresh] : [];
  while (pick.length < RG.maxDay && can.length) pick.push(can.splice(Math.floor(rngNext(R3) * can.length), 1)[0]);
  const free = S.groups.filter(q => !q.critic);
  for (const c of pick) {
    if (!free.length) break;
    const q = free.splice(Math.floor(rngNext(R3) * free.length), 1)[0], gc = cfg.golfers;
    q.reg = c.id; q.type = c.type; q.pm = gc.types[c.type].patience; q.look = c.look;
    if (isRegular(S, cfg, c.id) && S.regs[c.id].love >= RG.love.friend && q.size < 4) { q.size++; q.golfers.push(rngPick(R3, gc.tierOdds)); }
  }
}
/* a regular's round moves their mood; a low mood sends them away for a few days, and some visits are a story */
export const isRegular = (S, cfg, id) => !!S.regs[id] && S.regs[id].n >= cfg.regulars.becomeAt;
function regMood(S, cfg, id, d) {
  const RG = cfg.regulars, r = S.regs[id];
  r.n++; r.love = clamp(r.love + d + (d > 0 ? S.fx.love : 0), 0, 100);   /* a charming crew warms a happy regular faster */
  /* the first round: they stop to chat, say who they are, and whether they'll be back. The visit that makes
     them a regular says so. */
  if (r.n === 1) S.regDay.push({ id, ev: 'hi', good: d > 0 });
  else S.regDay.push({ id, ev: d > 0 ? 'happy' : 'sad', n: r.n });
  if (r.n === RG.becomeAt) S.regDay.push({ id, ev: 'joined' });
  if (RG.arcs.includes(r.n) && r.n >= RG.becomeAt) S.regDay.push({ id, ev: 'arc', n: r.n });
  if (r.love < RG.love.away) { r.off = S.no + RG.love.awayDays + 1; S.regDay.push({ id, ev: 'away' }); }
}

/* One group's review: its stars into the rating (a critic's count several times), and a note the day's card can read. */
function review(S, g, cfg, stars, why) {
  const n = g.critic ? cfg.events.critic.weight : S.champ ? cfg.championship.weight : S.event === 'tourney' ? cfg.tourney.weight : 1;
  S.tally.revSum += stars; S.tally.revN++;
  for (let i = 0; i < n; i++) S.reviews.push(stars);
  S.stars = starsOf(S.reviews, cfg);
  S.notes.push({ id: g.id, type: g.type, critic: g.critic, size: g.size, stars, why, reg: g.reg });
}
function walkOff(S, g, ctx, why) {
  release(S, g); requeue(S, ctx); giveBack(S, g);
  if (g.paid) {
    /* a full refund, but never more than is in the till: cash cannot go below zero */
    const back = g.paid < S.cash ? g.paid : S.cash;
    S.cash -= back; S.tally.refunds += back; if (ctx.fx) ctx.fx('refund', g.x, g.y, back); g.paid = 0;
  }
  S.tally.walkOffs++;
  review(S, g, ctx.cfg, ctx.cfg.stars.walkOffReview, why);
  /* a stranger who walks off never stopped to chat: still a stranger, a little less keen, and may try again */
  if (g.reg && S.regs[g.reg].n === 0) S.regs[g.reg].love = clamp(S.regs[g.reg].love - ctx.cfg.regulars.love.walkOff, 0, 100);
  else if (g.reg) regMood(S, ctx.cfg, g.reg, -ctx.cfg.regulars.love.walkOff);
  if (ctx.fx) ctx.fx('walkoff', g.x, g.y, g.id);
  g.st = 'off'; g.path = walkway(ctx, g.x, g.y, ctx.map.gate); g.pi = 0; g.adv = S.tick;
}
function leave(S, g, ctx, finished) {
  /* a finished group walks to the shop (and settles up there), then out of the gate */
  g.st = finished ? 'leave' : 'off'; g.path = finished ? walkway(ctx, g.x, g.y, ctx.map.shopExit).concat([ctx.map.gate]) : walkway(ctx, g.x, g.y, ctx.map.gate); g.pi = 0; g.adv = S.tick;
  g.si = g.path.length - 2;
  if (!finished) giveBack(S, g);   // a finished group drives back and hands the keys in as it passes the shop (settle)
}
/* waiting on a tee: the commonest thing a group does, so it is asked first */
function teeWait(S, g, ctx, dt) {
  const q = S.teeQ[g.ord], first = g.hi === 0;
  if (q[0] === g.id && !S.busy[g.ord] && (!first || g.sent)
    && (!first || S.tick - S.lastTee[g.ord] >= S.fx.teeGap * S.sheet.k * ctx.cfg.shift.tick)) { q.shift(); teeOff(S, g, ctx); return; }
  g.hold = 0;
  if (first) { g.wt += dt; if (g.wt >= S.fx.patTee * g.pm) { walkOff(S, g, ctx, 'tee'); return; } }
  else { g.wo += dt; if (g.wo >= S.fx.patCourse) { walkOff(S, g, ctx, 'course'); return; } }
  if (S.lean) doze(S, g, ctx, q, first, dt);
}
/* A GROUP THAT CANNOT GO YET, in a replay: until when is counting all it does? `hold` says which wait step counts for it: 1 out on the
   course, 2 on the first tee and sent, 3 on the first tee and not sent (it wants the starter), 4 out on the course and wanting drinks. It
   is woken a tick before its patience, before it first wants drinks and before the watchdog; and at once when it is sent, served, is first in
   line with the hole free (stir), or anything it is measured against moves (applyLevels). Waking early changes nothing: it asks and goes back to waiting. */
function doze(S, g, ctx, q, first, dt) {
  const sh = ctx.cfg.shift, dog = g.adv + sh.watchdogS * sh.tick;
  let lim = first ? S.fx.patTee * g.pm : S.fx.patCourse, till = dog, dry = false;
  if (!first && g.bev !== g.hi && S.bevUp) { dry = g.wo >= S.fx.bevMin; if (!dry && S.fx.bevMin < lim) lim = S.fx.bevMin; }
  if (q[0] === g.id && !S.busy[g.ord]) {
    if (!first) return;
    if (g.sent) till = Math.min(till, S.lastTee[g.ord] + Math.floor(S.fx.teeGap * S.sheet.k * sh.tick));   // only the gap behind the last group holds it
  }
  const n = quiet(first ? g.wt : g.wo, lim, dt);
  if (n < 1) return;
  g.wake = Math.min(till, S.tick + n + 1); g.hold = first ? (g.sent ? 2 : 3) : dry ? 4 : 1;
}
function updateGroup(S, g, ctx, dt) {
  if (g.st === 'teeWait') { teeWait(S, g, ctx, dt); return; }
  const cfg = ctx.cfg, gc = cfg.golfers, sh = cfg.shift, st = g.st;
  const speed = g.cart ? sh.golferCart : sh.golferWalk;
  if (st === 'toQueue') { if (walk(g, speed, dt)) { g.st = 'queue'; g.adv = S.tick; } }
  else if (st === 'queue') { walk(g, speed, dt); g.wc += dt; if (g.wc >= S.fx.patCounter * g.pm) walkOff(S, g, ctx, 'counter'); }
  else if (st === 'toKeys') { if (walk(g, speed, dt)) { g.st = 'keys'; g.adv = S.tick; } }
  else if (st === 'keys') { g.wk += dt; if (g.wk >= cfg.economy.keysWaitS) { g.mk = 1; giveBack(S, g); toTee(S, g, ctx); } }      // nobody came: they walk the round
  else if (st === 'toSnack') { if (stroll(S, g, speed, dt, ctx)) { g.st = 'snack'; g.adv = S.tick; } }
  else if (st === 'snack') { g.ws += dt; if (g.ws >= cfg.economy.snackWaitS) { g.ms = 1; toNext(S, g, ctx); } }  // nobody came: they go on hungry
  else if (st === 'toHalfway') { if (stroll(S, g, speed, dt, ctx)) { g.st = 'halfway'; g.adv = S.tick; } }
  else if (st === 'halfway') { g.wh += dt; if (g.wh >= cfg.economy.halfwayWaitS) { g.mh = 1; if (ctx.fx) ctx.fx('unfed', g.x, g.y, g.id); toNext(S, g, ctx); } }  // and the sale is lost
  else if (st === 'toTee' || st === 'toNext') {
    if (stroll(S, g, speed, dt, ctx)) { g.st = 'teeWait'; g.adv = S.tick; S.teeQ[g.ord].push(g.id); if (S.lean) doze(S, g, ctx, S.teeQ[g.ord], g.hi === 0, dt); }
  }
  else if (st === 'play') {
    const h = ctx.route.holes[g.ord];
    onLine(h, (S.tick - g.t0) / (g.t1 - g.t0), TMP); g.x = TMP.x; g.y = TMP.y;
    if (S.tick >= g.t1) holeOut(S, g, ctx);
  }
  else if (st === 'leave') {
    const was = g.pi;
    const done = walk(g, speed, dt, S);
    if (was <= g.si && g.pi > g.si) settle(S, g, ctx);
    if (done) g.st = 'gone'; else if (S.lean) hurry(S, g, ctx);
  }
  else if (st === 'off') { if (stroll(S, g, speed, dt, ctx)) g.st = 'gone'; }
}
function teeOff(S, g, ctx) {
  if (g.ord === S.shut) { S.lastTee[g.ord] = S.tick; stir(S, g.ord); goOn(S, g, ctx); return; }   // their first tee is closed: sent off as ever, and straight on to the next
  const cfg = ctx.cfg, gc = cfg.golfers, h = ctx.route.holes[g.ord], r = cfg.shift.tick;
  S.busy[g.ord] = g.id; g.st = 'play'; g.adv = S.tick;
  if (g.hi === 0) S.lastTee[g.ord] = S.tick;
  const geom = ctx.geoms[g.ord];
  g.shots = S.lean ? null : [];
  const strokes = [];
  for (let i = 0; i < g.size; i++) {
    const shots = g.shots ? [] : null, n = holeStrokes(S, geom, cfg.shot.tiers[g.golfers[i]], cfg, shots, null);   // a replay keeps no picture of the shots
    strokes.push(n); if (shots) g.shots.push(shots);
    if (n === 1) S.tally.aces++;
  }
  g.scores.push(strokes);
  const secs = gc.holeS[h.par] * S.paceK * gc.sizeFactor[g.size - 1] * Math.min(S.fx.slowest, gc.paceFactor[g.pace]) * gc.types[g.type].pace * (g.cart ? S.fx.pace : g.cad ? S.fx.cadPace : 1) * S.fx.swift * (1 + (S.slow[g.ord] || 0)) * (stepNow(S, cfg, g.ord) > 1 && g.golfers.includes('beginner') ? 1 + cfg.economy.holeSteps.lost : 1);
  g.t0 = S.tick; g.t1 = S.tick + Math.max(1, Math.round(secs * r));
  g.x = h.tee.x; g.y = h.tee.y; g.wake = Math.min(g.t1, S.tick + cfg.shift.watchdogS * r); g.hold = 0;
  if (ctx.fx) ctx.fx('tee', h.tee.x, h.tee.y, g.id);
}
function holeOut(S, g, ctx) {
  /* every golfer's feet, spikes and ball mark (config economy.turf) */
  { const o = g.ord, was = S.greens[o], n = S.trod[o], now = was - (wearOf(ctx.cfg, n + g.size) - wearOf(ctx.cfg, n)) * S.fx.soft, low = stepNow(S, ctx.cfg, o) >= 3 ? ctx.cfg.economy.holeSteps.floor : 0; S.greens[o] = now > low ? now : low; S.trod[o] = n + g.size; S.wore[o] += was - S.greens[o]; }
  S.busy[g.ord] = 0; stir(S, g.ord); g.shots = null;
  goOn(S, g, ctx);
}
/* ON TO THE NEXT HOLE, past one that is closed (S.shut), or home. A closed hole keeps its place in the plan, so the starting tees, the sheet and the paths
   are the same as ever: a group walks by it and never stops there, so nobody can be left waiting on one. */
function goOn(S, g, ctx) {
  const plan = ctx.route.plan, was = g.hi, all = g.n || plan.length;
  g.hi++; g.adv = S.tick;
  if (S.shut && g.hi < all && plan[(g.s + g.hi) % plan.length] === S.shut) g.hi++;
  if (g.hi >= all) {
    const tot = [];
    for (let i = 0; i < g.size; i++) { let t = 0; for (const s of g.scores) t += s[i]; tot.push(t); }
    g.tot = tot;
    leave(S, g, ctx, true);
    if (S.lean) hurry(S, g, ctx);
    return;
  }
  g.ord = plan[(g.s + g.hi) % plan.length];
  /* the turn: the group stops at the snack shack after the hole of its round that finishes nearest it (never its last) */
  const at = S.fx.snack > 0 ? turnOf(ctx, g.s, g.n) : 0;
  if (at > was && at <= g.hi) { g.st = 'toSnack'; g.ws = 0; g.path = walkway(ctx, g.x, g.y, ctx.map.snack.spot); g.pi = 0; }
  else {
    const mid = S.fx.halfway > 0 ? halfOf(ctx, g.s, g.n) : 0;
    if (mid > was && mid <= g.hi) { g.st = 'toHalfway'; g.wh = 0; g.path = walkway(ctx, g.x, g.y, ctx.map.halfway.spot); g.pi = 0; }
    else toNext(S, g, ctx);
  }
  if (S.lean) setOff(S, g, ctx, S.tick + 1);   // this tick is spent
}
/* A finished group passes the shop: the review, the tip, the day's numbers. */
function settle(S, g, ctx) {
  const cfg = ctx.cfg, gc = cfg.golfers, ty = gc.types[g.type], rc = g.reg ? castOf(cfg, g.reg) : null, r = cfg.shift.tick;
  const w = rc ? cfg.regulars.likes[rc.likes].w : ty.weights || cfg.stars.weights;
  let cond = 0;
  for (const ord of S.play) cond += S.greens[ord];
  cond = rateGreens(cfg, cond / S.play.length);
  const service = 1 - (g.wc / (S.fx.patCounter * g.pm) + g.wt / (S.fx.patTee * g.pm)) / 2;
  const pace = 1 - g.wo / S.fx.patCourse;
  /* golfers who can play rate a course with real sand higher (config economy.holeSteps) */
  let can = 0; if (S.fx.sand > 0) for (const t of g.golfers) if (cfg.economy.holeSteps.good.includes(t)) can++;
  const keen = cfg.economy.holeSteps.keen * S.fx.sand * can / g.size;
  const fair = clamp(w.condition * cond + w.pace * pace + w.service * service + w.design * S.fx.design - cfg.stars.missPenalty * (g.mk + g.ms + g.mh) + (g.ms || g.mh ? 0 : S.fx.fed) + keen, 0, 1), paid = priceOf(cfg, S.price).score * (S.price > 0 ? 1 - S.fx.worth : 1);
  /* a lesson that helped, and one that did not (config pro) */
  let lesson = 0, duds = 0; if (g.pp | g.sp) for (let i = 0; i < g.size; i++) for (let k = 0; k < 2; k++) { const b = 1 << i; if ((k ? g.sp : g.pp) & b) { if ((k ? g.sb : g.pb) & b) { lesson -= cfg.pro.bad / g.size; duds++; } else lesson += cfg.pro.good / g.size; } }
  const score = clamp(fair + paid + lesson, 0, 1);
  const tip = Math.round(g.paid * S.fx.tipMax * score * ty.tip * (g.cad ? cfg.economy.upgrades.caddies.tip : 1) * (rc && isRegular(S, cfg, g.reg) ? 1 + cfg.regulars.tip * S.regs[g.reg].love / 100 : 1));
  /* what the review says: happy, or the worst of the day (a service they went without, if nothing else was poor) */
  let why = 'great';
  if (score < cfg.stars.happy) {
    why = cond <= pace && cond <= service ? 'greens' : pace <= service ? 'pace' : 'wait';
    const low = cond < pace ? (cond < service ? cond : service) : (pace < service ? pace : service);
    if (low >= cfg.stars.happy || (g.mk + g.ms + g.mh > 0 && low >= 0.5)) why = g.mk ? 'keys' : g.ms ? 'snack' : g.mh ? 'halfway' : 'plain';
    if (fair >= cfg.stars.happy) why = 'price';   /* a fair day's round, at a fee that was not */
    if (duds && score - lesson >= cfg.stars.happy || duds && -lesson >= 1 - fair) why = 'lesson';   /* or one a poor lesson spoiled */
  }
  S.cash += tip; S.tally.tips += tip;
  /* the 19th Hole, after any round. (The Halfway House is paid where it is handed over: ringDo) */
  if (S.fx.bar > 0) extra$(S, ctx, Math.round(g.size * S.fx.bar * ty.spend), ctx.map.late.bar);
  review(S, g, cfg, Math.round((1 + 4 * score) * 10) / 10, why);
  if (rc) { regMood(S, cfg, g.reg, score >= cfg.stars.happy ? cfg.regulars.love.happy : -cfg.regulars.love.sad); if (S.regs[g.reg].n === 1 && ctx.fx) ctx.fx('met', ctx.map.shopExit.x, ctx.map.shopExit.y, g.id); }
  S.tally.rounds++; S.tally.golfers += g.size; S.tally.roundS += (S.tick - g.check) / r;
  if (g.cad) S.tally.led++;
  if (g.cart) { S.tally.rode++; S.tally.rodeS += (S.tick - g.check) / r; }
  giveBack(S, g);
  if (!S.shut && (!g.n || g.n === ctx.route.plan.length)) for (const t of g.tot) if (!S.tally.low || t < S.tally.low) S.tally.low = t;   // a full round: a nine is no course record, nor one with a hole closed
  if (ctx.fx) ctx.fx('tip', ctx.map.shopExit.x, ctx.map.shopExit.y, tip);
}

/* ---- the end of a shift ---- */

function startsOf(cfg, tier, p) {
  const n = p.length, once = new Set(p).size === n, at = p.indexOf(n === 18 ? 10 : 4);   // eighteen open: the 10th tee
  return (cfg.economy.tiers[tier] || {}).tees === 2 && once && n >= 6 && at > 0 ? [0, at] : [0];
}
export function makeCtx(course, cfg, map, plain) {   // plain: the day's caches off (startShift)
  map = landMap(map, course);
  const open = course.holes.filter(h => h.open).map(h => h.ord), built = holesOf(map, course.layouts, course.designs, cfg), route = buildRoute(map, open, built), geoms = {};
  for (const h of built) geoms[h.ord] = geomOf(h, (course.levels && course.levels['hole_' + h.ord] | 0) - 1, cfg, map);
  decimals('geom', geoms[built[0].ord], ['half']);
  /* A SECOND STARTING TEE. A public course sends groups off the 4th tee (beside the clubhouse, map.teeRing2)
     as well as the first. A group starting there plays the round from that hole, wrapping. */
  route.starts = startsOf(cfg, course.tier, route.plan); route.turns = []; route.halfs = [];
  return { cfg, map, route, geoms, net: null, walks: plain ? null : new Map(), strides: { walk: new Map(), cart: new Map() }, spots: [], hireList: null, asks: null, fx: null };   // net: the walks' network, worked out when first needed (netOf)
}
/* the fields of a course that endShift always sets, from the day and never from the copy. A new one is only added here once it is set there on every night. */
const ANEW = new Set(['levels', 'staff', 'crew', 'pools', 'posts', 'work', 'pg', 'baskets', 'cash', 'reviews', 'stars', 'shiftsFiled', 'layouts', 'tier', 'designs', 'cleared', 'records', 'sits', 'members', 'deco', 'brand', 'wardrobe', 'tourney', 'regs', 'season', 'miles', 'sig']);
export function endShift(S, ctx, course) {
  const cfg = ctx.cfg, t = S.tally;
  const result = {
    no: S.no, seed: S.seed, v: S.v, rounds: t.rounds, golfers: t.golfers,
    cash: t.fees - t.refunds + t.tips + t.extras, fees: t.fees - t.refunds, tips: t.tips, extras: t.extras, spent: t.spent,
    upgrades: t.upgrades, hires: t.hires, walkOffs: t.walkOffs, avgRoundS: t.rounds ? Math.round(t.roundS / t.rounds * 10) / 10 : 0, low: t.low, aces: t.aces,
    event: S.event, bonus: t.bonus, tier: S.tier, opened: [], rival: S.rival,
    stars0: S.stars0, stars: S.stars, goal: S.goal, goalMet: t.fees - t.refunds + t.tips + t.extras >= S.goal,
    stuck: t.stuck, cutOff: t.cutOff, cashAfter: S.cash, ticks: S.tick, lessons: t.lessons, pupils: t.pupils, duds: t.duds, gear: t.gear,
    /* THE CARTS' DAY: groups that rode, how long they and the walkers took, what the riders paid, and who found no tee time */
    carts: S.fx.fleet, rode: t.rode, led: t.led, rodeS: t.rode ? Math.round(t.rodeS / t.rode * 10) / 10 : 0, walkedS: t.rounds > t.rode ? Math.round((t.roundS - t.rodeS) / (t.rounds - t.rode) * 10) / 10 : 0, rentals: t.rentals, times: S.sheet.cap, full: S.full,
    /* THE GREENS' DAY, a green on average: golfers over it, points they took, points mended, where it opened and closed; and how many were not cut at dawn */
    greens: greensDay(S)
  };
  /* a copy of the course, its fields in their own order. What the night writes anew below, whatever it was, only keeps its place (ANEW) */
  const next = S.plain ? JSON.parse(JSON.stringify(course)) : {}; if (S.plain) delete next.news; else for (const k in course) if (course[k] !== undefined && k !== 'news') next[k] = ANEW.has(k) ? 0 : typeof course[k] === 'object' && course[k] ? JSON.parse(JSON.stringify(course[k])) : course[k];   // (the news was told this morning: toSteps)
  next.levels = Object.assign({}, S.levels); next.staff = Object.assign({}, S.staff);
  /* RECRUITING: who holds each job; the ads out today bring their candidates tomorrow morning */
  next.crew = {}; for (const k in S.crew) if (S.staff[k]) next.crew[k] = Object.assign({}, S.crew[k]);
  next.pools = {}; for (const k in S.pools) next.pools[k] = { c: S.pools[k].c.map(c => Object.assign({}, c)) };
  for (const k in S.posts) next.pools[k] = { c: candidates(cfg, S.seed, S.no, k, S.posts[k]) };
  next.posts = {};
  /* days on the job, kept for each hire (a level is bought with training, not earned by time: the owner, 2026-12-03) */
  { const work = Object.assign({}, course.work); result.promoted = [];
    for (const role in S.staff) if (course.staff && course.staff[role]) work[role] = (work[role] | 0) + 1;
    next.work = work; }
  next.pg = S.pg < 0 ? 0 : clamp(S.pg - cfg.stars.greenDecay, 0, 100);
  next.baskets = S.staff.range_hand ? cfg.economy.rangeBaskets : S.baskets;
  next.cash = S.cash; next.reviews = S.reviews.slice(-cfg.stars.window); next.stars = S.stars; next.shiftsFiled = S.no;
  /* a building still going up, and a hole whose plot is mown clear, are done by morning. Whoever comes with it is there by then too */
  for (const id in S.pads) if (S.pads[id].st === 'building') { const role = comesWith(cfg, id); if (role && !next.staff[role]) { next.staff[role] = 1; next.crew[role] = newcomer(cfg, S.seed0, S.no, role, next.crew); } }
  for (const id in S.pads) { const st = S.pads[id].st; if (st !== 'open') next.unlocks[id] = st === 'building' ? 'done' : st; }
  next.layouts = Object.assign({}, S.layouts); next.tier = S.tier; next.designs = Object.assign({}, S.designs); next.cleared = S.cleared.slice();
  /* THE CHAMPIONSHIP: how the day's reviews averaged, and the tour's bonus for one to remember */
  const champ = S.champ ? { avg: t.revN ? Math.round(t.revSum / t.revN * 100) / 100 : 0, great: false, bonus: 0, n: (S.tourney.bn | 0) + 1 } : null;
  if (champ && champ.avg >= cfg.championship.great) { champ.great = true; champ.bonus = tourneyPay(S, cfg, true, S.usual).bonus; next.cash += champ.bonus; }
  /* the records this day may have broken */
  { const rec = recordsOf(course.records), n = String(S.open.length);
    rec.rounds += t.rounds; rec.golfers += t.golfers; rec.aces += t.aces;
    if (t.low && (!rec.low[n] || t.low < rec.low[n])) rec.low[n] = t.low;
    if (result.cash > rec.cash) rec.cash = result.cash;
    if (result.goalMet) { rec.wins++; rec.streak++; } else rec.streak = 0;
    if (rec.streak > rec.best) rec.best = rec.streak;
    if (S.event === 'tourney') rec.tourneys++;
    if (champ && champ.great) rec.champs++;
    if (S.stars > rec.stars) rec.stars = Math.round(S.stars * 100) / 100;
    next.records = rec; }
  next.sits = { seen: S.sits.seen.map(v => v.slice()) };
  /* MEMBERS: the day's reviews win them or lose them; a course that has just gone Semi-Private gets its first */
  { const M = cfg.members, today = S.reviews.slice(course.reviews.length);
    let m = S.members, avg = 0; for (const v of today) avg += v; avg = today.length ? avg / today.length : 0;
    if (tierRank(cfg, S.tier) >= tierRank(cfg, M.from)) {
      if (m === 0) m = M.start;
      else if (today.length && avg >= M.happy) m += Math.round(M.join * (S.stars > 3 ? S.stars - 3 : 0));
      else if (today.length && avg < M.sad) m -= M.leave;
      const cap = seatsOf(S, cfg); m = m < 0 ? 0 : m > cap ? cap : m;
    }
    next.members = m; result.members = m; result.members0 = S.members; result.dues = t.dues; result.events = t.events; result.gate = t.gate; }
  next.records.told = toldOf(course, cfg) | tellsOf(course, next, result, cfg);
  if (S.sit) result.sit = { id: S.sit.id, pick: S.sit.pick, reg: S.sit.reg };
  next.deco = S.deco.map(d => d.slice()); next.brand = Object.assign({}, S.brand); next.wardrobe = { wear: Object.assign({}, S.wardrobe.wear), owned: S.wardrobe.owned.slice() };
  next.tourney = { next: S.tourney.next > S.no ? S.tourney.next : 0, n: S.tourney.n + (S.event === 'tourney' ? 1 : 0), last: S.event === 'tourney' ? S.no : S.tourney.last,
    big: S.tourney.big > S.no ? S.tourney.big : 0, bn: (S.tourney.bn | 0) + (S.champ ? 1 : 0), bl: S.champ ? S.no : S.tourney.bl | 0 };
  if (S.event === 'tourney') { let par = 0; for (const h of S.holes) if (S.open.includes(h.ord)) par += h.par; result.tourney = { name: S.champ ? cfg.championship.name : tourneyName(cfg, S.tourney.n), par, board: boardOf(S, cfg) }; if (champ) result.tourney.champ = champ; }
  next.regs = {}; for (const id in S.regs) next.regs[id] = { n: S.regs[id].n, love: S.regs[id].love, off: S.regs[id].off };
  result.regs = S.regDay.slice();
  for (const id in cfg.economy.pads) {
    const pad = cfg.economy.pads[id], h = pad.kind === 'hole' ? next.holes.find(x => x.ord === pad.hole) : null;
    if (!h || next.unlocks[id] !== 'done' || h.open) continue;
    const all = ctx.map.layouts[pad.hole];
    if (all && !next.layouts[pad.hole]) next.layouts[pad.hole] = 'classic';    // bought before there was a choice
    h.open = true; h.green = cfg.economy.turf.fine - cfg.stars.greenDecay; result.opened.push(pad.hole);   // a new green is a good one: nobody has walked on it
  }
  /* A SIGNATURE HOLE being made: another day of the works, and it opens in the morning when they are done */
  const night = next.sig = { own: S.sig.own.slice(), ord: S.sig.ord, left: S.sig.left }; if (S.sig.names) night.names = Object.assign({}, S.sig.names);
  { const up = sigNight(next.sig, S.shut > 0); if (S.shut) result.shut = S.shut; if (up) result.sig = up; }
  /* THE SEASON: each day's close counts toward its average; the last day of a season awards it */
  { const Z = cfg.seasons, had = course.season && typeof course.season === 'object' ? course.season : { sum: 0, days: 0 };
    const sea = { sum: (Number(had.sum) || 0) + S.stars, days: (had.days | 0) + 1 };
    if (S.no % Z.length === 0) {
      const avg = Math.round(sea.sum / sea.days * 100) / 100, bar = Z.bar[S.tierDay] || Z.bar.muni, won = avg >= bar, full = Z.prize[S.tierDay] || Z.prize.muni;   /* the chapter the day was played in */
      const prize = won ? full : Math.round(full * Z.runnerUp / 5) * 5;
      next.cash += prize; result.season = { n: S.no / Z.length, avg, won, prize, bar };
      const rec = next.records; rec.seasons = (rec.seasons | 0) + 1; if (won) { rec.coty = (rec.coty | 0) + 1; if (S.tierDay === cfg.clubs.tier) rec.tour = (rec.tour | 0) + 1; }
      next.season = { sum: 0, days: 0 };
    } else next.season = sea; }
  /* MILESTONES reached tonight pay their reward (a course keeps the list of those it has: each pays once). A course from
     before milestones counts what it had this morning as had. */
  { const had = Array.isArray(course.miles) ? course.miles : milestonesOf(course, cfg), now = milestonesOf(next, cfg), got = now.filter(id => !had.includes(id));
    let pay = 0; for (const id of got) pay += cfg.milestones.list.find(m => m.id === id).reward;
    next.miles = had.concat(got); next.cash += pay; result.miles = got; result.milesPay = pay; }
  /* a hole plays at its layout's par, including one rebuilt to another layout after hours */
  for (const h of next.holes) { const all = ctx.map.layouts[h.ord]; if (h.open && all && all[next.layouts[h.ord]]) h.par = all[next.layouts[h.ord]].par; }
  for (const h of next.holes) if (h.open && S.greens[h.ord] !== undefined) {   // a hole that opens tonight keeps its plot's numbers
    h.green = Math.round(clamp(S.greens[h.ord] - cfg.stars.greenDecay * S.fx.soft, floorOf(S, cfg, h.ord), 100) * 10) / 10;
    h.fairway = clamp(h.fairway - cfg.stars.fairwayDecay, 0, 100);
    if (h.ord === S.shut) h.green = cfg.economy.turf.fine;   // the crew has it in hand, and it opens new
  }
  /* THE CLUBS. This club's usual day and its manager are kept. The club you are not at has its day (awayDay) and
     sends its take here. Land bought today is a new club, bare, and a Legacy star. If you travel tonight the two
     change places: tomorrow starts at the other, and this one becomes `away`. */
  { const C = cfg.clubs;
    next.price = S.priceNext;
    next.land = S.land; next.gm = S.gm; next.days = (typeof course.days === 'number' && course.days >= 0 ? course.days | 0 : course.shiftsFiled | 0) + 1;
    next.take = takeAfter(S, cfg, result.cash);
    next.legacy = course.legacy | 0;
    if (next.away) { const a = awayDay(next.away, cfg); next.cash += a.income; result.away = a; }
    if (S.landNew && !next.away) {
      const other = S.land === 'links' ? 'home' : 'links', made = newCourse(cfg, ctx.map.lands[other], course.seed);
      made.land = other; made.gm = 0; made.take = 0; made.days = 0;
      next.away = clubOf(made); next.legacy++; result.opened2 = other;
    }
    if (S.travel && next.away) {
      const there = next.away, here = clubOf(next), moved = {};
      for (const k of CLUB_SHARED) if (k !== 'away' && next[k] !== undefined) moved[k] = next[k];
      Object.assign(moved, there); moved.away = here;
      result.travel = there.land;
      for (const k in next) delete next[k];
      Object.assign(next, moved);
    } }
  /* Canonical: a course that came back from the database has its keys in another order. */
  result.checksum = checksum(JSON.stringify([result, next.cash, next.stars, Object.keys(next.unlocks).sort().map(k => [k, next.unlocks[k]]), Object.keys(next.levels).sort().map(k => [k, next.levels[k]]), Object.keys(next.staff).sort().map(k => [k, next.staff[k]]), Object.keys(next.work).sort().map(k => [k, next.work[k]]), next.pg, next.baskets,
    next.holes.map(h => [h.ord, h.open, h.par, h.green, h.fairway]), Object.keys(next.layouts).sort().map(k => [k, next.layouts[k]]), next.tier, Object.keys(next.designs).sort().map(k => [k, next.designs[k]]), next.cleared.slice().sort(), Object.keys(next.regs).sort().map(k => [k, next.regs[k].n, next.regs[k].love, next.regs[k].off]), [next.tourney.next, next.tourney.n, next.tourney.last], next.deco, [next.brand.name, next.brand.club, next.brand.roof, next.brand.wall], Object.keys(next.wardrobe.wear).sort().map(k => [k, next.wardrobe.wear[k]]), next.wardrobe.owned.slice().sort(), next.sits.seen.map(v => v.join(':')), next.members, JSON.stringify(Object.keys(next.crew).sort().map(k => [k, next.crew[k]])), JSON.stringify(Object.keys(next.pools).sort().map(k => [k, next.pools[k].c])), next.miles.slice().sort(), [next.season.sum, next.season.days, next.records.seasons | 0, next.records.coty | 0], [next.records.cash, next.records.rounds, next.records.golfers, next.records.aces, next.records.wins, next.records.streak, next.records.best, next.records.tourneys, next.records.stars, Object.keys(next.records.low).sort().map(k => [k, next.records.low[k]])],
    [next.land, next.gm, next.take, next.days, next.legacy, next.price | 0, [night.own, night.ord, night.left], next.records.tour | 0, next.away ? [next.away.land, next.away.cash, next.away.stars, next.away.gm | 0, next.away.take | 0, next.away.days | 0] : 0]]));
  return { result, course: next };
}

function greensDay(S) {
  const n = S.play.length, av = o => { let t = 0; for (const ord of S.play) t += o[ord]; return Math.round(t / n * 10) / 10; };
  return { golfers: av(S.trod), wore: av(S.wore), mended: av(S.mended), open: Math.round(S.tally.green0 * 10) / 10, close: av(S.greens), rough: S.rough.length, shy: S.shy };
}
/* A whole shift from its command log, with nobody at the controls: what the
   server runs to check a filed shift. Returns null on a log it will not run. */
/* THE COMMANDS A FILED SHIFT MAY HOLD. Every command a player can give is here; only the debug tools ('cash',
   'spawn') are not. A new player command that is not added here makes every day that uses it unsaveable
   (2026-12-01: decor, names and shapes were missed), so a test files a shift with each one. */
export const FILED = ['dir', 'goto', 'exit', 'buy', 'end', 'design', 'deco', 'undeco', 'brand', 'shape', 'choose', 'wear', 'travel', 'price'];
/* RESUME A DAY IN PROGRESS (the owner, 2026-12-01: "auto saving ... so you don't lose progress"). The page keeps the
   day's command log and its tick on the device; a reload runs the same shift up to that tick, so the player is back
   exactly where they were. Same checks as the replay. Null when the log does not fit. */
export function resume(course, log, tick, cfg, map) {
  if (!Array.isArray(log) || log.length > 6000 || !Number.isInteger(tick) || tick < 0) return null;
  const ctx = makeCtx(course, cfg, map), S = startShift(course, cfg, map), sh = cfg.shift;
  const cap = (sh.dawnS + sh.openS + sh.closeMaxS + sh.afterMaxS) * sh.tick + 10;
  if (tick > cap) return null;
  let last = 0;
  for (const c of log) {
    if (!Array.isArray(c) || c.length < 2 || c.length > 4 || !Number.isInteger(c[0]) || c[0] < last || c[0] > tick || !FILED.includes(c[1])) return null;
    last = c[0]; S.log.push(c); S.pending.push(c);
  }
  while (!S.done && S.tick < tick) step(S, ctx);
  return S.done ? null : { S, ctx };
}
/* `plain` is the slow way, tick by tick with every cache off: for the tests, which hold the two to the same day */
export function replay(course, log, cfg, map, maxLog, plain) {
  if (!Array.isArray(log) || log.length > (maxLog || 6000)) return null;
  const ctx = makeCtx(course, cfg, map, plain), S = startShift(course, cfg, map, !plain, plain), sh = cfg.shift;
  const cap = (sh.dawnS + sh.openS + sh.closeMaxS + sh.afterMaxS) * sh.tick + 10;
  let last = 0;
  for (const c of log) {
    if (!Array.isArray(c) || c.length < 2 || c.length > 4 || !Number.isInteger(c[0]) || c[0] < last || c[0] > cap) return null;
    if (!FILED.includes(c[1])) return null;   // a debug tool's shift is never filed
    last = c[0];
    S.pending.push(c);
  }
  while (!S.done && S.tick <= cap) if (plain || !coast(S, ctx)) step(S, ctx);
  if (!S.done) return null;
  return endShift(S, ctx, course);
}

/* ---- the goal line: the next thing to do, always ---- */

const money = n => '$' + n;
const SAY = {
  checkin: ['Check in the group. Stand at the counter.', 'A group is at the counter. Drive back.'],
  sendoff: ['Send the group off. Stand by tee 1.', 'A group is on tee 1. Drive over.'],
  sendoff2: ['Send the group off. Stand by tee {tee}.', 'A group is on tee {tee}. Drive over.'],   // the 4th, or the 10th with all eighteen open
  keys: ['Hand out cart keys. Stand at the barn.', 'A group wants cart keys. Drive over.'],
  snack: ['Serve the group. Stand at the Snack Shack.', 'A group is at the Snack Shack. Drive over.'],
  halfway: ['Serve the group. Stand at the Halfway House.', 'A group is at the Halfway House. Drive over.'],
  bev: ['Take drinks to the waiting group. Stand by them.', 'A group is stuck on the course. Drive out.']
};
const sayOf = (S, need, k) => SAY[need][k].replace('{tee}', S.tee2);
/* WHAT TO SPEND ON NEXT: the one rule the goal line, the bot and the page all read.
   AN AD IS ONLY HALF OF A HIRE (the owner, 2026-12-22). It is worth posting when the cash covers the ad, the cheapest
   person it will bring, and everyone already on the way. Until then the line saves for all of it, so nobody wakes up
   with candidates they cannot pay.
     asksOf    the least anybody from tonight's ad will ask (the list the morning will bring)
     owedOf    cash that is spoken for: the cheapest hire for every empty job with an ad out or a list waiting
     nextSpend { buy, big }: `buy` is what can be seen through now, `big` ({ it, cost }) the step being saved for. There is one whenever anything is left to earn:
               a chapter that waits only for its stars is still saved for (it.locked), and with every step taken it is the cheapest level or signature hole still out of reach */
/* who of a list the line would hire: the cheapest, but for lessons the best golfer of them */
export function pickOf(cfg, role, list) { let k = 0; const golf = cfg.economy.staff[role].teaches; for (let i = 1; i < list.length; i++) if (golf ? list[i].hcp < list[k].hcp : list[i].fee < list[k].fee) k = i; return k; }
export function asksOf(S, ctx, role, method) {
  const memo = ctx.asks || (ctx.asks = {}), k = role + ':' + method;
  if (memo[k] === undefined) { const l = candidates(ctx.cfg, S.seed, S.no, role, method); memo[k] = l.length ? l[pickOf(ctx.cfg, role, l)].fee : Infinity; }
  return memo[k];
}
export function owedOf(S, ctx) {
  let n = 0;
  for (const r in S.posts) if (!S.staff[r] && !S.pools[r]) n += asksOf(S, ctx, r, S.posts[r]);
  for (const r in S.pools) if (!S.staff[r]) n += S.pools[r].c[pickOf(ctx.cfg, r, S.pools[r].c)].fee;
  return n;
}
export function nextSpend(S, ctx) {
  const list = shopList(S, ctx), owe = owedOf(S, ctx), steps = []; let sig = null;
  /* the next big thing is a hire or a building. Tidying the rough and hosting a tournament are the player's choice, not a next step */
  for (const it of list) {
    if (it.kind === 'sig' && !it.done && !it.locked && !sig) sig = it;   // they all cost the same: the first will do
    if (it.kind === 'sig' || it.done || it.locked || it.choice || it.kind === 'up' || (it.kind === 'train' && !it.raw) || it.kind === 'tourney' || it.kind === 'champ' || (it.kind === 'clear' && !it.blocks)) continue;
    steps.push({ it, cost: it.cost + (it.kind === 'cand' ? 0 : owe) + (it.kind === 'post' ? asksOf(S, ctx, it.role, it.id.slice(it.role.length + 1)) : 0) });
  }
  /* A SIGNATURE HOLE COMES LAST: only once there is no chapter, building or hire to save for, and nothing else on sale costs less */
  if (!steps.length && sig && !list.some(it => !it.done && !it.locked && (it.kind === 'up' || it.kind === 'train') && it.cost <= sig.cost)) steps.push({ it: sig, cost: sig.cost + owe });
  steps.sort((a, b) => a.cost - b.cost);
  const big = steps.find(v => v.it.kind === 'cand' && v.cost <= S.cash) || steps[0] || null;
  if (big && big.cost <= S.cash) return { buy: big.it, big, step: true };
  /* A CHAPTER THAT WAITS ONLY FOR ITS STARS. A rating a hair under the bar for one evening once turned the save for it off, and a third of it went on a level */
  const wait = steps.length ? null : list.find(it => it.kind === 'tier' && it.locked && it.have >= it.holes), hold = big || (wait ? { it: wait, cost: wait.cost + owe } : null);
  /* until then only small levels, so the cash for it is not frittered away (eco.saveShare of its price is the most a level may cost), or one that leaves the whole price of it in hand */
  const level = it => (it.kind === 'up' || it.kind === 'train') && !it.done && !it.locked, small = list.find(it => it.can && level(it) && it.cost + owe <= S.cash && (!hold || it.cost <= hold.cost * ctx.cfg.economy.saveShare || (wait && it.cost + hold.cost <= S.cash)));
  if (hold) return { buy: small || null, big: hold, hold: true };
  /* every step is taken: the cheapest thing still out of reach, a level or the signature hole the crew cannot start yet */
  let far = null; const reach = it => { if (it && it.cost + owe > S.cash && (!far || it.cost + owe < far.cost)) far = { it, cost: it.cost + owe }; };
  reach(sig); reach(list.find(it => level(it) && it.cost + owe > S.cash));
  for (const o of S.open) { const it = sigItem(S, ctx.cfg, o); if (it && !it.done && (it.why === 'busy' || it.why === 'tourney')) { reach(it); break; } }
  return { buy: small || null, big: far };
}
/* WHAT A PURCHASE BRINGS IN A USUAL DAY, in dollars, for the evening's advice and never for a rule. Every part of it is the number its own card is worked out with (feeOf,
   eachSpends, cartsAt, greensAt, lessonDeal, shopDeal), at the golfers of today read as a usual day. What makes golfers happier is counted in the groups a better rating books and the
   ones shaggy greens keep away. 0: nothing that can be put in money (a faster walk, a trophy) */
export function worthOf(S, ctx, it) {
  const cfg = ctx.cfg, E = cfg.economy, u = E.upgrades, T = E.training, id = it.id, t = S.tally, l = it.kind === 'build' ? 0 : it.level | 0, k = l + 1;
  const took = tookToday(S), usual = S.phase === 'after' ? usualNext(S, cfg) : S.usual, as = S.phase === 'after' && took > 0 ? usual / took : 1;
  let golfers = 0, groups = 0; for (const g of S.groups) if (g.slot >= 0) { golfers += g.size; groups++; } if (S.phase === 'after') golfers = t.golfers;
  golfers *= as; groups *= as; const fees = S.phase === 'after' ? Math.max(0, t.fees - t.refunds) * as : usual * 0.8, one = groups ? usual / groups : 0, W = cfg.stars.weights;
  const stars = d => 4 * d * cfg.golfers.bookingsPerStar / Math.max(0.5, 1 + cfg.golfers.bookingsPerStar * (S.stars - cfg.stars.start)) * usual * (S.full > 0 ? E.advice.full : 1);   // `d` more of a review's score. More who want a time are worth little on a full sheet
  const more = n => (S.full > 0 ? 0 : Math.max(0, Math.min(n, S.sheet.cap - groups / as - S.shy))) * one, times = n => Math.min(n, S.full) * one;                               // groups more who want a time; tee times more
  const turf = (a, b) => stars(W.condition * (rateGreens(cfg, b.mean) - rateGreens(cfg, a.mean))) + (shyOf(cfg, a.mean) - shyOf(cfg, b.mean)) * usual * (S.full > 0 ? E.advice.full : 1), fee = b => fees * (b / Math.max(0.01, feeOf(S, ctx)) - 1);
  const lost = (...why) => lossOf(S, ctx).reduce((n, v) => n + (why.includes(v.why) ? v.cost : 0), 0) * as, sold = role => (role === 'cook' ? S.fx.snack + S.fx.bar : role === 'grill' ? S.fx.halfway / 2 : role === 'range_hand' ? S.fx.practice + S.fx.range : 0) * golfers;
  if (it.kind === 'tier') return usual * (E.tiers[id].fee / E.tiers[S.tier].fee * (1 + E.tiers[id].bookings) / (1 + E.tiers[S.tier].bookings) - 1);
  if (it.kind === 'champ') return it.pays.entry + it.pays.gate - usual;
  if (it.kind === 'sig') return fee(feeOf(whatIf(S, cfg, { sig: it.hole }), ctx));
  if (it.kind === 'clear') return it.blocks ? 0 : stars(W.design * E.obstacles.design);
  if (it.kind === 'build' && E.pads[id.split(':')[0]].kind === 'hole') return fees / S.open.length * (it.layout ? 1 + E.layouts[it.layout].fee : 1);
  if (it.kind === 'build' && (E.food[id] !== undefined || E.practice[id] !== undefined)) return eachSpends(S, cfg, id) * golfers * (id === 'halfway' ? 0.5 : 1) + (E.food[id] !== undefined ? stars(E.food.fed) : 0);
  if (id === 'cart_barn') { const a = cartsAt(S, ctx, l), b = cartsAt(S, ctx, k); return times(b.cap - a.cap) + golfers * (l ? Math.max(0, S.fx.rental) * (b.groups - a.groups) / Math.max(1, b.cap) + u.cart_barn.rental * Math.min(1, a.groups / Math.max(1, groups)) : E.rentalBase * Math.min(1, b.groups / Math.max(1, groups))); }
  if (id === 'shed' || id === 'irrigation' || id === 'fleet') return S.staff.greenskeeper ? turf(greensAt(S, ctx, { [id]: l }), greensAt(S, ctx, { [id]: k })) : 0;
  if (id === 'pavilion') return (l ? u.pavilion.pay : E.late.pay) / E.late.every;
  if (it.kind === 'build' && id === 'bev_cart') return S.notes.filter(n => n.why === 'pace' || n.why === 'course').length * as * E.bevSpend * E.tiers[S.tierDay].fee * 2 + lost('pace', 'course') / 2;
  if (it.kind === 'up') {
    if (u[id].hole) return fee(feeOf(whatIf(S, cfg, { levels: { [id]: k } }), ctx));
    if (id === 'clubhouse') { const w = whatIf(S, cfg, { levels: { [id]: k } }); return fee(feeOf(w, ctx)) + t.tips * as * (w.fx.tipMax / Math.max(0.01, S.fx.tipMax) - 1); }
    if (id === 'shop') return (whatIf(S, cfg, { levels: { [id]: k } }).fx.shop - S.fx.shop) * golfers + lost('counter') * u.shop.checkin;
    if (id === 'gardens') { const at = o => Math.min(1, lookNow(S, cfg, o)); return stars(W.design * (at({ gardens: k }) - at())); }
    if (id === 'parking') { const b = u.parking.bookings; return more(groups * ((1 + b * l) / (1 + b * (l - 1)) - 1)); }
    if (id === 'lounge') return S.members * u.lounge.dues + u.lounge.seats * duesOf(S, cfg, k);
    if (id === 'caddies') return Math.min(groups, u.caddies.each * 3) * (golfers / Math.max(1, groups)) * feeOf(S, ctx) * S.fx.tipMax * (u.caddies.tip - 1);
    if (id === 'first_tee') return u.first_tee.field * cfg.tourney.entry * usual / cfg.tourney.every;
    return 0;
  }
  /* PEOPLE: what the job brings with them a step on, or with somebody usual from an ad (a Trained one, taken as far as whoever they replace) */
  const role = it.kind === 'train' ? id : it.role; if (!role || !E.staff[role]) return 0;
  const who = S.crew[role] || null, had = S.staff[role] | 0, raw = isRaw(S, role), step = it.kind === 'train' ? (raw ? 1 : had + 1) : Math.max(1, raw ? 1 : who && topOf(who, cfg) <= had ? had + 1 : had), next = it.kind === 'train' ? trainedOf(cfg, who) : it.kind === 'cand' ? it.who : null, at = Math.min(step, T.steps.length);
  if (role === 'seller') return ((shopDeal(S, cfg, next, at)) - S.fx.shop) * golfers;
  if (E.staff[role].teaches) { const c = next || { hcp: (cfg.pro.maxHcp + cfg.pro.lostHcp) / 2, cha: 3 }, a = had ? lessonDeal(S, cfg, role, who, had) : { pay: 0, lost: 0 }, b = lessonDeal(S, cfg, role, c, at); return b.pay - a.pay + stars((a.lost - b.lost) * cfg.pro.bad / Math.max(1, golfers)); }
  if (role === 'greenskeeper') { const X = Object.assign({}, S, { staff: Object.assign({}, S.staff, { [role]: at }), crew: Object.assign({}, S.crew, { [role]: next }) }); return turf(greensAt(S, ctx), greensAt(X, ctx)); }
  const gain = (T.sells[at - 1] / T.sells[Math.max(1, had) - 1] - 1) * sold(role), quick = role === 'clerk' ? lost('counter', 'wait') : role === 'starter' ? lost('tee', 'wait', 'pace') : role === 'attendant' ? lost('keys') : role === 'driver' ? lost('course', 'pace') : lost(role === 'grill' ? 'halfway' : 'snack');
  return gain + quick * (raw || !had ? 0.6 : 0.2) + (role === 'clerk' && at === 3 && had < 3 ? more(groups * T.phone) : 0) + (role === 'starter' && at === 3 && had < 3 ? times(2) : 0) + (role === 'attendant' && had && !raw ? times(cartsAt(S, ctx, levelOf(S, cfg, 'cart_barn') + 1).cap - S.sheet.cap) : 0);
}
/* TONIGHT'S ONE ANSWER: what the result, the evening line, the price that stands out and Build all say to do next. nextSpend is what can be bought and what is being saved for;
   this picks the best of it by what it earns (worthOf, config advice), where the bot takes the cheapest.
     a chapter, a second club or a Championship that pays, the day it can be had      then a building, a hire or a first training
     then the level that earns the most for its price, if it pays for itself in time and is not a worse buy than the building it would put off   otherwise nothing: save
   `fix` is what the day's lesson asks for ({ kind, id, level, raw, replaces }). It is the answer when it holds up beside the rest of them (`tip`), and nothing at all when it does not. */
export function nextBest(S, ctx, fix) {
  const cfg = ctx.cfg, A = cfg.economy.advice, n = nextSpend(S, ctx), owe = owedOf(S, ctx), list = shopList(S, ctx).filter(it => it.can && !it.done && !it.locked && !it.waiting && it.cost + owe <= S.cash), memo = new Map();
  const pays = it => { if (!memo.has(it)) memo.set(it, worthOf(S, ctx, it)); return memo.get(it); }, full = it => it.cost + (it.kind === 'post' ? asksOf(S, ctx, it.role, it.id.slice(it.role.length + 1)) : 0), rate = it => pays(it) / Math.max(1, full(it)), level = it => it.kind === 'up' || (it.kind === 'train' && !it.raw);
  const out = (buy, tip) => ({ buy, big: n.big, tip: !!tip, pays: buy ? pays(buy) : 0 });
  if (n.buy && n.buy.kind === 'cand') return out(n.buy);
  const big = list.find(it => it.kind === 'tier') || list.find(it => it.kind === 'land') || list.find(it => it.kind === 'champ' && pays(it) > it.cost); if (big) return out(big);
  const days = n.hold ? Math.max(A.back, daysTo(S, cfg, n.big.cost - S.cash)) : Infinity, ok = it => pays(it) > 0 && full(it) <= pays(it) * days && (!n.hold || full(it) <= Math.max(n.big.cost * cfg.economy.saveShare, S.cash - n.big.cost) && rate(it) >= bar), bar = n.hold && n.big.it.kind === 'build' ? A.near * rate(n.big.it) : 0;
  let pick = n.step ? n.buy : list.filter(it => level(it) && ok(it)).sort((a, b) => rate(b) - rate(a) || a.cost - b.cost)[0] || (n.hold ? null : n.buy);
  const f = fix && list.find(i => i.kind === fix.kind && i.id === fix.id && (i.level | 0) === (fix.level | 0) && !!i.raw === !!fix.raw && !!i.replaces === !!fix.replaces && full(i) + owe <= S.cash);
  if (f && (f.raw || !pick && ok(f) || pick && (f === pick || pick.raw && ok(f) || rate(f) >= A.near * rate(pick) && pays(f) > 0))) return out(f, true);
  return out(pick);
}
/* the holes a group still has to play: a closed one ahead of it is not one */
export function leftOf(S, g, ctx) {
  const plan = ctx.route.plan, all = g.n || plan.length; let n = all - g.hi;
  if (S.shut) for (let i = g.hi; i < all; i++) if (plan[(g.s + i) % plan.length] === S.shut) n--;
  return n;
}
/* WHERE THE GREENS WILL CLOSE TONIGHT, on average, from a dawn: the greenskeeper's cut, the golfers on the sheet (feetOf) and the mending. `mine`: with the rest cut by hand.
   Golfers reach the greens a quarter into the day and are still on them half as long again after the gates close; the mending stops with the gates */
export function wordOf(S, cfg, mine) {
  const left = dawnLeft(S, cfg), G = S.play.map(o => (left.includes(o) ? (mine ? 100 : S.greens[o]) : Math.max(S.greens[o], S.fx.gkCut))), n = G.length, wear = wearOf(cfg, feetOf(S, roundPlan(S.open, false).length)) * S.fx.soft;
  const v = Math.max(1, Math.floor(cfg.shift.openS / S.fx.mendS)), from = Math.round(v / 4), to = Math.max(from + 1, Math.round(v * 1.5)), top = Math.min(100, S.fx.gkCut + cfg.economy.turf.over);
  for (let j = 0; j < to; j++) {
    if (j >= from) for (let i = 0; i < n; i++) G[i] = Math.max(floorOf(S, cfg, S.play[i]), G[i] - wear / (to - from));
    if (j < v) { let k = 0; for (let i = 1; i < n; i++) if (G[i] < G[k]) k = i; if (G[k] < top) G[k] = Math.min(top, G[k] + S.fx.mend); }
  }
  let t = 0; for (const g of G) t += g; return t / n;
}
/* the groups that keep away after greens that closed at `g` */
export const stayAway = (S, cfg, g) => { let n = 0; for (const q of S.groups) if (q.slot >= 0) n++; return Math.round(n * shyOf(cfg, g)); };
/* THE GREENS THE GREENSKEEPER WILL NOT GET TO, for the goal line and the page's clock, never for a rule: at dawn the ones left once they have cut as many as they have time
   for, the worst first (hires, 'mow'); once the gates are open, the ones that were still uncut then. Those are the player's, if they want them. `asked`: only the ones worth sending
   the player to. A trainee leaves half the course, so every one of theirs is. Somebody trained goes round the worst first and mends by day, so theirs is asked for only once it is shaggy
   (config mood), or once it would cost you a group: cutting the rest by hand would bring back at least one that tonight's greens will keep away tomorrow (wordOf). The night's card
   blames the uncut ones for that, so the morning has to ask (a tester, 2026-12-26). One more hole than they can cut does not hold every dawn at a walk: most of them cost nobody. */
export function dawnLeft(S, cfg, asked) {
  if (!S.staff.greenskeeper) return [];
  if (asked && runs(S, 'greenskeeper')) { const l = dawnLeft(S, cfg), bad = l.filter(o => S.greens[o] < cfg.mood.shaggy); if (bad.length || S.phase !== 'dawn' || !l.length) return bad; return stayAway(S, cfg, wordOf(S, cfg)) > stayAway(S, cfg, wordOf(S, cfg, true)) ? l : bad; }
  if (S.phase !== 'dawn') return S.rough.filter(o => S.greens[o] < S.fx.gkCut);
  return S.play.filter(o => S.greens[o] < S.fx.gkCut).sort((a, b) => S.greens[a] - S.greens[b] || S.play.indexOf(a) - S.play.indexOf(b)).slice(Math.max(0, S.fx.gkGreens - S.gkN));
}
export function goalOf(S, ctx) {
  const cfg = ctx.cfg, eco = cfg.economy, map = ctx.map, p = S.player;
  /* which station needs a hand soonest? One a hire is running is theirs. */
  const head = S.queue.length ? S.groups[S.queue[0] - 1] : null;
  let need = null, left = 1e9;
  /* a trainee has the job, and you are asked to step in only when it is getting away from them (config training.raw.help) */
  const H = eco.training.raw.help, late = (g, w, pat) => w >= H.wait * pat, busy = {};
  if (isRaw(S, 'clerk') && head) { let n = 0; for (const id of S.queue) if (S.groups[id - 1].st === 'queue') n++; busy.clerk = n >= H.line || late(head, head.wc, S.fx.patCounter * head.pm); }
  if (isRaw(S, 'starter')) { let n = 0; for (const g of S.groups) if (g.st === 'teeWait' && g.hi === 0 && !g.sent && (n++, late(g, g.wt, S.fx.patTee * g.pm))) busy.starter = true; if (n >= H.line) busy.starter = true; }
  for (const [role, st, pat] of [['attendant', 'keys', eco.keysWaitS], ['cook', 'snack', eco.snackWaitS], ['grill', 'halfway', eco.halfwayWaitS]]) if (isRaw(S, role)) { let n = 0; for (const g of S.groups) if (g.st === st && (n++, late(g, st === 'keys' ? g.wk : st === 'snack' ? g.ws : g.wh, pat))) busy[role] = n > 1; if (n >= H.line) busy[role] = true; }
  if (isRaw(S, 'driver')) { const g = target(S); busy.driver = !!g && late(g, g.wo, S.fx.patCourse); }
  const want = (id, role, g, l) => { if (g && (!S.staff[role] || busy[role]) && l < left) { need = id; left = l; } };
  const atC = head && head.st === 'queue' ? head : null, atT = unsent(S, ctx, 0), atT2 = unsent(S, ctx, 1), atK = waiting(S, 'keys'), atS = waiting(S, 'snack'), atH = waiting(S, 'halfway');
  want('checkin', 'clerk', atC, atC ? S.fx.patCounter * atC.pm - atC.wc : 0);
  want('sendoff', 'starter', atT, atT ? S.fx.patTee * atT.pm - atT.wt : 0);
  want('sendoff2', 'starter', atT2, atT2 ? S.fx.patTee * atT2.pm - atT2.wt : 0);
  want('keys', 'attendant', atK, atK ? eco.keysWaitS - atK.wk : 0);
  want('snack', 'cook', atS, atS ? eco.snackWaitS - atS.ws : 0);
  want('halfway', 'grill', atH, atH ? eco.halfwayWaitS - atH.wh : 0);
  /* out on the course: the waiter's patience is what is running out */
  const atB = ringAt(S, map, 'bev');
  want('bev', 'driver', atB, atB ? S.fx.patCourse - atB.wo : 0);
  const spot = need ? ringAt(S, map, need) : null;
  if (p.mode === 'mower') {
    if (spot) {
      /* park clear of the ring */
      const px = need === 'checkin' ? map.mowerHome.x : spot.x - 4.5, py = need === 'checkin' ? map.mowerHome.y : spot.y + 3;
      if (dist(p.x, p.y, px, py) < 1.5) return { key: 'park', text: 'Leave the mower. Tap Leave.', x: p.x, y: p.y, act: 'exit' };
      return { key: 'park:' + need, text: sayOf(S, need, 1), x: px, y: py };
    }
    const gk = !!S.staff.greenskeeper, mine = gk ? dawnLeft(S) : S.play;   // with one hired the greens are theirs, but for the ones they do not get to at dawn
    if (mine.length) {
      /* the nearest green still to cut: six greens are a tour, not a line (2026-11-30) */
      let near = 0, best = Infinity;
      for (const ord of mine) if (S.greens[ord] < 100) { const g = ctx.route.holes[ord].green, d = dist(p.x, p.y, g.x, g.y); if (d < best) { best = d; near = ord; } }
      if (near) { const g = ctx.route.holes[near].green; return { key: 'mow:' + near, text: 'Mow green ' + near + '. Park on it.', x: g.x, y: g.y }; }
      if (!gk && S.pg >= 0 && S.pg < 100) return { key: 'mow:pg', text: 'Mow the putting green. Park on it.', x: map.puttingGreen.x, y: map.puttingGreen.y };
    }
    if (S.plot && S.plot.left > 0) { const q = S.plot.pts.find(v => !v.done); return { key: 'clear:' + S.plot.left, text: 'Mow the overgrowth on hole ' + S.plot.ord + '.', x: q.x, y: q.y }; }
    if (dist(p.x, p.y, map.mowerHome.x, map.mowerHome.y) < 1.5) return { key: 'park', text: 'Greens are cut. Tap Leave.', x: p.x, y: p.y, act: 'exit' };
    return { key: 'home', text: 'Greens are cut. Drive back to the shop.', x: map.mowerHome.x, y: map.mowerHome.y };
  }
  if (S.done) return { key: 'done', text: 'The day is done.', x: p.x, y: p.y };
  if (need) return { key: need, text: sayOf(S, need, 0), x: spot.x, y: spot.y };
  if (S.phase === 'after') {
    /* AFTER HOURS: the cheapest thing you can afford, then the day's end */
    const buyIt = it => (STAFFING[it.kind] ? { key: 'buy:' + it.kind + ':' + it.id + ':' + (it.level || 0), text: 'After hours. Open Staff.', x: p.x, y: p.y, act: 'buy', kind: it.kind, id: it.id, staff: true }
      : { key: 'buy:' + it.kind + ':' + it.id + ':' + (it.level || 0), text: 'After hours. Open the ' + it.place + ' pad.', x: it.x, y: it.y, act: 'buy', kind: it.kind, id: it.id });
    const n = nextSpend(S, ctx), big = n.big;
    if (n.buy) return buyIt(n.buy);
    if (S.plot && S.plot.left > 0) return { key: 'mower2', text: 'After hours. Take the mower to hole ' + S.plot.ord + '.', x: S.mower.x, y: S.mower.y };
    if (big && big.cost > S.cash) return { key: 'end', text: 'After hours. ' + money(big.cost - S.cash) + ' to go ' + (big.it.kind === 'clear' ? 'to clear the ' + big.it.name.replace(/^Clear (the )?/, '').toLowerCase() : big.it.kind === 'post' || big.it.kind === 'cand' ? 'to hire a ' + big.it.job : big.it.kind === 'train' ? 'to train ' + big.it.name.split(' ')[0] : (big.it.kind === 'sig' ? 'for a ' : 'for the ') + big.it.name) + '. End the day.', x: p.x, y: p.y, act: 'end' };
    return { key: 'end', text: 'After hours. End the day.', x: p.x, y: p.y, act: 'end' };
  }
  if (S.plot && S.plot.left > 0 && S.phase === 'dawn') return { key: 'mower2', text: 'Take the mower to hole ' + S.plot.ord + '.', x: S.mower.x, y: S.mower.y };
  if (S.phase === 'dawn' && S.no > 1) {
    const left = S.staff.greenskeeper ? dawnLeft(S, cfg, true).length : S.play.some(o => S.greens[o] < 100);
    if (left) return { key: 'mower', text: 'Greens need a cut. Walk to the mower.', x: S.mower.x, y: S.mower.y };
  }
  for (const g of S.groups) if (g.st === 'toTee' && g.hi === 0 && !S.staff.starter) { const two = g.s !== ctx.route.starts[0], at = two ? ring2(S, map) : map.teeRing; return { key: 'totee' + (two ? 2 : ''), text: 'A group is walking to tee ' + g.ord + '. Meet them.', x: at.x, y: at.y }; }
  /* a quiet moment: the range baskets, if they are yours to fill */
  const rr = ringAt(S, map, 'range');
  if (rr && !S.staff.range_hand && S.baskets * 2 <= eco.rangeBaskets) return { key: 'range', text: 'The range is low on balls. Refill it.', x: rr.x, y: rr.y };
  if (head && !S.staff.clerk) return { key: 'wait', text: 'A group is walking in. Wait at the counter.', x: map.counter.x, y: map.counter.y };
  let next = null;
  for (const g of S.groups) if (g.st === 'sched' && (!next || g.arrive < next.arrive)) next = g;
  if (next) return isRaw(S, 'clerk') ? { key: 'next', text: 'Your crew has it for now.', x: p.x, y: p.y } : { key: 'next', text: 'Next group soon. Wait at the counter.', x: map.counter.x, y: map.counter.y };
  /* nobody else is coming: say who is still out and how far the last of them has to go (the owner, 2026-12-06: "it says
     last golfers are finishing but there's a group only on 4") */
  let out = 0, most = 0;
  for (const g of S.groups) {
    if (g.st === 'sched' || g.st === 'gone' || g.st === 'off' || g.st === 'leave') continue;
    const left = leftOf(S, g, ctx);
    out++; if (left > most) most = left;
  }
  const holes = most + (most === 1 ? ' hole' : ' holes');
  return { key: 'closing:' + out + ':' + most, text: !out ? 'The last group is walking in.' : out === 1 ? 'One group is still out. ' + holes + ' to play.' : out + ' groups are still out. The last has ' + holes + ' to play.', x: map.counter.x, y: map.counter.y };
}

/* CAN THE DAY RUN WITHOUT THE PLAYER, NOW AND FOR THE NEXT `ahead` SECONDS? For the page's clock and never for a rule: it reads the state
   and changes nothing (main.js calm). The gates are open, and
     a full crew     (crewed) every station a golfer can come to today has somebody hired: nothing is yours.
     part of a crew  no group can be at a station of yours within `ahead` seconds and the time it takes you to walk there (jobIn). The
                     jobs your hires do in between are theirs (2026-12-24: one more building made the whole day slow).
     nobody hired    as that, and every group is off its first tee or gone home, so a new player is never hurried.
   A JOB STILL TO COME ENDS IT EARLY, so speed never costs a golfer. */
export function crewed(S) {
  const f = S.staff;   // (a greenskeeper or a range hand in training never needs you: some greens are left at dawn, which is asked about by itself (dawnLeft), and the baskets take longer)
  return runs(S, 'clerk') && runs(S, 'starter') && !!f.greenskeeper && (!S.carts || runs(S, 'attendant')) && (!(S.fx.snack > 0) || runs(S, 'cook')) && (!(S.fx.halfway > 0) || runs(S, 'grill')) && (!S.bevUp || runs(S, 'driver')) && (!S.rangeUp || !!f.range_hand);
}
const STATIONED = ['clerk', 'starter', 'greenskeeper', 'attendant', 'cook', 'grill', 'driver', 'range_hand'];
export function handsFree(S, ctx, ahead) {
  if (S.phase !== 'open') return false;
  if (!crewed(S)) {
    const any = STATIONED.some(r => runs(S, r));
    for (const g of S.groups) {
      const st = g.st; if (st === 'gone' || st === 'off' || st === 'leave') continue;
      if (!any && g.hi === 0 && st !== 'play') return false;            // still to come, or not off the first tee yet
      if (jobIn(S, ctx, g) <= ahead) return false;
    }
  }
  const key = goalOf(S, ctx).key; return key === 'next' || key === 'wait' || key.startsWith('totee') || key.startsWith('closing');   // the mower, and anything else the goal line would ask for now
}
/* THE SOONEST A GROUP COULD BE AT A STATION THAT IS YOURS TO RUN, in seconds, less the time you need to walk there from where you stand
   (0 or under: it is there now, or you should be on your way; Infinity: nothing of yours that can be seen coming). Never later than the
   truth: ways are taken straight, a ride is taken if there might be one, and what a hire spends on the group is left out. */
function jobIn(S, ctx, g) {
  const sh = ctx.cfg.shift, map = ctx.map, f = STATIONED.some(r => isRaw(S, r)) ? Object.fromEntries(STATIONED.map(r => [r, runs(S, r)])) : S.staff, st = g.st, walk = sh.golferWalk, ride = sh.golferCart, q = map.queue, k = map.keys.spot, W = ctx.route.holes;
  const you = at => dist(S.player.x, S.player.y, at.x, at.y) / S.fx.walk, leg = v => { let n = 0, x = g.x, y = g.y; for (let i = g.pi; i < g.path.length; i++) { n += dist(x, y, g.path[i].x, g.path[i].y); x = g.path[i].x; y = g.path[i].y; } return n / v; };
  const tee = (t, x, y, v) => { if (f.starter) return Infinity; let n = Infinity; for (const s of st === 'sched' || st === 'toQueue' || st === 'queue' ? ctx.route.starts : [g.s]) { const w = W[ctx.route.plan[s]].wait; n = Math.min(n, t + dist(x, y, w.x, w.y) / v - you(s === ctx.route.starts[0] ? map.teeRing : ring2(S, map))); } return n; };
  if (st === 'sched' || st === 'toQueue' || st === 'queue') {
    const t = st === 'queue' ? 0 : st === 'toQueue' ? leg(walk) : Math.max(0, g.arrive - S.tick) / sh.tick + dist(map.gate.x, map.gate.y, q.x, q.y) / walk;
    if (!f.clerk) return t - you(map.counter);
    const toK = t + dist(q.x, q.y, k.x, k.y) / walk;
    return Math.min(S.carts && !f.attendant ? toK - you(map.keys.ring) : Infinity, tee(t, q.x, q.y, walk), S.carts ? tee(toK, k.x, k.y, ride) : Infinity);
  }
  if (st === 'toKeys' || st === 'keys') { const t = st === 'keys' ? 0 : leg(walk); return f.attendant ? tee(t, k.x, k.y, ride) : t - you(map.keys.ring); }
  if (g.hi === 0 && st === 'toTee') return f.starter ? Infinity : leg(g.cart ? ride : walk) - you(g.s === ctx.route.starts[0] ? map.teeRing : ring2(S, map));
  if (g.hi === 0 && st === 'teeWait') return f.starter || g.sent ? Infinity : 0;
  if (S.fx.snack > 0 && !f.cook) {
    const at = map.snack, v = g.cart ? ride : walk;
    if (st === 'snack') return 0;
    if (st === 'toSnack') return leg(v) - you(at.ring);
    if (st === 'play' && stopNext(S, g, ctx, turnOf(ctx, g.s, g.n))) { const gr = W[g.ord].green; return (g.t1 - S.tick) / sh.tick + dist(gr.x, gr.y, at.spot.x, at.spot.y) / v - you(at.ring); }
  }
  if (S.fx.halfway > 0 && !f.grill) {
    const at = map.halfway, v = g.cart ? ride : walk;
    if (st === 'halfway') return 0;
    if (st === 'toHalfway') return leg(v) - you(at.ring);
    if (st === 'play' && stopNext(S, g, ctx, halfOf(ctx, g.s, g.n))) { const gr = W[g.ord].green; return (g.t1 - S.tick) / sh.tick + dist(gr.x, gr.y, at.spot.x, at.spot.y) / v - you(at.ring); }
  }
  if (S.bevUp && !f.driver && g.bev !== g.hi && (st === 'teeWait' || (st === 'toNext' && (S.busy[g.ord] || S.teeQ[g.ord].length)))) return S.fx.bevMin - g.wo;
  return Infinity;
}
/* does this group stop after the hole it is on, at the place it stops at `at` holes in? (goOn: a closed hole is walked past) */
function stopNext(S, g, ctx, at) { const plan = ctx.route.plan; let to = g.hi + 1; if (S.shut && plan[(g.s + to) % plan.length] === S.shut) to++; return at > g.hi && at <= to && to < (g.n || plan.length); }

/* Everything that can be bought, cheapest first, for the page's Course Book, the results card and the goal line. */
export function shopList(S, ctx) {
  const out = [];
  for (const pid in ctx.cfg.economy.places) {
    if (!shown(S, ctx.cfg, pid)) continue;
    const card = placeCard(S, ctx, pid);
    for (const it of card.items) { if (it.kind === 'layout' || it.kind === 'move' || it.kind === 'fire' || it.kind === 'pass' || it.kind === 'job' || (it.kind === 'sig' && (it.locked || it.done))) continue;   // a rebuild, a move and a goodbye are choices made at the place, not next steps
      it.place = card.name; it.pid = pid; it.x = card.x; it.y = card.y; out.push(it); }
  }
  for (const o of ctx.map.obstacles || []) {
    if (S.cleared.includes(o.id) || !obShown(S, ctx.cfg, o)) continue;
    const card = obstacleCard(S, ctx, 'ob:' + o.id);
    for (const it of card.items) { it.place = card.name; it.pid = card.id; it.x = card.x; it.y = card.y; out.push(it); }
  }
  out.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || a.cost - b.cost);
  return out;
}

/* HOW A GROUP FEELS, NOW (config mood): for the bubble over its heads. A reading of the state and never a rule:
   nothing in the day depends on it. `why` is what is on their mind; `lvl` is 0 happy, 1 put out, 2 about to walk. */
export function moodOf(S, g, cfg, out) {
  const M = cfg.mood, st = g.st; let q = -1, why = '';
  if (st === 'queue') { q = g.wc / (S.fx.patCounter * g.pm); why = 'counter'; }
  else if (st === 'keys') { q = g.wk / cfg.economy.keysWaitS; why = 'keys'; }
  else if (st === 'snack') { q = g.ws / cfg.economy.snackWaitS; why = 'snack'; }
  else if (st === 'halfway') { q = g.wh / cfg.economy.halfwayWaitS; why = 'halfway'; }
  else if (st === 'teeWait') { if (g.hi === 0) { q = g.wt / (S.fx.patTee * g.pm); why = 'tee'; } else { q = g.wo / S.fx.patCourse; why = 'pace'; } }
  if (q >= 0) { if (q < M.show) return null; out.why = why; out.lvl = q < M.cross ? 1 : 2; return out; }
  if (st === 'toQueue') { if (!S.price) return null; out.why = 'price'; out.lvl = S.price < 0 ? 0 : 1; return out; }   // the fee on the board as they walk in
  if (st !== 'play' || S.tick - g.t0 > (g.t1 - g.t0) * M.hole) return null;   // on a hole: a thought as they tee off, not a sign they carry
  const gr = S.greens[g.ord];
  if (gr < M.shaggy) { out.why = 'greens'; out.lvl = gr < M.rough ? 2 : 1; return out; }
  if (g.wo / S.fx.patCourse >= M.show) { out.why = 'pace'; out.lvl = 1; return out; }
  if (g.mk || g.ms || g.mh) { out.why = g.mh ? 'halfway' : g.ms ? 'snack' : 'keys'; out.lvl = 1; return out; }
  if ((g.hi + g.id) % M.happyEvery === 0) { out.why = 'great'; out.lvl = 0; return out; }
  return null;
}

/* WHAT COST THE DAY THE MOST, for a lost day's card and never for a rule: every cause the sim counted, with the dollars it took, the dearest first. `n` is
   how many golfers or groups. The money is the day's own: a round, a tip, what golfers spent once they were here.
     fee      a dear fee that kept groups away and did not earn it back, or a cheap one that brought too few      cut   today's fee, cut by a decision
     counter, tee, course   walked off, and were paid back      late   still out at the end, so they never tipped
     full     found no tee time      shy   gave up their time over last night's greens      sale   went across the road
     wait, pace, greens, keys, snack, price   a poorer review, and the tips it lost
     halfway  gave up at the Halfway House: the sales that went with them, and any poorer review
     shut     a hole closed for a rebuild: every round paid less. The goal asks as much less (goalFor), so it is only named when nothing else is to blame
   With none of them there were simply too few golfers. */
export function lossOf(S, ctx) {
  const cfg = ctx.cfg, t = S.tally, pr = priceOf(cfg, S.price), fee = S.entry > 0 ? S.entry : feeOf(S, ctx), out = [], add = (why, n, cost) => { if (n > 0) out.push({ why, n, cost: Math.max(0, cost) }); };
  const played = Math.max(1, t.golfers), size = S.notes.length ? S.notes.reduce((a, n) => a + n.size, 0) / S.notes.length : 2, other = (t.extras + t.tips) / played, part = S.notes.length ? Math.min(1, t.fees / Math.max(1, fee * S.notes.reduce((a, n) => a + n.size, 0))) : 1, each = fee * part + other;   // part: some play nine
  const usual = S.entry > 0 ? fee : (fee - practiceFee(S, cfg)) / (pr.fee + pr.grand * prestigeOf(S, cfg) * S.quiet) + practiceFee(S, cfg) / pr.spend;
  if (S.price > 0) add('fee', S.away, S.away * size * (usual * part + other) - (fee - usual) * part * played);
  if (S.price < 0) add('fee', played, (usual - fee) * part * played - (1 - 1 / pr.book) * played * fee * part - (1 - 1 / pr.spend) * t.extras);
  if (S.mods.fee < 1) add('cut', played, t.fees * (1 / S.mods.fee - 1));
  const off = { counter: 0, tee: 0, course: 0 }, poor = {}, tips = {};
  for (const n of S.notes) if (off[n.why] !== undefined) off[n.why] += n.size; else if (n.why !== 'great' && n.why !== 'plain') { poor[n.why] = (poor[n.why] || 0) + 1; tips[n.why] = (tips[n.why] || 0) + n.size * fee * part * S.fx.tipMax * (5 - n.stars) / 4; }
  for (const k in off) add(k, off[k], off[k] * each);
  { const h = halfwayLost(S, cfg); if (h.n) { poor.halfway = h.n; tips.halfway = (tips.halfway || 0) + h.cash; } }
  for (const k in poor) add(k, poor[k], tips[k]);
  add('late', t.cutOff, t.cutOff * size * fee * part * S.fx.tipMax);
  add('full', S.full, S.full * size * each);
  add('shy', S.shy, S.shy * size * each);
  if (S.event === 'sale') { const gone = t.rounds * (1 / (1 - cfg.events.sale.bookings) - 1); add('sale', Math.max(1, Math.round(gone)), gone * size * each); }
  if (S.shut) add('shut', S.shut, 0);
  const ord = ['fee', 'cut', 'counter', 'tee', 'course', 'full', 'shy', 'greens', 'sale', 'wait', 'pace', 'keys', 'snack', 'halfway', 'price', 'late', 'shut', 'lesson'];
  return out.sort((a, b) => b.cost - a.cost || ord.indexOf(a.why) - ord.indexOf(b.why));
}
/* The next groups on the tee sheet, for the HUD strip. */
export function sheetOf(S, n, out) {
  out.length = 0;
  for (const g of S.groups) { if (g.st === 'sched' || g.st === 'toQueue' || g.st === 'queue') out.push(g); if (out.length >= n) break; }
  return out;
}
