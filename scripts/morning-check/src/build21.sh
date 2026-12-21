#!/usr/bin/env bash
# Builds the three v21 statements in the folder above (../README.md v21): pairs1h-v21, gold1h-v21 and stocks-v21 (.sql and .min.sql). It reads parts of this folder
# only (not build.sh's outputs) and changes no other file.
#   bash build21.sh
# ---- v21 (signal-alerts v55, the owner on 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」 and
#      「金は1時間足で判断して」, both implemented without measuring first; see ../README.md v21): the MACD fade judged WHILE the bar forms (the touch rule) on the
#      five pairs' and gold's 1-hour charts (macdx_12_26_9_w600_1h_fade100of120_in_v16) and every share's (stockmacd_12_26_9_w600_1h_fade100of120_in_v10), from the
#      bars that open at or after FADE_TOUCH_FROM_MS (2026-12-20 21:00 UTC, Sunday, 2026-12-21 6:00 JST: GMO day key 20261221, the start of the week. The release
#      missed the first switch, 2026-12-17 21:00 UTC; the owner chose the week's start on 2026-12-18, v55 to be released over the weekend, before the switch).
#      pairs1h-v21 and gold1h-v21 are assembled from parts (assemble.py), the engine and the guards reused, with mk21.py's counted edits of front-pairs-v9 (P1-P5)
#      and guard-gold (G1-G5); stocks-v21 from its own part. mk21.py also counts what must stay and what must be gone, the markers (START_MS and END_MS only),
#      ASCII, the Routine's own check of step 2 (1) on the .min.sql, and refuses a V55_FIRST that is not a whole minute from 2026-12-18 21:00 UTC (the markets shut
#      after v54's last trading day) to the end of key 20261221, and a GOLD_STATE_FIRST that is not a whole minute from the later of V55_FIRST and 2026-12-20 23:00
#      UTC (gold's first bar of trading after the switch) to the end of key 20261222 (and, while GOLD_STATE_READ is 0, not the plan's minute worked out from
#      V55_FIRST, or any value at all when that later minute is at minute 30 to 51 of an hour, where there is no plan: see GOLD_STATE_FIRST below).
#      The constants (each written here once; README.md v21.1 says where each was read): ----
set -euo pipefail
cd "$(dirname "$0")"
O=..
A="python3 -I assemble.py"
FROM=1797800400000        # TOUCH_FROM_MS = FADE_TOUCH_FROM_MS (_shared/macd-fade-touch.ts): 2026-12-20 21:00 UTC (Sunday), the start of GMO day key 20261221
V55_FIRST=1797854940000   # v55's first answer, a whole minute: READ from production by the main session on 2026-12-21: 2026-12-21 12:09:00 UTC (Monday, key
                          # 20261221: the release slipped past the switch; the deploy CI deployed signal-alerts at 12:08:41 UTC; in net._http_response v54's last
                          # answer is 12:08:00 UTC and v55's first 12:09:00 UTC). It was planned for 2026-12-19 01:30 UTC (Saturday, before the switch); every
                          # value up to 2026-12-20 22:00 UTC would have given the same verdicts. A release that slipped past the switch changes them: a bar whose
                          # last read (the pairs: the minute-5 read after its close; gold: its close + 30 minutes) came before v55's first answer is not_mailable
                          # before_v55 (here the pairs' bars opened up to 2026-12-21 11:00 UTC and gold's 1-hour bars opened up to 10:00 UTC: v54 judged them by its
                          # close rule, and key 20261221 is a switch day read by prompt-v20's set too, README.md v21.11), and the bar running then is marked
                          # v55_began_in_bar (the bar opened 12:00 UTC). mk21.py takes a whole minute from 2026-12-18 21:00 UTC to the end of key 20261221.
