#!/usr/bin/env python3
"""Rows on purpose for stocks-v22 (README.md v22): the shares' statement of v21 with its rows taken bar by bar, by the open of the bar a row's bar_time falls in on the
share's 1-hour chart (Tokyo's bars open on the hour, New York's at half past it), after AMZN's bar of 2026-12-21 14:30 UTC was mailed twice under two bar_times
(14:30:00 and 14:30:41, signal-alerts v55) and stocks-v21 called both rows ok. Every scenario runs in a transaction that is rolled back.
  t00..t08  stocks-v21's scenarios (scen21stocks.py), every row at its bar's open: v22 gives v21's verdicts and values, its own counts 0
  t09  the switch is the bar's open: a v10 row of New York's last bar of Friday 2026-12-18 and of a Tokyo-grid bar opened 2026-12-20 20:00 UTC before_touch_rule; of one
       opened at the switch itself, 21:00 UTC, not
  t10  AMZN's rows as they were (one follow; bar_time 14:30:00 seen 1.248 s later and 14:30:41 seen at 14:31:00.535, one price or two): one LINE, bar_times_differ,
       bar_time_not_its_open and dup; stocks-v21 on the same rows: two LINEs, both ok
  t11  one row whose bar_time is not its bar's open (one follow): bar_time_not_its_open alone, no dup
  t12  two follows of one bar under two bar_times, one row each: bar_times_differ and bar_time_not_its_open, no dup
  t13  Tokyo: 12:30:15 JST is the bar stamped 12:00, 11:29:50 and 11:30:00 JST the 11:00 bar (30 minutes), 10:00:07 the 10:00 bar
  t14  one bar, both sides, under two bar_times: other_side (stocks-v21: not told)
  t15  the bar's length from its open: New York's 15:30 bar under bar_time 15:31:02: its end + 2700 s in the window, + 2701 s outside; on an early close day the 12:30 bar's
       under 12:31:05 the same
  t16  daylight saving (2027-03-15, key 20270315): New York's bars open at half past the UTC hour too: 13:30:05 is the 13:30 bar, 19:30:09 the 30-minute 15:30 bar
  t17  a mail that did not go out (failed, pending, not_configured, skipped), a row without an entry or a closed_at, one with a stop or a target: told as by stocks-v21
  r00  rows made at random (ROUNDS days, --seed): the bars of a day of six shares, one to four rows a bar, each bar_time the bar's open or a time inside the bar, seen in
       the bar, after it or outside the window (or without a closed_at), either side, one price or two (or none), sent or not, some with a stop or a target:
       stocks-v22 on the rows gives, LINE by LINE and SUMMARY by SUMMARY, what stocks-v21 gives on
       the same rows with every bar_time moved to its bar's open (worked out here from the market's own clock, not by the statement's arithmetic), its own fields aside,
       and those are the counts made here
  teeth: Tokyo's and New York's opens swapped, the exact bar_time in place of the bar's open (t10's rows read OK again), the half-hour bars' lengths by bar_time (t15's
       rows read inside the window); on r00's rows: half-hour bars, New York on the hour, two bar_times taken for one, an unsent row left out, not_sent never told, a row
       without an entry not told, a stop alone not told
Made-up prices only. usage: python3 -I scen22stocks.py [--db NAME] [--sql FILE] [--old FILE] [--seed N] [--rounds N]
(MC_PSQL as the other benches'; --db default mc22s, a database with schema-v11.sql's tables; --sql default ../stocks-v22.min.sql, --old ../stocks-v21.min.sql). Exit 1 on
any FAIL.
"""
import datetime as dt
import json
import os
import random
import shlex
import subprocess
import sys
import zoneinfo

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc22s")
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
NEW = open(opt("--sql", os.path.join(HERE, "..", "stocks-v22.min.sql")), encoding="utf-8").read()
OLD = open(opt("--old", os.path.join(HERE, "..", "stocks-v21.min.sql")), encoding="utf-8").read()
UTC = dt.timezone.utc
ID = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
ms = lambda *a: int(dt.datetime(*a, tzinfo=UTC).timestamp() * 1000)
iso = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
K21, K24 = ms(2026, 12, 20, 21), ms(2026, 12, 23, 21)  # the starts of keys 20261221 (the switch) and 20261224
K18, K20 = ms(2026, 12, 17, 21), ms(2026, 12, 19, 21)  # keys 20261218 (v54's last weekday) and 20261220 (Sunday)
KDS = ms(2027, 3, 14, 21)  # key 20270315: the first weekday of New York's daylight saving time in 2027
S = 1000
# two follows of each of four shares, one of AMZN and of 7974.T
SUBS = ["insert into public.signal_alert_subscriptions (who, pair, interval, rule) values " + ", ".join(
    [f"('{w}', '{p}', '15min', 'stockmacd')" for p in ("4063.T", "7203.T", "META", "TSLA") for w in ("u1", "u2")]
    + [f"('u1', '{p}', '15min', 'stockmacd')" for p in ("AMZN", "7974.T")])]
