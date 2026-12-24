/* /api/floor-general/*  (Cloudflare Pages Function)
 *
 * The only server code Floor General has: a finished run, graded and put on the
 * board. The game itself is a plain public folder (floor-general/), unlisted
 * until launch. functions/_floor-general/api.js is the logic.
 *
 * WHO IS ASKING comes from the Supabase session the browser sends as
 * Authorization: Bearer. A user id in a body is never read. */
import { handle, readBody, sameOrigin, verifyAccount, supabaseDb, MAX_BODY } from '../../_floor-general/api.js';

export async function onRequest({ request, env, params }) {
  const sub = Array.isArray(params.path) ? params.path.join('/') : String(params.path || '');
  let out = { status: 503, json: { error: 'unavailable' } };
  try {
    if (!sameOrigin(request)) out = { status: 403, json: { error: 'origin' } };
    else if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE) {
      const uid = await verifyAccount(env, request);
      const body = request.method === 'POST' ? await readBody(request, MAX_BODY) : null;
      out = await handle({ method: request.method, sub, uid, body }, supabaseDb(env));
    }
  } catch (e) { out = { status: 503, json: { error: 'unavailable' } }; }
  return new Response(JSON.stringify(out.json), { status: out.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
}
