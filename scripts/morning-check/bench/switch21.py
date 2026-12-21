#!/usr/bin/env python3
"""The switch day of morning-check v21 (README.md v21.11): signal-alerts v55 was released LATE, after the switch: v54 (the close rule) last answered
2026-12-21 12:08 UTC and v55 (the touch rule) first answered 12:09 UTC (both read from production by the main session; src/build21.sh V55_FIRST and
GOLD_STATE_FIRST, src/mkprompt21.py V54_LAST_UTC). So GMO day key 20261221 is read by both sets, prompt-v20's (pairs1h-v18, gold30-v20, stocks-v20: v54's part)
and v21's (pairs1h-v21, gold1h-v21, stocks-v21: v55's part), six statements, as prompt-v21's switch-day reading says. This puts v54's rows and v55's rows of the
bench's own made-up data in ONE database and checks every outcome of the six statements on key 20261221 against what that reading says:
  plant30 DIR   before sim12.ts: the 30-minute bar opened 2026-12-21 11:30 UTC (the bar v54 could judge only from 12:01 to 12:08) gets its close pushed 8% up,
                and the bar opened 15:00 UTC (after v54 stopped) 16% up (their highs with them), in DIR/bars.json and DIR/gold.sql's row, so that the close rule
                has an entry on them on most seeds (a price of the data itself, moved; whether an entry comes out depends on the bars before it); and (README.md
                v21.12) the flat bar opened Sunday 2026-12-20 21:00 UTC (mkend20.py addbar, before the switch's 21:30 bar) its close 8% down (its low with it):
                the close rule's entry there closes inside the weekend window (21:30 UTC), so v54 never judged it (not_mailable weekend_window)
  check WORK SEED [--db NAME]
                WORK/sSEED/p and WORK/sSEED/g: gen21.py / gen_gold21.py and sim21.ts as run21.sh made them (v55's rows, V55_FIRST and GOLD_STATE_FIRST as built);
                WORK/sSEED/sw/v54p: sim11.ts on the same pairs data under the 1-hour v15 id (v54's close rule); WORK/sSEED/sw/m30: gen_gold12.py ... 30, the Sunday
                2026-12-20 21:30 UTC flat bar (mkend20.py addbar), plant30, sim12.ts MC_TF=30min from G30_LIVE (v54's 30-minute close rule). v54 stops at V55_FIRST:
                only v54's rows written (created_at) before it are kept (the pairs: every bar opened up to 11:00 UTC, read at 12:00, 12:03, 12:05; gold: every
                30-minute bar closed by 12:00, the 11:30 bar read at 12:01), and v54's entries whose rows are dropped are expected `missing` in pairs1h-v18 and
                gold30-v20. The shares: made-up rows (v54's v9 rows on Tokyo's bars written before 12:09, v55's v10 rows on New York's bars). Checks:
                  P1 pairs1h-v18's lines = sim11's entries (bars up to 11:00 as sim11 says, from 12:00 `missing`); P2 the lines from 12:00 all `missing`, as
                  many as sim11's entries there; P2r the reading's arithmetic, per pair SUMMARY missing minus the `missing` lines from 12:00 = the real 足りない
                  (0, or what a tooth expects); P3 pairs1h-v21 = sim21 (check21.py, DIFFS 0), every line of a bar opened before 12:00 not_mailable
                  (before_v55 or weekend_window), the 12:00 bar's v55_began_in_bar; P4 the cross counts (pairs1h-v18's other_macdx_1h_rule_rows = pairs1h-v21's
                  mail_rows, and the other way round, per pair); P5 the boundary, on gen21.py's planted bars (README.md v21.12): EUR/USD's 11:00 SELL ok in
                  pairs1h-v18 (v54's, read 12:00 to 12:05) and not_mailable before_v55 in pairs1h-v21, EUR/JPY's 12:00 BUY `missing` in pairs1h-v18 (v54's
                  entry after it stopped) and ok with v55_began_in_bar in pairs1h-v21.
                  G1 gold30-v20 with the whole stored row: lines = sim12's entries (bars from 12:00 `missing`, the 11:30 bar ok); G2 the stored row stopped at
                  v54's read of 12:01:05: STALE_ROW, newest_closed_open_utc 11:30, judgeable_hours_without_a_bar 18, last_day_bar_not_at_day_end, the lines of
                  the bars up to 11:30 as G1, none from 12:00; G3 gold1h-v21 = sim21 (check21.py, DIFFS 0), the 1-hour bars ended before the catch-up's window
                  not_mailable before_v55, the 11:00 bar caught up after the close, the 12:00 bar v55_began_in_bar; G4 the cross counts (gold30-v20's
                  other_macdx_1h_rule_rows and macdx_1h_rows_after_end_1h = gold1h-v21's mail_rows; gold1h-v21's other_macdx_1h_rule_rows = gold30-v20's
                  mail_rows), with each stored row; G5 the 11:00 to 12:00 hour on both charts (no dup, no extra); G6 gold's Sunday 21:00 to 21:30 UTC judged by
                  no version (README.md v21.12): gold30-v20's line on the 30-minute bar opened 21:00 not_mailable weekend_window and gold1h-v21's on the
                  1-hour bar opened 21:00 not_mailable before_v55 (both planted).
                  S1 stocks-v20's lines on Tokyo's bars only, all ok; stocks-v21's on New York's only, all ok; S2 the cross counts per share.
                The teeth (first seed, --teeth): each must make the named check fail: T1 a v15 row on a pair's bar opened 13:00 (P2); T2 a 96% v11 '1h' row
                (P4); T3 pairs1h-v18 with its other rows leaving out the v16 id (P4); T4 a gold v16 row moved to '30min' (G4); T5 v54's row of the 11:30
                30-minute bar deleted (G1: that line `missing`, the cut-short bar the reading names); T6 a v9 row on a New York bar written after 12:09 (S1);
                T7 a v10 row on a Tokyo bar (S1); T8 v54's row of EUR/USD's 11:00 bar deleted (P1 fails, P2 and P2r hold with EUR/USD's real 足りない 1: a
                genuine v54 miss on the last bar v54 read is reported, not subtracted); T9 and T10 the reading's boundary moved an hour later (13:00: P2r
                fails, EUR/JPY's 12:00 `missing` would be counted as a real 足りない) and an hour earlier (11:00: P2 fails, EUR/USD's 11:00 ok would be read as
                after v54 stopped).
Made-up prices only. Every scenario runs in a transaction that is rolled back. (MC_PSQL as the other benches'; --db default mc21x, schema-v11.sql's tables.)
Exit 1 on any FAIL.
"""
import datetime as dt
import json
import os
import re
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.abspath(os.path.join(HERE, ".."))
UTC = dt.timezone.utc
MIN, HOUR = 60000, 3600000
K21 = 1797800400000          # key 20261221's START_MS: the switch, 2026-12-20 21:00 UTC
E21 = K21 + 86400000
P0 = K21 + HOUR              # the pairs' week-open bar, 2026-12-20 22:00 UTC
G30_LIVE = 1796994000000     # gold30-v20's live_ms (v54's first 30-minute bar, 2026-12-11 13:00 UTC)
B21 = open(os.path.join(TOP, "src", "build21.sh"), encoding="utf-8").read()
V55 = int(re.search(r"^V55_FIRST=([0-9]{13}) ", B21, re.M).group(1))
GST = int(re.search(r"^GOLD_STATE_FIRST=([0-9]{13}) ", B21, re.M).group(1))
V54_LAST = V55 - MIN         # v54's last answer: the minute before (src/mkprompt21.py V54_LAST_UTC, read: 12:08)
HB = V55 // HOUR * HOUR      # the hour v55 began in: the pairs' first v55 bar (12:00); v54 judged the bars opened up to HB - 1 hour (read at HB + 0, 3, 5)
C30 = (V54_LAST - MIN) // (30 * MIN) * (30 * MIN)  # the last 30-minute close v54 could judge (from a minute after it): 12:00, its bar 11:30 judgeable 12:01 to 12:08
CUT30 = C30 + 65000          # the stored '30min' row as v54's read of 12:01:05 left it (the bars opened before it, the 12:00 bar forming)
FG = next(b for b in range(K21, E21 + HOUR, HOUR) if V55 < b + HOUR + 30 * MIN)  # gold's first 1-hour bar v55 caught up (11:00)
PL = HB - HOUR               # the pairs' last bar v54 judged (11:00)
# gen21.py's planted bars at the boundary (README.md v21.12): v54's close-rule SELL on EUR/USD's last v54 bar, v54's BUY (after it stopped) and v55's on EUR/JPY's
# first v55 bar
B_PL = ("EUR/USD", "SELL")
B_HB = ("EUR/JPY", "BUY")
ID15P = "macdx_12_26_9_w600_1h_fade100of120_in_v15"
ID15G = "macdx_12_26_9_w600_30min_fade100of120_in_v15"
ID16 = "macdx_12_26_9_w600_1h_fade100of120_in_v16"
ID9 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v9"
ID10 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10"
fmt = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
iso = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
ms_of = lambda s: int(dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp() * 1000)
ROW = re.compile(r"^insert into public\.signal_alerts \(kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who\) "
                 r"values \('signal', '([^']+)', '([^']+)', '([^']+)', '([^']+)', '([A-Z]+)', (.+?), null, null, '([^']+)', '([^']+)', '([^']+)', '([^']+)', '([^']+)'\);$")
