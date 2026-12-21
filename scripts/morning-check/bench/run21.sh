#!/usr/bin/env bash
# The local test bench of the morning check v21 (README.md v21.3): signal-alerts v55 judges the MACD fade WHILE the bar forms (the touch rule) on the five pairs'
# and gold's 1-hour charts and every share's, from the bars that open at or after the switch, 2026-12-20 21:00 UTC (Sunday, key 20261221, the start of the week;
# v55 released over the weekend before it). pairs1h-v21 and gold1h-v21 are compared with production's own code (sim21.ts plays v55's touch rule minute by minute
# on made-up data, gen21.py and gen_gold21.py with their planted bars) on every GMO day key from 20261221 to 20270226 (check21.py), per seed:
#   the statements' structure (structure21.py: no database; with src/mk21.py's refusals of GOLD_STATE_FIRST) and the prompt (prompt21.py: routine/prompt-v21.txt
#     byte for byte what src/mkprompt21.py makes from prompt-v20 with the constants as built, mkprompt21.py's refusal of a planned GOLD_STATE_FIRST where there is
#     no plan, and the Routine's step 1 and step 2 (1) taken out of prompt-v21: keys up to 20261220 as prompt-v20, Tuesday 2026-12-22 reading key 20261221 with
#     the v21 set and its 先週金曜, key 20261218, with the v20 set)
#   per seed: the data (made-up prices) -> sim21.ts (V55_FIRST and GOLD_STATE_FIRST as built in src/build21.sh) -> check21.py, pairs1h-v21 and gold1h-v21, every
#     key; key 20261221 (the first v21 day: the pairs' week-open bar Sunday 22:00 UTC after Friday's bars, gold's Sunday 21:00 and 22:00 UTC bars caught up only,
#     gold's 23:00 bar the first judged while it forms) shown
#   first seed: rows changed on purpose (scen21.py: the rows' windows, prices, sources, sides, both bars, the minutes deleted, the last minute and the minutes
#     apart (E4) with their teeth, Saturday's stored row and the phantom bar (E3) with its teeth; gold's Sunday bars (s17) and the pairs' week-open bar (s18) on the
#     rows of the planned release, V55_FIRST 2026-12-19 01:30 UTC, since v55 was released after the switch, README.md v21.11); the
#     teeth (teeth21.py: changed copies of the statements must give differences, the copies with another V55_FIRST or GOLD_STATE_FIRST in syms than
#     build21.sh's in RUN; pairs1h-v18, gold30-v20 and gold1h-v17, the statements sent before, on v55's rows); the Tuesday 先週金曜 read of key 20261218 (a v54 day): sim11.ts plays v54's close rule (the v15 id) on the same pairs data, pairs1h-v18 must give
#     DIFFS 0 on v54's last week, keys 20261214 to 20261218 (check11.py), and pairs1h-v21 would read every touch there before_go_live and every v15 row as
#     another id's (so step 2 sends the v20 set for them)
#   first two seeds: the release's first minute (E1, E2): sim21.ts and the statements with V55_FIRST before the switch (2026-12-18 21:00, the bound; 12/19 01:30,
#     the plan; 12/20 21:00 and 22:00) and slipped past it (12/20 22:24, 22:29, 22:30, 23:05, 23:06, 23:24, 23:30 and 12/21 01:24 UTC) on key 20261221 (gold's
#     first in-bar minute GOLD_STATE_FIRST the plan's from each; for 23:30, where src/mk21.py has no plan, 00:01, standing for a read value: the stored row not
#     refreshed after 23:00), 23:35 with GOLD_STATE_FIRST 23:41 (a read value: the fallback at minute 41 from a row the live chart refreshed, EARLIER than the
#     next hour), and gold's first in-bar minute apart from it (E5: 23:11, a state made 10 minutes late; 23:41, the fallback at minute 41; 12/21 00:00), and the
#     bounds' teeth
#   the shares (scen21stocks.py, its own database mc21s)
#   per seed, the SWITCH DAY (README.md v21.11; switch21.py, database mc21x): v55 was released late (v54's last answer 2026-12-21 12:08 UTC, v55's first 12:09,
#     src/build21.sh's V55_FIRST and GOLD_STATE_FIRST), so key 20261221 is read by prompt-v20's set (v54's part) and v21's (v55's part), six statements: v54's
#     close rule played on the same pairs data by sim11.ts (the 1-hour v15 id) and on gold's 30-minute row by sim12.ts (gen_gold12.py ... 30 with the Sunday
#     21:00 and 21:30 bars added and the 21:00, 11:30 and 15:00 bars planted, switch21.py plant30), each kept only where v54 wrote it before 12:09, v55's rows
#     from sim21.ts as above (gen21.py's plants at the pairs' boundary, EUR/USD's 11:00 and EUR/JPY's 12:00 bars, README.md v21.12), the shares' rows made up
#     (v9 on Tokyo's bars, v10 on New York's); every outcome of the six statements checked against prompt-v21's switch-day reading (the lines after v54
#     stopped `missing`, the reading's arithmetic of the real 足りない, the boundary bars, the cross counts equal to the other statement's mail_rows,
#     before_v55 on the bars v54 judged, gold's Sunday 21:00 to 21:30 judged by no version, the stopped '30min' row STALE_ROW), and on the first seed its
#     teeth (rows added, moved or deleted, a changed copy of pairs1h-v18, the boundary read an hour off: each must make the named check fail)
# Needs python3, deno and a scratch PostgreSQL (16 or later) whose user may create databases: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".
# IT DROPS AND CREATES THE DATABASES mc21p, mc21g, mc21s, mc21v AND mc21x THERE (the tables of schema-v11.sql). Nothing here touches the project's database.
#   bash run21.sh [SEED ...]        (default: 7 5 3 1)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${MC_PSQL:-psql -h 127.0.0.1 -p 54361 -U postgres}
export MC_PSQL="$PSQL"
DENO=${MC_DENO:-deno}
WORK=${MC_WORK:-$(mktemp -d)}
rm -f "$WORK/teeth.fail" "$WORK/e5.teeth"
V55=$(sed -n 's/^V55_FIRST=\([0-9]\{13\}\) .*/\1/p' ../src/build21.sh)
GST=$(sed -n 's/^GOLD_STATE_FIRST=\([0-9]\{13\}\) .*/\1/p' ../src/build21.sh)
K21=1797800400000  # key 20261221's START_MS: the switch, 2026-12-20 21:00 UTC
echo "== the statements' structure (V55_FIRST as built: $V55; GOLD_STATE_FIRST: $GST)"
python3 -I structure21.py
echo "== the Routine's step 1 and step 2 (1), taken out of routine/prompt-v21.txt"
python3 -I prompt21.py
newdb() { $PSQL -q -c "drop database if exists $1" -c "create database $1" 2>&1 | grep -v NOTICE || true; $PSQL -d "$1" -q -v ON_ERROR_STOP=1 -f schema-v11.sql 2>&1 | grep -v 'drop cascades' || true; }
for db in mc21p mc21g mc21s mc21v mc21x; do newdb $db; done
set -- ${@:-7 5 3 1}
first=$1
second=${2:-$1}
fail=0
hm() { date -u -d @$(($1 / 1000)) +%m-%d\ %H:%M; }
for seed in "$@"; do
  S=$WORK/s$seed
  mkdir -p "$S/p" "$S/g"
  echo "== seed $seed: the data (planted bars) and production's code (sim21.ts, V55_FIRST $(hm $V55), GOLD_STATE_FIRST $(hm $GST))"
  python3 -I gen21.py "$seed" "$S/p" --plant > /dev/null
  python3 -I gen_gold21.py "$seed" "$S/g" --plant > /dev/null
  MC_SEED=$seed $DENO run -A sim21.ts "$S/p" "$V55" "$GST"
  MC_SEED=$seed $DENO run -A sim21.ts "$S/g" "$V55" "$GST"
  echo "== seed $seed: pairs1h-v21, every key 20261221 to 20270226"
  python3 -I check21.py "$S/p" --kind pairs --db mc21p --load --saturdays || fail=1
  echo "== seed $seed: gold1h-v21, every key 20261221 to 20270226"
  python3 -I check21.py "$S/g" --kind gold --db mc21g --load --saturdays || fail=1
  echo "== seed $seed: key 20261221 (the first v21 day)"
  python3 -I check21.py "$S/p" --kind pairs --db mc21p --from 20261221 --to 20261221 --quiet | tail -n +2 || fail=1
  python3 -I check21.py "$S/g" --kind gold --db mc21g --from 20261221 --to 20261221 --quiet | tail -n +2 || fail=1
  echo "== seed $seed: the switch day, key 20261221 (v54 to $(hm $((V55 - 60000))), v55 from $(hm $V55)): the six statements (switch21.py, database mc21x)"
  SW=$S/sw
  mkdir -p "$SW/v54p" "$SW/m30"
  cp "$S/p/bars.json" "$S/p/files.tsv" "$SW/v54p/"
  MC_RULE=macdx_12_26_9_w600_1h_fade100of120_in_v15 $DENO run -A sim11.ts "$SW/v54p" > "$SW/v54p/sim.log"
  python3 -I gen_gold12.py "$seed" "$SW/m30" 30 > /dev/null
  python3 -I mkend20.py addbar "$SW/m30" --step 1800000 --open 1797802200000 > /dev/null
  python3 -I mkend20.py addbar "$SW/m30" --step 1800000 --open 1797800400000 > /dev/null  # Sunday 21:00 UTC: plant30 moves its close (README.md v21.12)
  python3 -I switch21.py plant30 "$SW/m30" > /dev/null
  MC_TF=30min $DENO run -A sim12.ts "$SW/m30" 1796994000000 1796994000000 > "$SW/m30/sim.log"
  python3 -I switch21.py check "$WORK" "$seed" --db mc21x $([ "$seed" = "$first" ] && echo --teeth) || fail=1
  if [ "$seed" = "$first" ]; then
    echo "== seed $seed: rows changed on purpose (scen21.py, keys 20261221 to 20270103, on the rows as built; E3, E4; s17 and s18 below, on the planned release's rows)"
    python3 -I scen21.py "$S/p" "$S/g" --skip s17,s18 || fail=1
    echo "== seed $seed: the teeth: changed copies of the statements (keys 20261221 to 20270101; each must give differences)"
    python3 -I teeth21.py variants "$WORK/teeth" | while read -r name kind f; do
      case $name in v55_*) continue ;; esac
      d=$S/p; db=mc21p; [ "$kind" = gold ] && { d=$S/g; db=mc21g; }
      if python3 -I check21.py "$d" --kind "$kind" --db "$db" --from 20261221 --to 20270101 --quiet --sql "$f" > "$WORK/teeth/$kind-$name.out"; then
        echo "   FAIL teeth $kind $name: no difference"; echo 1 > "$WORK/teeth.fail"
      else
        # check21.py's RUN check (v55_first_utc, gold_state_first_utc as built): the run_* copies must differ there, not only in their lines
        case $name in run_*) grep -q 'RUN v55_first_utc\|RUN gold_state_first_utc' "$WORK/teeth/$kind-$name.out" || { echo "   FAIL teeth $kind $name: no RUN difference"; echo 1 > "$WORK/teeth.fail"; } ;; esac
        echo "   pass teeth $kind $name: $(grep -o 'DIFFS [0-9]*' "$WORK/teeth/$kind-$name.out")$(grep -m1 -o 'RUN [a-z0-9_]*utc [^ ]* [^ ]* want [^ ]* [^ ]*' "$WORK/teeth/$kind-$name.out" | sed 's/^/ (/; s/$/)/')"
      fi
    done
    [ -f "$WORK/teeth.fail" ] && fail=1
    echo "== seed $seed: the teeth: the statements sent before, on v55's rows"
    python3 -I teeth21.py old mc21p mc21g || fail=1
    echo "== seed $seed: Tuesday 2026-12-22's 先週金曜, key 20261218, and v54's last week (keys 20261214 to 20261218, v54's close rule, the v20 set): sim11.ts (the v15 id) on the same pairs data, pairs1h-v18"
    V=$S/v20
    mkdir -p "$V"
    cp "$S/p/bars.json" "$S/p/files.tsv" "$V/"
    MC_RULE=macdx_12_26_9_w600_1h_fade100of120_in_v15 $DENO run -A sim11.ts "$V" > "$V/sim.log"
    if python3 -I check11.py "$V" --kind pairs --db mc21v --load --from 20261214 --to 20261218 --sql ../pairs1h-v18.min.sql --prod-live 1796724000000 > "$V/check.out"; then
      echo "   pairs1h-v18 on keys 20261214 to 20261218: $(grep -o 'DIFFS [0-9]*' "$V/check.out"); $(grep 'LINE\|verdicts' "$V/check.out" | head -1)"
    else
      echo "   FAIL pairs1h-v18 on keys 20261214 to 20261218:"; cat "$V/check.out"; fail=1
    fi
    python3 -I check11.py "$V" --kind pairs --db mc21v --from 20261218 --to 20261218 --sql ../pairs1h-v18.min.sql --prod-live 1796724000000 --quiet | sed 's/^/   key 20261218 alone: /' || fail=1
    python3 -I - <<'PY' || fail=1
