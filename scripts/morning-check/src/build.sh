#!/usr/bin/env bash
# Rebuilds the deliverables in the folder above from the parts in this folder:
#   v3 (frozen: the Routine uses these for the GMO days up to key 20261014): pairs.sql, gold.sql, debug-closes.sql, debug-closes-gold.sql and their .min.sql
#   v4 (rule macdx_12_26_9_w600_1h_z90of120_v4, signal-alerts v28, bars opened from 2026-10-14 21:00 to 2026-10-19 20:00 UTC): pairs-v4.sql, gold-v4.sql and their .min.sql
#   v6 (#362: rule macdx_12_26_9_w600_1h_z95of120_v6, signal-alerts v30, bars opened from 2026-10-19 21:00 to 2026-10-26 20:00 UTC): pairs-v6.sql, gold-v6.sql and their .min.sql
#   v7 (#384: rule macdx_12_26_9_w600_15min_z95of120_v7, signal-alerts v31, the 15-minute chart, GMO days from key 20261026, the switch day, see ../README.md v7.1): pairs-v7.sql, gold-v7.sql and their .min.sql
#   v8 (#386: rule macdx_12_26_9_w600_1h_z95of120_v8, signal-alerts v33, the 1-hour chart again, GMO days from key 20261030, the switch day back, see ../README.md v8.1): pairs-v8.sql, gold-v8.sql and their .min.sql
#   v9 (#397: the MACD ride, rule ids macdx_12_26_9_w600_1h_ride90to96of120_{in,at,out}_v9, signal-alerts v39, GMO days from key 20261112, the switch day, see ../README.md v9.1): pairs-v9.sql, gold-v9.sql and their .min.sql
#   v11 (the MACD fade on the 1-hour chart, rule macdx_12_26_9_w600_1h_fade96of120_in_v11 and the shares' stockmacd_12_26_9_w600_1h_fade96of120_in_v4, signal-alerts v40, see ../README.md v11): pairs-v11.sql, gold-v11.sql, stocks-v11.sql and their .min.sql
#   v12 (the MACD fade per pair's chart, signal-alerts v41, see ../README.md v12): pairs-v12.sql (USD/JPY and AUD/USD on the 15-minute chart, rule macdx_12_26_9_w600_15min_fade96of120_in_v12),
#       pairs1h-v11.sql (EUR/JPY, AUD/JPY and EUR/USD on v11's 1-hour form, rule macdx_12_26_9_w600_1h_fade96of120_in_v11), stocks-v12.sql (the shares' stockmacd_12_26_9_w600_15min_fade96of120_in_v5)
#       and their .min.sql; gold-v12.sql (gold on the 15-minute chart: never sent, kept unchanged as a record; gold stays on gold-v11)
#   v13 (the MACD fade on the 5-minute chart of the five pairs, signal-alerts v43, see ../README.md v13): pairs-v13.sql (rule macdx_12_26_9_w600_5min_fade96of120_in_v13),
#       stocks-v13.sql (each share on its own chart, signal-alerts v44: 4063.T and 7974.T on '1h' under stockmacd_12_26_9_w600_1h_fade96of120_in_v6, 7267.T and 8058.T on '5min' under ..._5min_..._in_v7, the others on '15min' under ..._15min_..._in_v5)
#       and their .min.sql; gold stays on gold-v11 (unchanged)
# The .sql files keep the comments; the .min.sql files are the same statement without comments and indentation (shorter to paste into one tool call).
# Nothing is edited by hand in the deliverables: change a part, run this, run the tests (see ../README.md).
#   bash build.sh
# The last step compares the eight v3 files with v3.md5 (they must stay byte for byte what they were when v3 went live: parts shared with v4 are head, syms-*, front-*,
# engine-closes, guard-*, and a change to one of them changes v3 as well; if that is wanted, update v3.md5 on purpose).
set -euo pipefail
cd "$(dirname "$0")"
A="python3 -I assemble.py"
O=..

