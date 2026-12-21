-- ---------------------------------------------------------------------------
-- 202_runtour_apple_purchases.sql : Run The Tour bought in the iOS app, through Apple.
--
-- Safe to run more than once. Needs golf's wallet (coin_purchase, coin_wallet, tour_pass and
-- runtour_credit_purchase / runtour_credit_tokens / runtour_grant_pass / runtour_refund_purchase,
-- migrations 70 to 72, which live only in Supabase) and the Putt Putt lives buy (149, 151, 152).
--
-- The owner's call (2026-12-21): bought on the site goes through Stripe, unchanged. Bought in the
-- app goes through Apple in-app purchase (RevenueCat), to the same account, wallet, lives and
-- Tour Pass. The app's prices match the site's.
--
-- WHO WRITES. Only functions/api/apple/revenuecat.js, the RevenueCat webhook, as service_role.
-- No browser role can read or write anything here.
--
-- ONE PATH FOR BOTH STORES. An Apple buy is written through the very functions the Stripe webhook
-- uses, with 'apple_<transaction id>' where Stripe puts its event, session and payment intent ids.
-- So an Apple buy is a coin_purchase row like any other, and everything that reads those rows works
-- unchanged: the wallet, the first coin buy's +100% (decided here exactly as stripe-webhook does it),
-- the page's bucket bonus packs, the pass packs, the first-buy wheel spin, and a refund.
--
-- WHAT EACH PRODUCT GRANTS is apple_product() below, copied from golf's _shared/packages.ts and
-- the site's PUTT_LIVES. The app only names a product; it never says what it is worth.
--
-- ONCE A TRANSACTION. apple_purchases is keyed on Apple's transaction id, so RevenueCat delivering
-- the same buy twice credits once. A refund takes back once.
-- ---------------------------------------------------------------------------

create table if not exists public.apple_purchases (
  transaction_id text primary key check (transaction_id ~ '^[A-Za-z0-9]{1,120}$'),
  app_user       text not null,                 -- RevenueCat's app user id: the Supabase user id
  user_id        uuid,                          -- null when app_user is not an account (status unmatched)
  product_id     text not null,
  package_id     text,                          -- what the site calls it: small, tok3, tourpass, nine
  environment    text not null check (environment in ('PRODUCTION', 'SANDBOX')),
  rc_event       text,                          -- the RevenueCat event that delivered it
  amount_cents   int,
  currency       text,
  status         text not null check (status in ('credited', 'refunded', 'unmatched')),
  created_at     timestamptz not null default now(),
  refunded_at    timestamptz
);
create index if not exists apple_purchases_user on public.apple_purchases (user_id);

alter table public.apple_purchases enable row level security;
revoke all on public.apple_purchases from anon, authenticated;

-- What each App Store product is. Must match PRODUCTS in ios-app/web/app-config.js (the ids) and
-- golf's _shared/packages.ts and functions/api/stripe/_bundles.js PUTT_LIVES (the amounts).
create or replace function public.apple_product(p_product text)
returns table (kind text, package_id text, amount bigint)
language sql immutable set search_path = public as $$
  select v.kind, v.package_id, v.amount from (values
    ('gg.runthe.tour.coins.small',  'coins',  'small',     15000::bigint),
    ('gg.runthe.tour.coins.medium', 'coins',  'medium',    45000),
    ('gg.runthe.tour.coins.large',  'coins',  'large',    102000),
    ('gg.runthe.tour.coins.xl',     'coins',  'xl',       285000),
    ('gg.runthe.tour.coins.mega',   'coins',  'mega',     750000),
    ('gg.runthe.tour.tokens.1',     'tokens', 'tok1',          1),
    ('gg.runthe.tour.tokens.3',     'tokens', 'tok3',          3),
    ('gg.runthe.tour.tokens.7',     'tokens', 'tok7',          7),
    ('gg.runthe.tour.tokens.15',    'tokens', 'tok15',        15),
    ('gg.runthe.tour.pass.season',  'pass',   'tourpass', 30000),   -- the coins the pass credits
    ('gg.runthe.tour.lives.9',      'lives',  'nine',          9),
    ('gg.runthe.tour.lives.3',      'lives',  'three',         3)
  ) as v (product_id, kind, package_id, amount)
  where v.product_id = p_product;
