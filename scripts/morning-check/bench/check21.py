#!/usr/bin/env python3
"""Local test bench of morning-check v21 (README.md v21.3): load a data folder (gen21.py or gen_gold21.py, then sim21.ts) into the local database, run pairs1h-v21 (or
gold1h-v21) for each GMO day key, and compare its LINE rows with what the simulation (production's own code, and the rules worked out there on their own) says they
must be: the set of (instrument, bar, side); per line the verdict, the reasons (not_mailable, unchecked, "mailed although"), paid (the after-close price), close,
seen (in_bar / after_close), near_edge, both, v55_began_in_bar, and for gold src, k_first and k_other; on an ok line the rows a follower, status sent, no why, no
row fact (entry_outside_bar_rows, closed_at_outside_window_rows, rows_not_by_their_source, entry_unchecked_rows, other_side, stop_or_target_rows) and
entry_diff_ticks 0 when seen after the close; per instrument and key expected_fires, both_bars, and rows_in_bar + rows_after_close = mail_rows; per key the RUN
row: rule, rule_kind, go_live_utc, and v55_first_utc and (gold) gold_state_first_utc = the constants the statement is run with (--v55 / --gst when given, else
src/build21.sh's V55_FIRST and GOLD_STATE_FIRST, the ones it was built with).

usage: python3 -I check21.py DATADIR --kind pairs|gold --db NAME [--load | --rows-only] [--sql FILE] [--from YYYYMMDD] [--to YYYYMMDD] [--saturdays] [--v55 MS] [--gst MS] [--show KEY] [--dump FILE] [--quiet]
  --rows-only  replace only the rows and the subscriptions (DATADIR's rows.sql) on the data already loaded
  --dump FILE  write the LINEs (key, instrument, bar, side, verdict) as JSON
  --v55 MS     the V55_FIRST_MS the statement is run with (the one it was built with is replaced in syms): the same value as the simulation's
  --gst MS     gold: the GOLD_STATE_FIRST_MS it is run with (replaced in syms; with --v55 and no --gst: the plan's minute worked out from --v55, as the simulation's
               default)
(the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".) Exit 1 on any difference.
"""
import datetime as dt
import json
import os
import re
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
d = args[0]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
KIND = opt("--kind", "pairs")
assert KIND in ("pairs", "gold"), KIND
DB = opt("--db", "mc21p" if KIND == "pairs" else "mc21g")
PSQL = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
UTC = dt.timezone.utc
FOLLOWERS = {"USD/JPY": 2}
V55 = opt("--v55")
GST = opt("--gst")
# the constants the statement was built with (src/build21.sh): RUN's v55_first_utc and gold_state_first_utc when no --v55 / --gst replaces them
B21 = open(os.path.join(HERE, "..", "src", "build21.sh"), encoding="utf-8").read()
B21_V55 = re.search(r"^V55_FIRST=([0-9]{13}) ", B21, re.M).group(1)
B21_GST = re.search(r"^GOLD_STATE_FIRST=([0-9]{13}) ", B21, re.M).group(1)


def gold_state_planned(v55):
    """src/mk21.py's gold_state_planned (the simulation's default GOLD_STATE_FIRST): from the later of v55 and gold's first bar of trading after the switch
    (2026-12-20 23:00 UTC). Where mk21.py has NO plan (that minute at minute 30 to 51 of an hour: production can make the state at the next of minutes 31, 41, 51
    from a stored '1h' row fetched after the hour opened, or at minute 1 of the next hour; the build takes only a read value then) this gives minute 1 of the next
    hour, the minute of a row not refreshed after the hour opened: the bench's runs with such a V55_FIRST and no --gst stand for that read value"""
    t = max(v55, 1797807600000)
    h0 = t // 3600000 * 3600000
    m = (t - h0) // 60000
    return t + 60000 if m == 0 else t if m <= 29 else h0 + 3600000 + 60000


if V55 and KIND == "gold" and not GST:
    GST = str(gold_state_planned(int(V55)))


def psql(sql, *extra):
    r = subprocess.run(PSQL + list(extra), input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:3000])
    return r.stdout


def run(text, s, e):
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(e))
    # the constants the statement was built with, replaced by their place in syms (gold: "... as v55_ms", "... as gst_ms"; the pairs: the 6th value of each row)
    if V55 and KIND == "pairs":
        n0 = len(re.findall(r", [35], [0-9]{13}::bigint, 359\.999::float8\)", t))
        t, n = re.subn(r"(, [35], )[0-9]{13}(::bigint, 359\.999::float8\))", rf"\g<1>{V55}\g<2>", t)
        assert n == n0 == 5, f"the pairs' V55_FIRST_MS in syms: {n}"
    if V55 and KIND == "gold":
        t, n = re.subn(r"[0-9]{13}(::bigint as v55_ms)", rf"{V55}\g<1>", t)
        assert n == 1, f"gold's V55_FIRST_MS in syms: {n}"
    if GST and KIND == "gold":
        t, n = re.subn(r"[0-9]{13}(::bigint as gst_ms)", rf"{GST}\g<1>", t)
        assert n == 1, f"gold's GOLD_STATE_FIRST_MS in syms: {n}"
    out = psql(t, "-At", "-F", "\x1f")
    return [ln.split("\x1f") for ln in out.strip().split("\n") if ln]