# ---- v3 ----
$A $O/pairs.sql              header-pairs.part       head.part syms-pairs.part front-pairs.part engine-head.part engine-closes.part engine-rec.part back1.part guard-pairs.part back2.part --sub SQLNAME=pairs.sql
$A $O/pairs.min.sql                                  head.part syms-pairs.part front-pairs.part engine-head.part engine-closes.part engine-rec.part back1.part guard-pairs.part back2.part --sub SQLNAME=pairs.sql --strip
$A $O/gold.sql               header-gold.part        head.part syms-gold.part  front-gold.part  engine-head.part engine-closes.part engine-rec.part back1.part guard-gold.part  back2.part --sub SQLNAME=gold.sql
$A $O/gold.min.sql                                   head.part syms-gold.part  front-gold.part  engine-head.part engine-closes.part engine-rec.part back1.part guard-gold.part  back2.part --sub SQLNAME=gold.sql --strip
$A $O/debug-closes.sql       header-closes-pairs.part head.part syms-pairs.part front-pairs.part engine-head.part engine-closes.part engine-rec.part tail-closes-pairs.part
$A $O/debug-closes.min.sql                           head.part syms-pairs.part front-pairs.part engine-head.part engine-closes.part engine-rec.part tail-closes-pairs.part --strip
$A $O/debug-closes-gold.sql  header-closes-gold.part head.part syms-gold.part  front-gold.part  engine-head.part engine-closes.part engine-rec.part tail-closes-gold.part
$A $O/debug-closes-gold.min.sql                      head.part syms-gold.part  front-gold.part  engine-head.part engine-closes.part engine-rec.part tail-closes-gold.part --strip

# ---- v4 ----
$A $O/pairs-v4.sql           header-pairs-v4.part    head.part syms-pairs-v4.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v4.part guard-pairs.part dayend-pairs-v4.part back2-v4.part --sub SQLNAME=pairs.sql
$A $O/pairs-v4.min.sql                               head.part syms-pairs-v4.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v4.part guard-pairs.part dayend-pairs-v4.part back2-v4.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v4.sql            header-gold-v4.part     head.part syms-gold-v4.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v4.part guard-gold.part  dayend-gold-v4.part  back2-v4.part --sub SQLNAME=gold.sql
$A $O/gold-v4.min.sql                                head.part syms-gold-v4.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v4.part guard-gold.part  dayend-gold-v4.part  back2-v4.part --sub SQLNAME=gold.sql --strip

# ---- v6 (#362: the same rule as v4 with the band from 95%; parts shared with v4 but back1, back2, header and syms) ----
$A $O/pairs-v6.sql           header-pairs-v6.part    head.part syms-pairs-v6.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v6.part guard-pairs.part dayend-pairs-v4.part back2-v6.part --sub SQLNAME=pairs.sql
$A $O/pairs-v6.min.sql                               head.part syms-pairs-v6.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v6.part guard-pairs.part dayend-pairs-v4.part back2-v6.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v6.sql            header-gold-v6.part     head.part syms-gold-v6.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v6.part guard-gold.part  dayend-gold-v4.part  back2-v6.part --sub SQLNAME=gold.sql
$A $O/gold-v6.min.sql                                head.part syms-gold-v6.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v6.part guard-gold.part  dayend-gold-v4.part  back2-v6.part --sub SQLNAME=gold.sql --strip

# ---- v7 (#384: the v6 rule on the 15-minute chart, rule macdx_12_26_9_w600_15min_z95of120_v7, signal-alerts v31, GMO days from key 20261026; the engine parts are v4's,
#      every part that holds an interval-dependent constant has a -v7 copy: header, head, syms, front, back1, guard, dayend (pairs), back2) ----
$A $O/pairs-v7.sql           header-pairs-v7.part    head-v7.part syms-pairs-v7.part front-pairs-v7.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v7.part guard-pairs-v7.part dayend-pairs-v7.part back2-v7.part --sub SQLNAME=pairs.sql
$A $O/pairs-v7.min.sql                               head-v7.part syms-pairs-v7.part front-pairs-v7.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v7.part guard-pairs-v7.part dayend-pairs-v7.part back2-v7.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v7.sql            header-gold-v7.part     head-v7.part syms-gold-v7.part  front-gold-v7.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v7.part guard-gold-v7.part  dayend-gold-v4.part  back2-v7.part --sub SQLNAME=gold.sql
$A $O/gold-v7.min.sql                                head-v7.part syms-gold-v7.part  front-gold-v7.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v7.part guard-gold-v7.part  dayend-gold-v4.part  back2-v7.part --sub SQLNAME=gold.sql --strip