import json, os, shlex, subprocess, sys
base = shlex.split(os.environ["MC_PSQL"]) + ["-d", "mc21v", "-q", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\x1f"]
text = open("../pairs1h-v21.min.sql", encoding="utf-8").read()
verdicts, other, v15, bad = {}, 0, 0, 0
for s in range(1797195600000, 1797627600000, 86400000):  # keys 20261214 to 20261218
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(s + 86400000))
    r = subprocess.run(base, input=t, capture_output=True, text=True, check=True)
    for rt, inst, bar, side, verdict, data in (ln.split("\x1f") for ln in r.stdout.strip().split("\n") if ln):
        j = json.loads(data)
        if rt == "LINE":
            verdicts[verdict] = verdicts.get(verdict, 0) + 1
            bad += not (verdict == "not_mailable" and "before_go_live" in (j.get("why") or ""))
        elif rt == "SUMMARY":
            other += j["guard"]["other_macdx_1h_rows"]
    q = f"select count(*) from public.signal_alerts where rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v15' and bar_time >= to_timestamp({s} / 1000.0) and bar_time < to_timestamp({s + 86400000} / 1000.0)"
    v15 += int(subprocess.run(shlex.split(os.environ["MC_PSQL"]) + ["-d", "mc21v", "-At", "-c", q], capture_output=True, text=True, check=True).stdout.strip())
