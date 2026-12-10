-- ---------------------------------------------------------------------------
-- 200_runtour_pass_history.sql : the golf Tour Pass seasons this account bought.
--
-- The owner's call (2026-12-10): a player who bought an earlier season's pass and has not
-- bought this one is greeted with "Welcome back. You had the Season 1 pass." on the Today bar,
-- the pass page and the season popup. runtour_wallet() only answers for the current season,
-- so the page asks this for the rest.
--
-- It reads the caller's own rows only (auth.uid()), returns periods like {S1,S2}, and
-- nothing for a guest. The page fails soft: before this runs it falls back to what the
-- browser remembers.
--
-- Safe to run more than once.
-- ---------------------------------------------------------------------------

create or replace function public.runtour_pass_history()
returns text[]
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(array_agg(distinct period order by period), '{}'::text[])
  from public.tour_pass
  where user_id = auth.uid();
$$;

revoke all on function public.runtour_pass_history() from public, anon;
grant execute on function public.runtour_pass_history() to authenticated;