if "--rows-only" in args:
    # the rows of another run of the simulation (E1 / E2: another V55_FIRST) on the data already loaded
    psql("truncate public.signal_alerts, public.signal_alert_subscriptions;")
    psql(open(f"{d}/rows.sql", encoding="utf-8").read())
if "--load" in args:
    psql("truncate public.gmo_kline_files, public.signal_alerts, public.signal_alert_subscriptions, public.live_chart_fallback, public.gold_tick_bars, public.twelve_data_usage;")
    if os.path.exists(f"{d}/files.tsv"):
        psql(f"\\copy public.gmo_kline_files (symbol, price_type, interval, date_key, body) from '{d}/files.tsv'\n")
    if os.path.exists(f"{d}/gold.sql"):
        psql(open(f"{d}/gold.sql", encoding="utf-8").read())
    psql(open(f"{d}/rows.sql", encoding="utf-8").read())
    print("loaded:", psql("select (select count(*) from public.gmo_kline_files) || ' files, ' || (select count(*) from public.live_chart_fallback) || ' gold rows, ' || (select count(*) from public.gold_tick_bars) || ' minutes, ' || (select count(*) from public.signal_alerts) || ' mail rows, ' || (select count(*) from public.signal_alert_subscriptions) || ' subscriptions'", "-At").strip())

expect = json.load(open(f"{d}/expect.json", encoding="utf-8"))
text = open(opt("--sql", os.path.join(HERE, "..", f"{'pairs1h' if KIND == 'pairs' else 'gold1h'}-v21.min.sql")), encoding="utf-8").read()
first = dt.datetime.strptime(opt("--from", "20261221"), "%Y%m%d").date()
last = dt.datetime.strptime(opt("--to", "20270226"), "%Y%m%d").date()
show = opt("--show")
fmt = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
# what RUN must say: the constants the statement is run with (replaced in syms by --v55 / --gst, else as built)
RUN_V55 = fmt(int(V55 or B21_V55))
RUN_GST = fmt(int(GST or B21_GST))
bad = 0
tot = {"keys": 0, "lines": 0, "checked": 0, "near": 0, "in_bar": 0, "after_close": 0}
verdicts = {}
summaries = {}
dumped = []
FACTS = ("entry_outside_bar_rows", "closed_at_outside_window_rows", "rows_not_by_their_source", "entry_unchecked_rows", "other_side", "stop_or_target_rows")


def differ(*msg):
    global bad
    bad += 1
    if bad <= 40:
        print(*msg)


def reasons(verdict, why):
    """the reason words of a line's why (before the row facts, which are joined with '; ')"""
    if not why:
        return []
    main = why.split("; ")[0]
    if verdict in ("ok", "not_sent", "dup"):
        return sorted(main[len("mailed although "):].split(";")) if main.startswith("mailed although ") else []
    if verdict == "unchecked":
        return [main.split(":")[0]]
    if verdict == "not_mailable":
        return sorted(main.split(";"))
    return [main]


