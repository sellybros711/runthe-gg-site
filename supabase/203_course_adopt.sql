-- 203: Run The Course, an unplayed account takes the device's course (2026-12-22).
--
-- An account's course is made once, from one seed (187 course_open), and a
-- played day is only the same day on a course of the same seed. So a player
-- who opened the game signed in, played as a guest somewhere else, then chose
-- "Keep this device's course" had days the account could not take.
--
--   course_adopt(user, seed, holes)   the account's course, made again from
--                                     this seed, only while no day is filed
--
-- It takes a seed and nothing else about the course: no cash, no stars, no
-- unlocks. The old row goes and course_open makes the new one, so it is the
-- same new course a first visit makes, from the same code. After that the
-- device's days are filed one by one and replayed, as they always were.
--
-- A course with a day filed is never touched: the answer is adopted = false
-- and the course as stored. The same seed again writes nothing.
--
-- No jsonb column is rewritten here (a row is deleted and made again), so it
-- has no entry in scripts/save-writes.json.
--
-- Safe to run twice: create or replace, the same grants. No table and no row
-- changes when it runs. Needs 187.

create or replace function public.course_adopt(p_user uuid, p_seed int, p_holes jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare c public.course_courses%rowtype; r json; v_adopted boolean;
begin
  if p_user is null or p_seed is null then return null; end if;
  -- locked, so a day being filed right now is either seen here or files after
  select * into c from course_courses where owner = p_user and slot = 1 for update;
  if found and c.shifts_filed = 0 and c.seed <> p_seed
     and not exists (select 1 from course_shifts s where s.course_id = c.id) then
    delete from course_courses where id = c.id and shifts_filed = 0;
  end if;
  r := course_open(p_user, p_seed, p_holes);
  -- raised, not returned: the delete above is undone with it
  if r is null then raise exception 'course_adopt: no course was made'; end if;
  v_adopted := (r->'course'->>'seed')::int = p_seed and (r->'course'->>'shifts_filed')::int = 0;
  return json_build_object('adopted', v_adopted, 'row', r);
end $$;

-- The server role only, granted back by name (183's lesson).
revoke all on function public.course_adopt(uuid, int, jsonb) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.course_adopt(uuid, int, jsonb) to service_role';
  end if;
end $$;

notify pgrst, 'reload schema';
