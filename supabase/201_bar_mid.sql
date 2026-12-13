-- 201: Run The Pub, the night in progress follows the account (2026-12-13).
--
-- The owner: a finished night should follow you to another phone ("5. Yes").
-- A night is filed only at Open tomorrow, because what is bought after hours is
-- part of its log. Until then it lived on one device. This keeps the night in
-- progress (its commands so far and its tick) beside the pub, so another phone
-- signed in to the same account picks it up.
--
--   bar_mids                       one row a pub: the night in progress
--   bar_slot_mid_put(...)          keep it, when it is further on than what is kept
--   bar_slot_mid_get(user, slot)   read it, only while the pub is still on that night
--
-- The page sends it at rest (the night card comes up, the tab is hidden), never
-- on a timer, and never the same one twice. bar_slot_mid_put is a "save" in
-- scripts/save-writes.json: it skips a write that is not further on.
-- The row goes when its pub goes (on delete cascade). A night that was filed or
-- a pub that started over leaves a row that no longer matches, and it is not
-- returned.
--
-- Safe to run twice: create if not exists, create or replace, the same grants.
-- Needs 193 first.

create table if not exists public.bar_mids (
  bar_id         uuid primary key references public.bar_bars(id) on delete cascade,
  night          int  not null,
  seed           int  not null,
  tick           int  not null,
  config_version int  not null default 1,
  sum            text,
  log            jsonb not null,
  updated_at     timestamptz not null default now(),
  constraint bar_mids_tick_ck check (tick between 1 and 5000000),
  constraint bar_mids_log_ck check (jsonb_typeof(log) = 'array' and pg_column_size(log) < 300000)
);

alter table public.bar_mids enable row level security;
revoke all on public.bar_mids from anon, authenticated;

create or replace function public.bar_slot_mid_put(
  p_user uuid, p_slot int, p_night int, p_seed int, p_tick int, p_config_version int, p_sum text, p_log jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype; v_kept boolean := false;
begin
  if p_user is null or p_tick is null or p_tick < 1 or jsonb_typeof(p_log) is distinct from 'array' then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = p_slot;
  if not found then return null; end if;
  -- only the night the pub is on, of the pub it is now
  if p_night is distinct from b.night or p_seed is distinct from (b.bar->>'seed')::int then
    return json_build_object('kept', false);
  end if;
  insert into bar_mids as m (bar_id, night, seed, tick, config_version, sum, log)
    values (b.id, p_night, p_seed, p_tick, p_config_version, p_sum, p_log)
    on conflict (bar_id) do update
      set night = excluded.night, seed = excluded.seed, tick = excluded.tick,
          config_version = excluded.config_version, sum = excluded.sum, log = excluded.log, updated_at = now()
      where (m.night, m.seed) is distinct from (excluded.night, excluded.seed) or excluded.tick > m.tick;
  v_kept := found;
  return json_build_object('kept', v_kept);
end $$;

create or replace function public.bar_slot_mid_get(p_user uuid, p_slot int)
returns json language sql stable security definer set search_path = public as $$
  select json_build_object('night', m.night, 'seed', m.seed, 'tick', m.tick, 'v', m.config_version, 'sum', m.sum, 'log', m.log)
  from bar_bars b join bar_mids m on m.bar_id = b.id
  where b.owner = p_user and b.slot = p_slot and p_user is not null
    and m.night = b.night and m.seed = (b.bar->>'seed')::int;
$$;

revoke all on function public.bar_slot_mid_put(uuid, int, int, int, int, int, text, jsonb) from public, anon, authenticated;
revoke all on function public.bar_slot_mid_get(uuid, int) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.bar_slot_mid_put(uuid, int, int, int, int, int, text, jsonb) to service_role';
    execute 'grant execute on function public.bar_slot_mid_get(uuid, int) to service_role';
  end if;
end $$;
