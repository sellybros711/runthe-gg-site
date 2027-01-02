/* Ring Chasers: the server side of the Decade Score board, as plain functions so
 * ringchasers/tools/decades.mjs can drive them
 * (functions/api/ringchasers/[[path]].js is the glue).
 *
 *   POST /api/ringchasers/decade    { seed, club, seasons: [[year, W, L, season score, place, series won] x 10] }
 *
 * THE SERVER WORKS OUT THE SCORE, the titles and the wins from the ten seasons,
 * by the page's own rule (ringchasers/decade-rule.js). A score in the body is
 * never read.
 *
 * WHAT THIS STOPS: a made up score, a season that does not add up, the same
 * decade twice, somebody else's account, a name the club maker would refuse.
 * WHAT IT CANNOT STOP: the game is played on the phone and nobody saw it, so
 * somebody who reads the rule can write ten seasons that add up. MOST in
 * supabase/205 limits how many a day, and the owner can hide a row.
 *
 * THE CLUB IS MADE AGAIN by the club maker's own code (ringchasers/club-maker.js):
 * its name filter, its colors, its emblems. Nothing in the body is kept as it came.
 *
 * The board itself is read straight from the database (supabase/205). */
import DECADE from '../../ringchasers/decade-rule.js';
import MAKER from '../../ringchasers/club-maker.js';

export const MAX_BODY = 4000;
/* the three clubs of old saves, by their mark (CLUBS in ringchasers/sim.js). A ready club
   (ringchasers/pool.js) comes as the maker makes one, own, so it needs no list here */
export const STOCK = { heron: ['Port Calder', 'Herons'], fox: ['Copper Falls', 'Foxes'], owl: ['Northgate', 'Owls'] };
const json = (status, body) => ({ status, json: body });

/* the club as it is kept: words that passed, and keys the maker knows. Null when it cannot be */
export function clubOf(c) {
  if (!c || typeof c !== 'object') return null;
  if (!c.own) { const s = typeof c.mark === 'string' && Object.prototype.hasOwnProperty.call(STOCK, c.mark) && STOCK[c.mark]; return s ? { stock: c.mark, city: s[0], name: s[1], look: [] } : null; }
  for (const k of ['city', 'name']) if (typeof c[k] !== 'string' || c[k].length > 40 || MAKER.read(k, c[k]).no) return null;
  if (MAKER.pair(c.city, c.name)) return null;
  const m = MAKER.make({ city: c.city, name: c.name, abbr: c.abbr, m: c.m, s: c.s, em: c.em, ex: c.ex, tx: c.tx });
  return { stock: null, city: m.city, name: m.name, look: [m.abbr, m.m, m.s, m.em, m.ex, m.tx].map(String) };
}

export async function handle({ method, sub, uid, body }, db) {
  if (String(sub || '').replace(/\/+$/, '') !== 'decade') return json(404, { error: 'not found' });
  if (method !== 'POST') return json(405, { error: 'method' });
  if (!uid) return json(401, { error: 'sign in' });
  if (!body || typeof body !== 'object' || typeof body.seed !== 'string' || !/^[\w-]{1,24}$/.test(body.seed)) return json(400, { error: 'club' });
  const d = DECADE.check(body.seasons); if (d.no) return json(400, { error: 'seasons' });
  const club = clubOf(body.club); if (!club) return json(400, { error: 'name' });
  try {
    const r = await db.post(uid, { seed: body.seed, ...club, ...d, seasons: body.seasons });
    if (!r || typeof r !== 'object') return json(503, { error: 'database' });
    if (r.full) return json(429, { error: 'tomorrow' });
    return json(200, { taken: !!r.taken, score: r.score, rank: r.rank, players: r.players });
  } catch (e) { return json(503, { error: e && e.status === 404 ? 'not open' : 'database' }); }
}

/* supabase/205, granted to the service role only. Before it has been run the
   function is not there, which is a 404: the board is not open yet. */
export function supabaseDb(env, fetchFn = fetch) {
  return {
    async post(uid, d) {
      const r = await fetchFn(env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/ringchasers_post', { method: 'POST',
        headers: { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: uid, p_seed: d.seed, p_stock: d.stock, p_city: d.city, p_name: d.name, p_look: d.look, p_from: d.from, p_score: d.score, p_titles: d.titles, p_wins: d.wins, p_seasons: d.seasons }) });
      if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status });
      return r.json();
    }
  };
}
