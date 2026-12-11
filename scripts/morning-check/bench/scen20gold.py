#!/usr/bin/env python3
"""Rows on purpose for the three gold statements of v20 (README.md v20), on the bench database run20.sh builds for its first seed: gold's three stored rows
('1h', '15min', '30min') and the rows the three simulations wrote, each chart's rows as production left them on 2026-12-11 (no '1h' row after END_1H, no
'15min' row after END_15, '30min' rows from G30_LIVE). On key 20261211 production wrote gold rows on three charts: '15min' v15 up to 03:30 UTC (v52), '1h' v15
up to 13:00 (v52 and v53), '30min' v15 from 13:00 (v54). Each statement must leave the other charts' v15 rows alone, and still tell a row of another id.
Every scenario runs in a transaction that is rolled back.

  a1  gold1h-v20: gold '15min' v15 rows (2026-12-10 21:30, 2026-12-11 03:15) and '30min' v15 rows (13:00, 14:30) added; its answer on every key (every RUN,
      SUMMARY and LINE row but the clock fields) equals its answer with every '15min' and '30min' row deleted
  a2  gold15-v20: '1h' v15 rows (2026-12-10 22:00, 2026-12-11 12:00) and '30min' v15 rows added; the same against every '1h' and '30min' row deleted
  a3  gold30-v20: '1h' v15 rows and '15min' v15 rows added; the same against every '1h' and '15min' row deleted
  b1  gold1h-v20 less mk20.py's change of its other rows (the '30min' v15 id put back among them), a1's rows: key 20261211 other_macdx_1h_rule_rows above 0
  b2  gold30-v20 less its change of the other rows (the '1h' v15 id), a3's rows: key 20261211 other_macdx_1h_rule_rows above 0
  b3  gold1h-v17 (sent up to key 20261210) with a1's rows: key 20261211 other_macdx_1h_rule_rows above 0 (the finding gold1h-v20 avoids)
  b4  gold30-v15 (sent up to key 20261207) with a3's rows: key 20261211 other_macdx_1h_rule_rows above 0
  c1  a '30min' row under v14's id (96%) on 2026-12-11 14:00: gold1h-v20 and gold30-v20 CHECK other_macdx_1h_rule_rows=1
  c2  a '1h' v15 row on the bar opened 2026-12-11 13:00 (it closes after END_1H): gold30-v20 CHECK macdx_1h_rows_after_end_1h=1; gold1h-v20's LINE of that bar
      extra, or ok with 'mailed although after_end', never missing. The same row on key 20261214 (10:00): gold30-v20 macdx_1h_rows_after_end_1h=1
  c3  a '15min' row under v12's id (96%) on 2026-12-11 02:00: gold15-v20 CHECK other_macdx_1h_rule_rows=1
  c4  a '15min' v15 row on the bar opened 2026-12-11 04:00 (after END_15): gold15-v20's LINE of that bar extra, or ok with 'mailed although after_end'
  c5  one stray row on key 20261211, every count of the three statements it lands in (other_macdx_1h_rule_rows, and macdx_1h_rows_after_end_1h of gold15-v20
      and gold30-v20), as routine/prompt-v20.txt's switch-day reading (5) lists them: a '1h' row under v11's id (96%) on the bar opened 10:00 (closed before
      13:00): 4 counts (the other rows of all three, gold15-v20's 1-hour rows after its end_1h); the same on the bar opened 14:00: 5 (and gold30-v20's 1-hour rows
      after the end); a '30min' row under v14's id: gold1h-v20's and gold30-v20's other rows; a '15min' row under v12's id: gold15-v20's other rows only; a '1h'
      v15 row on the bar opened 14:00: gold30-v20's 1-hour rows after the end only (and gold1h-v20's LINE, c2)
Made-up prices only (100.5). usage: python3 -I scen20gold.py [--db NAME] [--from YYYYMMDD] [--to YYYYMMDD]
(MC_PSQL as the other benches'; --db default mc20g; the keys --from .. --to, Monday to Saturday, default 20261207 .. 20261218). Exit 1 on any FAIL.
"""
import datetime as dt
import json
import os
import re
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc20g")
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
UTC = dt.timezone.utc
read = lambda n: open(os.path.join(HERE, "..", n), encoding="utf-8").read()
G1, G15, G30, G1OLD, G30OLD = read("gold1h-v20.min.sql"), read("gold15-v20.min.sql"), read("gold30-v20.min.sql"), read("gold1h-v17.min.sql"), read("gold30-v15.min.sql")
ID1H, ID15, ID30 = (f"macdx_12_26_9_w600_{c}_fade100of120_in_v15" for c in ("1h", "15min", "30min"))
ID14, ID12 = "macdx_12_26_9_w600_30min_fade96of120_in_v14", "macdx_12_26_9_w600_15min_fade96of120_in_v12"
STEP = {"1h": 3600000, "15min": 900000, "30min": 1800000}
ms = lambda *a: int(dt.datetime(*a, tzinfo=UTC).timestamp() * 1000)
iso = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
fmt = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).strftime("%Y-%m-%d %H:%M")
K11 = ms(2026, 12, 10, 21)
K14 = ms(2026, 12, 13, 21)
fails, passes = [], 0


