#!/usr/bin/env python3
"""gold15-v19 (README.md v19): signal-alerts v52 (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, implemented without measuring first) judges gold's
MACD fade on its 15-minute chart BESIDE its 1-hour chart (which stays as v50 made it): Twelve Data's 15-minute series stored in public.live_chart_fallback under
(XAU/USD, '15min'), judged from a minute after the close until the next close (the newest close only, minutes 1 to 14), at v49's 100% (_shared/macd-fade.ts
FADE_PCT 100, FADE_SHARE 1), under the '15min' v15 id macdx_12_26_9_w600_15min_fade100of120_in_v15 (EUR/JPY's under v49 and v50; a row's pair tells them apart).

gold15-v19 is gold-v12 (gold on the 15-minute chart under v12 with v12's switch from v40's 1-hour form; never sent, a record) built from gold-v12's parts as
gold30-v14 was (src/build.sh v15 and v19: header-gold15-v19, SQLNAME gold15.sql, RUN_OTHER_PAIRS empty; the two go-live markers are left in by assemble.py and
set here), with these changes, each counted on the code lines only (a full-line comment, "--", is left as it is: the comments below the header are gold-v12's, and
the header says so); a count that does not match stops the build and writes nothing:
  live_ms: the marker GO_LIVE_MS_GOLD -> LIVE, the open of the first 15-minute bar v52 judged for gold (1)
  end_1h_ms: the marker END_1H_MS_GOLD -> LIVE as well (1). Gold's 1-hour chart is not switched off by v52, so the end of "the 1-hour form" is not a real end
        here: with end_1h_ms = live_ms the switch's fields are 0 on every day (no 15-minute slot is at or after live_ms and before it, or at or after it and
        ending at or before it), as eurjpy15-v12's end_1h_ms = live_ms (README.md v14.1)
  the share 0.96 -> 1 (8 times; at 1 the comparisons read m >= 1 * top and m <= 1 * bottom, the line at the share only when it is the edge itself, as mk100.py)
  the id macdx_12_26_9_w600_15min_fade96of120_in_v12 -> macdx_12_26_9_w600_15min_fade100of120_in_v15 (3: the mails, the other rows, the RUN row)
  the RUN row's name 'gold15.sql v12' -> 'gold15.sql v19' (1)
  othr (other_macdx_1h_rule_rows): gold's '1h' rows under the '1h' v15 id are not "other" rows: v52 writes them on gold's 1-hour chart every hour it has an entry
        (gold1h-v17 recounts them); without this every such row would show as other_macdx_1h_rule_rows on every day (1)
  late1h (macdx_1h_rows_after_end_1h): the same rows are not "1-hour rows after the end" either; a '1h' row of another id after live_ms still is (1)
Afterwards no code line holds 0.96, fade96, the v12 id or its RUN name, and the whole text holds no marker but START_MS and END_MS (once each). The stored row
read stays (XAU/USD, '15min') and the bar's length 15 minutes (counted as kept, below).

usage: python3 -I mkgold15.py LIVE IN OUT
  LIVE  v52's go-live for gold's 15-minute chart, epoch ms (src/build.sh v19)
  IN    gold-v12's parts assembled (src/build.sh v19), the .sql (with header-gold15-v19) or the .min.sql
"""
import re
import sys

ID12 = "macdx_12_26_9_w600_15min_fade96of120_in_v12"
ID15 = "macdx_12_26_9_w600_15min_fade100of120_in_v15"
ID1H = "macdx_12_26_9_w600_1h_fade100of120_in_v15"


