#!/usr/bin/env python3
"""Rows on purpose for stocks-v20 (README.md v20): signal-alerts v53 (first answer 2026-12-11 03:42:00 UTC; v52 last 03:41:00) judges EVERY share on its 1-hour
chart under stockmacd_12_26_9_w600_1h_fade100of120_in_v9; before it each share was on its own chart (stocks-v16's map). stocks-v20 picks each row's chart, id and
longest bar by the moment the row was written (created_at) against STOCK_SW (2026-12-11 03:50:00 UTC). The rows here set created_at as production's run would:
the moment the bar was judged (a Tokyo bar about 15 minutes after its end, Yahoo's delay; a New York bar a minute after). Every scenario runs in a transaction
that is rolled back (the database is left empty), on GMO day keys 20261210 (v52), 20261211 (the switch) and 20261214 (v53).

  t00  key 20261210, one row on each chart of the map (5min, 15min, 30min, 1h; Tokyo and New York): every LINE ok, every SUMMARY OK, chart as the map
  t01  key 20261211: a row of each old chart judged before STOCK_SW, and '1h' rows of the same shares and others judged after it: every LINE ok, every SUMMARY OK,
       the SUMMARY chart the charts of the day's rows ('15min,1h', '1h,5min', '1h,30min', '1h'); RUN switch_utc and chart_after_switch
  t02  an old-chart row ('15min' under the 15-minute v9 id) of a 15-minute share judged after STOCK_SW: interval_not_its_chart and rule_not_its_chart
  t03  a '1h' row of a 15-minute share judged before STOCK_SW: interval_not_its_chart and rule_not_its_chart (and closed_at_not_within_its_bar: an hour is
       longer than the 15 minutes of the map)
  t04  a '5min' row of a 5-minute share judged after STOCK_SW: both
  t05  a '30min' row of a 30-minute share judged after STOCK_SW: both
  t06  a '1h' row judged after STOCK_SW whose closed_at is 61 minutes after its bar: closed_at_not_within_its_bar
  t07  a '5min' row judged before STOCK_SW whose closed_at is 11 minutes after its bar (not Tokyo's 15:20 bar): closed_at_not_within_its_bar (10 minutes, the map)
  t08  the instant: a '15min' row written 1 ms before STOCK_SW ok, one written at STOCK_SW told; a '1h' row of a 15-minute share written at STOCK_SW ok, one
       written 1 ms before told
  t09  key 20261214 (v53): '1h' rows of shares of every old chart: every LINE ok, every SUMMARY OK, chart '1h'
  t10  key 20261214: a share with a row of another id only (96%'s 1-hour v6): SUMMARY chart '1h' (in force at the day's end), other_stockmacd_rule_rows=1
  t11  key 20261210: the same on the 15-minute share: SUMMARY chart '15min' (the map)
  t12  key 20261211: a '5min' row of a 5-minute share (Tokyo's bar due 03:40 UTC) claimed at 03:41:38 by v52's 03:41 stocks run (its reads start until
       29 s after the run's start, none past 30 s, the run itself may start late, and the row is claimed after the read): ok, SUMMARY chart '5min' (STOCK_SW lies after the last row v52
       could write)
  teeth (with --teeth, the statement given by --old, stocks-v16 by default): t01's and t09's '1h' rows of shares not on '1h' in the map must be told
       (interval_not_its_chart and rule_not_its_chart), and t02's old-chart row must not.
Made-up prices only (100.5). usage: python3 -I scen20stocks.py [--db NAME] [--sql FILE] [--old FILE] [--show]
(MC_PSQL as the other benches'; --db default mc20s, a database with schema-v11.sql's tables; --sql default ../stocks-v20.min.sql). Exit 1 on any FAIL.
"""
import datetime as dt
import json
import os
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc20s")
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
NEW = open(opt("--sql", os.path.join(HERE, "..", "stocks-v20.min.sql")), encoding="utf-8").read()
OLD = open(opt("--old", os.path.join(HERE, "..", "stocks-v16.min.sql")), encoding="utf-8").read()
SHOW = "--show" in args
UTC = dt.timezone.utc
MIN = 60000
SW = 1796961000000  # STOCK_SW, 2026-12-11 03:50:00 UTC
ms = lambda *a: int(dt.datetime(*a, tzinfo=UTC).timestamp() * 1000)
iso = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
K10, K11, K14 = ms(2026, 12, 9, 21), ms(2026, 12, 10, 21), ms(2026, 12, 13, 21)
R = {c: f"stockmacd_12_26_9_w600_{c}_fade100of120_in_v9" for c in ("5min", "15min", "30min", "1h")}
R6 = "stockmacd_12_26_9_w600_1h_fade96of120_in_v6"
LEN = {"5min": 5 * MIN, "15min": 15 * MIN, "30min": 30 * MIN, "1h": 60 * MIN}
CHARTS = "4063.T:1h,6861.T:1h,7203.T:30min,7267.T:5min,7974.T:1h,8035.T:1h,8058.T:5min,8306.T:30min,9983.T:5min,META:1h,MSFT:30min,TSLA:1h"
fails = []
passes = 0