def without(text, old, new):
    """the statement with one of mk20.py's changes undone (the teeth): `new` must be there once"""
    assert text.count(new) == 1, (new[:80], text.count(new))
    return text.replace(new, old)


G1_NOOTHR = without(G1, "", f" and not (a.interval = '30min' and a.rule = '{ID30}')")
G30_NOOTHR = without(G30, "", f" and not (a.interval = '1h' and a.rule = '{ID1H}')")


def row(iv, bar, rule=None, side="SELL"):
    st = STEP[iv]
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values "
            f"('signal', 'XAU/USD', '{iv}', '{iso(bar)}', '{iso(bar + st)}', '{side}', 100.5, null, null, '{rule or {'1h': ID1H, '15min': ID15, '30min': ID30}[iv]}', 'sent', "
            f"'{iso(bar + st + 61000)}', '{iso(bar + st + 62000)}', 'scen20');")


def run(text, change, s):
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(s + 86400000))
    r = subprocess.run(BASE + ["-At", "-F", "\x1f"], input="begin;\n" + change + "\n" + t + ";\nrollback;\n", capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:2000])
    out = []
    for ln in r.stdout.strip().split("\n"):
        if not ln:
            continue
        rt, inst, bar, side, verdict, data = ln.split("\x1f")
        j = json.loads(data)
        for k in ("elapsed_s", "db_now_utc"):
            j.pop(k, None)
        out.append((rt, inst, bar, side, verdict, j))
    return out


def summary(ans):
    return next(r for r in ans if r[0] == "SUMMARY")


def line(ans, bar):
    return [r for r in ans if r[0] == "LINE" and r[2] == fmt(bar)]


def result(name, why):
    global passes
    if why:
        fails.append(name)
        print(f"FAIL {name}: {why}")
    else:
        passes += 1
        print(f"PASS {name}")