GOLD_STATE_FIRST=1797854940000  # the minute gold's minute check first judged a bar (state hit or miss), a whole minute: READ from production by the main session on
                          # 2026-12-21: 2026-12-21 12:09:00 UTC (GOLD_STATE_READ=1), the run's clock of the first mode "indicators" record whose reads hold
                          # { pair XAU/USD, interval 1h, touch true, state hit or miss }, of the bar opened 2026-12-21 12:00 UTC (state_from read: v55's first
                          # minute is minute 9 of that hour, inside the Twelve Data loop's window). Gold's bars that ended before it are not judged in-bar
                          # (before_v55); the bar opened 11:00 UTC is still caught up on Twelve Data's stored bar from 12:09 to 12:30 (its close + 30 minutes).
                          # The plan (GOLD_STATE_READ=0) is mk21.py's gold_state_planned from V55_FIRST: from the later of v55's first minute and 2026-12-20 23:00
                          # UTC (gold's first bar of trading after the switch: no gold minute is recorded while gold is shut), that minute when it is minute 1 to 29
                          # of the hour, minute 1 when it is minute 0, minute 1 of the next hour when it is minute 52 to 59; for minute 30 to 51 there is NO PLAN
                          # (index.ts fadeStateMade can make the state at the next of minutes 31, 41, 51 from the stored live_chart_fallback XAU/USD '1h' row,
                          # or at minute 1 of the next hour) and mk21.py refuses GOLD_STATE_READ 0 there. Once read (GOLD_STATE_READ=1) mk21.py takes any whole
                          # minute from the later of V55_FIRST and 2026-12-20 23:00 UTC to the end of key 20261222. It changes the verdicts of the bar it falls in
                          # (judged in-bar from it) and of the bars that ended before it (not judged in-bar).
GOLD_STATE_READ=1         # 1 once GOLD_STATE_FIRST was read from production (read on 2026-12-21) (then any whole minute from the later of V55_FIRST and 2026-12-20 23:00 UTC to the end
                          # of key 20261222 is taken)
RUN_PAIRS="RUN_EXTRA='inbar_source', 'GMO 1-hour files (BID/ASK mid)', 'catch_up_source', 'GMO 1-hour files',"
RUN_GOLD="RUN_EXTRA='inbar_source', 'gold_tick_bars (Swissquote mids)', 'catch_up_source', 'live_chart_fallback XAU/USD 1h (Twelve Data)', 'gold_state_first_utc', (select to_char(to_timestamp(min(gst_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),"
P_PARTS="head.part syms-pairs1h-v21.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part touch-v21.part ex-pairs-v21.part mails-pairs-v21.part back1b-v21.part guard-pairs.part dayend-pairs-v4.part back2-v21.part"
G_PARTS="head.part syms-gold1h-v21.part front-gold-v21.part engine-head-v4.part engine-closes.part engine-rec-v4.part touch-v21.part ex-gold-v21.part mails-gold1h-v21.part back1b-v21.part guard-gold.part dayend-gold-v4.part back2-v21.part"
SUB="--sub TOUCH_FROM_MS=$FROM --sub V55_FIRST_MS=$V55_FIRST --sub GOLD_STATE_FIRST_MS=$GOLD_STATE_FIRST"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
$A $T/p.sql     header-pairs1h-v21.part $P_PARTS --sub SQLNAME=pairs1h.sql $SUB --sub "$RUN_PAIRS" > /dev/null
$A $T/p.min.sql                         $P_PARTS --sub SQLNAME=pairs1h.sql $SUB --sub "$RUN_PAIRS" --strip > /dev/null
$A $T/g.sql     header-gold1h-v21.part  $G_PARTS --sub SQLNAME=gold1h.sql  $SUB --sub "$RUN_GOLD" > /dev/null
$A $T/g.min.sql                         $G_PARTS --sub SQLNAME=gold1h.sql  $SUB --sub "$RUN_GOLD" --strip > /dev/null
$A $T/s.sql     header-stocks-v21.part stocks-v21.part --sub SQLNAME=stocks.sql $SUB > /dev/null
$A $T/s.min.sql                        stocks-v21.part --sub SQLNAME=stocks.sql $SUB --strip > /dev/null
for ext in sql min.sql; do
  python3 -I mk21.py pairs  $T/p.$ext $O/pairs1h-v21.$ext $FROM $V55_FIRST $GOLD_STATE_FIRST $GOLD_STATE_READ
  python3 -I mk21.py gold   $T/g.$ext $O/gold1h-v21.$ext  $FROM $V55_FIRST $GOLD_STATE_FIRST $GOLD_STATE_READ
  python3 -I mk21.py stocks $T/s.$ext $O/stocks-v21.$ext  $FROM $V55_FIRST $GOLD_STATE_FIRST $GOLD_STATE_READ
done
