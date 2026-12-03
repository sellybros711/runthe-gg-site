-- ---------------------------------------------------------------------------
-- 195_fantasy_playoff_bundle.sql : the whole playoffs winner gets a year of Run The Bundle
--
-- The owner's call (2026-12-03): "the whole playoffs winner should get a bundle for a year".
-- The whole playoffs is Fantasy week 100 (football/build/playoffs.mjs). Its winner gets what
-- a year of Run The Bundle keeps alive: both Perfect Season games (ps_premium, cfb_premium)
-- and the Arcade Card (arcade_card_year), for one year. Plus the bundle's one time bonus, the
-- Run The Tour coins and Tour Pack, written insert if absent exactly as 124 writes it, so an
-- account that already had it gets nothing twice. Every other week, the four playoff rounds
-- included, is unchanged: 30 days of Pro.
--
-- IT IS 124's fantasy_grant_pass WITH TWO THINGS CHOSEN BY THE WEEK: how long, and which
-- products. Everything else is word for word: a field of one is voided, a permanent row is
-- never given an end, a running grant is extended from its own end, and a plan's sub_until
-- is never shortened. Still a grant and not a code, so Stripe is not involved
-- (120 explains why). arcade_card_active() (101) already honours an unexpired
-- arcade_card_year row, and 124's trigger keeps grant_until and expires_at in step.
--
-- Safe to run more than once. Needs 101, 103, 114, 120 and 124. Touches no data.
-- ---------------------------------------------------------------------------

begin;

create or replace function public.fantasy_grant_pass(
  p_season int, p_week int, p_force boolean default false)
returns text
language plpgsql
volatile
security definer
set search_path = public, pg_catalog
as $$
declare
  v_prize   public.fantasy_prizes%rowtype;
  v_entries int;
  v_tag     text := 'fantasy:' || p_season || '-w' || p_week;
  v_until   timestamptz;
  /* THE WHOLE PLAYOFFS (week 100) PAYS A YEAR OF RUN THE BUNDLE. Anything else, 30 days of Pro. */
  v_bundle  boolean := p_week = 100;
  v_len     interval := case when p_week = 100 then interval '1 year' else interval '30 days' end;
  v_prods   text[] := case when p_week = 100
                         then array['ps_premium', 'cfb_premium', 'arcade_card_year']
                         else array['ps_premium', 'cfb_premium'] end;
begin
  select * into v_prize from public.fantasy_prizes
   where season = p_season and week = p_week and place = 1
   for update;
  if not found then return 'no winner'; end if;
  if v_prize.promo_state <> 'none' then return v_prize.promo_state; end if;

  select count(*)::int into v_entries from public.fantasy_entries
   where season = p_season and week = p_week;
  if v_entries < 2 and not p_force then
    update public.fantasy_prizes set promo_state = 'void'
     where season = p_season and week = p_week and place = 1;
    return 'void';
  end if;

  insert into public.premium_unlocks
    (user_id, product, source, payload, grant_until, expires_at, fulfilled_at)
  select v_prize.user_id, pr.product, v_tag,
         jsonb_build_object('season', p_season, 'week', p_week),
         now() + v_len, now() + v_len, now()
    from unnest(v_prods) as pr(product)
  on conflict (user_id, product) do update
     set grant_until = greatest(public.premium_unlocks.grant_until, now()) + v_len,
         expires_at  = greatest(public.premium_unlocks.sub_until,
                                greatest(public.premium_unlocks.grant_until, now()) + v_len),
         source      = excluded.source,
         payload     = public.premium_unlocks.payload || excluded.payload,
         granted_at  = now(),
         fulfilled_at = now()
   where public.premium_unlocks.expires_at is not null;

  /* THE BUNDLE'S BONUS, ONCE PER ACCOUNT EVER. Never a merge: a merge re-sends fulfilled_at
     as null and 103's redeem would pay the coins again (124 says the same). */
  if v_bundle then
    insert into public.premium_unlocks
      (user_id, product, source, payload, expires_at, fulfilled_at, granted_at)
    values (v_prize.user_id, 'runtour_pack', v_tag,
            jsonb_build_object('coins', 100000,
                               'packs', jsonb_build_array(jsonb_build_object('tier', 'tour', 'n', 1)),
                               'season', p_season, 'week', p_week),
            null, null, now())
    on conflict (user_id, product) do nothing;
  end if;

  /* pass_until is the games' end, as before: null when they already own both for good. */
  select case when bool_or(u.expires_at is null) then null else max(u.grant_until) end
    into v_until
    from public.premium_unlocks u
   where u.user_id = v_prize.user_id and u.product in ('ps_premium', 'cfb_premium');

  update public.fantasy_prizes
     set promo_state = 'granted', pass_until = v_until, minted_at = now()
   where season = p_season and week = p_week and place = 1;
  return 'granted';
end;
$$;

revoke all on function public.fantasy_grant_pass(int, int, boolean) from public;

commit;
