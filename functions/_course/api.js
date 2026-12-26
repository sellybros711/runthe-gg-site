/* Run The Course: the server side of a save, as pure functions so the tests
 * can drive them (functions/api/course/[[path]].js is the glue).
 *
 *   GET  /api/course/state?seed=N   the account's course (made on the first visit)
 *   POST /api/course/shift          file one shift: { no, v, checksum, log }
 *   POST /api/course/adopt          an account with no day filed takes a device's course: { seed }
 *   GET  /api/course/e              the events probe: { on }
 *   POST /api/course/e              a batch of events (events.js)
 *
 * THE SERVER OWNS CASH, STARS AND UNLOCKS. A filed shift is the player's
 * command log, nothing else. The server re-runs it with the game's own
 * simulation (course/sim.js, the same file the page runs) from the course it
 * has stored, and files ITS numbers. The page's checksum is only compared,
 * to say whether the two agreed. The shift number must be the next one, so a
 * retry or a second tab changes nothing.
 *
 * ADOPT TAKES A SEED AND NOTHING ELSE. The account's course is made again from
 * it, as a first visit makes one, and only while no day is filed (the
 * database decides that, under a lock: supabase/203). The device's days are
 * then filed and replayed like any others, so no number of the page's is used.
 *
 * A course belongs to a signed in account. A guest plays on the device and
 * the page files those shifts, in order, after signing in. */
import { CONFIG } from '../../course/config.js';
import { MAP, landOf } from '../../course/map.js';
import { newCourse, replay, addHoles, openStart, brandOf, recordsOf, milestonesOf, wardrobeOf, crewOf, poolsOf, postsOf, bringForward, sigOf } from '../../course/sim.js';
import { cleanBatch, allowed } from './events.js';

export const MAX_BODY = 200000;
const json = (status, body) => ({ status, json: body });

