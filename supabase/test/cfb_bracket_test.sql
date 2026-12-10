-- ---------------------------------------------------------------------------
-- cfb_bracket_test.sql : 197, driven rather than read.
--
--   the chain in cfb_fantasy_test.sql's header, then
--   psql -d cfbb -f supabase/186_contests_need_account.sql
--   psql -d cfbb -f supabase/197_cfb_bracket.sql
--   psql -d cfbb -f supabase/199_cfb_bracket_entrants.sql
--   psql -d cfbb -f supabase/test/cfb_bracket_test.sql
--
-- The claims: one bracket an account, never a guest's, editable until the lock and never
-- after. A bracket must be possible (a team can only win a game it is in). Points double each
-- round, graded off the live job's own game rows. Ties go to the title total, then the
-- earlier bracket. The winner gets 365 days of College Pro under a fantasy: source, once, and
-- a lifetime unlock is never touched.
-- ---------------------------------------------------------------------------
\set ON_ERROR_STOP on
\pset pager off

create or replace function public.claim(p_label text, p_ok boolean)
returns void language plpgsql as $$
begin
  if p_ok then raise notice 'ok    %', p_label;
  else raise exception 'FAILED: %', p_label;
  end if;
end $$;

create or replace function public.refusal(p_sql text)
returns text language plpgsql as $$
begin
  execute p_sql;
  return null;
exception when others then
  return sqlerrm;
end $$;

create or replace function public.pro_of(p_user uuid)
returns text[] language plpgsql as $$
declare v text[];
begin
  perform public.become(p_user);
  v := public.premium_products();
  perform public.become(null);
  return v;
end $$;

/* A full bracket from a champion path. Every first round favourite wins unless named. */
create or replace function public.bk(p_champ text, p_extra jsonb default '{}'::jsonb)
returns jsonb language sql as $$
  select '{"R1-8v9":"BYU","R1-7v10":"MIA","R1-6v11":"TENN","R1-5v12":"TEX",
           "QF-1":"UGA","QF-2":"UTAH","QF-3":"ND","QF-4":"WAKE",
           "SF-1":"UGA","SF-2":"UTAH","F":"UGA"}'::jsonb || p_extra
         || jsonb_build_object('F', p_champ)
$$;

/* The live job's write, as 128 has it. */
create or replace function public.final(p_game text, p_away text, p_home text, p_as int, p_hs int)
returns void language sql as $$
  select public.cfb_fantasy_put_games(2026, 100, jsonb_build_array(jsonb_build_object(
    'game_id', p_game, 'away', p_away, 'home', p_home, 'state', 'post',
    'away_score', p_as, 'home_score', p_hs, 'source', 'test')))
$$;

\o /dev/null
insert into auth.users(id) values
  ('a1000000-0000-0000-0000-00000000000a'),
  ('b1000000-0000-0000-0000-00000000000b'),
  ('c1000000-0000-0000-0000-00000000000c'),
  ('d1000000-0000-0000-0000-00000000000d')
on conflict do nothing;
insert into public.profiles(id, username) values
  ('a1000000-0000-0000-0000-00000000000a', 'Ace'),
  ('b1000000-0000-0000-0000-00000000000b', 'Bea'),
  ('c1000000-0000-0000-0000-00000000000c', 'Cal'),
  ('d1000000-0000-0000-0000-00000000000d', 'Dee')
on conflict (id) do update set username = excluded.username;
delete from public.premium_unlocks where user_id in (
  'a1000000-0000-0000-0000-00000000000a', 'b1000000-0000-0000-0000-00000000000b',
  'c1000000-0000-0000-0000-00000000000c', 'd1000000-0000-0000-0000-00000000000d');
delete from public.cfb_bracket_prizes where season = 2026;
delete from public.cfb_bracket_entries where season = 2026;
delete from public.cfb_fantasy_games where season = 2026 and week = 100;
update public.cfb_bracket_seasons set locks_at = now() + interval '1 hour', settled_at = null
 where season = 2026;
