-- ---------------------------------------------------------------------------
-- 199_cfb_bracket_entrants.sql : who is in the Bracket Challenge, by name only.
--
-- The owner (2026-12-10): pressing Save looked like nothing happened. It should take you to
-- everybody who has entered, without their picks. This is that list, the bracket's twin of
-- 112's fantasy_entrants: a name, an entry number and whether the row is yours. It selects NO
-- pick, no champion and no tiebreak guess, so however the page paints it the payload cannot
-- carry anybody's bracket before the lock.
--
-- It answers only BEFORE the lock. From the lock the standings answer (197), with the picks,
-- and the two can never both be answering at once.
--
-- Needs 197. Safe to run twice: create or replace, and a grant.
-- ---------------------------------------------------------------------------

create or replace function public.cfb_bracket_entrants(p_season int, p_limit int default 200)
returns table (entry_no int, display_name text, is_me boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_locks timestamptz;
begin
  select s.locks_at into v_locks from public.cfb_bracket_seasons s where s.season = p_season;
  if v_locks is null or now() >= v_locks then
    return;
  end if;

  return query
    select (row_number() over (order by e.created_at, e.user_id))::int,
           e.display_name,
           /* Coalesced: `user_id = auth.uid()` is NULL, not false, for a signed out reader. */
           coalesce(e.user_id = auth.uid(), false)
      from public.cfb_bracket_entries e
     where e.season = p_season
     order by e.created_at, e.user_id
     limit greatest(1, least(coalesce(p_limit, 200), 500));
end;
$$;

grant execute on function public.cfb_bracket_entrants(int, int) to anon, authenticated;
