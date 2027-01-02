-- ---------------------------------------------------------------------------
-- 204_floor_general_board.sql : Floor General's daily board.
--
-- Safe to run more than once. Needs profiles (usernames) and 188
-- (rtg_guest_name, the name an account wears until it picks one).
--
-- Five plays a day, the same for everybody, graded on the read. A signed in
-- player's first finished run is posted, once a day.
--
-- THE SERVER WORKS OUT THE SCORE. The page sends which option it picked in each
-- of the day's five plays. The Function (functions/api/floor-general) finds out
-- who is asking from their session, deals the day itself with the game's own
-- engine, grades the answers and calls floor_general_submit, which only the
-- service role can. No browser role can write here at all.
--
-- SPEED IS NOT ON THE BOARD. The page gives a few points for a quick answer, but
-- only the page saw how quick. So the board counts reads: 17 for a best read, 11
-- for a fine one, 5 for a poor one. Equal scores share a place.
--
-- The day is the Eastern calendar day, like every daily on the site. A run is
-- taken on its own day, and for three hours after midnight for one that ran late.
-- The first run for (user, day) stands and a later one changes nothing.
--
-- The display name is never sent: the board reads profiles. No reader gives out
-- an email, an account id or anybody's answers.
-- ---------------------------------------------------------------------------

create table if not exists public.floor_general_daily (
  user_id    uuid        not null references auth.users(id) on delete cascade,
  day        date        not null,
  picks      smallint[]  not null check (array_length(picks, 1) = 5 and -1 <= all (picks) and 3 >= all (picks)),
  score      smallint    not null check (score between 0 and 100),
  best_reads smallint    not null check (best_reads between 0 and 5),
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
create index if not exists floor_general_daily_rank on public.floor_general_daily (day, score desc, created_at);

create table if not exists public.floor_general_streaks (
  user_id    uuid        primary key references auth.users(id) on delete cascade,
  streak     int         not null default 0,
  best       int         not null default 0,
  last_day   date        not null,
  updated_at timestamptz not null default now()
);
create index if not exists floor_general_streaks_rank on public.floor_general_streaks (last_day, streak desc);

-- read and written only through the functions below
alter table public.floor_general_daily enable row level security;
alter table public.floor_general_streaks enable row level security;
revoke all on public.floor_general_daily from anon, authenticated;
revoke all on public.floor_general_streaks from anon, authenticated;

create or replace function public.floor_general_today() returns date
language sql stable as $$ select (now() at time zone 'America/New_York')::date $$;

-- post a run the Function has graded. The first one stands. Returns what the
-- server holds: {taken, score, best_reads, rank, players, streak, best}
create or replace function public.floor_general_submit(
  p_user uuid, p_day date, p_picks smallint[], p_score int, p_best_reads int)
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_today date := floor_general_today();
  n int; s int; b int; v_last date;
  kept floor_general_daily%rowtype;
  rk bigint; total bigint;
begin
  if p_user is null then raise exception 'sign in to post a run'; end if;
  if p_day is null or not (p_day = v_today or (p_day = v_today - 1
      and now() < (v_today::timestamp at time zone 'America/New_York') + interval '3 hours')) then
    raise exception 'that day is not open';
  end if;

  -- one post at a time for one player, so the streak is counted off both
  perform pg_advisory_xact_lock(hashtext('floor_general'), hashtext(p_user::text));

  insert into floor_general_daily (user_id, day, picks, score, best_reads)
    values (p_user, p_day, p_picks, p_score, p_best_reads)
    on conflict (user_id, day) do nothing;
  get diagnostics n = row_count;

  if n > 0 then
    -- the days in a row that end at the last day played, off the rows themselves
    select max(d.day) into v_last from floor_general_daily d where d.user_id = p_user;
    select count(*) into s from (
      select d.day, v_last - d.day as back, row_number() over (order by d.day desc) - 1 as nth
        from floor_general_daily d where d.user_id = p_user) r
     where r.back = r.nth;
    insert into floor_general_streaks (user_id, streak, best, last_day, updated_at)
      values (p_user, s, s, v_last, now())
      on conflict (user_id) do update
        set streak = excluded.streak, best = greatest(floor_general_streaks.best, excluded.streak),
            last_day = excluded.last_day, updated_at = now();
  end if;

  select * into kept from floor_general_daily where user_id = p_user and day = p_day;
  select t.streak, t.best into s, b from floor_general_streaks t where t.user_id = p_user;
  select count(*) filter (where d.score > kept.score) + 1, count(*) into rk, total
    from floor_general_daily d where d.day = p_day;
  return json_build_object('taken', n > 0, 'score', kept.score, 'best_reads', kept.best_reads,
                           'rank', rk, 'players', total, 'streak', coalesce(s, 0), 'best', coalesce(b, 0));
end $$;

-- a day's board: the top rows, and the caller's own row wherever it is
create or replace function public.floor_general_board(p_day date, p_limit int default 50)
returns table (rank bigint, username text, score int, best_reads int, mine boolean, players bigint)
language sql security definer set search_path = public stable as $$
  with r as (
    select d.*, rank() over (order by d.score desc) as rk,
           row_number() over (order by d.score desc, d.created_at, d.user_id) as nth, count(*) over () as n
      from floor_general_daily d where d.day = p_day
  )
  select r.rk, coalesce(p.username::text, rtg_guest_name(r.user_id)), r.score::int, r.best_reads::int,
         coalesce(r.user_id = auth.uid(), false), r.n
    from r left join profiles p on p.id = r.user_id
   where r.nth <= greatest(1, least(100, coalesce(p_limit, 50))) or r.user_id = auth.uid()
   order by r.nth
$$;

-- the longest streaks still alive: played today, or yesterday with today to come
create or replace function public.floor_general_streak_board(p_limit int default 50)
returns table (rank bigint, username text, streak int, best int, mine boolean, players bigint)
language sql security definer set search_path = public stable as $$
  with r as (
    select t.*, rank() over (order by t.streak desc) as rk,
           row_number() over (order by t.streak desc, t.best desc, t.updated_at, t.user_id) as nth, count(*) over () as n
      from floor_general_streaks t where t.last_day >= floor_general_today() - 1
  )
  select r.rk, coalesce(p.username::text, rtg_guest_name(r.user_id)), r.streak, r.best,
         coalesce(r.user_id = auth.uid(), false), r.n
    from r left join profiles p on p.id = r.user_id
   where r.nth <= greatest(1, least(100, coalesce(p_limit, 50))) or r.user_id = auth.uid()
   order by r.nth
$$;

revoke all on function public.floor_general_submit(uuid, date, smallint[], int, int) from public, anon, authenticated;
revoke all on function public.floor_general_board(date, int) from public;
revoke all on function public.floor_general_streak_board(int) from public;
grant execute on function public.floor_general_submit(uuid, date, smallint[], int, int) to service_role;
grant execute on function public.floor_general_board(date, int) to anon, authenticated;
grant execute on function public.floor_general_streak_board(int) to anon, authenticated;
grant execute on function public.floor_general_today() to anon, authenticated;

-- the page finds the new functions at once, with no restart
notify pgrst, 'reload schema';
