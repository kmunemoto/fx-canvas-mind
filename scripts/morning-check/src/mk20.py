#!/usr/bin/env python3
"""v20 (README.md v20): signal-alerts v53 and v54, both on 2026-12-11 (not measured first, as CLAUDE.md says for a change of the timeframe of the mails).
  v53 (the owner: 「金の15分足取り消して、あとすべての判断1時間足にして。」; v52 last answered 03:41:00 UTC, v53 first 03:42:00): gold's 15-minute MACD fade
      stopped (the last 15-minute bar v52 judged opened 03:15, closed 03:30) and every share is judged on its 1-hour chart under
      stockmacd_12_26_9_w600_1h_fade100of120_in_v9 (the follows stay the '15min' stockmacd rows).
  v54 (the owner: 「やっぱり金は30分足で判断して」; v53 last answered 13:21:00 UTC, v54 first 13:22:00): gold judged on Twelve Data's 30-minute bars only, under
      macdx_12_26_9_w600_30min_fade100of120_in_v15; gold's 1-hour fade stopped (the last 1-hour bar v53 judged opened 12:00, closed 13:00); the first 30-minute
      bar v54 judged opened 13:00.
Four statements, each made from the one sent before it by counted changes on the code lines only (a full-line comment, "--", is left as it is; the full .sql
gets a header of its own above the one it was made from); a count that does not match stops the build and writes nothing:
  gold1h  gold1h-v17 -> gold1h-v20  (key 20261211 only: gold's 1-hour bars up to END_1H, the bars after it not_mailable after_end)
  gold15  gold15-v19 -> gold15-v20  (key 20261211 only: gold's 15-minute bars up to END_15, the bars after it not_mailable after_end)
  gold30  gold30-v15 -> gold30-v20  (from key 20261211: gold's 30-minute bars from G30_LIVE)
  stocks  stocks-v16 -> stocks-v20  (from key 20261211: each row's chart by the time it was judged, created_at, against STOCK_SW)
Afterwards the whole text holds no marker but START_MS and END_MS (once each), and no code line the old RUN name.

usage: python3 -I mk20.py KIND IN OUT NAME=VALUE ...
  gold1h  END=<close of the last 1-hour bar v53 judged, epoch ms>
  gold15  END=<close of the last 15-minute bar v52 judged, epoch ms>
  gold30  LIVE=<open of the first 30-minute bar v54 judged> END_1H=<close of the last 1-hour bar v53 judged>
  stocks  SW=<an instant after the last row v52 could write and before the first share row v53 could write, epoch ms>
  IN      the statement it is made from (.sql or .min.sql), as src/build.sh wrote it
"""
import re
import sys

ID1H = "macdx_12_26_9_w600_1h_fade100of120_in_v15"
ID15 = "macdx_12_26_9_w600_15min_fade100of120_in_v15"
ID30 = "macdx_12_26_9_w600_30min_fade100of120_in_v15"
S15 = "stockmacd_12_26_9_w600_15min_fade100of120_in_v9"
S1H = "stockmacd_12_26_9_w600_1h_fade100of120_in_v9"
NEEDS = {"gold1h": ["END"], "gold15": ["END"], "gold30": ["LIVE", "END_1H"], "stocks": ["SW"]}
STEP = {"gold1h": 3600000, "gold15": 900000, "gold30": 1800000}
UTC_OF = {
    "1796994000000": "2026-12-11 13:00 UTC",
    "1796959800000": "2026-12-11 03:30 UTC",
    "1796961000000": "2026-12-11 03:50:00 UTC",
}


