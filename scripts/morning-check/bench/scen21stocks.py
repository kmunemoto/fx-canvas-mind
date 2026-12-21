#!/usr/bin/env python3
"""Rows on purpose for stocks-v21 (README.md v21.3): signal-alerts v55 judges every share on its 1-hour chart while the bar forms and once more after its close
(the catch-up, while the bar ended at most STOCK_FRESH_MS = 45 minutes ago), under stockmacd_12_26_9_w600_1h_fade100of120_in_v10, from the bars that open at
or after 2026-12-20 21:00 UTC (FADE_TOUCH_FROM_MS: the 2026-12-21 sessions' bars, Tokyo's from 00:00 UTC and New York's from 14:30 UTC, are the first); a row's
closed_at is the run's clock when the touch was seen. Every scenario runs in a transaction that is rolled back.
  t00  key 20261221: rows seen in the bar and after its end within 45 minutes (Tokyo's first bar, 09:00 JST = 00:00 UTC, and 10:00; New York's first bar, 09:30
       ET = 14:30 UTC, its 12:30 and 15:30 bars; two follows): every LINE ok, every SUMMARY OK
  t01  Tokyo's 10:00 bar (end 11:00 JST): a row at end + 2700 s ok, at end + 2701 s closed_at_outside_window
  t02  Tokyo's 11:00 bar (30 minutes, end 11:30 JST): 12:15:00 JST ok, 12:15:01 told
  t03  New York's 15:30 bar (30 minutes, end 16:00 ET): 16:45:00 ET ok, 16:45:01 told
  t04  2026-12-24 (an early close): New York's 12:30 bar ends 13:00 ET: 13:45:00 ok, 13:45:01 told; on 2026-12-21 the same bar ends 13:30 ET: 13:45:01 ok
  t05  two follows seen at different moments with different prices: ok (moments 2); the same moment with different prices: entries_differ
  t06  a row of v54's close rule (the 1-hour v9 id) on key 20261221: other_stockmacd_rule_rows=1
  t07  a '15min' row under the v10 id: interval_not_its_chart
  t08  closed_at before the bar's open: closed_at_outside_window
  t09  the switch is the bar's open (stocks.ts stockTouchOf, FADE_TOUCH_FROM_MS): a v10 row of New York's last bar of Friday 2026-12-18 (20:30 UTC, key 20261218)
       before_touch_rule; a v10 row of a bar opened 2026-12-20 20:00 UTC (key 20261220) before_touch_rule; of a bar opened at the switch itself, 21:00 UTC (key
       20261221), not
  teeth: stocks-v20 on t00's rows (every row another id's, no LINE); stocks-v21 with 1800 in place of 2700 (t01 fails); '<=' for '<' at the switch (t09 fails)
Made-up prices only. usage: python3 -I scen21stocks.py [--db NAME] [--sql FILE] [--old FILE]
(MC_PSQL as the other benches'; --db default mc21s, a database with schema-v11.sql's tables; --sql default ../stocks-v21.min.sql). Exit 1 on any FAIL.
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
DB = opt("--db", "mc21s")
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
NEW = open(opt("--sql", os.path.join(HERE, "..", "stocks-v21.min.sql")), encoding="utf-8").read()
OLD = open(opt("--old", os.path.join(HERE, "..", "stocks-v20.min.sql")), encoding="utf-8").read()
UTC = dt.timezone.utc
ID = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
ms = lambda *a: int(dt.datetime(*a, tzinfo=UTC).timestamp() * 1000)
iso = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
K21, K24 = ms(2026, 12, 20, 21), ms(2026, 12, 23, 21)  # the starts of keys 20261221 (the switch) and 20261224
K18, K20 = ms(2026, 12, 17, 21), ms(2026, 12, 19, 21)  # keys 20261218 (v54's last weekday) and 20261220 (Sunday)
S = 1000
SUBS = ["insert into public.signal_alert_subscriptions (who, pair, interval, rule) values " + ", ".join(
    f"('{w}', '{p}', '15min', 'stockmacd')" for p in ("4063.T", "7203.T", "META", "TSLA") for w in ("u1", "u2"))]
fails, passes = [], 0


def row(pair, bar, seen_ms, side="SELL", entry=100.5, who="u1", rule=ID, iv="1h"):
    c = bar + seen_ms
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, created_at, sent_at, who) values ('signal', '{pair}', "
            f"'{iv}', '{iso(bar)}', '{iso(c)}', '{side}', {entry}, '{rule}', 'sent', '{iso(c + 500)}', '{iso(c + 2000)}', '{who}')")


def both(pair, bar, seen_ms, **kw):
    return [row(pair, bar, seen_ms, who="u1", **kw), row(pair, bar, seen_ms, who="u2", **kw)]


def answer(text, start, mods):
    t = text.replace("{{START_MS}}", str(start)).replace("{{END_MS}}", str(start + 86400000))
    sql = "begin;\n" + "".join(m + ";\n" for m in SUBS + mods) + t.rstrip() + ";\nrollback;\n"
    r = subprocess.run(BASE + ["-At", "-F", "\x1f"], input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:2000])
    lines, summ, run = {}, {}, None
    for ln in r.stdout.strip().split("\n"):
        rt, inst, bar, side, verdict, data = ln.split("\x1f")
        j = json.loads(data)
        if rt == "LINE":
            lines[(inst, bar)] = (verdict, j)
        elif rt == "SUMMARY":
            summ[inst] = (verdict, j)
        else:
            run = j
    return lines, summ, run


def check(name, ok, detail):
    global passes
    print(("pass " if ok else "FAIL ") + name + ": " + detail)
    if ok:
        passes += 1
    else:
        fails.append(name)


fmt = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).strftime("%Y-%m-%d %H:%M")
# the bars (UTC): Tokyo is JST - 9 h; New York ET - 5 h (winter). The first bars after the switch: Tokyo's 09:00 JST and New York's 09:30 ET on Monday 2026-12-21
T09, T10, T11 = ms(2026, 12, 21, 0), ms(2026, 12, 21, 1), ms(2026, 12, 21, 2)  # 09:00, 10:00, 11:00 JST
N0930, N1230, N1530 = ms(2026, 12, 21, 14, 30), ms(2026, 12, 21, 17, 30), ms(2026, 12, 21, 20, 30)  # 09:30, 12:30, 15:30 ET
E1230 = ms(2026, 12, 24, 17, 30)  # 12:30 ET on 2026-12-24 (US early close)
T00 = (both("4063.T", T09, 20 * 60 * S) + both("7203.T", T10, 75 * 60 * S, side="BUY") + both("META", N1230, 10 * 60 * S) + both("TSLA", N1530, 40 * 60 * S, side="BUY")
       + both("TSLA", N0930, 5 * 60 * S))
lines, summ, run = answer(NEW, K21, T00)
check("t00 rows in the bar and after its end (the first bars of Tokyo and New York after the switch among them)",
      all(v == "ok" for v, _ in lines.values()) and all(v == "OK" for v, _ in summ.values()) and len(lines) == 5
      and run["sql"] == "stocks.sql v21" and run["rule"] == ID and run["touch_from_utc"] == "2026-12-20 21:00" and run["window_after_end_s"] == 2700,
      f"LINE {sorted((k[0], v, j.get('seen')) for k, (v, j) in lines.items())}, SUMMARY {sorted((k, v) for k, (v, _) in summ.items())}, RUN {run['sql']} {run['touch_from_utc']} {run['window_after_end_s']}")
old_l, old_s, _ = answer(OLD, K21, T00)
check("teeth: stocks-v20 on t00's rows", not old_l and sorted(j.get("other_stockmacd_rows") for _, j in old_s.values()) == [2, 2, 2, 4] and len(old_s) == 4,
      f"LINE {len(old_l)}, other_stockmacd_rows {sorted((k, j.get('other_stockmacd_rows')) for k, (_, j) in old_s.items())}")
for off, ok_ in ((2700 * S, True), (2701 * S, False)):
    lines, _, _ = answer(NEW, K21, both("4063.T", T10, 3600 * S + off))
    v, j = lines[("4063.T", fmt(T10))]
    check(f"t01 Tokyo 10:00 bar, end + {off // S} s", (v == "ok") == ok_ and ("closed_at_outside_window_rows" in j) != ok_, f"{v} {j.get('why')}")
    if off == 2700 * S:
        short = NEW.replace("2700 as fresh_s", "1800 as fresh_s")
        assert short != NEW
        l2, _, _ = answer(short, K21, both("4063.T", T10, 3600 * S + off))
        check("t01 teeth: 1800 in place of 2700", l2[("4063.T", fmt(T10))][0] == "check", f"variant: {l2[('4063.T', fmt(T10))][0]}")
for off, ok_ in ((1800 * S + 2700 * S, True), (1800 * S + 2701 * S, False)):
    lines, _, _ = answer(NEW, K21, both("4063.T", T11, off))
    v, j = lines[("4063.T", fmt(T11))]
    check(f"t02 Tokyo 11:00 bar (30 minutes), seen {off // S} s after its open", (v == "ok") == ok_, f"{v} {j.get('why')}")
for off, ok_ in ((4500 * S, True), (4501 * S, False)):
    lines, _, _ = answer(NEW, K21, both("META", N1530, off))
    v, j = lines[("META", fmt(N1530))]
    check(f"t03 New York 15:30 bar (30 minutes), seen {off // S} s after its open", (v == "ok") == ok_, f"{v} {j.get('why')}")
for key, bar, off, ok_ in ((K24, E1230, 4500 * S, True), (K24, E1230, 4501 * S, False), (K21, N1230, 4501 * S, True)):
    lines, _, _ = answer(NEW, key, both("TSLA", bar, off))
    v, j = lines[("TSLA", fmt(bar))]
    check(f"t04 New York 12:30 bar on {fmt(bar)[:10]}, seen {off // S} s after its open", (v == "ok") == ok_, f"{v} {j.get('why')}")
lines, summ, _ = answer(NEW, K21, [row("4063.T", T09, 20 * 60 * S, who="u1", entry=100.5), row("4063.T", T09, 23 * 60 * S, who="u2", entry=100.9)])
v, j = lines[("4063.T", fmt(T09))]
check("t05 two follows at two moments, two prices", v == "ok" and j.get("moments") == 2 and j.get("entries") == 2, f"{v}, moments {j.get('moments')}, entries {j.get('entries')}")
lines, summ, _ = answer(NEW, K21, [row("4063.T", T09, 20 * 60 * S, who="u1", entry=100.5), row("4063.T", T09, 20 * 60 * S, who="u2", entry=100.9)])
v, j = lines[("4063.T", fmt(T09))]
check("t05 one moment, two prices", v == "check" and "entries_differ" in (j.get("why") or "") and summ["4063.T"][1].get("entries_differ") == 1, f"{v} {j.get('why')}")
lines, summ, _ = answer(NEW, K21, both("4063.T", T09, 20 * 60 * S) + [row("7203.T", T10, 61 * 60 * S, rule="stockmacd_12_26_9_w600_1h_fade100of120_in_v9")])
check("t06 a v9 row (v54's close rule) on key 20261221", summ["7203.T"][1].get("other_stockmacd_rows") == 1 and "other_stockmacd_rule_rows=1" in (summ["7203.T"][1].get("attention") or ""),
      f"7203.T {summ['7203.T'][0]} {summ['7203.T'][1].get('attention')}")
lines, _, _ = answer(NEW, K21, both("4063.T", T09, 20 * 60 * S, iv="15min"))
v, j = lines[("4063.T", fmt(T09))]
check("t07 a '15min' row under the v10 id", v == "check" and "interval_not_its_chart" in (j.get("why") or ""), f"{v} {j.get('why')}")
lines, _, _ = answer(NEW, K21, both("4063.T", T09, -5 * S))
v, j = lines[("4063.T", fmt(T09))]
check("t08 closed_at before the bar's open", v == "check" and "closed_at_outside_window" in (j.get("why") or ""), f"{v} {j.get('why')}")
# t09: the switch is the bar's open, as stockTouchOf has it (FADE_TOUCH_FROM_MS)
F2030, S2000, S2100 = ms(2026, 12, 18, 20, 30), ms(2026, 12, 20, 20), ms(2026, 12, 20, 21)
for key, bar, early in ((K18, F2030, True), (K20, S2000, True), (K21, S2100, False)):
    lines, summ, _ = answer(NEW, key, both("META", bar, 10 * 60 * S))
    v, j = lines[("META", fmt(bar))]
    check(f"t09 a v10 row of a bar opened {fmt(bar)} UTC: {'before_touch_rule' if early else 'not before_touch_rule'}",
          ("before_touch_rule" in (j.get("why") or "")) == early and (summ["META"][1].get("before_touch_rule") == 2) == early, f"{v} {j.get('why')}")
    if not early:
        le = NEW.replace("count(*) filter (where r.ot < (select from_ms from tc)) as n_early", "count(*) filter (where r.ot <= (select from_ms from tc)) as n_early")
        assert le != NEW
        l2, _, _ = answer(le, key, both("META", bar, 10 * 60 * S))
        check("t09 teeth: '<=' for '<' at the switch", "before_touch_rule" in (l2[("META", fmt(bar))][1].get("why") or ""), f"variant: {l2[('META', fmt(bar))][0]}")
print(f"scen21stocks: {passes} of {passes + len(fails)} passed" + (f"; FAILED: {', '.join(fails)}" if fails else ""))
sys.exit(1 if fails else 0)