# ---- v8 (#386: the v6 rule on the 1-hour chart again, rule macdx_12_26_9_w600_1h_z95of120_v8, signal-alerts v33, GMO days from key 20261030, the switch day back,
#      see ../README.md v8.1; v6's parts but header, syms, back1 and back2) ----
$A $O/pairs-v8.sql           header-pairs-v8.part    head.part syms-pairs-v8.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v8.part guard-pairs.part dayend-pairs-v4.part back2-v8.part --sub SQLNAME=pairs.sql
$A $O/pairs-v8.min.sql                               head.part syms-pairs-v8.part front-pairs.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v8.part guard-pairs.part dayend-pairs-v4.part back2-v8.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v8.sql            header-gold-v8.part     head.part syms-gold-v8.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v8.part guard-gold.part  dayend-gold-v4.part  back2-v8.part --sub SQLNAME=gold.sql
$A $O/gold-v8.min.sql                                head.part syms-gold-v8.part  front-gold.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v8.part guard-gold.part  dayend-gold-v4.part  back2-v8.part --sub SQLNAME=gold.sql --strip

# ---- v9 (#397: the MACD ride, signal-alerts v39, rule ids macdx_12_26_9_w600_1h_ride90to96of120_{in,at,out}_v9, GMO days from key 20261112, the switch day, see ../README.md v9.1;
#      the head, the engine, the guards and the day's end are the parts v8 uses; new: header, syms, front (the pairs' high / low and the two closes), back1 and back2) ----
$A $O/pairs-v9.sql           header-pairs-v9.part    head.part syms-pairs-v9.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-pairs.part dayend-pairs-v4.part back2-v9.part run-v9.part --sub SQLNAME=pairs.sql
$A $O/pairs-v9.min.sql                               head.part syms-pairs-v9.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-pairs.part dayend-pairs-v4.part back2-v9.part run-v9.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v9.sql            header-gold-v9.part     head.part syms-gold-v9.part  front-gold-v9.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-gold.part  dayend-gold-v4.part  back2-v9.part run-v9.part --sub SQLNAME=gold.sql
$A $O/gold-v9.min.sql                                head.part syms-gold-v9.part  front-gold-v9.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-gold.part  dayend-gold-v4.part  back2-v9.part run-v9.part --sub SQLNAME=gold.sql --strip

# ---- v9, the function form (README v9.7): the same statements with the two markers as the parameters p_start / p_end and the RUN row's md5 read from pg_proc (run-v9-fn.part),
#      and the migration that installs them as mc.pairs_v9 / mc.gold_v9 (generated: never edited by hand) ----
$A $O/pairs-v9.fn.sql        head.part syms-pairs-v9.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-pairs.part dayend-pairs-v4.part back2-v9.part run-v9-fn.part --sub SQLNAME=pairs.sql --sub START_MS=p_start --sub END_MS=p_end --sub FN=mc.pairs_v9 --sub FNFILE=pairs-v9.fn.sql --strip
$A $O/gold-v9.fn.sql         head.part syms-gold-v9.part  front-gold-v9.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v9.part guard-gold.part  dayend-gold-v4.part  back2-v9.part run-v9-fn.part --sub SQLNAME=gold.sql --sub START_MS=p_start --sub END_MS=p_end --sub FN=mc.gold_v9 --sub FNFILE=gold-v9.fn.sql --strip
# The migration of the current functions. 20261112130000_morning_check_v9.sql is the first one (2026-11-12, as installed on 2026-11-13) and is kept as it was: a new version of
# the statements gets a NEW migration name here (docs/OPERATIONS.md 10). 2026-11-13: the review's fixes (docs 8.151, README v9.6).
MIG=20261113140000_morning_check_v9_fix.sql
python3 -I mkfn.py ../../../supabase/migrations/$MIG fn-header-v9.part mc.pairs_v9 $O/pairs-v9.fn.sql mc.gold_v9 $O/gold-v9.fn.sql
# and the block that builds the same functions from pieces sent one at a time (README v9.7: pieces.py, then install-v9.sql run once)
python3 -I mkinstall.py install-v9.sql install-v9.part $MIG $O/pairs-v9.fn.sql $O/gold-v9.fn.sql
# and one block that holds the two sources in full, for the SQL Editor when the pieces cannot be sent (2026-11-13: the connector answered 502)
python3 -I mkinstall.py install-v9-full.sql install-v9-full.part $MIG $O/pairs-v9.fn.sql $O/gold-v9.fn.sql

