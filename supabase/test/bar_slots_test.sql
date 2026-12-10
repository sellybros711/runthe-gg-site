-- Checks for 194_bar_slots.sql. Every line printed starts ' ok ' or ' FAIL '.
--   after game_events_base.sql, 193 (twice), 194 (twice) and bar_test.sql:
--   psql -d ev -f supabase/test/bar_slots_test.sql
-- Three pubs an account, each its own; slot 4 does not exist; the home card reads
-- without writing; a dropped pub takes its nights; only the service role can call.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set w '''00000000-0000-0000-0000-0000000000d1'''
insert into auth.users (id) values (:w) on conflict do nothing;
create temp table s (name text, pass boolean);

insert into s select 'slot 1 opens', (bar_slot_open(:w, 1, 11, '{"seed":11,"night":1,"cash":0,"layout":{"name":"One"}}')->'bar'->>'seed')::int = 11;
insert into s select 'slot 2 is its own pub', (bar_slot_open(:w, 2, 22, '{"seed":22,"night":1,"cash":0,"layout":{"name":"Two"}}')->'bar'->>'seed')::int = 22;
insert into s select 'slot 3 opens', bar_slot_open(:w, 3, 33, '{"seed":33,"night":1,"cash":0}') is not null;
insert into s select 'slot 4 does not exist', bar_slot_open(:w, 4, 44, '{"seed":44,"night":1}') is null and bar_slot_open(:w, 0, 44, '{"seed":44,"night":1}') is null;
insert into s select 'three rows, no more', (select count(*) = 3 from bar_bars where owner = :w);
insert into s select '193''s bar_open still finds slot 1', (bar_open(:w, 99, '{"seed":99,"night":1}')->'bar'->>'seed')::int = 11;

insert into s select 'a night files in slot 2', (bar_slot_night_file(:w, 2, 1, 20, '{"seed":22,"night":2,"cash":310,"layout":{"name":"Two"}}', 310, 2, 4.1, 'c2', true)->>'filed')::boolean;
insert into s select 'and only slot 2 moved on', (select night = 2 from bar_bars where owner = :w and slot = 2) and (select night = 1 from bar_bars where owner = :w and slot = 1);
insert into s select 'a resend files nothing', not (bar_slot_night_file(:w, 2, 1, 20, '{"seed":22,"night":2,"cash":999}', 999, 2, 4.1, 'c2', true)->>'filed')::boolean;

create temp table x0 as select xmin::text as x from bar_bars where owner = :w and slot = 2;
insert into s select 'the home card lists three pubs', json_array_length(bar_slots(:w)) = 3;
insert into s select 'with the name and night', (select (e->>'night')::int = 2 and e->>'name' = 'Two' from json_array_elements(bar_slots(:w)) e where (e->>'slot')::int = 2);
insert into s select 'and reading it writes nothing', (select xmin::text from bar_bars where owner = :w and slot = 2) = (select x from x0);
insert into s select 'nobody has no pubs', json_array_length(bar_slots(null)) = 0;

insert into s select 'a claim lands in slot 3, never played', (bar_slot_claim(:w, 3, '{"seed":5,"night":12,"cash":900}')->>'claimed')::boolean;
insert into s select 'not in slot 2, played', not (bar_slot_claim(:w, 2, '{"seed":5,"night":12,"cash":900}')->>'claimed')::boolean;
insert into s select 'slot 2 starts over', (bar_slot_reset(:w, 2, '{"seed":23,"night":1,"cash":0}')->>'reset')::boolean;
insert into s select 'at night one, nothing filed', (select night = 1 and nights_filed = 0 from bar_bars where owner = :w and slot = 2);

insert into s select 'a night in slot 1 files before the drop', (bar_slot_night_file(:w, 1, 1, 20, '{"seed":11,"night":2,"cash":50}', 50, 0, 3.5, 'd', true)->>'filed')::boolean;
insert into s select 'slot 1 drops', (bar_slot_drop(:w, 1)->>'dropped')::boolean;
insert into s select 'its nights go with it', (select count(*) = 2 from bar_bars where owner = :w)
  and not exists (select 1 from bar_nights n left join bar_bars b on b.id = n.bar_id where b.id is null);
insert into s select 'dropping an empty slot drops nothing', not (bar_slot_drop(:w, 1)->>'dropped')::boolean;
insert into s select 'and slot 1 opens fresh again', (bar_slot_open(:w, 1, 12, '{"seed":12,"night":1,"cash":0}')->'bar'->>'seed')::int = 12;

insert into s select 'service_role can call ' || f, has_function_privilege('service_role', f, 'execute') from (values
  ('public.bar_slot_open(uuid,int,int,jsonb)'), ('public.bar_slot_night_file(uuid,int,int,int,jsonb,int,int,numeric,text,boolean)'), ('public.bar_slot_claim(uuid,int,jsonb)'),
  ('public.bar_slot_reset(uuid,int,jsonb)'), ('public.bar_slots(uuid)'), ('public.bar_slot_drop(uuid,int)')) v(f);
insert into s select r || ' cannot call ' || f, not has_function_privilege(r, f, 'execute') from (values ('anon'), ('authenticated')) a(r), (values
  ('public.bar_slot_open(uuid,int,int,jsonb)'), ('public.bar_slot_night_file(uuid,int,int,int,jsonb,int,int,numeric,text,boolean)'), ('public.bar_slot_claim(uuid,int,jsonb)'),
  ('public.bar_slot_reset(uuid,int,jsonb)'), ('public.bar_slots(uuid)'), ('public.bar_slot_drop(uuid,int)')) v(f);

select case when pass then ' ok ' else ' FAIL ' end || name from s;
