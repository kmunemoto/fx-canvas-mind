#!/usr/bin/env python3
"""The checks of stocks-v22 (README.md v22) before it is written; no edit is made. src/build22.sh assembles the statement (src/assemble.py) into a temporary file; this
script counts, on its code lines, what must stay (the rule's id, the switch, the window, the bar's open of each market, the RUN name) and what must be gone (v21's RUN
name, v54's id, any other bar key: a.bar_time read for a bar's length), and checks the markers (only {{START_MS}} and {{END_MS}}, once each), ASCII (the .min.sql whole,
every code line), the Routine's own check of step 2 (1) on the .min.sql (no word that writes or touches secrets outside string literals, no ";" outside them, starts
with "with", ends with a newline) and the size. A count that does not match stops it and writes nothing.
usage: python3 -I mk22.py IN OUT TOUCH_FROM_MS
"""
import re
import sys

ID10 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
# the Routine's step 2 (1) check (routine/prompt-v21.txt, the same in prompt-v22.txt): string literals blanked, then no such word
WORDS = re.compile(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b|\b(pg_|lo_|dblink|http|net\.)", re.I)
KEEP = [
    (re.escape(ID10), 3),
    (r"'stocks\.sql v22'", 1),
    (r"2700 as fresh_s", 1),
    # the open of the bar a row falls in: Tokyo's on the hour, New York's at half past it
    (re.escape("z.bt - case when z.pair like '%.T' then z.bt % 3600000 else (z.bt - 1800000) % 3600000 end as ot"), 1),
    # the row's own bar_time is read once for bt, twice for the range (and in the other ids' count, twice)
    (r"a\.bar_time", 5),
    (r"'bar_times_differ'", 2), (r"'bar_time_not_its_open'", 2),
]
GONE = [r"'stocks\.sql v21'", r"_in_v9\b", r"fade96", r"a\.bar_time at time zone"]


def main(argv):
    if len(argv) != 3:
        sys.exit(__doc__)
    src, out, frm = argv
    if frm != "1797800400000":
        sys.exit(f"mk22: TOUCH_FROM_MS {frm!r}, want 1797800400000 (FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC)")
    text = open(src, encoding="utf-8").read()
    code = [ln.strip() for ln in text.split("\n") if ln.strip() and not ln.strip().startswith("--")]
    for pat in GONE:
        left = [ln for ln in code if re.search(pat, ln)]
        if left:
            sys.exit(f"mk22: {pat!r} left on a code line: {left[0][:200]}")
    for pat, want in KEEP + [(re.escape(f"{frm}::bigint as from_ms"), 1)]:
        n = sum(len(re.findall(pat, ln)) for ln in code)
        if n != want:
            sys.exit(f"mk22: {pat!r} on {n} places of the code, want {want}")
    markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", text))
    if markers != ["{{END_MS}}", "{{START_MS}}"]:
        sys.exit(f"mk22: markers {markers}, want {{{{START_MS}}}} and {{{{END_MS}}}} once each")
    if not all(ln.isascii() for ln in code):
        sys.exit("mk22: non-ASCII text on a code line")
    if out.endswith(".min.sql"):
        if not text.isascii():
            sys.exit("mk22: non-ASCII text in the .min.sql")
        t = text.replace("{{START_MS}}", "1797800400000").replace("{{END_MS}}", "1797886800000")
        q = re.sub(r"'(?:[^']|'')*'", "''", t)
        w = WORDS.search(q)
        if not (t.startswith("with") and t.endswith("\n") and "{{" not in t and ";" not in q and not w):
            sys.exit(f"mk22: the Routine's step 2 (1) would refuse it: {w.group(0) if w else 'shape (with / newline / ;)'}")
        if len(t) > 14000:
            sys.exit(f"mk22: {len(t)} characters, more than 14,000 (stocks-v21 is 9,223)")
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {out}: {len(text)} chars, {len(KEEP) + 1} kept as counted")


main(sys.argv[1:])