day = first
while day <= last:
    if day.weekday() < (6 if "--saturdays" in args else 5):
        s = int(dt.datetime(day.year, day.month, day.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000
        e = s + 86400000
        key = day.strftime("%Y%m%d")
        want = {}
        for x in expect:
            if s <= x["bar"] < e:
                want[(x["pair"], fmt(x["bar"]), x["side"])] = x
        got = {}
        summ = {}
        for rt, inst, bar, side, verdict, data in run(text, s, e):
            j = json.loads(data)
            if show == key:
                print(rt, inst, bar, side, verdict, data[:1500])
            if rt == "LINE":
                got[(inst, bar, side)] = (verdict, j)
                dumped.append([key, inst, bar, side, verdict])
                verdicts[verdict] = verdicts.get(verdict, 0) + 1
            elif rt == "SUMMARY":
                summ[inst] = j
                tag = verdict if verdict == "OK" else f"{verdict} [{j.get('attention')}{'; ' + j['no_data_why'] if j.get('no_data_why') else ''}]"
                summaries.setdefault(tag, []).append(f"{key} {inst}")
            elif rt == "RUN":
                if j.get("rule") != "macdx_12_26_9_w600_1h_fade100of120_in_v16" or j.get("rule_kind") != "touch" or j.get("go_live_utc") != "2026-12-20 21:00":
                    differ(key, "RUN", j)
                if j.get("v55_first_utc") != RUN_V55:
                    differ(key, "RUN v55_first_utc", j.get("v55_first_utc"), "want", RUN_V55)
                if KIND == "gold" and j.get("gold_state_first_utc") != RUN_GST:
                    differ(key, "RUN gold_state_first_utc", j.get("gold_state_first_utc"), "want", RUN_GST)
                if KIND == "pairs" and "gold_state_first_utc" in j:
                    differ(key, "RUN gold_state_first_utc in pairs1h-v21", j.get("gold_state_first_utc"))
        tot["keys"] += 1
        tot["lines"] += len(got)
        if set(got) != set(want):
            differ(key, "LINE set differs: only in SQL", sorted(set(got) - set(want)), "only in sim", sorted(set(want) - set(got)))
        for k, x in want.items():
            if k not in got:
                continue
            verdict, j = got[k]
            tot["checked"] += 1
            tot["near"] += 1 if x["near"] else 0
            if verdict != x["verdict"]:
                differ(key, k, "verdict", verdict, "sim", x["verdict"], j.get("why"))
            if reasons(verdict, j.get("why")) != (sorted(x["why"].split(";")) if x["why"] else []):
                differ(key, k, "why", j.get("why"), "sim", x["why"])
            if j.get("paid") != x["paid"]:
                differ(key, k, "paid", j.get("paid"), "sim", x["paid"])
            if j.get("close") != x["close"]:
                differ(key, k, "close", j.get("close"), "sim", x["close"])
            if j.get("near_edge") != x["near"]:
                differ(key, k, "near_edge", j.get("near_edge"), "sim", x["near"])
            if j.get("both", False) != x["both"]:
                differ(key, k, "both", j.get("both"), "sim", x["both"])
            if j.get("v55_began_in_bar", False) != x["v55b"]:
                differ(key, k, "v55_began_in_bar", j.get("v55_began_in_bar"), "sim", x["v55b"])
            if j.get("seen") != x["seen"]:
                differ(key, k, "seen", j.get("seen"), "sim", x["seen"])
            if "phantom" in j:
                differ(key, k, "phantom", j["phantom"])
            if KIND == "gold":
                if (j.get("src") or "") != x["src"]:
                    differ(key, k, "src", j.get("src"), "sim", x["src"])
                if j.get("k_first") != x["kFirst"] or j.get("k_other") != x["kOther"]:
                    differ(key, k, "k_first / k_other", j.get("k_first"), j.get("k_other"), "sim", x["kFirst"], x["kOther"])
            elif j.get("src") != "gmo":
                differ(key, k, "src", j.get("src"))
            if x["verdict"] == "ok":
                tot[x["seen"]] += 1
                if j.get("mail_rows") != FOLLOWERS.get(k[0], 1) or j.get("mail_status") != "sent":
                    differ(key, k, "mail_rows / status", j.get("mail_rows"), j.get("mail_status"))
                if x["seen"] == "after_close" and j.get("entry_diff_ticks") != 0:
                    differ(key, k, "entry_diff_ticks", j.get("entry_diff_ticks"))
                if not x["why"] and j.get("why") is not None:
                    differ(key, k, "why on an ok line", j.get("why"))
            for f in FACTS:
                if f in j:
                    differ(key, k, f, j[f])
        per, both = {}, {}
        for (inst, bar, side), x in want.items():
            per.setdefault(inst, set()).add(bar)
            if x["both"]:
                both.setdefault(inst, set()).add(bar)
        for inst, j in summ.items():
            if j["expected_fires"] != len(per.get(inst, ())):
                differ(key, inst, "expected_fires", j["expected_fires"], "sim", len(per.get(inst, ())))
            if j["both_bars"] != len(both.get(inst, ())):
                differ(key, inst, "both_bars", j["both_bars"], "sim", len(both.get(inst, ())))
            if j["rows_in_bar"] + j["rows_after_close"] != j["mail_rows"]:
                differ(key, inst, "rows_in_bar + rows_after_close", j["rows_in_bar"], j["rows_after_close"], "mail_rows", j["mail_rows"])
    day += dt.timedelta(days=1)

if opt("--dump"):
    json.dump(dumped, open(opt("--dump"), "w", encoding="utf-8"))
print(f"{KIND}: keys {tot['keys']}, lines {tot['lines']} (checked {tot['checked']}; ok seen in_bar {tot['in_bar']}, after_close {tot['after_close']}; near_edge true {tot['near']}), DIFFS {bad}")
print("LINE verdicts:", dict(sorted(verdicts.items())))
for tag, where in sorted(summaries.items(), key=lambda kv: (kv[0] != "OK", kv[0])):
    print(f"SUMMARY {len(where)} x {tag}" + ("" if tag == "OK" or "--quiet" in args else ": " + ", ".join(where[:6]) + (" ..." if len(where) > 6 else "")))
sys.exit(1 if bad else 0)
