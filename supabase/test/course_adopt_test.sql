-- Checks for 203_course_adopt.sql. Every line printed starts ' ok ' or ' FAIL '.
--   after course_test.sql's setup and 203 (twice), on the same database, once:
--   psql -d ev -f supabase/test/course_adopt_test.sql
-- An account with no day filed takes the seed, as the new course a first visit
-- makes; one with a day filed is never touched; the same seed again writes
-- nothing; a bad call changes nothing; only the service role can reach it.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set u '''00000000-0000-0000-0000-0000000000c1'''
\set v '''00000000-0000-0000-0000-0000000000c2'''
\set w '''00000000-0000-0000-0000-0000000000c3'''
\set holes '''[{"ord":1,"par":3,"template":"p3","open":true,"condition":{"green":60,"fairway":70}},{"ord":2,"par":4,"template":"p4","condition":{"green":60,"fairway":70}}]'''
\set res '''{"rounds":5,"cash":80,"tips":12,"walk_offs":0}'''
create temp table t (name text, pass boolean);
create function pg_temp.bare(j json) returns jsonb language sql as $$ select jsonb_build_object('c', (j->'course')::jsonb - 'id', 'h', (j->'holes')::jsonb) $$;
insert into auth.users (id) select x::uuid from (values (:u), (:v), (:w)) q(x) on conflict do nothing;

-- the account's old course has one more hole and different grass, so a leftover would show
create temp table old as select course_open(:u, 5, '[{"ord":1,"par":4,"template":"old","condition":{"green":1}},{"ord":3,"par":5,"template":"old"}]') as j;
create temp table got as select course_adopt(:u, 4242, :holes::jsonb) as j;
insert into t select 'an account with no day filed takes the seed', (j->>'adopted')::boolean and (j->'row'->'course'->>'seed')::int = 4242 from got;
insert into t select 'it is exactly what a first visit makes', pg_temp.bare(j->'row') = pg_temp.bare(course_open(:v, 4242, :holes::jsonb)) from got;
insert into t select 'one course an account, with no old hole left', (select count(*) from course_courses where owner = :u) = 1
  and (select count(*) from course_holes h join course_courses c on c.id = h.course_id where c.owner = :u) = 2
  and not exists (select 1 from course_holes where course_id = (select (j->'course'->>'id')::uuid from old));
create temp table x1 as select xmin::text as x, id from course_courses where owner = :u;
insert into t select 'the same seed again says yes', (course_adopt(:u, 4242, :holes::jsonb)->>'adopted')::boolean;
insert into t select 'and writes nothing', (select xmin::text from course_courses where owner = :u) = (select x from x1);

create temp table bad (n int);
do $$ begin
  begin perform course_adopt('00000000-0000-0000-0000-0000000000c1', 9, '[]'); exception when others then insert into bad values (1); end;
  begin perform course_adopt('00000000-0000-0000-0000-0000000000c1', 9, '[{"ord":99,"par":3,"template":"p3"}]'); exception when others then insert into bad values (2); end;
end $$;
insert into t select 'holes that make no course are an error', (select count(*) from bad) = 2;
insert into t select 'and the course that was there is kept', (select id from course_courses where owner = :u and seed = 4242) = (select id from x1)
  and (select count(*) from course_holes where course_id = (select id from x1)) = 2;

insert into t select 'day 1 files onto the taken course', (course_shift_file(:u, 1, 7, 1, :res, 80, 2.4, '{"unlocks":{"cart_barn":"done"}}', null, 'abc', 'replay')->>'filed')::boolean;
create temp table x2 as select c::text as x from course_courses c where owner = :u;
create temp table no as select course_adopt(:u, 6, :holes::jsonb) as j;
insert into t select 'a course with a day filed is refused', not (j->>'adopted')::boolean from no;
insert into t select 'and answered with the course as stored', (j->'row'->'course'->>'seed')::int = 4242 and (j->'row'->'course'->>'cash')::int = 80 and (j->'row'->'course'->>'shifts_filed')::int = 1 from no;
insert into t select 'and its own seed does not start it over either', not (course_adopt(:u, 4242, :holes::jsonb)->>'adopted')::boolean;
insert into t select 'and nothing in it changed', (select c::text from course_courses c where owner = :u) = (select x from x2)
  and (select count(*) from course_shifts s join course_courses c on c.id = s.course_id where c.owner = :u) = 1;
insert into t select 'nobody else''s course changed', (select seed = 4242 and shifts_filed = 0 from course_courses where owner = :v);
insert into t select 'an account with no course yet gets one', (course_adopt(:w, 11, :holes::jsonb)->>'adopted')::boolean;
insert into t select 'from the seed it gave', (select seed from course_courses where owner = :w) = 11;
insert into t select 'nobody, or no seed, is null', course_adopt(null, 1, :holes::jsonb) is null and course_adopt(:w, null, :holes::jsonb) is null;

insert into t select 'service_role can call it', has_function_privilege('service_role', 'public.course_adopt(uuid,int,jsonb)', 'execute');
insert into t select r || ' cannot call it', not has_function_privilege(r, 'public.course_adopt(uuid,int,jsonb)', 'execute') from (values ('anon'), ('authenticated')) a(r);

select case when pass then ' ok ' else ' FAIL ' end || name from t;
