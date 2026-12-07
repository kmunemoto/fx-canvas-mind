#!/usr/bin/env python3
"""Local test bench of morning-check v13 (README.md v13.4): load a data folder (gen13.py, then sim13.ts) into the local database, run pairs-v13 for each GMO day, and compare
its answer with what the simulation (production's own code: the day-file walk, the fade, the reads) says it should be:
  per day, the RUN row: sql `pairs.sql v13`, rule `macdx_12_26_9_w600_5min_fade96of120_in_v13`, keys `K..K`, range_is_one_gmo_day, go_live_utc (the go-live constant),
    macdx_rows_not_5min / macdx_5min_rows_other_pairs / other_macdx_5min_rule_rows 0 (a clean bench day), lines, no field of v12's switch (end_1h_utc);
  the SUMMARY rows of exactly the five pairs, each with: expected_fires, windows and band_bars (the bars the simulation judged, and those at 96%), day_bars (the bars of the
    day in the files), go_live_utc, no switch field, guard.files_bid / files_ask 1, guard.files_expected (2 a day key from K-8 to K, Sundays left out: production's 8-day
    reach on the 5-minute chart, analyze/price-source.ts), guard.subscriptions (the '5min' followers only: the old '15min' / '1h' rows the simulation also wrote are not
    counted), guard.other_macdx_1h_rows 0, closed_at_not_bar_close and sent_outside_window 0 (the simulation's rows are closed at the open + 5 min and sent a few
    seconds after a read), and the verdict: OK with no attention on a Monday to Friday key (the bench's files are whole), CHECK with exactly
    last_day_bar_not_at_day_end on a Saturday key (it holds the Friday 21:00 to 21:55 bars only);
  the LINE rows: the set of (instrument, bar, side, verdict), and per line `paid` (the price in), `close`, `near_edge`, `macd`, the pane's edge (`top` / `bottom`) and `mark`
    (relative difference at most 1e-12; how many were bit for bit is told), the reasons of a not_mailable line; on an ok line `entry_diff_ticks` 0, the rows a follower,
    `mail_status` sent and no `why`; no `other_side` / `stop_or_target_rows` / `closed_at_not_bar_close_rows` / `sent_outside_window_rows`.

usage: python3 -I check13.py DATADIR [--db NAME] [--load] [--from YYYYMMDD] [--to YYYYMMDD] [--saturdays] [--sql FILE] [--live MS] [--show KEY] [--quiet] [--jobs N]
(the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres", and --db, default mc13p. --live: the go-live constant the statement should hold, default
MC_LIVE_MS or 1795986000000 = 2026-11-29 21:00 UTC (the simulation's must be the same: judged.json says it). The statement is run as it is in the file: only
{{START_MS}} and {{END_MS}} are replaced. --jobs: how many days are run at once, default 3; the answers are compared in the days' order.) Exit 1 on any difference.
"""
import concurrent.futures
import datetime as dt
import json
import os
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
d = args[0]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc13p")
PSQL = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
UTC = dt.timezone.utc
LIVE = int(opt("--live", os.environ.get("MC_LIVE_MS", "1795986000000")))
# v16 (README.md v16): --rule, the id of the statement under test (pairs4-v15: signal-alerts v49's 100% id, v15); the default is v13's
RULE = opt("--rule", "macdx_12_26_9_w600_5min_fade96of120_in_v13")
# v14 (README.md v14.4): --insts names the pairs of the statement under test (pairs4-v13: the four without EUR/JPY); the default is pairs-v13's five
INSTS = opt("--insts", "USD/JPY,EUR/JPY,AUD/JPY,EUR/USD,AUD/USD").split(",")
STEP = 300000


def psql(sql, *extra):
    r = subprocess.run(PSQL + list(extra), input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:3000])
    return r.stdout


def run(text, s, e):
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(e))
    out = psql(t, "-At", "-F", "\x1f")
    return [ln.split("\x1f") for ln in out.strip().split("\n") if ln]


if "--load" in args:
    psql("truncate public.gmo_kline_files, public.signal_alerts, public.signal_alert_subscriptions, public.live_chart_fallback, public.gold_tick_bars, public.twelve_data_usage;")
    psql(f"\\copy public.gmo_kline_files (symbol, price_type, interval, date_key, body) from '{d}/files.tsv'\n")
    psql(open(f"{d}/rows.sql", encoding="utf-8").read())
    print("loaded:", psql("select (select count(*) from public.gmo_kline_files) || ' files, ' || (select count(*) from public.signal_alerts) || ' mail rows, ' || (select count(*) from public.signal_alert_subscriptions) || ' subscriptions'", "-At").strip())

