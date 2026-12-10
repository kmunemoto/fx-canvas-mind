#!/usr/bin/env bash
# The local test bench of the morning check v19 (README.md v19): signal-alerts v52 (the owner 2026-12-10: 「金の命令の判断15分足も追加して」) judges gold's MACD fade on
# its 15-minute chart beside its 1-hour chart, at v49's 100%, under the '15min' v15 id. gold15-v19 (gold-v12's statement made v52's by src/mkgold15.py) is compared
# with production's own code as gold30-v14 / gold30-v15 were (README.md v15.3, v16.3):
#   the statement's structure (structure19.py: no database)
#   gen_gold19.py's 15-minute gold row (gen_gold12.py's walk from 2026-10-18, so 59 GMO day keys hold the switch of v52) -> sim12.ts (MC_TF 15min: the id from
#   macdhRuleId("15min"), the entry from fadeCloseEntryAt at FADE_SHARE 1, the reads where twelveCloseDue("15min") gives the close, minutes 1 to 14; gold's go-live
#   G15_LIVE) -> check12.py --kind gold with --sql ../gold15-v19.min.sql and --live-gold / --end-gold both G15_LIVE (the statement's own constants: end_1h_ms =
#   live_ms, so the switch's fields are 0 on every day)
#   the teeth, on the first seed's 100% rows: gold-v12 (96%, v12's id) and gold15-v19 with only the share put back to 0.96 must give differences
#   rows changed on purpose, on the first seed (scen19.py): gold's '1h' v15 rows and '30min' rows leave every answer as it was; without mkgold15.py's two changes of
#   the other rows they would not; a '1h' row of v11's id and a '15min' row of v12's id show
#   the go-live edge (seed 7 whatever the seeds given): the go-live moved onto the bar opened 2026-12-10 10:45 UTC and onto the next one, with the two off-by-one
#   changes of the comparison as its teeth
# Needs python3, deno and a scratch PostgreSQL (16 or later) whose user may create databases: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".
# IT DROPS AND CREATES THE DATABASE mc19g THERE (the tables of schema-v11.sql). Nothing here touches the project's database.
#   bash run19.sh [SEED ...]        (default: 5 3 1 7)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
DENO=${MC_DENO:-deno}
G15_LIVE=${MC_G15_LIVE:-1796895000000}
FROM=${MC_FROM:-20261024}
WORK=${MC_WORK:-$(mktemp -d)}
echo "== the statement's structure"
python3 -I structure19.py --live "$G15_LIVE"
$PSQL -q -c "drop database if exists mc19g" -c "create database mc19g"
$PSQL -d mc19g -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true
# check12.py takes the data folder first
check() { local dir=$1; shift; python3 -I check12.py "$dir" --kind gold --db mc19g --saturdays --from "$FROM" --live-gold "$G15_LIVE" --end-gold "$G15_LIVE" "$@"; }
set -- ${@:-5 3 1 7}
first=$1
for seed in "$@"; do
  mkdir -p "$WORK/g$seed"
  echo "== seed $seed: gold on 15-minute bars (gold15-v19)"
  python3 -I gen_gold19.py "$seed" "$WORK/g$seed"
  $DENO run -A sim12.ts "$WORK/g$seed" "$G15_LIVE" "$G15_LIVE"
  python3 -I - "$WORK/g$seed/expect.json" "$G15_LIVE" <<'PY'
import json, sys
x = json.load(open(sys.argv[1])); live = int(sys.argv[2])
before = [e for e in x if e["bar"] < live]
print(f"sim: entries {len(x)}; before G15_LIVE {len(before)}, of them not_mailable before_go_live {sum(1 for e in before if e['verdict'] == 'not_mailable' and 'before_go_live' in e['why'].split(';'))}; "
      f"from G15_LIVE {len(x) - len(before)}: ok {sum(1 for e in x if e['bar'] >= live and e['verdict'] == 'ok')}, not_mailable {sum(1 for e in x if e['bar'] >= live and e['verdict'] != 'ok')}")
PY
  check "$WORK/g$seed" --load --sql ../gold15-v19.min.sql --quiet
