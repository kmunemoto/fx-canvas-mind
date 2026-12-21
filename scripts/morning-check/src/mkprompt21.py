"""prompt-v21 from prompt-v20 (README v21.5): signal-alerts v55 (2026-12-17, the owner: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。
…すべてそれに変えて。」 and 「金は1時間足で判断して」, both not measured first) judges the MACD fade WHILE the bar forms (the touch rule), the five pairs and gold on
their 1-hour charts and every share, from the bars that open at or after 2026-12-20 21:00 UTC (Sunday, key 20261221, the start of the week: the release missed the
first switch, 2026-12-17 21:00 UTC, and the owner chose the week's start on 2026-12-18; v55 is released over the weekend, before the switch): the three v21
statements (pairs1h-v21, gold1h-v21, stocks-v21) in step 2's list and from V23_FROM (key 20261221) the day's set; the keys up to 20261220 send what prompt-v20 sends
(Tuesday 2026-12-22 reads key 20261221 with the v21 set and its 先週金曜, key 20261218, with the v20 set). Also: the opening sentence and a v21 rule at the top of
the rules, docs DOCS and README v21 in the list of rules, the readings of v21 (a general sentence that they come first from key 20261221, the "from key X" of the
v20 sends and readings bounded at key 20261220), step 2 (3)'s RUN values, step 3's order and (d)'s watched groups, step 4's bar lengths, SUMMARY rows and lag,
step 5's minute-path query (and touch records left out of the close-path query), the Saturday reading, the report's form from key 20261221 (25 lines on Tuesday
2026-12-22, which reads key 20261221, the first v21 day, and key 20261218), the fixed sentences of a statement not sent and what is not measured. Everything else
stays byte for byte. Each replacement found exactly the counted number of times; a count that does not match stops it and writes nothing.
The constants below are production's answers. Until the main session reads them they are the PLANNED values: V55_READ is False and PAIRS_STATE_FIRST None
(README v21.5, install step 1: v54's last and v55's first mode "indicators" record in net._http_response after the deploy, version strings and times only, while
the records still hold them, about 6 hours; the pairs' first in-bar judgments after the switch, from 2026-12-20 22:00 UTC to about 04:00 UTC on 12/21).
V55_FIRST_UTC must equal src/build21.sh's V55_FIRST; gold's first in-bar judgment is build21.sh's GOLD_STATE_FIRST with GOLD_STATE_READ (read here; while
GOLD_STATE_READ is 0 it must be the plan's minute worked out from V55_FIRST, checked here as src/mk21.py checks it). The first day's sentences (the v21 rule, the
reading's first day and the report's line) are made from these values: for a release before the switch (V55_FIRST up to 2026-12-20 22:00 UTC, the plan) the
week's first bars as the code judges them; for a release that slipped past it, per instrument which bars v55 did not judge (before_v55) and from when it judged.
A minute that was not read is said to be worked out and not checked on production's records.
usage: python3 -I mkprompt21.py IN OUT"""
import datetime as dt
import os
import re
import sys

V54_LAST_UTC = "2026-12-21 12:08:00"   # v54's last answer (READ from production by the main session on 2026-12-21; the plan was 2026-12-19 01:29:00)
V55_FIRST_UTC = "2026-12-21 12:09:00"  # v55's first answer (READ on 2026-12-21; the plan was 2026-12-19 01:30:00; = src/build21.sh V55_FIRST)
V55_READ = True                        # True once the two values above were read from production (read on 2026-12-21)
# the minute each pair's first bar after the switch (normally the week's first, opened 2026-12-20 22:00 UTC) was first judged while it formed: None until read;
# then {"USD/JPY": "12-20 22:00", "EUR/JPY": ..., "AUD/JPY": ..., "EUR/USD": ..., "AUD/USD": ...} ("MM-DD HH:MM" UTC, in key 20261221; None for a pair with no such
# judgment): the run's clock of the first mode "indicators" record whose reads hold { pair, interval 1h, touch true, state hit or miss } with an open at or after
# 2026-12-20T22:00:00.000Z. Words only (no verdict needs it).
# READ on 2026-12-21: each pair skipped no_state at minutes 12:09 to 12:15 (v54 had made the reads at minutes 0, 3 and 5 after the 12:00 close), its state was
# computed at the retry minute 12:16:00 UTC and its first in-bar judgment was 12:16:00 UTC on the bar opened 2026-12-21 12:00 UTC
PAIRS_STATE_FIRST = {"USD/JPY": "12-21 12:16", "EUR/JPY": "12-21 12:16", "AUD/JPY": "12-21 12:16", "EUR/USD": "12-21 12:16", "AUD/USD": "12-21 12:16"}
DOCS = "§8.167"                        # the docs section of v55 (its heading must be on origin/main before the install)