# ---- v11 (the MACD fade on the 1-hour chart, signal-alerts v40, rule macdx_12_26_9_w600_1h_fade96of120_in_v11 and the shares' stockmacd_12_26_9_w600_1h_fade96of120_in_v4,
#      research/macdfade1h-prod-spec.md 7.3, see ../README.md v11): v8's statements with the share 0.96, the new id, the pairs' price in (v9's FRONT, front-pairs-v9.part, unchanged:
#      the bid / ask closes) and two new parts (other_side, stop_or_target); v8's head, engine, guards and day's end unchanged; new: header, syms (the go-live markers
#      GO_LIVE_MS_PAIRS / GO_LIVE_MS_GOLD, set at the release), front-gold-v11 (v8's gold front and an empty paid), back1, back2; and the shares' rows (stocks-v11, no recount).
#      The go-live markers are left in the output until they are set in the syms parts (assemble.py names them as unreplaced: expected until the release). ----
$A $O/pairs-v11.sql          header-pairs-v11.part   head.part syms-pairs-v11.part front-pairs-v9.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-pairs.part dayend-pairs-v4.part back2-v11.part --sub SQLNAME=pairs.sql
$A $O/pairs-v11.min.sql                              head.part syms-pairs-v11.part front-pairs-v9.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-pairs.part dayend-pairs-v4.part back2-v11.part --sub SQLNAME=pairs.sql --strip
$A $O/gold-v11.sql           header-gold-v11.part    head.part syms-gold-v11.part  front-gold-v11.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-gold.part  dayend-gold-v4.part  back2-v11.part --sub SQLNAME=gold.sql
$A $O/gold-v11.min.sql                               head.part syms-gold-v11.part  front-gold-v11.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-gold.part  dayend-gold-v4.part  back2-v11.part --sub SQLNAME=gold.sql --strip
$A $O/stocks-v11.sql         header-stocks-v11.part  stocks-v11.part --sub SQLNAME=stocks.sql
$A $O/stocks-v11.min.sql                             stocks-v11.part --sub SQLNAME=stocks.sql --strip
# pairs1h-v11 (research/macdfade15min-prod-spec.md 7.3, see ../README.md v12.1): EUR/JPY, AUD/JPY and EUR/USD on v11's form, from the GMO day after v41's switch day on:
#      pairs-v11's parts with a three-row syms (syms-pairs1h-v11.part: those three rows of syms-pairs-v11.part as they are) and its own header; no markers.
#      pairs-v11.* stay byte for byte (the switch day, a rollback).
$A $O/pairs1h-v11.sql        header-pairs1h-v11.part head.part syms-pairs1h-v11.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-pairs.part dayend-pairs-v4.part back2-v11.part --sub SQLNAME=pairs1h.sql
$A $O/pairs1h-v11.min.sql                            head.part syms-pairs1h-v11.part front-pairs-v9.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v11.part guard-pairs.part dayend-pairs-v4.part back2-v11.part --sub SQLNAME=pairs1h.sql --strip