NEWKEYS = {"bar_times_differ", "bar_time_not_its_open", "bar_time_not_its_open_rows", "bar_times_utc"}
fails, passes = [], 0


def row(pair, bar, seen_ms, side="SELL", entry=100.5, who="u1", rule=ID, iv="1h", status="sent", stop=None, target=None):
    """bar: the row's bar_time (ms); seen_ms: closed_at minus it (None: no closed_at); a row that is not 'sent' has no sent_at"""
    c = bar + (seen_ms or 0)
    q = lambda x: "null" if x is None else str(x)
    t = lambda x, ok: f"'{iso(x)}'" if ok else "null"
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values ('signal', "
            f"'{pair}', '{iv}', '{iso(bar)}', {t(c, seen_ms is not None)}, '{side}', {q(entry)}, {q(stop)}, {q(target)}, '{rule}', '{status}', '{iso(c + 500)}', "
            f"{t(c + 2000, status == 'sent')}, '{who}')")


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
            lines.setdefault((inst, bar), []).append((verdict, j, side))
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
rest = lambda j: {k: v for k, v in j.items() if k not in NEWKEYS}


def one(lines, pair, bar):
    got = lines.get((pair, fmt(bar)), [])
    return got[0] if len(got) == 1 else ("none" if not got else f"{len(got)} lines", {}, None)


def as_v21(name, start, mods, want):
    """the rows at their bars' opens: v22's LINEs and SUMMARYs are v21's (and the wanted verdict), its own counts 0"""
    a, b = answer(NEW, start, mods), answer(OLD, start, mods)
    same = {k: [(v, rest(j), sd) for v, j, sd in x] for k, x in a[0].items()} == b[0] and {k: (v, rest(j)) for k, (v, j) in a[1].items()} == b[1]
    zero = all(j.get("bar_times_differ") == 0 and j.get("bar_time_not_its_open") == 0 for _, j in a[1].values()) and not any(
        NEWKEYS & set(j) for x in a[0].values() for _, j, _ in x)
    got = sorted((k[0], v, j.get("why")) for k, x in a[0].items() for v, j, _ in x)
    check(name, same and zero and want(a), f"as stocks-v21: {same}, its own counts 0: {zero}, {got}")


T09, T10, T11 = ms(2026, 12, 21, 0), ms(2026, 12, 21, 1), ms(2026, 12, 21, 2)  # 09:00, 10:00, 11:00 JST
N0930, N1230, N1530 = ms(2026, 12, 21, 14, 30), ms(2026, 12, 21, 17, 30), ms(2026, 12, 21, 20, 30)  # 09:30, 12:30, 15:30 ET
E1230 = ms(2026, 12, 24, 17, 30)  # 12:30 ET on 2026-12-24 (US early close)
T00 = (both("4063.T", T09, 20 * 60 * S) + both("7203.T", T10, 75 * 60 * S, side="BUY") + both("META", N1230, 10 * 60 * S) + both("TSLA", N1530, 40 * 60 * S, side="BUY")
       + both("TSLA", N0930, 5 * 60 * S))
