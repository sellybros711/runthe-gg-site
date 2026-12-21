-- 194: Run The Pub, three pubs an account (2026-12-03).
--
-- The owner: "give each signed in user 3 save spaces so they can save up to 3
-- bars they have made". bar_bars has had a slot column (1) since 193; these
-- functions take the slot. They have new names, so 193's functions stay as they
-- are: the page a deploy behind keeps working on slot 1, and running 193 again
-- later breaks nothing.
--
--   bar_slot_open(user, slot, seed, bar)    the pub in a slot, made on the first visit
--   bar_slot_night_file(...)                one night, once, in order
--   bar_slot_claim(user, slot, bar)         a device's pub into a slot never played
--   bar_slot_reset(user, slot, bar)         start that pub over
--   bar_slots(user)                         what is in each slot, for the home screen (reads only)
--   bar_slot_drop(user, slot)               delete a pub, its nights with it
--
-- Writes: the same "event" writes as 193 (scripts/save-writes.json). bar_slots
-- writes nothing. bar_slot_drop deletes the row, when the player asks.
--
-- Safe to run twice: create or replace, the same grants. Needs 193 first.

-- The pub in a slot, in one round trip. Slots are 1 to 3.
create or replace function public.bar_slot_open(p_user uuid, p_slot int, p_seed int, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype;
begin
  if p_user is null or p_slot is null or p_slot not between 1 and 3 then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = p_slot;
  if not found then
    if jsonb_typeof(p_bar) is distinct from 'object' then return null; end if;
    insert into bar_bars (owner, slot, seed, bar) values (p_user, p_slot, p_seed, p_bar)
      on conflict (owner, slot) do nothing;
    select * into b from bar_bars where owner = p_user and slot = p_slot;
  end if;
  return json_build_object('bar', b.bar, 'nights_filed', b.nights_filed, 'claimed', b.claimed, 'now', now());
end $$;

create or replace function public.bar_slot_night_file(
  p_user uuid, p_slot int, p_night int, p_config_version int, p_bar jsonb,
  p_take int, p_cheers int, p_stars numeric, p_checksum text, p_match boolean)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype; v_new boolean := false;
begin
  if p_user is null then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = p_slot for update;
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

create or replace function public.bar_slot_claim(p_user uuid, p_slot int, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype; v_ok boolean := false;
begin
  if p_user is null or jsonb_typeof(p_bar) is distinct from 'object' then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = p_slot for update;
  if not found then return null; end if;
  if b.nights_filed = 0 and b.night = 1 and not b.claimed then
    update bar_bars set bar = p_bar, night = greatest(1, coalesce((p_bar->>'night')::int, 1)), seed = coalesce((p_bar->>'seed')::int, seed),
        claimed = true, last_seen_at = now()
      where id = b.id;
    v_ok := true;
  end if;
  return json_build_object('claimed', v_ok);
end $$;

create or replace function public.bar_slot_reset(p_user uuid, p_slot int, p_bar jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare b public.bar_bars%rowtype;
begin
  if p_user is null or jsonb_typeof(p_bar) is distinct from 'object' or coalesce((p_bar->>'night')::int, 0) <> 1 then return null; end if;
  select * into b from bar_bars where owner = p_user and slot = p_slot for update;
  if not found then return null; end if;
  delete from bar_nights where bar_id = b.id;
  update bar_bars set bar = p_bar, night = 1, nights_filed = 0, claimed = false, seed = coalesce((p_bar->>'seed')::int, seed), last_seen_at = now()
    where id = b.id;
  return json_build_object('reset', true);
end $$;

-- What the home screen shows for each pub: no whole bar, only its card.
create or replace function public.bar_slots(p_user uuid)
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
      'slot', slot, 'night', night, 'filed', nights_filed,
      'name', bar->'layout'->>'name', 'cash', bar->'cash', 'rep', bar->'rep', 'chapter', bar->'chap'->'n',
      'me', bar->'layout'->'me', 'seen', last_seen_at) order by slot), '[]'::json)
  from bar_bars where owner = p_user and p_user is not null;
$$;

-- Delete a pub: the player asked, and confirmed. Its nights go with it (on delete cascade).
create or replace function public.bar_slot_drop(p_user uuid, p_slot int)
returns json language plpgsql security definer set search_path = public as $$
begin
  if p_user is null then return null; end if;
  delete from bar_bars where owner = p_user and slot = p_slot;
  return json_build_object('dropped', found);
end $$;

revoke all on function public.bar_slot_open(uuid, int, int, jsonb) from public, anon, authenticated;
revoke all on function public.bar_slot_night_file(uuid, int, int, int, jsonb, int, int, numeric, text, boolean) from public, anon, authenticated;
revoke all on function public.bar_slot_claim(uuid, int, jsonb) from public, anon, authenticated;
revoke all on function public.bar_slot_reset(uuid, int, jsonb) from public, anon, authenticated;
revoke all on function public.bar_slots(uuid) from public, anon, authenticated;
revoke all on function public.bar_slot_drop(uuid, int) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.bar_slot_open(uuid, int, int, jsonb) to service_role';
    execute 'grant execute on function public.bar_slot_night_file(uuid, int, int, int, jsonb, int, int, numeric, text, boolean) to service_role';
    execute 'grant execute on function public.bar_slot_claim(uuid, int, jsonb) to service_role';
    execute 'grant execute on function public.bar_slot_reset(uuid, int, jsonb) to service_role';
    execute 'grant execute on function public.bar_slots(uuid) to service_role';
    execute 'grant execute on function public.bar_slot_drop(uuid, int) to service_role';
  end if;
end $$;