def changes(live):
    return [
        (r"\{\{GO_LIVE_MS_GOLD\}\}::bigint as live_ms", f"{live}::bigint as live_ms", 1),
        (r"\{\{END_1H_MS_GOLD\}\}::bigint as end_1h_ms", f"{live}::bigint as end_1h_ms", 1),
        (r"(?<![0-9.])0\.96::float8", "1::float8", 8),
        (re.escape(ID12), ID15, 3),
        (r"'gold15\.sql v12'", "'gold15.sql v19'", 1),
        (
            re.escape(f"a.interval in ('1h', '15min') and a.rule like 'macdx%' and not (a.interval = '15min' and a.rule = '{ID15}')"),
            f"a.interval in ('1h', '15min') and a.rule like 'macdx%' and not (a.interval = '15min' and a.rule = '{ID15}') and not (a.interval = '1h' and a.rule = '{ID1H}')",
            1,
        ),
        (
            r"(where a\.kind = 'signal' and a\.interval = '1h' and a\.rule like 'macdx%')$",
            rf"\1 and a.rule <> '{ID1H}'",
            1,
        ),
    ]


# left on no code line afterwards
GONE = [r"(?<![0-9])0\.96(?![0-9])", r"fade96", r"_v12\b", r"'gold15\.sql v12'", r"\{\{(GO_LIVE_MS_GOLD|END_1H_MS_GOLD|RUN_OTHER_PAIRS|SQLNAME)\}\}"]
# kept as gold-v12 has them (the 15-minute chart): counted on the code lines
KEEP = [
    (r"f\.pair = 'XAU/USD' and f\.interval = '15min'", 1),  # the stored row read: (XAU/USD, '15min')
    (r"'15min'", 5),  # the stored row, the mail rows, the subscriptions and the other macdx rows (twice)
    (r"(?<![0-9])900000(?![0-9])", 14),  # the bar's length, 15 minutes
    (re.escape(ID15), 3),
    (re.escape(ID1H), 2),
    (r"'gold15\.sql v19'", 1),
    (r"1::float8", 8),
    (r"as it was 1 to 15 minutes after the close", 1),  # the guard's note: the window production judges a gold 15-minute bar in
]


def main(live, src, out):
    if not re.fullmatch(r"1[0-9]{12}", live):
        sys.exit(f"mkgold15: LIVE {live!r} is not an epoch in ms (13 digits)")
    if int(live) % 900000:
        sys.exit(f"mkgold15: LIVE {live} is not on the 15-minute grid")
    lines = open(src, encoding="utf-8").read().split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in changes(live):
        n = 0
        for i in code:
            lines[i], k = re.subn(pat, new, lines[i])
            n += k
        if n != want:
            sys.exit(f"mkgold15: {pat!r} made {n} times, want {want}")
    for pat in GONE:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mkgold15: {pat!r} left on a code line: {left[0][:200]}")
    for pat, want in KEEP:
        n = sum(len(re.findall(pat, lines[i])) for i in code)
        if n != want:
            sys.exit(f"mkgold15: {pat!r} on {n} places of the code, want {want}")
    text = "\n".join(lines)
    markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", text))
    if markers != ["{{END_MS}}", "{{START_MS}}"]:
        sys.exit(f"mkgold15: markers {markers}, want {{{{START_MS}}}} and {{{{END_MS}}}} once each")
    if out.endswith(".min.sql"):
        if not text.startswith("with recursive\n"):
            sys.exit("mkgold15: the .min.sql does not start with 'with recursive'")
    else:
        # the full statement starts with its own header (header-gold15-v19.part), and that header gives the same LIVE as build.sh
        if not lines[0].startswith("-- gold15-v19.sql  -  "):
            sys.exit("mkgold15: the .sql does not start with header-gold15-v19.part")
        head = [ln for ln in lines[: code[0]] if ln.startswith("--")]
        if not any(live in ln for ln in head):
            sys.exit(f"mkgold15: the header does not give LIVE {live} (header-gold15-v19.part and build.sh disagree)")
    if not text.isascii():
        sys.exit("mkgold15: the statement is not ASCII")
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {out}: {len(text)} chars, {len(changes(live))} changes made as counted, {len(KEEP)} kept as counted")


main(sys.argv[1], sys.argv[2], sys.argv[3])
