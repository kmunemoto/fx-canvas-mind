#!/usr/bin/env python3
"""gold1h-v17 (README.md v17): signal-alerts v50 (the owner, 2026-12-07: 「金の判断して1時間足にして」, implemented without measuring first) judges gold's MACD
fade on its 1-hour chart again, read as v40 to v47 read it (Twelve Data's 1-hour bars stored under '1h', judged from a minute after the close to 30 minutes after
it), at v49's 100% (_shared/macd-fade.ts FADE_PCT 100, FADE_SHARE 1), under v49's '1h' id macdx_12_26_9_w600_1h_fade100of120_in_v15 (no row held it before v50).

gold1h-v17 is gold-v11 (gold's 1-hour statement of v40 to v47, sent up to key 20261202) with these changes, each counted on the code lines only (a full-line
comment, "--", is left as it is: the comments below the header are gold-v11's, and the header says so); a count that does not match stops the build:
  the share 0.96 -> 1 (8 times; at 1 the comparisons read m >= 1 * top and m <= 1 * bottom, the line at the share only when it is the edge itself, as mk100.py)
  the id macdx_12_26_9_w600_1h_fade96of120_in_v11 -> macdx_12_26_9_w600_1h_fade100of120_in_v15 (3)
  the RUN row's name 'gold.sql v11' -> 'gold1h.sql v17' (1)
  live_ms, v40's go-live (2026-11-18 12:00 UTC) -> v50's (LIVE, the open of the first 1-hour bar v50 judged for gold: by the function's logs,
        the stored rows' read times and the code, README.md v17.4; v50's first answers had left net._http_response when it was set) (1)
  the other macdx rows: gold's '30min' rows too (v48 and v49's chart; on the switch day they are v49's rows before the switch, from the day after a finding) (1)
Afterwards no code line holds 0.96, fade96, v11's RUN name or v40's go-live.

usage: python3 -I mkgold1h.py LIVE IN OUT
  LIVE  v50's go-live for gold, epoch ms (src/build.sh v17)
  IN    gold-v11.sql or gold-v11.min.sql, as src/build.sh wrote it
"""
import re
import sys

ID11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
ID15 = "macdx_12_26_9_w600_1h_fade100of120_in_v15"


def changes(live):
    return [
        (r"(?<![0-9.])0\.96::float8", "1::float8", 8),
        (re.escape(ID11), ID15, 3),
        (r"'gold\.sql v11'", "'gold1h.sql v17'", 1),
        (r"(?<![0-9])1795003200000::bigint as live_ms", f"{live}::bigint as live_ms", 1),
        (
            re.escape(f"a.interval = '1h' and a.rule like 'macdx%' and a.rule <> '{ID15}'"),
            f"a.interval in ('1h', '30min') and a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = '{ID15}')",
            1,
        ),
    ]


GONE = [r"(?<![0-9])0\.96(?![0-9])", r"fade96", r"'gold\.sql v11'", r"1795003200000"]


def main(live, src, out):
    if not re.fullmatch(r"1[0-9]{12}", live):
        sys.exit(f"mkgold1h: LIVE {live!r} is not an epoch in ms (13 digits)")
    lines = open(src, encoding="utf-8").read().split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in changes(live):
        n = 0
        for i in code:
            lines[i], k = re.subn(pat, new, lines[i])
            n += k
        if n != want:
            sys.exit(f"mkgold1h: {pat!r} made {n} times, want {want}")
    for pat in GONE:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mkgold1h: {pat!r} left on a code line: {left[0][:200]}")
    # the full statement (not the .min.sql, which holds no comment and must start with "with") gets a header of its own above the one it was made from
    if not out.endswith(".min.sql"):
        lines = [
            "-- gold1h-v17 (README.md v17; signal-alerts v50, 2026-12-07, the owner: 「金の判断して1時間足にして」, not measured first) is gold-v11 with the share 0.96",
            f"-- made 1 (v49's 100%), the id made {ID15}, the RUN name 'gold1h.sql v17', live_ms made v50's",
            f"-- go-live ({live}) and the other macdx rows counted on '30min' too, by src/mkgold1h.py, each change counted on the code lines. Every comment",
            "-- below this block is gold-v11's: where it gives the share 96% or fade96of120, read 100% and fade100of120; where it gives the id",
            f"-- macdx_12_26_9_w600_1h_fade96of120_in_v11, read {ID15}; where it gives v40's go-live (1795003200000 or 2026-11-18 12:00 UTC),",
            f"-- read v50's ({live}). File, part and README section names (gold-v11.sql, back2-v11, README.md v11.x) are gold-v11's own; this",
            "-- statement's RUN name is 'gold1h.sql v17'. The line 'THE GO-LIVE CONSTANT IS NOT SET YET' below is gold-v11's and no longer true: the constant is set.",
            "-- The 100% rule on gold's 1-hour chart has not been measured.",
        ] + lines
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"wrote {out}: {len(chr(10).join(lines))} chars, {len(changes(live))} changes made as counted")


main(sys.argv[1], sys.argv[2], sys.argv[3])
