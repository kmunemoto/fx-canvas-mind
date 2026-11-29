#!/usr/bin/env bash
# The local test bench of the morning check v13 (README.md v13.4), start to end: run12.sh for the five pairs on 5-minute bars and the shares each on its own chart.
#   the statements' structure (structure13.py: ASCII, strip, the markers, no ';', no DDL word, the Routine's own check, the go-live constant in the five rows; no database)
#   synthetic 5-minute bars (gen13.py: GMO day files of the five pairs, interval '5min', made-up prices, 2026-11-15 to 2026-12-18 around v43's go-live 2026-11-29 21:00 UTC)
#   -> production's MACD fade on the 5-minute chart played over them with the function's OWN code (sim13.ts: live-chart/logic.ts fetchLiveQuotes and historyRead, the
#      day-file walk of analyze/price-source.ts fetchRecentQuotes, _shared/macd-fade.ts fadeCloseEntryAt and closeZonesAt, signal-alerts/indicators.ts ridePaidAt,
#      gmoIntervalsDue, latestCloseMs, freshFor, klineFileOf, klineFileKey, macdhRuleId and MACDH_INTERVAL_OF, _shared/market-hours.ts isPossiblyClosed): the mail rows
#      production would have left and the lines the morning check should answer
#   -> pairs-v13 run on a scratch database for every GMO day (Saturday keys included) and compared with those lines (check13.py), then rows changed on purpose (scen13.py:
#      the pairs, the first v13 day, the RUN row's counts, the files, the Sunday side of the weekend window on made-up bars, the mails' closed_at and send time, and the
#      shares' statement stocks-v13) and, with MC_TEETH=1, the statements changed on purpose (teeth13.py)
# Needs python3, deno, and a scratch PostgreSQL (16 or later) whose user may create databases: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".
# It creates the database mc13p there when it is missing, and DROPS AND CREATES ITS SCHEMA public (the tables of schema-v11.sql, which v13 reads as v11 and v12 do).
# (It does not drop the database: a CREATE / DROP DATABASE makes the server write a checkpoint, which a scratch server in a folder whose path it may lose access to
# cannot survive. A timed checkpoint, some 5 minutes in, can fail the same way: the server PANICs with 'could not open file .../global/pg_control:
# Permission denied' if the folder's parent loses its o+x mid-run, as the verifier saw on 2026-11-29; it re-ran with checkpoint_timeout 1d and o+x kept on it.)
# Nothing here touches the project's database. The go-live constant: MC_LIVE_MS, default 1795986000000 (pairs-v13's syms).
#   bash run13.sh [SEED ...]        (default: 3)
# The FIRST seed is the one the scenarios and the teeth run on: it must be a seed whose walk has an entry on a bar that closes Friday 21:00 to 21:55 UTC (scen13.py p35,
# p36), an entry on a Friday bar opened 20:45 or 20:50 UTC (p37) and entries on the GMO days 20261130 and 20261127 (p17, p18); they fail, not skip, without them. Of seeds
# 1 to 7, 1, 2, 3 and 7 have them all; 4, 5 and 6 have no Friday 20:45 / 20:50 entry (README.md v13.4).
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
export MC_LIVE_MS=${MC_LIVE_MS:-1795986000000}
DENO=${MC_DENO:-deno}
WORK=${MC_WORK:-$(mktemp -d)}
echo "== the statements' structure"
python3 -I structure13.py
if ! $PSQL -At -c "select 1 from pg_database where datname = 'mc13p'" | grep -q 1; then
  $PSQL -q -c "create database mc13p"
fi
$PSQL -d mc13p -q -v ON_ERROR_STOP=1 -f schema-v11.sql
first=""
for seed in "${@:-3}"; do
  first=${first:-$seed}
  mkdir -p "$WORK/p$seed"
  echo "== seed $seed: the five pairs on 5-minute bars"
  python3 -I gen13.py "$seed" "$WORK/p$seed"
  $DENO run -A sim13.ts "$WORK/p$seed" "$MC_LIVE_MS"
  python3 -I check13.py "$WORK/p$seed" --load --saturdays --quiet
done
echo "== rows changed on purpose (seed $first)"
python3 -I check13.py "$WORK/p$first" --load --from 20261130 --to 20261130 --quiet > /dev/null
python3 -I scen13.py "$WORK/p$first"
if [ "${MC_TEETH:-0}" = 1 ]; then
  echo "== the statements changed on purpose (seed $first)"
  python3 -I teeth13.py "$WORK/p$first"
fi
echo "work files: $WORK"
