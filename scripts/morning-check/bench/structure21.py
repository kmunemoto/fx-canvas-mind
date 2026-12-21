#!/usr/bin/env python3
"""The structure of the v21 statements (README.md v21.3), no database: for pairs1h-v21, gold1h-v21 and stocks-v21, the .min.sql is ASCII, is the .sql with its comments,
blank lines and indentation stripped, holds the markers {{START_MS}} and {{END_MS}} once each and no other, has no ";" outside string literals and passes the
Routine's own check of step 2 (1), its regular expression taken from routine/prompt-v21.txt itself (the numbers of key 20261221, the first v21 day, in place of the
markers); the rule ids and the constants counted (src/build21.sh's TOUCH_FROM_MS, V55_FIRST and, gold, GOLD_STATE_FIRST in syms, each by its place; the weekend
window on the bars' hour grid in fx2; gold's daily hour off left out of hj2); each of src/mk21.py's edits there; no id or constant of v54 or older and no constant of
the first switch (1797541200000) on a code line; the size (about 40,000 characters at most); src/build21.sh's parts all in src/; and src/mk21.py's refusals of
GOLD_STATE_FIRST (run on its constants only, which it checks before it reads a file): while GOLD_STATE_READ is 0 the plan's minute only, and no value at all when
gold's first minute (the later of V55_FIRST and 2026-12-20 23:00 UTC) is at minute 30 to 51 of an hour (production can make the state at the next of minutes 31,
41, 51 from a stored '1h' row fetched after the hour opened, or at minute 1 of the next hour: no plan); with GOLD_STATE_READ 1 any minute in its bounds.
usage: python3 -I structure21.py
Exit 1 on any problem.
"""
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.join(HERE, "..")
problems = []
prompt = open(os.path.join(TOP, "routine", "prompt-v21.txt"), encoding="utf-8").read()
m = re.search(r"w = re\.search\(r'(.*?)', q, re\.I\)", prompt)
WORDS = re.compile(m.group(1), re.I)
b21 = open(os.path.join(TOP, "src", "build21.sh"), encoding="utf-8").read()
FROM = re.search(r"^FROM=([0-9]{13}) ", b21, re.M).group(1)
V55 = re.search(r"^V55_FIRST=([0-9]{13}) ", b21, re.M).group(1)
GST = re.search(r"^GOLD_STATE_FIRST=([0-9]{13}) ", b21, re.M).group(1)
for parts in re.findall(r'^[PG]_PARTS="(.*)"$', b21, re.M):
    for p in parts.split():
        if not os.path.exists(os.path.join(TOP, "src", p)):
            problems.append(f"build21.sh: part {p} not in src/")
for p in ("header-pairs1h-v21.part", "header-gold1h-v21.part", "header-stocks-v21.part", "stocks-v21.part"):
    if not os.path.exists(os.path.join(TOP, "src", p)):
        problems.append(f"part {p} not in src/")


def strip(text):
    return "\n".join(ln.strip() for ln in text.split("\n") if ln.strip() and not ln.strip().startswith("--")) + "\n"


EDITS = {
    "pairs1h": ["(b.bh + a.ah) / 2 as h8, (b.bl + a.al) / 2 as l8, b.bc, a.ac, b.bh, b.bl, a.ah, a.al", "select symbol, ot, seq, m8, h8, l8, bc, ac, bh, bl, ah, al,",
                "m.bc, m.ac, m.bh, m.bl, m.ah, m.al", "'gmo'::text as src, 60 as k, h8, l8, d from us", "bc as paid_sell, bh, bl, ah, al from us"],
    "gold1h": ["(select count(*) from us0) as closed_bars,", "(select max(ot) from us0) as newest_closed_ot,", "(select 1 from us0 where us0.ot = h.ot_h)",
               "'minutes_in_day', (select count(*) from gmin)", "'phantom_bar_utc', (select to_char(", "v55 caught each bar up 1 to 30 minutes after its close on Twelve Data"],
    "stocks": [],
}
# the weekend window (isPossiblyClosed) on the bars' hour grid, in touch-v21's fx2: the open (ib) and the close (cu)
WK = "not (c.q >= 162000000 and c.q < 338400000) as ib, not (c.q >= 158400000 and c.q < 334800000) as cu"
COUNTS = {
    "pairs1h": [("macdx_12_26_9_w600_1h_fade100of120_in_v16", 3), (f"{FROM}::bigint, ", 5), (f", {V55}::bigint, 359.999::float8)", 5), ("'pairs1h.sql v21'", 1),
                ("'rule_kind', 'touch'", 1), (WK, 1)],
    "gold1h": [("macdx_12_26_9_w600_1h_fade100of120_in_v16", 3), (f"{FROM}::bigint as live_ms", 1), (f"{V55}::bigint as v55_ms", 1), (f"{GST}::bigint as gst_ms", 1),
               ("'gold1h.sql v21'", 1), ("'rule_kind', 'touch'", 1), ("'gold_state_first_utc'", 1), ("y.gst_ms", 3), (WK, 1),
               ("where not (h % 604800000 >= 162000000 and h % 604800000 < 338400000) and extract(hour from to_timestamp(h / 1000.0) at time zone 'America/New_York') <> 17", 1)],
    "stocks": [("stockmacd_12_26_9_w600_1h_fade100of120_in_v10", 3), (f"{FROM}::bigint as from_ms", 1), ("'stocks.sql v21'", 1), ("2700 as fresh_s", 1)],
}
GONE = [r"_in_v15\b", r"_in_v9\b", r"fade96", r"(?<![0-9])0\.96(?![0-9])", r"1796724000000", r"1796652000000", r"1796994000000", r"1796961000000", r"1795003200000",
        r"'pairs1h\.sql v18'", r"'gold1h\.sql v17'", r"'stocks\.sql v20'", r"1797541200000"]
