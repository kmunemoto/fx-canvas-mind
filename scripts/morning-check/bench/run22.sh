#!/usr/bin/env bash
# The local test bench of the morning check v22 (README.md v22): stocks-v22 and routine/prompt-v22.txt. The pairs' and gold's statements are v21's (bench/run21.sh).
#   1. the committed stocks-v22.sql and .min.sql are what src/build22.sh makes (with src/mk22.py's checks), byte for byte
#   2. the prompt (prompt22.py: no database)
#   3. step 5's two queries of the shares' run records, as the prompt has them (records22.py: made-up records)
#   4. the statement (scen22stocks.py: rows on purpose, and at random per seed, against stocks-v21)
# The parts run at the same time (each seed in a database of its own) and are printed in order.
# Needs python3 and a scratch PostgreSQL (16 or later) whose user may create databases: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres". IT DROPS AND CREATES THE
# DATABASES mc22q AND mc22s<SEED> THERE (the latter with the tables of schema-v11.sql). Nothing here touches the project's database.
#   bash run22.sh [SEED ...]        (default: 7 5 3 1)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
fail=0
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
echo "== the files are what src/build22.sh makes"
MC22_OUT=$T bash ../src/build22.sh | sed 's|/.*/||'
for e in sql min.sql; do cmp "$T/stocks-v22.$e" "../stocks-v22.$e" && echo "pass stocks-v22.$e" || { echo "FAIL stocks-v22.$e"; fail=1; }; done
( if python3 -I prompt22.py > "$T/prompt.out" 2>&1; then echo 0; else echo 1; fi > "$T/prompt.rc" ) &
$PSQL -q -c "drop database if exists mc22q" -c "create database mc22q" 2>&1 | grep -v NOTICE || true
( if python3 -I records22.py --db mc22q > "$T/records.out" 2>&1; then echo 0; else echo 1; fi > "$T/records.rc" ) &
for seed in ${@:-7 5 3 1}; do
  $PSQL -q -c "drop database if exists mc22s$seed" -c "create database mc22s$seed" 2>&1 | grep -v NOTICE || true
  $PSQL -d "mc22s$seed" -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true
  ( if python3 -I scen22stocks.py --db "mc22s$seed" --seed "$seed" > "$T/s$seed.out" 2>&1; then echo 0; else echo 1; fi > "$T/s$seed.rc" ) &
done
wait
echo "== the prompt"
cat "$T/prompt.out"
[ "$(cat "$T/prompt.rc")" = 0 ] || fail=1
echo "== step 5's queries of the shares' run records"
cat "$T/records.out"
[ "$(cat "$T/records.rc")" = 0 ] || fail=1
for seed in ${@:-7 5 3 1}; do
  echo "== the statement, seed $seed"
  if [ "$seed" = "${1:-7}" ]; then cat "$T/s$seed.out"; else grep -E '^(FAIL|   DIFF|pass r00|scen22stocks|psql|Traceback)' "$T/s$seed.out" || true; fi
  [ "$(cat "$T/s$seed.rc")" = 0 ] || fail=1
done
echo "== run22.sh: $([ $fail = 0 ] && echo 'all passed' || echo 'SOMETHING FAILED')"
exit $fail
