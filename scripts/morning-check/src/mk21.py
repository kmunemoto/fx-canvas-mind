#!/usr/bin/env python3
"""The v21 statements (README.md v21): signal-alerts v55 (2026-12-17, the owner: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。
…すべてそれに変えて。」 and 「金は1時間足で判断して」, both implemented without measuring first) judges the MACD fade WHILE the bar forms (the touch rule), the five
pairs and gold on their 1-hour charts and every share, from the bars that open at or after FADE_TOUCH_FROM_MS (2026-12-20 21:00 UTC, Sunday, key 20261221: the
start of the week, the owner's choice of 2026-12-18 after the release missed 2026-12-17 21:00 UTC; v55 released over the weekend, before the switch).

src/build21.sh assembles each statement from its parts (src/assemble.py) into a temporary file; this script makes the counted edits on it and writes the statement:
  pairs  (pairs1h-v21) the edits of front-pairs-v9.part's code lines (P1-P5: the merged bar's own BID and ASK highs and lows carried to us and paid, and hsrc's k);
  gold   (gold1h-v21)  the edits of guard-gold.part's code lines (G1-G3: the stored row's closed bars are us0, us holds the phantom bar too; G4: the minutes in the guard;
                       G5: the guard's note);
  stocks (stocks-v21)  no edit.
Each edit is a pattern on a code line without its indentation (the .sql's code lines are the .min.sql's, indented; a comment line, "--", is never touched), found
exactly the counted number of times; a count that does not match stops it and writes nothing. Then, on every statement: the counts of what must stay (the rule id,
GMO's '1hour', the constants in syms) and of what must be gone (v54's and older ids and constants, 0.96, the v18 / v17 / v20 RUN names); the markers (only
{{START_MS}} and {{END_MS}}, once each); ASCII (the .min.sql whole, every code line); the Routine's own check of step 2 (1) on the .min.sql (no word that writes or
touches secrets outside string literals, no ";" outside them, starts with "with", ends with a newline); the size.
usage: python3 -I mk21.py KIND IN OUT TOUCH_FROM_MS V55_FIRST_MS GOLD_STATE_FIRST_MS GOLD_STATE_READ
  TOUCH_FROM_MS        1797800400000 (FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC)
  V55_FIRST_MS         the minute v55 first answered, epoch ms: a whole minute from 2026-12-18 21:00 UTC (1797627600000: the markets shut after v54's last trading
                       day, Friday 2026-12-18; a release before it would leave Friday's last bars of key 20261218 judged by neither version) to the end of key
                       20261221 (1797886799999: a release that slipped past the first v21 day is not to be installed as it is). Planned before the switch (Saturday
                       2026-12-19); every value up to 2026-12-20 22:00 UTC gives the same verdicts
  GOLD_STATE_FIRST_MS  the minute gold's minute check first judged a bar, epoch ms: a whole minute from the later of V55_FIRST_MS and 2026-12-20 23:00 UTC
                       (1797807600000: gold's first bar of trading after the switch; no gold minute is recorded while gold is shut, so its Sunday 21:00 and 22:00 UTC
                       bars are caught up only) to the end of key 20261222 (1797973199999, a day past the last V55_FIRST allowed); while GOLD_STATE_READ is 0 (not
                       read from production) it must be the plan's minute worked out from V55_FIRST_MS (gold_state_planned), and there is no plan (GOLD_STATE_READ
                       must be 1) when the later of V55_FIRST_MS and 2026-12-20 23:00 UTC is at minute 30 to 51 of an hour: the state can then come EARLIER than
                       the next hour, at the next of minutes 31, 41, 51, whenever the stored '1h' row was fetched after the hour opened (gold_state_planned)
  GOLD_STATE_READ      1 when GOLD_STATE_FIRST_MS was read from production, else 0
"""
import re
import sys

