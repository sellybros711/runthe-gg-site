-- Checks for 202_bar_gift.sql. Every line printed starts ' ok ' or ' FAIL '.
--   after game_events_base.sql, 193 (twice), 194 (twice), 202 (twice):
--   psql -d ev -f supabase/test/bar_gift_test.sql
-- One gift a day by the database's clock, in order, a missed day costs nothing,
-- a gift goes to one pub until that pub banks it, and only the service role calls.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set w '''00000000-0000-0000-0000-0000000000f1'''
\set z '''00000000-0000-0000-0000-0000000000f2'''
insert into auth.users (id) values (:w), (:z) on conflict do nothing;
create temp table s (name text, pass boolean);
create temp table r (k text, j json);
-- a day goes by: every gift so far moves back
create function pg_temp.pass(p_days int) returns void language sql as $$
  update public.bar_gifts set day = day - 1000; update public.bar_gifts set day = day + 1000 - p_days; $$;

insert into s select 'a pub opens', bar_slot_open(:w, 1, 11, '{"seed":11,"night":1,"cash":0}') is not null and bar_slot_open(:w, 2, 22, '{"seed":22,"night":1,"cash":0}') is not null;
insert into s select 'a new account: none opened, one ready', (bar_gift_get(:w, 1)->>'n')::int = 0 and (bar_gift_get(:w, 1)->>'ready')::boolean and json_array_length(bar_gift_get(:w, 1)->'pays') = 0;
insert into s select 'the next midnight is within a day', (bar_gift_get(:w, 1)->>'next_s')::int between 0 and 90000;
insert into s select 'nobody has none', bar_gift_get(null, 1) is null and bar_gift_claim(null, 1, 11, 1, 20, false, null) is null;
insert into s select 'a pub that is not there takes none', bar_gift_claim(:w, 3, 11, 1, 20, false, null) is null;
insert into s select 'a pub that is not this one takes none', bar_gift_claim(:w, 1, 12, 1, 20, false, null) is null;
insert into s select 'the wrong number is refused', not (bar_gift_claim(:w, 1, 11, 2, 20, false, null)->>'claimed')::boolean;
insert into r select 'one', bar_gift_claim(:w, 1, 11, 1, 20, false, null);
insert into s select 'the first is opened', (j->>'claimed')::boolean from r where k = 'one';
insert into s select 'and the answer has it', (j->'gift'->>'n')::int = 1 and not (j->'gift'->>'ready')::boolean and (j->'gift'->'pays'->0->>'cash')::int = 20 from r where k = 'one';
create temp table x0 as select xmin::text as x from public.bar_gifts where owner = :w;
insert into s select 'the same one again changes nothing', not (bar_gift_claim(:w, 1, 11, 1, 20, false, null)->>'claimed')::boolean;
insert into s select 'the next one the same day changes nothing', not (bar_gift_claim(:w, 1, 11, 2, 20, false, null)->>'claimed')::boolean;
insert into s select 'nor from another pub', not (bar_gift_claim(:w, 2, 22, 2, 20, false, null)->>'claimed')::boolean;
insert into s select 'one row, never rewritten', (select count(*) = 1 and min(xmin::text) = (select x from x0) from public.bar_gifts where owner = :w);
insert into s select 'it is owed to the pub it went to', json_array_length(bar_gift_get(:w, 1)->'pays') = 1;
insert into s select 'and to no other', json_array_length(bar_gift_get(:w, 2)->'pays') = 0 and (bar_gift_get(:w, 2)->>'n')::int = 1;
insert into s select 'the night that banks it is filed', (bar_slot_night_file(:w, 1, 1, 42, '{"seed":11,"night":2,"cash":220,"gift":{"n":1,"happy":0}}', 200, 2, 4.1, 'c', true)->>'filed')::boolean;
insert into s select 'and it is owed no more', json_array_length(bar_gift_get(:w, 1)->'pays') = 0;