allok = lambda a: all(v == "ok" for x in a[0].values() for v, _, _ in x) and all(v == "OK" for v, _ in a[1].values())
told = lambda word: (lambda a: any(word in (j.get("why") or "") for x in a[0].values() for _, j, _ in x))
as_v21("t00 rows in the bar and after its end", K21, T00, allok)
_, _, run = answer(NEW, K21, T00)
check("t00 RUN", run["sql"] == "stocks.sql v22" and run["rule"] == ID and run["touch_from_utc"] == "2026-12-20 21:00" and run["window_after_end_s"] == 2700
      and run["bar_opens_utc"] == "Tokyo HH:00, New York HH:30", f"{run['sql']}, {run['touch_from_utc']}, {run['window_after_end_s']}, {run['bar_opens_utc']}")
for nm, pair, bar, off, ok_ in (
        ("t01 Tokyo 10:00 bar, end + 2700 s", "4063.T", T10, 6300 * S, True), ("t01 Tokyo 10:00 bar, end + 2701 s", "4063.T", T10, 6301 * S, False),
        ("t02 Tokyo 11:00 bar (30 minutes), end + 2700 s", "4063.T", T11, 4500 * S, True), ("t02 Tokyo 11:00 bar, end + 2701 s", "4063.T", T11, 4501 * S, False),
        ("t03 New York 15:30 bar (30 minutes), end + 2700 s", "META", N1530, 4500 * S, True), ("t03 New York 15:30 bar, end + 2701 s", "META", N1530, 4501 * S, False),
        ("t04 New York 12:30 bar on 2026-12-24 (30 minutes), end + 2700 s", "TSLA", E1230, 4500 * S, True), ("t04 the same, end + 2701 s", "TSLA", E1230, 4501 * S, False),
        ("t04 New York 12:30 bar on 2026-12-21 (60 minutes), 4501 s after its open", "TSLA", N1230, 4501 * S, True)):
    as_v21(nm, K24 if bar == E1230 else K21, both(pair, bar, off), allok if ok_ else told("closed_at_outside_window"))
as_v21("t05 two follows at two moments, two prices", K21, [row("4063.T", T09, 20 * 60 * S, who="u1", entry=100.5), row("4063.T", T09, 23 * 60 * S, who="u2", entry=100.9)], allok)
as_v21("t05 one moment, two prices", K21, [row("4063.T", T09, 20 * 60 * S, who="u1", entry=100.5), row("4063.T", T09, 20 * 60 * S, who="u2", entry=100.9)], told("entries_differ"))
as_v21("t06 a v9 row (v54's close rule)", K21, both("4063.T", T09, 20 * 60 * S) + [row("7203.T", T10, 61 * 60 * S, rule="stockmacd_12_26_9_w600_1h_fade100of120_in_v9")],
       lambda a: "other_stockmacd_rule_rows=1" in (a[1]["7203.T"][1].get("attention") or ""))
as_v21("t07 a '15min' row under the v10 id", K21, both("4063.T", T09, 20 * 60 * S, iv="15min"), told("interval_not_its_chart"))
as_v21("t08 closed_at before the bar's open", K21, both("4063.T", T09, -5 * S), told("closed_at_outside_window"))
as_v21("t08b three rows of two follows at one bar_time", K21, both("4063.T", T09, 20 * 60 * S) + [row("4063.T", T09, 21 * 60 * S, who="u1")], told("dup"))
for key, pair, bar, early in ((K18, "META", ms(2026, 12, 18, 20, 30), True), (K20, "4063.T", ms(2026, 12, 20, 20), True), (K21, "4063.T", K21, False)):
    as_v21(f"t09 a v10 row of a bar opened {fmt(bar)} UTC: {'before_touch_rule' if early else 'not before_touch_rule'}", key, both(pair, bar, 10 * 60 * S),
           told("before_touch_rule") if early else allok)

