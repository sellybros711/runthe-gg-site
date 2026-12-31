-- Ring Chasers' board (205), and the saved club on the site's shelf (103, 174). Run by ringchasers_decades.sh
\set ON_ERROR_STOP on
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000c1'), ('00000000-0000-0000-0000-0000000000c2'), ('00000000-0000-0000-0000-0000000000c3') on conflict do nothing;
insert into public.profiles (id, username) values ('00000000-0000-0000-0000-0000000000c1', 'lefty'), ('00000000-0000-0000-0000-0000000000c2', 'bankshot') on conflict do nothing;

create or replace function pg_temp.claim(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;
create or replace function pg_temp.fails(q text) returns boolean language plpgsql as $$
begin execute q; return false; exception when others then return true; end $$;
create or replace function pg_temp.post(u text, seed text, sc int, stock text default 'fox') returns json language sql as $$
  select ringchasers_post(('00000000-0000-0000-0000-0000000000' || u)::uuid, seed, stock, 'Copper Falls', 'Foxes', '{}', 1984, sc, 1, 400, '[]'::jsonb)
$$;

-- who may write
select pg_temp.claim(not has_function_privilege('anon', 'public.ringchasers_post(uuid,text,text,text,text,text[],int,int,int,int,jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.ringchasers_post(uuid,text,text,text,text,text[],int,int,int,int,jsonb)', 'execute'), 'no browser role can post a score');
select pg_temp.claim(has_function_privilege('service_role', 'public.ringchasers_post(uuid,text,text,text,text,text[],int,int,int,int,jsonb)', 'execute'), 'the Function can');
select pg_temp.claim(not has_table_privilege('anon', 'public.ringchasers_decades', 'select, insert, update, delete') and not has_table_privilege('authenticated', 'public.ringchasers_decades', 'select, insert, update, delete'), 'no browser role touches the table');
select pg_temp.claim((select relrowsecurity from pg_class where relname = 'ringchasers_decades'), 'row level security is on');
select pg_temp.claim(has_function_privilege('anon', 'public.ringchasers_board(int)', 'execute'), 'anybody can read the board');

-- one row a decade
select pg_temp.claim((pg_temp.post('c1', 's1', 9000)->>'taken')::boolean, 'a decade is taken');
select pg_temp.claim(not (pg_temp.post('c1', 's1', 12000)->>'taken')::boolean, 'the same one again is not');
select pg_temp.claim((pg_temp.post('c1', 's1', 12000)->>'score')::int = 9000, 'and the first is what it answers');
select pg_temp.claim((pg_temp.post('c1', 's2', 11000)->>'rank')::int = 1, 'another club of his is another row');
select pg_temp.claim((pg_temp.post('c2', 's1', 9000)->>'rank')::int = 2, 'equal scores share a place, and a seed is one player''s');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('c1', 's3', 24001)$$), 'a score past the top is refused');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('c1', 's3', -1)$$), 'and one under nothing');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('c1', 's 3', 5)$$), 'a seed is letters and digits');
select pg_temp.claim(pg_temp.fails($$select pg_temp.post('c1', 's3', 5, 'bear')$$), 'a club nobody knows is refused');
select pg_temp.claim(pg_temp.fails($$select ringchasers_post(null, 's9', 'fox', 'A', 'B', '{}', 1984, 5, 0, 0, '[]')$$), 'nobody cannot post');

-- the board
set test.uid = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.claim((select username from ringchasers_board() limit 1) = 'lefty', 'the best leads');
select pg_temp.claim((select count(*) from ringchasers_board(1)) = 2 and (select mine from ringchasers_board(1) offset 1), 'my own best comes back from under the cut');
select pg_temp.claim((select bool_and(decades = 3) from ringchasers_board()), 'with how many there are');
select pg_temp.post('c3', 'z', 100);
select pg_temp.claim((select username from ringchasers_board() where score = 100) ~ '^[A-Z][a-z]+[A-Z][a-z]+[0-9]{2}$', 'an account with no username wears the site''s generated name');
update public.ringchasers_decades set hidden = true where score = 11000;
select pg_temp.claim((select count(*) from ringchasers_board() where score = 11000) = 0, 'a hidden row is off it');
select pg_temp.claim((pg_temp.post('c1', 's2', 11000)->>'rank') is null, 'and posting it again does not bring it back');
do $$ begin for i in 1..12 loop perform pg_temp.post('c3', 'many' || i, 200); end loop; end $$;
select pg_temp.claim((select count(*) from public.ringchasers_decades where user_id = '00000000-0000-0000-0000-0000000000c3') = 10, 'a day takes ten at most');
set test.uid = ''; set role anon;
select pg_temp.claim((select count(*) from ringchasers_board() where mine) = 0, 'a guest reads it, and none of it is his');
reset role;
select pg_temp.claim((select string_agg(parameter_name, ',' order by ordinal_position) from information_schema.parameters where specific_name like 'ringchasers_board_%' and parameter_mode = 'OUT') = 'rank,username,stock,city,name,look,from_year,score,titles,wins,mine,decades', 'the board gives out names and numbers, never an id or an email');

-- the saved club: a row on the shelf is its owner's
set test.uid = '00000000-0000-0000-0000-0000000000c1'; set role authenticated;
select pg_temp.claim((select ok from ps_save_put('ringchasers', 'club', '{"tag":"a","card":{"n":3}}', 1)), 'a club is saved');
select pg_temp.claim((select payload->>'tag' from ps_saves where game = 'ringchasers') = 'a', 'its owner reads it');
select pg_temp.claim(pg_temp.fails($$update ps_saves set progress = 9$$) and pg_temp.fails($$delete from ps_saves$$), 'and writes only through the functions');
select pg_temp.claim((select ok from ps_save_put('ringchasers', 'club', '{"tag":"b"}', 0)) = false, 'a write from behind is refused');
set test.uid = '00000000-0000-0000-0000-0000000000c2';
select pg_temp.claim((select count(*) from ps_saves) = 0 and (select count(*) from ps_save_get('ringchasers', 'club')) = 0, 'nobody else sees it');
select ps_save_drop('ringchasers', 'club');
set test.uid = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.claim((select count(*) from ps_saves) = 1, 'or deletes it');
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.claim((select count(*) from public.ps_saves) = 0 and (select count(*) from public.ringchasers_decades where user_id = '00000000-0000-0000-0000-0000000000c1') = 0, 'an account that is deleted takes its club and its scores with it');

select 'ringchasers_decades_test: all ok' as result;