def end_changes(step, run_old, run_new, run_anchor):
    """the changes gold1h and gold15 share: chart_end_ms, the judgeable bars up to it, the reason after_end, its count, the RUN name and chart_end_utc"""
    return [
        # the end of the chart in syms (one row): a new column after the last one
        (r"( 2 as d(?:, [0-9]{13}::bigint as end_1h_ms)?)\),$", r"\1, {END}::bigint as chart_end_ms),", 1),
        # hj, the bars production could judge in the range: only those that close at or before the end (the STALE_ROW guard, judgeable_hours_without_a_bar and
        # last_day_bar_not_at_day_end are measured against the last bar this statement is responsible for)
        (
            re.escape("where not ((c.cdw = 5 and c.chh >= 21) or c.cdw = 6 or (c.cdw = 0 and c.chh < 22))") + "$",
            f"where not ((c.cdw = 5 and c.chh >= 21) or c.cdw = 6 or (c.cdw = 0 and c.chh < 22)) and h + {step} <= (select max(chart_end_ms) from syms)",
            1,
        ),
        # j2 carries the end
        (re.escape("select j.*, y.symbol, y.ord, y.live_ms, y.d, coalesce(sb.n, 0) as subs,"), "select j.*, y.symbol, y.ord, y.live_ms, y.chart_end_ms, y.d, coalesce(sb.n, 0) as subs,", 1),
        # the reason: a bar that closes after the end was not judged by production
        (
            re.escape("case when j2.ot < j2.live_ms then 'before_go_live' end,"),
            f"case when j2.ot < j2.live_ms then 'before_go_live' end, case when j2.ot + {step} > j2.chart_end_ms then 'after_end' end,",
            1,
        ),
        # its count, and the SUMMARY's not_mailable_why
        (
            re.escape("count(v.pair) filter (where v.verdict = 'not_mailable' and v.reasons like '%before_go_live%') as nm_live,"),
            "count(v.pair) filter (where v.verdict = 'not_mailable' and v.reasons like '%before_go_live%') as nm_live, "
            "count(v.pair) filter (where v.verdict = 'not_mailable' and v.reasons like '%after_end%') as nm_end,",
            1,
        ),
        (
            re.escape("case when c.nm_live > 0 then 'before_go_live:' || c.nm_live end,"),
            "case when c.nm_live > 0 then 'before_go_live:' || c.nm_live end, case when c.nm_end > 0 then 'after_end:' || c.nm_end end,",
            1,
        ),
        (re.escape(f"'{run_old}'"), f"'{run_new}'", 1),
        (
            "(" + re.escape(run_anchor) + ")$",
            r"\1 'chart_end_utc', (select to_char(to_timestamp(max(chart_end_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),",
            1,
        ),
    ]


GO_LIVE_LINE = "'go_live_utc', (select to_char(to_timestamp(min(live_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),"
END_1H_LINE = "'end_1h_utc', (select to_char(to_timestamp(max(end_1h_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),"


