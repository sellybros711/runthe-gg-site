#!/usr/bin/env bash
# 205 twice, then its checks, in a database of its own. Needs a Postgres (PGHOST and
# friends) and leaves nothing behind. CI runs this same file.
#   bash supabase/test/ringchasers_decades.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="rc_board_$$"
createdb "$DB"; trap 'dropdb --if-exists "$DB"' EXIT
P="psql -q -d $DB -v ON_ERROR_STOP=1"
$P -f supabase/test/baseball_pro_base.sql
$P -c "create table if not exists public.profiles (id uuid primary key, username text)"
# 188's name generator, the one function of it 205 needs
sed -n '/^create or replace function public.rtg_guest_name/,/^\$\$;/p' supabase/188_guest_names_camel.sql | $P
$P -f supabase/103_cloud_saves.sql
$P -f supabase/174_ps_save_put_skip_equal.sql
$P -f supabase/205_ringchasers_decades.sql
$P -f supabase/205_ringchasers_decades.sql
OUT="$($P -At -f supabase/test/ringchasers_decades_test.sql 2>&1)" || { echo "$OUT"; exit 1; }
echo "$OUT" | grep -E 'ok  |all ok' | sed 's/.*NOTICE: *//'
test "$(echo "$OUT" | grep -c 'NOTICE:  ok ')" -ge 30
echo "$OUT" | grep 'ringchasers_decades_test: all ok' > /dev/null