$$;

-- The webhook's writer. Answers 'credited', 'duplicate' (this transaction was already filed),
-- 'unmatched' (filed, but app_user is no account: nothing granted, the owner sorts it out) or
-- 'unknown_product' (nothing filed). Raises on anything else, so the webhook answers 500 and
-- RevenueCat retries; the whole call is one transaction, so a failed credit files nothing.
create or replace function public.apple_purchase_credit(
  p_tx text, p_app_user text, p_product text, p_env text, p_rc_event text,
  p_amount_cents int, p_currency text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  pr   record;
  uid  uuid;
  ref  text := 'apple_' || p_tx;
  cur  text := lower(coalesce(nullif(p_currency, ''), 'usd'));
  fp   boolean;
begin
  select * into pr from apple_product(p_product);
  if not found then return 'unknown_product'; end if;

  if p_app_user ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    select id into uid from auth.users where id = p_app_user::uuid;
  end if;

  insert into apple_purchases (transaction_id, app_user, user_id, product_id, package_id, environment,
                               rc_event, amount_cents, currency, status)
    values (p_tx, p_app_user, uid, p_product, pr.package_id, upper(p_env),
            p_rc_event, p_amount_cents, cur, case when uid is null then 'unmatched' else 'credited' end)
    on conflict (transaction_id) do nothing;
  if not found then return 'duplicate'; end if;
  if uid is null then return 'unmatched'; end if;

  if pr.kind = 'lives' then
    perform putt_lives_buy(ref, uid, pr.amount::int);
  elsif pr.kind = 'tokens' then
    perform runtour_credit_tokens(uid::text, ref, ref, ref, pr.package_id, pr.amount::int, p_amount_cents, cur);
  elsif pr.kind = 'pass' then
    perform runtour_grant_pass(uid::text, ref, ref, ref, pr.package_id, pr.amount, p_amount_cents, cur);
  else
    -- The first paid coin buy gets +100%, decided the way stripe-webhook decides it: no paid
    -- coin_purchase row with coins yet (a pass row carries its coins, so it counts too).
    fp := not exists (select 1 from coin_purchase where user_id = uid and status = 'paid' and coins > 0);
    perform runtour_credit_purchase(uid::text, ref, ref, ref,
      pr.package_id || case when fp then '+fp' else '' end,
      pr.amount * case when fp then 2 else 1 end, p_amount_cents, cur);
  end if;
  return 'credited';
end $$;

-- A refunded Apple buy. Answers 'refunded', 'already' (taken back before), 'unmatched' (nothing
-- was granted) or 'unknown' (no such transaction). Takes back what the Stripe paths take back for
-- the same thing: the lives (putt_lives_reclaim), or the coins, tokens and pass
-- (runtour_refund_purchase). Never below nought: what is spent stays spent.
create or replace function public.apple_purchase_refund(p_tx text)
returns text
language plpgsql security definer set search_path = public as $$
declare
  a   apple_purchases;
  ref text := 'apple_' || p_tx;
begin
  select * into a from apple_purchases where transaction_id = p_tx for update;
  if not found then return 'unknown'; end if;
  if a.status = 'refunded' then return 'already'; end if;
  if a.status = 'unmatched' then return 'unmatched'; end if;

  if (select kind from apple_product(a.product_id)) = 'lives' then
    perform putt_lives_reclaim(ref);
  else
    perform runtour_refund_purchase(ref, 'refunded');
  end if;
  update apple_purchases set status = 'refunded', refunded_at = now() where transaction_id = p_tx;
  return 'refunded';
end $$;

revoke all on function public.apple_product(text) from public, anon, authenticated;
revoke all on function public.apple_purchase_credit(text, text, text, text, text, int, text) from public, anon, authenticated;
revoke all on function public.apple_purchase_refund(text) from public, anon, authenticated;
-- the webhook calls these as service_role; revoking from public took that too, so it is granted
-- back by name. Guarded, because a test database may have no service_role.
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.apple_purchase_credit(text, text, text, text, text, int, text) to service_role';
    execute 'grant execute on function public.apple_purchase_refund(text) to service_role';
  end if;
end $$;
