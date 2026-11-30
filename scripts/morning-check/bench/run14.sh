#!/usr/bin/env bash
# The local test bench of the morning check v14 (README.md v14.4): signal-alerts v46 (the owner 2026-11-30: 「ユーロ円は15分足」) moved EUR/JPY's fade to its 15-minute
# chart under v12's id; the other four pairs stay on the 5-minute chart under v13's. The two statements of v14 are compared with production's own code, as v13's and v12's are:
#   pairs4-v13: gen13.py's 5-minute bars -> sim13.ts (MACDH_INTERVAL_OF of the function as it is: since v46 the four pairs on '5min', EUR/JPY not) -> check13.py with
#     --sql ../pairs4-v13.min.sql, --insts the four, --sqlname 'pairs4.sql v13'
#   eurjpy15-v12: gen12.py's 15-minute bars -> sim12.ts with MC_PAIRS15=EUR/JPY (EUR/JPY's two followers, its 15-minute rows under v12's id) and the go-live instant
#     MC_LIVE_EURJPY (default 1796049900000 = 2026-11-30 14:45 UTC, the constant in syms-eurjpy15-v12.part) -> check12.py with --sql ../eurjpy15-v12.min.sql, --insts EUR/JPY
#     and --live-pairs / --end-pairs the same instant (end_1h_ms = live_ms, README.md v14.1)
# Since v46, run13.sh's default (pairs-v13, five pairs) shows EUR/JPY's 5-minute entries as differences: sim13.ts no longer plays EUR/JPY on '5min' (production does not).
# Needs python3, deno and a scratch PostgreSQL as run13.sh does (MC_PSQL; it reapplies schema-v11.sql to the databases mc13p and mc12p, which run13.sh and run12.sh use).
#   bash run14.sh [SEED ...]        (default: 3)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
DENO=${MC_DENO:-deno}
LIVE_EJ=${MC_LIVE_EURJPY:-1796049900000}
WORK=${MC_WORK:-$(mktemp -d)}
for db in mc13p mc12p; do
  if ! $PSQL -At -c "select 1 from pg_database where datname = '$db'" | grep -q 1; then $PSQL -q -c "create database $db"; fi
  $PSQL -d $db -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true
done
for seed in "${@:-3}"; do
  mkdir -p "$WORK/p$seed" "$WORK/e$seed"
  echo "== seed $seed: the four pairs on 5-minute bars (pairs4-v13)"
  python3 -I gen13.py "$seed" "$WORK/p$seed"
  $DENO run -A sim13.ts "$WORK/p$seed" 1795986000000
  python3 -I check13.py "$WORK/p$seed" --load --saturdays --quiet --sql ../pairs4-v13.min.sql --insts "USD/JPY,AUD/JPY,EUR/USD,AUD/USD" --sqlname "pairs4.sql v13"
  echo "== seed $seed: EUR/JPY on 15-minute bars (eurjpy15-v12)"
  python3 -I gen12.py "$seed" "$WORK/e$seed"
  MC_PAIRS15=EUR/JPY $DENO run -A sim12.ts "$WORK/e$seed" "$LIVE_EJ"
  python3 -I check12.py "$WORK/e$seed" --kind pairs --load --saturdays --quiet --sql ../eurjpy15-v12.min.sql --insts EUR/JPY --live-pairs "$LIVE_EJ" --end-pairs "$LIVE_EJ"
done
echo "work files: $WORK"
