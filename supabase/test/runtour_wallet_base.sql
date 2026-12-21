-- Golf's Run The Tour wallet, for runtour_apple_purchases_test.sql. Migrations 70 to 72 live only
-- in Supabase, so this is a copy. The four functions the Stripe webhook calls are copied word for
-- word from the live database (pg_get_functiondef, read by the owner on 2026-12-21), and so are the
-- three tables' columns and constraints. Two helpers were not read: runtour_wallet_apply and
-- runtour_pass_season are STAND-INS below, doing only what the copied functions need of them.
-- Needs baseball_pro_base.sql first (auth.users and the roles).

create table if not exists public.coin_wallet (
  user_id uuid primary key references auth.users(id) on delete cascade,
  paid_coins bigint not null default 0 constraint coin_wallet_nonneg check (paid_coins >= 0),
  lifetime_purchased bigint not null default 0,
  lifetime_granted bigint not null default 0,
  updated_at timestamptz not null default now(),
  daily_tokens int not null default 0 constraint coin_wallet_tokens_nonneg check (daily_tokens >= 0)
);
create table if not exists public.coin_purchase (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  stripe_event text unique, stripe_session text, stripe_pi text, package_id text,
  coins bigint not null default 0, amount_cents int, currency text not null default 'usd',
  status text not null default 'paid' check (status = any (array['paid','refunded','disputed'])),
  created_at timestamptz not null default now(),
  tokens int not null default 0, pass_period text
);
create table if not exists public.tour_pass (
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null, granted_at timestamptz not null default now(),
  primary key (user_id, period)
);
create table if not exists public.coin_ledger (
  id bigserial primary key, user_id uuid, delta bigint, balance bigint, kind text, ref text,
  created_at timestamptz not null default now()
);

