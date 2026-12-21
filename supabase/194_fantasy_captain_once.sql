-- ---------------------------------------------------------------------------
-- 194_fantasy_captain_once.sql : a captain is one of your six, never a seventh copy.
--
-- The owner's call (2026-12-03): the NFL playoffs get two contests. One lineup for the whole
-- bracket (week 100), and a new contest each round (weeks 19 to 22, the league's own numbers).
-- A round board names a CAPTAIN who costs and scores 1.5x, because the Conference and Super
-- Bowl boards hold four and two teams and without him most lineups would be the same six.
--
-- HOW A CAPTAIN IS STORED. As his own board row: player_id '<id>@C', pos 'CPT', 1.5x the
-- price, and a results row worth 1.5x his points, written by the builders. So the slot check,
-- the cap, the standings, the swap and the settle all work unchanged off rows.
--
-- WHAT THAT LEAVES OPEN, AND THIS FILE CLOSES. fantasy_submit refuses the same id twice, but
-- '<id>' and '<id>@C' are two ids, so a lineup could name one man as captain and again in his
-- own slot and score him 2.5 times. A swap could do the same. So one guard on the table, the
-- way 186 guards it: every way in writes a row, and none of the functions is restated here.
--
-- Safe to run more than once. Needs 109. Touches no data: it only refuses a bad row.
-- ---------------------------------------------------------------------------

begin;

create or replace function public.fantasy_captain_once()
returns trigger
language plpgsql
set search_path = public, pg_catalog
as $$
begin
  if (select count(distinct split_part(x, '@', 1)) from unnest(new.picks) x)
     <> coalesce(array_length(new.picks, 1), 0) then
    raise exception 'your captain cannot also be in your lineup';
  end if;
  return new;
end $$;

drop trigger if exists fantasy_entries_captain_once on public.fantasy_entries;
create trigger fantasy_entries_captain_once
  before insert or update of picks on public.fantasy_entries
  for each row execute function public.fantasy_captain_once();

commit;