src, out = sys.argv[1:3]
s = open(src, encoding="utf-8").read()
here = os.path.dirname(os.path.abspath(__file__))
b21 = open(os.path.join(here, "build21.sh"), encoding="utf-8").read()
v55_ms = int(re.search(r"^V55_FIRST=([0-9]{13}) ", b21, re.M).group(1))
gst_ms = int(re.search(r"^GOLD_STATE_FIRST=([0-9]{13}) ", b21, re.M).group(1))
gst_read = re.search(r"^GOLD_STATE_READ=([01]) ", b21, re.M).group(1) == "1"
UTC = dt.timezone.utc
v55 = dt.datetime.strptime(V55_FIRST_UTC, "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC)
if int(v55.timestamp() * 1000) != v55_ms:
    sys.exit(f"V55_FIRST_UTC {V55_FIRST_UTC} is not src/build21.sh's V55_FIRST {v55_ms}")
HOUR = 3600000
MIN = 60000
SW = 1797800400000  # 2026-12-20 21:00 UTC (Sunday): the switch, FADE_TOUCH_FROM_MS, the start of key 20261221
P0 = SW + HOUR      # 2026-12-20 22:00 UTC: the pairs' first bar after the switch (the week's first; the bar before it is Friday's)
G0 = SW + 2 * HOUR  # 2026-12-20 23:00 UTC: gold's first bar of trading (gold opens at 23:00 UTC on Sunday in US winter time; src/mk21.py GOLD_OPEN_MS)
T0 = SW + 3 * HOUR  # 2026-12-21 00:00 UTC: Tokyo's first bar of 2026-12-21 (9:00 JST); New York's is 14:30 UTC (9:30 ET)
if not (1797627600000 <= v55_ms <= SW + 86400000 - 1):
    sys.exit(f"V55_FIRST {v55_ms}: not from 2026-12-18 21:00 UTC to the end of key 20261221 (src/mk21.py refuses it too)")


def gold_state_planned(v):
    """src/mk21.py's gold_state_planned: None (no plan) when the later of v and G0 is at minute 30 to 51 of an hour, where the state can come at the next of
    minutes 31, 41, 51 (index.ts fadeStateMade, from a stored '1h' row fetched after the hour opened) or at minute 1 of the next hour"""
    t = max(v, G0)
    h0 = t // HOUR * HOUR
    mm = (t - h0) // MIN
    if 30 <= mm <= 51:
        return None
    return t + MIN if mm == 0 else t if mm <= 29 else h0 + HOUR + MIN


if not (gst_ms % MIN == 0 and max(v55_ms, G0) <= gst_ms <= 1797973199999) or (not gst_read and gst_ms != gold_state_planned(v55_ms)):
    sys.exit(f"src/build21.sh's GOLD_STATE_FIRST {gst_ms} (GOLD_STATE_READ {int(gst_read)}) does not fit V55_FIRST {v55_ms}"
             + (" (no plan: gold's first minute at minute 30 to 51 of an hour; read it from production, GOLD_STATE_READ 1)"
                if not gst_read and gold_state_planned(v55_ms) is None else ""))
hm = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%H:%M")
# with the date (M/D HH:MM, UTC)
hmd = lambda ms: (lambda t: f"{t.month}/{t.day} {t:%H:%M}")(dt.datetime.fromtimestamp(ms / 1000, UTC))
# the bars opened from a to b (one bar: its time only)
span = lambda a, b: hmd(a) if a == b else f"{hmd(a)}〜{hmd(b)}"
GST_UTC = dt.datetime.fromtimestamp(gst_ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
# the keys a before_v55 can fall in: key 20261221 (V55_FIRST is at most its end), and key 20261222 too when a bar of it ended before a read GOLD_STATE_FIRST
KEYS_B = "日の鍵 20261221 " if gst_ms - HOUR < SW + 86400000 else "日の鍵 20261221 と 20261222 "
V55_HM = hmd(v55_ms)
SLIP = v55_ms > P0  # the release slipped past the switch (past the pairs' first bar's open): some bars may be before_v55
v54_ms = int(dt.datetime.strptime(V54_LAST_UTC, "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC).timestamp() * 1000)
if not (v54_ms % MIN == 0 and v54_ms < v55_ms):
    sys.exit(f"V54_LAST_UTC {V54_LAST_UTC}: not a whole minute before V55_FIRST_UTC {V55_FIRST_UTC}")
# README v21.11: the release slipped past the switch so far that v54 judged bars of key 20261221 by its close rule (from the pairs' week-open bar, read at 23:00,
# 23:03 and 23:05 UTC): key 20261221 is a SWITCH DAY, read by prompt-v20's set (v54's part: pairs1h-v18, gold30-v20, stocks-v20) and by v21's (v55's part), six
# statements, as the earlier switch days were (prompt-v20's keys 20261208 and 20261211). Its reading is made from the values for a v55 that began at minute 6 to
# 59 of an hour with v54 answering at least to minute 5 of it (the pairs' bar closed at that hour read whole by v54, not caught up by v55: no overlap, no gap) and
# gold's first 1-hour bar v55 caught up opened at or before the last 30-minute close v54 could judge, and covers the 30-minute bar whose window the release cut
# short, if there is one (no gap but gold's Sunday 21:00 to 21:30 UTC, the 30-minute bar v54 did not judge as it closes inside the weekend window, README
# v21.12); any other case is refused (it would need its own reading).
SWITCH = v55_ms > P0 + HOUR
if SWITCH:
    HB = v55_ms // HOUR * HOUR  # the hour v55 began in: the pairs' first bar v55 judged; v54 judged the pairs' bars opened up to HB - 1 hour
    C30 = (v54_ms - MIN) // (30 * MIN) * (30 * MIN)  # the last 30-minute close v54 could judge (v54 judges a close 1 to 20 minutes after it)
    FG = next(b for b in range(SW, SW + 86400000 + HOUR, HOUR) if v55_ms < b + HOUR + 30 * MIN)  # gold's first 1-hour bar v55 caught up (fg below)
    G30_CUT = C30 + 20 * MIN > v54_ms  # the 30-minute bar closed at C30 was judgeable by v54 in part only (the release cut its window short)
    if (v55_ms - HB) // MIN < 6 or v54_ms < HB + 5 * MIN or FG >= C30 + 30 * MIN or (G30_CUT and FG > C30 - 30 * MIN):
        sys.exit(f"V55_FIRST {V55_FIRST_UTC} / V54_LAST {V54_LAST_UTC}: the switch-day reading (README v21.11, v21.12) is made for a v55 that began at minute 6 to"
                 " 59 of an hour after 2026-12-20 23:00 UTC with v54 answering to minute 5 of it or later, and v55's first 1-hour gold bar covering the 30-minute"
                 " bar v54's window was cut short on; this case needs a reading of its own")
SRC_NOTE = "（どちらも本番の記録から読んだ値）" if V55_READ else "（どちらも予定の時刻で、本番からはまだ読んでいない。README v21.1）"
V55_NOTE = (("（本番の記録から読んだ値）" if V55_READ else "（予定の時刻で、本番からはまだ読んでいない）")
            + ("" if SLIP else "。切り替えの前で、判定する足はまだ無かった" if v55_ms <= SW else "。切り替えの後だが、判定する足はまだ無かった（5ペアは 22:00 UTC、金の最初の見直しは 22:01 UTC から）"))
DERIVED = "v55 の最初の答えから" if V55_READ else "予定の v55 の最初の答えから"
NOT_CHECKED = "仕組みで出した時刻で、本番の記録では確かめていない"
PAIRS = ("USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD")
# The first day (README v21.1), from the code (signal-alerts index.ts fadeTouchRead, fadeAtClose, fadeStateMade; stocks.ts stockTouchOf):
# the pairs: a bar is judged in-bar from the first read that has its state (the reads after the close at minutes 0, 3 and 5 make it; else the retry minutes 6, 16,
# ..., 56; the week's first bar's state is made at minute 0 from that run's read), and caught up 0 to 5 minutes after its close; a bar whose catch-up was over
# before v55's first answer (v55 >= its open + 66 minutes) is not judged (before_v55).
# gold: no minute while gold is shut (Sunday until 23:00 UTC; its daily hour off, 22:00 UTC in winter): the Sunday 21:00 and 22:00 UTC bars are caught up only (22:01
# to 22:30, 23:01 to 23:30); in-bar from GOLD_STATE_FIRST; a bar whose catch-up window was over before v55's first answer (v55 >= its open + 90 minutes) is
# not caught up (before_v55).
# the shares: from the 2026-12-21 sessions' bars (Tokyo 00:00 UTC, New York 14:30 UTC).
if PAIRS_STATE_FIRST is not None:
    if set(PAIRS_STATE_FIRST) != set(PAIRS) or not all(v is None or re.fullmatch(r"12-2[01] [0-2][0-9]:[0-5][0-9]", v) for v in PAIRS_STATE_FIRST.values()):
        sys.exit(f"PAIRS_STATE_FIRST {PAIRS_STATE_FIRST}: the five pairs, each None or 'MM-DD HH:MM' (UTC, in key 20261221)")
    ps_ms = {p: int(dt.datetime.strptime("2026-" + v, "%Y-%m-%d %H:%M").replace(tzinfo=UTC).timestamp() * 1000) for p, v in PAIRS_STATE_FIRST.items() if v}
    if any(not (max(v55_ms, P0) <= x < SW + 86400000) for x in ps_ms.values()):
        sys.exit("PAIRS_STATE_FIRST: a minute before v55's first answer or the pairs' first bar, or past key 20261221")
    vals = [hmd(ps_ms[p]) if p in ps_ms else None for p in PAIRS]
    if len(set(vals)) == 1 and vals[0] is not None:
        PAIRS_INBAR = f"足の途中の判定は {vals[0]} UTC から（本番の記録から読んだ時刻）"
    elif set(vals) == {None}:
        PAIRS_INBAR = "足の途中の判定の記録は無かった（本番の記録から読んだ）"
    else:
        PAIRS_INBAR = "足の途中の判定は " + "・".join(f"{p} が {v} UTC から" if v else f"{p} は無し" for p, v in zip(PAIRS, vals)) + "（本番の記録から読んだ時刻）"
else:
    PAIRS_INBAR = None
if not SLIP:
    PAIRS_FIRST = ("5ペアの最初の足は、12/20 22:00 UTC（日本時間 12/21 7:00）に始まる週の初めの足（その前の足は金曜の足）。"
                   + (PAIRS_INBAR + "。" if PAIRS_INBAR else "足の状態は、ふつうはその足の分0にその時の読み込みから作られ〈作れなければ分6・16・…・56 の読み直し〉、そこから足の途中で判定する。")
                   + f"確定の後の見直しは 23:00〜23:05 UTC（{'' if PAIRS_INBAR else 'どちらも'}{NOT_CHECKED}）")
else:
    fc = next(b for b in range(P0, SW + 86400000 + HOUR, HOUR) if v55_ms < b + HOUR + 6 * MIN)  # the first bar v55 judged (in-bar or by its catch-up)
    parts = []
    if fc > P0:
        parts.append(f"5ペアの {span(P0, fc - HOUR)} UTC に始まる足は、v55 では判定していない（v55 が始まる前に、確定の5分後までの見直しが終わった。before_v55。"
                     + ("その足は v54 が確定で判定した〈切り替えの日。pairs1h-v18 で数え直す〉）" if SWITCH else "その足を v54 が確定で判定していれば、その v15 の行は、ほかの ID の行になる）"))
    hb = v55_ms // HOUR * HOUR
    if hb - HOUR >= P0 and v55_ms < hb + 6 * MIN:
        parts.append(f"5ペアの {hmd(hb - HOUR)} UTC に始まる足は、確定の後の見直し（{hm(hb)}〜{hm(hb + 5 * MIN)} UTC）だけで判定した")
    if hb >= P0:
        m = (v55_ms - hb) // MIN
        pm = next((x for x in (0, 3, 5, 6, 16, 26, 36, 46, 56) if x >= m and (x >= 6 or m <= 5)), None)
        if PAIRS_INBAR:
            parts.append(f"5ペアの {hmd(hb)} UTC に始まる足は、v55 がその足の途中で始まり、{PAIRS_INBAR}、確定の後の見直しもする")
        elif pm is not None:
            parts.append(f"5ペアの {hmd(hb)} UTC に始まる足は、{hm(hb + pm * MIN)} UTC から足の途中で判定し（その分の読み込みに失敗すれば10分ごとに後へずれる）、"
                         f"確定の後の見直しもする（{DERIVED}{NOT_CHECKED}）")
        else:
            parts.append(f"5ペアの {hmd(hb)} UTC に始まる足は、足の途中では判定せず、確定の後の見直しだけで判定する（{DERIVED}仕組みで出したことで、本番の記録では確かめていない）")
    PAIRS_FIRST = "。".join(parts) if parts else f"5ペアの足は、{hmd(P0)} UTC に始まる週の初めの足から判定した"
fg = next(b for b in range(SW, SW + 86400000 + HOUR, HOUR) if v55_ms < b + HOUR + 30 * MIN)  # gold's first bar caught up
GOLD_TW = ("金の日曜 21:00 と 22:00 UTC の Twelve Data の足（金は 23:00 UTC まで閉まっている。米国の冬時間）は、分足が無く、確定の後の見直し（22:01〜22:30 と 23:01〜23:30 UTC）"
           "だけで判定する（日曜 17:00〜20:00 UTC の足は切り替えの前に始まり、判定されない）" if fg == SW else
           f"金の {span(SW, fg - HOUR)} UTC に始まる足は、v55 が始まる前に確定の30分後までの見直しが終わり、v55 では判定していない（before_v55"
           + ("。その時間の金は v54 が30分足で判定した〈切り替えの日。gold30-v20 で数え直す〉。ただし日曜 21:00 UTC に始まる30分足は、週末の窓の中〈21:30 UTC。"
              "v54 は日曜 22:00 UTC まで巡回しない〉に確定し、v54 は判定していない〈gold30-v20 では weekend_window〉。金の閉まっている日曜 21:00〜21:30 UTC は、どの版も判定していない）" if SWITCH else "）"))
gb = gst_ms // HOUR * HOUR
GOLD_IN = (f"金の足の途中の判定は {hmd(gb)} UTC に始まる足の {hm(gst_ms)} UTC から（" + ("それより前に終わった足は、足の途中では判定していない。" if gb > G0 else "")
           + ("本番の記録から読んだ時刻）" if gst_read else f"{'' if not SLIP else DERIVED}{NOT_CHECKED}。金の '1h' の購読の行がその時にあり、その分の Twelve Data の読み込みが通った場合）"))
GOLD_FIRST = f"{GOLD_TW}。{GOLD_IN}"
TW_ONLY = "LINE の src が twelve だけで、確定の後の見直しの行（seen が after_close）だけが決まりどおり（分足が無いのは見つけたことではない。weekend_window の足でもない"
if fg == SW:
    SUN_TW = f"金の日曜 21:00 と 22:00 UTC の足は、{TW_ONLY}。平日の 22:00 UTC の足〈金の毎日の休み〉も同じ）。"
else:
    # README v21.12: the release slipped past the switch: gold's Sunday bars of key 20261221 opened before fg are before_v55 (v55 has no row on them)
    SUN_B = [b for b in (SW, SW + HOUR) if b < fg]
    SUN_TW = (f"金の日曜 {' と '.join(hm(b) for b in SUN_B)} UTC の足は、日の鍵 20261221 では v55 が始まる前に確定の30分後までの見直しが終わった足で（before_v55）、"
              "v55 の行が無いのが決まりどおり。" + ("日曜 22:00 UTC の足と、" if len(SUN_B) == 1 else "")
              + f"次の週から（日の鍵 20261228 から）の金の日曜 21:00 と 22:00 UTC の足と、平日の 22:00 UTC の足（金の毎日の休み）は、{TW_ONLY}）。")
STOCKS_FIRST = ("株は 2026-12-21（現地の日付）の取引の足から（東証は 12/21 00:00 UTC〈日本時間 9:00〉、米国は 12/21 14:30 UTC〈ニューヨーク 9:30〉に始まる足）" if v55_ms <= T0 else
                "株は 2026-12-21（現地の日付）の取引の足から判定するが、v55 が始まる前に確定の45分後までの見直しが終わった足は v55 では判定していない"
                + ("（その足は v54 が確定で判定した〈切り替えの日。stocks-v20 で確かめる〉）" if SWITCH else
                 "（その足を v54 が確定で判定していれば、その v9 の行は、ほかの ID の行になる。stocks-v21 は株を数え直さないので、判定しなかった足は確かめられない）"))
FIRST_DAY = f"{PAIRS_FIRST}。{GOLD_FIRST}。{STOCKS_FIRST}"
# the report's line (step 6): shorter for a release before the switch
REPORT_FIRST = (FIRST_DAY if SLIP or fg != SW or gb != G0 or v55_ms > T0 else
                "5ペアは 12/20 22:00 UTC に始まる週の初めの足から判定し、金は日曜 21:00 と 22:00 UTC の足を確定の後の見直しだけで（金は 23:00 UTC まで閉まっている）、"
                f"足の途中は 23:00 UTC に始まる足の {hm(gst_ms)} UTC から判定し" + ("（本番の記録から読んだ時刻）" if gst_read else "（仕組みで出した時刻で、本番の記録では確かめていない）")
                + "、株は 12/21 の取引の足（東証 9:00・米国 9:30〈現地〉）から判定した")
hb0 = v55_ms // HOUR * HOUR
V55B = (f"{hmd(hb0)} UTC に始まる足は v55_began_in_bar が true（v55 がその足の途中で始まった）で、見た時刻が遅い行は決まりどおり。" if SLIP and v55_ms % HOUR else "")
ID15 = "macdx_12_26_9_w600_1h_fade100of120_in_v15"
ID15G = "macdx_12_26_9_w600_30min_fade100of120_in_v15"
ID9 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v9"
if SWITCH:
    V54_HMD = hmd(v54_ms)
    PL = HB - HOUR  # the pairs' last bar v54 judged (closed at HB, read at HB + 0, 3 and 5 minutes)
    G30B = C30 - 30 * MIN  # the last 30-minute bar v54 could judge (closed at C30)
    N30 = (SW + 86400000 - C30) // (30 * MIN)  # gold30-v20's judgeable 30-minute bars of the key from C30 (none of them in the weekend window)
    if G30_CUT:
        G30_TXT = (f"{hm(C30 - HOUR)} UTC に始まる足（{hm(C30 - 30 * MIN)} に確定）までは、v54 の判定の窓がすべてあった。{hm(G30B)} UTC に始まる足（{hm(C30)} に確定）は、"
                   f"v54 が判定できたのが {hm(C30 + MIN)}〜{hm(v54_ms)} UTC だけ（リリースで判定の窓が短くなった）。その足の LINE が ok なら、v54 がその間に判定した（決まりどおり）。"
                   f"missing なら、「v54 の判定の窓がリリースで {hm(v54_ms)} UTC までに短くなった足で、メールが無い。v54 がその間に判定しなかったのか、読み込みに失敗したのかは確かめていない」と"
                   f"「確認できていないもの」に書き、足りない（missing）には数えない（その時間は v55 の1時間足〈{hm(FG)} UTC に始まる足〉でも判定できた。{NOT_CHECKED}。下の (6)）")
        ROW_READ = f"{hm(C30 + MIN)}〜{hm(v54_ms)} UTC"
    else:
        G30_TXT = f"{hm(G30B)} UTC に始まる足（{hm(C30)} に確定）までは、v54 の判定の窓がすべてあった"
        ROW_READ = f"{hm(C30 + MIN)}〜{hm(C30 + 20 * MIN)} UTC"
    if T0 + 7 * HOUR <= v55_ms <= T0 + 14 * HOUR + 30 * MIN:
        SH_TXT = (f"v55 は {V55_HM} UTC から行を書く。東証の 12/21 の足（00:00〜06:30 UTC）は v54 が判定し（v9）、v55 はその日の東証を読んでいない（v55 が株を読むのは取引の時間と"
                  "各区切りの後30分で、東証は日本時間 16:00〈07:00 UTC〉まで）。米国の 12/21 の足（14:30 UTC から）は v55 だけが判定する（v10）。なので stocks-v20 の LINE は東証の足だけ、"
                  "stocks-v21 の LINE は米国の足だけのはず。stocks-v20 の LINE が米国の足にあれば（v54 が止まった後の v9 の行）、stocks-v21 の LINE が東証の足にあれば"
                  "（v55 が読んでいないはずの足の v10 の行）、見つけたこととして書く")
        SH_D = "東証の足。12:09 UTC より前に書かれた行" if V55_HM.endswith("12:09") else f"東証の足。{V55_HM} UTC より前に書かれた行"
    else:
        SH_TXT = (f"v55 の最初の答え（{V55_HM} UTC）より前に書かれた行が v54 の v9、後に書かれた行が v55 の v10 のはず（株の文は行が書かれた時刻を読まないので、"
                  "この分け方は確かめていない。(4) の数だけを比べる）")
        SH_D = f"{V55_HM} UTC より前に書かれた行"
    PAIRS_IB = PAIRS_INBAR or f"足の途中の判定の時刻は{DERIVED}{NOT_CHECKED}"
    G1_CU = f"{hm(max(v55_ms, FG + HOUR + MIN))}〜{hm(FG + HOUR + 30 * MIN)} UTC"  # the window v55 could catch gold's first 1-hour bar up in (derived)
    if FG < C30:
        W30 = "、".join(f"{hm(b)} UTC に始まる足は {hm(C30 + MIN)}〜{hm(v54_ms)} UTC だけ判定できた〈v54 がその足を判定したかは確かめていない。(2)〉"
                       if b == G30B and G30_CUT else f"{hm(b)} UTC に始まる足は判定の窓がすべてあった" for b in range(FG, C30, 30 * MIN))
        GOLD_OV = (f"金の {hm(FG)}〜{hm(C30)} UTC は、v54 の30分足（{W30}）と v55 の1時間足（{hm(FG)} UTC に始まる足。確定の後の見直し {G1_CU}。{NOT_CHECKED}）の両方で判定できた。"
                   "別のチャートの別の決まりなので、両方の合図とメールがあっても重複ではない（決まりどおり）。")
    else:
        GOLD_OV = f"金は {hm(C30)} UTC に確定した30分足までが v54、{hm(FG)} UTC に始まる1時間足からが v55 で、重なりは無い。"
    SWITCH_READ = (
        "v21 の切り替えの日（日の鍵 20261221）の読み方（README v21.11）: v55 のリリースは切り替え（2026-12-20 21:00 UTC）に間に合わず、"
        f"v54 の最後の答えは {V54_HMD} UTC、v55 の最初の答えは {V55_HM} UTC{SRC_NOTE}。それまでは v54 が足の確定で判定していたので、この日は v54 の分"
        "（pairs1h-v18・gold30-v20・stocks-v20。v20 の文で、手順2 ① がこの日にも出す）と v55 の分（pairs1h-v21・gold1h-v21・stocks-v21）の6つの文で読む。"
        "LINE は SUMMARY の verdict によらず出る。\n"
        "　(1) pairs1h-v18（5ペアの1時間足・確定。v54 の分）: 上の「5ペアの1時間足〈pairs1h-v18〉の読み方」のとおりに読む。"
        f"v54 が判定したのは、12/20 22:00 UTC に始まる週の初めの足から {hmd(PL)} UTC に始まる足まで（{hm(PL)} の足は {hm(HB)} UTC に確定し、"
        f"v54 が {hm(HB)}・{hm(HB + 3 * MIN)}・{hm(HB + 5 * MIN)} UTC に読んだ）。bar_open_utc が {hmd(HB)} UTC 以後の LINE は、v54 が止まった後の足（v55 が足の途中で判定する足）で、"
        "missing になるのが決まりどおり（そのため、その銘柄の SUMMARY は CHECK）。その数を「切り替えの後の5ペアの1時間足〈確定〉の合図: ◯件（v55 で足の途中の判定に移したので、"
        "確定で判定するメールは出ないのが決まりどおり）」と1行で書き、足りない（missing）には数えない。報告の確定の分の合図（expected_fires）と足りない（missing）は、"
        f"SUMMARY の数から、その銘柄の {hm(HB)} UTC 以後の missing の LINE の数を引いて書く（メール・一致・出せない・余分は SUMMARY のまま）。"
        f"{hm(HB)} UTC 以後に missing でない LINE（ok・extra など）があれば、v54 が止まった後に v15 の行があることになるので、見つけたこととして書く。"
        f"{hm(PL)} UTC に始まる足までの LINE は、ほかの日と同じに読む。\n"
        "　(2) gold30-v20（金の30分足・確定。v54 の分）: 上の「金の30分足〈gold30-v20〉の読み方」のとおりに読む。v54 は確定の1分後から20分後までに判定する。"
        f"{G30_TXT}。bar_open_utc が {hmd(C30)} UTC 以後の30分足の LINE は、v54 が止まった後の足で、missing になるのが決まりどおり。その数を"
        "「切り替えの後の金の30分足の合図: ◯件（v55 で金を1時間足・足の途中の判定にしたので、30分足のメールは出ないのが決まりどおり）」と1行で書き、足りない（missing）には数えない。"
        "報告の金の30分足の合図（expected_fires）と足りない（missing）は、SUMMARY の数から、ここで足りないに数えないとした missing の LINE の数を引いて書く。"
        f"保存足 '30min' と STALE_ROW: v55 は '30min' の保存足を読まないので、保存足は v54 の最後の読み込み（{hm(C30)} UTC の確定を読んだ時。{ROW_READ}）より後は"
        "更新されないことがある（ほかに読むものがあるかは確かめていない）。gold30-v20 には判定をやめた時刻（chart_end）が無く、保存足の最新の確定足が、"
        "その日に判定できる最後の30分足（12/21 20:30 UTC に始まる足）まで届いているかで STALE_ROW を決める。なので保存足が止まっていれば、この日の gold30-v20 は STALE_ROW に"
        f"なるのが決まりどおり（guard の row_read_utc が {ROW_READ} の中、newest_closed_open_utc が {hmd(G30B)}〈v54 が {hm(C30)} UTC の確定を読めなかったなら、それより前〉、"
        f"attention に judgeable_hours_without_a_bar〈newest_closed_open_utc が {hm(G30B)} なら {N30} のはず〉と last_day_bar_not_at_day_end）。そのときは「確認できず」とせず、"
        "「金の30分足（切り替えの前）は数え直した。切り替えの後は保存足が無く数え直せない」と書き、上の1行を「切り替えの後の金の30分足の合図: 数えられない（保存足が止まった。"
        "30分足のメールは出ないのが決まりどおり）」と書く（0件と書かない）。STALE_ROW でも LINE は出るので、newest_closed_open_utc までの30分足の LINE はほかの日と同じに読む"
        "（SUMMARY の expected_fires・missing なども、保存足にある足のもの。mail_rows はその日の全部の行）。"
        f"newest_closed_open_utc が {hm(G30B)} より前なら、{hm(G30B)} UTC に始まる足は数え直せていない（そう書く。v54 がその足を判定したかは確かめていない）。"
        f"row_read_utc が {V55_HM} UTC 以後なら、保存足は v54 の後に、ほかの読み込みで更新された（何が読んだかは確かめていない）: 保存足にある {hm(C30)} UTC 以後の足は"
        "数え直されていて、その合図は上の1行で数え、保存足に無い足の合図は数えられない（STALE_ROW でなければ、その日の全部の足が数え直されている）。\n"
        f"　(3) 株（stocks-v20 と stocks-v21）: v54 の行は1時間足の v9 の ID（stocks-v20 が見る。上の「株〈stocks-v20〉の読み方」）、v55 の行は v10 の ID（stocks-v21 が見る。"
        f"上の v21 の株の点）。{SH_TXT}。\n"
        "　(4) 相手の文の行の数: 次の数は、相手の文が数え直す行も数えるので、相手の文の数と同じなら見つけたことにしない（そのための CHECK も見つけたことにしない。"
        "違えば、両方の数を書き、見つけたこととして書く）: pairs1h-v18 の各銘柄の other_macdx_1h_rule_rows（v55 の v16 の '1h' の行も数える）＝ pairs1h-v21 のその銘柄の mail_rows。"
        "pairs1h-v21 の各銘柄の other_macdx_1h_rule_rows（v54 の v15 の '1h' の行も数える）＝ pairs1h-v18 のその銘柄の mail_rows。"
        "gold30-v20 の other_macdx_1h_rule_rows と macdx_1h_rows_after_end_1h（どちらも v55 の金の v16 の '1h' の行も数える）＝ どちらも gold1h-v21 の mail_rows。"
        "gold1h-v21 の other_macdx_1h_rule_rows（v54 の金の '30min' の v15 の行も数える）＝ gold30-v20 の mail_rows（gold30-v20 が STALE_ROW でも、その mail_rows はその日の全部の行）。"
        "stocks-v20 の各銘柄の other_stockmacd_rows（v55 の v10 の行も数える）＝ stocks-v21 のその銘柄の mail_rows（SUMMARY の無い銘柄は 0）。"
        "stocks-v21 の各銘柄の other_stockmacd_rows（v54 の v9 の行も数える）＝ stocks-v20 のその銘柄の mail_rows。相手の文の答えが無い時は、手順3 (d) のその組の mail_rows と比べる。\n"
        f"　(5) before_v55: pairs1h-v21 の、5ペアの {span(P0, PL)} UTC に始まる足（(1) の v54 が判定した足）の not_mailable before_v55 と、gold1h-v21 の、金の {span(SW, FG - HOUR)} UTC に"
        "始まる1時間足（v55 が始まる前に確定の30分後までの見直しが終わった足。その時間の金は v54 が30分足で判定した。(2)）の not_mailable before_v55 は、v55 の取りこぼしではない。"
        "報告では「仕組み上出せない〈before_v55。切り替えの日で、その足は v54 が判定した〉」に入れ、足りないとは書かない。"
        f"ただし金の {hmd(SW)} UTC に始まる1時間足は、v54 が判定できたのは後半の30分足（{hm(SW + 30 * MIN)} UTC に始まる足。{hm(SW + HOUR + MIN)}〜{hm(SW + HOUR + 20 * MIN)} UTC）"
        f"だけ: 前半の30分足（{hm(SW)} UTC に始まる足）は週末の窓の中（日曜 {hm(SW + 30 * MIN)} UTC。v54 は日曜 22:00 UTC まで巡回しない）に確定するので、v54 は判定していない"
        "（gold30-v20 は、その足に合図があれば not_mailable weekend_window と数える）。"
        f"その1時間足の not_mailable before_v55 は「仕組み上出せない〈before_v55。切り替えの日で、v54 が判定できたのは後半の30分だけ。前半の日曜 {hm(SW)}〜{hm(SW + 30 * MIN)} UTC は"
        f"金の閉まっている時間で、どの版も判定していない〉」と書き、足りないとは書かない（v55 が予定どおり切り替えの前に出ていれば、確定の後の見直し〈{hm(SW + HOUR + MIN)}〜"
        f"{hm(SW + HOUR + 30 * MIN)} UTC〉で判定した足）。"
        f"金の {hm(FG)} UTC に始まる1時間足は、v55 が確定の後の見直し（{G1_CU}、Twelve Data の保存足）で判定できた（{NOT_CHECKED}"
        + ("" if gst_ms < FG + HOUR else "。その足の分足は before_v55: 足の途中では判定していない。分足だけで届いた向きは not_mailable before_v55") + "）"
        + f"。5ペアと金の {hm(HB)} UTC に始まる足の v55_began_in_bar は true（v55 がその足の途中で始まった。決まりどおり。5ペアの{PAIRS_IB}、金の足の途中の判定は {hm(gst_ms)} UTC から"
        + ("（本番の記録から読んだ時刻）" if gst_read else f"（{NOT_CHECKED}）") + "）。\n"
        f"　(6) 重なりと抜け（仕組みの上で）: 5ペアは {hm(PL)} UTC に始まる足までが v54、{hm(HB)} UTC に始まる足からが v55 で、重なりも抜けも無い。{GOLD_OV}"
        f"金をどの版も判定しない時間は、日曜 {hm(SW)}〜{hm(SW + 30 * MIN)} UTC（金の閉まっている時間。(5)）だけ。株は、書かれた時刻で v54 と v55 に分かれ、重なりは無い。\n"
        "　(7) 報告（手順6）: この日（それを「前日」として読む火曜 12/22。先週金曜〈日の鍵 20261218〉も読むので、全部で25行まで）は、下の「日の鍵 20261221 以後（v21）」の形に "
        f"v54 の分を足して書く。5ペアは銘柄ごとに1行で、確定の分〈v54。{hm(PL)} UTC に始まる足まで〉と足の途中の分〈v55。{hm(HB)} UTC に始まる足から〉を「／」で並べる"
        "（例: 「USD/JPY（1時間足）: 確定〈v54〉合図◯件・メール◯件・一致◯… ／ 足の途中〈v55〉合図◯件・メール◯件…」。合図もメールも無い銘柄は「合図0件」とまとめてよい）。"
        f"続けて「切り替えの後の5ペアの1時間足〈確定〉の合図」の1行。金は「金（30分足・確定〈v54〉。{hm(C30)} UTC までに確定した足）」と「金（1時間足・足の途中〈v55〉）」の2行と、"
        "「切り替えの後の金の30分足の合図」の1行" + (f"（{hm(G30B)} UTC に始まる足が missing なら、その1件もこの行に添える）" if G30_CUT else "") + "。"
        "ほかの ID の行は、(4) が同じなら「v54 と v55 の互いの行: 相手の文の数と同じ（決まりどおり）」と1行、違えばその数を書く。株は1〜2行（v54 の分と v55 の分）。"
        "v21 の最初の日の1行も書く。先週金曜の分は、日の鍵 20261220 までの日の形で、5ペアは合図のある銘柄だけを1行ずつ（ほかは「合図0件」とまとめる）、金1行・株1行に縮めてよい。"
        "この日に v20 の文を送れなかった時は、次の文をそのまま書く。pairs1h-v18: "
        f"「5ペアの1時間足（確定・v54。{hmd(PL)} UTC に始まる足まで）の判定は数え直していません」。gold30-v20: 「金の30分足（確定・v54。{hmd(C30)} UTC までに確定した足）の"
        "判定は数え直していません」。stocks-v20: 「株の行どうしの確かめ（v54 の1時間足の行）はしていません」。\n\n")
else:
    SWITCH_READ = ""


def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f"{n} x {old[:90]!r} (want {count})")
    s = s.replace(old, new)


ID16 = "macdx_12_26_9_w600_1h_fade100of120_in_v16"
ID10 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
OWNER = "「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」"

# 1. the opening sentence: v21 after v20
rep("〈v20。signal-alerts v54。日の鍵 20261211 が切り替えの日。決まりは100%のまま〉。",
    "〈v20。signal-alerts v54。日の鍵 20261211 が切り替えの日。決まりは100%のまま〉。"
    "2026-12-20 21:00 UTC（1797800400000。日本時間 12/21 6:00、週の初め）に始まる足から、5ペア・金・株のどの「MACD の逆張り」も、足の確定を待たずに、足の途中で青い線が枠の端（100%）に届いた時点でメールする"
    f"〈v21。signal-alerts v55。ルール ID は5ペアと金が {ID16}〈行の pair で分かれる〉、株が {ID10}。金は1時間足だけに戻し、30分足はやめた。日の鍵 20261221 が最初の日"
    + (f"で、v55 のリリースが切り替えの後の {V55_HM} UTC にずれたので、v54 との切り替えの日〉。" if SWITCH else "〉。"))

# 2. the rules: DOCS and README v21, and the v21 bullet first
rep("見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161・§8.163・§8.164・§8.165、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19・v20）:\n",
    f"見る決まり（docs の v41・v43 を出した記録と §8.158・§8.159・§8.160・§8.161・§8.163・§8.164・§8.165・{DOCS}、scripts/morning-check/README.md の v11・v12・v13・v14・v15・v16・v17・v18・v19・v20・v21）:\n"
    f"・v21（足の途中で判定。signal-alerts v55。オーナーの{OWNER}と「金は1時間足で判断して」〈どちらも 2026-12-17〉。どちらも測らずに入れた）: "
    f"v54 の最後の答えは {V54_LAST_UTC} UTC、v55 の最初の答えは {V55_FIRST_UTC} UTC{SRC_NOTE}。"
    "2026-12-20 21:00 UTC（1797800400000、日本時間 12/21 6:00、日の鍵 20261221 の始まり、週の初め）以後に始まる足から、5ペア・金・株のどれも、足の確定を待たずに判定する"
    "（切り替えは初め 2026-12-17 21:00 UTC の予定だったが、リリースが間に合わず、オーナーの答え〈2026-12-18「いいですよ、月曜からで進めて」〉のとおり週の初めにした。"
    + (f"v55 は市場の閉まっている週末に出す予定だったが、リリースは切り替えの後の {V55_HM} UTC になった。v55 は切り替えの前に始まった足は判定しない）。"
       f"日の鍵 20261221 は、{V54_HMD} UTC までは v54 が足の確定で判定した切り替えの日（下の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」）。"
       if SWITCH else "v55 は市場の閉まっている週末に出し、切り替えの前に始まった足は判定しない）。")
    + "決まり: 足 n の高値（売り）か安値（買い）を、その足の終値の代わりにして MACD を出したとき、青い線が新しい120本の枠の上の端（買いは下の端）そのもの（100%）にあり、"
    "一つ前の足は、その足の確定の時に端でなかった → 売り（SELL）〈下の端なら買い（BUY）〉。上と下の両方に同時に届いたら、メールしない。1本の足に送るのは一方の向きだけ（先に届いた向き）。"
    "足の途中で端に届いても確定では端でなかった足の次の足は、また送れる。"
    f"行は kind signal・interval 1h。ルール ID は5ペアと金が {ID16}（行の pair で分かれる）、株が {ID10}"
    "（購読は、5ペアは今までどおり '1h' の macdx の行、金は v55 のために足した '1h' の macdx の行〈'30min' の行の双子〉、株は今までどおり '15min' の stockmacd の行）。"
    "bar_time は足の始まり、closed_at は本番が届きを見た時刻（足の終わりではない）、entry は見た時の値段（5ペアは足の途中なら売りは BID・買いは ASK のその時の値、確定の後は BID・ASK の終値。"
    "金は足の途中なら Swissquote の最新の分の終値、確定の後は Twelve Data の終値。株は Yahoo のその時の値か足の終値）。"
    "読み方: 5ペアは毎分の読み込み（GMO の1時間足のファイル）と、確定の0・3・5分後の見直し。金は毎分は Swissquote の分足（gold_tick_bars）、"
    "確定の1〜30分後に Twelve Data の1時間足（live_chart_fallback の XAU/USD の '1h' の行）で見直し。株は取引の時間の毎分と、各区切りの後30分（足の終わりから45分を過ぎた足は送らない）。"
    "週末: 金曜 20:00 UTC に始まる足は足の途中だけで判定され、確定の後の見直しは無い（金曜 21:00 UTC から巡回が止まる）。"
    "金は分足の無い時間（金の閉まっている日曜 23:00 UTC まで〈米国の冬時間〉と、毎日の休み〈ニューヨーク 17:00、冬は 22:00 UTC〉）は足の途中を判定できず、"
    "その時間の Twelve Data の足は確定の後の見直しだけで判定される。"
    f"最初の日（日の鍵 20261221）: {FIRST_DAY}。"
    + (f"金の30分足の判定はやめた（v54 は {V54_HMD} UTC まで動き、金の30分足は {hmd(C30)} UTC に確定した足まで判定できた。日の鍵 20261219・20261220 は週末で、"
       if SWITCH else "金の30分足の判定はやめた（v54 が最後に判定するのは、金曜 2026-12-18 の足〈日の鍵 20261218〉で、金曜 21:00 UTC から巡回が止まる。日の鍵 20261219・20261220 は週末で、")
    + "判定する足は無い）。金の '30min' の購読の行は残っていて、v55 は '1h' の行を読む（食い違いではない）。"
    "数え直しは、日の鍵 20261221 から pairs1h-v21・gold1h-v21・stocks-v21（pairs1h-v21 は5ペアの足を GMO の高値・安値で、gold1h-v21 は金の足を Twelve Data の足と Swissquote の分足の2つで"
    "数え直し、どちらも行を1つずつ確かめる。stocks-v21 は株の行どうしの確かめ。README v21）。"
    + ("日の鍵 20261221（切り替えの日）は、v54 の分を v20 の pairs1h-v18・gold30-v20・stocks-v20 でも数え直す（6つの文）。" if SWITCH else "")
    + "日の鍵 20261220 までは v20 のまま。読み方は、下の「足の途中の判定（日の鍵 20261221 から。v21）の読み方」"
    + ("と「v21 の切り替えの日〈日の鍵 20261221〉の読み方」" if SWITCH else "")
    + "。足の途中で届いた時点で送る形は、何も測っていない（勝率などは、この照合でも測らない）。\n")

# 3. the sends and readings of v20 bounded at key 20261220
rep("日の鍵 20261212 からは pairs1h-v18・gold30-v20・stocks-v20", "日の鍵 20261212〜20261220 は pairs1h-v18・gold30-v20・stocks-v20")
rep("START_MS が 1797022800000 以上（日の鍵 20261212 以後。v20）なら pairs1h-v18・gold30-v20・stocks-v20。",
    ("START_MS が 1797886800000 以上（日の鍵 20261222 以後。v21）なら pairs1h-v21・gold1h-v21・stocks-v21。"
     "1797800400000 以上 1797886800000 未満（日の鍵 20261221。v21 の切り替えの日）なら pairs1h-v18・pairs1h-v21・gold30-v20・gold1h-v21・stocks-v20・stocks-v21。" if SWITCH else
     "START_MS が 1797800400000 以上（日の鍵 20261221 以後。v21）なら pairs1h-v21・gold1h-v21・stocks-v21。")
    + "1797022800000 以上 1797800400000 未満（日の鍵 20261212〜20261220。v20）なら pairs1h-v18・gold30-v20・stocks-v20。")
TO20 = "20261220 まで" + ("。日の鍵 20261221 は v54 の分を、下の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」とあわせて読む" if SWITCH else "")
rep("5ペアの1時間足（pairs1h-v18。日の鍵 20261208 から）の読み方", f"5ペアの1時間足（pairs1h-v18。日の鍵 20261208 から {TO20}）の読み方")
rep("金の30分足（gold30-v20。日の鍵 20261211 から）の読み方", f"金の30分足（gold30-v20。日の鍵 20261211 から {TO20}）の読み方")
rep("株（stocks-v20。日の鍵 20261211 から）の読み方", f"株（stocks-v20。日の鍵 20261211 から {TO20}）の読み方")
rep("日の鍵 20261211 からは v20。下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」「金の30分足〈gold30-v20〉の読み方」「株〈stocks-v20〉の読み方」。",
    "日の鍵 20261211 から 20261220 までは v20。下の「v20 の切り替えの日〈日の鍵 20261211〉の読み方」「金の30分足〈gold30-v20〉の読み方」「株〈stocks-v20〉の読み方」。"
    "日の鍵 20261221 からは v21。下の「足の途中の判定（日の鍵 20261221 から。v21）の読み方」。"
    + ("日の鍵 20261221 は、v20 の3つの文も送る切り替えの日（下の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」）。" if SWITCH else ""))

# 4. the readings: v21's come first from key 20261221
rep("日の鍵 20261130 以後の日（v13・v14）の読み方",
    "日の鍵 20261221 以後は、下の「足の途中の判定（日の鍵 20261221 から。v21）の読み方」が、それより前の版の読み方に優先する（前の版の読み方の「から」「以後」は、日の鍵 20261220 までのこと"
    + ("。日の鍵 20261221〈切り替えの日〉の v20 の3つの文は、下の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」のとおり" if SWITCH else "") + "）。\n\n"
    "日の鍵 20261130 以後の日（v13・v14）の読み方")
V21_READ = (
    "足の途中の判定（日の鍵 20261221 から。v21）の読み方（README v21）:\n"
    "・答えの形: pairs1h-v21（SUMMARY は5行〈USD/JPY・EUR/JPY・AUD/JPY・EUR/USD・AUD/USD〉）と gold1h-v21（SUMMARY は1行〈XAU/USD〉）は、pairs1h-v18・gold1h-v17 の形に次を足したもの。"
    f"RUN: rule は {ID16}、rule_kind は touch、go_live_utc は 2026-12-20 21:00、v55_first_utc は {V55_FIRST_UTC[:16]}、catch_up_window_s は pairs1h-v21 が 359.999・gold1h-v21 が 1800、"
    f"inbar_source と catch_up_source（足の途中と確定の後に、どの値で判定したか）、gold1h-v21 だけ gold_state_first_utc（金の分足で足の途中の判定を数えた最初の分）が {GST_UTC} のはず（違えば、そのまま書く）。"
    "SUMMARY: both_bars（高値が上の端に、安値が下の端に、両方とも届いた足の数）、both_unmailed、unchecked_why、entry_outside_bar、entry_unchecked、closed_at_outside_window、"
    "rows_in_bar・rows_after_close（足の途中で見た行と、確定の後の見直しで見た行の数）、seen_min_s・seen_max_s（足の始まりから、本番が届きを見た時刻までの秒）、rows_not_by_their_source（金だけ意味がある）。"
    "band_bars は、足の途中で青い線が枠の端に届いた足の数（一つ前の足は問わない）。expected_fires は決まりの届きがある足の数（両方に届いた足は1つと数える。仕組み上出せない足も入る）。"
    "LINE: seen（in_bar＝足の途中で見た、after_close＝確定の後の見直しで見た）、seen_min_s・seen_max_s、high・low（5ペア: 判定に使った足の高値・安値）、"
    "high_twelve・low_twelve・high_ticks・low_ticks（金: Twelve Data の足と分足の高値・安値）、both、src（金: twelve＝Twelve Data の足で届いた、ticks＝分足で届いた、両方）、"
    "k_first・k_other（金: その向きと反対の向きが、分足で最初に届いた分。0〜59）、phantom（金: 保存足に無い足を、分足だけで数え直した）、v55_began_in_bar（v55 が足の途中で始まった足）、"
    "paid は確定の後の行が持つはずの値段（5ペアは売りが BID の終値・買いが ASK の終値、金は Twelve Data の終値）、entry_diff_ticks は確定の後の行の値段と paid の差。\n"
    "・verdict に both が増える: 高値が上の端に、安値が下の端に、両方とも届いた足で、メールが無い（LINE の side は BOTH）。どちらか一方のメールでも（LINE は ok で both が true）、"
    "メール無しでも決まりどおり。見つけたことではない。\n"
    "・unchecked（why が weekend_last_bar）: 金曜 20:00 UTC に始まる5ペアの足で、決まりの届きがあるのにメールが無い。確定の後の見直しが無く、足の途中の最後の読み込みより後に届いたのかどうかは、"
    "1時間足から分からない。「確認できていないもの」に書き、「足りない」とは書かない。unchecked の why が no_window（数え直しの窓が無い足の行）か no_minutes（金: 分足が無い時間の、足の途中の行）なら、そのまま書く。\n"
    "・not_mailable の理由: weekend_window（週末に始まって週末に終わる足。金の Twelve Data の日曜 17:00〜20:00 UTC の足など）、before_v55（v55 がまだその足を判定していなかった足。"
    f"{KEYS_B}の初めの足だけ: v55 の始まりが切り替えの後にずれた時、または金の足の途中の最初の判定〈RUN の gold_state_first_utc〉が 12/21 00:00 UTC 以後〈12/20 23:00 UTC に始まる足より後〉だった時。"
    "5ペアは v55 が始まる前に見直しまで終わった足。"
    "金は、分足では gold_state_first_utc より前に終わった足、保存足では v55 が始まる前に見直しの窓〈確定の30分後〉が終わった足"
    + ("。日の鍵 20261221 は切り替えの日で、その足は v54 が確定で判定した。下の「v21 の切り替えの日」(5)" if SWITCH else "") + "）、"
    "last_minute（金: 分足で、足の最後の1分にだけ届いた。足の途中の最後の読み込みは、その分の初めの数秒しか見ない）、"
    "weekend_no_catch_up（金: 金曜 20:00 UTC の足で、Twelve Data の足だけが届いた。見直しが無い）、no_state（金: その前の Twelve Data の足が無く、足の途中を判定できない）、"
    "no_subscription、twelve_daily_cap、before_go_live（日の鍵 20261221 からは出ないはず）。報告では日本語で書く。\n"
    "・行の確かめ（どれも 0 でなければ見つけたこととして、数字と、原因は推測しないで書く。保存された値と、本番が読んだ時の値の違いの可能性はある）: "
    "entry_outside_bar（足の途中の行の値段が、その足の値幅〈5ペアは売りが BID・買いが ASK の安値〜高値、金は見た時までの分足の安値〜高値〉の外）、"
    "entry_differs（確定の後の行の値段が終値〈5ペアは BID・ASK の終値、金は Twelve Data の終値〉と違う）、"
    "closed_at_outside_window（見た時刻が、足の始まりより前、見直しの窓〈5ペアは確定の6分後、金は確定の30分後〉より後、金は確定の1分後より前の見直し、または週末の窓の中）、"
    "rows_not_by_their_source（金: 足の途中の行なのに、その時までの分足では届いていない、または確定の後の行なのに Twelve Data の足では届いていない）、other_side（1本の足に両方の向きの行）、stop_or_target。"
    "entry_unchecked（値段を確かめる値幅が無い行の数）と rows_after_close（見直しで見た行の数）は、数をそのまま書く（見つけたことではない）。\n"
    "・missing（足りない）: 5ペアは、片方の向きだけ届いた足で、行が無い（確定の後の見直しが最後の高値・安値を見るので、メールが出るはず）。"
    "金は、Twelve Data の足が片方の向きだけ届いた足か、分足で反対の向きと同時に見られないほど早く届いた足で、行が無い。"
    "金の missing で、LINE に k_other がある（反対の向きにも分足で届いた）ときは、「足の状態が遅れて作られた〈Twelve Data の読み込みの失敗など〉か、"
    "読み込みが次の分にずれた場合、両方同時に見えて送られないことがある。確かめていない」と添える（手順5 の足の途中の記録が残っていれば、その足を見る。"
    "both_reads が 0 より大きく、first_hit_utc が無いか足の始まりから k_other 分より後なら、または why に no_state があれば、「決まりどおりの可能性」と書く）。"
    "extra（余分）の why: 反対の入り／一つ前の足が確定でもう端だった／端が無い（120本に0より上〈下〉の値が無い）／高値（安値）が線を端に届かせていない。\n"
    "・金: 足の途中は Swissquote の分足、確定の後は Twelve Data の保存足で数え直す（本番と同じ2つ）。LINE の src がどちらで届いたかを示す。2つの値の違いは測っていない。"
    "片方の値だけが届いた向きのメールは ok（src で分かる）。保存足に金曜 20:00 UTC の足が無い土曜の朝は、分足だけでその足を数え直す（guard の phantom_bar_utc、LINE の phantom）。"
    "guard の minutes_in_day・hours_with_minutes・inbar_hours_without_minutes（分足が無い時間の数。金の閉まっている時間〈日曜 23:00 UTC まで・毎日の休みのニューヨーク 17:00 台〉は数えない。その時間は足の途中を判定できなかった。見つけたことではない）は、数をそのまま書いてよい。\n"
    f"・最初の日（日の鍵 20261221）: v55 の最初の答えは {V55_FIRST_UTC} UTC{V55_NOTE}。{V55B}{FIRST_DAY}。"
    "金の分足での数え直しは、RUN の gold_state_first_utc の分から（その分の足はその分から、後の足は分1から）。"
    + SUN_TW +
    "v55 の始まりが切り替えの後にずれたら、それより前に見直しの窓（5ペアは確定の5分後、金は30分後）が終わった足は before_v55。"
    + (f"日の鍵 20261221 は切り替えの日（v55 のリリースが切り替えの後の {V55_HM} UTC にずれ、それまでは v54 が確定で判定した）。v54 の v15 の行（5ペアの '1h'、金の '30min'）と"
       "株の v9 の行は、ほかの ID の行（other_macdx_1h_rule_rows・other_stockmacd_rule_rows）に入るが、下の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」(4) のとおり、"
       "相手の文の mail_rows と同じなら見つけたことにしない。\n" if SWITCH else
       "日の鍵 20261221 の v15 の行（v54 の確定の判定の行）や金の '30min' の行は、ほかの ID の行（other_macdx_1h_rule_rows）として見つけたことになる"
       "（v54 は金曜 2026-12-18 21:00 UTC で巡回が止まり、v55 は切り替えの前の週末に出す予定なので、日の鍵 20261221 には無いはず。あれば「v55 の始まりが遅れた可能性」と添える）。\n")
    + "・other_macdx_1h_rule_rows（5ペア・金とも、その銘柄の macdx の行のうち、interval 1h の v16 の ID でないもの。足は問わない。名前は前の版のまま）は、どの日も 0 でなければ見つけたこととして書く"
    + ("（日の鍵 20261221 は、下の「v21 の切り替えの日」(4) のとおり）" if SWITCH else "") +
    "（v15 の行、金の '30min'・'15min' の行、96% の ID の行も入る）。購読は5ペアと金の '1h' の macdx の行だけを数える（金の '30min' の行は v55 が読まず、数えない）。"
    "lag（lag_min_s・lag_max_s）は、日の鍵 20261221 からは、本番が届きを見てから送るまでの秒（数秒のはず。本番ではまだ見ていない。数字はそのまま書く）。\n"
    "・5ペアの history_files_missing と NO_DATA、金の STALE_ROW は、pairs1h-v18・gold1h-v17 と同じに読む（金の STALE_ROW は、確定の後の見直しができる最後の足まで保存足が届いているかで決める。"
    "金曜 20:00 UTC の足は見直しが無いので、それには数えない）。\n"
    f"・株（stocks-v21）: 答えの形は stocks-v20 に似ているが、表の足と切り替えは無い（どの株も1時間足、ID は {ID10}）。"
    f"RUN は sql が stocks.sql v21、rule が {ID10}、rule_kind が touch、touch_from_utc が 2026-12-20 21:00、window_after_end_s が 2700、us_early_closes、recounted が false のはず。"
    "SUMMARY: chart（1h）, bars, buy_bars, sell_bars, mail_rows, not_sent_rows, duplicates, other_side, entries_differ（同じ時刻に書かれた行の値段の違い。別の時刻に見た行の値段が違うのは決まりどおり）, "
    "stop_or_target, interval_not_its_chart（1h でない行）, closed_at_outside_window（見た時刻が、足の始まりより前か、足の終わり〈東証の 11:00 と 15:00 の足は30分、"
    "米国の 15:30 の足と早く終わる日の 12:30 の足は30分、ほかは1時間〉の45分後より後。45分は確定の後の見直しの限りで、足の途中の判定には限りが無い"
    "〈Yahoo の最後の値が足の中にある間は、その足は途中のまま。取引の無い株は、45分を過ぎてから見ることがある〉。0 でなければ見つけたこととして数字を書き、"
    "本番の誤りとは書かない。手順5 の巡回の記録〈mode が stocks の記録〉が残っていれば、その株の market_time と forming を見て、そのまま書く）, before_touch_rule, "
    "rows_in_bar・rows_after_end（足の途中で見た行と、足の終わりの後に見た行。東証は Yahoo が約15分遅れるので、足の途中の届きでも見た時刻が足の終わりより後になることがある。見つけたことではない）, "
    "seen_min_s・seen_max_s, lag_min_s・lag_max_s（見てから送るまで）, subscriptions, other_stockmacd_rows（v10 でない ID の株の行。v54 の v9 の行も入る）。"
    "LINE は足ごとに ok か check（why に理由）、seen・moments（見た時刻の数）。interval_not_its_chart・closed_at_outside_window・entries_differ・before_touch_rule・other_stockmacd_rule_rows は、"
    "0 でなければ見つけたこととして書く" + ("（other_stockmacd_rule_rows は、日の鍵 20261221 は下の「v21 の切り替えの日」(4) のとおり）" if SWITCH else "")
    + "。株の届きが本当にあったか、届いてもメールが無かった株があるかは、この照合では確かめられない（株は足が保存されていない）。\n\n")
rep("金の30分足（gold30-v14。日の鍵 20261202 から）の読み方", V21_READ + SWITCH_READ + "金の30分足（gold30-v14。日の鍵 20261202 から）の読み方")

# 5. step 2 (1): the names and the day sets
rep("文」を、手順3 の順の文の名前（gold30-v20・", "文」を、手順3 の順の文の名前（pairs1h-v21・gold1h-v21・stocks-v21・gold30-v20・")
rep("NAMES = ('gold30-v20', ", "NAMES = ('pairs1h-v21', 'gold1h-v21', 'stocks-v21', 'gold30-v20', ")
rep("V22_FROM = 1797022800000  # v20 の切り替えの日の次の日 = 2026-12-11 21:00 UTC（日の鍵 20261212。金は gold30-v20 だけ、株は stocks-v20）\n",
    "V22_FROM = 1797022800000  # v20 の切り替えの日の次の日 = 2026-12-11 21:00 UTC（日の鍵 20261212。金は gold30-v20 だけ、株は stocks-v20）\n"
    "V23_FROM = 1797800400000  # v21 (signal-alerts v55、足の途中で100%に届いた時点で判定。5ペア・金・株) の最初の GMO の日 = 2026-12-20 21:00 UTC（日の鍵 20261221。5ペアは pairs1h-v21、金は gold1h-v21、株は stocks-v21）\n"
    + ("V24_FROM = 1797886800000  # v21 の切り替えの日の次の日 = 2026-12-21 21:00 UTC（日の鍵 20261222。v55 のリリースが切り替えの後にずれたので、日の鍵 20261221 は v54 の v20 の3つの文も送る）\n" if SWITCH else ""))
rep("else: send = ('pairs1h-v18', 'gold30-v20', 'stocks-v20')\n",
    "elif S < V23_FROM: send = ('pairs1h-v18', 'gold30-v20', 'stocks-v20')\n"
    + ("elif S < V24_FROM: send = ('pairs1h-v18', 'pairs1h-v21', 'gold30-v20', 'gold1h-v21', 'stocks-v20', 'stocks-v21')\n" if SWITCH else "")
    + "else: send = ('pairs1h-v21', 'gold1h-v21', 'stocks-v21')\n")
# step 2 (3): the RUN values
rep("stocks-v20 は stocks.sql v20、", "stocks-v20 は stocks.sql v20、pairs1h-v21 は pairs1h.sql v21、gold1h-v21 は gold1h.sql v21、stocks-v21 は stocks.sql v21、")
rep("gold30-v20 は 2026-12-11 13:00（end_1h_utc も 2026-12-11 13:00）のはず（違えば、そのまま書く）。",
    "gold30-v20 は 2026-12-11 13:00（end_1h_utc も 2026-12-11 13:00）のはず（違えば、そのまま書く）。"
    f"pairs1h-v21・gold1h-v21 は、go_live_utc が 2026-12-20 21:00、v55_first_utc が {V55_FIRST_UTC[:16]}、rule が {ID16}、rule_kind が touch、"
    f"gold1h-v21 は gold_state_first_utc が {GST_UTC} のはず（違えば、そのまま書く）。")
rep("stocks-v20 の RUN は、rule・rule_1h・rule_5min・rule_30min・charts が stocks-v16 と同じ（charts は切り替えの前の表）で、switch_utc が 2026-12-11 03:50:00、chart_after_switch が 1h のはず。",
    "stocks-v20 の RUN は、rule・rule_1h・rule_5min・rule_30min・charts が stocks-v16 と同じ（charts は切り替えの前の表）で、switch_utc が 2026-12-11 03:50:00、chart_after_switch が 1h のはず。"
    f"stocks-v21 の RUN は、rule が {ID10}、rule_kind が touch、touch_from_utc が 2026-12-20 21:00、window_after_end_s が 2700 のはず。")

# 6. step 3: the order and (d)
rep("・日の鍵 20261212 以後（v20）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の30分足（gold30-v20）→ (s) 株（stocks-v20）。",
    ("・日の鍵 20261222 以後（v21）: (a) 5ペアの1時間足・足の途中（pairs1h-v21）→ (b) 金の1時間足・足の途中（gold1h-v21）→ (s) 株（stocks-v21）。\n"
       f"・日の鍵 20261221（v21 の切り替えの日。v54 は {hm(v54_ms)} UTC まで、v55 は {hm(v55_ms)} UTC から）: (a) 5ペアの1時間足・確定（pairs1h-v18）→ (a2) 5ペアの1時間足・足の途中"
       "（pairs1h-v21）→ (b) 金の30分足・確定（gold30-v20）→ (b2) 金の1時間足・足の途中（gold1h-v21）→ (s) 株・v54（stocks-v20）→ (s2) 株・v55（stocks-v21）。\n" if SWITCH else
       "・日の鍵 20261221 以後（v21）: (a) 5ペアの1時間足・足の途中（pairs1h-v21）→ (b) 金の1時間足・足の途中（gold1h-v21）→ (s) 株（stocks-v21）。\n")
    +
    "・日の鍵 20261212〜20261220（v20）: (a) 5ペアの1時間足（pairs1h-v18）→ (b) 金の30分足（gold30-v20）→ (s) 株（stocks-v20）。")
rep("火曜 12/15 の「先週金曜」は日の鍵 20261211〈v20 の切り替えの日〉）。",
    "火曜 12/15 の「先週金曜」は日の鍵 20261211〈v20 の切り替えの日〉。火曜 12/22 の「前日」は日の鍵 20261221〈v21 の最初の日"
    + ("で切り替えの日。pairs1h-v18・pairs1h-v21・gold30-v20・gold1h-v21・stocks-v20・stocks-v21 の6つ" if SWITCH else "。pairs1h-v21・gold1h-v21・stocks-v21")
    + "〉、「先週金曜」は日の鍵 20261218〈v20 の最後の平日。pairs1h-v18・gold30-v20・stocks-v20〉）。")
rep("見ている組は、日の鍵 20261207 以後の日（v16）: ",
    f"見ている組は、日の鍵 20261221 以後の日（v21）: USD/JPY・EUR/JPY・AUD/JPY・EUR/USD・AUD/USD・XAU/USD の interval 1h・{ID16} と、どの株も interval 1h・{ID10}"
    "（ほかの組は、v54 の v15 の行や金の 30min の行も含めて「照合の外のメール」。同じ行が文の「ほかの ID の行」にも出たら1回だけ書く"
    + (f"。日の鍵 20261221〈切り替えの日〉は、ほかに v54 の組: 5ペアの interval 1h・{ID15}〈{hmd(PL)} UTC に始まる足まで〉、XAU/USD の interval 30min・{ID15G}"
       f"〈{hmd(C30)} UTC に確定した足まで〉、どの株も interval 1h・{ID9}〈{SH_D}〉" if SWITCH else "")
    + "）。"
    "日の鍵 20261207 から 20261220 までの日（v16）: ")

# 7. step 4: the bar lengths, the SUMMARY rows, the v21 values and lag, the shares
rep("pairs1h-v11・pairs1h-v18・gold-v11・gold1h-v17・gold1h-v20 は1時間後。",
    "pairs1h-v11・pairs1h-v18・gold-v11・gold1h-v17・gold1h-v20 と pairs1h-v21・gold1h-v21 は1時間後〈v21 の足の途中で見た行は、見た時刻がそれより前〉。")
rep("pairs1h-v18 は5行、金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も gold15-v19 も gold1h-v20 も gold15-v20 も gold30-v20 も1行。",
    "pairs1h-v18 と pairs1h-v21 は5行、金は gold-v11 も gold30-v14 も gold30-v15 も gold1h-v17 も gold15-v19 も gold1h-v20 も gold15-v20 も gold30-v20 も gold1h-v21 も1行。")
rep("・RUN（1行）: 手順2 ③。",
    "・日の鍵 20261221 からの pairs1h-v21・gold1h-v21・stocks-v21 の値と verdict（both など）は、上の「足の途中の判定（日の鍵 20261221 から。v21）の読み方」のとおり。下の点は、それに無いことだけに使う。\n"
    "・RUN（1行）: 手順2 ③。")
rep("lag_min_s・lag_max_s（確定から送るまでの秒数。",
    "lag_min_s・lag_max_s（確定から送るまでの秒数〈日の鍵 20261221 からの pairs1h-v21・gold1h-v21・stocks-v21 は、本番が届きを見てから送るまでの秒数。数秒のはず。本番ではまだ見ていない〉。")
rep("・株（stocks-v13 と stocks-v16〈v16。",
    "・株（stocks-v21。日の鍵 20261221 から）: 上の「足の途中の判定（日の鍵 20261221 から。v21）の読み方」の株の点のとおり。次の株の点は日の鍵 20261220 まで。\n"
    "・株（stocks-v13 と stocks-v16〈v16。")

# 8. step 5: the touch records left out of the close-path query, the minute-path query, gold's '1h'
rep("as why from r, jsonb_array_elements(r.content::jsonb->'reads') e where e->>'interval' = IV and e->>'pair' = 'PAIR' group by 1 order by 1 desc limit 10",
    "as why from r, jsonb_array_elements(r.content::jsonb->'reads') e where e->>'touch' is null and e->>'interval' = IV and e->>'pair' = 'PAIR' group by 1 order by 1 desc limit 10")
rep("調べたい足が出ないときは、「記録が消えた（約6時間）可能性。原因不明」と書く。\n",
    "調べたい足が出ないときは、「記録が消えた（約6時間）可能性。原因不明」と書く。\n"
    "日の鍵 20261221 から（v21。5ペアも金も IV は '1h'）: 上の問い合わせは確定の後の見直しの記録で、fade に fresh・entry・price・touch（判定に使った高値・安値）・both・skipped"
    "（before_touch_rule は v54 が判定した足）・state（次の足の状態を書いたか）が出る。足の途中の記録（毎分の、touch が true の記録）は次の形で見る（足ごとに1行。値段は出さない）:\n"
    "with r as materialized (select created, content from net._http_response where content like '%\"mode\":\"indicators\"%' order by created desc limit 400) "
    "select e->>'open' as open, count(*) as reads, to_char(min(r.created) at time zone 'UTC', 'MM-DD HH24:MI:SS') as first_read_utc, "
    "to_char(max(r.created) at time zone 'UTC', 'MM-DD HH24:MI:SS') as last_read_utc, "
    "to_char(min(r.created) filter (where e->>'state' in ('hit', 'miss')) at time zone 'UTC', 'MM-DD HH24:MI:SS') as first_judged_utc, "
    "to_char(min(r.created) filter (where e->>'state' = 'hit') at time zone 'UTC', 'MM-DD HH24:MI:SS') as first_hit_utc, "
    "count(*) filter (where e->>'state' = 'miss') as miss_reads, string_agg(distinct e->>'entry', ' ') as entry_sides, "
    "string_agg(distinct e->>'state_from', ' ') as state_from, count(*) filter (where e ? 'both') as both_reads, count(*) filter (where e->>'done' = 'true') as done_reads, "
    "to_char(max(r.created) filter (where e ? 'skipped' or e ? 'error') at time zone 'UTC', 'MM-DD HH24:MI:SS') as last_skip_utc, "
    "string_agg(distinct coalesce(e->>'skipped', e->>'error') || coalesce('/' || (e->>'fallback'), ''), ' ') as why from r, jsonb_array_elements(r.content::jsonb->'reads') e "
    "where e->>'touch' = 'true' and e->>'interval' = '1h' and e->>'pair' = 'PAIR' group by 1 order by 1 desc limit 10\n"
    "open は足の始まり（UTC）、first_judged_utc はその足を初めて判定した（state が hit か miss の）読み込み、first_hit_utc は届きを初めて見た読み込み、last_read_utc は最後の読み込み、"
    "miss_reads は届きの無かった読み込みの数、entry_sides は記録の entry（SELL か BUY の向き。値段ではない）、state_from は足の状態をどこから得たか（memo・read・computed・none）、"
    "last_skip_utc は判定しなかった最後の読み込み、why は判定しなかった理由（skipped か error。/ の後は足の状態を作らなかった理由: no_state/close_due・no_state/close_window・"
    "no_state/retry_wait・no_forming・no_ticks・deadline・maintenance など）。足の始まりの数分の no_state（close_due・close_window・retry_wait）は仕組みどおりで、見つけたことではない"
    "（金はふつう分0〈確定の後の Twelve Data の読み込みの前〉、5ペアは足の状態が作られるまで〈ふつうは分0〜5。作られなければ分6・16・…・56の読み直しまで〉）。"
    "メールの数は signal_alerts の行（LINE・SUMMARY）で数え、記録の macdx: の合図では数えない（届きを見た後は、その足の毎分の記録に同じ合図がくり返し出る）。"
    "after_close の行で、その足の last_read_utc が足の最後の分（分59）にあり、miss_reads がそれまでの読み込みのほとんどで、last_skip_utc が足の始まりの数分なら、"
    "最後の読み込みより後に届いた（決まりどおり）。金の after_close の行で src が twelve だけなら、分足では届いていない（Swissquote と Twelve Data の値の違い。決まりどおり）。"
    "足の始まりの数分より後に skipped や error があれば、その時は足の途中を判定していない（気づいたことに書き、原因は推測しない）。"
    "金の missing の LINE は、その足の行で、both_reads が 0 より大きく first_hit_utc が無い（または足の始まりから k_other 分より後）か、why に no_state があれば、"
    "「決まりどおりの可能性（足の状態が遅れたか、読み込みが次の分にずれ、両方同時に見えた）」と書く（first_judged_utc が分1より遅ければ、それも書く）。"
    "記録が無ければ「記録が消えた（約6時間）可能性。原因不明」と書く。missing の LINE は両方の問い合わせで見る。both の LINE は見なくてよい。\n"
    "株（stocks-v21）の closed_at_outside_window の行は、次の形で見る（SYM を株の記号に。値段は出さない）:\n"
    "with r as materialized (select created, content from net._http_response where content like '%\"mode\":\"stocks\"%' order by created desc limit 400) "
    "select to_char(r.created at time zone 'UTC', 'MM-DD HH24:MI:SS') as read_utc, e->>'market_time' as market_time, e->>'forming' as forming, e->>'newest' as newest, "
    "e->'signals' as sigs from r, jsonb_array_elements(r.content::jsonb->'reads') e where e->>'pair' = 'SYM' and e->>'forming' is not null order by r.created desc limit 20\n"
    "forming はその読み込みで途中だった足の始まり、market_time は Yahoo の最後の値の時刻。その足が、足の終わりの45分後を過ぎても forming で、market_time がその足の中のままなら、"
    "取引が無く足が途中のままだった（決まりどおりの可能性。そう書く）。記録が無ければ「記録が消えた（約6時間）可能性。原因不明」と書く。\n")
rep("金は1時間足（gold-v11・gold1h-v17・gold1h-v20 の足）なら '1h'", "金は1時間足（gold-v11・gold1h-v17・gold1h-v20・gold1h-v21 の足）なら '1h'")
rep("・金: 保存足は Twelve Data の最新の読み込み（1時間足は '1h' の行、30分足は '30min' の行、15分足は '15min' の行）で、本番は確定の約1分後の読みで判断した。"
    "金の行が確認できず・CHECK・missing・extra のとき、または金の合図があった日は、「金は最新の保存足で数え直した（本番は確定の約1分後の読みで判断）」と1行添える。",
    "・金（日の鍵 20261220 まで）: 保存足は Twelve Data の最新の読み込み（1時間足は '1h' の行、30分足は '30min' の行、15分足は '15min' の行）で、本番は確定の約1分後の読みで判断した。"
    "金の行が確認できず・CHECK・missing・extra のとき、または金の合図があった日は、「金は最新の保存足で数え直した（本番は確定の約1分後の読みで判断）」と1行添える。"
    "日の鍵 20261221 から（gold1h-v21）: 金の行が確認できず・CHECK・missing・extra のとき、または金の合図があった日は、「金は、足の途中は Swissquote の分足、"
    "確定の後は Twelve Data の最新の保存足で数え直した（本番は足の途中は毎分の分足、確定の後は1〜30分後の Twelve Data の読みで判断）」と1行添える。")

# 9. the Saturday reading
rep("30分足は金曜 20:00 UTC に始まる足。日の鍵 20261211〈金曜 2026-12-11〉は、1時間足は 12:00 UTC、15分足は 03:15 UTC に始まる足まで。v20）。",
    "30分足は金曜 20:00 UTC に始まる足。日の鍵 20261211〈金曜 2026-12-11〉は、1時間足は 12:00 UTC、15分足は 03:15 UTC に始まる足まで。v20）。"
    "日の鍵 20261221 から（v21）、金曜 20:00 UTC に始まる5ペアと金の足は、足の途中だけで判定される（確定の後の見直しは無い）。金は土曜に、その足を分足で数え直せる"
    "（保存足にその足が無くても。gold1h-v21 の guard の phantom_bar_utc）。5ペアは火曜の「先週金曜」で確かめる（その足に届きがあるのにメールが無ければ unchecked の weekend_last_bar）。")

# 10. step 6: the lines, the statements used, the gold line and the other lines bounded at key 20261220, the v21 form, the fixed sentences, not measured
rep("と金と株の切り替えの日〈日の鍵 20261211。それを「先週金曜」として読む火曜 12/15 も。先週金曜の分は、その日の金の3行と株の切り替えを、別々の行に書いてよい〉は25行まで。",
    "と金と株の切り替えの日〈日の鍵 20261211。それを「先週金曜」として読む火曜 12/15 も。先週金曜の分は、その日の金の3行と株の切り替えを、別々の行に書いてよい〉と、"
    "v21 の最初の日〈日の鍵 20261221。それを「前日」として読む火曜 12/22。この日は先週金曜〈日の鍵 20261218、v20〉も読む〉は25行まで。")
rep("形（◯は実際の数字や言葉に）:\n",
    "形（◯は実際の数字や言葉に）:\n"
    "日の鍵 20261221 以後（v21）は、次の形で書く（その日の行は、この形の行。日の鍵 20261220 までの日は、その下の形。"
    "火曜 12/22 は、前日〈日の鍵 20261221〉をこの形で、先週金曜〈日の鍵 20261218〉を下の形で書く"
    + ("。日の鍵 20261221〈切り替えの日〉は、この形に v54 の分を足す〈上の「v21 の切り替えの日〈日の鍵 20261221〉の読み方」(7)〉" if SWITCH else "") + "）:\n"
    "【MACD の逆張りの照合】対象 ◯/◯ 6:00〜◯/◯ 6:00（日本時間）。使った文: （RUN の sql の値を並べる。送れなかった文は書かない）。md5 は◯回とも一致。\n"
    "USD/JPY（1時間足・足の途中で判定）: 合図◯件（expected_fires。うち両方に届いた足◯件〈both_bars〉）・メール◯件（mail_signals）。一致◯・両方に届いてメール無し◯（決まりどおり）・"
    "仕組み上出せない◯〈理由を日本語で〉・確かめられない◯〈理由〉・足りない◯・余分◯。送れていない・重複・確定の後の値段の違い（entry_differs）・足の値幅の外の値段（entry_outside_bar）・"
    "見た時刻が窓の外（closed_at_outside_window）・両方の向き（other_side）・利確/損切りの値段あり（stop_or_target）があれば、その数も書く。"
    "合図があれば1件ずつ: 売り/買い・◯/◯ ◯:◯◯ の足〈日本時間〉・足の途中（始まりから◯分）か確定の後（確定から◯分）に見た・入りの値段・見てから送るまで◯.◯秒。\n"
    "（EUR/JPY・AUD/JPY・EUR/USD・AUD/USD も同じ形で1行ずつ。合図の無い銘柄は「合図0件」とまとめてよい）\n"
    "金（1時間足・足の途中で判定）: 同じ形で1行（合図があれば、どちらで届いたか: 分足〈Swissquote〉・保存足〈Twelve Data〉・両方。rows_not_by_their_source があれば、その数も）。\n"
    "5ペアの1時間足: ほかの ID の行（足の確定で判定した v54 の v15 の行を含む。other_macdx_1h_rule_rows）: 5ペアとも 0 なら「なし」（0 でなければ数字）。"
    "金の1時間足: ほかの ID の行（30分足の行を含む）: 0 なら「なし」。\n"
    "株: 行どうしの確かめの結果を1〜2行（メールのあった株・売り/買い・足・足の途中か足の終わりの後か・見てから送るまで◯.◯秒、check の行があれば理由）。"
    "毎日、次の文をそのまま書く。「株は足が保存されていないので、判定は数え直していません（行どうしの確かめだけです）」。\n"
    f"日の鍵 20261221（v21 の最初の日。それを「前日」として読む火曜 12/22）だけは、1行足す: 「v21 の最初の日（12/20 21:00 UTC〈日本時間 12/21 6:00〉の切り替えの後）: "
    f"v55 の最初の答えは {V55_HM} UTC{V55_NOTE}。{V55B}{REPORT_FIRST}」。\n"
    "送るはずの文を送らなかった日（日の鍵 20261221 から。① で止まった・エラーで答えが無い・1回で送れなかった）は、次の文をそのまま書く。"
    "pairs1h-v21: 「5ペアの新しい形（1時間足・足の途中で100%に届いた時点・逆張り）の判定は数え直していません」。"
    "gold1h-v21: 「金の新しい形（1時間足・足の途中で100%に届いた時点・逆張り）の判定は数え直していません」。"
    "stocks-v21: 「株の行どうしの確かめ（足の途中で100%に届いた時点で送る形）はしていません」（この 100% は決まりの名前で、割合の数字ではない）。\n"
    "先週金曜の分（火曜だけ）は、その日の鍵の形で書く（日の鍵 20261221 以後はこの形、20261220 までは下の形）。照合の外のメール・確認できていないもの・気づいたこと・見ていないことは、下の形と同じに書く。\n"
    "日の鍵 20261220 までの日の形:\n")
rep("例: 日の鍵 20261212 以後は pairs1h.sql v18・gold30.sql v20・stocks.sql v20。",
    "例: 日の鍵 20261221 以後は pairs1h.sql v21・gold1h.sql v21・stocks.sql v21（上の形）"
    + ("。日の鍵 20261221〈切り替えの日〉は pairs1h.sql v18・pairs1h.sql v21・gold30.sql v20・gold1h.sql v21・stocks.sql v20・stocks.sql v21" if SWITCH else "")
    + "。日の鍵 20261212〜20261220 は pairs1h.sql v18・gold30.sql v20・stocks.sql v20。")
rep("金も同じ形で1行（日の鍵 20261212 からは「金（30分足）」〈gold30-v20〉。",
    "金も同じ形で1行（日の鍵 20261221 からは、上の v21 の形。日の鍵 20261212〜20261220 は「金（30分足）」〈gold30-v20〉。")
rep("（日の鍵 20261209 からは、5ペアを1時間足〈pairs1h-v18〉として、", "（日の鍵 20261209 から 20261220 までは、5ペアを1時間足〈pairs1h-v18〉として、")
rep("日の鍵 20261209 からは、pairs1h-v18 の SUMMARY の other_macdx_1h_rule_rows が5ペアとも 0 なら",
    "日の鍵 20261209 から 20261220 までは、pairs1h-v18 の SUMMARY の other_macdx_1h_rule_rows が5ペアとも 0 なら")
rep("日の鍵 20261211 からは gold30-v20）", "日の鍵 20261211〜20261220 は gold30-v20）")
rep("日の鍵 20261211 からは stocks-v20 で、", "日の鍵 20261211〜20261220 は stocks-v20 で、")
rep("pairs1h-v18 を送るはずの日（日の鍵 20261208 から）", "pairs1h-v18 を送るはずの日（日の鍵 20261208 から 20261220 まで）")
rep("gold30-v20 を送るはずの日（日の鍵 20261211 から）", "gold30-v20 を送るはずの日（日の鍵 20261211 から 20261220 まで）")
rep("stocks-v20 を送るはずの日（日の鍵 20261211 から）", "stocks-v20 を送るはずの日（日の鍵 20261211 から 20261220 まで）")
rep("金の15分足をやめて株をすべて1時間足にした後も、金を30分足だけにした後も、何も測っていない）。",
    "金の15分足をやめて株をすべて1時間足にした後も、金を30分足だけにした後も、日の鍵 20261221 から足の途中で100%に届いた時点で送るようにした後も、何も測っていない）。")
rep("週末（金曜 21:00 UTC〜日曜 22:00 UTC）に確定する足は、仕組み上、判定されない。株は数え直していない。",
    "日の鍵 20261220 までは、週末（金曜 21:00 UTC〜日曜 22:00 UTC）に確定する足は、仕組み上、判定されない。株は数え直していない。"
    "日の鍵 20261221 からは: 週末に始まって週末に終わる足は判定されない。金曜 20:00 UTC に始まる足は足の途中だけで判定され、確定の後の見直しは無い。"
    "金の分足の無い時間（日曜 23:00 UTC まで・毎日の休み）の足は、確定の後の見直しだけで判定される。"
    "本番が届きを見た時刻と、値が実際に届いた時刻の差は、5ペアと株では1時間足しか無いので確かめていない（金は、gold1h-v21 の答えがあった日だけ、分足で、届いた分〈の1分後〉より前に見た行が無いことを確かめた）。"
    "金の Swissquote の分足と Twelve Data の足の値の違いは測っていない。")

with open(out, "w", encoding="utf-8") as f:
    f.write(s)
print(f"wrote {out}: {len(s)} characters")