def row(pair, chart, bar, made, side="SELL", closed=None, rule=None, who="u1"):
    """one row of signal_alerts as production's run writes it: created_at the moment of the run (made), sent_at a second later"""
    closed = bar + LEN[chart] if closed is None else closed
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values "
            f"('signal', '{pair}', '{chart}', '{iso(bar)}', '{iso(closed)}', '{side}', 100.5, null, null, '{rule or R[chart]}', 'sent', '{iso(made)}', '{iso(made + 1000)}', '{who}');")


def subs(*pairs):
    return "".join(f"insert into public.signal_alert_subscriptions (who, pair, interval, rule) values ('u1', '{p}', '15min', 'stockmacd');" for p in pairs)


def run(text, change, s):
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(s + 86400000))
    r = subprocess.run(BASE + ["-At", "-F", "\x1f"], input="begin;\n" + change + "\n" + t + ";\nrollback;\n", capture_output=True, text=True)
    if r.returncode:
        return None, r.stderr[:600]
    out = {"RUN": None, "SUMMARY": {}, "LINE": {}}
    for ln in r.stdout.strip().split("\n"):
        if not ln:
            continue
        rt, inst, bar, side, verdict, data = ln.split("\x1f")
        j = json.loads(data)
        if rt == "RUN":
            out["RUN"] = j
        elif rt == "SUMMARY":
            out["SUMMARY"][inst] = (verdict, j)
        else:
            out["LINE"][(inst, bar)] = (verdict, j)
        if SHOW:
            print("   ", rt, inst, bar, side, verdict, data[:300])
    return out, None


def scen(name, change, s, check, text=None):
    global passes
    got, err = run(text or NEW, change, s)
    if got is None:
        fails.append(name)
        print(f"FAIL {name}: {err}")
        return
    why = check(got)
    if why:
        fails.append(name)
        print(f"FAIL {name}: {why}")
    else:
        passes += 1
        print(f"PASS {name}")


fmt = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).strftime("%Y-%m-%d %H:%M")


def all_ok(charts=None, lines=None):
    def f(g):
        bad = [f"{k}: {v[0]} {v[1].get('attention')}" for k, v in g["SUMMARY"].items() if v[0] != "OK"]
        bad += [f"{k}: {v[0]} {v[1].get('why')}" for k, v in g["LINE"].items() if v[0] != "ok"]
        if lines is not None and len(g["LINE"]) != lines:
            bad.append(f"lines {len(g['LINE'])}, want {lines}")
        for p, c in (charts or {}).items():
            got = g["SUMMARY"].get(p, (None, {}))[1].get("chart")
            if got != c:
                bad.append(f"{p} SUMMARY chart {got}, want {c}")
        return "; ".join(bad)
    return f


def told(pair, bar, labels, absent=(), n=1):
    """the LINE of (pair, bar) is check with each label in its why (and none of `absent`); the SUMMARY CHECK with each label=n (n None: not looked at)"""
    def f(g):
        v = g["LINE"].get((pair, fmt(bar)))
        if v is None:
            return f"no LINE {pair} {fmt(bar)}"
        w = v[1].get("why") or ""
        bad = [] if v[0] == "check" else [f"LINE {v[0]}"]
        bad += [f"{lab} not in why {w!r}" for lab in labels if lab not in w.split(";")]
        bad += [f"{lab} in why {w!r}" for lab in absent if lab in w.split(";")]
        att = g["SUMMARY"].get(pair, (None, {}))[1].get("attention") or ""
        bad += [f"{lab}={n} not in attention {att!r}" for lab in labels if n is not None and f"{lab}={n}" not in att.split("; ")]
        return "; ".join(bad)
    return f


