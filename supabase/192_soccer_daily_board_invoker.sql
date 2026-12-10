-- Run The Pitch: the Daily's board view runs as the reader. Run once in the Supabase SQL
-- editor. Idempotent: safe to re-run. Order: after 189_soccer_daily_guest.sql.
--
-- WHY
-- Supabase's advisor flags public.daily_board (189) CRITICAL: "Security Definer View". The view
-- ran as its owner so that it could read soccer_daily_guest, a table no browser role may read.
-- QA tested that nothing could be written through it and nothing leaked, so there was no hole.
-- This clears the flag properly (the hub's ask, 2026-11-30).
--
-- WHAT
-- The view becomes security_invoker: it shows what the reader may read, and no more. So the
-- reader is given exactly the board's part of the guest table:
--   a select policy   every guest row (the board is public), select only
--   column grants     the board's columns. The guest id (the device's HMAC) and the theme are
--                     NOT granted, so no browser role can read them through the view, the
--                     table or anything else.
-- daily_results is already world readable for the board (12_daily_challenge.sql). The grant is
-- restated here as the safety net on a fresh database.
-- The view's columns, names and order do not change. The page does not change.

drop policy if exists soccer_daily_guest_board_read on public.soccer_daily_guest;
create policy soccer_daily_guest_board_read on public.soccer_daily_guest
  for select to anon, authenticated using (true);

revoke all on public.soccer_daily_guest from public, anon, authenticated;
grant select (id, date, name, overall, progress, result, furthest, player_ids, slots, created_at)
  on public.soccer_daily_guest to anon, authenticated;

-- the board's columns only: never user_id (196 holds the same list)
grant select (id, date, theme_id, overall, progress, result, furthest, player_ids, slots, name, flag, created_at)
  on public.daily_results to anon, authenticated;

create or replace view public.daily_board
with (security_invoker = true) as
  select r.id, r.date, r.name, r.flag, r.overall, r.progress, r.result, r.furthest,
         r.player_ids, r.slots, r.created_at, false as guest
    from public.daily_results r
  union all
  select -g.id, g.date, g.name, null::text, g.overall, g.progress, g.result, g.furthest,
         g.player_ids, g.slots, g.created_at, true
    from public.soccer_daily_guest g;
alter view public.daily_board set (security_invoker = true);

-- read only, whatever the default privileges handed out
revoke all on public.daily_board from public, anon, authenticated;
grant select on public.daily_board to anon, authenticated;

notify pgrst, 'reload schema';
