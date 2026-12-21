-- 193: Run The Bar, server saves (2026-12-01).
--
-- A bar tycoon at /bar, unlisted until launch. A signed in player's bar lives
-- here. Its Pages Function (functions/api/bar) resolves the account from the
-- browser's session, plays a filed night again with the game's own simulation,
-- and writes here with the service role. No browser role can read or write
-- any of this.
--
--   bar_bars     one row a bar: owner, the whole bar as the game keeps it, nights filed
--   bar_nights   one row a filed night: the server's own result of it
--
--   bar_open(user, seed, bar)          the bar, made on the first visit
--   bar_night_file(...)                one night, once, in order
--   bar_claim(user, bar)               a device's bar into an account that never played
--   bar_reset(user, bar)               start over: a new bar at night one, its old nights gone
--
-- bar_night_file rewrites the bar's jsonb once a filed night: the night must be
-- the bar's next one, so a resend writes nothing. bar_claim writes once, only
-- into a bar that was never played. bar_reset writes when the player asks to
-- start over. All three are "event" writes in
-- scripts/save-writes.json. Opening the game writes nothing after the first visit.
--
-- Safe to run twice: create if not exists, create or replace, the same grants.

create table if not exists public.bar_bars (
  id             uuid primary key default gen_random_uuid(),
  owner          uuid not null references auth.users(id) on delete cascade,
  slot           int  not null default 1,
  seed           int  not null,
  night          int  not null default 1,
  nights_filed   int  not null default 0,
  claimed        boolean not null default false,
  config_version int  not null default 1,
  bar            jsonb not null,
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz not null default now(),
  constraint bar_bars_owner_slot unique (owner, slot),
  constraint bar_bars_night_ck check (night between 1 and 100000),
  constraint bar_bars_bar_ck check (pg_column_size(bar) < 32000)
);

create table if not exists public.bar_nights (
  bar_id         uuid not null references public.bar_bars(id) on delete cascade,
  night_no       int  not null,
  server_day     date not null default ((now() at time zone 'America/New_York')::date),
  config_version int  not null,
  take           int  not null,
  cheers         int  not null,
  stars          numeric(3,1) not null,
  checksum       text not null,
  page_matched   boolean not null,
  filed_at       timestamptz not null default now(),
  primary key (bar_id, night_no)
);

alter table public.bar_bars   enable row level security;
alter table public.bar_nights enable row level security;
revoke all on public.bar_bars, public.bar_nights from anon, authenticated;

-- The bar, in one round trip. The first visit makes it from the bar the
-- Function sends (the game's own newBar); later visits only read.
create or replace function public.bar_open(p_user uuid, p_seed int, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype;
begin
  if p_user is null then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = 1;
  if not found then
    if jsonb_typeof(p_bar) is distinct from 'object' then return null; end if;
    insert into bar_bars (owner, seed, bar) values (p_user, p_seed, p_bar)
      on conflict (owner, slot) do nothing;
    select * into b from bar_bars where owner = p_user and slot = 1;
  end if;
  return json_build_object('bar', b.bar, 'nights_filed', b.nights_filed, 'claimed', b.claimed, 'now', now());
end $$;

-- One night, filed once. The Function has already played it again; this is
-- the server's bar, not the page's. The night must be the bar's next one, so a
-- second send of the same night (a retry, a second tab) changes nothing and
-- answers filed = false.
create or replace function public.bar_night_file(
  p_user uuid, p_night int, p_config_version int, p_bar jsonb,
  p_take int, p_cheers int, p_stars numeric, p_checksum text, p_match boolean)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype; v_new boolean := false;
begin
  if p_user is null then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = 1 for update;
  if not found then return null; end if;
  if p_night = b.night and (p_bar->>'night')::int = p_night + 1 and jsonb_typeof(p_bar) = 'object' then
    insert into bar_nights (bar_id, night_no, config_version, take, cheers, stars, checksum, page_matched)
      values (b.id, p_night, p_config_version, p_take, p_cheers, p_stars, p_checksum, p_match)
      on conflict (bar_id, night_no) do nothing;
    v_new := found;
  end if;
  if v_new then
    update bar_bars set bar = p_bar, night = p_night + 1, nights_filed = nights_filed + 1,
        config_version = p_config_version, last_seen_at = now()
      where id = b.id;
  end if;
  return json_build_object('filed', v_new, 'night', case when v_new then p_night + 1 else b.night end);
end $$;

-- A bar kept on a device, moved once into an account whose bar was never
-- played. The Function has checked it against the game's limits.
create or replace function public.bar_claim(p_user uuid, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype; v_ok boolean := false;
begin
  if p_user is null or jsonb_typeof(p_bar) is distinct from 'object' then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = 1 for update;
  if not found then return null; end if;
  if b.nights_filed = 0 and b.night = 1 and not b.claimed then
    update bar_bars set bar = p_bar, night = greatest(1, coalesce((p_bar->>'night')::int, 1)), seed = coalesce((p_bar->>'seed')::int, seed),
        claimed = true, last_seen_at = now()
      where id = b.id;
    v_ok := true;
  end if;
  return json_build_object('claimed', v_ok);
end $$;

-- Start over: the player asked. The Function made the new bar (night one,
-- from the game's own newBar); the old nights go with the old bar.
create or replace function public.bar_reset(p_user uuid, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype;
begin
  if p_user is null or jsonb_typeof(p_bar) is distinct from 'object' or coalesce((p_bar->>'night')::int, 0) <> 1 then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = 1 for update;
  if not found then return null; end if;
  delete from bar_nights where bar_id = b.id;
  update bar_bars set bar = p_bar, night = 1, nights_filed = 0, claimed = false, seed = coalesce((p_bar->>'seed')::int, seed), last_seen_at = now()
    where id = b.id;
  return json_build_object('reset', true);
end $$;

-- The server role only (183's lesson: a revoke from public takes the service
-- role's execute with it, so it is granted back by name).
revoke all on function public.bar_open(uuid, int, jsonb) from public, anon, authenticated;
revoke all on function public.bar_night_file(uuid, int, int, jsonb, int, int, numeric, text, boolean) from public, anon, authenticated;
revoke all on function public.bar_claim(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.bar_reset(uuid, jsonb) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.bar_open(uuid, int, jsonb) to service_role';
    execute 'grant execute on function public.bar_night_file(uuid, int, int, jsonb, int, int, numeric, text, boolean) to service_role';
    execute 'grant execute on function public.bar_claim(uuid, jsonb) to service_role';
    execute 'grant execute on function public.bar_reset(uuid, jsonb) to service_role';
    execute 'grant select, insert, update, delete on public.bar_bars, public.bar_nights to service_role';
  end if;
end $$;
