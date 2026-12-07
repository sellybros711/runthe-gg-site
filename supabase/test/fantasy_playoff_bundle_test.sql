-- ---------------------------------------------------------------------------
-- fantasy_playoff_bundle_test.sql : 195, driven rather than read.
--
--   the premium_yearly_test.sql chain (through 124), then
--   psql -d yr -f supabase/195_fantasy_playoff_bundle.sql
--   psql -d yr -f supabase/test/fantasy_playoff_bundle_test.sql
--
-- THE CLAIM: the whole playoffs winner (week 100) gets a year of Run The Bundle (both games
-- and the Arcade Card, plus the Run The Tour bonus once), and a round winner (weeks 19 to 22)
-- still gets 30 days of Pro. Asked of premium_products() and arcade_card_active(), the
-- questions the doors ask, as well as of the rows. Weeks 19 and 100 of 2026 are this file's.
-- ---------------------------------------------------------------------------
\set ON_ERROR_STOP on
\pset pager off

create or replace function public.claim(p_label text, p_ok boolean)
returns void language plpgsql as $$
begin
  if p_ok then raise notice 'ok    %', p_label;
  else raise exception 'FAILED: %', p_label;
  end if;
end $$;

create or replace function public.pro_of(p_user uuid)
returns text[] language plpgsql as $$
declare v text[];
begin
  perform public.become(p_user);
  v := public.premium_products();
  perform public.become(null);
  return v;
end $$;

create or replace function public.row_of(p_user uuid, p_prod text)
returns public.premium_unlocks language sql as $$
  select * from public.premium_unlocks where user_id = p_user and product = p_prod $$;

create or replace function public.apply(p_sub text, p_user uuid, p_bundle text, p_status text,
  p_end timestamptz, p_cancel boolean, p_ended timestamptz, p_kind text)
returns jsonb language sql as $$
  select public.premium_sub_apply(p_sub, p_user, p_bundle, p_status, p_end, p_cancel,
    p_ended, 'cus_' || p_sub, 'price_x', p_kind,
    '{"coins":100000,"packs":[{"tier":"tour","n":1}]}'::jsonb) $$;

/* One won week, the way fantasy_pass_test.sql plays one, so the prize goes through the
   real settle and the real grant rather than an insert that agrees with this file. */
create or replace function public.win_week(p_week int, p_winner uuid, p_other uuid)
returns void language plpgsql as $$
begin
  delete from public.fantasy_prizes where season = 2026 and week = p_week;
  delete from public.fantasy_entries where season = 2026 and week = p_week;
  delete from public.fantasy_results where season = 2026 and week = p_week;
  delete from public.fantasy_prices where season = 2026 and week = p_week;
  delete from public.fantasy_weeks where season = 2026 and week = p_week;
  insert into public.fantasy_weeks (season, week, locks_at, cap_musd, slots) values
    (2026, p_week, now() + interval '2 hours', 90.00,
     array['QB','RB','RB','WR','WR','TE']::text[]);
  insert into public.fantasy_prices (season, week, player_id, pos, price_musd, proj) values
    (2026,p_week,'qb1','QB',20.0,20.0), (2026,p_week,'qb2','QB',10.0,10.0),
    (2026,p_week,'rb1','RB',12.0,12.0), (2026,p_week,'rb2','RB',8.0,8.0),
    (2026,p_week,'rb3','RB',6.0,6.0),   (2026,p_week,'rb4','RB',5.0,5.0),
    (2026,p_week,'wr1','WR',12.0,11.0), (2026,p_week,'wr2','WR',8.0,7.0),
    (2026,p_week,'wr3','WR',5.0,5.0),   (2026,p_week,'wr4','WR',4.0,4.0),
    (2026,p_week,'te1','TE',8.0,7.0),   (2026,p_week,'te2','TE',4.0,4.0);
  perform public.become(p_winner);
  perform public.fantasy_submit(2026, p_week, array['qb1','rb1','rb2','wr1','wr2','te1']::text[]);
  perform public.become(p_other);
  perform public.fantasy_submit(2026, p_week, array['qb2','rb3','rb4','wr3','wr4','te2']::text[]);
  perform public.become(null);
  update public.fantasy_weeks set locks_at = now() - interval '1 hour'
   where season = 2026 and week = p_week;
  insert into public.fantasy_results (season, week, player_id, half_ppr) values
    (2026,p_week,'qb1',30.0), (2026,p_week,'qb2',5.0),
    (2026,p_week,'rb1',20.0), (2026,p_week,'rb2',10.0), (2026,p_week,'rb3',3.0),
    (2026,p_week,'rb4',1.0),  (2026,p_week,'wr1',18.0), (2026,p_week,'wr2',9.0),
    (2026,p_week,'wr3',3.0),  (2026,p_week,'wr4',2.0),  (2026,p_week,'te1',7.0),
    (2026,p_week,'te2',2.0);
  perform public.fantasy_mark_results(2026, p_week, 16, 16, true);