def line_ok(pair, bar):
    def f(g):
        v = g["LINE"].get((pair, fmt(bar)))
        return "" if v is not None and v[0] == "ok" else f"LINE {pair} {fmt(bar)}: {v and (v[0], v[1].get('why'))}"
    return f


def both(*fs):
    return lambda g: "; ".join(x for x in (f(g) for f in fs) if x)


def run_has(**kw):
    return lambda g: "; ".join(f"RUN {k} {g['RUN'].get(k)!r}, want {v!r}" for k, v in kw.items() if g["RUN"].get(k) != v)


SH = ("7267.T", "8058.T", "9984.T", "8306.T", "4063.T", "AAPL", "MSFT", "TSLA")
SUBS = subs(*SH)
# key 20261210 (v52): each share on its chart of the map; Tokyo's bars judged ~15 minutes after their end, New York's a minute after
T00 = (row("7267.T", "5min", ms(2026, 12, 10, 1, 0), ms(2026, 12, 10, 1, 20, 4)) + row("9984.T", "15min", ms(2026, 12, 10, 1, 0), ms(2026, 12, 10, 1, 30, 4), side="BUY")
       + row("8306.T", "30min", ms(2026, 12, 10, 1, 0), ms(2026, 12, 10, 1, 45, 4)) + row("4063.T", "1h", ms(2026, 12, 10, 0, 0), ms(2026, 12, 10, 1, 15, 4))
       + row("AAPL", "15min", ms(2026, 12, 10, 15, 0), ms(2026, 12, 10, 15, 16, 2)) + row("MSFT", "30min", ms(2026, 12, 10, 15, 0), ms(2026, 12, 10, 15, 31, 2))
       + row("TSLA", "1h", ms(2026, 12, 10, 14, 30), ms(2026, 12, 10, 15, 31, 2)))
scen("t00 key 20261210: one row on each chart of the map, all ok", SUBS + T00, K10,
     both(all_ok({"7267.T": "5min", "9984.T": "15min", "8306.T": "30min", "4063.T": "1h", "AAPL": "15min", "MSFT": "30min", "TSLA": "1h"}, lines=7),
          run_has(sql="stocks.sql v20", charts=CHARTS, switch_utc="2026-12-11 03:50:00", chart_after_switch="1h", rule_1h=R["1h"])))
# key 20261211: before STOCK_SW the map (Tokyo's morning session), from it '1h' (v53's first share judgment, the Tokyo bar opened 03:00 UTC, written 04:15;
# New York from 14:30)
BEFORE = (row("7267.T", "5min", ms(2026, 12, 11, 2, 20), ms(2026, 12, 11, 2, 40, 4)) + row("8058.T", "5min", ms(2026, 12, 11, 2, 25), ms(2026, 12, 11, 2, 45, 4))
          + row("9984.T", "15min", ms(2026, 12, 11, 2, 15), ms(2026, 12, 11, 2, 45, 4)) + row("8306.T", "30min", ms(2026, 12, 11, 1, 30), ms(2026, 12, 11, 2, 15, 4))
          + row("4063.T", "1h", ms(2026, 12, 11, 1, 0), ms(2026, 12, 11, 2, 15, 4)))
AFTER = (row("7267.T", "1h", ms(2026, 12, 11, 3, 0), ms(2026, 12, 11, 4, 15, 4)) + row("9984.T", "1h", ms(2026, 12, 11, 3, 0), ms(2026, 12, 11, 4, 15, 4))
         + row("8306.T", "1h", ms(2026, 12, 11, 4, 0), ms(2026, 12, 11, 5, 15, 4)) + row("4063.T", "1h", ms(2026, 12, 11, 4, 0), ms(2026, 12, 11, 5, 15, 4), side="BUY")
         + row("AAPL", "1h", ms(2026, 12, 11, 14, 30), ms(2026, 12, 11, 15, 31, 2)) + row("MSFT", "1h", ms(2026, 12, 11, 15, 30), ms(2026, 12, 11, 16, 31, 2))
         + row("TSLA", "1h", ms(2026, 12, 11, 14, 30), ms(2026, 12, 11, 15, 31, 2)))