# ---- v12 (the MACD fade on the 15-minute chart, signal-alerts v41, rule macdx_12_26_9_w600_15min_fade96of120_in_v12 and the shares' stockmacd_12_26_9_w600_15min_fade96of120_in_v5,
#      research/macdfade15min-prod-spec.md 7.3, see ../README.md v12): v11's statements on v7's 15-minute parts: v7's head, guards and day's end (head-v7, guard-*-v7,
#      dayend-pairs-v7; gold's day's end dayend-gold-v4, as v7), the engine unchanged; new: header, syms (the go-live markers GO_LIVE_MS_* and END_1H_MS_*, set at the
#      release), front-pairs-v12 (v7's 15-minute FRONT with the bid / ask closes and paid), front-gold-v12 (v7's gold FRONT and an empty paid), back1-v12, back2-v12 (v11's on
#      '15min', the new id, the switch's fields); and the shares' rows (stocks-v12, no recount). The markers are left in the output until they are set in the syms parts
#      (assemble.py names them as unreplaced: expected until the release).
#      Per pair (research/macdfade15min-prod-spec.md 7.3): syms-pairs-v12.part holds USD/JPY and AUD/USD only. The RUN row of back2-v12.part (the same text in pairs-v12 and
#      gold-v12) has the slot RUN_OTHER_PAIRS: for pairs-v12 the count macdx_15min_rows_other_pairs (the day's 15-minute macdx rows of a pair not in syms: a finding above 0,
#      ../README.md v12.3); for gold-v12 an empty string, so that gold-v12.sql / .min.sql stay byte for byte (gold-v12 is never sent: a record). ----
OTHER15="RUN_OTHER_PAIRS= 'macdx_15min_rows_other_pairs', (select count(*) from public.signal_alerts a where a.kind = 'signal' and a.interval = '15min' and a.rule like 'macdx%' and a.pair not in (select pair from syms) and a.bar_time >= to_timestamp(pp.start_ms / 1000.0) and a.bar_time < to_timestamp(pp.end_ms / 1000.0)),"
$A $O/pairs-v12.sql          header-pairs-v12.part   head-v7.part syms-pairs-v12.part front-pairs-v12.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-pairs-v7.part dayend-pairs-v7.part back2-v12.part --sub SQLNAME=pairs.sql --sub "$OTHER15"
$A $O/pairs-v12.min.sql                              head-v7.part syms-pairs-v12.part front-pairs-v12.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-pairs-v7.part dayend-pairs-v7.part back2-v12.part --sub SQLNAME=pairs.sql --sub "$OTHER15" --strip
$A $O/gold-v12.sql           header-gold-v12.part    head-v7.part syms-gold-v12.part  front-gold-v12.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-gold-v7.part  dayend-gold-v4.part  back2-v12.part --sub SQLNAME=gold.sql --sub RUN_OTHER_PAIRS=
$A $O/gold-v12.min.sql                               head-v7.part syms-gold-v12.part  front-gold-v12.part  engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-gold-v7.part  dayend-gold-v4.part  back2-v12.part --sub SQLNAME=gold.sql --sub RUN_OTHER_PAIRS= --strip
$A $O/stocks-v12.sql         header-stocks-v12.part  stocks-v12.part --sub SQLNAME=stocks.sql
$A $O/stocks-v12.min.sql                             stocks-v12.part --sub SQLNAME=stocks.sql --strip

