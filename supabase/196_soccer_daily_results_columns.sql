-- Run The Pitch: account ids are no longer readable from the Daily's results table. Run once in
-- the Supabase SQL editor, AFTER the pull request that carries this file is merged and live.
-- Idempotent: safe to re-run. Order: after 12_daily_challenge.sql.
--
-- WHY
-- 12 granted select on all of daily_results to anon and authenticated, so anyone could read every
-- account's uuid from /rest/v1/daily_results (QA's note, 2026-11-30; the owner's yes,
-- 2026-12-05). The ids are opaque, but the board never needed them.
--
-- WHAT
--   column grants    a browser role reads the board's columns only. user_id is not granted, so
--                    it can be neither read nor filtered on.
--   my_daily_results()        the caller's own Daily rows, for the profile's history.
--   my_daily_played(p_date)   has the caller's account played that day.
-- Both functions answer only for auth.uid(). The page calls them and, while they are missing,
-- falls back to the old read: so merge first, then run this.
-- The row policy (12: every row, select only) and the board view (189, or 192's) do not change.
-- Writes do not change: submit_daily and the claim run as their owner.
-- A re-run of 12_daily_challenge.sql grants the whole table again: run this file after it.

create or replace function public.my_daily_results()
returns table (player_ids text[], overall numeric, progress int)
language sql stable security definer set search_path = public as $$
  select r.player_ids, r.overall, r.progress
    from public.daily_results r
   where r.user_id = auth.uid()
   order by r.date desc
   limit 4000;
$$;

create or replace function public.my_daily_played(p_date date)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.daily_results r where r.user_id = auth.uid() and r.date = p_date);
$$;

revoke all on function public.my_daily_results() from public, anon;
revoke all on function public.my_daily_played(date) from public, anon;
grant execute on function public.my_daily_results() to authenticated;
grant execute on function public.my_daily_played(date) to authenticated;

revoke all on public.daily_results from public, anon, authenticated;
grant select (id, date, theme_id, overall, progress, result, furthest, player_ids, slots, name, flag, created_at)
  on public.daily_results to anon, authenticated;

notify pgrst, 'reload schema';