delete from auth.claims;
\o

\echo ''
\echo '---------- entering ----------'
do $$
declare
  ace uuid := 'a1000000-0000-0000-0000-00000000000a';
  bea uuid := 'b1000000-0000-0000-0000-00000000000b';
  r text;
begin
  perform public.become_nobody();
  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA'), 50)$q$);
  perform public.claim('a stranger cannot enter: ' || coalesce(r, 'took it'), r like '%sign in%');

  perform public.become(ace);
  insert into auth.claims values ('{"is_anonymous":true}');
  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA'), 50)$q$);
  perform public.claim('a guest cannot enter: ' || coalesce(r, 'took it'), r like '%free account%');
  delete from auth.claims;

  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA') - 'QF-3', 50)$q$);
  perform public.claim('a bracket with a game missing is refused', r = 'pick every game');

  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA', '{"QF-1":"IU"}'), 50)$q$);
  perform public.claim('a team that lost its earlier pick cannot win the next game',
    r = 'a pick has a team that is not in that game');

  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('ND'), 50)$q$);
  perform public.claim('a champion who is not in the title game is refused',
    r = 'a pick has a team that is not in that game');

  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA', '{"XX":"UGA"}'), 50)$q$);
  perform public.claim('a pick for a game not in the bracket is refused', r like '%not in the bracket%');

  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA'), null)$q$);
  perform public.claim('the title total is required', r like '%total points%');

  perform public.cfb_bracket_submit(2026, public.bk('UGA'), 50);
  perform public.claim('a full account enters', public.cfb_bracket_entry_count(2026) = 1);

  perform public.cfb_bracket_submit(2026, public.bk('UTAH'), 47);
  perform public.claim('a second send edits the one bracket, never a second entry',
    public.cfb_bracket_entry_count(2026) = 1
    and (select title_total from public.cfb_bracket_my_entry(2026)) = 47
    and (select picks ->> 'F' from public.cfb_bracket_my_entry(2026)) = 'UTAH');

  perform public.claim('nobody sees a board before the lock',
    (select count(*) from public.cfb_bracket_standings(2026)) = 0);

  perform public.become(bea);
  perform public.claim('one account cannot read another''s bracket',
    (select count(*) from public.cfb_bracket_my_entry(2026)) = 0);
  perform public.cfb_bracket_submit(2026, public.bk('IU', '{"R1-8v9":"IU","QF-1":"IU","SF-1":"IU"}'), 52);
end $$;

-- Two more, so the field is four.
do $$
begin
  perform public.become('c1000000-0000-0000-0000-00000000000c');
  perform public.cfb_bracket_submit(2026, public.bk('UGA'), 40);
  perform public.become('d1000000-0000-0000-0000-00000000000d');
  perform public.cfb_bracket_submit(2026, public.bk('UGA'), 60);
end $$;

\echo ''
\echo '---------- who is in, before the lock (199) ----------'
do $$
begin
  perform public.become('c1000000-0000-0000-0000-00000000000c');
  perform public.claim('before the lock every entrant is listed, in the order they entered',
    (select count(*) from public.cfb_bracket_entrants(2026)) = 4
    and (select array_agg(entry_no order by entry_no) from public.cfb_bracket_entrants(2026)) = array[1,2,3,4]);
  perform public.claim('  and exactly one row is mine',
    (select count(*) from public.cfb_bracket_entrants(2026) where is_me) = 1
    and (select entry_no from public.cfb_bracket_entrants(2026) where is_me) = 3);
  perform public.become(null);
  perform public.claim('  a signed out reader sees the list and no row is theirs',
    (select count(*) from public.cfb_bracket_entrants(2026)) = 4
    and not (select bool_or(is_me) from public.cfb_bracket_entrants(2026)));
  perform public.claim('  the list carries a name and nothing else: no pick, no guess',
    (select array_to_string(proargnames, ',') from pg_proc
      where proname = 'cfb_bracket_entrants') = 'p_season,p_limit,entry_no,display_name,is_me');
  perform public.claim('  the limit holds', (select count(*) from public.cfb_bracket_entrants(2026, 2)) = 2);
