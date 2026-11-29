#!/usr/bin/env python3
"""Local test bench of morning-check v13 (README.md v13.4): the statements changed on purpose (teeth12.py for v13). Each change is made to pairs-v13.min.sql or
stocks-v13.min.sql (one place, or every copy of one constant), then, for the pairs, the days are compared again (check13.py on some GMO days: the first v13 day 20261130, the
day before it and a Saturday key included) and, when that does not catch it, the rows changed on purpose (scen13.py, the pairs' scenarios); for the shares, scen13.py's
shares' scenarios. A change nobody catches is a blind spot of the bench. The data folder must already be loaded (check13.py --load).
The changes are wrong statements one could plausibly write: a 15-minute (or 1-hour) step left in, v12's id or chart, the bid and the ask swapped, the side of the flow, the
go-live a day off, a RUN count that misses rows not on '5min', the Sunday side of the weekend window an hour off, the mails' closed_at or send time not checked,
4063.T on the 15-minute chart, v44's four shares (7267.T, 8058.T on '5min', 4063.T, 7974.T on '1h') off their charts, and the like.

usage: python3 -I teeth13.py DATADIR [--db NAME] [--from YYYYMMDD] [--to YYYYMMDD] [--only TEXT]  (--only: the changes whose name holds TEXT)
Exit 1 when a change is not caught or cannot be made (SETUP ERROR), so that a blind spot fails the bench.
"""
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
pdir = args[0]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc13p")
FROM, TO = opt("--from", "20261126"), opt("--to", "20261205")
base = {k: open(os.path.join(HERE, "..", f"{k}-v13.min.sql"), encoding="utf-8").read() for k in ("pairs", "stocks")}
R13 = "macdx_12_26_9_w600_5min_fade96of120_in_v13"
R12 = "macdx_12_26_9_w600_15min_fade96of120_in_v12"
R11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
V5 = "stockmacd_12_26_9_w600_15min_fade96of120_in_v5"
V6 = "stockmacd_12_26_9_w600_1h_fade96of120_in_v6"
V7 = "stockmacd_12_26_9_w600_5min_fade96of120_in_v7"  # signal-alerts v44
V8 = "stockmacd_12_26_9_w600_30min_fade96of120_in_v8"  # signal-alerts v45
LIVE = os.environ.get("MC_LIVE_MS", "1795986000000")
DAY_LATER, DAY_EARLIER = str(int(LIVE) + 86400000), str(int(LIVE) - 86400000)
SYMS5 = (f"('USD_JPY', 'USD/JPY', 1, {LIVE}::bigint, 3), ('EUR_JPY', 'EUR/JPY', 2, {LIVE}::bigint, 3), ('AUD_JPY', 'AUD/JPY', 3, {LIVE}::bigint, 3),\n"
         f"('EUR_USD', 'EUR/USD', 4, {LIVE}::bigint, 5), ('AUD_USD', 'AUD/USD', 5, {LIVE}::bigint, 5)")