sizes = {}
for name in ("pairs1h", "gold1h", "stocks"):
    full = open(os.path.join(TOP, f"{name}-v21.sql"), encoding="utf-8").read()
    mini = open(os.path.join(TOP, f"{name}-v21.min.sql"), encoding="utf-8").read()
    if not mini.isascii():
        problems.append(f"{name}-v21.min.sql: not ASCII")
    if strip(full) != mini:
        problems.append(f"{name}-v21.min.sql: not the .sql stripped")
    if sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", mini)) != ["{{END_MS}}", "{{START_MS}}"]:
        problems.append(f"{name}-v21.min.sql: markers {re.findall(r'[{][{][A-Za-z0-9_]+[}][}]', mini)}")
    t = mini.replace("{{START_MS}}", "1797800400000").replace("{{END_MS}}", "1797886800000")
    q = re.sub(r"'(?:[^']|'')*'", "''", t)
    w = WORDS.search(q)
    if not (t.startswith("with") and t.endswith("\n") and "{{" not in t and ";" not in q and not w):
        problems.append(f"{name}-v21.min.sql: the Routine's step 2 (1) would refuse it ({w.group(0) if w else 'shape'})")
    for e in EDITS[name]:
        if mini.count(e) != 1:
            problems.append(f"{name}-v21.min.sql: the edit {e[:60]!r} found {mini.count(e)} times")
    for pat, n in COUNTS[name]:
        if mini.count(pat) != n:
            problems.append(f"{name}-v21.min.sql: {pat!r} {mini.count(pat)} times, want {n}")
    for pat in GONE:
        if re.search(pat, mini):
            problems.append(f"{name}-v21.min.sql: {pat!r} on a code line")
    sizes[name] = (len(mini), len(full))
    if len(mini) > 42000:
        problems.append(f"{name}-v21.min.sql: {len(mini)} characters")
# src/mk21.py's refusals of GOLD_STATE_FIRST: (V55_FIRST, GOLD_STATE_FIRST, GOLD_STATE_READ, taken). A value taken passes the constants and stops at the first
# edit (the input is empty: "made 0 times"); a value refused stops before it with "mk21: ...". Nothing is written either way.
G23, MN, HR = 1797807600000, 60000, 3600000
MK_CASES = [
    (1797643800000, G23 + MN, "0", True),              # the plan: v55 12/19 01:30 (before the switch) -> 12/20 23:01
    (1797643800000, G23 + 11 * MN, "0", False),        # not the plan's minute
    (1797643800000, G23 + 11 * MN, "1", True),         # read
    (1797643800000, G23 - MN, "1", False),             # before gold's first bar of trading
    (G23 + 29 * MN, G23 + 29 * MN, "0", True),         # v55 23:29 -> 23:29 (the Twelve Data loop's read, still due)
    (G23 + 30 * MN, G23 + HR + MN, "0", False),        # v55 23:30: no plan (the fallback at 31, 41 or 51, or 00:01)
    (G23 + 30 * MN, G23 + 31 * MN, "0", False),
    (G23 + 30 * MN, G23 + HR + MN, "1", True),         # read: 00:01
    (G23 + 35 * MN, G23 + 41 * MN, "1", True),         # read: 23:41, the fallback at minute 41 (earlier than the next hour)
    (G23 + 51 * MN, G23 + HR + MN, "0", False),        # v55 23:51: no plan
    (G23 + 52 * MN, G23 + HR + MN, "0", True),         # v55 23:52 -> 00:01 (no read makes the state after minute 51)
    (G23 + HR + 35 * MN, G23 + HR + 41 * MN, "0", False),  # v55 12/21 00:35: no plan
    (G23 + HR + 35 * MN, G23 + HR + 41 * MN, "1", True),
]
mk_ok = 0
for v, g, r, taken in MK_CASES:
    p = subprocess.run([sys.executable, "-I", os.path.join(TOP, "src", "mk21.py"), "gold", os.devnull, os.devnull, FROM, str(v), str(g), r],
                       capture_output=True, text=True)
    out = (p.stdout + p.stderr).strip()
    got = "made 0 times" in out and not out.startswith("mk21: ")
    if p.returncode == 0 or got != taken or (not taken and not out.startswith("mk21: ")):
        problems.append(f"mk21.py with V55_FIRST {v}, GOLD_STATE_FIRST {g}, GOLD_STATE_READ {r}: {'taken' if got else 'refused'}, want {'taken' if taken else 'refused'} ({out[:160]})")
    else:
        mk_ok += 1
print(f"mk21.py's refusals of GOLD_STATE_FIRST: {mk_ok} of {len(MK_CASES)} as expected")
print("characters (.min.sql, .sql):", sizes, f"TOUCH_FROM_MS {FROM}, V55_FIRST {V55}, GOLD_STATE_FIRST {GST}")
print(f"structure21: problems {len(problems)}" + ("".join("\n  " + p for p in problems)))
sys.exit(1 if problems else 0)