# ---- v22's own ----
A41 = N0930 + 41 * S
for nm, e2 in (("one price", 100.5), ("two prices", 100.9)):
    AMZN = [row("AMZN", N0930, 1248), row("AMZN", A41, 19535, entry=e2)]
    lines, summ, _ = answer(NEW, K21, AMZN)
    v, j, _ = one(lines, "AMZN", N0930)
    why = (j.get("why") or "").split(";")
    sv, sj = summ["AMZN"]
    check(f"t10 AMZN's two mails of one bar ({nm})", v == "check" and why == ["bar_times_differ", "bar_time_not_its_open", "dup"] and j["mail_rows"] == 2
          and j.get("bar_times_utc") == "14:30:00,14:30:41" and j.get("bar_time_not_its_open_rows") == 1 and j["moments"] == 2 and j["seen_min_s"] == 1.248 and j["seen_max_s"] == 60.535
          and sv == "CHECK" and sj["bars"] == 1 and sj["duplicates"] == 1 and sj["bar_times_differ"] == 1 and sj["bar_time_not_its_open"] == 1
          and sj["attention"] == "bar_times_differ=1; bar_time_not_its_open=1; dup=1", f"{v} {j.get('why')}, {j.get('bar_times_utc')}, {sv} {sj.get('attention')}")
    ol, os_, _ = answer(OLD, K21, AMZN)
    check(f"t10 teeth: stocks-v21 on the same rows ({nm})", [v for v, _, _ in ol[("AMZN", fmt(N0930))]] == ["ok", "ok"] and os_["AMZN"][0] == "OK",
          f"{[v for v, _, _ in ol[('AMZN', fmt(N0930))]]}, {os_['AMZN'][0]}")
lines, summ, _ = answer(NEW, K21, [row("AMZN", N0930 + 3600 * S + 12 * S, 8 * S)])
v, j, _ = one(lines, "AMZN", N0930 + 3600 * S)
check("t11 one row not at its bar's open", v == "check" and j.get("why") == "bar_time_not_its_open" and j.get("bar_times_utc") == "15:30:12" and summ["AMZN"][1]["duplicates"] == 0
      and summ["AMZN"][1]["bar_times_differ"] == 0, f"{v} {j.get('why')}, {j.get('bar_times_utc')}")
lines, summ, _ = answer(NEW, K21, [row("META", N0930, 1248, who="u1"), row("META", A41, 19535, who="u2")])
v, j, _ = one(lines, "META", N0930)
check("t12 two follows, one row each, two bar_times", v == "check" and j.get("why") == "bar_times_differ;bar_time_not_its_open" and j["mail_rows"] == 2 and summ["META"][1]["duplicates"] == 0,
      f"{v} {j.get('why')}")
for bt, bar, off, w in ((ms(2026, 12, 21, 3, 30, 15), ms(2026, 12, 21, 3), 900 * S, ["bar_time_not_its_open"]), (ms(2026, 12, 21, 2, 29, 50), T11, 1000 * S, ["bar_time_not_its_open"]),
                        (ms(2026, 12, 21, 2, 30), T11, 2700 * S, ["bar_time_not_its_open"]), (ms(2026, 12, 21, 2, 30), T11, 2701 * S, ["closed_at_outside_window", "bar_time_not_its_open"]),
                        (ms(2026, 12, 21, 1, 0, 7), T10, 60 * S, ["bar_time_not_its_open"])):
    lines, _, _ = answer(NEW, K21, [row("7974.T", bt, off)])
    v, j, _ = one(lines, "7974.T", bar)
    check(f"t13 Tokyo, bar_time {iso(bt)[11:19]} UTC, seen {off // S} s later", len(lines) == 1 and v == "check" and j.get("why") == ";".join(w), f"the bar of {fmt(bar)}: {v} {j.get('why')}")