expect = json.load(open(f"{d}/expect.json", encoding="utf-8"))
sim = json.load(open(f"{d}/judged.json", encoding="utf-8"))
if sim["live"] != LIVE or sim["rule"] != RULE:
    sys.exit(f"the simulation's go-live {sim['live']} / rule {sim['rule']} is not {LIVE} / {RULE}: run sim13.ts with the same constant")
FOLLOWERS = sim["followers"]
# the bars of every day in the files (day_bars), from the files themselves
day_bars_of = {}
for ln in open(f"{d}/files.tsv", encoding="utf-8"):
    sym, side, iv, key, body = ln.rstrip("\n").split("\t")
    if side == "BID":
        for r in json.loads(body)["data"]:
            day_bars_of.setdefault(sym.replace("_", "/"), []).append(int(r["openTime"]))
judged = {p: list(zip(v["open"], v["band"])) for p, v in sim["judged"].items()}
text = open(opt("--sql", os.path.join(HERE, "..", "pairs-v13.min.sql")), encoding="utf-8").read()
first = dt.datetime.strptime(opt("--from", "20261119"), "%Y%m%d").date()
last = dt.datetime.strptime(opt("--to", "20261219"), "%Y%m%d").date()
show = opt("--show")
fmt = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
bad = 0
tot = {"days": 0, "lines": 0, "values_checked": 0, "near_true": 0, "macd_exact": 0, "macd_compared": 0, "max_rel": 0.0}
verdicts = {}
summaries = {}


def differ(*msg):
    global bad
    bad += 1
    if bad <= 40:
        print(*msg)


def close_to(a, b):
    if a is None or b is None:
        return False
    tot["macd_compared"] += 1
    if a == b:
        tot["macd_exact"] += 1
        return True
    rel = abs(a - b) / max(abs(a), abs(b))
    tot["max_rel"] = max(tot["max_rel"], rel)
    return rel <= 1e-12


