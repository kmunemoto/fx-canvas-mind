#!/usr/bin/env python3
"""The teeth of morning-check v21's bench (README.md v21.3).
usage: python3 -I teeth21.py variants OUTDIR      writes the changed copies of pairs1h-v21.min.sql / gold1h-v21.min.sql (each change counted) and prints
                                                  "NAME KIND FILE" per line; each must give differences (check21.py exits 1) where the statement gives none
       python3 -I teeth21.py old PDB GDB          runs the statements sent before (prompt-v20's pairs1h-v18 and gold30-v20, sent up to key 20261220, and gold1h-v17)
                                                  on the keys 20261221 to 20270103 of the bench's rows (v55's, under the v16 id) and prints what they say: every v16
                                                  row an other row, and (pairs1h-v18, gold1h-v17) the close rule's entries missing; gold30-v20 finds no '30min' stored
                                                  row on the bench (NO_DATA: v55 no longer refreshes it either) and only counts the rows; exit 1 unless each shows it
(the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".)
"""
import json
import os
import re
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.join(HERE, "..")
P = open(os.path.join(TOP, "pairs1h-v21.min.sql"), encoding="utf-8").read()
G = open(os.path.join(TOP, "gold1h-v21.min.sql"), encoding="utf-8").read()
# the constants the statements were built with (src/build21.sh), for the teeth of check21.py's RUN check: a statement whose syms hold another V55_FIRST or
# GOLD_STATE_FIRST than build21.sh's (a minute later: no verdict changes for a V55_FIRST before the switch) must give differences, run without --v55 / --gst
B21 = open(os.path.join(TOP, "src", "build21.sh"), encoding="utf-8").read()
V55 = int(re.search(r"^V55_FIRST=([0-9]{13}) ", B21, re.M).group(1))
GST = int(re.search(r"^GOLD_STATE_FIRST=([0-9]{13}) ", B21, re.M).group(1))
VARIANTS = [
    # name, kind, [(old, new, count)]
    ("close_for_high_low", "pairs", [("(b.bh + a.ah) / 2 as h8, (b.bl + a.al) / 2 as l8,", "(b.bc + a.ac) / 2 as h8, (b.bc + a.ac) / 2 as l8,", 1)]),
    ("zp_ignored", "pairs", [("(f.tp > 0 and f.mp >= 1::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 1::float8 * f.bp) as p_bot", "false as p_top, false as p_bot", 1)]),
    ("zp_ignored", "gold", [("(f.tp > 0 and f.mp >= 1::float8 * f.tp) as p_top, (f.bp < 0 and f.mp <= 1::float8 * f.bp) as p_bot", "false as p_top, false as p_bot", 1)]),
    ("both_read_as_missing", "pairs", [("when l.g_top and l.g_bot then 'both'", "when l.g_top and l.g_bot then 'missing'", 1)]),
    ("both_read_as_missing", "gold", [("when d.a_top and d.a_bot then 'both'", "when d.a_top and d.a_bot then 'missing'", 1)]),
    ("without_the_ticks", "gold", [("from grun g cross join syms y", "from grun g cross join syms y where false", 1)]),
    ("without_twelve", "gold", [("'twelve'::text as src, 60 as k, h8, l8, d from us0 where ot >=", "'twelve'::text as src, 60 as k, h8, l8, d from us0 where false and ot >=", 1)]),
    # the bounds of v55's first minute and of gold's first in-bar judgment (E2, E5): each '<' made '<='; gold's state bounded at minute 30 of the bar (the first
    # build's bound, on v55's first minute) where a read state minute may be later (the fallback at minutes 31, 41, 51)
    ("v55_pairs_catch_up_le", "pairs", [("x.v55_ms < x.ot + 3600000 + 360000", "x.v55_ms <= x.ot + 3600000 + 360000", 1)]),
    ("v55_gold_state_le", "gold", [("y.gst_ms < x.ot + 3600000", "y.gst_ms <= x.ot + 3600000", 1)]),
    ("v55_gold_state_30", "gold", [("y.gst_ms < x.ot + 3600000", "y.gst_ms < x.ot + 1800000", 1)]),
    ("v55_gold_twelve_le", "gold", [("x.v55_ms < x.ot + 3600000 + 1800000", "x.v55_ms <= x.ot + 3600000 + 1800000", 1)]),
    # check21.py's RUN check: v55_first_utc and gold_state_first_utc must be the constants as built (src/build21.sh)
    ("run_v55_not_as_built", "pairs", [(f", {V55}::bigint, 359.999::float8)", f", {V55 + 60000}::bigint, 359.999::float8)", 5)]),
    ("run_v55_not_as_built", "gold", [(f"{V55}::bigint as v55_ms", f"{V55 + 60000}::bigint as v55_ms", 1)]),
    ("run_gst_not_as_built", "gold", [(f"{GST}::bigint as gst_ms", f"{GST + 60000}::bigint as gst_ms", 1)]),
]


def variants(out):
    os.makedirs(out, exist_ok=True)
    for name, kind, reps in VARIANTS:
        t = P if kind == "pairs" else G
        for old, new, count in reps:
            n = t.count(old)
            if n != count:
                sys.exit(f"teeth21 {name} {kind}: {old!r} found {n} times, want {count}")
            t = t.replace(old, new)
        f = os.path.join(out, f"{kind}-{name}.min.sql")
        with open(f, "w", encoding="utf-8") as o:
            o.write(t)
        print(name, kind, f)


def old(pdb, gdb):
    base = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres"))
    bad = 0
    for name, db, pairs in (("pairs1h-v18", pdb, ("USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD")), ("gold1h-v17", gdb, ("XAU/USD",)), ("gold30-v20", gdb, ("XAU/USD",))):
        text = open(os.path.join(TOP, f"{name}.min.sql"), encoding="utf-8").read()
        other = rows = missing = 0
        for s in range(1797800400000, 1799010000000, 86400000):
            if (s // 86400000 + 4) % 7 in (5, 6):  # the keys of Saturday and Sunday (START_MS on Friday and Saturday 21:00 UTC): not read by the Routine
                continue
            t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(s + 86400000))
            r = subprocess.run(base + ["-d", db, "-q", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\x1f"], input=t, capture_output=True, text=True, check=True)
            for ln in r.stdout.strip().split("\n"):
                rt, inst, bar, side, verdict, data = ln.split("\x1f")
                j = json.loads(data)
                if rt == "SUMMARY" and inst in pairs:
                    other += j["guard"]["other_macdx_1h_rows"]
                if rt == "LINE" and verdict == "missing":
                    missing += 1
            q = ("select count(*) from public.signal_alerts where kind = 'signal' and interval = '1h' and rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v16' and pair in ("
                 + ", ".join(f"'{p}'" for p in pairs) + f") and bar_time >= to_timestamp({s} / 1000.0) and bar_time < to_timestamp({s + 86400000} / 1000.0)")
            rows += int(subprocess.run(base + ["-d", db, "-At", "-c", q], capture_output=True, text=True, check=True).stdout.strip())
        ok = other == rows and rows > 0 and (missing > 0 or name == "gold30-v20")
        bad += 0 if ok else 1
        print(f"{'pass' if ok else 'FAIL'} {name} on v55's rows (keys 20261221 to 20270103, weekdays): other_macdx_1h_rule_rows {other} of {rows} v16 rows, close-rule entries missing {missing}")
    sys.exit(1 if bad else 0)


if sys.argv[1] == "variants":
    variants(sys.argv[2])
elif sys.argv[1] == "old":
    old(sys.argv[2], sys.argv[3])
else:
    sys.exit(__doc__)