SIDES = [row("AMZN", N0930, 1248), row("AMZN", A41, 19535, side="BUY")]
lines, summ, _ = answer(NEW, K21, SIDES)
v, j, sd = one(lines, "AMZN", N0930)
ol, os_, _ = answer(OLD, K21, SIDES)
check("t14 one bar, both sides, under two bar_times", "other_side" in (j.get("why") or "") and sd == "BUY,SELL" and summ["AMZN"][1]["other_side"] == 1 and os_["AMZN"][1]["other_side"] == 0,
      f"{v} {j.get('why')}; stocks-v21 other_side {os_['AMZN'][1]['other_side']}")
for nm, pair, key, bar, bt in (("New York's 15:30 bar", "AMZN", K21, N1530, N1530 + 62 * S), ("the 12:30 bar on 2026-12-24", "AMZN", K24, E1230, E1230 + 65 * S)):
    for past, out in ((2700, False), (2701, True)):
        lines, _, _ = answer(NEW, key, [row(pair, bt, bar + (1800 + past) * S - bt)])
        v, j, _ = one(lines, pair, bar)
        check(f"t15 {nm} under bar_time {iso(bt)[11:19]}, its end + {past} s", ("closed_at_outside_window" in (j.get("why") or "")) == out and "bar_time_not_its_open" in (j.get("why") or ""),
              f"{v} {j.get('why')}")
lines, _, _ = answer(NEW, KDS, [row("AMZN", ms(2027, 3, 15, 13, 30, 5), 60 * S), row("AMZN", ms(2027, 3, 15, 19, 30, 9), (4500 - 9) * S)])
a, b = one(lines, "AMZN", ms(2027, 3, 15, 13, 30)), one(lines, "AMZN", ms(2027, 3, 15, 19, 30))
check("t16 daylight saving, New York's 9:30 and 15:30 bars", len(lines) == 2 and a[1].get("why") == b[1].get("why") == "bar_time_not_its_open", f"{a[1].get('why')}, {b[1].get('why')}")

for st in ("failed", "pending", "not_configured", "skipped"):
    as_v21(f"t17 a mail that did not go out ({st})", K21, [row("META", N1230, 600 * S, who="u1"), row("META", N1230, 600 * S, who="u2", status=st)],
           lambda a: told("not_sent")(a) and a[1]["META"][1]["not_sent_rows"] == 1 and a[1]["META"][0] == "CHECK")
as_v21("t17 a row without an entry", K21, [row("META", N1230, 600 * S, entry=None)], told("entries_differ"))
as_v21("t17 a row without a closed_at", K21, [row("META", N1230, None)], told("closed_at_outside_window"))
as_v21("t17 a stop alone", K21, [row("META", N1230, 600 * S, stop=101.5)], told("stop_or_target"))
as_v21("t17 a target alone", K21, [row("META", N1230, 600 * S, target=99.5)], told("stop_or_target"))

# ---- r00: rows at random, against stocks-v21 on the same rows with every bar_time at its bar's open ----
SEED, ROUNDS, TEETH = int(opt("--seed", "7")), int(opt("--rounds", "60")), 12
TK, NY = zoneinfo.ZoneInfo("Asia/Tokyo"), zoneinfo.ZoneInfo("America/New_York")
OWN = ("bar_times_differ", "bar_time_not_its_open")


def bars_of(p, d):
    """a share's bars of a day by the market's own clock: (open ms, length s)"""
    at = lambda h, m, z: int(dt.datetime(d.year, d.month, d.day, h, m, tzinfo=z).timestamp() * 1000)
    if p.endswith(".T"):
        return [(at(h, 0, TK), 1800 if h in (11, 15) else 3600) for h in (9, 10, 11, 12, 13, 14, 15)]
    early = d.isoformat() == "2026-12-24"
    return [(at(h, 30, NY), 1800 if h == 15 or (h == 12 and early) else 3600) for h in range(9, 13 if early else 16)]