def changes(kind, c):
    if kind == "gold1h":
        return end_changes(3600000, "gold1h.sql v17", "gold1h.sql v20", GO_LIVE_LINE) + [
            # the other macdx rows ('1h' and '30min'): gold's '30min' rows under the '30min' v15 id are v54's (gold30-v20 recounts them), not other rows
            (
                re.escape(f"a.interval in ('1h', '30min') and a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = '{ID1H}')") + "$",
                f"a.interval in ('1h', '30min') and a.rule like 'macdx%' and not (a.interval = '1h' and a.rule = '{ID1H}') and not (a.interval = '30min' and a.rule = '{ID30}')",
                1,
            ),
        ]
    if kind == "gold15":
        return end_changes(900000, "gold15.sql v19", "gold15.sql v20", END_1H_LINE)
    if kind == "gold30":
        return [
            (r"(?<![0-9])1796203800000::bigint as live_ms", f"{c['LIVE']}::bigint as live_ms", 1),
            (r"(?<![0-9])1796205600000::bigint as end_1h_ms", f"{c['END_1H']}::bigint as end_1h_ms", 1),
            # the other macdx rows ('1h' and '30min'): gold's '1h' rows under the '1h' v15 id are v50 to v53's (gold1h-v17 / gold1h-v20 recount them), not other
            # rows; a '1h' row whose bar closed after end_1h_ms is still told by macdx_1h_rows_after_end_1h (late1h, unchanged: any id)
            (
                re.escape(f"a.interval in ('1h', '30min') and a.rule like 'macdx%' and not (a.interval = '30min' and a.rule = '{ID30}')") + "$",
                f"a.interval in ('1h', '30min') and a.rule like 'macdx%' and not (a.interval = '30min' and a.rule = '{ID30}') and not (a.interval = '1h' and a.rule = '{ID1H}')",
                1,
            ),
            (r"'gold30\.sql v15'", "'gold30.sql v20'", 1),
        ]
    if kind == "stocks":
        return [
            # the switch instant, in ONE place: a one-row CTE after the chart map
            (r"(v\(pair, chart, rule, max_len\)\),)$", r"\1" + f"\nsw as (select {c['SW']}::bigint as sw_ms),", 1),
            # each row's expected chart, id and longest bar by the time it was judged (created_at): before the switch the map (v52, as stocks-v16), from it '1h'
            (
                re.escape(f"coalesce(c.chart, '15min') as chart, coalesce(c.rule, '{S15}') as want_rule, coalesce(c.max_len, 900) as max_len") + "$",
                f"case when n.after_sw then '1h' else coalesce(c.chart, '15min') end as chart, case when n.after_sw then '{S1H}' else coalesce(c.rule, '{S15}') end as want_rule, "
                "case when n.after_sw then 3600 else coalesce(c.max_len, 900) end as max_len",
                1,
            ),
            (
                re.escape("from public.signal_alerts a left join ch c on c.pair = a.pair, pp") + "$",
                "from public.signal_alerts a left join ch c on c.pair = a.pair cross join lateral (select a.created_at >= to_timestamp((select sw_ms from sw) / 1000.0) as after_sw) n, pp",
                1,
            ),
            # the SUMMARY's chart: the charts the share's rows of the day were judged on (by created_at), '15min,1h' on the switch day; a share with other-id rows only:
            # the chart in force at the day's end
            (
                re.escape("sh as (select q.pair, coalesce(c.chart, '15min') as chart from (select pair from ln union select pair from othr) q left join ch c on c.pair = q.pair),"),
                "sh as (select q.pair, coalesce((select string_agg(distinct r.chart, ',' order by r.chart) from sr r where r.pair = q.pair), "
                "case when (select sw_ms from sw) < (select end_ms from pp) then '1h' else coalesce(c.chart, '15min') end) as chart "
                "from (select pair from ln union select pair from othr) q left join ch c on c.pair = q.pair),",
                1,
            ),
            (r"'stocks\.sql v16'", "'stocks.sql v20'", 1),
            (
                re.escape("'charts', (select string_agg(pair || ':' || chart, ',' order by pair) from ch),"),
                "'charts', (select string_agg(pair || ':' || chart, ',' order by pair) from ch), "
                "'switch_utc', (select to_char(to_timestamp(sw_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') from sw), 'chart_after_switch', '1h',",
                1,
            ),
        ]
    raise SystemExit(f"mk20: kind {kind!r}")


