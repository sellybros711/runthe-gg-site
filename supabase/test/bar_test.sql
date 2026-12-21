-- Checks for 193_bar.sql. Every line printed starts ' ok ' or ' FAIL '.
--   after a stand-in auth schema (game_events_base.sql) and 193 (twice):
--   psql -d ev -f supabase/test/bar_test.sql
-- A first open makes the bar; a second writes nothing; a night files once, in
-- order; a resend and a skipped night change nothing; a claim lands only in a
-- bar never played; and only the service role can reach any of it.
\set QUIET on
\pset tuples_only on
\pset format unaligned
\set u '''00000000-0000-0000-0000-00000000000a'''
\set v '''00000000-0000-0000-0000-00000000000b'''
create temp table t (name text, pass boolean);

insert into t select 'a first open makes the bar with the seed it was given', (bar_open(:u, 42, '{"seed":42,"night":1,"cash":0}')->'bar'->>'seed')::int = 42;
create temp table before as select xmin::text as x from bar_bars;
insert into t select 'a second open keeps the first bar', (bar_open(:u, 99, '{"seed":99,"night":1,"cash":0}')->'bar'->>'seed')::int = 42;
insert into t select 'and writes nothing', (select xmin::text from bar_bars) = (select x from before);
insert into t select 'nobody gets no bar', bar_open(null, 1, '{"night":1}') is null;
insert into t select 'a bar that is not an object is not made', bar_open(:v, 1, '[1]') is null;

insert into t select 'night 1 files', (bar_night_file(:u, 1, 13, '{"seed":42,"night":2,"cash":300}', 400, 2, 4.4, 'abc12345', true)->>'filed')::boolean;
insert into t select 'the bar is the server''s', (select night = 2 and nights_filed = 1 and (bar->>'cash')::int = 300 from bar_bars where owner = :u);
insert into t select 'and the night is on the record', (select count(*) = 1 and bool_and(page_matched) from bar_nights);
insert into t select 'a resend of night 1 is refused', not (bar_night_file(:u, 1, 13, '{"seed":42,"night":2,"cash":9999}', 9999, 3, 5, 'x', true)->>'filed')::boolean;
insert into t select 'a skipped night is refused', not (bar_night_file(:u, 3, 13, '{"seed":42,"night":4,"cash":9999}', 9999, 3, 5, 'x', true)->>'filed')::boolean;
insert into t select 'a bar that does not move on one night is refused', not (bar_night_file(:u, 2, 13, '{"seed":42,"night":5,"cash":9999}', 9999, 3, 5, 'x', true)->>'filed')::boolean;
insert into t select 'and none of them changed the bar', (select night = 2 and (bar->>'cash')::int = 300 from bar_bars where owner = :u) and (select count(*) from bar_nights) = 1;
insert into t select 'night 2 files after night 1', (bar_night_file(:u, 2, 13, '{"seed":42,"night":3,"cash":650}', 410, 3, 4.5, 'def', false)->>'filed')::boolean;
insert into t select 'a night for somebody with no bar is null', bar_night_file('00000000-0000-0000-0000-00000000000c', 1, 13, '{"night":2}', 1, 0, 3, 'x', true) is null;

insert into t select 'a claim into a played bar is refused', not (bar_claim(:u, '{"seed":7,"night":30,"cash":5000}')->>'claimed')::boolean;
create temp table opened as select bar_open(:v, 5, '{"seed":5,"night":1,"cash":0}');
insert into t select 'a claim into a bar never played lands', (bar_claim(:v, '{"seed":7,"night":30,"cash":5000}')->>'claimed')::boolean;
insert into t select 'and the account has the claimed bar', (select night = 30 and seed = 7 and claimed from bar_bars where owner = :v);
insert into t select 'a second claim is refused', not (bar_claim(:v, '{"seed":8,"night":90,"cash":99999}')->>'claimed')::boolean
  and (select night = 30 from bar_bars where owner = :v);
insert into t select 'and the claimed bar files its next night', (bar_night_file(:v, 30, 13, '{"seed":7,"night":31,"cash":5400}', 500, 2, 4.2, 'g', true)->>'filed')::boolean;

insert into t select 'start over makes a new bar at night one', (bar_reset(:u, '{"seed":77,"night":1,"cash":0}')->>'reset')::boolean;
insert into t select 'with nothing filed and its old nights gone', (select night = 1 and nights_filed = 0 and seed = 77 from bar_bars where owner = :u)
  and (select count(*) from bar_nights n join bar_bars b on b.id = n.bar_id where b.owner = :u) = 0;
insert into t select 'and night 1 files again', (bar_night_file(:u, 1, 13, '{"seed":77,"night":2,"cash":100}', 120, 1, 3.9, 'h', true)->>'filed')::boolean;
insert into t select 'a reset to a bar past night one is refused', bar_reset(:u, '{"seed":1,"night":9}') is null;

insert into t select 'service_role can call ' || f, has_function_privilege('service_role', f, 'execute') from (values
  ('public.bar_open(uuid,int,jsonb)'), ('public.bar_night_file(uuid,int,int,jsonb,int,int,numeric,text,boolean)'), ('public.bar_claim(uuid,jsonb)'), ('public.bar_reset(uuid,jsonb)')) v(f);
insert into t select r || ' cannot call ' || f, not has_function_privilege(r, f, 'execute') from (values ('anon'), ('authenticated')) a(r), (values
  ('public.bar_open(uuid,int,jsonb)'), ('public.bar_night_file(uuid,int,int,jsonb,int,int,numeric,text,boolean)'), ('public.bar_claim(uuid,jsonb)'), ('public.bar_reset(uuid,jsonb)')) v(f);
insert into t select r || ' cannot read or write ' || tb, not has_table_privilege(r, tb, 'select') and not has_table_privilege(r, tb, 'insert') and not has_table_privilege(r, tb, 'update')
  from (values ('anon'), ('authenticated')) a(r), (values ('public.bar_bars'), ('public.bar_nights')) v(tb);
insert into t select 'row level security is on for ' || relname, relrowsecurity from pg_class where relname in ('bar_bars', 'bar_nights');

select case when pass then ' ok ' else ' FAIL ' end || name from t;
