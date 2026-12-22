/* /api/bar/*  (Cloudflare Pages Function)
 *
 * The server side of Run The Pub's saves. The game itself is a plain public folder (bar/), unlisted until
 * launch; this route is the only server code it has. functions/_bar/api.js is the logic, as pure functions
 * the tests drive.
 *
 * WHO IS ASKING comes from the Supabase session the browser sends as Authorization: Bearer, resolved by
 * Supabase's own /auth/v1/user (the site's shared rule, as functions/api/stripe/_verify.js has it). A user id
 * in a body is never trusted, and an anonymous sign-in is a guest. */
import { handle, readBody, sameOrigin, verifyAccount, MAX_BODY } from '../../_bar/api.js';
import { supabaseDb } from '../../_bar/db-supabase.js';

export async function onRequest({ request, env, params }) {
  const sub = Array.isArray(params.path) ? params.path.join('/') : String(params.path || '');
  const head = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  let out = { status: 503, json: { error: 'unavailable' } };
  try {
    if (!sameOrigin(request)) out = { status: 403, json: { error: 'origin' } };
    else if (env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE) {
      const uid = await verifyAccount(env, request);
      const body = request.method === 'POST' ? await readBody(request, MAX_BODY) : null;
      out = await handle({ method: request.method, sub, uid, body, query: Object.fromEntries(new URL(request.url).searchParams) }, supabaseDb(env));
    }
  } catch (e) { out = { status: 503, json: { error: 'unavailable' } }; }
  if (out.cache) head['Cache-Control'] = 'public, max-age=' + out.cache;   // only the answer that is the same for everyone
  return new Response(out.json === null ? null : JSON.stringify(out.json), { status: out.status, headers: head });
}
