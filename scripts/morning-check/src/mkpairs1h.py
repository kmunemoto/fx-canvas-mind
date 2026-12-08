#!/usr/bin/env python3
"""pairs1h-v18 (README.md v18): signal-alerts v51 (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, implemented without measuring
first) judges the MACD fade of all five pairs on their 1-hour chart, read as v40 to v42 read EUR/JPY's, AUD/JPY's and EUR/USD's (GMO's 1-hour
bars right after each hourly close and 3 and 5 minutes after; fresh 30 minutes; 601 bars from the kept day files of 40 days), at v49's 100%
(_shared/macd-fade.ts FADE_PCT 100, FADE_SHARE 1), under the '1h' id macdx_12_26_9_w600_1h_fade100of120_in_v15 (gold's since v50; a row's pair
tells them apart).

pairs1h-v18 is pairs1h-v11 (v41 and v42's statement of EUR/JPY, AUD/JPY and EUR/USD on v40's 1-hour form) with these changes, each counted on
the code lines only (a full-line comment, "--", is left as it is: the comments below the header are pairs1h-v11's, and the header says so); a
count that does not match stops the build:
  syms: the three pairs made the five (USD/JPY 1 and AUD/USD 5 added with v41's order and digits: USD/JPY 3, AUD/USD 5), each live_ms v51's
        go-live (LIVE) in place of v40's (1)
  the other macdx rows: every interval but the pair's own '1h' v15 rows, so that a pair's '5min' or '15min' row (v43 to v50's charts) shows in
        other_macdx_1h_rule_rows (1; as pairs4-v13's own count of the other ids)
  the share 0.96 -> 1 (8 times; at 1 the comparisons read m >= 1 * top and m <= 1 * bottom, the line at the share only when it is the edge
        itself, as mk100.py)
  the id macdx_12_26_9_w600_1h_fade96of120_in_v11 -> macdx_12_26_9_w600_1h_fade100of120_in_v15 (2 left after the other rows' change: the mails
        and the RUN row)
  the RUN row's name 'pairs1h.sql v11' -> 'pairs1h.sql v18' (1)
Afterwards no code line holds 0.96, fade96, v11's RUN name or v40's go-live.

usage: python3 -I mkpairs1h.py LIVE IN OUT
  LIVE  v51's go-live for the five pairs, epoch ms (src/build.sh v18)
  IN    pairs1h-v11.sql or pairs1h-v11.min.sql, as src/build.sh wrote it
"""
import re
import sys

ID11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
ID15 = "macdx_12_26_9_w600_1h_fade100of120_in_v15"
LIVE40 = "1795003200000"


def main(live, src, out):
    if not re.fullmatch(r"1[0-9]{12}", live):
        sys.exit(f"mkpairs1h: LIVE {live!r} is not an epoch in ms (13 digits)")
    text = open(src, encoding="utf-8").read()
    lines = text.split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    # syms: two code lines, the first two pairs and then EUR/USD (the .sql indents them, the .min.sql does not)
    first = [i for i in code if re.fullmatch(r"\s*\('EUR_JPY', 'EUR/JPY', 2, 1795003200000::bigint, 3\), \('AUD_JPY', 'AUD/JPY', 3, 1795003200000::bigint, 3\),", lines[i])]
    if len(first) != 1 or not re.fullmatch(r"\s*\('EUR_USD', 'EUR/USD', 4, 1795003200000::bigint, 5\)", lines[first[0] + 1]):
        sys.exit(f"mkpairs1h: the three-pair syms rows found {len(first)} times, want 1 (and EUR/USD's on the line after)")
    i = first[0]
    ind = re.match(r"\s*", lines[i]).group(0)
    lines[i] = f"{ind}('USD_JPY', 'USD/JPY', 1, {live}::bigint, 3), ('EUR_JPY', 'EUR/JPY', 2, {live}::bigint, 3), ('AUD_JPY', 'AUD/JPY', 3, {live}::bigint, 3),"
    lines[i + 1] = f"{ind}('EUR_USD', 'EUR/USD', 4, {live}::bigint, 5), ('AUD_USD', 'AUD/USD', 5, {live}::bigint, 5)"
    changes = [
        (
            re.escape(f"a.interval = '1h' and a.rule like 'macdx%' and a.rule <> '{ID11}'"),
            f"a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = '{ID15}')",
            1,
        ),
        (r"(?<![0-9.])0\.96::float8", "1::float8", 8),
        (re.escape(ID11), ID15, 2),
        (r"'pairs1h\.sql v11'", "'pairs1h.sql v18'", 1),
    ]
    for pat, new, want in changes:
        n = 0
        for j in code:
            lines[j], k = re.subn(pat, new, lines[j])
            n += k
        if n != want:
            sys.exit(f"mkpairs1h: {pat!r} made {n} times, want {want}")
    for pat in [r"(?<![0-9])0\.96(?![0-9])", r"fade96", r"'pairs1h\.sql v11'", LIVE40]:
        left = [lines[j] for j in code if re.search(pat, lines[j])]
        if left:
            sys.exit(f"mkpairs1h: {pat!r} left on a code line: {left[0][:200]}")
    if not out.endswith(".min.sql"):
        lines = [
            "-- pairs1h-v18 (README.md v18; signal-alerts v51, 2026-12-08, the owner: 「FX の通貨の判断を全部1時間足に変更して」, not measured first) is",
            "-- pairs1h-v11 with the five pairs in syms (USD/JPY and AUD/USD added, each live_ms v51's go-live, " + live + "), the other macdx rows",
            f"-- counted on every interval, the share 0.96 made 1 (v49's 100%), the id made {ID15} and the RUN name 'pairs1h.sql v18', by",
            "-- src/mkpairs1h.py, each change counted on the code lines. Every comment below this block is pairs1h-v11's: where it gives the share 96% or",
            f"-- fade96of120, read 100% and fade100of120; where it gives the id {ID11}, read {ID15}; where it",
            f"-- gives the three pairs, read the five; where it gives v40's go-live ({LIVE40}, 2026-11-18 12:00 UTC), read v51's ({live}). File, part",
            "-- and README section names (pairs-v11.sql, back2-v11, syms-pairs1h-v11.part, README.md v11.x) and the RUN name 'pairs1h.sql v11' in those",
            "-- comments are pairs1h-v11's own; this statement's RUN name is 'pairs1h.sql v18'. The 100% rule on the pairs' 1-hour chart has not been measured.",
        ] + lines
    with open(out, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"wrote {out}: {len(chr(10).join(lines))} chars, the syms rows and {len(changes)} changes made as counted")


main(sys.argv[1], sys.argv[2], sys.argv[3])