# (name, kind, [(old, new, count)]): each old text must occur exactly `count` times in the statement of `kind`
CHANGES = [
    ("share 0.96 -> 0.95 everywhere (v7's)", "pairs", [("0.96::float8", "0.95::float8", 8)]),
    ("share 0.96 -> 0.97 everywhere", "pairs", [("0.96::float8", "0.97::float8", 8)]),
    ("Zp (the bar before) at 0.95, Z at 0.96", "pairs", [("(f.tp > 0 and f.mp >= 0.96::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 0.96::float8 * f.bp) as p_bot",
                                                          "(f.tp > 0 and f.mp >= 0.95::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 0.95::float8 * f.bp) as p_bot", 1)]),
    ("near_edge's decision at 0.95", "pairs", [("b.nm >= 0.96::float8 * e.t2", "b.nm >= 0.95::float8 * e.t2", 1), ("b.nm <= 0.96::float8 * e.b2", "b.nm <= 0.95::float8 * e.b2", 1)]),
    ("the side the flow's, not the fade's (top BUY, bottom SELL)", "pairs", [("case when b.in_top and not b.p_top then 'SELL' when b.in_bot and not b.p_bot then 'BUY' end as sd",
                                                                              "case when b.in_top and not b.p_top then 'BUY' when b.in_bot and not b.p_bot then 'SELL' end as sd", 1)]),
    ("the bar before read from the bar itself (Zp = Z)", "pairs", [("(f.tp > 0 and f.mp >= 0.96::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 0.96::float8 * f.bp) as p_bot",
                                                                    "(f.tn > 0 and f.m >= 0.96::float8 * f.tn) as p_top, (f.bn < 0 and f.m <= 0.96::float8 * f.bn) as p_bot", 1)]),
    ("the bid and the ask swapped (the price in from the other side of the book)", "pairs", [("ac as paid_buy, bc as paid_sell", "bc as paid_buy, ac as paid_sell", 1)]),
    ("the price in the mid close", "pairs", [("coalesce(case j.side when 'BUY' then pd.paid_buy when 'SELL' then pd.paid_sell end, x.clo::float8) as x_paid", "x.clo::float8 as x_paid", 1)]),
    ("entry_diff_ticks against the close, not the price in", "pairs", [("case when j2.entry is not null and j2.x_paid is not null\nthen round(((case when abs(j2.entry_max - j2.x_paid) > abs(j2.entry - j2.x_paid) then j2.entry_max else j2.entry end) - j2.x_paid)",
                                                                       "case when j2.entry is not null and j2.x_clo is not null\nthen round(((case when abs(j2.entry_max - j2.x_clo) > abs(j2.entry - j2.x_clo) then j2.entry_max else j2.entry end) - j2.x_clo)", 1)]),
    ("other_side never told", "pairs", [("from mails group by pair, ot having count(*) > 1)", "from mails group by pair, ot having count(*) > 2)", 1)]),
    ("a target not counted (stop only)", "pairs", [("count(*) filter (where a.stop is not null or a.target is not null) as n_st", "count(*) filter (where a.stop is not null) as n_st", 1)]),
    ("a stop not counted (target only)", "pairs", [("count(*) filter (where a.stop is not null or a.target is not null) as n_st", "count(*) filter (where a.target is not null) as n_st", 1)]),
    ("the mails read under v12's id on '15min' (v12's statement)", "pairs", [(f"where a.kind = 'signal' and a.interval = '5min' and a.rule = '{R13}'",
                                                                              f"where a.kind = 'signal' and a.interval = '15min' and a.rule = '{R12}'", 1)]),
    ("the mails read on '15min' under the v13 id (the 15-minute chart left in)", "pairs", [(f"where a.kind = 'signal' and a.interval = '5min' and a.rule = '{R13}'",
                                                                                            f"where a.kind = 'signal' and a.interval = '15min' and a.rule = '{R13}'", 1)]),
    ("the mails read on '5min' under v12's id (the wrong id)", "pairs", [(f"where a.kind = 'signal' and a.interval = '5min' and a.rule = '{R13}'",
                                                                          f"where a.kind = 'signal' and a.interval = '5min' and a.rule = '{R12}'", 1)]),
    ("the subscriptions read on '15min' (v12's)", "pairs", [("where interval = '5min' and rule = 'macdx' group by pair", "where interval = '15min' and rule = 'macdx' group by pair", 1)]),
    ("the other macdx rows read as v12 did (the 1-hour and 15-minute charts only)", "pairs", [(f"a.rule like 'macdx%' and not (a.interval = '5min' and a.rule = '{R13}')",
                                                                                              f"a.interval in ('1h', '15min') and a.rule like 'macdx%' and not (a.interval = '15min' and a.rule = '{R12}')", 1)]),
    ("the other macdx rows without the 5-minute rows of another id", "pairs", [(f"a.rule like 'macdx%' and not (a.interval = '5min' and a.rule = '{R13}')",
                                                                                "a.rule like 'macdx%' and a.interval <> '5min'", 1)]),
    ("the files read on '15min' (v12's FRONT)", "pairs", [("where f.interval = '5min' and f.price_type in ('BID', 'ASK')", "where f.interval = '15min' and f.price_type in ('BID', 'ASK')", 1)]),
    ("the history reach 13 days (v12's head, a 15-minute constant left in)", "pairs", [("::date - 8,", "::date - 13,", 1)]),
    ("the history reach 6 days (the preload's span, klinePreloadDays, not the walk's)", "pairs", [("::date - 8,", "::date - 6,", 1)]),
    ("the closure test on open + 15 min (a 15-minute step left in)", "pairs", [("(ot + 299999)", "(ot + 899999)", 2)]),
    ("the weekend window an hour later", "pairs", [("(j2.cdw = 5 and j2.chh >= 21)", "(j2.cdw = 5 and j2.chh >= 22)", 1)]),
    ("the close time open + 15 min in the weekend window (a 15-minute step left in)", "pairs", [("(j.ot + 300000)", "(j.ot + 900000)", 2)]),
    ("the close time open + 1 h in the weekend window (v11's)", "pairs", [("(j.ot + 300000)", "(j.ot + 3600000)", 2)]),
    ("go-live never applied", "pairs", [("case when j2.ot < j2.live_ms then 'before_go_live' end", "case when false then 'before_go_live' end", 1)]),
    ("go-live read one bar late (ot <= live_ms)", "pairs", [("case when j2.ot < j2.live_ms then 'before_go_live' end", "case when j2.ot <= j2.live_ms then 'before_go_live' end", 1)]),
    ("live_ms a day later (2026-11-30 21:00 UTC)", "pairs", [(f"{LIVE}::bigint", f"{DAY_LATER}::bigint", 5)]),
    ("live_ms a day earlier (2026-11-28 21:00 UTC)", "pairs", [(f"{LIVE}::bigint", f"{DAY_EARLIER}::bigint", 5)]),
    ("the day's end 15 minutes before the range's end (v12's)", "pairs", [("(ss.day_bars > 0 and ss.last_day_ot <> pp.end_ms - 300000) as cut", "(ss.day_bars > 0 and ss.last_day_ot <> pp.end_ms - 900000) as cut", 1)]),
    ("day_hours_missing in 15-minute steps (v12's)", "pairs", [("/ 300000", "/ 900000", 2)]),
    ("AUD/USD's decimals 3 (a typo in syms)", "pairs", [(f"('AUD_USD', 'AUD/USD', 5, {LIVE}::bigint, 5)", f"('AUD_USD', 'AUD/USD', 5, {LIVE}::bigint, 3)", 1)]),
    ("v12's two pairs in syms (EUR/JPY, AUD/JPY and EUR/USD left out)", "pairs", [(SYMS5, f"('USD_JPY', 'USD/JPY', 1, {LIVE}::bigint, 3), ('AUD_USD', 'AUD/USD', 5, {LIVE}::bigint, 5)", 1)]),
    ("RUN macdx_rows_not_5min counting '15min' rows only", "pairs", [("a.rule like 'macdx%' and a.interval <> '5min' and a.pair in (select pair from syms)",
                                                                       "a.rule like 'macdx%' and a.interval = '15min' and a.pair in (select pair from syms)", 1)]),
    ("RUN macdx_rows_not_5min never counting (a 'not 5min' finding missed)", "pairs", [("a.rule like 'macdx%' and a.interval <> '5min' and a.pair in (select pair from syms)",
                                                                                         "a.rule like 'macdx%' and a.interval <> a.interval and a.pair in (select pair from syms)", 1)]),
    ("RUN macdx_5min_rows_other_pairs on '15min' (v12's macdx_15min_rows_other_pairs)", "pairs", [("a.interval = '5min' and a.pair not in (select pair from syms)",
                                                                                                   "a.interval = '15min' and a.pair not in (select pair from syms)", 1)]),
    ("RUN other_macdx_5min_rule_rows read on '15min'", "pairs", [(f"a.interval = '5min' and a.rule <> '{R13}'", f"a.interval = '15min' and a.rule <> '{R13}'", 1)]),
    # the Sunday side of the weekend window (scen13.py p38, p39: made-up Sunday 21:00 to 21:55 bars)
    ("the weekend window ending Sunday 21:00 (isMarketClosed's hour, not isPossiblyClosed's 22:00)", "pairs", [("(j2.cdw = 0 and j2.chh < 22)", "(j2.cdw = 0 and j2.chh < 21)", 1)]),
    ("the weekend window ending Sunday 23:00", "pairs", [("(j2.cdw = 0 and j2.chh < 22)", "(j2.cdw = 0 and j2.chh < 23)", 1)]),
    # the mails' close and send times (README.md v13.3: closed_at_not_bar_close, sent_outside_window; scen13.py p40 to p45)
    ("closed_at never checked", "pairs", [("count(*) filter (where a.closed_at is distinct from a.bar_time + interval '5 minutes') as n_cl", "count(*) filter (where false) as n_cl", 1)]),
    ("closed_at held against the open + 15 minutes (a 15-minute step left in)", "pairs", [("a.closed_at is distinct from a.bar_time + interval '5 minutes'",
                                                                                           "a.closed_at is distinct from a.bar_time + interval '15 minutes'", 1)]),
    ("the send time never checked", "pairs", [("count(*) filter (where a.sent_at < a.bar_time + interval '5 minutes' or a.sent_at > a.bar_time + interval '15 minutes') as n_win",
                                               "count(*) filter (where false) as n_win", 1)]),
    ("the send window measured from the row's own closed_at", "pairs", [("a.sent_at < a.bar_time + interval '5 minutes' or a.sent_at > a.bar_time + interval '15 minutes'",
                                                                        "a.sent_at < a.closed_at or a.sent_at > a.closed_at + interval '10 minutes'", 1)]),
    ("the send window 20 minutes (freshFor of the 15-minute chart left in)", "pairs", [("a.sent_at > a.bar_time + interval '15 minutes'", "a.sent_at > a.bar_time + interval '25 minutes'", 1)]),
    ("the send window's start not checked (a row sent before the close taken)", "pairs", [("a.sent_at < a.bar_time + interval '5 minutes' or ", "", 1)]),
    # the shares
    ("4063.T on '15min' under v5 in the chart map (v42's chart)", "stocks", [(f"('4063.T', '1h', '{V6}', 3600)", f"('4063.T', '15min', '{V5}', 900)", 1)]),
    ("4063.T not in the chart map (on '15min', v42's)", "stocks", [(f"('4063.T', '1h', '{V6}', 3600)", f"('none', '1h', '{V6}', 3600)", 1)]),
    ("the chart map empty (every share on '15min', v12's)", "stocks", [("v(pair, chart, rule, max_len))", "v(pair, chart, rule, max_len) where false)", 1)]),
    ("4063.T's bars 15 minutes long", "stocks", [(f"('4063.T', '1h', '{V6}', 3600)", f"('4063.T', '1h', '{V6}', 900)", 1)]),
    ("the 1-hour id not read (v12's rows)", "stocks", [(f"a.rule in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule in ('{V5}', '{V7}', '{V8}')", 1)]),
    ("the 1-hour id counted as another id", "stocks", [(f"a.rule not in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule not in ('{V5}', '{V7}', '{V8}')", 1)]),
    # signal-alerts v44's shares (README.md v13.8)
    ("7267.T on '15min' under v5 in the chart map (v43's map)", "stocks", [(f"('7267.T', '5min', '{V7}', 600)", f"('7267.T', '15min', '{V5}', 900)", 1)]),
    ("7974.T not in the chart map (v43's map: on '15min')", "stocks", [(f"('7974.T', '1h', '{V6}', 3600)", f"('none', '1h', '{V6}', 3600)", 1)]),
    ("8058.T on '1h' under v6 in the chart map", "stocks", [(f"('8058.T', '5min', '{V7}', 600)", f"('8058.T', '1h', '{V6}', 3600)", 1)]),
    ("the 5-minute shares' bars 5 minutes long (Tokyo's 15:20 bar forgotten)", "stocks", [(f"'{V7}', 600)", f"'{V7}', 300)", 3)]),
    ("the 5-minute shares' bars 15 minutes long", "stocks", [(f"'{V7}', 600)", f"'{V7}', 900)", 3)]),
    ("the 5-minute id not read (v43's rows)", "stocks", [(f"a.rule in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule in ('{V5}', '{V6}', '{V8}')", 1)]),
    ("the 5-minute id counted as another id", "stocks", [(f"a.rule not in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule not in ('{V5}', '{V6}', '{V8}')", 1)]),
    ("the 5-minute shares under the 1-hour id in the map", "stocks", [(f"'5min', '{V7}'", f"'5min', '{V6}'", 3)]),
    # signal-alerts v45's 30-minute chart (README.md v13.9)
    ("8306.T on '15min' under v5 in the chart map (v44's map)", "stocks", [(f"('8306.T', '30min', '{V8}', 1800)", f"('8306.T', '15min', '{V5}', 900)", 1)]),
    ("the 30-minute shares' bars 15 minutes long", "stocks", [(f"'{V8}', 1800)", f"'{V8}', 900)", 3)]),
    ("the 30-minute shares' bars an hour long", "stocks", [(f"'{V8}', 1800)", f"'{V8}', 3600)", 3)]),
    ("the 30-minute id not read", "stocks", [(f"a.rule in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule in ('{V5}', '{V6}', '{V7}')", 1)]),
    ("the 30-minute id counted as another id", "stocks", [(f"a.rule not in ('{V5}', '{V6}', '{V7}', '{V8}')", f"a.rule not in ('{V5}', '{V6}', '{V7}')", 1)]),
    ("the 30-minute shares under the 15-minute id in the map", "stocks", [(f"'30min', '{V8}'", f"'30min', '{V5}'", 3)]),
    ("MSFT not in the chart map (on '15min', v44's)", "stocks", [(f"('MSFT', '30min', '{V8}', 1800)", f"('none2', '30min', '{V8}', 1800)", 1)]),
    ("8058.T's bars 15 minutes long", "stocks", [(f"('8058.T', '5min', '{V7}', 600)", f"('8058.T', '5min', '{V7}', 900)", 1)]),
    ("7974.T's bars 2 hours long", "stocks", [(f"('7974.T', '1h', '{V6}', 3600)", f"('7974.T', '1h', '{V6}', 7200)", 1)]),
    ("every row's interval held against '15min' (v12's)", "stocks", [("r.iv is distinct from r.chart", "r.iv is distinct from '15min'", 1)]),
    ("the row's id never held against its chart's", "stocks", [("r.rule <> r.want_rule", "false", 1)]),
    ("the other shares on '1h' by default", "stocks", [("coalesce(c.chart, '15min') as chart, coalesce(c.rule", "coalesce(c.chart, '1h') as chart, coalesce(c.rule", 1)]),
    ("the 15-minute shares' bars an hour long", "stocks", [("coalesce(c.max_len, 900)", "coalesce(c.max_len, 3600)", 1)]),
    ("the shares' subscriptions read on '1h'", "stocks", [("where interval = '15min' and rule = 'stockmacd' group by pair", "where interval = '1h' and rule = 'stockmacd' group by pair", 1)]),
]