first = dt.datetime.strptime(opt("--from", "20261207"), "%Y%m%d").date()
last = dt.datetime.strptime(opt("--to", "20261218"), "%Y%m%d").date()
keys = []
d = first
while d <= last:
    if d.weekday() < 6:
        keys.append((d.strftime("%Y%m%d"), int(dt.datetime(d.year, d.month, d.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000))
    d += dt.timedelta(days=1)

R15 = row("15min", ms(2026, 12, 10, 21, 30), side="BUY") + row("15min", ms(2026, 12, 11, 3, 15))
R1H = row("1h", ms(2026, 12, 10, 22)) + row("1h", ms(2026, 12, 11, 12), side="BUY")
R30 = row("30min", ms(2026, 12, 11, 13)) + row("30min", ms(2026, 12, 11, 14, 30), side="BUY")
DEL = lambda *ivs: "delete from public.signal_alerts where interval in (" + ", ".join(f"'{i}'" for i in ivs) + ");"
for name, text, add, ivs in (("a1 gold1h-v20", G1, R15 + R30, ("15min", "30min")), ("a2 gold15-v20", G15, R1H + R30, ("1h", "30min")),
                             ("a3 gold30-v20", G30, R1H + R15, ("1h", "15min"))):
    differ = []
    for k, s in keys:
        a, b = run(text, add, s), run(text, DEL(*ivs), s)
        if a != b:
            differ.append(k)
    v = summary(run(text, add, K11))
    print(f"     key 20261211 with the rows: SUMMARY {v[4]} attention {v[5].get('attention')!r} not_mailable_why {v[5].get('not_mailable_why')!r}")
    result(f"{name}: the other charts' v15 rows change no answer ({len(keys)} keys)", f"keys that differ: {differ}" if differ else "")

for name, text, add, want_min in (("b1 gold1h-v20 less its change of the other rows", G1_NOOTHR, R15 + R30, 2), ("b2 gold30-v20 less its change of the other rows", G30_NOOTHR, R1H + R15, 2),
                                  ("b3 gold1h-v17", G1OLD, R15 + R30, 2), ("b4 gold30-v15", G30OLD, R1H + R15, 2)):
    v = summary(run(text, add, K11))
    n = v[5]["guard"]["other_macdx_1h_rows"]
    result(f"{name}, key 20261211: other_macdx_1h_rule_rows {n} (the teeth: at least {want_min})", "" if n >= want_min and "other_macdx_1h_rule_rows" in (v[5].get("attention") or "") else f"{v[4]} {v[5].get('attention')}")

for name, text in (("c1 gold1h-v20", G1), ("c1 gold30-v20", G30)):
    v = summary(run(text, row("30min", ms(2026, 12, 11, 14), rule=ID14), K11))
    result(f"{name}: a '30min' row under v14's id is still an other row", "" if v[4] == "CHECK" and "other_macdx_1h_rule_rows=1" in (v[5].get("attention") or "").split("; ") else f"{v[4]} {v[5].get('attention')}")
B = ms(2026, 12, 11, 13)
v = summary(run(G30, row("1h", B), K11))
result("c2 gold30-v20: a '1h' v15 row on the bar opened 13:00 is a 1-hour row after the end", "" if v[4] == "CHECK" and v[5]["macdx_1h_rows_after_end_1h"] == 1 else f"{v[4]} {v[5].get('attention')}")
ln = line(run(G1, row("1h", B), K11), B)
result("c2 gold1h-v20: its LINE of that bar is extra or 'mailed although after_end', never missing",
       "" if len(ln) == 1 and (ln[0][4] == "extra" or (ln[0][4] == "ok" and "after_end" in (ln[0][5].get("why") or ""))) else f"{[(x[4], x[5].get('why')) for x in ln]}")
v = summary(run(G30, row("1h", ms(2026, 12, 14, 10)), K14))
result("c2 gold30-v20, key 20261214: a '1h' v15 row is a 1-hour row after the end", "" if v[4] == "CHECK" and v[5]["macdx_1h_rows_after_end_1h"] == 1 else f"{v[4]} {v[5].get('attention')}")
v = summary(run(G15, row("15min", ms(2026, 12, 11, 2), rule=ID12), K11))
result("c3 gold15-v20: a '15min' row under v12's id is an other row", "" if v[4] == "CHECK" and "other_macdx_1h_rule_rows=1" in (v[5].get("attention") or "").split("; ") else f"{v[4]} {v[5].get('attention')}")
B = ms(2026, 12, 11, 4)
ln = line(run(G15, row("15min", B), K11), B)
result("c4 gold15-v20: a '15min' v15 row after END_15 is extra or 'mailed although after_end', never missing",
       "" if len(ln) == 1 and (ln[0][4] == "extra" or (ln[0][4] == "ok" and "after_end" in (ln[0][5].get("why") or ""))) else f"{[(x[4], x[5].get('why')) for x in ln]}")
# c5: one stray row on key 20261211 and every count it lands in (the switch day's reading (5) of routine/prompt-v20.txt, README v20.1): per statement the
# pair (other_macdx_1h_rule_rows, macdx_1h_rows_after_end_1h); gold1h-v20 has no macdx_1h_rows_after_end_1h (None)
ID11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
for name, add, want in (
    ("c5 a '1h' row under v11's id on the bar opened 10:00", row("1h", ms(2026, 12, 11, 10), rule=ID11), {"gold1h-v20": (1, None), "gold15-v20": (1, 1), "gold30-v20": (1, 0)}),
    ("c5 a '1h' row under v11's id on the bar opened 14:00", row("1h", ms(2026, 12, 11, 14), rule=ID11), {"gold1h-v20": (1, None), "gold15-v20": (1, 1), "gold30-v20": (1, 1)}),
    ("c5 a '30min' row under v14's id", row("30min", ms(2026, 12, 11, 14), rule=ID14), {"gold1h-v20": (1, None), "gold15-v20": (0, 0), "gold30-v20": (1, 0)}),
    ("c5 a '15min' row under v12's id", row("15min", ms(2026, 12, 11, 2), rule=ID12), {"gold1h-v20": (0, None), "gold15-v20": (1, 0), "gold30-v20": (0, 0)}),
    ("c5 a '1h' v15 row on the bar opened 14:00", row("1h", ms(2026, 12, 11, 14)), {"gold1h-v20": (0, None), "gold15-v20": (0, 0), "gold30-v20": (0, 1)}),
):
    got = {}
    for nm, text in (("gold1h-v20", G1), ("gold15-v20", G15), ("gold30-v20", G30)):
        v = summary(run(text, add, K11))
        got[nm] = (v[5]["guard"]["other_macdx_1h_rows"], v[5].get("macdx_1h_rows_after_end_1h"))
    result(f"{name}: (other rows, 1-hour rows after the end) {got}", "" if got == want else f"want {want}")
print(f"gold scenarios: {passes} passed, {len(fails)} failed" + (f": {', '.join(fails)}" if fails else ""))
sys.exit(1 if fails else 0)