def same_day(a, b, want):
    """a: the statement on the rows; b: stocks-v21 on the moved rows; want: {(share, bar): (two or more bar_times, rows not at the open)}"""
    if not (a[0].keys() == b[0].keys() == want.keys() and a[1].keys() == b[1].keys()):
        return False
    for k, (sp, off) in want.items():
        if not len(a[0][k]) == len(b[0][k]) == 1:
            return False
        (v, j, sd), (v1, j1, sd1) = a[0][k][0], b[0][k][0]
        own = [w for w, t in zip(OWN, (sp, off > 0)) if t]
        why, why1 = [[w for w in (x.get("why") or "").split(";") if w] for x in (j, j1)]
        if [w for w in why if w in OWN] != own or [w for w in why if w not in OWN] != why1 or v != ("check" if own or v1 == "check" else "ok") or sd != sd1:
            return False
        if {x: y for x, y in rest(j).items() if x != "why"} != {x: y for x, y in j1.items() if x != "why"} or (j.get("bar_time_not_its_open_rows") or 0) != off:
            return False
    for k, (v, j) in a[1].items():
        v1, j1 = b[1][k]
        sp, off = sum(x[0] for q, x in want.items() if q[0] == k), sum(x[1] for q, x in want.items() if q[0] == k)
        att, att1 = [[w for w in (x.get("attention") or "").split("; ") if w] for x in (j, j1)]
        if j["bar_times_differ"] != sp or j["bar_time_not_its_open"] != off or v != ("CHECK" if sp or off or v1 == "CHECK" else "OK"):
            return False
        if [w for w in att if not w.startswith(tuple(w + "=" for w in OWN))] != att1:
            return False
        if {x: y for x, y in rest(j).items() if x != "attention"} != {x: y for x, y in j1.items() if x != "attention"}:
            return False
    return True


