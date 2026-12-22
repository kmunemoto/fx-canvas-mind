#!/usr/bin/env bash
# Builds stocks-v22 (.sql and .min.sql) in the folder above (../README.md v22). It reads parts of this folder only and changes no other file.
#   bash build22.sh
# ---- v22 (2026-12-22, the owner's 「よいです」 that day): the shares' statement of v21 with its rows taken bar by bar (the open of the bar a row's bar_time falls in), after
#      the morning check of key 20261221 found AMZN's bar of 2026-12-21 14:30 UTC mailed twice under two bar_times and stocks-v21 calling both rows ok. The pairs' and
#      gold's statements stay v21's (src/build21.sh). The rule's id and the switch are v21's.
set -euo pipefail
cd "$(dirname "$0")"
O=${MC22_OUT:-..}
A="python3 -I assemble.py"
FROM=1797800400000        # TOUCH_FROM_MS, as src/build21.sh: 2026-12-20 21:00 UTC, the start of GMO day key 20261221
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
$A $T/s.sql     header-stocks-v22.part stocks-v22.part --sub SQLNAME=stocks.sql --sub TOUCH_FROM_MS=$FROM > /dev/null
$A $T/s.min.sql                        stocks-v22.part --sub SQLNAME=stocks.sql --sub TOUCH_FROM_MS=$FROM --strip > /dev/null
for ext in sql min.sql; do python3 -I mk22.py $T/s.$ext $O/stocks-v22.$ext $FROM; done
