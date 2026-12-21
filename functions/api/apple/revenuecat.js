/* Run The Tour bought in the iOS app : the RevenueCat webhook (Cloudflare Pages Function)
 *
 * POST /api/apple/revenuecat. In RevenueCat (Project settings, Integrations, Webhooks) point a
 * webhook here and set its Authorization header to the value of REVENUECAT_WEBHOOK_AUTH.
 *
 * Required Pages env vars:
 *   REVENUECAT_WEBHOOK_AUTH  a long random string, the same one typed into RevenueCat
 *   SUPABASE_URL             https://<project>.supabase.co
 *   SUPABASE_SERVICE_ROLE    service-role key (server-side only, NEVER shipped to the client)
 * Optional:
 *   APPLE_SANDBOX_CREDIT     'false' stops crediting Apple sandbox buys (TestFlight, Xcode, App
 *                            Review). Anything else, or unset, credits them: App Review buys in
 *                            the sandbox and expects the goods to land.
 *
 * THE APP GRANTS NOTHING. It buys through Apple and re-reads the wallet. This webhook is the only
 * grantor, and the database decides what each product is worth (apple_product() in
 * supabase/202_runtour_apple_purchases.sql). Every buy is filed once by Apple's transaction id, so
 * RevenueCat retrying a delivery credits once.
 *
 *   NON_RENEWING_PURCHASE   a consumable or the Tour Pass was bought   -> apple_purchase_credit
 *   CANCELLATION            Apple refunded one                         -> apple_purchase_refund
 *   anything else           answered 200 and ignored (TEST, TRANSFER, subscription events)
 *
 * The app user id is the buyer's Supabase user id (the app logs RevenueCat in with it). An id
 * that is no account is filed as unmatched, granting nothing, for the owner to sort out.
 *
 * A 500 makes RevenueCat retry; the database's once-only filing makes that safe.
 */

export async function onRequestPost(context) {
  const { env, request } = context;
  if (!env.REVENUECAT_WEBHOOK_AUTH || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE) {
    return new Response('not configured', { status: 503 });
  }
  if (!same(request.headers.get('authorization') || '', env.REVENUECAT_WEBHOOK_AUTH)) {
    return new Response('unauthorized', { status: 401 });
  }

  let body;
  try { body = await request.json(); } catch (e) { return new Response('bad request', { status: 400 }); }
  const ev = (body && body.event) || {};
  const type = String(ev.type || '');
  if (type !== 'NON_RENEWING_PURCHASE' && type !== 'CANCELLATION') return ok({ ignored: type || 'none' });
  if (ev.store && ev.store !== 'APP_STORE') return ok({ ignored: 'store ' + ev.store });

  const tx = String(ev.transaction_id || '');
  if (!/^[A-Za-z0-9]{1,120}$/.test(tx)) return ok({ ignored: 'no transaction id' });

  try {
    if (type === 'CANCELLATION') {
      const res = await rpc(env, 'apple_purchase_refund', { p_tx: tx });
      return ok({ refund: res });
    }
    const envName = String(ev.environment || 'PRODUCTION').toUpperCase() === 'SANDBOX' ? 'SANDBOX' : 'PRODUCTION';
    if (envName === 'SANDBOX' && String(env.APPLE_SANDBOX_CREDIT || '').toLowerCase() === 'false') {
      return ok({ ignored: 'sandbox' });
    }
    const paid = Number(ev.price_in_purchased_currency);
    const res = await rpc(env, 'apple_purchase_credit', {
      p_tx: tx,
      p_app_user: String(ev.app_user_id || ''),
      p_product: String(ev.product_id || ''),
      p_env: envName,
      p_rc_event: ev.id ? String(ev.id) : null,
      p_amount_cents: Number.isFinite(paid) ? Math.round(paid * 100) : null,
      p_currency: ev.currency ? String(ev.currency) : null
    });
    return ok({ credit: res });
  } catch (e) {
    return new Response('handler error', { status: 500 });
  }
}

async function rpc(env, name, args) {
  const res = await fetch(env.SUPABASE_URL + '/rest/v1/rpc/' + name, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE,
      Authorization: 'Bearer ' + env.SUPABASE_SERVICE_ROLE,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(args)
  });
  if (!res.ok) {
    let detail = '';
    try { detail = await res.text(); } catch (e) {}
    throw new Error(name + ' ' + res.status + ' ' + detail);
  }
  return res.json();
}

function ok(obj) {
  return new Response(JSON.stringify(Object.assign({ received: true }, obj)), {
    status: 200, headers: { 'content-type': 'application/json' }
  });
}

// constant time, so the header cannot be guessed a character at a time
function same(a, b) {
  a = String(a); b = String(b);
  let d = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