/* A database row (supabase/187 course_open) as the sim's course object. */
export function toCourse(row) {
  const c = row.course, raw = c.state || {};
  /* a course from before training had three steps, or places had theirs, is brought over first, on a copy, with the sim's own rule (bringForward): the
     cash that comes back and the first morning's line are worked out here exactly as they are on a device (its seed and its day too: whoever is new at the Halfway House comes of them) */
  const st = bringForward(Object.assign(JSON.parse(JSON.stringify(raw)), { cash: Number(c.cash), seed: c.seed, shiftsFiled: c.shifts_filed }), CONFIG), unlocks = Object.assign({}, st.unlocks), layouts = Object.assign({}, st.layouts);
  /* TWO CLUBS: the row is the club the player is at. Which property that is, and the whole of the club they are not
     at, are in the state. Both were written by this server's own replay, never by the page. */
  const land = CONFIG.clubs.lands[st.land] ? st.land : 'home', MAP = landOf(land), whole = n => (Number.isInteger(n) && n >= 0 ? n : 0);
  const away = st.away && typeof st.away === 'object' && CONFIG.clubs.lands[st.away.land] && st.away.land !== land && Array.isArray(st.away.holes) ? st.away : undefined;
  /* a hole opened after the course was made is open by its unlock, on its chosen layout (the table's
     own columns are written once, at course_open; the state jsonb carries what changes) */
  const lay = (ord, par) => { const all = MAP.layouts[ord]; return all ? all[all[layouts[ord]] ? layouts[ord] : 'classic'].par : par; };
  /* and a course from when one opened with three holes gets the starting six (sim.js openStart); one from before
     milestones counts what it has already reached as had, so nothing old pays */
  const out = openStart({
    schema: c.schema_version, rules: st.rules, seed: c.seed, name: c.name, land, gm: whole(st.gm), take: whole(st.take), days: Number.isInteger(st.days) ? whole(st.days) : c.shifts_filed, legacy: whole(st.legacy), price: Number.isInteger(st.price) ? st.price : 0, away, tier: CONFIG.economy.tiers[st.tier] ? st.tier : c.tier,
    cash: st.cash, stars: Number(c.stars), reviews: Array.isArray(st.reviews) ? st.reviews : [], shiftsFiled: c.shifts_filed,
    unlocks, layouts, designs: st.designs && typeof st.designs === 'object' ? st.designs : {}, cleared: Array.isArray(st.cleared) ? st.cleared.filter(v => typeof v === 'string') : [], regs: regsOf(st.regs), tourney: tourneyOf(st.tourney), deco: decoOf(st.deco), brand: brandOf(st.brand, CONFIG), records: recordsOf(st.records), sits: sitsOf(st.sits), members: Number.isInteger(st.members) && st.members >= 0 && st.members <= 1000 ? st.members : 0, wardrobe: wardrobeOf(st.wardrobe, CONFIG), crew: crewOf(st.crew, CONFIG), pools: poolsOf(st.pools, CONFIG), posts: postsOf(st.posts, CONFIG), work: workOf(st.work), season: seasonOf(st.season), sig: sigOf(st.sig, CONFIG), miles: Array.isArray(st.miles) ? st.miles.filter(id => CONFIG.milestones.list.some(m => m.id === id)) : undefined, levels: st.levels || {}, staff: staffOf(st.staff), pg: Number(st.pg) || 0,
    baskets: typeof st.baskets === 'number' ? st.baskets : CONFIG.economy.rangeBaskets,
    /* a course made when the map had nine holes has nine rows: the rest are added, closed, as a new course would have them */
    holes: addHoles(row.holes.map(h => ({ ord: h.ord, par: lay(h.ord, h.par), open: h.open || unlocks['hole_' + h.ord] === 'done', green: Number(h.condition.green), fairway: Number(h.condition.fairway) })), CONFIG, MAP)
  }, CONFIG, MAP);
  if (!Array.isArray(out.miles)) out.miles = milestonesOf(out, CONFIG);
  if (!out.away) delete out.away;
  if (st.news) out.news = st.news;
  return out;
}
/* days each hire has worked (known roles, whole days), and the season so far (a sum of daily stars and a day count) */
function staffOf(v) { const out = {}; if (v && typeof v === 'object') for (const k in v) { const l = v[k] === true ? 1 : v[k]; if (CONFIG.economy.staff[k] && Number.isInteger(l) && l >= 1 && l <= CONFIG.economy.training.steps.length) out[k] = l; } return out; }
function workOf(v) { const out = {}; if (v && typeof v === 'object') for (const k in v) if (CONFIG.economy.staff[k] && Number.isInteger(v[k]) && v[k] >= 0 && v[k] < 1e6) out[k] = v[k]; return out; }
function seasonOf(v) { const d = v && Number.isInteger(v.days) && v.days >= 0 && v.days < CONFIG.seasons.length ? v.days : 0, s = v ? Number(v.sum) : 0; return { sum: d && s >= 0 && s <= 5 * d ? s : 0, days: s >= 0 && s <= 5 * d ? d : 0 }; }
/* the situations seen lately: known ids and whole day numbers, at most a few dozen */
function sitsOf(v) {
  const seen = v && Array.isArray(v.seen) ? v.seen : [];
  return { seen: seen.filter(x => Array.isArray(x) && CONFIG.situations.list.some(o => o.id === x[0]) && Number.isInteger(x[1]) && x[1] > 0).slice(-40).map(x => [x[0], x[1]]) };
}
/* decor as saved: known kinds and finite numbers, at most config decor.max pieces */
function decoOf(v) {
  if (!Array.isArray(v)) return [];
  return v.filter(d => Array.isArray(d) && CONFIG.decor.kinds[d[0]] && Number.isFinite(Number(d[1])) && Number.isFinite(Number(d[2])))
    .slice(0, CONFIG.decor.max).map(d => [d[0], Math.round(Number(d[1]) * 10) / 10, Math.round(Number(d[2]) * 10) / 10]);
}
/* the tournament booking and count, as saved: whole numbers only */
function tourneyOf(v) {
  const n = k => Math.max(0, Math.floor(Number(v && v[k]) || 0));
  return { next: n('next'), n: n('n'), last: n('last'), big: n('big'), bn: n('bn'), bl: n('bl') };
}
/* your regulars, as saved: only the cast's ids. `love` can hold a part of a point (a charming crew adds one), so it comes back as the day left it: the sim takes the whole of it in the morning */
function regsOf(v) {
  const out = {};
  if (!v || typeof v !== 'object') return out;
  for (const c of CONFIG.regulars.cast) { const r = v[c.id]; if (r && typeof r === 'object') out[c.id] = { n: Math.max(0, Math.floor(Number(r.n) || 0)), love: Math.min(100, Math.max(0, Number(r.love) || 0)), off: Math.max(0, Math.floor(Number(r.off) || 0)) }; }
  return out;
}
function seedHoles() {
  return newCourse(CONFIG, MAP, 0).holes.map(h => ({ ord: h.ord, par: h.par, template: MAP.holes[h.ord - 1].template, open: h.open,
    condition: { green: h.green, fairway: h.fairway } }));
}
const seedOf = v => { const n = Number(v); return Number.isInteger(n) && n >= -2147483648 && n <= 2147483647 ? n : null; };

/* IS A DAY SENT AGAIN THE ONE THE ACCOUNT HAS? (2026-12-24) A day can be filed and its answer lost on the way, so the device sends it again
   and is refused by its number. The refusal says which it is: true, the same day (the same number and the same checksum); false, another day
   under that number; undefined, it cannot be told (not filed, a day under other rules, or the database did not say), and the page asks the
   player if it has to. It only reads. The seed is held before this. */
async function sameDay(db, row, no, v, checksum) {
  if (!Number.isInteger(no) || no < 1 || no > row.course.shifts_filed || typeof checksum !== 'string') return undefined;
  try { const f = await db.filed(row.course.id, no); return !f || f.config_version !== v ? undefined : f.checksum === checksum; } catch (e) { return undefined; }
}

