-- ---------------------------------------------------------------------------
-- 198_promo_once.sql : a site-wide pop-up shown once per IP address.
--
-- The owner's call (2026-12-09): a pop-up on College Football, Perfect Season, Run The Pitch,
-- the Arcade and Shut The Door that sends people to the CFP Bracket Challenge, "only 1 time
-- per IP address across all platforms". Browser storage is per site and per device, so the
-- one place that sees every game is the server. assets/rtg-promo.js asks promo_claim() before
-- it draws anything, and draws only on true.
--
-- THE IP IS NEVER STORED. It is read from the request headers PostgREST passes in, salted
-- with a secret only this database holds, and hashed. The table keeps the hash and a time,
-- and promo_claim prunes rows more than 60 days old.
--
-- ONLY A KNOWN PROMO. p_key must be in promo_keys, and a promo past its ends_at claims
-- nothing, so the endpoint can't be used to fill a table with junk keys or to keep a
-- pop-up alive after the contest it sells has locked.
--
-- Safe to run more than once.
-- ---------------------------------------------------------------------------

begin;

create table if not exists public.promo_keys (
  key      text primary key,
  ends_at  timestamptz not null
);
alter table public.promo_keys enable row level security;

create table if not exists public.promo_salt (
  id    int primary key default 1,
  salt  text not null,
  constraint promo_salt_one check (id = 1)
);
alter table public.promo_salt enable row level security;
insert into public.promo_salt (id, salt)
values (1, md5(random()::text || clock_timestamp()::text) || md5(random()::text || pg_backend_pid()::text))
on conflict (id) do nothing;

create table if not exists public.promo_seen (
  key      text not null references public.promo_keys(key) on delete cascade,
  ip_hash  text not null,
  seen_at  timestamptz not null default now(),
  primary key (key, ip_hash)
);
alter table public.promo_seen enable row level security;
create index if not exists promo_seen_at on public.promo_seen (seen_at);
-- No policies on any of the three: they are reached only through promo_claim.

-- True the first time this IP asks about this promo, false every time after, and false
-- when the promo is unknown, over, or the IP can't be read (so a broken header shows
-- nothing rather than showing it to everybody).
create or replace function public.promo_claim(p_key text)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_headers json;
  v_ip      text;
  v_hash    text;
  v_n       int;
begin
  if not exists (select 1 from public.promo_keys k where k.key = p_key and k.ends_at > now()) then
    return false;
  end if;
  begin
    v_headers := current_setting('request.headers', true)::json;
  exception when others then
    v_headers := null;
  end;
  v_ip := nullif(trim(coalesce(
            v_headers ->> 'cf-connecting-ip',
            split_part(v_headers ->> 'x-forwarded-for', ',', 1),
            v_headers ->> 'x-real-ip', '')), '');
  if v_ip is null then
    return false;
  end if;
  select encode(sha256(convert_to(s.salt || '|' || v_ip, 'UTF8')), 'hex') into v_hash
    from public.promo_salt s where s.id = 1;

  delete from public.promo_seen where seen_at < now() - interval '60 days';

  insert into public.promo_seen (key, ip_hash) values (p_key, v_hash)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  return v_n = 1;
end;
$$;
revoke all on function public.promo_claim(text) from public;
grant execute on function public.promo_claim(text) to anon, authenticated;

-- The CFP Bracket Challenge, until its brackets lock (12-18, 7pm ET).
insert into public.promo_keys (key, ends_at)
values ('cfb-bracket-2026', '2026-12-19T00:00:00Z')
on conflict (key) do update set ends_at = excluded.ends_at;

commit;