scen("t01 key 20261211: old charts before STOCK_SW and '1h' after it, all ok", SUBS + BEFORE + AFTER, K11,
     both(all_ok({"7267.T": "1h,5min", "8058.T": "5min", "9984.T": "15min,1h", "8306.T": "1h,30min", "4063.T": "1h", "AAPL": "1h", "MSFT": "1h", "TSLA": "1h"}, lines=12),
          run_has(sql="stocks.sql v20", charts=CHARTS, switch_utc="2026-12-11 03:50:00", chart_after_switch="1h", lines=12)))
B = ms(2026, 12, 11, 3, 45)
scen("t02 a '15min' row of a 15-minute share judged after STOCK_SW", SUBS + row("9984.T", "15min", B, ms(2026, 12, 11, 4, 15, 4)), K11,
     told("9984.T", B, ["interval_not_its_chart", "rule_not_its_chart"], ["closed_at_not_within_its_bar"]))
B = ms(2026, 12, 11, 1, 0)
scen("t03 a '1h' row of a 15-minute share judged before STOCK_SW", SUBS + row("9984.T", "1h", B, ms(2026, 12, 11, 2, 15, 4)), K11,
     told("9984.T", B, ["interval_not_its_chart", "rule_not_its_chart", "closed_at_not_within_its_bar"]))
B = ms(2026, 12, 11, 3, 45)
scen("t04 a '5min' row of a 5-minute share judged after STOCK_SW", SUBS + row("7267.T", "5min", B, ms(2026, 12, 11, 4, 5, 4)), K11,
     told("7267.T", B, ["interval_not_its_chart", "rule_not_its_chart"], ["closed_at_not_within_its_bar"]))
B = ms(2026, 12, 11, 15, 0)
scen("t05 a '30min' row of a 30-minute share judged after STOCK_SW", SUBS + row("MSFT", "30min", B, ms(2026, 12, 11, 15, 31, 2)), K11,
     told("MSFT", B, ["interval_not_its_chart", "rule_not_its_chart"], ["closed_at_not_within_its_bar"]))
B = ms(2026, 12, 11, 4, 0)
scen("t06 a '1h' row judged after STOCK_SW, closed_at 61 minutes after its bar", SUBS + row("9984.T", "1h", B, ms(2026, 12, 11, 5, 16, 4), closed=B + 61 * MIN), K11,
     told("9984.T", B, ["closed_at_not_within_its_bar"], ["interval_not_its_chart", "rule_not_its_chart"]))
B = ms(2026, 12, 11, 1, 0)
scen("t07 a '5min' row judged before STOCK_SW, closed_at 11 minutes after its bar", SUBS + row("7267.T", "5min", B, ms(2026, 12, 11, 1, 26, 4), closed=B + 11 * MIN), K11,
     told("7267.T", B, ["closed_at_not_within_its_bar"], ["interval_not_its_chart", "rule_not_its_chart"]))
B1, B2, B3, B4 = ms(2026, 12, 11, 2, 0), ms(2026, 12, 11, 2, 15), ms(2026, 12, 11, 1, 0), ms(2026, 12, 11, 0, 0)
scen("t08 the instant: '15min' written 1 ms before STOCK_SW ok, at it told; '1h' of a 15-minute share at it ok, 1 ms before told",
     SUBS + row("9984.T", "15min", B1, SW - 1) + row("9984.T", "15min", B2, SW) + row("9984.T", "1h", B3, SW, side="BUY") + row("9984.T", "1h", B4, SW - 1, side="BUY"), K11,
     both(line_ok("9984.T", B1), told("9984.T", B2, ["interval_not_its_chart", "rule_not_its_chart"], ["closed_at_not_within_its_bar"], n=2), line_ok("9984.T", B3),
          told("9984.T", B4, ["interval_not_its_chart", "rule_not_its_chart", "closed_at_not_within_its_bar"], n=None)))
