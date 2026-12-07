#!/usr/bin/env python3
"""v16 (README.md v16): signal-alerts v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」, implemented without
measuring first) judges every MACD fade email at 100% of the pane's edge (_shared/macd-fade.ts FADE_PCT 100, FADE_SHARE 1): the first closed bar where the
MACD line is itself the edge (the highest or the lowest of the line, the signal line, the histogram and 0 over the newest 120 bars) after a closed bar where
it was not. The charts, the reads and the subscriptions are v48's; the ids are new ('macdx' v15, 'stockmacd' v9, tag fade100of120).

Each v16 statement is the v15 statement of the same chart with the share 0.96 made 1 and the ids made v49's, nothing else:
  pairs4    pairs4-v13 (the four pairs on the 5-minute chart)  -> pairs4-v15
  eurjpy15  eurjpy15-v12 (EUR/JPY on the 15-minute chart)      -> eurjpy15-v15
  gold30    gold30-v14 (gold on the 30-minute chart)            -> gold30-v15
  stocks    stocks-v13 (the shares, each on its own chart)      -> stocks-v16
Every change is listed below with the number of times it is made, on the code lines only (a full-line comment, "--", is left as it is: the comments below
each header are the v15 statement's, and the header says so); a count that does not match stops the build. Afterwards no code line holds 0.96, fade96 or
the v15 statement's RUN name.

At 1 the comparisons read m >= 1 * top (top > 0) and m <= 1 * bottom (bottom < 0): the double 1 times a double is that double, so the line is at the
share exactly when it is the edge itself (the top and the bottom are the highest and the lowest of a set that holds m), as the function's closeEntryAt at
FADE_SHARE 1.

usage: python3 -I mk100.py KIND IN OUT
  KIND  pairs4, eurjpy15, gold30 or stocks
  IN    the v15 statement (.sql or .min.sql) of that kind, as src/build.sh wrote it
"""
import re
import sys

SHARE = (r"(?<![0-9.])0\.96::float8", "1::float8", 8)
CHANGES = {
    "pairs4": [
        SHARE,
        (r"macdx_12_26_9_w600_5min_fade96of120_in_v13", "macdx_12_26_9_w600_5min_fade100of120_in_v15", 4),
        (r"'pairs4\.sql v13'", "'pairs4.sql v15'", 1),
    ],
    "eurjpy15": [
        SHARE,
        (r"macdx_12_26_9_w600_15min_fade96of120_in_v12", "macdx_12_26_9_w600_15min_fade100of120_in_v15", 3),
        (r"'eurjpy15\.sql v12'", "'eurjpy15.sql v15'", 1),
    ],
    "gold30": [
        SHARE,
        (r"macdx_12_26_9_w600_30min_fade96of120_in_v14", "macdx_12_26_9_w600_30min_fade100of120_in_v15", 3),
        (r"'gold30\.sql v14'", "'gold30.sql v15'", 1),
    ],
    "stocks": [
        (r"stockmacd_12_26_9_w600_15min_fade96of120_in_v5", "stockmacd_12_26_9_w600_15min_fade100of120_in_v9", 4),
        (r"stockmacd_12_26_9_w600_1h_fade96of120_in_v6", "stockmacd_12_26_9_w600_1h_fade100of120_in_v9", 9),
        (r"stockmacd_12_26_9_w600_5min_fade96of120_in_v7", "stockmacd_12_26_9_w600_5min_fade100of120_in_v9", 6),
        (r"stockmacd_12_26_9_w600_30min_fade96of120_in_v8", "stockmacd_12_26_9_w600_30min_fade100of120_in_v9", 6),
        (r"'stocks\.sql v13'", "'stocks.sql v16'", 1),
    ],
}
GONE = [r"(?<![0-9])0\.96(?![0-9])", r"fade96", r"\.sql v1[234]'"]


def main(kind, src, out):
    if kind not in CHANGES:
        sys.exit(f"mk100: kind {kind!r}, not one of {', '.join(CHANGES)}")
    lines = open(src, encoding="utf-8").read().split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in CHANGES[kind]:
        n = 0
        for i in code:
            lines[i], k = re.subn(pat, new, lines[i])
            n += k
        if n != want:
            sys.exit(f"mk100 {kind}: {pat!r} made {n} times, want {want}")
    for pat in GONE:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mk100 {kind}: {pat!r} left on a code line: {left[0][:200]}")
    # the full statement (not the .min.sql, which holds no comment and must start with "with") gets a header of its own above the one it was made from
    if not out.endswith(".min.sql"):
        name = out.rsplit("/", 1)[-1][: -len(".sql")]
        made = src.rsplit("/", 1)[-1][: -len(".sql")]
        ids = "'stockmacd' v9" if kind == "stocks" else "'macdx' v15"
        lines = [
            f"-- {name} (README.md v16; signal-alerts v49, 2026-12-06, the owner: the emails judged at 100% instead of 96%, not measured first) is {made} with the",
            "-- share 0.96 made 1 (the MACD line is at the share only when it is itself the edge of the newest 120 bars' pane) and the ids and the RUN name made v49's",
            f"-- ({ids}, tag fade100of120), by src/mk100.py, each change counted on the code lines. Every comment below this block is {made}'s: where it says 96%,",
            "-- fade96of120 or the old version numbers, read 100%, fade100of120 and v49's ids. The 100% rule has not been measured.",
        ] + lines
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"wrote {out}: {len(chr(10).join(lines))} chars, {len(CHANGES[kind])} changes made as counted")


main(sys.argv[1], sys.argv[2], sys.argv[3])