select pg_temp.pass(1);
insert into s select 'a day later one is ready', (bar_gift_get(:w, 1)->>'ready')::boolean;
insert into s select 'to the other pub this time', (bar_gift_claim(:w, 2, 22, 2, 20, false, null)->>'claimed')::boolean;
insert into s select 'and only there', json_array_length(bar_gift_get(:w, 2)->'pays') = 1 and json_array_length(bar_gift_get(:w, 1)->'pays') = 0;
select pg_temp.pass(40);
insert into s select 'forty days off costs nothing: the next is the third', (bar_gift_get(:w, 1)->>'n')::int = 2 and (bar_gift_claim(:w, 1, 11, 3, 40, true, 'shirt:argyle')->>'claimed')::boolean;
insert into s select 'a happy hour and a piece', (bar_gift_get(:w, 1)->'pays'->0->>'happy')::boolean and bar_gift_get(:w, 1)->'pays'->0->>'item' = 'shirt:argyle';
insert into s select 'the piece is the account''s, in any pub', bar_gift_get(:w, 2)->'items'->>0 = 'shirt:argyle';
select pg_temp.pass(1);
insert into s select 'no piece comes twice', not (bar_gift_claim(:w, 1, 11, 4, 40, true, 'shirt:argyle')->>'claimed')::boolean;
insert into s select 'the pub starts over', (bar_slot_reset(:w, 1, '{"seed":77,"night":1,"cash":0}')->>'reset')::boolean;
insert into s select 'and the old pub''s gifts are not paid to it', json_array_length(bar_gift_get(:w, 1)->'pays') = 0;
insert into s select 'pub two is deleted', (bar_slot_drop(:w, 2)->>'dropped')::boolean;
insert into s select 'the count and the piece stay', (bar_gift_get(:w, 1)->>'n')::int = 3 and json_array_length(bar_gift_get(:w, 1)->'items') = 1;
insert into s select 'a new pub there, the same seed, is owed nothing', bar_slot_open(:w, 2, 22, '{"seed":22,"night":1,"cash":0}') is not null and json_array_length(bar_gift_get(:w, 2)->'pays') = 0;
insert into s select 'another account has its own', bar_slot_open(:z, 1, 11, '{"seed":11,"night":1,"cash":0}') is not null and (bar_gift_get(:z, 1)->>'n')::int = 0 and (bar_gift_claim(:z, 1, 11, 1, 20, false, null)->>'claimed')::boolean;

do $$ begin
  begin perform bar_gift_claim('00000000-0000-0000-0000-0000000000f1', 1, 77, 4, 5000, false, null); insert into s values ('too much cash is refused', false);
  exception when check_violation then insert into s values ('too much cash is refused', true); end;
end $$;
insert into s select 'no browser role reads the table', not has_table_privilege('anon', 'public.bar_gifts', 'select') and not has_table_privilege('authenticated', 'public.bar_gifts', 'select') and not has_table_privilege('authenticated', 'public.bar_gifts', 'insert');
insert into s select 'no browser role calls get', not has_function_privilege('anon', 'public.bar_gift_get(uuid, int)', 'execute') and not has_function_privilege('authenticated', 'public.bar_gift_get(uuid, int)', 'execute');
insert into s select 'no browser role calls claim', not has_function_privilege('anon', 'public.bar_gift_claim(uuid, int, int, int, int, boolean, text)', 'execute') and not has_function_privilege('authenticated', 'public.bar_gift_claim(uuid, int, int, int, int, boolean, text)', 'execute');
insert into s select 'the service role calls both', has_function_privilege('service_role', 'public.bar_gift_get(uuid, int)', 'execute') and has_function_privilege('service_role', 'public.bar_gift_claim(uuid, int, int, int, int, boolean, text)', 'execute');
insert into s select 'row level security is on', (select relrowsecurity from pg_class where oid = 'public.bar_gifts'::regclass);

select case when pass then ' ok ' else ' FAIL ' end || name from s;
