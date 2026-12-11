#!/usr/bin/env bash
# Builds the four v20 statements in the folder above (../README.md v20). Run it after build.sh: it reads gold1h-v17, gold15-v19, gold30-v15 and stocks-v16
# (.sql and .min.sql, as build.sh wrote them) and writes gold1h-v20, gold15-v20, gold30-v20 and stocks-v20 (.sql and .min.sql). It changes no other file.
#   bash build.sh && bash build20.sh
# ---- v20 (signal-alerts v53 and v54, both 2026-12-11, the owner: 「金の15分足取り消して、あとすべての判断1時間足にして。」 (v53) and 「やっぱり金は30分足で判断して」
#      (v54), not measured first; see ../README.md v20): v53 (first answer 03:42:00 UTC; v52 last 03:41:00) stopped gold's 15-minute MACD fade and judges every share
#      on its 1-hour chart; v54 (first answer 13:22:00 UTC; v53 last 13:21:00) judges gold on its 30-minute chart only, and gold's 1-hour fade stopped. Four statements
#      by mk20.py, each from the one sent before it, each change counted on the code lines (no marker left but START_MS and END_MS):
#      gold1h-v20 from gold1h-v17 and gold15-v20 from gold15-v19, for key 20261211 only: chart_end_ms (G1H_END, G15_END), the bars that close after it not_mailable
#      after_end, the judgeable bars (and so the STALE_ROW guard) up to it; gold1h-v20 leaves gold's '30min' v15 rows out of its other rows.
#      gold30-v20 from gold30-v15 (from key 20261211): live_ms G30_LIVE20, end_1h_ms G1H_END, gold's '1h' v15 rows not other rows.
#      stocks-v20 from stocks-v16 (from key 20261211): each row's chart, id and longest bar by its created_at against STOCK_SW (before: the map; from it: '1h').
#      The constants (README.md v20.1 says where each was read): ----
set -euo pipefail
cd "$(dirname "$0")"
O=..
G1H_END=1796994000000     # the close of the last 1-hour bar v53 judged for gold (opened 2026-12-11 12:00 UTC, closed 13:00)
G15_END=1796959800000     # the close of the last 15-minute bar v52 judged for gold (opened 2026-12-11 03:15 UTC, closed 03:30)
G30_LIVE20=1796994000000  # the open of the first 30-minute bar v54 judged for gold (2026-12-11 13:00 UTC, judged 13:31 to 13:48)
STOCK_SW=1796961000000    # 2026-12-11 03:50:00 UTC: 9 minutes after v52's last answer (03:41:00; its 03:41 stocks run could still write a row after
                          # 03:41:30, about 03:41:35 to 03:41:40 by estimate, not measured: reads are started until 29 s after the run's start, none goes
                          # past 30 s, and the run itself may start late) and before v53's first possible share row (04:00: after
                          # Tokyo's 11:30 close no share is due on 1h until 13:00 JST, and New York is closed)
for ext in sql min.sql; do
  python3 -I mk20.py gold1h $O/gold1h-v17.$ext $O/gold1h-v20.$ext END=$G1H_END
  python3 -I mk20.py gold15 $O/gold15-v19.$ext $O/gold15-v20.$ext END=$G15_END
  python3 -I mk20.py gold30 $O/gold30-v15.$ext $O/gold30-v20.$ext LIVE=$G30_LIVE20 END_1H=$G1H_END
  python3 -I mk20.py stocks $O/stocks-v16.$ext $O/stocks-v20.$ext SW=$STOCK_SW
done