def rounds(text, seed, n):
    """(days that differ, bars, rows not at their bar's open, bars with two or more bar_times)"""
    rnd = random.Random(seed)
    bad = bars = offs = splits = 0
    for _ in range(n):
        d = dt.date(2026, 12, 24) if rnd.random() < 0.1 else dt.date(2026, 12, 21) + dt.timedelta(days=rnd.randrange(0, 110))
        while d.weekday() > 4:
            d += dt.timedelta(days=1)
        start = int(dt.datetime(d.year, d.month, d.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000
        raw, moved, want = [], [], {}
        for p in ("4063.T", "7203.T", "7974.T", "META", "TSLA", "AMZN"):
            for o, ln in rnd.sample(bars_of(p, d), rnd.randrange(0, 4)):
                times, off = set(), 0
                for _ in range(rnd.randrange(1, 5)):
                    bt = o if rnd.random() < 0.6 else o + rnd.randrange(1, ln * 1000)
                    end = ln * 1000
                    seen = o + rnd.choice([rnd.randrange(0, end), end + rnd.randrange(0, 2700001), end + 2700000, end + 2700001 + rnd.randrange(0, 900000), -rnd.randrange(1, 5000)])
                    kw = dict(side=rnd.choice(["SELL", "SELL", "SELL", "BUY"]), entry=rnd.choice([100.5] * 12 + [100.9] * 6 + [None]), who=rnd.choice(["u1", "u2"]),
                              status=rnd.choice(["sent"] * 12 + ["failed", "pending", "not_configured", "skipped"]), stop=rnd.choice([None] * 19 + [101.5]), target=rnd.choice([None] * 19 + [99.5]))
                    known = rnd.random() < 0.95
                    raw.append(row(p, bt, seen - bt if known else None, **kw))
                    moved.append(row(p, o, seen - o if known else None, **kw))
                    times.add(bt)
                    off += bt != o
                want[(p, fmt(o))] = (len(times) > 1, off)
        bars += len(want)
        offs += sum(x[1] for x in want.values())
        splits += sum(x[0] for x in want.values())
        bad += not same_day(answer(text, start, raw), answer(OLD, start, moved), want)
    return bad, bars, offs, splits


bad, bars, offs, splits = rounds(NEW, SEED, ROUNDS)
check(f"r00 {ROUNDS} days of rows at random (seed {SEED})", bad == 0 and offs > 0 and splits > 0,
      f"{bars} bars, {offs} rows not at their bar's open, {splits} bars with two or more bar_times: {bad} days differ")
for nm, a, b in (("Tokyo's bars taken as half hours", "then z.bt % 3600000", "then z.bt % 1800000"), ("New York's bars on the hour", "(z.bt - 1800000) % 3600000", "z.bt % 3600000"),
                 ("two bar_times taken for one", "b.n_times > 1 then", "b.n_times > 2 then"),
                 ("an unsent row left out", f"where a.kind = 'signal' and a.rule = '{ID}'", f"where a.kind = 'signal' and a.status = 'sent' and a.rule = '{ID}'"),
                 ("not_sent never told", "case when b.n_rows > b.n_sent then 'not_sent' end", "case when b.n_rows > b.n_sent + 99 then 'not_sent' end"),
                 ("a row without an entry not told", "count(*) filter (where r.entry is null) as n_entry_null", "0::bigint as n_entry_null"),
                 ("a stop alone not told", "r.stop is not null or r.target is not null", "r.stop is not null and r.target is not null")):
    assert NEW.count(a) == 1, a
    b0 = rounds(NEW.replace(a, b), SEED, TEETH)[0]
    check(f"r00 teeth: {nm}", b0 > 0, f"{b0} of {TEETH} days differ")

# ---- teeth: changed copies must fail ----
swap = NEW.replace("z.pair like '%.T' then z.bt % 3600000", "z.pair not like '%.T' then z.bt % 3600000")
exact = NEW.replace("z.bt - case when z.pair like '%.T' then z.bt % 3600000 else (z.bt - 1800000) % 3600000 end as ot", "z.bt as ot")
assert swap != NEW and exact != NEW
lines, _, _ = answer(swap, K21, T00)
check("teeth: the two markets' opens swapped", not all(v == "ok" for x in lines.values() for v, _, _ in x), f"{sorted((k[0], v) for k, x in lines.items() for v, _, _ in x)}")
lines, summ, _ = answer(exact, K21, [row("AMZN", N0930, 1248), row("AMZN", A41, 19535)])
check("teeth: the exact bar_time in place of the bar's open", summ["AMZN"][0] == "OK" and len(lines[("AMZN", fmt(N0930))]) == 2, f"{summ['AMZN'][0]}, {len(lines[('AMZN', fmt(N0930))])} lines")
for nm, a, key, bar, bt in (("New York's 15:30 bar", "= '15:30' then 1800", K21, N1530, N1530 + 62 * S), ("the 12:30 bar on an early close day", "= '12:30' then 1800", K24, E1230, E1230 + 65 * S)):
    old = f"to_char(r.o at time zone 'America/New_York', 'HH24:MI') {a}"
    assert NEW.count(old) == 1, old
    lines, _, _ = answer(NEW.replace(old, old.replace("r.o at", "to_timestamp(r.bt / 1000.0) at")), key, [row("AMZN", bt, bar + 4501 * S - bt)])
    v, j, _ = one(lines, "AMZN", bar)
    check(f"teeth: {nm}'s length by bar_time", "closed_at_outside_window" not in (j.get("why") or "") and v == "check", f"{v} {j.get('why')}")
print(f"scen22stocks: {passes} of {passes + len(fails)} passed" + (f"; FAILED: {', '.join(fails)}" if fails else ""))
sys.exit(1 if fails else 0)