T09 = (row("7267.T", "1h", ms(2026, 12, 14, 1, 0), ms(2026, 12, 14, 2, 15, 4)) + row("8058.T", "1h", ms(2026, 12, 14, 0, 0), ms(2026, 12, 14, 1, 15, 4), side="BUY")
       + row("9984.T", "1h", ms(2026, 12, 14, 1, 0), ms(2026, 12, 14, 2, 15, 4)) + row("8306.T", "1h", ms(2026, 12, 14, 4, 30), ms(2026, 12, 14, 5, 45, 4))
       + row("4063.T", "1h", ms(2026, 12, 14, 0, 0), ms(2026, 12, 14, 1, 15, 4)) + row("AAPL", "1h", ms(2026, 12, 14, 14, 30), ms(2026, 12, 14, 15, 31, 2))
       + row("MSFT", "1h", ms(2026, 12, 14, 16, 30), ms(2026, 12, 14, 17, 31, 2)) + row("TSLA", "1h", ms(2026, 12, 14, 19, 30), ms(2026, 12, 14, 20, 31, 2)))
scen("t09 key 20261214: '1h' rows of shares of every old chart, all ok, chart '1h'", SUBS + T09, K14,
     both(all_ok({p: "1h" for p in SH}, lines=8), run_has(sql="stocks.sql v20", keys="20261214..20261214", lines=8)))
scen("t10 key 20261214: a share with a row of another id only: chart '1h', other_stockmacd_rule_rows=1",
     SUBS + row("9984.T", "1h", ms(2026, 12, 14, 1, 0), ms(2026, 12, 14, 2, 15, 4), rule=R6), K14,
     lambda g: "" if g["SUMMARY"].get("9984.T", (None, {}))[1].get("chart") == "1h" and "other_stockmacd_rule_rows=1" in (g["SUMMARY"]["9984.T"][1].get("attention") or "") and not g["LINE"]
     else f"SUMMARY {g['SUMMARY'].get('9984.T')} LINE {g['LINE']}")
scen("t11 key 20261210: the same: chart '15min' (the map)", SUBS + row("9984.T", "1h", ms(2026, 12, 10, 1, 0), ms(2026, 12, 10, 2, 15, 4), rule=R6), K10,
     lambda g: "" if g["SUMMARY"].get("9984.T", (None, {}))[1].get("chart") == "15min" and not g["LINE"] else f"SUMMARY {g['SUMMARY'].get('9984.T')}")
B = ms(2026, 12, 11, 3, 35)
scen("t12 key 20261211: a '5min' row claimed at 03:41:38 by v52's last stocks run, ok", SUBS + row("7267.T", "5min", B, ms(2026, 12, 11, 3, 41, 38)), K11,
     both(line_ok("7267.T", B), all_ok({"7267.T": "5min"}, lines=1)))
print(f"stocks-v20 scenarios: {passes} passed, {len(fails)} failed" + (f": {', '.join(fails)}" if fails else ""))

if "--teeth" in args:
    # the statement sent before v20 (stocks-v16: the map for every row) on the same rows: what v20 avoids
    print("== teeth: the old statement on the same rows")
    tf = []
    for name, change, s, want in (
        ("t01", SUBS + BEFORE + AFTER, K11, {"7267.T", "9984.T", "8306.T", "AAPL", "MSFT"}),
        ("t09", SUBS + T09, K14, {"7267.T", "8058.T", "9984.T", "8306.T", "AAPL", "MSFT"}),
        ("t02", SUBS + row("9984.T", "15min", ms(2026, 12, 11, 3, 45), ms(2026, 12, 11, 4, 15, 4)), K11, set()),
    ):
        g, err = run(OLD, change, s)
        if g is None:
            tf.append(f"{name}: {err}")
            continue
        flagged = {p for p, (v, j) in g["SUMMARY"].items() if "interval_not_its_chart" in (j.get("attention") or "") and "rule_not_its_chart" in (j.get("attention") or "")}
        rn = g["RUN"].get("sql")
        print(f"  {rn} on {name}'s rows: shares told interval_not_its_chart and rule_not_its_chart: {sorted(flagged) or 'none'}"
              f" ({sum(j.get('interval_not_its_chart', 0) for _, j in g['SUMMARY'].values())} rows)")
        if flagged != want:
            tf.append(f"{name}: told {sorted(flagged)}, want {sorted(want)}")
    print(f"teeth: {3 - len(tf)} of 3 as expected" + (f": {'; '.join(tf)}" if tf else ""))
    fails += tf
sys.exit(1 if fails else 0)