done
echo "== the teeth (seed $first, its 100% rows)"
check "$WORK/g$first" --load --sql ../gold15-v19.min.sql --quiet > /dev/null
echo "-- gold-v12 (96%, v12's id; its go-live markers given G15_LIVE by check12.py):"
check "$WORK/g$first" --sql ../gold-v12.min.sql --quiet | grep -E '^gold: ' || true
python3 -I - ../gold15-v19.min.sql "$WORK/gold15-v19-share096.min.sql" <<'PY'
import re, sys
t = open(sys.argv[1], encoding="utf-8").read()
t2, n = re.subn(r"(?<![0-9.])1::float8", "0.96::float8", t)
assert n == 8, n
open(sys.argv[2], "w", encoding="utf-8").write(t2)
PY
echo "-- gold15-v19 with only the share put back to 0.96 (8 places):"
check "$WORK/g$first" --sql "$WORK/gold15-v19-share096.min.sql" --quiet | grep -E '^gold: ' || true
echo "== rows changed on purpose (seed $first)"
python3 -I scen19.py --db mc19g --from "$FROM" --live "$G15_LIVE"
# The go-live edge (after scen19.py, which needs seed $first's rows loaded). No seed puts an entry on the bar opened at G15_LIVE or the one before it, so the
# comparison `ot < live_ms` is tried with a go-live moved onto seed 7's entry on the bar opened 2026-12-10 10:45 UTC: LIVE 10:45 must make that entry ok and
# LIVE 11:00 must make it not_mailable before_go_live, in sim12.ts and in the statement (gold15-v19 with its two G15_LIVE constants, live_ms and end_1h_ms, set
# to LIVE). Its teeth: `<=` in place of `<` must give differences at 10:45, and the close time `ot + 900000 <` must give differences at 11:00.
echo "== the go-live edge (seed 7, its entry on the bar opened 2026-12-10 10:45 UTC; keys 20261207 to 20261212)"
EDGE_BAR=1796899500000
for live in 1796899500000 1796900400000; do
  mkdir -p "$WORK/e$live"
  python3 -I gen_gold19.py 7 "$WORK/e$live" > /dev/null
  $DENO run -A sim12.ts "$WORK/e$live" "$live" "$live" > /dev/null
  if [ "$live" = "$EDGE_BAR" ]; then mut=le; else mut=close; fi
  python3 -I - ../gold15-v19.min.sql "$WORK" "$live" "$G15_LIVE" "$WORK/e$live/expect.json" "$EDGE_BAR" "$mut" <<'PY'
import json, sys
src, work, live, g15, expect, edge, mut = sys.argv[1:8]
t = open(src, encoding="utf-8").read()
assert t.count(g15) == 2, t.count(g15)
t = t.replace(g15, live)
open(f"{work}/gold15-edge{live}.min.sql", "w", encoding="utf-8").write(t)
old = "case when j2.ot < j2.live_ms then 'before_go_live' end"
assert t.count(old) == 1, t.count(old)
new = {"le": "case when j2.ot <= j2.live_ms then 'before_go_live' end", "close": "case when j2.ot + 900000 < j2.live_ms then 'before_go_live' end"}[mut]
open(f"{work}/gold15-edge{live}-{mut}.min.sql", "w", encoding="utf-8").write(t.replace(old, new))
e = [x for x in json.load(open(expect)) if x["bar"] == int(edge)]
want = ("ok", "") if live == edge else ("not_mailable", "before_go_live")
assert len(e) == 1 and (e[0]["verdict"], e[0]["why"]) == want, e
print(f"sim: the entry on the bar opened 10:45 with LIVE {live}: {want[0]} {want[1]}".rstrip())
PY
  echo "-- gold15-v19 with LIVE $live:"
  python3 -I check12.py "$WORK/e$live" --kind gold --db mc19g --saturdays --from 20261207 --to 20261212 --live-gold "$live" --end-gold "$live" --load \
    --sql "$WORK/gold15-edge$live.min.sql" --quiet | grep -E '^gold: '
  echo "-- the teeth, the same with the comparison changed ($mut), must give differences:"
  if python3 -I check12.py "$WORK/e$live" --kind gold --db mc19g --saturdays --from 20261207 --to 20261212 --live-gold "$live" --end-gold "$live" \
    --sql "$WORK/gold15-edge$live-$mut.min.sql" --quiet > "$WORK/edge$live-$mut.out"; then
    grep -E '^gold: ' "$WORK/edge$live-$mut.out"; echo "the teeth gave no difference"; exit 1
  fi
  grep -E '^gold: ' "$WORK/edge$live-$mut.out"
done
echo "work files: $WORK"
