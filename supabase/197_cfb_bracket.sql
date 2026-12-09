-- ---------------------------------------------------------------------------
-- 197_cfb_bracket.sql : the College Football Playoff Bracket Challenge.
--
-- The owner's call (2026-12-08): "a bracket challenge ... for filling out the correct results
-- for the college football playoff bracket. Each round the points that you earn will be
-- increased, similar to standard march madness rules ... anyone can enter (1 entry per free
-- account), and the winner will win 1 year free on the pro version of CFB." And the rules
-- the owner picked the same day:
--
--   SCORING   doubles each round: 1 a first round game, 2 a quarterfinal, 4 a semifinal, 8
--             the title game. Four, four, two and one games, so 4 + 8 + 8 + 8 = 28 at most.
--   TIES      the title game's combined score, closest guess wins. Still level: whoever
--             sent their bracket first (its last change).
--   LOCK      the whole bracket at 7pm ET on the first game's day, an hour before the first
--             kickoff (the owner, 2026-12-09). Edit freely until then.
--   PRIZE     365 days of `cfb_premium`. A lifetime unlock is never touched: that winner
--             keeps the title and the sheet says Pro is already theirs.
--
-- WHERE THE RESULTS COME FROM. Nowhere new. The College Fantasy live job already writes every
-- Playoff game, score and state into cfb_fantasy_games under week 100 (128, PLAYOFF_WEEK).
-- The bracket grades off those rows: a pick of team T to win a round-r game is right once T
-- has won a round-r game. In a fixed bracket a team plays one game a round, so the round is
-- all a pick needs. The season row lists which ESPN game ids are which round.
--
-- ONE ENTRY AN ACCOUNT, AND AN ACCOUNT IS NOT A GUEST. The primary key is (season, user_id),
-- and the write refuses an anonymous session (186's rule for every contest).
--
-- THE PRIZE SOURCE IS `fantasy:cfb-bracket-<season>` ON PURPOSE. Every rule that already
-- skips a won pass reads that prefix: no gold name on a board (120), checkout still sells the
-- bundle (checkout-bundle.js), the receipt says Won. A new prefix would need all of them
-- changed and would quietly miss one.
--
-- Needs 101/124 (premium_unlocks), 128 (cfb_fantasy_games), 186 (is_full_account).
-- Safe to run more than once.
-- ---------------------------------------------------------------------------

begin;

create table if not exists public.cfb_bracket_seasons (
  season      int primary key,
  locks_at    timestamptz not null,
  -- [{slot, round, a, b}]: a and b are a team abbreviation (a seeded team) or another slot
  -- (its winner). The page draws the bracket from this and the write checks picks against it.
  slots       jsonb not null,
  -- {"<espn game id>": round} for all eleven games, and which one is the title game.
  games       jsonb not null,
  title_game  text not null,
  settled_at  timestamptz,
  created_at  timestamptz not null default now()
);
alter table public.cfb_bracket_seasons enable row level security;
drop policy if exists cfb_bracket_seasons_read on public.cfb_bracket_seasons;
create policy cfb_bracket_seasons_read on public.cfb_bracket_seasons for select using (true);
grant select on public.cfb_bracket_seasons to anon, authenticated;

create table if not exists public.cfb_bracket_entries (
  season        int not null references public.cfb_bracket_seasons(season),
  user_id       uuid not null references auth.users(id) on delete cascade,
  picks         jsonb not null,          -- {"<slot>": "<team abbr>"}
  title_total   int not null,
  display_name  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  primary key (season, user_id),
  constraint cfb_bracket_total_ck check (title_total between 0 and 200)
);
alter table public.cfb_bracket_entries enable row level security;
-- No select policy: brackets are read through the functions below, which hide every pick
-- until the lock (the picks are the answer key to nothing, but a copied bracket is a copied
-- bracket).

drop trigger if exists cfb_bracket_entries_need_account on public.cfb_bracket_entries;
create trigger cfb_bracket_entries_need_account
  before insert or update on public.cfb_bracket_entries
  for each row execute function public.contests_need_account();

create table if not exists public.cfb_bracket_prizes (
  season       int primary key references public.cfb_bracket_seasons(season),
  user_id      uuid references auth.users(id) on delete set null,
  display_name text,
  score        int,
  promo_state  text not null default 'none',
  pass_until   timestamptz,
  granted_at   timestamptz,
  constraint cfb_bracket_prize_state_ck check (promo_state in ('none', 'granted', 'void'))
);
alter table public.cfb_bracket_prizes enable row level security;

-- ─── the results, off the live job's rows ───────────────────────────────────

-- One row per finished Playoff game: its round, who won, who lost, and the combined score.
create or replace function public.cfb_bracket_finals(p_season int)
returns table (game_id text, round int, winner text, loser text, total int)
language sql
stable
security definer
set search_path = public
as $$
  select g.game_id,
         (s.games ->> g.game_id)::int,
         case when g.home_score > g.away_score then g.home else g.away end,
         case when g.home_score > g.away_score then g.away else g.home end,
         g.home_score + g.away_score
    from public.cfb_bracket_seasons s
    join public.cfb_fantasy_games g
      on g.season = s.season and g.week = 100 and s.games ? g.game_id
   where s.season = p_season
     and g.state = 'post'
     and g.home_score is not null and g.away_score is not null
     and g.home_score <> g.away_score;
$$;
grant execute on function public.cfb_bracket_finals(int) to anon, authenticated;

-- What a bracket has earned and what it can still reach. A pick is right once its team has
-- won a game in that round, dead once its team has lost any game, and pending otherwise.
create or replace function public.cfb_bracket_score(p_season int, p_picks jsonb)
returns table (score int, max_possible int, correct int)
language sql
stable
security definer
set search_path = public
as $$
  with f as (select * from public.cfb_bracket_finals(p_season)),
  picks as (
    select (sl ->> 'round')::int as round, p_picks ->> (sl ->> 'slot') as team
      from public.cfb_bracket_seasons s, jsonb_array_elements(s.slots) sl
     where s.season = p_season
  ),
  judged as (
    select p.round, (1 << (p.round - 1)) as pts,
           exists (select 1 from f where f.round = p.round and f.winner = p.team) as won,
           exists (select 1 from f where f.loser = p.team) as out
      from picks p
  )
  select coalesce(sum(pts) filter (where won), 0)::int,
         coalesce(sum(pts) filter (where won or not out), 0)::int,
         (count(*) filter (where won))::int
    from judged;
$$;
grant execute on function public.cfb_bracket_score(int, jsonb) to anon, authenticated;

-- Null when the picks are a full, possible bracket; otherwise what is wrong, in words.
create or replace function public.cfb_bracket_check(p_season int, p_picks jsonb)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_slots jsonb;
  sl      jsonb;
  v_pick  text;
  v_a     text;
  v_b     text;
begin
  select s.slots into v_slots from public.cfb_bracket_seasons s where s.season = p_season;
  if v_slots is null then return 'there is no bracket for that season'; end if;
  if p_picks is null or jsonb_typeof(p_picks) <> 'object' then return 'pick every game'; end if;
  -- Slots are listed round by round, so a slot's feeders are always judged before it.
  for sl in select value from jsonb_array_elements(v_slots) order by (value ->> 'round')::int loop
    v_pick := p_picks ->> (sl ->> 'slot');
    if v_pick is null or v_pick = '' then return 'pick every game'; end if;
    v_a := coalesce(p_picks ->> (sl ->> 'a'), sl ->> 'a');
    v_b := coalesce(p_picks ->> (sl ->> 'b'), sl ->> 'b');
    if v_pick not in (v_a, v_b) then
      return 'a pick has a team that is not in that game';
    end if;
  end loop;
  if (select count(*) from jsonb_object_keys(p_picks)) <> jsonb_array_length(v_slots) then
    return 'a pick names a game that is not in the bracket';
  end if;
  return null;
end;
$$;
grant execute on function public.cfb_bracket_check(int, jsonb) to anon, authenticated;

-- ─── entering ───────────────────────────────────────────────────────────────

create or replace function public.cfb_bracket_submit(
  p_season int, p_picks jsonb, p_title_total int)
returns timestamptz
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_user  uuid := auth.uid();
  v_locks timestamptz;
  v_bad   text;
  v_name  text;
  v_at    timestamptz;
begin
  if v_user is null then
    raise exception 'sign in to enter';
  end if;
  if not public.is_full_account() then
    raise exception 'make a free account to enter the bracket challenge' using errcode = '42501';
  end if;
  select s.locks_at into v_locks from public.cfb_bracket_seasons s where s.season = p_season;
  if v_locks is null then
    raise exception 'that bracket is not open';
  end if;
  if now() >= v_locks then
    raise exception 'brackets are locked';
  end if;
  v_bad := public.cfb_bracket_check(p_season, p_picks);
  if v_bad is not null then
    raise exception '%', v_bad;
  end if;
  if p_title_total is null or p_title_total < 0 or p_title_total > 200 then
    raise exception 'guess the title game''s total points';
  end if;
  select p.username::text into v_name from public.profiles p where p.id = v_user;
  insert into public.cfb_bracket_entries
    (season, user_id, picks, title_total, display_name)
  values (p_season, v_user, p_picks, p_title_total, v_name)
  on conflict (season, user_id) do update
     set picks = excluded.picks, title_total = excluded.title_total,
         display_name = excluded.display_name, updated_at = now()
  returning updated_at into v_at;
  return v_at;
end;
$$;
revoke all on function public.cfb_bracket_submit(int, jsonb, int) from public;
grant execute on function public.cfb_bracket_submit(int, jsonb, int) to authenticated;

create or replace function public.cfb_bracket_my_entry(p_season int)
returns table (picks jsonb, title_total int, created_at timestamptz, updated_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select e.picks, e.title_total, e.created_at, e.updated_at
    from public.cfb_bracket_entries e
   where e.season = p_season and e.user_id = auth.uid();
$$;
grant execute on function public.cfb_bracket_my_entry(int) to authenticated;

create or replace function public.cfb_bracket_entry_count(p_season int)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.cfb_bracket_entries e where e.season = p_season;
$$;
grant execute on function public.cfb_bracket_entry_count(int) to anon, authenticated;

-- ─── the board ──────────────────────────────────────────────────────────────

-- Every bracket, ranked. Nothing until the lock. Until the title game is over the order is
-- points, then what is still reachable, then the earlier bracket. After it, the tiebreak is
-- the title total guess, then the earlier bracket. cfb_bracket_settle pays place 1 off this.
create or replace function public.cfb_bracket_ranked(p_season int)
returns table (
  place int, user_id uuid, display_name text, score int, max_possible int, correct int,
  champion text, title_total int, off_by int, picks jsonb, updated_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_title text;
  v_total int;
begin
  select s.title_game into v_title from public.cfb_bracket_seasons s where s.season = p_season;
  select f.total into v_total from public.cfb_bracket_finals(p_season) f where f.game_id = v_title;
  return query
    with scored as (
      select e.user_id, e.display_name, e.picks, e.title_total, e.updated_at,
             sc.score, sc.max_possible, sc.correct,
             case when v_total is null then null else abs(e.title_total - v_total) end as off_by
        from public.cfb_bracket_entries e
        cross join lateral public.cfb_bracket_score(e.season, e.picks) sc
       where e.season = p_season
    )
    select (row_number() over (order by s.score desc,
              case when v_total is null then -s.max_possible else s.off_by end asc,
              s.updated_at asc))::int,
           s.user_id, s.display_name, s.score, s.max_possible, s.correct,
           s.picks ->> 'F', s.title_total, s.off_by, s.picks, s.updated_at
      from scored s;
end;
$$;
revoke all on function public.cfb_bracket_ranked(int) from public, anon, authenticated;

create or replace function public.cfb_bracket_standings(p_season int, p_limit int default 100)
returns table (
  place int, display_name text, score int, max_possible int, correct int,
  champion text, title_total int, picks jsonb, is_me boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_locks timestamptz;
begin
  select s.locks_at into v_locks from public.cfb_bracket_seasons s where s.season = p_season;
  if v_locks is null or now() < v_locks then
    return;
  end if;
  return query
    select r.place, r.display_name, r.score, r.max_possible, r.correct, r.champion,
           r.title_total, r.picks, coalesce(r.user_id = auth.uid(), false)
      from public.cfb_bracket_ranked(p_season) r
     order by r.place
     limit greatest(1, least(coalesce(p_limit, 100), 500));
end;
$$;
grant execute on function public.cfb_bracket_standings(int, int) to anon, authenticated;

create or replace function public.cfb_bracket_my_place(p_season int)
returns table (place int, entries int, score int, max_possible int,
               prize_state text, pass_until timestamptz, won boolean)
language plpgsql
stable
security definer
set search_path = public
as $$
declare v_locks timestamptz;
begin
  select s.locks_at into v_locks from public.cfb_bracket_seasons s where s.season = p_season;
  if v_locks is null or now() < v_locks or auth.uid() is null then
    return;
  end if;
  return query
    select r.place, (select count(*)::int from public.cfb_bracket_entries e where e.season = p_season),
           r.score, r.max_possible, pz.promo_state, pz.pass_until,
           coalesce(pz.user_id = auth.uid(), false)
      from public.cfb_bracket_ranked(p_season) r
      left join public.cfb_bracket_prizes pz on pz.season = p_season
     where r.user_id = auth.uid();
end;
$$;
grant execute on function public.cfb_bracket_my_place(int) to authenticated;

-- The winner, once there is one: anybody may read who won.
create or replace function public.cfb_bracket_winner(p_season int)
returns table (display_name text, score int, promo_state text)
language sql
stable
security definer
set search_path = public
as $$
  select p.display_name, p.score, p.promo_state
    from public.cfb_bracket_prizes p where p.season = p_season;
$$;
grant execute on function public.cfb_bracket_winner(int) to anon, authenticated;

-- ─── the prize ──────────────────────────────────────────────────────────────

-- Runs once the title game is final. Pays place 1 a year of College Pro, in the same
-- transaction that records the winner, so there is no gap where a winner is named and unpaid.
-- 120's rules: a permanent row is never touched, a running pass or plan is extended from its
-- END, a field of one is voided (p_force pays it by hand), and a second run pays nobody twice.
create or replace function public.cfb_bracket_settle(p_season int, p_force boolean default false)
returns text
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_title   text;
  v_final   int;
  v_top     record;
  v_entries int;
  v_state   text;
  v_tag     text := 'fantasy:cfb-bracket-' || p_season;
  v_until   timestamptz;
begin
  select s.title_game into v_title from public.cfb_bracket_seasons s
   where s.season = p_season for update;
  if v_title is null then return 'no bracket'; end if;
  select f.total into v_final from public.cfb_bracket_finals(p_season) f where f.game_id = v_title;
  if v_final is null then return 'title game not final'; end if;

  select promo_state into v_state from public.cfb_bracket_prizes where season = p_season;
  if v_state is not null and v_state <> 'none' then return v_state; end if;

  select count(*)::int into v_entries from public.cfb_bracket_entries where season = p_season;
  select r.* into v_top from public.cfb_bracket_ranked(p_season) r where r.place = 1;
  if v_top.user_id is null then
    update public.cfb_bracket_seasons set settled_at = now() where season = p_season;
    return 'no entries';
  end if;

  insert into public.cfb_bracket_prizes (season, user_id, display_name, score)
  values (p_season, v_top.user_id, v_top.display_name, v_top.score)
  on conflict (season) do update
     set user_id = excluded.user_id, display_name = excluded.display_name, score = excluded.score;

  if v_entries < 2 and not p_force then
    update public.cfb_bracket_prizes set promo_state = 'void' where season = p_season;
    update public.cfb_bracket_seasons set settled_at = now() where season = p_season;
    return 'void';
  end if;

  insert into public.premium_unlocks
    (user_id, product, source, payload, expires_at, fulfilled_at)
  values (v_top.user_id, 'cfb_premium', v_tag,
          jsonb_build_object('season', p_season, 'league', 'cfb', 'contest', 'bracket'),
          now() + interval '365 days', now())
  on conflict (user_id, product) do update
     set expires_at   = greatest(public.premium_unlocks.expires_at, now()) + interval '365 days',
         source       = excluded.source,
         payload      = excluded.payload,
         granted_at   = now(),
         fulfilled_at = now()
   where public.premium_unlocks.expires_at is not null;

  select case when u.expires_at is null then null else u.expires_at end into v_until
    from public.premium_unlocks u
   where u.user_id = v_top.user_id and u.product = 'cfb_premium';

  update public.cfb_bracket_prizes
     set promo_state = 'granted', pass_until = v_until, granted_at = now()
   where season = p_season;
  update public.cfb_bracket_seasons set settled_at = now() where season = p_season;
  return 'granted';
end;
$$;
revoke all on function public.cfb_bracket_settle(int, boolean) from public, anon, authenticated;

-- The live job's final write of the title game settles the bracket in the same transaction.
create or replace function public.cfb_bracket_settle_on_final()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.week = 100 and new.state = 'post'
     and exists (select 1 from public.cfb_bracket_seasons s
                  where s.season = new.season and s.title_game = new.game_id
                    and s.settled_at is null) then
    /* NEVER BREAKS THE LIVE JOB. A failed settle must not roll back the score write it rode
       in on: the game stays final, the bracket stays unsettled, and settling it by hand
       (select public.cfb_bracket_settle(2026)) is the fix. */
    begin
      perform public.cfb_bracket_settle(new.season);
    exception when others then
      raise warning 'cfb_bracket_settle failed: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists cfb_bracket_settle_on_final on public.cfb_fantasy_games;
create trigger cfb_bracket_settle_on_final
  after insert or update on public.cfb_fantasy_games
  for each row execute function public.cfb_bracket_settle_on_final();

-- ─── the 2026 bracket ───────────────────────────────────────────────────────
--
-- Straight seeding, one to twelve, read off the Playoff board ESPN published on 2026-12-06
-- (cfb/data/fantasy/pool_2026_w100.json: each team's rank is its seed, and every first round
-- pairing is 5-12, 6-11, 7-10 and 8-9). The top four have byes and host the quarterfinals:
-- 1 meets the 8-9 winner, 2 the 7-10, 3 the 6-11, 4 the 5-12. The semifinals are 1/8/9 against
-- 4/5/12 and 2/7/10 against 3/6/11. cfb/data/bracket/bracket_2026.json is the same bracket
-- for the page, and test_bracket_challenge.mjs holds the two to each other.
insert into public.cfb_bracket_seasons (season, locks_at, slots, games, title_game)
values (2026, '2026-12-19T00:00:00Z',
  '[
    {"slot":"R1-8v9",  "round":1, "a":"BYU",  "b":"IU"},
    {"slot":"R1-7v10", "round":1, "a":"MIA",  "b":"TTU"},
    {"slot":"R1-6v11", "round":1, "a":"TENN", "b":"IOWA"},
    {"slot":"R1-5v12", "round":1, "a":"TEX",  "b":"BOIS"},
    {"slot":"QF-1",    "round":2, "a":"UGA",  "b":"R1-8v9"},
    {"slot":"QF-2",    "round":2, "a":"UTAH", "b":"R1-7v10"},
    {"slot":"QF-3",    "round":2, "a":"ND",   "b":"R1-6v11"},
    {"slot":"QF-4",    "round":2, "a":"WAKE", "b":"R1-5v12"},
    {"slot":"SF-1",    "round":3, "a":"QF-1", "b":"QF-4"},
    {"slot":"SF-2",    "round":3, "a":"QF-2", "b":"QF-3"},
    {"slot":"F",       "round":4, "a":"SF-1", "b":"SF-2"}
  ]'::jsonb,
  '{"401874295":1,"401874296":1,"401874297":1,"401874298":1,
    "401874299":2,"401874320":2,"401874342":2,"401874321":2,
    "401874300":3,"401874301":3,"401874322":4}'::jsonb,
  '401874322')
on conflict (season) do update set locks_at = excluded.locks_at;

commit;
