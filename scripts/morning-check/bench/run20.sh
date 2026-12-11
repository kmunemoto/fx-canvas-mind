#!/usr/bin/env bash
# The local test bench of the morning check v20 (README.md v20): signal-alerts v53 (2026-12-11 03:42 UTC) stopped gold's 15-minute MACD fade and judges every share on
# its 1-hour chart; v54 (13:22 UTC) judges gold on its 30-minute chart only and stopped gold's 1-hour fade. The four v20 statements are compared with production's own
# code as the v15 / v17 / v19 statements were (sim11.ts and sim12.ts, unchanged; check11.py and check12.py, unchanged), on ONE database a seed that holds gold's three
# stored rows ('1h', '15min', '30min') and the rows the three simulations wrote, each chart as production left it on 2026-12-11 (mkend20.py: no row on a bar that closed
# after its chart's end, and every entry there expected not_mailable after_end):
#   the statements' structure (structure20.py: no database)
#   per seed: gold1h-v20 (gen_gold.py -> sim11.ts under the '1h' v15 id -> mkend20.py end END_1H -> check11.py), gold15-v20 (gen_gold19.py -> sim12.ts with G15_LIVE ->
#   mkend20.py end END_15 -> check12.py), gold30-v20 (gen_gold12.py ... 30, one flat bar opened Sunday 2026-12-13 21:30 UTC added so that the Monday key 20261214
#   can read OK -> sim12.ts with G30_LIVE -> check12.py --tf 30min with live G30_LIVE and end END_1H), every key of the data; the switch day key 20261211 (and
#   20261214 for gold30-v20) shown; then the stored '1h' and '15min' rows replaced by the rows as last read before the stop (13:01:05 and 03:31:05 UTC) and every
#   key up to 20261211 compared again
#   the teeth (first seed): gold1h-v17 and gold15-v19 (the statements sent before) on the same rows must give differences (the entries after the end missing) and,
#   on the stopped rows, STALE_ROW on key 20261211
#   rows changed on purpose (first seed, scen20gold.py): the other charts' v15 rows change no answer; without mk20.py's changes of the other rows they would
#   the end's edge (first seed): chart_end_ms moved onto an entry's close and onto its open, in the simulation's expectation and in the statement, with the two
#   off-by-one changes of the comparison as its teeth
#   the shares (scen20stocks.py, its own database mc20s): rows judged before and after STOCK_SW, the instant itself, keys 20261210, 20261211 and 20261214; the teeth:
#   stocks-v16 on the same rows, and stocks-v20 with the switch read from closed_at or sent_at instead of created_at, or with the switch at 03:41:30 UTC (the
#   first build's STOCK_SW, 30 s after v52's last answer: a v52 row claimed late in its 03:41 stocks run, t12, would be read as v53's)
# Needs python3, deno and a scratch PostgreSQL (16 or later) whose user may create databases: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".
# IT DROPS AND CREATES THE DATABASES mc20g, mc20e AND mc20s THERE (the tables of schema-v11.sql). Nothing here touches the project's database.
#   bash run20.sh [SEED ...]        (default: 5 3 1 7)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
DENO=${MC_DENO:-deno}
WORK=${MC_WORK:-$(mktemp -d)}
G1H_LIVE=1796652000000  # gold1h-v20's live_ms (v50's go-live; check11.py puts the bench's own go-live in its place)
G1H_END=1796994000000   # 2026-12-11 13:00 UTC, the close of the last 1-hour bar v53 judged for gold
G15_LIVE=1796895000000  # 2026-12-10 09:30 UTC, gold15-v20's live_ms and end_1h_ms (v52's)
G15_END=1796959800000   # 2026-12-11 03:30 UTC, the close of the last 15-minute bar v52 judged for gold
G30_LIVE=1796994000000  # 2026-12-11 13:00 UTC, the open of the first 30-minute bar v54 judged for gold
CUT1H=1796994065000     # 2026-12-11 13:01:05 UTC: the stored '1h' row as v53's read of the bar opened 12:00 left it
CUT15=1796959865000     # 2026-12-11 03:31:05 UTC: the stored '15min' row as v52's read of the bar opened 03:15 left it
SUNBAR=1797197400000    # 2026-12-13 21:30 UTC
K11=1796936400000       # key 20261211's START_MS
K14=1797195600000       # key 20261214's START_MS
ID1H=macdx_12_26_9_w600_1h_fade100of120_in_v15
echo "== the statements' structure"
python3 -I structure20.py
newdb() { $PSQL -q -c "drop database if exists $1" -c "create database $1" 2>&1 | grep -v NOTICE || true; $PSQL -d "$1" -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true; }
c1h() { local d=$1; shift; python3 -I check11.py "$d" --kind gold --db mc20g --saturdays --prod-live $G1H_LIVE "$@"; }
# (the keys: check11.py's default --from 20261102 --to 20270108 for gold1h-v20; --from is given to check12.py at each call, as it reads the first one given)
c15() { local d=$1; shift; python3 -I check12.py "$d" --kind gold --db mc20g --saturdays --live-gold $G15_LIVE --end-gold $G15_LIVE "$@"; }
c30() { local d=$1; shift; python3 -I check12.py "$d" --kind gold --tf 30min --db mc20g --saturdays --live-gold $G30_LIVE --end-gold $G1H_END "$@"; }
# one key's answer, shortly: the RUN's constants, the SUMMARY's verdict and counts, the LINEs' verdicts (the statement as built; DB, FILE, START_MS)
day() {
  python3 -I - "$@" <<'PY'
import json, os, shlex, subprocess, sys
db, f, s = sys.argv[1:4]
t = open(f, encoding="utf-8").read().replace("{{START_MS}}", s).replace("{{END_MS}}", str(int(s) + 86400000))
r = subprocess.run(shlex.split(os.environ["MC_PSQL"]) + ["-d", db, "-q", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\x1f"], input=t, capture_output=True, text=True, check=True)
lines = {}
for ln in r.stdout.strip().split("\n"):
    rt, inst, bar, side, verdict, data = ln.split("\x1f")
    j = json.loads(data)
    if rt == "RUN":
        run = {k: j[k] for k in ("sql", "keys", "go_live_utc", "end_1h_utc", "chart_end_utc") if k in j}
    elif rt == "SUMMARY":
        g = j["guard"]
        summ = (f"SUMMARY {verdict}: day_bars {j['day_bars']}, expected_fires {j['expected_fires']}, mail_rows {j['mail_rows']}, matched {j['matched']}, missing {j['missing']}, "
                f"extra {j['extra']}, not_mailable {j['not_mailable']} ({j['not_mailable_why']}), attention {j['attention']!r}, newest_closed_open_utc {g['newest_closed_open_utc']}, "
                f"last_judgeable_open_utc {g['last_judgeable_open_utc']}" + ("".join(f", {k} {j[k]}" for k in ("switch_gap_bars", "switch_overlap_bars", "macdx_1h_rows_after_end_1h") if k in j)))
    else:
        w = verdict + (f" ({j['why']})" if j.get("why") else "")
        lines[w] = lines.get(w, 0) + 1
print(f"   RUN {run}\n   {summ}\n   LINE {lines or 'none'}")
PY
}
set -- ${@:-5 3 1 7}
first=$1
for seed in "$@"; do
  S=$WORK/s$seed
  mkdir -p "$S/h1" "$S/m15" "$S/m30"
  echo "== seed $seed: the data and production's code (sim11.ts, sim12.ts)"
  python3 -I gen_gold.py "$seed" "$S/h1" > /dev/null
  MC_RULE=$ID1H $DENO run -A sim11.ts "$S/h1"
  python3 -I gen_gold19.py "$seed" "$S/m15" > /dev/null
  $DENO run -A sim12.ts "$S/m15" $G15_LIVE $G15_LIVE
  python3 -I gen_gold12.py "$seed" "$S/m30" 30 > /dev/null
  python3 -I mkend20.py addbar "$S/m30" --step 1800000 --open $SUNBAR > /dev/null
  MC_TF=30min $DENO run -A sim12.ts "$S/m30" $G30_LIVE $G30_LIVE
  python3 -I mkend20.py end "$S/h1" "$S/h1e" --step 3600000 --end $G1H_END
  python3 -I mkend20.py end "$S/m15" "$S/m15e" --step 900000 --end $G15_END
  python3 -I mkend20.py end "$S/h1" "$S/h1c" --step 3600000 --end $G1H_END --cut $CUT1H > /dev/null
  python3 -I mkend20.py end "$S/m15" "$S/m15c" --step 900000 --end $G15_END --cut $CUT15 > /dev/null
  python3 -I - "$S" $K11 $G15_LIVE $G15_END $G1H_END $G30_LIVE <<'PY'
import json, sys
S, k11, l15, e15, e1h, l30 = sys.argv[1], *map(int, sys.argv[2:])
k = lambda d, a, b: [x for x in json.load(open(f"{S}/{d}/expect.json")) if a <= x["bar"] < b]
d = k11 + 86400000
print(f"key 20261211 entries (the simulations): 1h {len(k('h1', k11, e1h - 3600000 + 1))} up to the bar opened 12:00 and {len(k('h1', e1h, d))} after it; "
      f"15min {len(k('m15', k11, e15 - 900000 + 1))} up to the bar opened 03:15 and {len(k('m15', e15, d))} after it; "
      f"30min {len(k('m30', k11, l30))} before 13:00 and {len(k('m30', l30, d))} from it; 15min between G15_LIVE and END_15 (every key) {len(k('m15', l15, e15 - 900000 + 1))}")
PY
  newdb mc20g
  for f in "$S/h1e/gold.sql" "$S/h1e/rows.sql" "$S/m15e/gold.sql" "$S/m15e/rows.sql" "$S/m30/gold.sql" "$S/m30/rows.sql"; do $PSQL -d mc20g -q -v ON_ERROR_STOP=1 -f "$f"; done
  echo "-- gold1h-v20, every key (the stored '1h' row read 2027-01-08 21:01)"
  c1h "$S/h1e" --sql ../gold1h-v20.min.sql --quiet
  echo "-- gold15-v20, every key (the stored '15min' row read 2026-12-31 21:01)"
  c15 "$S/m15e" --from 20261024 --sql ../gold15-v20.min.sql --quiet
  echo "-- gold30-v20, every key"
  c30 "$S/m30" --from 20261103 --sql ../gold30-v20.min.sql --quiet
  echo "-- key 20261211 (gold1h-v20 with live_ms as built), then gold15-v20, gold30-v20; key 20261214 gold30-v20"
  day mc20g ../gold1h-v20.min.sql $K11
  day mc20g ../gold15-v20.min.sql $K11
  day mc20g ../gold30-v20.min.sql $K11
  day mc20g ../gold30-v20.min.sql $K14
  if [ "$seed" = "$first" ]; then
    echo "== the teeth (seed $seed): the statements sent before, on the same rows (keys from 20261211), must give differences"
    for t in "c1h $S/h1e --sql ../gold1h-v17.min.sql --from 20261211 --quiet" "c15 $S/m15e --sql ../gold15-v19.min.sql --from 20261211 --quiet"; do
      if $t > "$WORK/teeth.out"; then grep -E '^gold: ' "$WORK/teeth.out"; echo "the teeth gave no difference: $t"; exit 1; fi
      grep -E '^gold: |^SUMMARY' "$WORK/teeth.out"
    done
    echo "== rows changed on purpose (seed $seed)"
    python3 -I scen20gold.py --db mc20g
  fi
  echo "-- the stored '1h' and '15min' rows as last read before the stop (13:01:05 and 03:31:05 UTC), every key up to 20261211"
  $PSQL -d mc20g -q -c "delete from public.live_chart_fallback where interval in ('1h', '15min')"
  $PSQL -d mc20g -q -v ON_ERROR_STOP=1 -f "$S/h1c/row.sql" -f "$S/m15c/row.sql"
  c1h "$S/h1c" --sql ../gold1h-v20.min.sql --to 20261211 --quiet
  c15 "$S/m15c" --from 20261024 --to 20261211 --sql ../gold15-v20.min.sql --quiet
  day mc20g ../gold1h-v20.min.sql $K11
  day mc20g ../gold15-v20.min.sql $K11
  if [ "$seed" = "$first" ]; then
    echo "-- the teeth on the stopped rows: gold1h-v17 and gold15-v19, key 20261211 (STALE_ROW)"
    day mc20g ../gold1h-v17.min.sql $K11 | tee "$WORK/stale.out"
    day mc20g ../gold15-v19.min.sql $K11 | tee -a "$WORK/stale.out"
    [ "$(grep -c 'SUMMARY STALE_ROW' "$WORK/stale.out")" = 2 ] || { echo "the teeth did not give STALE_ROW twice"; exit 1; }
  fi
done

# The end's edge (first seed): chart_end_ms moved onto the close of an entry production mailed (the entry the last bar judged: ok) and onto its open (the entry's bar
# after the end: not_mailable after_end), on gold's 15-minute and 1-hour data, in the expectation (mkend20.py) and in the statement (its chart_end_ms constant).
# Its teeth: `>=` in place of `>` must give differences at the close, and the open `j2.ot >` in place of the close `j2.ot + STEP >` at the open.
echo "== the end's edge (seed $first)"
S=$WORK/s$first
for chart in 15min 1h; do
  if [ $chart = 15min ]; then step=900000; src=m15; stmt=../gold15-v20.min.sql; const=$G15_END; else step=3600000; src=h1; stmt=../gold1h-v20.min.sql; const=$G1H_END; fi
  read -r bar key < <(python3 -I - "$S/$src/expect.json" <<'PY'
import datetime as dt, json, sys
x = [e for e in json.load(open(sys.argv[1])) if e["verdict"] == "ok"]
b = x[0]["bar"]
print(b, (dt.datetime.fromtimestamp(b / 1000, dt.timezone.utc) + dt.timedelta(hours=3)).strftime("%Y%m%d"))
PY
)
  for end in $((bar + step)) $bar; do
    python3 -I mkend20.py end "$S/$src" "$WORK/edge$chart$end" --step $step --end $end > /dev/null
    if [ $end = $bar ]; then mut="open"; else mut="ge"; fi
    python3 -I - "$stmt" "$WORK" "$chart" "$end" "$const" "$step" "$mut" <<'PY'
import sys
stmt, work, chart, end, const, step, mut = sys.argv[1:8]
t = open(stmt, encoding="utf-8").read()
old = f"{const}::bigint as chart_end_ms"
assert t.count(old) == 1
t = t.replace(old, f"{end}::bigint as chart_end_ms")
open(f"{work}/edge{chart}{end}.min.sql", "w", encoding="utf-8").write(t)
cmp = f"case when j2.ot + {step} > j2.chart_end_ms then 'after_end' end"
assert t.count(cmp) == 1
new = {"ge": f"case when j2.ot + {step} >= j2.chart_end_ms then 'after_end' end", "open": "case when j2.ot > j2.chart_end_ms then 'after_end' end"}[mut]
open(f"{work}/edge{chart}{end}-{mut}.min.sql", "w", encoding="utf-8").write(t.replace(cmp, new))
PY
    newdb mc20e
    if [ $chart = 15min ]; then
      ck() { python3 -I check12.py "$WORK/edge$chart$end" --kind gold --db mc20e --saturdays --from $key --to $key --live-gold $G15_LIVE --end-gold $G15_LIVE "$@"; }
    else
      ck() { python3 -I check11.py "$WORK/edge$chart$end" --kind gold --db mc20e --saturdays --from $key --to $key --prod-live $G1H_LIVE "$@"; }
    fi
    echo "-- $chart: chart_end_ms $end (the entry's bar opened $bar, key $key; $([ $end = $bar ] && echo 'its open: the entry after the end' || echo 'its close: the entry the last judged'))"
    ck --load --sql "$WORK/edge$chart$end.min.sql" --quiet | grep -E '^gold: |^LINE'
    echo "   the teeth ($mut) must give differences:"
    if ck --sql "$WORK/edge$chart$end-$mut.min.sql" --quiet > "$WORK/edge.out"; then grep -E '^gold: ' "$WORK/edge.out"; echo "the teeth gave no difference"; exit 1; fi
    grep -E '^gold: ' "$WORK/edge.out"
  done
done

echo "== the shares (scen20stocks.py, database mc20s)"
newdb mc20s
python3 -I scen20stocks.py --db mc20s --teeth
echo "-- the teeth: stocks-v20 with the switch read from closed_at, then from sent_at, instead of created_at, must fail a scenario"
for col in closed_at sent_at; do
  python3 -I - ../stocks-v20.min.sql "$WORK/stocks-v20-$col.min.sql" "$col" <<'PY'
import sys
t = open(sys.argv[1], encoding="utf-8").read()
old = "select a.created_at >= to_timestamp("
assert t.count(old) == 1
open(sys.argv[2], "w", encoding="utf-8").write(t.replace(old, f"select a.{sys.argv[3]} >= to_timestamp("))
PY
  if python3 -I scen20stocks.py --db mc20s --sql "$WORK/stocks-v20-$col.min.sql" > "$WORK/stocks-$col.out"; then tail -1 "$WORK/stocks-$col.out"; echo "the teeth gave no failure"; exit 1; fi
  echo "   $col: $(grep -c '^FAIL' "$WORK/stocks-$col.out") scenario(s) fail: $(grep '^FAIL' "$WORK/stocks-$col.out" | cut -c6-60 | tr '\n' '|')"
done
echo "-- the teeth: stocks-v20 with the switch at 03:41:30 UTC (1796960490000) instead of 03:50:00 must fail t12 (a v52 row claimed at 03:41:38)"
python3 -I - ../stocks-v20.min.sql "$WORK/stocks-v20-sw4130.min.sql" <<'PY'
import sys
t = open(sys.argv[1], encoding="utf-8").read()
old = "sw as (select 1796961000000::bigint as sw_ms),"
assert t.count(old) == 1
open(sys.argv[2], "w", encoding="utf-8").write(t.replace(old, "sw as (select 1796960490000::bigint as sw_ms),"))
PY
if python3 -I scen20stocks.py --db mc20s --sql "$WORK/stocks-v20-sw4130.min.sql" > "$WORK/stocks-sw4130.out"; then tail -1 "$WORK/stocks-sw4130.out"; echo "the teeth gave no failure"; exit 1; fi
grep -q '^FAIL t12 ' "$WORK/stocks-sw4130.out" || { echo "t12 did not fail with the switch at 03:41:30"; exit 1; }
echo "   03:41:30: $(grep -c '^FAIL' "$WORK/stocks-sw4130.out") scenario(s) fail, t12 among them: $(grep '^FAIL t12 ' "$WORK/stocks-sw4130.out" | cut -c1-160)"
echo "work files: $WORK"