FROW = re.compile(r"^insert into public\.live_chart_fallback \(pair, interval, bars, source, fetched_at\) values \('XAU/USD', '([0-9a-z]+)', '(.*)'::jsonb, 'twelvedata', '([^']+)'\);$")
args = sys.argv[1:]

if args and args[0] == "plant30":
    d = args[1]
    src = json.load(open(f"{d}/bars.json"))
    (key,) = src.keys()
    lines = open(f"{d}/gold.sql", encoding="utf-8").read().split("\n")
    i = [k for k, ln in enumerate(lines) if FROW.match(ln)]
    assert len(i) == 1
    m = FROW.match(lines[i[0]])
    row = json.loads(m.group(2))
    for BAR, up in ((C30 - 30 * MIN, 1.08), (K21 + 18 * HOUR, 1.16), (K21, 0.92)):  # 2026-12-21 11:30 and 15:00 UTC; 2026-12-20 21:00 UTC (README.md v21.12)
        hit = [b for b in src[key]["bars"] if b[0] == BAR]
        if len(hit) != 1:
            sys.exit(f"plant30: no bar opened {fmt(BAR)} in {d}")
        b = hit[0]
        c = round(b[4] * up, 2)
        stamp = dt.datetime.fromtimestamp(BAR / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S")
        x = [r for r in row if r["datetime"] == stamp]
        assert len(x) == 1
        if up > 1:
            b[4], b[2] = c, max(b[2], c)
            x[0]["close"], x[0]["high"] = c, max(x[0]["high"], c)
        else:
            b[4], b[3] = c, min(b[3], c)
            x[0]["close"], x[0]["low"] = c, min(x[0]["low"], c)
        print(f"plant30: the 30-minute bar opened {stamp} UTC, its close pushed {round(abs(up - 1) * 100)}% {'up' if up > 1 else 'down'}")
    json.dump(src, open(f"{d}/bars.json", "w"))
    lines[i[0]] = (f"insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '{m.group(1)}', '"
                   + json.dumps(row, separators=(",", ":")) + f"'::jsonb, 'twelvedata', '{m.group(3)}');")
    open(f"{d}/gold.sql", "w", encoding="utf-8").write("\n".join(lines))
    sys.exit(0)

if not args or args[0] != "check":
    sys.exit(__doc__)
WORK, SEED = args[1], args[2]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc21x")
TEETH = "--teeth" in args
PSQL = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
S = f"{WORK}/s{SEED}"
if not (C30 + MIN <= V54_LAST < C30 + 20 * MIN and (V55 - HB) // MIN >= 6 and FG < C30):
    sys.exit(f"switch21: written for v55's first minute at minute 6 to 59 with the 30-minute bar before cut short (as read: 12:09); V55_FIRST {fmt(V55)}")


def psql(sql, *extra):
    r = subprocess.run(PSQL + list(extra), input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:3000])
    return r.stdout


def v54_rows(path, keep_subs):
    """v54's rows of a simulation (sim11.ts / sim12.ts): the signal_alerts rows written before V55_FIRST (v54 stopped then), and (gold) its '30min' subscription"""
    kept, dropped = [], []
    for ln in open(path, encoding="utf-8").read().split("\n"):
        if ln.startswith("insert into public.signal_alert_subscriptions"):
            if keep_subs:
                kept.append(ln)
            continue
        m = ROW.match(ln)
        if not m:
            continue
        (kept if ms_of(m.group(9)) < V55 else dropped).append(ln)
    return kept, {(m.group(1), ms_of(m.group(3)), m.group(5)) for m in map(ROW.match, dropped)}


# ---- the database: the pairs' GMO files, gold's '1h' row and minutes, gold's '30min' row; v55's rows (sim21), v54's rows (sim11, sim12), the shares' rows
psql("truncate public.gmo_kline_files, public.signal_alerts, public.signal_alert_subscriptions, public.live_chart_fallback, public.gold_tick_bars, public.twelve_data_usage;")
psql(f"\\copy public.gmo_kline_files (symbol, price_type, interval, date_key, body) from '{S}/p/files.tsv'\n")
psql(open(f"{S}/g/gold.sql", encoding="utf-8").read())
psql(open(f"{S}/sw/m30/gold.sql", encoding="utf-8").read())
psql(open(f"{S}/p/rows.sql", encoding="utf-8").read())
psql(open(f"{S}/g/rows.sql", encoding="utf-8").read())
p54, p54_dropped = v54_rows(f"{S}/sw/v54p/rows.sql", False)
g54, g54_dropped = v54_rows(f"{S}/sw/m30/rows.sql", True)
psql("\n".join(p54 + g54) + "\n")
TOKYO = [("4063.T", K21 + 3 * HOUR, "SELL"), ("7203.T", K21 + 4 * HOUR, "BUY")]   # 2026-12-21 09:00 and 10:00 JST: v54's close rule, rows written ~15 minutes after the end
NY = [("META", K21 + 17 * HOUR + 30 * MIN, "BUY"), ("TSLA", K21 + 19 * HOUR + 30 * MIN, "SELL")]  # 2026-12-21 14:30 and 16:30 UTC: v55's touch rule
SH = []
for p, bar, side in TOKYO:   # v54: closed_at the bar's end, written 15 minutes 30 s after it (Yahoo's delay)
    SH.append(f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, created_at, sent_at, who) values ('signal', '{p}', '1h', "
              f"'{iso(bar)}', '{iso(bar + HOUR)}', '{side}', 100.5, '{ID9}', 'sent', '{iso(bar + HOUR + 930000)}', '{iso(bar + HOUR + 932000)}', 'u1');")
for k, (p, bar, side) in enumerate(NY):  # v55: closed_at the moment seen (in the bar, then after its end)
    seen = bar + (25 * MIN if k == 0 else HOUR + 3 * MIN)
    SH.append(f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, created_at, sent_at, who) values ('signal', '{p}', '1h', "
              f"'{iso(bar)}', '{iso(seen)}', '{side}', 200.5, '{ID10}', 'sent', '{iso(seen + 500)}', '{iso(seen + 2000)}', 'u1');")
SH.append("insert into public.signal_alert_subscriptions (who, pair, interval, rule) values " + ", ".join(f"('u1', '{p}', '15min', 'stockmacd')" for p, _, _ in TOKYO + NY) + ";")
psql("\n".join(SH) + "\n")
print(f"   loaded (seed {SEED}): " + psql("select string_agg(n || ' ' || rule || ' ' || interval, ', ' order by rule, interval) from (select rule, interval, count(*) as n from public.signal_alerts "
      f"where bar_time >= to_timestamp({K21} / 1000.0) and bar_time < to_timestamp({E21} / 1000.0) group by 1, 2) q", "-At").strip() + " (key 20261221)")

NAMES = ("pairs1h-v18", "pairs1h-v21", "gold30-v20", "gold1h-v21", "stocks-v20", "stocks-v21")


def answers(mods=(), texts=None, row30=None):
    """the six statements on key 20261221 in one transaction (rolled back), after mods; row30: the stored '30min' row replaced (a stopped row)"""
    texts = texts or {}
    sql = ["begin;"] + [m.rstrip(";") + ";" for m in mods]
    if row30:
        sql += ["delete from public.live_chart_fallback where pair = 'XAU/USD' and interval = '30min';", row30]
    for n in NAMES:
        t = texts.get(n) or open(os.path.join(TOP, f"{n}.min.sql"), encoding="utf-8").read()
        sql += [f"\\echo ==STMT {n}", t.replace("{{START_MS}}", str(K21)).replace("{{END_MS}}", str(E21)).rstrip() + ";"]
    sql.append("rollback;")
    out = psql("\n".join(sql) + "\n", "-At", "-F", "\x1f")
    res, cur = {}, None
    for ln in out.split("\n"):
        if ln.startswith("==STMT "):
            cur = ln.split()[1]
            res[cur] = {"lines": {}, "summ": {}, "run": None}
        elif ln.strip() and cur:
            rt, inst, bar, side, verdict, data = ln.split("\x1f")
            j = json.loads(data)
            if rt == "LINE":
                res[cur]["lines"][(inst, bar, side)] = (verdict, j)
            elif rt == "SUMMARY":
                res[cur]["summ"][inst] = (verdict, j)
            else:
                res[cur]["run"] = j
    return res


def expected(path, dropped, cut=None, split=HB):
    """the lines a v20 statement must give on key 20261221 from a simulation's entries: ok where v54's rows were kept, `missing` where they were dropped (v54 had
    stopped), the simulation's not_mailable as it is; with cut (a stopped stored row) only the bars closed by it"""
    out = {}
    for x in json.load(open(path)):
        if not (K21 <= x["bar"] < E21) or (cut and x["bar"] + 30 * MIN > cut):
            continue
        v = x["verdict"]
        if v == "ok" and (x["pair"], x["bar"], x["side"]) in dropped:
            v = "missing"
        out[(x["pair"], fmt(x["bar"]), x["side"])] = v
    return out


def mail_rows(res, n):
    return {i: j.get("mail_rows", 0) for i, (_, j) in res[n]["summ"].items()}


def other(res, n, key="other_macdx_1h_rows"):
    return {i: (j.get("guard", j).get(key, 0) if key in j.get("guard", {}) else j.get(key, 0)) for i, (_, j) in res[n]["summ"].items()}


def checks(res, split=HB, row30_cut=None, real_want=None):
    """every check of the switch-day reading (split: the hour the reading names, bars opened from it after v54 stopped; real_want: the real 足りない per pair
    the reading's arithmetic must give, default none); returns {name: (ok, detail)}"""
    c = {}
    # P1, P2: pairs1h-v18
    want = expected(f"{S}/sw/v54p/expect.json", p54_dropped)
    got = {k: v for k, (v, _) in res["pairs1h-v18"]["lines"].items()}
    c["P1"] = (got == want, f"pairs1h-v18 {len(got)} lines {sorted(got.items()) if got != want else ''}{'' if got == want else ' sim11 ' + str(sorted(want.items()))}")
    after = {k: v for k, v in got.items() if k[1] >= fmt(split)}
    miss = {}
    for (inst, _, _), v in after.items():
        miss[inst] = miss.get(inst, 0) + (v == "missing")
    c["P2"] = (all(v == "missing" for v in after.values()) and len(after) == sum(1 for k in want if k[1] >= fmt(split)),
               f"lines from {fmt(split)[11:]}: {len(after)} (sim11's there: {sum(1 for k in want if k[1] >= fmt(split))}), all missing: {all(v == 'missing' for v in after.values())}")
    # P2r: the reading's arithmetic: the real 足りない of a pair = its SUMMARY missing minus its `missing` lines from the split
    real = {i: j.get("missing", 0) - miss.get(i, 0) for i, (_, j) in res["pairs1h-v18"]["summ"].items()}
    rw = real_want or {}
    c["P2r"] = (all(v == rw.get(i, 0) for i, v in real.items()) and set(rw) <= set(real),
                f"SUMMARY missing minus the missing lines from {fmt(split)[11:]} (the real 足りない): {real}, want {rw or 'none'}")
    # P5: the boundary bars (gen21.py's plants): the pairs' last v54 bar and first v55 bar, in both statements
    l18 = res["pairs1h-v18"]["lines"]
    l21b = res["pairs1h-v21"]["lines"]
    a18 = l18.get((B_PL[0], fmt(PL), B_PL[1]))
    a21 = l21b.get((B_PL[0], fmt(PL), B_PL[1]))
    h18 = l18.get((B_HB[0], fmt(HB), B_HB[1]))
    h21 = l21b.get((B_HB[0], fmt(HB), B_HB[1]))
    p5 = (a18 is not None and a18[0] == "ok" and a21 is not None and a21[0] == "not_mailable" and "before_v55" in (a21[1].get("why") or "")
          and h18 is not None and h18[0] == "missing" and h21 is not None and h21[0] == "ok" and h21[1].get("v55_began_in_bar") is True)
    c["P5"] = (p5, f"{B_PL[0]} {fmt(PL)[11:]} {B_PL[1]}: pairs1h-v18 {a18 and a18[0]}, pairs1h-v21 {a21 and (a21[0], a21[1].get('why'))}; "
                   f"{B_HB[0]} {fmt(HB)[11:]} {B_HB[1]}: pairs1h-v18 {h18 and h18[0]}, pairs1h-v21 {h21 and (h21[0], h21[1].get('seen'), h21[1].get('v55_began_in_bar'))}")
    # P3: pairs1h-v21 before 12:00 all not_mailable (before_v55 / weekend_window); the 12:00 bar v55_began_in_bar
    l21 = res["pairs1h-v21"]["lines"]
    early = {k: (v, j.get("why")) for k, (v, j) in l21.items() if k[1] < fmt(split)}
    eok = all(v == "not_mailable" and any(w in (y or "") for w in ("before_v55", "weekend_window")) for v, y in early.values())
    began = [j.get("v55_began_in_bar", False) for k, (v, j) in l21.items() if k[1] == fmt(HB)]
    c["P3"] = (eok and all(began), f"pairs1h-v21 lines before {fmt(split)[11:]}: {len(early)} (all not_mailable before_v55: {eok}); the {fmt(HB)[11:]} bar's lines {len(began)}, "
               f"v55_began_in_bar: {all(began)}; ok lines from {fmt(HB)[11:]}: {sum(1 for k, (v, _) in l21.items() if k[1] >= fmt(HB) and v == 'ok')}")
    # P4: the cross counts
    a, b = other(res, "pairs1h-v18"), mail_rows(res, "pairs1h-v21")
    x, y = other(res, "pairs1h-v21"), mail_rows(res, "pairs1h-v18")
    c["P4"] = (a == b and x == y, f"pairs1h-v18 other {a} = pairs1h-v21 mail_rows {b}: {a == b}; pairs1h-v21 other {x} = pairs1h-v18 mail_rows {y}: {x == y}")
    # G1 / G2: gold30-v20
    want = expected(f"{S}/sw/m30/expect.json", g54_dropped, cut=row30_cut)
    got = {k: v for k, (v, _) in res["gold30-v20"]["lines"].items()}
    gv, gj = res["gold30-v20"]["summ"]["XAU/USD"]
    if row30_cut is None:
        aft = {k: v for k, v in got.items() if k[1] >= fmt(C30)}
        cut_bar = got.get(next((k for k in got if k[1] == fmt(C30 - 30 * MIN)), None))
        c["G1"] = (got == want and gv != "STALE_ROW" and all(v == "missing" for v in aft.values()),
                   f"gold30-v20 {gv}, {len(got)} lines = sim12's: {got == want}; from {fmt(C30)[11:]}: {len(aft)}, all missing: {all(v == 'missing' for v in aft.values())}; "
                   f"the {fmt(C30 - 30 * MIN)[11:]} bar (judgeable by v54 {fmt(C30 + MIN)[11:]} to {fmt(V54_LAST)[11:]} only): {cut_bar}"
                   + ("" if got == want else f"; got {sorted(got.items())} want {sorted(want.items())}"))
    else:
        g = gj["guard"]
        n_after = (E21 - C30) // (30 * MIN)
        ok = (gv == "STALE_ROW" and g["newest_closed_open_utc"] == fmt(C30 - 30 * MIN) and g["last_judgeable_open_utc"] == fmt(E21 - 30 * MIN)
              and g["judgeable_hours_without_a_bar"] == n_after and "last_day_bar_not_at_day_end" in (gj.get("attention") or "") and got == want
              and not any(k[1] >= fmt(C30) for k in got))
        c["G2"] = (ok, f"gold30-v20 with the row read {g['row_read_utc']}: {gv}, newest_closed_open_utc {g['newest_closed_open_utc']}, last_judgeable_open_utc "
                   f"{g['last_judgeable_open_utc']}, judgeable_hours_without_a_bar {g['judgeable_hours_without_a_bar']} (want {n_after}), attention {gj.get('attention')!r}; "
                   f"{len(got)} lines = sim12's up to {fmt(C30 - 30 * MIN)[11:]}: {got == want}")
    # G3: gold1h-v21 before the catch-up's window: not_mailable before_v55; the 11:00 bar after the close only; the 12:00 bar v55_began_in_bar
    lg = res["gold1h-v21"]["lines"]
    early = {k: (v, j.get("why")) for k, (v, j) in lg.items() if k[1] < fmt(FG)}
    eok = all(v == "not_mailable" and "before_v55" in (y or "") for v, y in early.values())
    fgl = [(v, j.get("seen"), j.get("src")) for k, (v, j) in lg.items() if k[1] == fmt(FG)]
    fok = all(v != "ok" or seen == "after_close" for v, seen, _ in fgl)
    began = [j.get("v55_began_in_bar", False) for k, (v, j) in lg.items() if k[1] == fmt(HB)]
    c["G3"] = (eok and fok and all(began), f"gold1h-v21 lines before {fmt(FG)[11:]}: {len(early)} (all not_mailable before_v55: {eok}); the {fmt(FG)[11:]} bar: {fgl} "
               f"(an ok seen after_close only: {fok}); the {fmt(HB)[11:]} bar v55_began_in_bar: {began}")
    # G4: the cross counts
    m1 = mail_rows(res, "gold1h-v21").get("XAU/USD", 0)
    m30 = gj.get("mail_rows", 0)
    o30, l30 = gj["guard"]["other_macdx_1h_rows"], gj.get("macdx_1h_rows_after_end_1h", 0)
    o1 = other(res, "gold1h-v21").get("XAU/USD", 0)
    c["G4" if row30_cut is None else "G4s"] = (o30 == m1 and l30 == m1 and o1 == m30,
                                              f"gold30-v20 other {o30} and macdx_1h_rows_after_end_1h {l30} = gold1h-v21 mail_rows {m1}: {o30 == m1 and l30 == m1}; "
                                              f"gold1h-v21 other {o1} = gold30-v20 mail_rows {m30}: {o1 == m30}")
    # G5: the hour FG..C30 judged on both charts, neither a dup nor an extra
    both = [("gold30-v20", k, v) for k, (v, _) in res["gold30-v20"]["lines"].items() if fmt(FG) <= k[1] < fmt(C30)] + \
           [("gold1h-v21", k, v) for k, (v, _) in lg.items() if k[1] == fmt(FG)]
    c["G5"] = (all(v in ("ok", "missing", "not_mailable", "both") for _, _, v in both), f"the {fmt(FG)[11:]} to {fmt(C30)[11:]} hour: {[(n, k[1][11:], k[2], v) for n, k, v in both]}")
    # G6: gold's Sunday 21:00 to 21:30 UTC judged by no version (README.md v21.12): the 30-minute bar opened 21:00 closes inside the weekend window (v54 did not
    # judge it), the 1-hour bar opened 21:00 is before_v55 (its catch-up was over before 12:09)
    w30 = [(v, j.get("why")) for k, (v, j) in res["gold30-v20"]["lines"].items() if k[1] == fmt(K21)]
    w1 = [(v, j.get("why")) for k, (v, j) in lg.items() if k[1] == fmt(K21)]
    if row30_cut is None:
        c["G6"] = (len(w30) == 1 and w30[0][0] == "not_mailable" and "weekend_window" in (w30[0][1] or "") and len(w1) >= 1
                   and all(v == "not_mailable" and "before_v55" in (y or "") for v, y in w1),
                   f"Sunday {fmt(K21)[11:]}: gold30-v20's 30-minute line {w30}; gold1h-v21's 1-hour line {w1}")
    # S1, S2: the shares
    s20 = res["stocks-v20"]["lines"]
    s21 = res["stocks-v21"]["lines"]
    tok = {p for p, _, _ in TOKYO}
    s1 = all(k[0].endswith(".T") and v == "ok" for k, (v, _) in s20.items()) and all(not k[0].endswith(".T") and v == "ok" for k, (v, _) in s21.items())
    c["S1"] = (s1 and len(s20) >= len(tok) and len(s21) >= len(NY), f"stocks-v20 lines {sorted((k[0], k[1][11:], v) for k, (v, _) in s20.items())}; "
               f"stocks-v21 lines {sorted((k[0], k[1][11:], v) for k, (v, _) in s21.items())}")
    a, b = other(res, "stocks-v20", "other_stockmacd_rows"), mail_rows(res, "stocks-v21")
    x, y = other(res, "stocks-v21", "other_stockmacd_rows"), mail_rows(res, "stocks-v20")
    keys = set(a) | set(b) | set(x) | set(y)
    c["S2"] = (all(a.get(k, 0) == b.get(k, 0) and x.get(k, 0) == y.get(k, 0) for k in keys),
               f"stocks-v20 other {a} = stocks-v21 mail_rows {b}; stocks-v21 other {x} = stocks-v20 mail_rows {y}")
    return c


fails = []


def report(tag, c, want_fail=None):
    for k, (ok, detail) in sorted(c.items()):
        if want_fail is None:
            print(f"   {'pass' if ok else 'FAIL'} {k}: {detail}")
            if not ok:
                fails.append(f"{tag} {k}")
    if want_fail is not None:
        bit = [k for k in want_fail if not c[k][0]]
        print(f"   {'pass' if bit else 'FAIL'} teeth {tag}: {'fails ' + ', '.join(bit) if bit else 'no check failed'}{(': ' + c[bit[0]][1][:400]) if bit else ''}")
        if not bit:
            fails.append(f"teeth {tag}")


base = answers()
report("base", checks(base))
# P3 / G3 against the simulation itself (check21.py on this database: every line, as the main bench)
for kind, d in (("pairs", "p"), ("gold", "g")):
    r = subprocess.run([sys.executable, "-I", os.path.join(HERE, "check21.py"), f"{S}/{d}", "--kind", kind, "--db", DB, "--from", "20261221", "--to", "20261221", "--quiet"],
                       capture_output=True, text=True)
    print(f"   {'pass' if r.returncode == 0 else 'FAIL'} {kind}1h-v21 = sim21 on the switch day's database: {r.stdout.strip().splitlines()[0] if r.stdout.strip() else r.stderr[:300]}")
    if r.returncode:
        fails.append(f"check21 {kind}")
# the stored '30min' row stopped at v54's read of 12:01:05 (v55 does not read it): the bars opened before it, the 12:00 bar forming
m = [FROW.match(ln) for ln in open(f"{S}/sw/m30/gold.sql", encoding="utf-8").read().split("\n")]
m = [x for x in m if x][0]
stamp = dt.datetime.fromtimestamp(CUT30 / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S")
rows30 = [x for x in json.loads(m.group(2)) if x["datetime"] < stamp]
ROW30 = (f"insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '30min', '" + json.dumps(rows30, separators=(",", ":"))
         + f"'::jsonb, 'twelvedata', '{iso(CUT30)}');")
stopped = answers(row30=ROW30)
c = checks(stopped, row30_cut=CUT30)
report("stopped '30min' row", {k: v for k, v in c.items() if k in ("G2", "G4s")})
for n in NAMES:
    r = base[n]
    print(f"   {n}: RUN {r['run'].get('sql')}; SUMMARY " + "; ".join(f"{i} {v} (mail_rows {j.get('mail_rows')}, missing {j.get('missing', '-')}, attention {j.get('attention')!r})"
                                                         for i, (v, j) in sorted(r["summ"].items())) + f"; LINE {len(r['lines'])}")

if TEETH:
    print(f"   the teeth (each must make the named check fail):")
    bar13 = iso(HB + HOUR)
    def ins(pair, iv, bar, side, rule, closed, created, who="u1"):
        return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values "
                f"('signal', '{pair}', '{iv}', '{bar}', '{closed}', '{side}', 1.5, null, null, '{rule}', 'sent', '{created}', '{created}', '{who}')")
    report("T1 a v15 row on EUR/USD's bar opened 13:00 (v54 after it stopped)", checks(answers([ins("EUR/USD", "1h", bar13, "SELL", ID15P, iso(HB + 2 * HOUR), iso(HB + 2 * HOUR + 60000))])), ["P1", "P2"])
    report("T2 a 96% v11 '1h' row on USD/JPY", checks(answers([ins("USD/JPY", "1h", iso(HB - 3 * HOUR), "BUY", "macdx_12_26_9_w600_1h_fade96of120_in_v11", iso(HB - 2 * HOUR), iso(HB - 2 * HOUR + 60000))])), ["P4"])
    t = open(os.path.join(TOP, "pairs1h-v18.min.sql"), encoding="utf-8").read()
    old = "not (a.interval = '1h' and a.rule = 'macdx_12_26_9_w600_1h_fade100of120_in_v15')"
    assert t.count(old) == 1
    report("T3 pairs1h-v18 with its other rows leaving out v16", checks(answers(texts={"pairs1h-v18": t.replace(old, f"not (a.interval = '1h' and a.rule in ('{ID15P}', '{ID16}'))")})), ["P4"])
    report("T4 a gold v16 row moved to '30min'", checks(answers([f"update public.signal_alerts set interval = '30min' where id = (select min(id) from public.signal_alerts where pair = 'XAU/USD' "
                                                                 f"and rule = '{ID16}' and bar_time >= to_timestamp({K21} / 1000.0) and bar_time < to_timestamp({E21} / 1000.0))"])), ["G4"])
    r5 = answers([f"delete from public.signal_alerts where pair = 'XAU/USD' and rule = '{ID15G}' and bar_time = '{iso(C30 - 30 * MIN)}'"])
    c5 = checks(r5)
    cut_line = [(k, v) for k, (v, _) in r5["gold30-v20"]["lines"].items() if k[1] == fmt(C30 - 30 * MIN)]
    print(f"      (T5: the {fmt(C30 - 30 * MIN)[11:]} 30-minute bar's line with v54's row deleted: {cut_line}; the reading: missing there = v54's window cut short, not counted as 足りない)")
    report(f"T5 v54's row of the {fmt(C30 - 30 * MIN)[11:]} 30-minute bar deleted", c5, ["G1"])
    if not (cut_line and all(v == "missing" for _, v in cut_line)):
        fails.append("T5 the cut-short bar's line is not missing")
    report("T6 a v9 row on META's bar opened 15:30 UTC (written after 12:09)", checks(answers([ins("META", "1h", iso(K21 + 18 * HOUR + 30 * MIN), "SELL", ID9, iso(K21 + 19 * HOUR + 30 * MIN), iso(K21 + 19 * HOUR + 30 * MIN + 900000))])), ["S1"])
    report("T7 a v10 row on 4063.T's bar opened 02:00 UTC", checks(answers([ins("4063.T", "1h", iso(K21 + 5 * HOUR), "SELL", ID10, iso(K21 + 5 * HOUR + 1200000), iso(K21 + 5 * HOUR + 1200500))])), ["S1"])
    # T8 (README.md v21.12): v54's row of the last pairs bar it read deleted: that line is `missing` BEFORE the split, so the reading's arithmetic leaves it as a
    # real 足りない (P1 fails as the line differs from sim11's; P2 and P2r hold, with EUR/USD's real 足りない 1)
    r8 = answers([f"delete from public.signal_alerts where pair = '{B_PL[0]}' and rule = '{ID15P}' and bar_time = '{iso(PL)}'"])
    c8 = checks(r8, real_want={B_PL[0]: 1})
    l8 = r8["pairs1h-v18"]["lines"].get((B_PL[0], fmt(PL), B_PL[1]))
    ok8 = not c8["P1"][0] and c8["P2"][0] and c8["P2r"][0] and l8 is not None and l8[0] == "missing"
    print(f"   {'pass' if ok8 else 'FAIL'} teeth T8 v54's row of {B_PL[0]}'s {fmt(PL)[11:]} bar deleted: P1 {'fails' if not c8['P1'][0] else 'HOLDS'}; that line {l8 and l8[0]}; "
          f"P2 {'holds' if c8['P2'][0] else 'FAILS'}; P2r {'holds' if c8['P2r'][0] else 'FAILS'}: {c8['P2r'][1]}")
    if not ok8:
        fails.append("teeth T8")
    # T9 / T10: the reading's boundary (the hour named in its (1)) moved an hour later and earlier, on the data as built: each must make a check fail
    report(f"T9 the boundary read as {fmt(HB + HOUR)[11:]} (an hour later)", checks(base, split=HB + HOUR), ["P2", "P2r"])
    report(f"T10 the boundary read as {fmt(HB - HOUR)[11:]} (an hour earlier)", checks(base, split=HB - HOUR), ["P2", "P2r"])
print(f"   switch21 (seed {SEED}): {'all passed' if not fails else 'FAILED: ' + ', '.join(fails)}")
sys.exit(1 if fails else 0)
