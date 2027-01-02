#!/usr/bin/env bash
# 204 twice, then its checks, in a database of its own. Needs a Postgres (PGHOST and
# friends) and leaves nothing behind. CI runs this same file.
#   bash supabase/test/floor_general_board.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="fg_board_$$"
createdb "$DB"; trap 'dropdb --if-exists "$DB"' EXIT
P="psql -q -d $DB -v ON_ERROR_STOP=1"
$P -f supabase/test/baseball_pro_base.sql
$P -c "create table if not exists public.profiles (id uuid primary key, username text)"
# 188's name generator, the one function of it 204 needs
sed -n '/^create or replace function public.rtg_guest_name/,/^\$\$;/p' supabase/188_guest_names_camel.sql | $P
$P -f supabase/204_floor_general_board.sql
$P -f supabase/204_floor_general_board.sql
OUT="$($P -At -f supabase/test/floor_general_board_test.sql 2>&1)" || { echo "$OUT"; exit 1; }
echo "$OUT" | grep -E 'ok  |all ok' | sed 's/.*NOTICE: *//'
test "$(echo "$OUT" | grep -c 'NOTICE:  ok ')" -ge 26
echo "$OUT" | grep 'floor_general_board_test: all ok' > /dev/null