days = []
day = first
while day <= last:
    if day.weekday() < (6 if "--saturdays" in args else 5):  # Monday to Friday keys (and, with --saturdays, the Saturday keys: they hold the Friday 21:00 to 21:55 bars)
        s = int(dt.datetime(day.year, day.month, day.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000
        days.append((day.strftime("%Y%m%d"), s, s + 86400000, day))
    day += dt.timedelta(days=1)
with concurrent.futures.ThreadPoolExecutor(max_workers=int(opt("--jobs", "3"))) as pool:
    answers = dict(zip([k for k, _, _, _ in days], pool.map(lambda kse: run(text, kse[1], kse[2]), days)))
for key, s, e, day in days:
    want = {}
    for x in expect:
        if s <= x["bar"] < e:
            want[(x["pair"], fmt(x["bar"]), x["side"])] = x
    got = {}
    seen = []
    nlines = 0
    # the day keys the statement should load: K-8 .. K, Sundays left out (production's walk never reads a JST Sunday's key)
    files_expected = 2 * sum(1 for i in range(0, 9) if (day - dt.timedelta(days=i)).weekday() != 6)
    for rt, inst, bar, side, verdict, data in answers[key]:
        j = json.loads(data)
        if show == key:
            print(rt, inst, bar, side, verdict, data[:1500])
        if rt == "RUN":
            want_run = {"sql": opt("--sqlname", "pairs.sql v13"), "rule": RULE, "keys": f"{key}..{key}", "range_is_one_gmo_day": True, "go_live_utc": fmt(LIVE),
                        "macdx_rows_not_5min": 0, "macdx_5min_rows_other_pairs": 0, "other_macdx_5min_rule_rows": 0}
            for kk, vv in want_run.items():
                if j.get(kk) != vv:
                    differ(key, "RUN", kk, j.get(kk), "want", vv)
            for kk in ("end_1h_utc", "macdx_15min_rows_other_pairs"):
                if kk in j:
                    differ(key, "RUN has", kk)
            run_lines = j.get("lines")
        elif rt == "LINE":
            nlines += 1
            got[(inst, bar, side)] = (verdict, j)
            verdicts[verdict] = verdicts.get(verdict, 0) + 1
        elif rt == "SUMMARY":
            seen.append(inst)
            g = j.get("guard") or {}
            jd = [(o, b) for o, b in judged.get(inst, []) if s <= o < e]
            db = sum(1 for o in day_bars_of.get(inst, []) if s <= o < e)
            want_sum = {"windows": len(jd), "band_bars": sum(b for _, b in jd), "day_bars": db, "go_live_utc": fmt(LIVE),
                        "expected_fires": sum(1 for (p, _, _) in want if p == inst), "closed_at_not_bar_close": 0, "sent_outside_window": 0}
            for kk, vv in want_sum.items():
                if j.get(kk) != vv:
                    differ(key, inst, kk, j.get(kk), "want", vv)
            for kk in ("end_1h_utc", "switch_gap_bars", "switch_overlap_bars", "macdx_1h_rows_after_end_1h"):
                if kk in j:
                    differ(key, inst, "SUMMARY has", kk)
            want_guard = {"files_bid": 1, "files_ask": 1, "files_expected": files_expected, "subscriptions": FOLLOWERS[inst], "other_macdx_1h_rows": 0, "history_ok": True}
            for kk, vv in want_guard.items():
                if g.get(kk) != vv:
                    differ(key, inst, "guard", kk, g.get(kk), "want", vv)
            if day.weekday() < 5:
                if verdict != "OK" or j.get("attention") is not None:
                    differ(key, inst, "SUMMARY", verdict, j.get("attention"), "want OK")
            elif verdict != "CHECK" or j.get("attention") != "last_day_bar_not_at_day_end":
                differ(key, inst, "SUMMARY (Saturday key)", verdict, j.get("attention"), "want CHECK last_day_bar_not_at_day_end")
            tag = verdict if verdict == "OK" else f"{verdict} [{j.get('attention')}{'; ' + j['no_data_why'] if j.get('no_data_why') else ''}]"
            summaries.setdefault(tag, []).append(f"{key} {inst}")
    if seen != INSTS:
        differ(key, "SUMMARY instruments", seen, "want", INSTS)
    if run_lines != nlines:
        differ(key, "RUN lines", run_lines, "LINE rows", nlines)
    tot["days"] += 1
    tot["lines"] += len(got)
    if set(got) != set(want):
        differ(key, "LINE set differs: only in SQL", sorted(set(got) - set(want)), "only in sim", sorted(set(want) - set(got)))
    for k, x in want.items():
        if k not in got:
            continue
        verdict, j = got[k]
        tot["values_checked"] += 1
        tot["near_true"] += 1 if x["near"] else 0
        if verdict != x["verdict"]:
            differ(key, k, "verdict", verdict, "sim", x["verdict"])
        if j.get("paid") != x["price"]:
            differ(key, k, "paid", j.get("paid"), "sim price", x["price"])
        if j.get("close") != x["close"]:
            differ(key, k, "close", j.get("close"), "sim close", x["close"])
        if j.get("near_edge") != x["near"]:
            differ(key, k, "near_edge", j.get("near_edge"), "sim", x["near"])
        if not close_to(j.get("macd"), x["m"]):
            differ(key, k, "macd", j.get("macd"), "sim", x["m"])
        if not close_to(j.get("top" if x["side"] == "SELL" else "bottom"), x["edge"]):
            differ(key, k, "edge", j.get("top" if x["side"] == "SELL" else "bottom"), "sim", x["edge"])
        if not close_to(j.get("mark"), x["mark"]):
            differ(key, k, "mark", j.get("mark"), "sim", x["mark"])
        if x["verdict"] == "ok":
            if j.get("entry_diff_ticks") != 0:
                differ(key, k, "entry_diff_ticks", j.get("entry_diff_ticks"))
            if j.get("mail_rows") != FOLLOWERS[k[0]] or j.get("mail_status") != "sent":
                differ(key, k, "mail_rows / status", j.get("mail_rows"), j.get("mail_status"))
            if j.get("why") is not None:
                differ(key, k, "why on an ok line", j.get("why"))
        else:
            if sorted((j.get("why") or "").split(";")) != sorted(x["why"].split(";")):
                differ(key, k, "why", j.get("why"), "sim", x["why"])
        for flag in ("other_side", "stop_or_target_rows", "closed_at_not_bar_close_rows", "sent_outside_window_rows"):
            if flag in j:
                differ(key, k, flag, j[flag])

print(f"pairs-v13: days {tot['days']}, lines {tot['lines']} (values checked on {tot['values_checked']}, near_edge true on {tot['near_true']}; macd / edge / mark compared "
      f"{tot['macd_compared']}, bit for bit {tot['macd_exact']}, largest relative difference {tot['max_rel']:.3g}), DIFFS {bad}")
print("LINE verdicts:", dict(sorted(verdicts.items())))
for tag, where in sorted(summaries.items(), key=lambda kv: (kv[0] != "OK", kv[0])):
    print(f"SUMMARY {len(where)} x {tag}" + ("" if tag == "OK" or "--quiet" in args else ": " + ", ".join(where[:8]) + (" ..." if len(where) > 8 else "")))
sys.exit(1 if bad else 0)
