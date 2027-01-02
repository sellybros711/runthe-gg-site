/* Floor General: the server side of the board, as pure functions so the check
 * can drive them (functions/api/floor-general/[[path]].js is the glue).
 *
 *   POST /api/floor-general/score    { day: 'YYYY-MM-DD', picks: [[play id, option], ...] }
 *
 * THE SERVER WORKS OUT THE SCORE. The page sends what was picked and nothing
 * else. This deals the day with the game's own engine (floor-general/engine.js,
 * the same file the page runs), refuses answers that are not to that day's five
 * plays in order, grades them and files its own number. A score, a time or a
 * grade in the body is never read.
 *
 * WHAT THIS STOPS: a made up score, a second go, another day's run, somebody
 * else's name. WHAT IT CANNOT STOP: the answers are in the page, as in every
 * puzzle that plays offline, so somebody who reads the source can send five best
 * reads. It is worth 85, the same as an honest perfect day, once a day.
 *
 * The board itself is read straight from the database (supabase/204). */
import FG from '../../floor-general/engine.js';

export const MAX_BODY = 2000;
const json = (status, body) => ({ status, json: body });

export async function handle({ method, sub, uid, body, now }, db) {
  if (String(sub || '').replace(/\/+$/, '') !== 'score') return json(404, { error: 'not found' });
  if (method !== 'POST') return json(405, { error: 'method' });
  if (!uid) return json(401, { error: 'sign in' });
  const iso = body && typeof body === 'object' ? body.day : null;
  if (typeof iso !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(iso) || !FG.postable(FG.numOf(iso), now)) return json(409, { error: 'day' });
  const run = FG.boardOf(FG.numOf(iso), body.picks);
  if (!run) return json(400, { error: 'picks' });
  try {
    const r = await db.submit(uid, iso, run.picks, run.score, run.best);
    if (!r || typeof r !== 'object') return json(503, { error: 'database' });
    return json(200, { taken: !!r.taken, score: r.score, best_reads: r.best_reads, rank: r.rank, players: r.players, streak: r.streak, best: r.best });
  } catch (e) { return e && e.status === 404 ? json(503, { error: 'not open' }) : json(503, { error: 'database' }); }
}

/* the account behind the session, off Supabase itself (the site's shared rule,
   functions/api/stripe/_verify.js). An anonymous sign-in is a guest. */
export async function verifyAccount(env, request, fetchFn = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE) return null;
  const m = (request.headers.get('Authorization') || '').match(/^Bearer\s+(.+)$/i), jwt = m && m[1].trim();
  if (!jwt || jwt === env.SUPABASE_SERVICE_ROLE || jwt === env.SUPABASE_ANON) return null;
  try {
    const r = await fetchFn(env.SUPABASE_URL.replace(/\/+$/, '') + '/auth/v1/user', { headers: { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + jwt } });
    if (!r.ok) return null;
    const u = await r.json();
    return u && typeof u.id === 'string' && u.id && u.is_anonymous !== true ? u.id : null;
  } catch (e) { return null; }
}
export async function readBody(request, max) { try { const t = await request.text(); return t.length > max ? null : JSON.parse(t); } catch (e) { return null; } }
export function sameOrigin(request) {
  const o = request.headers.get('Origin');
  if (!o) return true;
  try { return new URL(o).host === new URL(request.url).host; } catch (e) { return false; }
}

/* supabase/204, granted to the service role only. Before it has been run the
   function is not there, which is a 404: the board is not open yet. */
export function supabaseDb(env, fetchFn = fetch) {
  return {
    async submit(uid, day, picks, score, best) {
      const r = await fetchFn(env.SUPABASE_URL.replace(/\/+$/, '') + '/rest/v1/rpc/floor_general_submit', { method: 'POST',
        headers: { apikey: env.SUPABASE_SERVICE_ROLE, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_user: uid, p_day: day, p_picks: picks, p_score: score, p_best_reads: best }) });
      if (!r.ok) throw Object.assign(new Error('db ' + r.status), { status: r.status });
      return r.json();
    }
  };
}