# kept as they were (counted on the code lines afterwards), and gone
def keep(kind, c):
    if kind == "gold1h":
        return [
            (r"f\.pair = 'XAU/USD' and f\.interval = '1h'", 1),
            (r"(?<![0-9])1796652000000::bigint as live_ms", 1),  # v50's go-live of gold's 1-hour chart, as gold1h-v17
            (rf"(?<![0-9]){c['END']}::bigint as chart_end_ms", 1),
            (r"chart_end_ms", 5),
            (r"'after_end'", 1),
            (r"(?<![0-9])3600000(?![0-9])", 13),
            (re.escape(ID1H), 3),
            (re.escape(ID30), 1),
            (r"'15min'", 0),
            (r"'gold1h\.sql v20'", 1),
            (r"(?<![0-9.])1::float8", 8),
        ]
    if kind == "gold15":
        return [
            (r"f\.pair = 'XAU/USD' and f\.interval = '15min'", 1),
            (r"(?<![0-9])1796895000000::bigint as (live_ms|end_1h_ms)", 2),  # G15_LIVE, as gold15-v19
            (rf"(?<![0-9]){c['END']}::bigint as chart_end_ms", 1),
            (r"chart_end_ms", 5),
            (r"'after_end'", 1),
            (r"(?<![0-9])900000(?![0-9])", 16),
            (re.escape(ID15), 3),
            (re.escape(ID1H), 2),
            (r"'30min'", 0),
            (r"'gold15\.sql v20'", 1),
            (r"(?<![0-9.])1::float8", 8),
        ]
    if kind == "gold30":
        return [
            (r"f\.pair = 'XAU/USD' and f\.interval = '30min'", 1),
            (rf"(?<![0-9]){c['LIVE']}::bigint as live_ms, 2 as d, {c['END_1H']}::bigint as end_1h_ms\)", 1),
            (r"(?<![0-9])1800000(?![0-9])", 14),
            (r"'30min'", 5),
            (re.escape(ID30), 3),
            (re.escape(ID1H), 1),
            (r"a\.interval = '1h' and a\.rule like 'macdx%'$", 1),  # late1h: any id, unchanged
            (r"'gold30\.sql v20'", 1),
            (r"(?<![0-9.])1::float8", 8),
            (r"chart_end_ms|'after_end'", 0),
        ]
    return [
        (rf"^sw as \(select {c['SW']}::bigint as sw_ms\),$", 1),
        (r"\bsw\b", 4),
        (r"n\.after_sw", 3),
        (r"a\.created_at", 1),
        (re.escape(S1H), 10),
        (r"'stocks\.sql v20'", 1),
        (r"\('[0-9A-Z.]+', '(1h|30min|5min)', 'stockmacd_12_26_9_w600_\1_fade100of120_in_v9', (3600|1800|600)\)", 12),  # the map of v45 to v52, as stocks-v16
    ]


GONE = {
    "gold1h": [r"'gold1h\.sql v17'", r"fade96", r"(?<![0-9])0\.96(?![0-9])"],
    "gold15": [r"'gold15\.sql v19'", r"fade96", r"(?<![0-9])0\.96(?![0-9])"],
    "gold30": [r"'gold30\.sql v15'", r"1796203800000", r"1796205600000", r"fade96", r"(?<![0-9])0\.96(?![0-9])"],
    "stocks": [r"'stocks\.sql v16'", r"fade96"],
}


