-- 202: Run The Pub, the daily gift (2026-12-22).
--
-- The owner: a weekly cycle of daily gifts, "a small coin amount based on your
-- chapter each day and then a free happy hour on the 7th day or something and
-- maybe also a special clothing item each week". A day missed costs nothing:
-- the count goes up by one a gift, never by the calendar.
--
--   bar_gifts                    one row a gift opened: which one, the day, the pub it went to, what was in it
--   bar_gift_get(user, slot)     where the account is, what is ready, and what this pub has not banked yet
--   bar_gift_claim(...)          open today's, once a day by this database's own clock
--
-- The day turns at midnight in New York, as bar_nights.server_day does.
--
-- The cash is never written to a bar here. The page puts the gift in the
-- night's command log, the Function checks it against these rows and plays the
-- night, and the bar it files carries the number of the last gift banked
-- (bar -> 'gift' -> 'n'). So a gift is paid once, and one that never got there
-- is handed out again. No jsonb is written, so scripts/save-writes.json has no
-- entry for it. One small row a day an account plays, and only when asked.
--
-- Safe to run twice: create if not exists, create or replace, the same grants.
-- Needs 193 and 194 first. It changes nothing they made.

create table if not exists public.bar_gifts (
  owner     uuid not null references auth.users(id) on delete cascade,
  n         int  not null,
  day       date not null,
  bar_id    uuid references public.bar_bars(id) on delete set null,
  seed      int  not null,
  cash      int  not null,
  happy     boolean not null default false,
  item      text,
  opened_at timestamptz not null default now(),
  primary key (owner, n),
  constraint bar_gifts_one_a_day unique (owner, day),
  constraint bar_gifts_one_of_each unique (owner, item),
  constraint bar_gifts_n_ck check (n >= 1),
  constraint bar_gifts_cash_ck check (cash between 0 and 1000),
  constraint bar_gifts_item_ck check (item is null or length(item) between 1 and 40)
);
-- a pub that is deleted looks its gifts up by this
create index if not exists bar_gifts_bar on public.bar_gifts (bar_id);

alter table public.bar_gifts enable row level security;
revoke all on public.bar_gifts from anon, authenticated;

-- Reads only. `n` gifts opened so far, `ready` when today's is not, `next_s`
-- seconds to the next midnight, every piece the account has, and `pays`: the
-- gifts sent to the pub in this slot that its bar has not banked.
create or replace function public.bar_gift_get(p_user uuid, p_slot int)
returns json language sql stable security definer set search_path = public as $$
  with t as (select (now() at time zone 'America/New_York')::date as today),
       b as (select id, (bar->>'seed')::int as seed, coalesce((bar->'gift'->>'n')::int, 0) as banked
               from bar_bars where owner = p_user and slot = p_slot),
       g as (select * from bar_gifts where owner = p_user)
  select case when p_user is null then null else json_build_object(
    'n', (select coalesce(max(g.n), 0) from g),
    'ready', (select coalesce(max(g.day) < (select today from t), true) from g),
    'next_s', (select ceil(extract(epoch from ((today + 1)::timestamp at time zone 'America/New_York') - now()))::int from t),
    'items', (select coalesce(json_agg(g.item order by g.n), '[]'::json) from g where g.item is not null),
    'pays', (select coalesce(json_agg(json_build_object('n', g.n, 'cash', g.cash, 'happy', g.happy, 'item', g.item) order by g.n), '[]'::json)
               from g join b on g.bar_id = b.id and g.seed = b.seed where g.n > b.banked)
  ) end;
$$;

-- Open today's. The Function says what is in it (from the game's own numbers
-- and the pub it has stored); this says whether it is time. The number must be
-- the account's next one and the day must have no gift yet, so a second send,
-- a second tab or a second phone changes nothing and answers claimed = false.
create or replace function public.bar_gift_claim(
  p_user uuid, p_slot int, p_seed int, p_n int, p_cash int, p_happy boolean, p_item text)
returns json language plpgsql security definer set search_path = public as $$
declare v_bar uuid; v_last int; v_new boolean := false;
begin
  if p_user is null or p_n is null then return null; end if;
  select id into v_bar from bar_bars where owner = p_user and slot = p_slot and (bar->>'seed')::int = p_seed;
  if not found then return null; end if;
  select coalesce(max(n), 0) into v_last from bar_gifts where owner = p_user;
  if p_n = v_last + 1 then
    insert into bar_gifts (owner, n, day, bar_id, seed, cash, happy, item)
      values (p_user, p_n, (now() at time zone 'America/New_York')::date, v_bar, p_seed, p_cash, coalesce(p_happy, false), p_item)
      on conflict do nothing;
    v_new := found;
  end if;
  return json_build_object('claimed', v_new, 'gift', bar_gift_get(p_user, p_slot));
end $$;

revoke all on function public.bar_gift_get(uuid, int) from public, anon, authenticated;
revoke all on function public.bar_gift_claim(uuid, int, int, int, int, boolean, text) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.bar_gift_get(uuid, int) to service_role';
    execute 'grant execute on function public.bar_gift_claim(uuid, int, int, int, int, boolean, text) to service_role';
    execute 'grant select, insert, update, delete on public.bar_gifts to service_role';
  end if;
end $$;