end $$;

\echo ''
\echo '---------- the lock ----------'
update public.cfb_bracket_seasons set locks_at = now() - interval '1 minute' where season = 2026;
do $$
declare r text;
begin
  perform public.become('a1000000-0000-0000-0000-00000000000a');
  r := public.refusal($q$select public.cfb_bracket_submit(2026, public.bk('UGA'), 50)$q$);
  perform public.claim('after the lock nothing changes', r = 'brackets are locked');
  perform public.claim('after the lock the board shows every bracket',
    (select count(*) from public.cfb_bracket_standings(2026)) = 4);
  perform public.claim('  and the names only list goes quiet, so the two never both answer',
    (select count(*) from public.cfb_bracket_entrants(2026)) = 0);
  perform public.claim('  and nobody has a point yet, and all 28 are reachable',
    (select bool_and(score = 0 and max_possible = 28) from public.cfb_bracket_standings(2026)));
end $$;

\echo ''
\echo '---------- scoring, round by round ----------'
-- The first round: BYU, MIA, TENN win. BOIS beats TEX.
select public.final('401874295', 'IU', 'BYU', 20, 27);
select public.final('401874298', 'TTU', 'MIA', 14, 31);
select public.final('401874296', 'IOWA', 'TENN', 10, 24);
select public.final('401874297', 'BOIS', 'TEX', 30, 28);
do $$
begin
  perform public.claim('a first round pick is worth 1: Cal has 3 of 4',
    (select score from public.cfb_bracket_standings(2026) where display_name = 'Cal') = 3);
  perform public.claim('  and a team that lost takes its later picks off the max (TEX was WAKE''s opponent only)',
    (select max_possible from public.cfb_bracket_standings(2026) where display_name = 'Cal') = 27);
  perform public.claim('Bea picked IU to win it all, so IU''s loss costs her 1 + 2 + 4 + 8',
    (select max_possible from public.cfb_bracket_standings(2026) where display_name = 'Bea') = 28 - 1 - 2 - 4 - 8 - 1);
end $$;

-- The quarterfinals: UGA, UTAH, ND, WAKE all win. Each is worth 2.
select public.final('401874342', 'BYU', 'UGA', 10, 38);
select public.final('401874299', 'MIA', 'UTAH', 17, 21);
select public.final('401874320', 'TENN', 'ND', 13, 20);
select public.final('401874321', 'BOIS', 'WAKE', 7, 35);
do $$
begin
  perform public.claim('a quarterfinal pick is worth 2: Cal has 3 + 8',
    (select score from public.cfb_bracket_standings(2026) where display_name = 'Cal') = 11);
end $$;

-- The semifinals: UGA beats WAKE, UTAH beats ND. Worth 4.
select public.final('401874300', 'WAKE', 'UGA', 14, 28);
select public.final('401874301', 'ND', 'UTAH', 20, 23);
do $$
begin
  perform public.claim('a semifinal pick is worth 4: Cal has 11 + 8',
    (select score from public.cfb_bracket_standings(2026) where display_name = 'Cal') = 19);
  perform public.claim('nothing is settled before the title game',
    (select count(*) from public.cfb_bracket_prizes where season = 2026) = 0);
end $$;

\echo ''
\echo '---------- the title game, the tiebreak and the prize ----------'
-- Ace (UTAH, guessed 47) is out of first. Cal and Dee both have UGA: 27 each. The title is
-- UGA 30, UTAH 20: 50 points. Cal guessed 40 (off by 10), Dee 60 (off by 10). Level, so the
-- earlier bracket wins: Cal sent first.
select public.final('401874322', 'UTAH', 'UGA', 20, 30);
do $$
declare
  cal uuid := 'c1000000-0000-0000-0000-00000000000c';
  dee uuid := 'd1000000-0000-0000-0000-00000000000d';