ID16 = "macdx_12_26_9_w600_1h_fade100of120_in_v16"
ID10 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
# the Routine's step 2 (1) check (routine/prompt-v20.txt, the same in prompt-v21.txt): string literals blanked, then no such word
WORDS = re.compile(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b|\b(pg_|lo_|dblink|http|net\.)", re.I)


# 2026-12-20 23:00 UTC: gold's first bar of trading after the switch (gold opens at 23:00 UTC on Sunday in US winter time; no minute is recorded while it is shut,
# index.ts goldTicks and live-chart isPossiblyClosedFor), the first bar gold's minute check can judge
GOLD_OPEN_MS = 1797807600000


def gold_state_planned(v55):
    """the minute gold's minute check first judges a bar by the plan (no failed read, gold's '1h' follow row there), from t = the later of v55's first minute and
    gold's first bar of trading after the switch (GOLD_OPEN_MS): the Twelve Data loop makes the bar's state at t when that is minute 1 to 29 of the hour
    (twelveCloseDue: 1 to 30 minutes after the close), at minute 1 when it is minute 0, and at minute 1 of the next hour when it is minute 52 to 59 (the close
    before is no longer due, and no read makes the forming bar's state after minute 51). None, NO PLAN, when t is minute 30 to 51: the close before is no longer
    due, but index.ts fadeStateMade, past the loop's window, reads the stored live_chart_fallback XAU/USD '1h' row at minutes 31, 41 and 51 and makes the state
    from it whenever the row was fetched at or after the bar's open (its newest closed bar the one right before): the app's live chart refreshes that row (at most
    every 30 minutes, FALLBACK_TTL_MS) while someone views gold's 1-hour chart, and v54 at minutes 1 to 29 when another rule follows that chart. So the state can
    come EARLIER than minute 1 of the next hour, at the next of minutes 31, 41, 51 (t's own minute when it is one of them), or at minute 1 of the next hour, and
    nothing in the code tells which: GOLD_STATE_FIRST must be read from production (GOLD_STATE_READ 1; main refuses 0 then). A release before the switch:
    2026-12-20 23:01 UTC"""
    t = max(v55, GOLD_OPEN_MS)
    h0 = t // 3600000 * 3600000
    m = (t - h0) // 60000
    if 30 <= m <= 51:
        return None
    return t + 60000 if m == 0 else t if m <= 29 else h0 + 3600000 + 60000


def edits(kind):
    if kind == "pairs":
        return [
            (r"^\(b\.bh \+ a\.ah\) / 2 as h8, \(b\.bl \+ a\.al\) / 2 as l8, b\.bc, a\.ac$", "(b.bh + a.ah) / 2 as h8, (b.bl + a.al) / 2 as l8, b.bc, a.ac, b.bh, b.bl, a.ah, a.al", 1),
            (r"^select symbol, ot, seq, m8, h8, l8, bc, ac,$", "select symbol, ot, seq, m8, h8, l8, bc, ac, bh, bl, ah, al,", 1),
            (r"^select m\.symbol, m\.ot, m\.seq, m\.m8, y\.d, m\.h8, m\.l8, m\.bc, m\.ac$", "select m.symbol, m.ot, m.seq, m.m8, y.d, m.h8, m.l8, m.bc, m.ac, m.bh, m.bl, m.ah, m.al", 1),
            (r"^hsrc as \(select symbol, ot, 'gmo'::text as src, h8, l8, d from us where", "hsrc as (select symbol, ot, 'gmo'::text as src, 60 as k, h8, l8, d from us where", 1),
            (r"^paid as \(select symbol, ot, ac as paid_buy, bc as paid_sell from us where", "paid as (select symbol, ot, ac as paid_buy, bc as paid_sell, bh, bl, ah, al from us where", 1),
        ]
    if kind == "gold":
        return [
            (r"^\(select count\(\*\) from us\) as closed_bars,$", "(select count(*) from us0) as closed_bars,", 1),
            (r"^\(select max\(ot\) from us\) as newest_closed_ot,$", "(select max(ot) from us0) as newest_closed_ot,", 1),
            (r"^\(select count\(\*\) from hj h where not exists \(select 1 from us where us\.ot = h\.ot_h\)\) as missing_judgeable_hours,$",
             "(select count(*) from hj h where not exists (select 1 from us0 where us0.ot = h.ot_h)) as missing_judgeable_hours,", 1),
            (r"^'subscriptions', coalesce\(sb\.n, 0\), 'other_macdx_1h_rows', coalesce\(ot\.n, 0\),$",
             "'subscriptions', coalesce(sb.n, 0), 'other_macdx_1h_rows', coalesce(ot.n, 0),\n"
             "'minutes_in_day', (select count(*) from gmin), 'hours_with_minutes', (select count(distinct ot) from gmin),\n"
             "'inbar_hours_without_minutes', (select count(*) from hj2 h where not exists (select 1 from gmin m where m.ot = h.ot_h)),\n"
             "'phantom_bar_utc', (select to_char(to_timestamp(min(ot) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from ph),", 1),
            (r"'note', 'latest stored row: production judged each bar on the row as it was about 1 minute after the close'\) as guard$",
             "'note', 'latest stored row: v55 caught each bar up 1 to 30 minutes after its close on Twelve Data; while it formed it judged gold_tick_bars minutes') as guard", 1),
        ]
    return []


def keep(kind, c):
    if kind == "stocks":
        return [(re.escape(ID10), None), (re.escape(f"{c['FROM']}::bigint as from_ms"), 1), (r"'stocks\.sql v21'", 1)]
    k = [
        (re.escape(ID16), 3),
        (r"'\{\{SQLNAME\}\} v21'|'(pairs1h|gold1h)\.sql v21'", 1),
        (r"'rule_kind', 'touch'", 1),
    ]
    # the constants in syms, each by its place (the pairs: live_ms and v55_ms of each row of the values list; gold: by the column's name), so that equal values
    # (GOLD_STATE_FIRST_MS = V55_FIRST_MS, the plan's) are counted apart
    if kind == "pairs":
        k += [(re.escape(f"{c['FROM']}::bigint, ") + r"[35], ", 5), (r"[35], " + re.escape(f"{c['V55']}::bigint, 359.999::float8"), 5),
              (r"interval = '1hour'", 1), (r"60 as k", 1), (r"b\.bh, b\.bl, a\.ah, a\.al", 1), (r"bc as paid_sell, bh, bl, ah, al", 1)]
    else:
        k += [(re.escape(f"{c['FROM']}::bigint as live_ms"), 1), (re.escape(f"{c['V55']}::bigint as v55_ms"), 1), (re.escape(f"{c['GST']}::bigint as gst_ms"), 1),
              (r"y\.gst_ms", 3), (r"'gold_state_first_utc'", 1),
              (r"from us0\) as closed_bars", 1), (r"from us0\) as newest_closed_ot", 1), (r"'phantom_bar_utc'", 1), (r"interval = '1h'", 4)]
    return k


# what no code line may hold: the close rule's ids and constants (v54 and older), 0.96, the statements v21 replaces
GONE = [r"_in_v15\b", r"_in_v9\b", r"fade96", r"(?<![0-9])0\.96(?![0-9])", r"1796724000000", r"1796652000000", r"1796994000000", r"1796961000000", r"1795003200000",
        r"'pairs1h\.sql v18'", r"'gold1h\.sql v17'", r"'gold1h\.sql v20'", r"'stocks\.sql v20'"]


def main(argv):
    if len(argv) != 7:
        sys.exit(__doc__)
    kind, src, out, frm, v55, gst, gread = argv
    if kind not in ("pairs", "gold", "stocks"):
        sys.exit(f"mk21: kind {kind!r}, not pairs, gold or stocks")
    if frm != "1797800400000":
        sys.exit(f"mk21: TOUCH_FROM_MS {frm!r}, want 1797800400000 (FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC)")
    if not (re.fullmatch(r"1[0-9]{12}", v55) and int(v55) % 60000 == 0 and 1797627600000 <= int(v55) <= 1797886799999):
        sys.exit(f"mk21: V55_FIRST_MS {v55!r} is not a whole minute from 2026-12-18 21:00 UTC to the end of key 20261221")
    if gread not in ("0", "1"):
        sys.exit(f"mk21: GOLD_STATE_READ {gread!r}, want 0 or 1")
    if not (re.fullmatch(r"1[0-9]{12}", gst) and int(gst) % 60000 == 0 and max(int(v55), GOLD_OPEN_MS) <= int(gst) <= 1797973199999):
        sys.exit(f"mk21: GOLD_STATE_FIRST_MS {gst!r} is not a whole minute from the later of V55_FIRST_MS and 2026-12-20 23:00 UTC to the end of key 20261222")
    if gread == "0" and gold_state_planned(int(v55)) is None:
        sys.exit(f"mk21: GOLD_STATE_FIRST_MS {gst} with GOLD_STATE_READ 0, but V55_FIRST_MS {v55} leaves no plan (gold's first minute at minute 30 to 51 of an hour:"
                 " the state can come at the next of minutes 31, 41, 51 or at minute 1 of the next hour); read it from production and set GOLD_STATE_READ 1")
    if gread == "0" and int(gst) != gold_state_planned(int(v55)):
        sys.exit(f"mk21: GOLD_STATE_FIRST_MS {gst} is not the plan's minute {gold_state_planned(int(v55))} for V55_FIRST_MS {v55} (GOLD_STATE_READ is 0)")
    c = {"FROM": frm, "V55": v55, "GST": gst}
    lines = open(src, encoding="utf-8").read().split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in edits(kind):
        n = 0
        for i in code:
            ind = lines[i][: len(lines[i]) - len(lines[i].lstrip())]
            body, k = re.subn(pat, new, lines[i].lstrip())
            if k:
                lines[i] = ind + body.replace("\n", "\n" + ind)
            n += k
        if n != want:
            sys.exit(f"mk21 {kind}: {pat!r} made {n} times, want {want}")
    lines = "\n".join(lines).split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat in GONE:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mk21 {kind}: {pat!r} left on a code line: {left[0][:200]}")
    for pat, want in keep(kind, c):
        n = sum(len(re.findall(pat, lines[i].strip())) for i in code)
        if (want is None and n == 0) or (want is not None and n != want):
            sys.exit(f"mk21 {kind}: {pat!r} on {n} places of the code, want {want if want is not None else 'some'}")
    text = "\n".join(lines)
    markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", text))
    if markers != ["{{END_MS}}", "{{START_MS}}"]:
        sys.exit(f"mk21 {kind}: markers {markers}, want {{{{START_MS}}}} and {{{{END_MS}}}} once each")
    if not all(lines[i].isascii() for i in code):
        sys.exit(f"mk21 {kind}: non-ASCII text on a code line")
    if out.endswith(".min.sql"):
        if not text.isascii():
            sys.exit(f"mk21 {kind}: non-ASCII text in the .min.sql")
        # the Routine's step 2 (1), on the text as it sends it (the two numbers in)
        t = text.replace("{{START_MS}}", "1797800400000").replace("{{END_MS}}", "1797886800000")
        q = re.sub(r"'(?:[^']|'')*'", "''", t)
        w = WORDS.search(q)
        if not (t.startswith("with") and t.endswith("\n") and "{{" not in t and ";" not in q and not w):
            sys.exit(f"mk21 {kind}: the Routine's step 2 (1) would refuse it: {w.group(0) if w else 'shape (with / newline / ;)'}")
        # (about 40,000 at most, the design's bound; the ceiling here is 42,000: the Routine sends the text in one tool call, gold15-v20 was 25,288)
        if len(t) > 42000:
            sys.exit(f"mk21 {kind}: {len(t)} characters, more than 42,000")
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {out}: {len(text)} chars, {len(edits(kind))} edits made as counted, {len(keep(kind, c))} kept as counted")


main(sys.argv[1:])
