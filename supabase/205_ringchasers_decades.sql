-- ---------------------------------------------------------------------------
-- 205_ringchasers_decades.sql : Ring Chasers' board of Decade Scores.
--
-- Safe to run more than once. Needs profiles (usernames) and 188
-- (rtg_guest_name, the name an account wears until it picks one).
--
-- A Decade Score is struck once, after ten seasons. Each finished decade of a
-- signed in player is one row, and the first post of it stands.
--
-- THE SERVER WORKS OUT THE SCORE. The page sends its ten seasons. The Function
-- (functions/api/ringchasers) finds out who is asking from their session, checks
-- that the ten add up, works out the score and calls ringchasers_post, which
-- only the service role can. No browser role can write here at all.
--
-- The board gives out a username, the club, its first year, the score, titles
-- and wins. Never an email, an account id, or the seasons behind a score.
--
-- A SAVED CLUB NEEDS NOTHING HERE. It is a row in ps_saves (103), like the other
-- games' saves, and only its owner can read or write it.
--
-- To take a row off the board, for good:
--   update ringchasers_decades set hidden = true where id = <id>;
-- ---------------------------------------------------------------------------

create table if not exists public.ringchasers_decades (
  id         bigint generated always as identity primary key,
  user_id    uuid        not null references auth.users(id) on delete cascade,
  seed       text        not null check (seed ~ '^[A-Za-z0-9_-]{1,24}$'),
  stock      text        check (stock in ('heron', 'fox', 'owl')),
  city       text        not null check (char_length(city) between 1 and 18),
  name       text        not null check (char_length(name) between 1 and 16),
  look       text[]      not null default '{}' check (cardinality(look) in (0, 6)),
  from_year  smallint    not null check (from_year between 1974 and 2025),
  score      int         not null check (score between 0 and 24000),
  titles     smallint    not null check (titles between 0 and 10),
  wins       smallint    not null check (wins between 0 and 820),
  seasons    jsonb       not null,
  hidden     boolean     not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, seed)
);
create index if not exists ringchasers_decades_rank on public.ringchasers_decades (score desc, created_at) where not hidden;

-- read and written only through the functions below
alter table public.ringchasers_decades enable row level security;
revoke all on public.ringchasers_decades from anon, authenticated;

-- post a decade the Function has checked. The first one stands, and a day takes
-- ten at most. Returns {taken, score, rank, players} or {full: true}
create or replace function public.ringchasers_post(
  p_user uuid, p_seed text, p_stock text, p_city text, p_name text, p_look text[],
  p_from int, p_score int, p_titles int, p_wins int, p_seasons jsonb)
returns json
language plpgsql security definer set search_path = public as $$
declare
  n int := 0; kept ringchasers_decades%rowtype; rk bigint; total bigint;
begin
  if p_user is null then raise exception 'sign in to post a decade'; end if;
  perform pg_advisory_xact_lock(hashtext('ringchasers'), hashtext(p_user::text));

  select * into kept from ringchasers_decades where user_id = p_user and seed = p_seed;
  if not found then
    if (select count(*) from ringchasers_decades d where d.user_id = p_user and d.created_at > now() - interval '1 day') >= 10 then
      return json_build_object('full', true);
    end if;
    insert into ringchasers_decades (user_id, seed, stock, city, name, look, from_year, score, titles, wins, seasons)
      values (p_user, p_seed, p_stock, p_city, p_name, coalesce(p_look, '{}'), p_from, p_score, p_titles, p_wins, p_seasons)
      returning * into kept;
    n := 1;
  end if;

  select count(*) filter (where d.score > kept.score) + 1, count(*) into rk, total
    from ringchasers_decades d where not d.hidden;
  return json_build_object('taken', n > 0, 'score', kept.score, 'rank', case when kept.hidden then null else rk end, 'players', total);
end $$;

-- the board: the top rows, and the caller's own best wherever it is
create or replace function public.ringchasers_board(p_limit int default 50)
returns table (rank bigint, username text, stock text, city text, name text, look text[],
               from_year int, score int, titles int, wins int, mine boolean, decades bigint)
language sql security definer set search_path = public stable as $$
  with r as (
    select d.*, rank() over (order by d.score desc) as rk,
           row_number() over (order by d.score desc, d.created_at, d.id) as nth,
           row_number() over (partition by d.user_id order by d.score desc, d.created_at, d.id) as own,
           count(*) over () as n
      from ringchasers_decades d where not d.hidden
  )
  select r.rk, coalesce(p.username::text, rtg_guest_name(r.user_id)), r.stock, r.city, r.name, r.look,
         r.from_year::int, r.score, r.titles::int, r.wins::int, coalesce(r.user_id = auth.uid(), false), r.n
    from r left join profiles p on p.id = r.user_id
   where r.nth <= greatest(1, least(100, coalesce(p_limit, 50))) or (r.user_id = auth.uid() and r.own = 1)
   order by r.nth
$$;

revoke all on function public.ringchasers_post(uuid, text, text, text, text, text[], int, int, int, int, jsonb) from public, anon, authenticated;
revoke all on function public.ringchasers_board(int) from public;
grant execute on function public.ringchasers_post(uuid, text, text, text, text, text[], int, int, int, int, jsonb) to service_role;
grant execute on function public.ringchasers_board(int) to anon, authenticated;

-- the page finds the new functions at once, with no restart
notify pgrst, 'reload schema';