-- STAND-IN: adds delta to paid_coins (never below nought) and counts a purchase into lifetime_purchased.
create or replace function public.runtour_wallet_apply(p_user uuid, p_delta bigint, p_kind text, p_ref text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  insert into coin_wallet (user_id) values (p_user) on conflict (user_id) do nothing;
  update coin_wallet set paid_coins = greatest(0, paid_coins + p_delta),
         lifetime_purchased = lifetime_purchased + case when p_kind = 'purchase' then p_delta else 0 end,
         updated_at = now()
   where user_id = p_user returning paid_coins into v;
  insert into coin_ledger (user_id, delta, balance, kind, ref) values (p_user, p_delta, v, p_kind, p_ref);
  return v;
end $$;
-- STAND-IN: the season is fixed for the test.
create or replace function public.runtour_pass_season()
returns table (season int, season_day int, days_left int, period text)
language sql stable as $$ select 3, 17, 43, 'S3' $$;

-- COPIED from the live database, word for word.
CREATE OR REPLACE FUNCTION public.runtour_credit_purchase(p_user text, p_event text, p_session text, p_pi text, p_package text, p_coins bigint, p_amount_cents integer, p_currency text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_new bigint;
begin
  if p_user is null then raise exception 'missing user'; end if;
  v_uid := p_user::uuid;
  if p_coins is null or p_coins <= 0 then raise exception 'invalid coin amount'; end if;

  if p_event is not null and exists (select 1 from coin_purchase where stripe_event = p_event) then
    select paid_coins into v_new from coin_wallet where user_id = v_uid;
    return coalesce(v_new, 0);                    -- already fulfilled
  end if;

  begin
    insert into coin_purchase (user_id, stripe_event, stripe_session, stripe_pi,
                               package_id, coins, amount_cents, currency, status)
      values (v_uid, p_event, p_session, p_pi,
              p_package, p_coins, p_amount_cents, coalesce(p_currency,'usd'), 'paid');
  exception when unique_violation then             -- duplicate event delivered concurrently
    select paid_coins into v_new from coin_wallet where user_id = v_uid;
    return coalesce(v_new, 0);
  end;

  return runtour_wallet_apply(v_uid, p_coins, 'purchase', coalesce(p_event, p_session));
end $function$;

CREATE OR REPLACE FUNCTION public.runtour_credit_tokens(p_user text, p_event text, p_session text, p_pi text, p_package text, p_tokens integer, p_amount_cents integer, p_currency text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_bal int;
begin
  if p_user is null then raise exception 'missing user'; end if;
  v_uid := p_user::uuid;
  if p_tokens is null or p_tokens <= 0 then raise exception 'invalid token amount'; end if;

  if p_event is not null and exists (select 1 from coin_purchase where stripe_event = p_event) then
    select daily_tokens into v_bal from coin_wallet where user_id = v_uid;
    return coalesce(v_bal, 0);                     -- already fulfilled
  end if;

  begin
    insert into coin_purchase (user_id, stripe_event, stripe_session, stripe_pi,
                               package_id, coins, tokens, amount_cents, currency, status)
      values (v_uid, p_event, p_session, p_pi,
              p_package, 0, p_tokens, p_amount_cents, coalesce(p_currency,'usd'), 'paid');
  exception when unique_violation then             -- duplicate event delivered concurrently
    select daily_tokens into v_bal from coin_wallet where user_id = v_uid;
    return coalesce(v_bal, 0);
  end;

  insert into coin_wallet (user_id) values (v_uid) on conflict (user_id) do nothing;
  update coin_wallet set daily_tokens = daily_tokens + p_tokens, updated_at = now()
   where user_id = v_uid returning daily_tokens into v_bal;
  insert into coin_ledger (user_id, delta, balance, kind, ref)
    values (v_uid, p_tokens, coalesce((select paid_coins from coin_wallet where user_id=v_uid),0), 'token', coalesce(p_event,p_session));
  return v_bal;
end $function$;

CREATE OR REPLACE FUNCTION public.runtour_grant_pass(p_user text, p_event text, p_session text, p_pi text, p_package text, p_coins bigint, p_amount_cents integer, p_currency text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid; v_period text;
begin
  if p_user is null then raise exception 'missing user'; end if;
  v_uid := p_user::uuid;
  select period into v_period from runtour_pass_season();

  if p_event is not null and exists (select 1 from coin_purchase where stripe_event = p_event) then
    return v_period;                               -- already fulfilled
  end if;

  begin
    insert into coin_purchase (user_id, stripe_event, stripe_session, stripe_pi,
                               package_id, coins, pass_period, amount_cents, currency, status)
      values (v_uid, p_event, p_session, p_pi,
              p_package, coalesce(p_coins,0), v_period, p_amount_cents, coalesce(p_currency,'usd'), 'paid');
  exception when unique_violation then             -- duplicate event delivered concurrently
    return v_period;
  end;

  insert into tour_pass (user_id, period) values (v_uid, v_period)
    on conflict (user_id, period) do nothing;
  if coalesce(p_coins,0) > 0 then
    perform runtour_wallet_apply(v_uid, p_coins, 'purchase', coalesce(p_event, p_session));
  end if;
  return v_period;
end $function$;

CREATE OR REPLACE FUNCTION public.runtour_refund_purchase(p_ref text, p_status text DEFAULT 'refunded'::text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r coin_purchase%rowtype; v_new bigint;
begin
  select * into r from coin_purchase
   where stripe_event = p_ref or stripe_pi = p_ref
   order by created_at desc limit 1;
  if not found then return null; end if;
  if r.status <> 'paid' then                       -- already refunded/disputed
    select paid_coins into v_new from coin_wallet where user_id = r.user_id;
    return coalesce(v_new, 0);
  end if;
  update coin_purchase set status = coalesce(p_status,'refunded') where id = r.id;

  -- tokens: remove up to the granted amount (clamp at zero)
  if coalesce(r.tokens,0) > 0 then
    update coin_wallet set daily_tokens = greatest(0, daily_tokens - r.tokens), updated_at = now()
     where user_id = r.user_id;
    insert into coin_ledger (user_id, delta, balance, kind, ref)
      values (r.user_id, -r.tokens, coalesce((select paid_coins from coin_wallet where user_id=r.user_id),0), 'token', 'refund:'||p_ref);
  end if;
  -- pass: revoke the period's entitlement
  if r.pass_period is not null then
    delete from tour_pass where user_id = r.user_id and period = r.pass_period;
  end if;
  -- coins: claw back any credited coins (pass reward or coin pack)
  if coalesce(r.coins,0) > 0 then
    return runtour_wallet_apply(r.user_id, -r.coins, 'refund', p_ref);
  end if;
  select paid_coins into v_new from coin_wallet where user_id = r.user_id;
  return coalesce(v_new, 0);
end $function$;