tmp = tempfile.mkdtemp(prefix="teeth13-")
caught = 0
ran = 0
setup_errors = 0
for name, kind, subs in CHANGES:
    if opt("--only") and opt("--only") not in name:
        continue
    t = base[kind]
    bad = None
    for old, new, n in subs:
        if t.count(old) != n:
            bad = f"'{old[:70]}' occurs {t.count(old)} times, not {n}"
        t = t.replace(old, new)
    if bad:
        print(f"SETUP ERROR  {name}: {bad}")
        setup_errors += 1
        continue
    path = os.path.join(tmp, f"{kind}.sql")
    with open(path, "w", encoding="utf-8") as f:
        f.write(t)
    how = None
    if kind == "pairs":
        r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "check13.py"), pdir, "--db", DB, "--sql", path, "--from", FROM, "--to", TO, "--saturdays", "--quiet"],
                           capture_output=True, text=True)
        if r.returncode == 1:
            how = "days: " + next((ln for ln in r.stdout.split("\n") if ln.startswith("pairs-v13: days ")), (r.stdout + r.stderr)[-200:])
        elif r.returncode != 0:
            how = "days: the statement failed: " + (r.stdout + r.stderr)[-300:]
    if not how:
        s = subprocess.run([sys.executable, "-I", os.path.join(HERE, "scen13.py"), pdir, "--db", DB, "--kind", kind, f"--{kind}", path], capture_output=True, text=True)
        if s.returncode:
            fails = [ln[5:].split(":")[0] for ln in s.stdout.split("\n") if ln.startswith("FAIL ")]
            how = f"scenarios only: {len(fails)} failed ({'; '.join(fails[:4])}{' ...' if len(fails) > 4 else ''})" if fails else "scenarios: " + (s.stdout + s.stderr)[-300:]
    ran += 1
    caught += 1 if how else 0
    print(("CAUGHT       " if how else "NOT CAUGHT   ") + f"[{kind}] {name}" + (f"  <- {how}" if how else ""))
    sys.stdout.flush()
print(f"changes run {ran} (of {len(CHANGES)}), caught {caught}, not caught {ran - caught}, setup errors {setup_errors}")
sys.exit(1 if ran - caught or setup_errors else 0)