def header(kind, made, name, c):
    owner = ("-- cancels gold's 15-minute chart and judges everything else on the 1-hour chart; v54 (first answer 13:22 UTC) judges gold on the 30-minute chart after all).")
    vers = {"gold30": "v54", "stocks": "v53"}.get(kind, "v53 and v54")
    first = (f"-- {name} (README.md v20; signal-alerts {vers}, 2026-12-11, the owner's two instructions of that day, neither measured first: v53 (first answer"
             " 03:42 UTC)")
    if kind == "gold1h":
        return [
            first,
            owner,
            f"-- {name} is {made} for ONE GMO day, key 20261211, the day gold's 1-hour chart stopped: v54 judges gold on its 30-minute chart only, and the last",
            f"-- 1-hour bar v53 judged opened 2026-12-11 12:00 UTC and closed at chart_end_ms = {c['END']} ({UTC_OF.get(c['END'], '?')}; v53 last answered 13:21:00 UTC).",
            f"-- Made by src/mk20.py from {made}, each change counted on the code lines:",
            "--   syms gets chart_end_ms, the close of the last bar production judged on this chart;",
            "--   hj (the bars production could judge in the range) ends there, so last_judgeable_ot (the STALE_ROW guard), judgeable_hours_without_a_bar and",
            "--   last_day_bar_not_at_day_end are measured against the last bar this statement is responsible for, not the range's end: a stored '1h' row no longer",
            "--   refreshed after the stop gives no STALE_ROW and the part before the stop is read as on any day (gold30-v15 answered STALE_ROW on key 20261207 for",
            "--   the part after its switch, README.md v17.1); a row that is still refreshed gives the bars after the end too, recounted;",
            "--   a bar that closes after chart_end_ms gets the reason after_end (production did not judge it): an entry there is not_mailable after_end, never",
            "--   missing; a mail row there is extra, or ok with 'mailed although after_end'; the SUMMARY's not_mailable_why counts them (after_end:N);",
            "--   the other macdx rows ('1h' and '30min') leave out gold's '30min' rows under the '30min' v15 id (v54's; gold30-v20 recounts them); '15min' rows",
            "--   were never counted here (gold15-v20 counts them); the RUN row's name 'gold1h.sql v20' and its chart_end_utc.",
            "-- Sent for key 20261211 only (routine/prompt-v20.txt). On a later key no bar closes by chart_end_ms: no judgeable hour, NO_DATA (no_data_why's words",
            f"-- 'a Saturday key' are not meant for it). Every comment below this block is {made}'s (and below its header gold-v11's). The 100% rule on gold's 1-hour",
            "-- chart has not been measured.",
        ]
    if kind == "gold15":
        return [
            first,
            owner,
            f"-- {name} is {made} for ONE GMO day, key 20261211, the day gold's 15-minute chart stopped: v53 stopped gold's 15-minute fade, and the last",
            f"-- 15-minute bar v52 judged opened 2026-12-11 03:15 UTC and closed at chart_end_ms = {c['END']} ({UTC_OF.get(c['END'], '?')}; v52 last answered 03:41:00 UTC).",
            "-- After 03:41 signal-alerts reads gold's 15-minute chart no more: the stored row (XAU/USD, '15min') may stop there, or be refreshed by live-chart's",
            "-- chart reads (not known); this statement reads either.",
            f"-- Made by src/mk20.py from {made}, each change counted on the code lines:",
            "--   syms gets chart_end_ms, the close of the last bar production judged on this chart;",
            "--   hj (the bars production could judge in the range) ends there, so last_judgeable_ot (the STALE_ROW guard), judgeable_hours_without_a_bar and",
            "--   last_day_bar_not_at_day_end are measured against the last bar this statement is responsible for, not the range's end: a stored row no longer",
            "--   refreshed after the stop gives no STALE_ROW and the part before the stop is read as on any day (gold30-v15 answered STALE_ROW on key 20261207 for",
            "--   the part after its switch, README.md v17.1); a row that is still refreshed gives the bars after the end too, recounted;",
            "--   a bar that closes after chart_end_ms gets the reason after_end (production did not judge it): an entry there is not_mailable after_end, never",
            "--   missing; a mail row there is extra, or ok with 'mailed although after_end'; the SUMMARY's not_mailable_why counts them (after_end:N);",
            "--   the RUN row's name 'gold15.sql v20' and its chart_end_utc. live_ms and end_1h_ms stay G15_LIVE (switch_gap_bars and switch_overlap_bars 0); the",
            "--   other rows and the 1-hour rows after the end leave out gold's '1h' v15 rows as gold15-v19 did; '30min' rows were never counted here (gold30-v20).",
            "-- Sent for key 20261211 only (routine/prompt-v20.txt). On a later key no bar closes by chart_end_ms: no judgeable bar, NO_DATA (no_data_why's words",
            f"-- 'a Saturday key' are not meant for it). Every comment below this block is {made}'s (and below its header gold-v12's). The 100% rule on gold's",
            "-- 15-minute chart has not been measured.",
        ]
    if kind == "gold30":
        return [
            first,
            owner,
            f"-- {name} is {made} (gold on its 30-minute chart at 100%, as v48 and v49 judged it; sent up to key 20261207) made v54's by src/mk20.py, each change",
            "-- counted on the code lines: live_ms = G30_LIVE, the open of the first 30-minute bar v54 judged for gold,",
            f"-- {c['LIVE']} ({UTC_OF.get(c['LIVE'], '?')}; v53 last answered 13:21:00 UTC, v54 first 13:22:00 and judged the bar opened 13:00 from 13:31); end_1h_ms =",
            f"-- {c['END_1H']} ({UTC_OF.get(c['END_1H'], '?')}), the close of the last 1-hour bar v53 judged (opened 12:00): no 30-minute slot lies in neither form or in",
            "-- both, so switch_gap_bars and switch_overlap_bars are 0 on key 20261211 and every day; macdx_1h_rows_after_end_1h counts gold's '1h' macdx rows (any id)",
            "-- whose bar closed after it (a finding); the other macdx rows ('1h' and '30min') leave out gold's '1h' rows under the '1h' v15 id (v50 to v53's: gold1h-v20",
            "-- recounts the day's, and those after end_1h_ms are told by macdx_1h_rows_after_end_1h); gold's '15min' rows are not counted here (v52's, gold15-v20);",
            "-- the RUN row's name 'gold30.sql v20'. Bars opened before live_ms are not v54's: not_mailable before_go_live (the 30-minute bar opened 12:30, which closed",
            "-- 22 minutes before v54's first run, is covered by v53's 1-hour bar opened 12:00). Every comment below this block is gold30-v15's (and below it",
            "-- gold30-v14's and gold-v12's): their go-live and end constants (2026-12-02 09:30 and 10:00 UTC) are v48's, replaced here. The 100% rule on gold's",
            "-- 30-minute chart has not been measured.",
        ]
    return [
        first,
        owner,
        f"-- {name} is {made} with the chart of each row chosen by the time the row was judged: v53 judges EVERY share on its 1-hour chart under",
        f"-- {S1H} (the follows stay the '15min' stockmacd rows). sw_ms = STOCK_SW = {c['SW']} ({UTC_OF.get(c['SW'], '?')}),",
        "-- after the last row v52 could write and before the first share row v53 could write: v52 last answered 03:41:00 UTC (its last share reads were due on",
        "-- the 03:35 and 03:40 closes; its 03:41 stocks run starts Yahoo reads until 29 s after its start, each cut at 5 s or at the run's 30 s, and claims a row",
        "-- after a read; the run itself may start late, so a v52 row may be created after 03:41:30, about 03:41:35 to 03:41:40 by estimate, not measured);",
        "-- v53 first answered 03:42:00, and no share is due on its 1-hour chart before 04:00 (Tokyo's 1-hour closes run 11:30 JST, then",
        "-- 13:00 JST = 04:00 UTC; New York closed). A row created before it is v52's: its share's chart, id and longest bar from the map ch (v45 to v52's, as",
        "-- stocks-v16); a row created at or after it is v53's: '1h', the 1-hour v9 id and 3600 s. Why created_at: production writes a share's row in the run that",
        "-- judged the bar (the claim, index.ts mailerFor -> claimRow, a POST with no created_at, so the column's default now() of public.signal_alerts is the moment of",
        "-- that run); closed_at is the bar's end (it says nothing of which version judged it: a Tokyo bar is judged about 15 minutes after its end, Yahoo's delay);",
        "-- sent_at is set after the send and is empty on a row that was not sent. Made by src/mk20.py from stocks-v16, each change counted on the code lines: the CTE",
        "-- sw; sr's chart, want_rule and max_len by n.after_sw (a.created_at >= sw_ms); the SUMMARY's chart, the charts the share's rows of the day were judged on",
        "-- ('15min,1h' on the switch day), or for a share with other-id rows only the chart in force at the day's end; the RUN row's name 'stocks.sql v20', switch_utc",
        "-- and chart_after_switch '1h' ('charts' stays the map before the switch). interval_not_its_chart, rule_not_its_chart and closed_at_not_within_its_bar now read:",
        "-- not the chart / id / length in force when the row was judged. Every comment below this block is stocks-v16's (and below its header stocks-v13's): where it",
        "-- gives a share's chart from the map, that holds for rows created before sw_ms only. Nothing is recounted (the shares' bars are not stored).",
    ]