# ---- v13 (the MACD fade on the 5-minute chart of the five pairs, signal-alerts v43, rule macdx_12_26_9_w600_5min_fade96of120_in_v13, and the shares each on its own chart,
#      see ../README.md v13): v12's pairs statement on 5-minute bars, every part that holds an interval-dependent constant or a v13-only field in a -v13 copy: header, head
#      (8 days of files), syms (the five pairs, the go-live constant live_ms 1795986000000 in its five rows, the ONE place it is written), front (interval '5min', the closure
#      test on open + 5 min), back1 (the new id, '5min', the other macdx rows of any chart), guard (the 5-minute file's name in no_data_why), dayend (END_MS - 5 min), back2
#      (the close time open + 5 min, day_hours_missing in 5-minute steps, the RUN row's three counts); the engine parts unchanged. No end constant and no switch fields
#      (no GMO day is judged by both versions); no markers. stocks-v13: stocks-v12 with the chart map (4063.T and 7974.T on '1h', v6; 7267.T and 8058.T on '5min', v7) and per-chart bounds.
#      Every older file stays byte for byte as it was (git status; the v3.md5 check below). ----
$A $O/pairs-v13.sql          header-pairs-v13.part   head-v13.part syms-pairs-v13.part front-pairs-v13.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v13.part guard-pairs-v13.part dayend-pairs-v13.part back2-v13.part --sub SQLNAME=pairs.sql
$A $O/pairs-v13.min.sql                              head-v13.part syms-pairs-v13.part front-pairs-v13.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v13.part guard-pairs-v13.part dayend-pairs-v13.part back2-v13.part --sub SQLNAME=pairs.sql --strip
$A $O/stocks-v13.sql         header-stocks-v13.part  stocks-v13.part --sub SQLNAME=stocks.sql
$A $O/stocks-v13.min.sql                             stocks-v13.part --sub SQLNAME=stocks.sql --strip

# ---- v14 (signal-alerts v46, the owner 2026-11-30: 「ユーロ円は15分足」: EUR/JPY's fade on its 15-minute chart under v12's id, the other four pairs on the 5-minute chart
#      under v13's, see ../README.md v14): two statements made of parts already here, each with its own syms and header only.
#      pairs4-v13: pairs-v13's parts with syms-pairs4-v13 (the four pairs; EUR/JPY out), RUN sql 'pairs4.sql v13'.
#      eurjpy15-v12: pairs-v12's parts with syms-eurjpy15-v12 (EUR/JPY alone; the go-live marker GO_LIVE_MS_EURJPY until it is set from v46's first answers), RUN sql
#      'eurjpy15.sql v12', the RUN_OTHER_PAIRS slot filled as for pairs-v12. ----
$A $O/pairs4-v13.sql         header-pairs4-v13.part  head-v13.part syms-pairs4-v13.part front-pairs-v13.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v13.part guard-pairs-v13.part dayend-pairs-v13.part back2-v13.part --sub SQLNAME=pairs4.sql
$A $O/pairs4-v13.min.sql                             head-v13.part syms-pairs4-v13.part front-pairs-v13.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v13.part guard-pairs-v13.part dayend-pairs-v13.part back2-v13.part --sub SQLNAME=pairs4.sql --strip
$A $O/eurjpy15-v12.sql       header-eurjpy15-v12.part head-v7.part syms-eurjpy15-v12.part front-pairs-v12.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-pairs-v7.part dayend-pairs-v7.part back2-v12.part --sub SQLNAME=eurjpy15.sql --sub "$OTHER15"
$A $O/eurjpy15-v12.min.sql                           head-v7.part syms-eurjpy15-v12.part front-pairs-v12.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-pairs-v7.part dayend-pairs-v7.part back2-v12.part --sub SQLNAME=eurjpy15.sql --sub "$OTHER15" --strip

# ---- v15 (signal-alerts v48, the owner 2026-12-02: 「金は30分足で判断して」: gold's fade on its 30-minute chart under v14, Twelve Data's own 30-minute series stored
#      under '30min', see ../README.md v15): gold30-v14 is gold-v12's statement (gold-v12's parts and its switch fields, header-gold30-v14) with the 15-minute chart's
#      constants made the 30-minute chart's by mkgold30.py (each change counted; no code line keeps the 15-minute step, '15min' or v12). The go-live markers of
#      syms-gold-v12.part are given here (G30_LIVE, G30_END: set from v48's first answers, README.md v15.1; until then they stay markers and the statement does not
#      run). gold-v12's own files stay byte for byte. ----
# (set 2026-12-02 from v48's first answers, README.md v15.4: v48 first answered at 10:19:00 UTC and judged gold's 30-minute bar opened 09:30; v47 last answered at
#  10:18:00 and its last judged 1-hour bar of gold opened 09:00, so ended 10:00. One 30-minute bar, 09:30 to 10:00, was judged by both forms.)
G30_LIVE=1796203800000
G30_END=1796205600000
G30_PARTS="head-v7.part syms-gold-v12.part front-gold-v12.part engine-head-v4.part engine-closes.part engine-rec-v4.part back1-v12.part guard-gold-v7.part dayend-gold-v4.part back2-v12.part"
$A $O/gold30-v14.tmp.sql     header-gold30-v14.part $G30_PARTS --sub SQLNAME=gold30.sql --sub RUN_OTHER_PAIRS= --sub "GO_LIVE_MS_GOLD=$G30_LIVE" --sub "END_1H_MS_GOLD=$G30_END"
python3 -I mkgold30.py $O/gold30-v14.tmp.sql $O/gold30-v14.sql
$A $O/gold30-v14.min.tmp.sql                        $G30_PARTS --sub SQLNAME=gold30.sql --sub RUN_OTHER_PAIRS= --sub "GO_LIVE_MS_GOLD=$G30_LIVE" --sub "END_1H_MS_GOLD=$G30_END" --strip
python3 -I mkgold30.py $O/gold30-v14.min.tmp.sql $O/gold30-v14.min.sql
rm -f $O/gold30-v14.tmp.sql $O/gold30-v14.min.tmp.sql