begin
  perform public.claim('a title pick is worth 8: Cal and Dee have 27 of 28',
    (select score from public.cfb_bracket_standings(2026) where display_name = 'Cal') = 27
    and (select score from public.cfb_bracket_standings(2026) where display_name = 'Dee') = 27);
  perform public.claim('level on points and on the total: the earlier bracket is first',
    (select display_name from public.cfb_bracket_standings(2026) where place = 1) = 'Cal');
  perform public.claim('the title game''s final write settled it, in the same transaction',
    (select promo_state from public.cfb_bracket_prizes where season = 2026) = 'granted'
    and (select user_id from public.cfb_bracket_prizes where season = 2026) = cal);
  perform public.claim('the winner holds a year of College Pro under a fantasy: source',
    exists (select 1 from public.premium_unlocks u
             where u.user_id = cal and u.product = 'cfb_premium'
               and u.source = 'fantasy:cfb-bracket-2026'
               and u.expires_at > now() + interval '364 days'
               and u.expires_at < now() + interval '366 days'));
  perform public.claim('  and nothing else: not the NFL game''s Pro',
    not exists (select 1 from public.premium_unlocks u where u.user_id = cal and u.product = 'ps_premium'));
  perform public.claim('  and premium_products() answers it',
    'cfb_premium' = any (public.pro_of(cal)));
  perform public.claim('the runner up holds nothing',
    not exists (select 1 from public.premium_unlocks u where u.user_id = dee));
  perform public.become(cal);
  perform public.claim('the winner''s place says won, with the pass''s end',
    (select won and prize_state = 'granted' and pass_until is not null from public.cfb_bracket_my_place(2026)));
  perform public.claim('a second settle pays nobody twice',
    public.cfb_bracket_settle(2026) = 'granted'
    and (select expires_at < now() + interval '366 days' from public.premium_unlocks
          where user_id = cal and product = 'cfb_premium'));
end $$;

\echo ''
\echo '---------- the guess breaks a tie on points ----------'
do $$
begin
  -- Dee's guess moved to 49 (one off): now Dee is first. Ranking only, nothing re-paid.
  update public.cfb_bracket_entries set title_total = 49
   where season = 2026 and user_id = 'd1000000-0000-0000-0000-00000000000d';
  perform public.claim('the closer title guess wins a tie on points',
    (select display_name from public.cfb_bracket_standings(2026) where place = 1) = 'Dee');
end $$;

\echo ''
\echo '---------- a lifetime unlock is never touched ----------'
do $$
declare cal uuid := 'c1000000-0000-0000-0000-00000000000c';
begin
  update public.cfb_bracket_entries set title_total = 40
   where season = 2026 and user_id = 'd1000000-0000-0000-0000-00000000000d';
  delete from public.cfb_bracket_prizes where season = 2026;
  update public.premium_unlocks set expires_at = null, source = 'bundle:cfb'
   where user_id = cal and product = 'cfb_premium';
  perform public.claim('a winner with lifetime Pro is still the winner',
    public.cfb_bracket_settle(2026) = 'granted');
  perform public.claim('  and the lifetime row is exactly as it was',
    (select expires_at is null and source = 'bundle:cfb' from public.premium_unlocks
      where user_id = cal and product = 'cfb_premium'));
  perform public.claim('  and the prize records no end date',
    (select pass_until is null from public.cfb_bracket_prizes where season = 2026));
end $$;

\echo ''
\echo '---------- a field of one is voided ----------'
do $$
begin
  delete from public.cfb_bracket_prizes where season = 2026;
  delete from public.cfb_bracket_entries where season = 2026
     and display_name <> 'Bea';
  perform public.claim('one bracket in the field is voided, not paid',
    public.cfb_bracket_settle(2026) = 'void'
    and not exists (select 1 from public.premium_unlocks
                     where user_id = 'b1000000-0000-0000-0000-00000000000b'));
end $$;

\echo ''
\echo 'all claims ok'
