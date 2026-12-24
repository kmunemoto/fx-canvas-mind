#!/usr/bin/env bash
# The local test bench of the morning check v23 (README.md v23): the function form (mc.pairs1h_v21, mc.gold1h_v21, mc.stocks_v22, mc.morning). What the statements themselves
# say is checked by run21.sh and run22.sh; here: the functions say the same.
#   1. the committed .fn.sql files and migrations are what src/build23.sh makes, byte for byte
#   2. per seed: made-up prices and rows (gen21.py, gen_gold21.py, sim21.ts as in run21.sh; the shares' rows and rows of other rule ids: fn23.py rows), the migrations put in,
#      and every key from 20261222 to 20270227 but Sundays: mc.morning(KEY) against the statements (fn23.py cmp, the keys in two halves at the same time)
#   3. first seed: fn23.py scen (two keys, refusals, a failing part, read only, the rights, changed migrations, the teeth)
# Needs python3, deno and a scratch PostgreSQL (16 or later) whose user may create databases and roles: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".
# IT DROPS AND CREATES THE DATABASES mc23s<SEED>, mc23s<SEED>t AND mc23x THERE. Nothing here touches the project's database.
#   bash run23.sh [SEED ...]        (default: 7 5)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
DENO=${MC_DENO:-deno}
M=../../../supabase/migrations
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
fail=0
echo "== the files are what src/build23.sh makes"
mkdir -p "$T/out" "$T/mig"
MC23_OUT=$T/out MC23_MIG=$T/mig bash ../src/build23.sh > "$T/build.txt"
for f in "$T"/out/*; do cmp "$f" "../$(basename "$f")" && echo "pass $(basename "$f")" || { echo "FAIL $(basename "$f")"; fail=1; }; done
for f in "$T"/mig/*; do cmp "$f" "$M/$(basename "$f")" && echo "pass $(basename "$f")" || { echo "FAIL $(basename "$f")"; fail=1; }; done
for r in anon authenticated service_role; do $PSQL -q -c "do \$\$ begin create role $r; exception when duplicate_object then null; end \$\$"; done
newdb() { $PSQL -q -c "drop database if exists $1" -c "create database $1" 2>&1 | grep -v NOTICE || true; $PSQL -d "$1" -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true; }
V55=$(sed -n 's/^V55_FIRST=\([0-9]\{13\}\) .*/\1/p' ../src/build21.sh)
GST=$(sed -n 's/^GOLD_STATE_FIRST=\([0-9]\{13\}\) .*/\1/p' ../src/build21.sh)
set -- ${@:-7 5}
data() {
  local seed=$1 S=$T/s$1 db=mc23s$1
  mkdir -p "$S/p" "$S/g"
  python3 -I gen21.py "$seed" "$S/p" --plant > /dev/null
  python3 -I gen_gold21.py "$seed" "$S/g" --plant > /dev/null
  MC_SEED=$seed $DENO run -A sim21.ts "$S/p" "$V55" "$GST" > /dev/null
  MC_SEED=$seed $DENO run -A sim21.ts "$S/g" "$V55" "$GST" > /dev/null
  newdb "$db"
  $PSQL -d "$db" -q -v ON_ERROR_STOP=1 -c "\\copy public.gmo_kline_files (symbol, price_type, interval, date_key, body) from '$S/p/files.tsv'"
  $PSQL -d "$db" -q -v ON_ERROR_STOP=1 -f "$S/g/gold.sql" -f "$S/p/rows.sql" -f "$S/g/rows.sql" > /dev/null
  python3 -I fn23.py rows --seed "$seed" > "$S/shares.sql"
  $PSQL -d "$db" -q -v ON_ERROR_STOP=1 -f "$S/shares.sql"
  for f in "$M"/*_morning_check_v23_*.sql; do $PSQL -d "$db" -q -1 -v ON_ERROR_STOP=1 -f "$f" 2>&1 | grep -v NOTICE || true; done
  $PSQL -d "$db" -q -c analyze
}
for seed in "$@"; do ( data "$seed" > "$T/data$seed.out" 2>&1 && echo 0 > "$T/data$seed.rc" || echo 1 > "$T/data$seed.rc" ) & done
wait
for seed in "$@"; do [ "$(cat "$T/data$seed.rc")" = 0 ] || { echo "FAIL the data of seed $seed"; cat "$T/data$seed.out"; exit 1; }; done
echo "== mc.morning(KEY) against the statements"
for seed in "$@"; do
  for h in "20261222 20270122" "20270123 20270227"; do
    read -r a b <<< "$h"
    ( if python3 -I fn23.py cmp --db "mc23s$seed" --from "$a" --to "$b" > "$T/cmp$seed-$a.out" 2>&1; then echo 0; else echo 1; fi > "$T/cmp$seed-$a.rc" ) &
  done
done
wait
for seed in "$@"; do for a in 20261222 20270123; do cat "$T/cmp$seed-$a.out"; [ "$(cat "$T/cmp$seed-$a.rc")" = 0 ] || fail=1; done; done
echo "== the rest (seed $1)"
newdb mc23x
python3 -I fn23.py scen --db "mc23s$1" --scratch mc23x || fail=1
echo "== run23.sh: $([ $fail = 0 ] && echo 'all passed' || echo 'SOMETHING FAILED')"
exit $fail
