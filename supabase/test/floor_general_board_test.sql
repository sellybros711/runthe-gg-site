-- Floor General's board (204). Chain:
--   createdb fg
--   psql -d fg -f supabase/test/baseball_pro_base.sql   (auth.users, auth.uid() off test.uid, the roles)
--   psql -d fg -c "create table if not exists public.profiles (id uuid primary key, username text)"
--   (188's rtg_guest_name, cut out of 188 by floor_general_board.sh, which runs all of this)
--   psql -d fg -f supabase/204_floor_general_board.sql   (twice: it is safe to rerun)
--   psql -d fg -f supabase/test/floor_general_board_test.sql
\set ON_ERROR_STOP on
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000f1'), ('00000000-0000-0000-0000-0000000000f2'), ('00000000-0000-0000-0000-0000000000f3') on conflict do nothing;
insert into public.profiles (id, username) values ('00000000-0000-0000-0000-0000000000f1', 'lefty'), ('00000000-0000-0000-0000-0000000000f2', 'bankshot') on conflict do nothing;

create or replace function pg_temp.claim(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;
create or replace function pg_temp.fails(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when others then return true; end $$;
create or replace function pg_temp.post(u text, d date, sc int, br int default 3) returns json language sql as $$
  select floor_general_submit(('00000000-0000-0000-0000-0000000000' || u)::uuid, d, array[0,1,2,3,-1]::smallint[], sc, br)
$$;
-- a day already played, as if posted on it
create or replace function pg_temp.past(u text, ago int) returns void language sql as $$
  insert into floor_general_daily (user_id, day, picks, score, best_reads)
    values (('00000000-0000-0000-0000-0000000000' || u)::uuid, floor_general_today() - ago, array[0,0,0,0,0]::smallint[], 50, 2)
$$;

delete from public.floor_general_daily; delete from public.floor_general_streaks;

-- who may write
select pg_temp.claim(not has_function_privilege('anon', 'public.floor_general_submit(uuid,date,smallint[],int,int)', 'execute')
  and not has_function_privilege('authenticated', 'public.floor_general_submit(uuid,date,smallint[],int,int)', 'execute'), 'no browser role can post a score');
select pg_temp.claim(has_function_privilege('service_role', 'public.floor_general_submit(uuid,date,smallint[],int,int)', 'execute'), 'the Function can');
select pg_temp.claim(not has_table_privilege('anon', 'public.floor_general_daily', 'select') and not has_table_privilege('authenticated', 'public.floor_general_daily', 'select, insert, update, delete')
  and not has_table_privilege('authenticated', 'public.floor_general_streaks', 'select, insert, update, delete'), 'no browser role touches a table');
select pg_temp.claim((select bool_and(relrowsecurity) from pg_class where relname in ('floor_general_daily', 'floor_general_streaks')), 'row level security is on');
select pg_temp.claim(has_function_privilege('anon', 'public.floor_general_board(date,int)', 'execute') and has_function_privilege('anon', 'public.floor_general_streak_board(int)', 'execute'), 'anybody can read the boards');

-- one run a day
select pg_temp.claim((pg_temp.post('f1', floor_general_today(), 85, 5)->>'taken')::boolean, 'a run is taken');
select pg_temp.claim((pg_temp.post('f1', floor_general_today(), 10, 0)->>'taken')::boolean = false, 'a second one the same day is not');
select pg_temp.claim((pg_temp.post('f1', floor_general_today(), 10, 0)->>'score')::int = 85, 'and the first is what it answers');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('f1', floor_general_today() + 1, 85)$$), 'tomorrow is not open');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('f1', floor_general_today() - 2, 85)$$), 'nor is the day before yesterday');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('f1', floor_general_today() - 1, 85)$$)
  = (now() >= (floor_general_today()::timestamp at time zone 'America/New_York') + interval '3 hours'), 'yesterday is open for three hours after midnight and no longer');
select pg_temp.claim(pg_temp.fails($$select floor_general_submit('00000000-0000-0000-0000-0000000000f2', floor_general_today(), array[0,1]::smallint[], 20, 1)$$), 'five answers or nothing');
select pg_temp.claim(pg_temp.fails($$select floor_general_submit('00000000-0000-0000-0000-0000000000f2', floor_general_today(), array[0,1,2,3,9]::smallint[], 20, 1)$$), 'an answer is one of the options');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('f2', floor_general_today(), 101)$$), 'a score past the top is refused');
select pg_temp.claim(pg_temp.fails($$select floor_general_submit(null, floor_general_today(), array[0,1,2,3,3]::smallint[], 20, 1)$$), 'nobody cannot post');

-- the streak
delete from public.floor_general_daily; delete from public.floor_general_streaks;
select pg_temp.past('f1', 1); select pg_temp.past('f1', 2); select pg_temp.past('f1', 4);
select pg_temp.claim((pg_temp.post('f1', floor_general_today(), 85, 5)->>'streak')::int = 3, 'the streak is the days in a row, off the rows');
select pg_temp.past('f2', 2);
select pg_temp.claim((pg_temp.post('f2', floor_general_today(), 85, 5)->>'streak')::int = 1, 'a missed day starts it again');
select pg_temp.claim((pg_temp.post('f3', floor_general_today(), 40, 1)->>'rank')::int = 3, 'the place is the reads');

-- the boards
set test.uid = '00000000-0000-0000-0000-0000000000f3';
select pg_temp.claim((select count(*) from floor_general_board(floor_general_today()) where rank = 1) = 2, 'equal scores share a place');
select pg_temp.claim((select username from floor_general_board(floor_general_today()) limit 1) = 'lefty', 'and whoever posted first is listed first');
select pg_temp.claim((select username from floor_general_board(floor_general_today()) where mine) ~ '^[A-Z][a-z]+[A-Z][a-z]+[0-9]{2}$', 'an account with no username wears the site''s generated name');
select pg_temp.claim((select count(*) from floor_general_board(floor_general_today(), 1)) = 2 and (select bool_and(players = 3) from floor_general_board(floor_general_today(), 1)), 'my own row comes back from under the cut, with how many played');
select pg_temp.claim((select streak from floor_general_streak_board() limit 1) = 3, 'the streak board leads with the longest');
update public.floor_general_streaks set last_day = floor_general_today() - 2 where user_id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.claim((select count(*) from floor_general_streak_board() where username = 'lefty') = 0, 'a streak that is over is off it');
set test.uid = '';
set role anon;
select pg_temp.claim((select count(*) from floor_general_board(floor_general_today()) where not mine) = 3, 'a guest reads it, and none of it is theirs');
select pg_temp.claim((select count(*) from floor_general_board(floor_general_today() - 40)) = 0, 'a day nobody played is empty');
reset role;
select pg_temp.claim((select string_agg(parameter_name, ',' order by ordinal_position) from information_schema.parameters where specific_name like 'floor_general_board_%' and parameter_mode = 'OUT') = 'rank,username,score,best_reads,mine,players', 'the board gives out a name and a score, never an id, an email or an answer');

select 'floor_general_board_test: all ok' as result;