end $$;

\o /dev/null
insert into auth.users(id) values
  ('b1000000-0000-0000-0000-000000000001'),   -- W   wins the whole playoffs
  ('b2000000-0000-0000-0000-000000000002'),   -- R   wins a round
  ('b3000000-0000-0000-0000-000000000003'),   -- X   the other entrant
  ('b4000000-0000-0000-0000-000000000004')    -- B   already had the Tour bonus
on conflict do nothing;
\o

\set W '''b1000000-0000-0000-0000-000000000001'''
\set R '''b2000000-0000-0000-0000-000000000002'''
\set X '''b3000000-0000-0000-0000-000000000003'''
\set B '''b4000000-0000-0000-0000-000000000004'''

\o /dev/null
select public.win_week(100, :W, :X);
select public.win_week(19, :R, :X);
\o

select public.claim('the whole playoffs is granted',
  (select promo_state = 'granted' from public.fantasy_prizes where season = 2026 and week = 100 and place = 1));
select public.claim('its winner holds both games',
  public.pro_of(:W) @> array['ps_premium', 'cfb_premium']);
select public.claim('for a year, not 30 days',
  (select expires_at between now() + interval '364 days' and now() + interval '366 days'
     from public.row_of(:W, 'ps_premium')));
select public.claim('and the Arcade Card for the same year',
  public.arcade_card_active(:W)
  and (select expires_at between now() + interval '364 days' and now() + interval '366 days'
         from public.row_of(:W, 'arcade_card_year')));
select public.claim('and the Run The Tour bonus, waiting for golf to redeem it',
  (select fulfilled_at is null and (payload->>'coins')::int = 100000 from public.row_of(:W, 'runtour_pack')));
select public.claim('the result says the games run to the year',
  (select pass_until::date = (now() + interval '1 year')::date
     from public.fantasy_prizes where season = 2026 and week = 100 and place = 1));

select public.claim('a round winner still gets 30 days of Pro',
  (select expires_at between now() + interval '29 days' and now() + interval '31 days'
     from public.row_of(:R, 'ps_premium')));
select public.claim('and no Arcade Card, and no bonus',
  not public.arcade_card_active(:R)
  and not exists (select 1 from public.premium_unlocks where user_id = :R
                  and product in ('runtour_pack', 'arcade_card_year')));

/* A round winner who then wins the whole playoffs: the year stacks on the 30 days. */
\o /dev/null
select public.win_week(100, :R, :X);
\o
select public.claim('a round pass and the whole playoffs stack',
  (select expires_at between now() + interval '1 year 29 days' and now() + interval '1 year 31 days'
     from public.row_of(:R, 'ps_premium')));

/* The bonus is once per account, ever: a row already there is left exactly as it is. */
\o /dev/null
insert into public.premium_unlocks (user_id, product, source, payload, expires_at, fulfilled_at)
  values (:B, 'runtour_pack', 'bundle:run-the-bundle', '{"coins":100000}', null, now());
select public.win_week(100, :B, :X);
\o
select public.claim('a bonus already paid is not paid again',
  (select source = 'bundle:run-the-bundle' and fulfilled_at is not null from public.row_of(:B, 'runtour_pack')));
select public.claim('a second settle pays nobody twice',
  public.fantasy_grant_pass(2026, 100) = 'granted'
  and (select expires_at < now() + interval '366 days' from public.row_of(:B, 'ps_premium')));

\echo fantasy_playoff_bundle_test: every claim held