def main(argv):
    if len(argv) < 4:
        sys.exit(__doc__)
    kind, src, out = argv[0], argv[1], argv[2]
    if kind not in NEEDS:
        sys.exit(f"mk20: kind {kind!r}, not one of {', '.join(NEEDS)}")
    c = dict(a.split("=", 1) for a in argv[3:])
    if sorted(c) != sorted(NEEDS[kind]):
        sys.exit(f"mk20 {kind}: constants {sorted(c)}, want {NEEDS[kind]}")
    for k, v in c.items():
        if not re.fullmatch(r"1[0-9]{12}", v):
            sys.exit(f"mk20 {kind}: {k}={v!r} is not an epoch in ms (13 digits)")
    if kind in STEP:
        for k in ("END", "LIVE", "END_1H"):
            if k in c and int(c[k]) % STEP["gold1h" if k == "END_1H" else kind]:
                sys.exit(f"mk20 {kind}: {k}={c[k]} is not on its chart's grid")
    lines = open(src, encoding="utf-8").read().split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat, new, want in changes(kind, c):
        new = new.replace("{END}", c.get("END", ""))
        n = 0
        for i in code:
            # the patterns match the line without its indentation (the .sql's code lines are the .min.sql's, indented)
            ind = lines[i][: len(lines[i]) - len(lines[i].lstrip())]
            body, k = re.subn(pat, new, lines[i].lstrip())
            if k:
                lines[i] = ind + body.replace("\n", "\n" + ind)
            n += k
        if n != want:
            sys.exit(f"mk20 {kind}: {pat!r} made {n} times, want {want}")
    lines = "\n".join(lines).split("\n")
    code = [i for i, ln in enumerate(lines) if ln.strip() and not ln.strip().startswith("--")]
    for pat in GONE[kind]:
        left = [lines[i] for i in code if re.search(pat, lines[i])]
        if left:
            sys.exit(f"mk20 {kind}: {pat!r} left on a code line: {left[0][:200]}")
    for pat, want in keep(kind, c):
        n = sum(len(re.findall(pat, lines[i].strip())) for i in code)
        if n != want:
            sys.exit(f"mk20 {kind}: {pat!r} on {n} places of the code, want {want}")
    text = "\n".join(lines)
    markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", text))
    if markers != ["{{END_MS}}", "{{START_MS}}"]:
        sys.exit(f"mk20 {kind}: markers {markers}, want {{{{START_MS}}}} and {{{{END_MS}}}} once each")
    name = out.rsplit("/", 1)[-1].split(".", 1)[0]
    made = src.rsplit("/", 1)[-1].split(".", 1)[0]
    if out.endswith(".min.sql"):
        if not text.startswith("with"):
            sys.exit(f"mk20 {kind}: the .min.sql does not start with 'with'")
    else:
        text = "\n".join(header(kind, made, name, c)) + "\n" + text
    # the .min.sql (the text the Routine sends, which it reads as ASCII) and every code line are ASCII; only the comments of the .sql it was made from may not be
    # (gold1h-v17's header quotes the owner's words)
    if (out.endswith(".min.sql") and not text.isascii()) or not all(lines[i].isascii() for i in code) or not all(ln.isascii() for ln in header(kind, made, name, c)):
        sys.exit(f"mk20 {kind}: non-ASCII text in the .min.sql, on a code line or in the new header")
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"wrote {out}: {len(text)} chars, {len(changes(kind, c))} changes made as counted, {len(keep(kind, c))} kept as counted")


main(sys.argv[1:])
