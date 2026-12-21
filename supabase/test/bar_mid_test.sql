-- Checks for 201_bar_mid.sql. Every line printed starts ' ok ' or ' FAIL '.
--   after game_events_base.sql, 193 (twice), 194 (twice), 201 (twice):
--   psql -d ev -f supabase/test/bar_mid_test.sql
-- The night in progress is kept beside its pub, only moves forward, is read only
-- while the pub is on that night, and only the service role can call.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set w '''00000000-0000-0000-0000-0000000000e1'''
insert into auth.users (id) values (:w) on conflict do nothing;
create temp table s (name text, pass boolean);

insert into s select 'a pub opens', bar_slot_open(:w, 1, 11, '{"seed":11,"night":1,"cash":0}') is not null;
insert into s select 'nothing is kept at first', bar_slot_mid_get(:w, 1) is null;
insert into s select 'a night in progress is kept', (bar_slot_mid_put(:w, 1, 1, 11, 500, 36, 'a', '[[1,"use","st","ice"]]')->>'kept')::boolean;
insert into s select 'and read back', (bar_slot_mid_get(:w, 1)->>'tick')::int = 500 and bar_slot_mid_get(:w, 1)->'log'->0->>1 = 'use';
insert into s select 'further on replaces it', (bar_slot_mid_put(:w, 1, 1, 11, 900, 36, 'b', '[[1,"use","st","ice"],[600,"end"]]')->>'kept')::boolean;
insert into s select 'and that is what is read', (bar_slot_mid_get(:w, 1)->>'tick')::int = 900;
create temp table x0 as select xmin::text as x from bar_mids;
insert into s select 'the same one again writes nothing', not (bar_slot_mid_put(:w, 1, 1, 11, 900, 36, 'b', '[[1,"use","st","ice"],[600,"end"]]')->>'kept')::boolean and (select xmin::text from bar_mids) = (select x from x0);
insert into s select 'one further back writes nothing', not (bar_slot_mid_put(:w, 1, 1, 11, 300, 36, 'z', '[]')->>'kept')::boolean;
insert into s select 'the further one is still kept', (bar_slot_mid_get(:w, 1)->>'tick')::int = 900;
insert into s select 'another night is not taken', not (bar_slot_mid_put(:w, 1, 2, 11, 2000, 36, 'z', '[]')->>'kept')::boolean;
insert into s select 'another pub''s seed is not taken', not (bar_slot_mid_put(:w, 1, 1, 12, 2000, 36, 'z', '[]')->>'kept')::boolean;
insert into s select 'a tick of nothing is refused', bar_slot_mid_put(:w, 1, 1, 11, 0, 36, 'z', '[]') is null;
insert into s select 'a log that is not a list is refused', bar_slot_mid_put(:w, 1, 1, 11, 950, 36, 'z', '{"a":1}') is null;
insert into s select 'nobody keeps nothing', bar_slot_mid_put(null, 1, 1, 11, 950, 36, 'z', '[]') is null and bar_slot_mid_get(null, 1) is null;
insert into s select 'slot 2 has none', bar_slot_mid_get(:w, 2) is null;
insert into s select 'one row a pub', (select count(*) = 1 from bar_mids);

insert into s select 'the night is filed', (bar_slot_night_file(:w, 1, 1, 36, '{"seed":11,"night":2,"cash":200}', 200, 2, 4.1, 'c', true)->>'filed')::boolean;
insert into s select 'and the kept night is no longer returned', bar_slot_mid_get(:w, 1) is null;
insert into s select 'night 2 is kept over it, whatever its tick', (bar_slot_mid_put(:w, 1, 2, 11, 40, 36, 'n2', '[[3,"use","st","ice"]]')->>'kept')::boolean;
insert into s select 'and night 2 is read', (bar_slot_mid_get(:w, 1)->>'night')::int = 2 and (bar_slot_mid_get(:w, 1)->>'tick')::int = 40;
insert into s select 'the pub starts over', (bar_slot_reset(:w, 1, '{"seed":77,"night":1,"cash":0}')->>'reset')::boolean;
insert into s select 'and the old night is not returned', bar_slot_mid_get(:w, 1) is null;
insert into s select 'the new pub keeps its own', (bar_slot_mid_put(:w, 1, 1, 77, 10, 36, 'r', '[]')->>'kept')::boolean;
insert into s select 'and reads its own', (bar_slot_mid_get(:w, 1)->>'seed')::int = 77;
insert into s select 'the pub is dropped', (bar_slot_drop(:w, 1)->>'dropped')::boolean;
insert into s select 'and its kept night goes with it', (select count(*) = 0 from bar_mids);

insert into s select 'no browser role reads the table', not has_table_privilege('anon', 'public.bar_mids', 'select') and not has_table_privilege('authenticated', 'public.bar_mids', 'select');
insert into s select 'no browser role calls put', not has_function_privilege('anon', 'public.bar_slot_mid_put(uuid, int, int, int, int, int, text, jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.bar_slot_mid_put(uuid, int, int, int, int, int, text, jsonb)', 'execute');
insert into s select 'no browser role calls get', not has_function_privilege('anon', 'public.bar_slot_mid_get(uuid, int)', 'execute') and not has_function_privilege('authenticated', 'public.bar_slot_mid_get(uuid, int)', 'execute');
insert into s select 'the service role calls both', has_function_privilege('service_role', 'public.bar_slot_mid_put(uuid, int, int, int, int, int, text, jsonb)', 'execute') and has_function_privilege('service_role', 'public.bar_slot_mid_get(uuid, int)', 'execute');
insert into s select 'row level security is on', (select relrowsecurity from pg_class where oid = 'public.bar_mids'::regclass);

select case when pass then ' ok ' else ' FAIL ' end || name from s;
