#!/usr/bin/env python3
"""gold30-v14 (README.md v15): gold's MACD fade on its 30-minute chart (signal-alerts v48, the owner 2026-12-02: 「金は30分足で判断して」, rule
macdx_12_26_9_w600_30min_fade96of120_in_v14) is gold-v12's statement (gold on the 15-minute chart under v12, with v12's switch from v40's 1-hour form) with the
15-minute chart's constants made the 30-minute chart's. Every change is listed below with the number of times it is made, on the code lines only (a full-line
comment, "--", is left as it is); a count that does not match stops the build. Afterwards no code line holds the 15-minute step, '15min', v12's id or its name.

usage: python3 -I mkgold30.py IN OUT
  IN   gold-v12's parts assembled (src/build.sh v15: header-gold30-v14, then gold-v12's parts, SQLNAME gold30.sql, the go-live markers as set there)
"""
import re
import sys

CHANGES = [
    # the bar's length: 15 minutes -> 30 minutes (the closure test, the switch's slots, the weekend window's close time, day_hours_missing, the forming bar, the usage day)
    (r"(?<![0-9])900000(?![0-9])", "1800000", 14),
    # the stored row, the mail rows, the subscriptions and the other macdx rows: '15min' -> '30min'
    (r"'15min'", "'30min'", 5),
    # the rule id (signal-alerts v48: v14 on the 30-minute chart, indicators.ts MACDH_FADE_VERSION_OF)
    (r"macdx_12_26_9_w600_15min_fade96of120_in_v12", "macdx_12_26_9_w600_30min_fade96of120_in_v14", 3),
    # the RUN row's name
    (r"'gold30\.sql v12'", "'gold30.sql v14'", 1),
    # the guard's words: the row's name and the window production judges a bar in (freshFor("30min"): 1 to 20 minutes after the close)
    (r"no XAU/USD 15min row", "no XAU/USD 30min row", 1),
    (r"as it was 1 to 15 minutes after the close", "as it was 1 to 20 minutes after the close", 1),
]
GONE = [r"(?<![0-9])900000(?![0-9])", r"15min", r"_v12\b", r"v12'"]


def main(src, out):
    text = open(src, encoding="utf-8").read()
    lines = text.split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in CHANGES:
        n = 0
        for i in code:
            lines[i], k = re.subn(pat, new, lines[i])
            n += k
        if n != want:
            sys.exit(f"mkgold30: {pat!r} made {n} times, want {want}")
    for pat in GONE:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mkgold30: {pat!r} left on a code line: {left[0][:200]}")
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"wrote {out}: {len(chr(10).join(lines))} chars, {len(CHANGES)} changes made as counted")


main(sys.argv[1], sys.argv[2])