export async function handle({ method, sub, query, body, uid, country }, db, cfg = CONFIG, map = MAP) {
  const s = String(sub || '').replace(/\/+$/, '');
  if (s === 'e') {
    if (method === 'GET') return json(200, { on: allowed(country) });
    if (method !== 'POST') return json(405, { error: 'method' });
    const batch = cleanBatch(body);
    if (batch && allowed(country) && (uid || batch.device)) { try { await db.events(uid, batch.device, batch.rows); } catch (e) { /* a failed write is dropped, never shown */ } }
    return { status: 204, json: null };
  }
  if (s !== 'state' && s !== 'shift' && s !== 'adopt') return json(404, { error: 'not found' });
  if (!uid) return json(401, { error: 'sign in' });
  if (s === 'adopt') {
    if (method !== 'POST') return json(405, { error: 'method' });
    const seed = body && typeof body.seed === 'number' ? seedOf(body.seed) : null;
    if (seed === null) return json(400, { error: 'seed' });
    let a = null;
    try { a = await db.adopt(uid, seed, seedHoles()); } catch (e) { return json(503, { error: 'database' }); }   // 203 not run yet lands here too: the page keeps its course and asks again later
    if (!a || !a.row || !a.row.course) return json(503, { error: 'database' });
    return a.adopted ? json(200, { ok: true, course: toCourse(a.row) }) : json(409, { error: 'played', course: toCourse(a.row) });
  }
  let row = null;
  try {
    const seed = seedOf(query && query.seed);
    row = await db.open(uid, seed === null ? (Math.random() * 4294967296) | 0 : seed, seedHoles());
  } catch (e) { return json(503, { error: 'database' }); }
  if (!row || !row.course) return json(503, { error: 'database' });
  const course = toCourse(row);
  if (s === 'state') return method === 'GET' ? json(200, { course }) : json(405, { error: 'method' });

  if (method !== 'POST') return json(405, { error: 'method' });
  if (!body || typeof body !== 'object') return json(400, { error: 'body' });
  /* A day belongs to the seed it was played on. Another device can have the account take its course between two of this
     one's days, so a day that says its seed is refused on any other. */
  const from = seedOf(query && query.seed);
  if (query && query.seed !== undefined && from !== course.seed) return json(409, { error: 'seed', course });
  if (body.no !== course.shiftsFiled + 1) return json(409, { error: 'shift', course, filed: await sameDay(db, row, body.no, body.v, body.checksum) });
  /* A page a deploy or two behind still has its day kept: the server's own replay decides every number anyway, so the
     day is played again under today's rules (2026-12-01: a played day must never be thrown away for a version). */
  if (course.schema !== cfg.schema) return json(400, { error: 'version' });
  const end = replay(course, body.log, cfg, map);
  if (!end) return json(400, { error: 'log' });
  const r = end.result, c = end.course;
  /* a hole bought on a page from before names were kept was sold under the old list's name, so it keeps that one (sim.js sigName) */
  { const here = r.travel ? c.away : c, had = course.sig && course.sig.names;
    if (here && here.sig && here.sig.names && !(body.v >= cfg.economy.signature.named)) { if (had) here.sig.names = Object.assign({}, had); else delete here.sig.names; } }
  let filed = null;
  try {
    filed = await db.file(uid, {
      no: r.no, seed: r.seed, v: r.v,
      result: { rounds: r.rounds, cash: r.cash, tips: r.tips, walk_offs: r.walkOffs, avg_round_s: r.avgRoundS, low_round: r.low || null },
      cash: c.cash, stars: c.stars, state: { rules: c.rules, reviews: c.reviews, unlocks: c.unlocks, levels: c.levels, staff: c.staff, pg: c.pg, baskets: c.baskets, layouts: c.layouts, tier: c.tier, designs: c.designs, cleared: c.cleared, regs: c.regs, tourney: c.tourney, deco: c.deco, brand: c.brand, records: c.records, sits: c.sits, members: c.members, miles: c.miles, work: c.work, season: c.season, sig: c.sig, wardrobe: c.wardrobe, crew: c.crew, pools: c.pools, posts: c.posts,
        land: c.land, gm: c.gm, take: c.take, days: c.days, legacy: c.legacy, price: c.price, away: c.away },
      /* after a move the row is the other club: every hole's condition is written, not only the open ones */
      conditions: c.holes.filter(h => h.open || r.travel).map(h => ({ ord: h.ord, condition: { green: h.green, fairway: h.fairway } })),
      checksum: r.checksum, verified: 'replay'
    });
  } catch (e) { return json(503, { error: 'database' }); }
  if (!filed || !filed.filed) {
    /* somebody else filed this number first (a second tab, or this same day still on its way): hand back what is stored */
    try { const again = await db.open(uid, 0, seedHoles()); return json(409, { error: 'shift', course: toCourse(again), filed: await sameDay(db, again, r.no, r.v, r.checksum) }); } catch (e) { return json(503, { error: 'database' }); }
  }
  return json(200, { ok: true, match: r.checksum === body.checksum, course: c, result: r });
}
