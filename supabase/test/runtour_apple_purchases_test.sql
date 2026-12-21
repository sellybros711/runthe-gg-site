-- Run The Tour bought through Apple (202). Chain:
--   psql -d papple -f supabase/test/baseball_pro_base.sql      (auth.users and the roles)
--   psql -d papple -f supabase/test/runtour_wallet_base.sql    (golf's wallet, copied from the live database)
--   psql -d papple -f supabase/138_putt_lives.sql, 146, 149, 151, 152    (the lives)
--   psql -d papple -f supabase/202_runtour_apple_purchases.sql
--   psql -d papple -f supabase/202_runtour_apple_purchases.sql  (twice: it is safe to re-run)
--   psql -d papple -f supabase/test/runtour_apple_purchases_test.sql
\set ON_ERROR_STOP on
create or replace function pg_temp.claim(ok boolean, what text) returns void language plpgsql as $$
begin if not coalesce(ok, false) then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;

insert into auth.users values ('00000000-0000-0000-0000-0000000000a1'), ('00000000-0000-0000-0000-0000000000a2'),
  ('00000000-0000-0000-0000-0000000000a3') on conflict do nothing;
\set A '''00000000-0000-0000-0000-0000000000a1'''
\set B '''00000000-0000-0000-0000-0000000000a2'''
\set C '''00000000-0000-0000-0000-0000000000a3'''
create or replace function pg_temp.coins(u text) returns bigint language sql as $$ select coalesce((select paid_coins from coin_wallet where user_id = u::uuid), 0) $$;
create or replace function pg_temp.toks(u text) returns int language sql as $$ select coalesce((select daily_tokens from coin_wallet where user_id = u::uuid), 0) $$;

-- THE FIRST COIN BUY IS DOUBLED, and is a coin_purchase row like a Stripe one
select pg_temp.claim(apple_purchase_credit('2000000000000001', :A, 'gg.runthe.tour.coins.large', 'PRODUCTION', 'ev1', 999, 'USD') = 'credited', 'a Large Bucket is credited');
select pg_temp.claim(pg_temp.coins(:A) = 204000, 'the first coin buy is doubled: 204,000');
select pg_temp.claim((select package_id = 'large+fp' and stripe_event = 'apple_2000000000000001' and currency = 'usd' and amount_cents = 999
  from coin_purchase where user_id = :A::uuid), 'filed as large+fp under apple_<transaction>, the way stripe-webhook files a first buy');

-- THE SAME TRANSACTION AGAIN (RevenueCat retrying): nothing more
select pg_temp.claim(apple_purchase_credit('2000000000000001', :A, 'gg.runthe.tour.coins.large', 'PRODUCTION', 'ev1b', 999, 'USD') = 'duplicate', 'the same transaction again is a duplicate');
select pg_temp.claim(pg_temp.coins(:A) = 204000, 'and credits nothing');

-- THE SECOND COIN BUY IS NOT DOUBLED
select apple_purchase_credit('2000000000000002', :A, 'gg.runthe.tour.coins.small', 'PRODUCTION', 'ev2', 199, 'usd');
select pg_temp.claim(pg_temp.coins(:A) = 219000, 'a second buy is not doubled: +15,000');
select pg_temp.claim((select package_id from coin_purchase where stripe_event = 'apple_2000000000000002') = 'small', 'and is filed as small');

-- TOKENS
select apple_purchase_credit('2000000000000003', :A, 'gg.runthe.tour.tokens.7', 'PRODUCTION', 'ev3', 499, 'USD');
select pg_temp.claim(pg_temp.toks(:A) = 7, 'seven Daily tokens');

-- THE TOUR PASS: this season, and its 30,000 coins
select apple_purchase_credit('2000000000000004', :B, 'gg.runthe.tour.pass.season', 'SANDBOX', 'ev4', 1499, 'USD');
select pg_temp.claim(exists (select 1 from tour_pass where user_id = :B::uuid and period = 'S3'), 'the pass is this season''s');
select pg_temp.claim(pg_temp.coins(:B) = 30000, 'with its 30,000 coins');
-- a pass row carries coins, so (as on the site) the first coin buy after it is not doubled
select apple_purchase_credit('2000000000000005', :B, 'gg.runthe.tour.coins.small', 'SANDBOX', 'ev5', 199, 'USD');
select pg_temp.claim(pg_temp.coins(:B) = 45000, 'after a pass the first coin buy is not doubled, as stripe-webhook decides it');

-- LIVES, through the site's own putt_lives_buy
set test.uid = '00000000-0000-0000-0000-0000000000a3';
select putt_lives_spend(9) from generate_series(1, 5);
select apple_purchase_credit('2000000000000006', :C, 'gg.runthe.tour.lives.3', 'PRODUCTION', 'ev6', 299, 'USD');
select pg_temp.claim((select lives from putt_lives_state(9)) = 7, 'three lives back: four left becomes seven');
select pg_temp.claim(exists (select 1 from putt_lives_buys where session_id = 'apple_2000000000000006' and lives = 3), 'filed in putt_lives_buys');

-- REFUNDS take back what the Stripe paths take back, once
select pg_temp.claim(apple_purchase_refund('2000000000000002') = 'refunded', 'a coin buy is refunded');
select pg_temp.claim(pg_temp.coins(:A) = 204000, 'and its 15,000 coins come back off');
select pg_temp.claim(apple_purchase_refund('2000000000000002') = 'already', 'a second refund of it is already done');
select pg_temp.claim(pg_temp.coins(:A) = 204000, 'and takes nothing more');
select apple_purchase_refund('2000000000000003');
select pg_temp.claim(pg_temp.toks(:A) = 0, 'refunded tokens are taken back');
select apple_purchase_refund('2000000000000004');
select pg_temp.claim(not exists (select 1 from tour_pass where user_id = :B::uuid), 'a refunded pass is revoked');
select pg_temp.claim(pg_temp.coins(:B) = 15000, 'with its coins');
select apple_purchase_refund('2000000000000006');
select pg_temp.claim((select lives from putt_lives_state(9)) = 4, 'refunded lives are taken back');
select pg_temp.claim((select count(*) from apple_purchases where status = 'refunded') = 4, 'the ledger shows four refunds');

-- WHAT IS NOT AN ACCOUNT OR A PRODUCT
select pg_temp.claim(apple_purchase_credit('2000000000000007', '$RCAnonymousID:abc', 'gg.runthe.tour.coins.small', 'PRODUCTION', 'ev7', 199, 'USD') = 'unmatched', 'an anonymous buyer is unmatched');
select pg_temp.claim(apple_purchase_credit('2000000000000008', '00000000-0000-0000-0000-0000000000ff', 'gg.runthe.tour.coins.small', 'PRODUCTION', 'ev8', 199, 'USD') = 'unmatched', 'an id with no account is unmatched');
select pg_temp.claim((select count(*) from apple_purchases where status = 'unmatched') = 2, 'both are filed for the owner to see');
select pg_temp.claim(apple_purchase_refund('2000000000000007') = 'unmatched', 'refunding an unmatched buy takes nothing');
select pg_temp.claim(apple_purchase_credit('2000000000000009', :A, 'gg.runthe.tour.gold', 'PRODUCTION', 'ev9', 99, 'USD') = 'unknown_product', 'an unknown product grants nothing');
select pg_temp.claim(not exists (select 1 from apple_purchases where transaction_id = '2000000000000009'), 'and is not filed');
select pg_temp.claim(apple_purchase_refund('2999') = 'unknown', 'refunding an unknown transaction does nothing');

-- NO BROWSER ROLE CAN CALL IT
select pg_temp.claim(not has_function_privilege('authenticated', 'apple_purchase_credit(text,text,text,text,text,int,text)', 'execute'), 'a signed-in player cannot credit');
select pg_temp.claim(not has_function_privilege('anon', 'apple_purchase_refund(text)', 'execute'), 'nor can a guest refund');
select pg_temp.claim(has_function_privilege('service_role', 'apple_purchase_credit(text,text,text,text,text,int,text)', 'execute'), 'the webhook can');
select pg_temp.claim(not has_table_privilege('authenticated', 'apple_purchases', 'select'), 'and no player can read the ledger');
\echo 'runtour_apple_purchases_test: all ok'