ok = bad == 0 and other == v15 and v15 > 0
print(f"   pairs1h-v21 on keys 20261214 to 20261218 (not sent there: step 2 sends the v20 set): LINE {verdicts} (every touch before_go_live: {bad == 0}); "
      f"other_macdx_1h_rule_rows {other} of {v15} v15 rows: {'as expected' if ok else 'NOT as expected'}")
sys.exit(0 if ok else 1)
PY
  fi
  if [ "$seed" = "$first" ]; then
    # s17 and s18 test the switch's first bars as v55 judges them when it runs before the switch: the planned release (V55_FIRST 2026-12-19 01:30 UTC, gold's
    # first in-bar minute the plan's, 2026-12-20 23:01); v55 was released after the switch (README.md v21.11), so they run on that simulation's rows
    echo "== seed $seed: rows changed on purpose on the planned release's rows (V55_FIRST 12-19 01:30, GOLD_STATE_FIRST 12-20 23:01): s17, s18"
    for k in p g; do
      PL=$WORK/plan/s$seed-$k
      mkdir -p "$PL"
      cp "$S/$k/bars.json" "$PL/"
      MC_SEED=$seed $DENO run -A sim21.ts "$PL" 1797643800000 1797807660000 > "$PL/sim.log"
    done
    python3 -I check21.py "$WORK/plan/s$seed-p" --kind pairs --db mc21p --rows-only --v55 1797643800000 --from 20261221 --to 20261221 --quiet | sed -n '1s/^/   /p' || fail=1
    python3 -I check21.py "$WORK/plan/s$seed-g" --kind gold --db mc21g --rows-only --v55 1797643800000 --gst 1797807660000 --from 20261221 --to 20261221 --quiet | sed -n '1s/^/   /p' || fail=1
    python3 -I scen21.py "$WORK/plan/s$seed-p" "$WORK/plan/s$seed-g" --only s17,s18 --v55 1797643800000 --gst 1797807660000 || fail=1
  fi
  if [ "$seed" = "$first" ] || [ "$seed" = "$second" ]; then
    echo "== seed $seed: v55's first minute (E1, E2) and gold's first in-bar minute (E5), key 20261221"
    # V55_FIRST, or V55_FIRST:GOLD_STATE_FIRST (gold only; without it the plan's minute worked out from V55_FIRST, in sim21.ts and check21.py alike: for 23:30,
    # where mk21.py has no plan and takes only a read value, 00:01, the minute of a stored row not refreshed after 23:00)
    for vg in 1797627600000 1797643800000 1797800400000 1797804000000 1797805440000 1797805740000 1797805800000 1797807900000 1797807960000 1797809040000 \
              1797809400000 1797816240000 1797809700000:1797810060000 1797643800000:1797808260000 1797643800000:1797810060000 1797643800000:1797811200000; do
      v=${vg%%:*}; g=${vg#*:}; [ "$g" = "$vg" ] && g=
      at="$(hm "$v")${g:+, GOLD_STATE_FIRST $(hm "$g")}"
      kinds="pairs gold"; [ -n "$g" ] && kinds=gold
      for kind in $kinds; do
        k=p; db=mc21p; [ "$kind" = gold ] && { k=g; db=mc21g; }
        E=$WORK/edge/s$seed-$k-${vg/:/-}
        mkdir -p "$E"
        cp "$S/$k/bars.json" "$E/"
        MC_SEED=$seed $DENO run -A sim21.ts "$E" "$v" $g > "$E/sim.log"
        if python3 -I check21.py "$E" --kind $kind --db $db --rows-only --v55 "$v" ${g:+--gst "$g"} --from 20261221 --to 20261221 --quiet --dump "$E/lines.json" > "$E/check.out"; then
          echo "   V55_FIRST $at $kind: $(head -2 "$E/check.out" | grep -o 'DIFFS [0-9]*\|LINE verdicts.*' | tr '\n' ' ')"
        else
          echo "   FAIL V55_FIRST $at $kind:"; cat "$E/check.out"; fail=1
        fi
      done
    done
    python3 -I - "$WORK/edge" "$seed" <<'PY' || fail=1
import json, sys
w, seed = sys.argv[1:3]
right = {"ok": "right", "both": "right"}
ld = lambda k, v: json.load(open(f"{w}/s{seed}-{k}-{v}/lines.json"))
bad = 0
# the pairs: every V55_FIRST up to 2026-12-20 23:05 UTC gives the same bars, sides and verdict classes (ok and both read as right)
pv = ("1797627600000", "1797643800000", "1797800400000", "1797804000000", "1797805440000", "1797807900000")
sets = {v: sorted((x[1], x[2], x[3], right.get(x[4], x[4])) for x in ld("p", v)) for v in pv}
same = all(x == sets[pv[0]] for x in sets.values())
bad += not same
print(f"   the pairs' lines of key 20261221 with V55_FIRST 12/18 21:00, 12/19 01:30, 12/20 21:00, 22:00, 22:24 and 23:05: {'the same' if same else 'NOT the same'} ({len(sets[pv[0]])} lines)")
w22 = {v: [x[3] + " " + x[4] for x in ld("p", v) if x[2] == "2026-12-20 22:00"] for v in ("1797807900000", "1797807960000")}
print(f"   the pairs' week-open bar (12/20 22:00) with V55_FIRST 23:05: {w22['1797807900000']}; 23:06: {w22['1797807960000']}")
bad += not (w22["1797807960000"] and all(x.endswith("not_mailable") for x in w22["1797807960000"]))
# gold: up to 2026-12-20 22:00 UTC the same lines; the Sunday 21:00 bar by the catch-up's bound; the 23:00 bar by GOLD_STATE_FIRST
gv = ("1797627600000", "1797643800000", "1797800400000", "1797804000000")
gs = {v: sorted((x[1], x[2], x[3], x[4]) for x in ld("g", v)) for v in gv}
gsame = all(x == gs[gv[0]] for x in gs.values())
bad += not gsame
print(f"   gold's lines of key 20261221 with V55_FIRST 12/18 21:00, 12/19 01:30, 12/20 21:00 and 22:00: {'the same' if gsame else 'NOT the same'} ({len(gs[gv[0]])} lines)")
for bar in ("2026-12-20 21:00", "2026-12-20 22:00", "2026-12-20 23:00"):
    by = {v: [x[3] + " " + x[4] for x in ld("g", v) if x[2] == bar]
          for v in ("1797643800000", "1797805740000", "1797805800000", "1797807900000", "1797809040000", "1797809400000", "1797816240000",
                    "1797809700000-1797810060000", "1797643800000-1797808260000", "1797643800000-1797810060000", "1797643800000-1797811200000")}
    print(f"   gold's bar opened {bar} by V55_FIRST(-GOLD_STATE_FIRST): " + "; ".join(f"{v}: {l or 'no line'}" for v, l in by.items()))
sys.exit(1 if bad else 0)
PY
    echo "   the bounds' teeth (each must give a difference):"
    for t in "pairs v55_pairs_catch_up_le 1797807960000" "gold v55_gold_state_le 1797643800000:1797811200000" "gold v55_gold_state_30 1797643800000:1797810060000" \
             "gold v55_gold_twelve_le 1797805800000"; do
      read -r tk tn tvg <<< "$t"
      tv=${tvg%%:*}; tg=${tvg#*:}; [ "$tg" = "$tvg" ] && tg=
      at="$(hm "$tv")${tg:+, GOLD_STATE_FIRST $(hm "$tg")}"
      k=p; db=mc21p; [ "$tk" = gold ] && { k=g; db=mc21g; }
      if python3 -I check21.py "$WORK/edge/s$seed-$k-${tvg/:/-}" --kind "$tk" --db $db --rows-only --v55 "$tv" ${tg:+--gst "$tg"} --from 20261221 --to 20261221 --quiet --sql "$WORK/teeth/$tk-$tn.min.sql" > "$WORK/edge/teeth-$seed-$tn.out"; then
        echo "   FAIL teeth $tn at $at: no difference"; fail=1
      else
        echo "   pass teeth $tn at $at: $(grep -o 'DIFFS [0-9]*' "$WORK/edge/teeth-$seed-$tn.out")"
      fi
    done
    # E5's tooth: the statement run with gold's first in-bar minute taken as the plan's (23:01) on the rows of a state made at 23:11 (the planted bar opened 23:00
    # reaching both sides, the top in minute 3 and the bottom in minute 10: both with a state from 23:11, a SELL mailed alone with one from 23:01: missing)
    if python3 -I check21.py "$WORK/edge/s$seed-g-1797643800000-1797808260000" --kind gold --db mc21g --rows-only --v55 1797643800000 --gst 1797807660000 --from 20261221 --to 20261221 --quiet > "$WORK/edge/teeth-$seed-state_is_planned.out"; then
      echo "   (teeth gold_state_is_planned, the rows of a state from 23:11 read with 23:01: no difference on seed $seed)"
    else
      echo "   pass teeth gold_state_is_planned, the rows of a state from 23:11 read with 23:01: $(grep -o 'DIFFS [0-9]*' "$WORK/edge/teeth-$seed-state_is_planned.out") (seed $seed)"
      echo "$seed" >> "$WORK/e5.teeth"
    fi
  fi
done
if [ -f "$WORK/e5.teeth" ]; then echo "== E5's tooth gold_state_is_planned differs on seed(s) $(tr '\n' ' ' < "$WORK/e5.teeth")"; else echo "== FAIL: E5's tooth gold_state_is_planned gave no difference on any seed"; fail=1; fi
echo "== the shares (scen21stocks.py)"
python3 -I scen21stocks.py || fail=1
echo "== run21.sh: $([ $fail = 0 ] && echo 'all passed' || echo 'SOMETHING FAILED') (work folder $WORK)"
exit $fail