# ---- v16 (signal-alerts v49, the owner 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」: every MACD fade email at 100% of the pane's edge,
#      the ids 'macdx' v15 and 'stockmacd' v9 (tag fade100of120), the charts as v48's; see ../README.md v16): each statement is the v15 statement of the same chart
#      (as written above) with the share 0.96 made 1 and the ids and the RUN name made v49's by mk100.py (each change counted on the code lines; no code line keeps 0.96,
#      fade96 or the old RUN name). pairs4-v15 from pairs4-v13, eurjpy15-v15 from eurjpy15-v12, gold30-v15 from gold30-v14, stocks-v16 from stocks-v13. No go-live
#      constant of its own: v49 was deployed before the GMO day key 20261207 began (2026-12-06 21:00 UTC), and that day is the first these statements are sent for
#      (README.md v16.1). Every file above stays byte for byte. ----
for kv in "pairs4 pairs4-v13 pairs4-v15" "eurjpy15 eurjpy15-v12 eurjpy15-v15" "gold30 gold30-v14 gold30-v15" "stocks stocks-v13 stocks-v16"; do
  set -- $kv
  python3 -I mk100.py $1 $O/$2.sql $O/$3.sql
  python3 -I mk100.py $1 $O/$2.min.sql $O/$3.min.sql
done

# ---- v17 (signal-alerts v50, the owner 2026-12-07: 「金の判断して1時間足にして」: gold's MACD fade on its 1-hour chart again, read as v40 to v47, at v49's 100%,
#      under the '1h' id macdx_12_26_9_w600_1h_fade100of120_in_v15; see ../README.md v17): gold1h-v17 is gold-v11 (as written above) with the share 0.96 made 1, the id,
#      the RUN name and live_ms made v50's and the other macdx rows counted on '30min' too, by mkgold1h.py (each change counted on the code lines; no code line keeps
#      0.96, fade96, v11's RUN name or v40's go-live). G1H_LIVE: the open (epoch ms) of the first 1-hour bar v50 judged for gold: 2026-12-07 14:00 UTC, the bar
#      closed 15:00 that v50's first run (15:24, 24 minutes after the close, inside freshFor("1h")) judged by the code. v50's first answers had left net._http_response (kept six
#      hours) when this was set: it is from the function's logs, the stored rows' read times and the code (README.md v17.4). Every file above stays byte for byte. ----
G1H_LIVE=1796652000000
if [ -z "$G1H_LIVE" ]; then echo "build.sh: G1H_LIVE (v17) is not set yet: set it as README.md v17.4 says" >&2; exit 1; fi
python3 -I mkgold1h.py "$G1H_LIVE" $O/gold-v11.sql $O/gold1h-v17.sql
python3 -I mkgold1h.py "$G1H_LIVE" $O/gold-v11.min.sql $O/gold1h-v17.min.sql

# ---- v18 (signal-alerts v51, the owner 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」: the five pairs' MACD fade on their 1-hour chart, read as v40 to v42
#      read EUR/JPY's, AUD/JPY's and EUR/USD's (GMO's 1-hour bars right after the close and 3 and 5 minutes after), at v49's 100%, under the '1h' id
#      macdx_12_26_9_w600_1h_fade100of120_in_v15 (gold's since v50; a row's pair tells them apart); see ../README.md v18): pairs1h-v18 is pairs1h-v11 (as written
#      above) with the five pairs in syms, each live_ms P1H_LIVE, the other macdx rows counted on every interval, the share 0.96 made 1, the id and the RUN name made
#      v51's, by mkpairs1h.py (each change counted on the code lines; no code line keeps 0.96, fade96, v11's RUN name or v40's go-live). P1H_LIVE: the open (epoch ms)
#      of the first 1-hour bar v51 judged for the five pairs: 2026-12-08 10:00 UTC, read from v51's answers in net._http_response (README.md v18.4). Every file above
#      stays byte for byte. ----
P1H_LIVE=1796724000000
if [ -z "$P1H_LIVE" ]; then echo "build.sh: P1H_LIVE (v18) is not set yet: set it as README.md v18.4 says" >&2; exit 1; fi
python3 -I mkpairs1h.py "$P1H_LIVE" $O/pairs1h-v11.sql $O/pairs1h-v18.sql
python3 -I mkpairs1h.py "$P1H_LIVE" $O/pairs1h-v11.min.sql $O/pairs1h-v18.min.sql

# ---- v19 (signal-alerts v52, the owner 2026-12-10: 「金の命令の判断15分足も追加して」: gold's MACD fade judged and mailed on its 15-minute chart BESIDE its 1-hour
#      chart (gold1h-v17 stays as it is), read from Twelve Data's 15-minute series stored under (XAU/USD, '15min'), judged from a minute after the close until the
#      next close, at v49's 100%, under the '15min' v15 id macdx_12_26_9_w600_15min_fade100of120_in_v15 (EUR/JPY's under v49 and v50; a row's pair tells them apart);
#      see ../README.md v19): gold15-v19 is gold-v12's statement built from gold-v12's parts as gold30-v14 is (G30_PARTS above, its own header
#      header-gold15-v19.part, SQLNAME gold15.sql, RUN_OTHER_PAIRS empty), made v52's by mkgold15.py (each change counted on the code lines; no code line keeps
#      0.96, fade96, the v12 id or its RUN name; no marker left but START_MS and END_MS): live_ms and end_1h_ms both G15_LIVE (gold's 1-hour chart is not
#      switched off, so the switch's fields are 0 on every day), the share 0.96 made 1, the id and the RUN name v52's, and gold's '1h' rows under the '1h' v15 id
#      (gold1h-v17's) left out of the other rows and the 1-hour rows after the end. G15_LIVE: the open (epoch ms) of the first 15-minute bar v52 judged for gold:
#      2026-12-10 09:30 UTC (v51 last answered at 09:53:00 UTC; v52 first at 09:54:00 and judged gold's 15-minute bar opened 09:30, fresh, no entry; README.md v19).
#      Every file above stays byte for byte. ----
G15_LIVE=1796895000000
if [ -z "$G15_LIVE" ]; then echo "build.sh: G15_LIVE (v19) is not set yet: set it as README.md v19 says" >&2; exit 1; fi
$A $O/gold15-v19.tmp.sql     header-gold15-v19.part $G30_PARTS --sub SQLNAME=gold15.sql --sub RUN_OTHER_PAIRS=
python3 -I mkgold15.py "$G15_LIVE" $O/gold15-v19.tmp.sql $O/gold15-v19.sql
$A $O/gold15-v19.min.tmp.sql                        $G30_PARTS --sub SQLNAME=gold15.sql --sub RUN_OTHER_PAIRS= --strip
python3 -I mkgold15.py "$G15_LIVE" $O/gold15-v19.min.tmp.sql $O/gold15-v19.min.sql
rm -f $O/gold15-v19.tmp.sql $O/gold15-v19.min.tmp.sql

# ---- v3 must be unchanged ----
md5sum -c v3.md5
