#!/usr/bin/env python3
"""Rows changed on purpose for morning-check v21 (README.md v21.3), on the bench's databases as check21.py --load left them (one seed: the five pairs in --pdb, gold in
--gdb), each change in a transaction rolled back. Each scenario states its expected answer and passes or fails; some also run a changed copy of the statement (a
"variant", the teeth) that must fail where the statement passes.
Keys 20261221 (the switch, 2026-12-20 21:00 UTC) to 20270103; s17 gold's Sunday bars of the switch (caught up only), s18 the pairs' week-open bar.
s17 and s18 need a release before the switch (v55 judging those bars); v55 was released after it (README.md v21.11: V55_FIRST 2026-12-21 12:09 UTC, as built),
so run21.sh runs them on the rows of the planned release (sim21.ts with V55_FIRST 2026-12-19 01:30 UTC) with --v55 / --gst (the statements' V55_FIRST_MS and
GOLD_STATE_FIRST_MS replaced in syms, as check21.py does), and the other scenarios on the rows as built with --skip s17,s18.
usage: python3 -I scen21.py PAIRS_DATADIR GOLD_DATADIR [--pdb NAME] [--gdb NAME] [--only NAME,...] [--skip NAME,...] [--v55 MS] [--gst MS]
(the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".) Exit 1 when a scenario fails.
"""
import datetime as dt
import json
import os
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
PDIR, GDIR = args[0], args[1]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
PDB, GDB = opt("--pdb", "mc21p"), opt("--gdb", "mc21g")
ONLY = set(opt("--only", "").split(",")) - {""}
SKIP = set(opt("--skip", "").split(",")) - {""}
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres"))
UTC = dt.timezone.utc
PSQL_TEXT = open(os.path.join(HERE, "..", "pairs1h-v21.min.sql"), encoding="utf-8").read()
GSQL_TEXT = open(os.path.join(HERE, "..", "gold1h-v21.min.sql"), encoding="utf-8").read()
if opt("--v55"):
    # the statements run with another V55_FIRST_MS (and GOLD_STATE_FIRST_MS) than built, replaced by their place in syms (check21.py's way)
    import re
    PSQL_TEXT, n = re.subn(r"(, [35], )[0-9]{13}(::bigint, 359\.999::float8\))", rf"\g<1>{opt('--v55')}\g<2>", PSQL_TEXT)
    assert n == 5, n
    GSQL_TEXT, n = re.subn(r"[0-9]{13}(::bigint as v55_ms)", rf"{opt('--v55')}\g<1>", GSQL_TEXT)
    assert n == 1, n
    GSQL_TEXT, n = re.subn(r"[0-9]{13}(::bigint as gst_ms)", rf"{opt('--gst')}\g<1>", GSQL_TEXT)
    assert n == 1, n
PEXP = json.load(open(f"{PDIR}/expect.json", encoding="utf-8"))
GEXP = json.load(open(f"{GDIR}/expect.json", encoding="utf-8"))
ID = "macdx_12_26_9_w600_1h_fade100of120_in_v16"
fmt = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M")
iso = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"
results = []


def key_start(ms):
    # the GMO day key's START_MS of a bar: the last 21:00 UTC at or before it
    return ms - ((ms - 75600000) % 86400000)


def answer(db, text, start, mods=()):
    """the statement's rows for the key starting at `start`, run after `mods` in one transaction rolled back"""
    t = text.replace("{{START_MS}}", str(start)).replace("{{END_MS}}", str(start + 86400000))
    sql = "begin;\n" + "".join(m.rstrip().rstrip(";") + ";\n" for m in mods) + t.rstrip() + ";\nrollback;\n"
    r = subprocess.run(BASE + ["-d", db, "-q", "-v", "ON_ERROR_STOP=1", "-At", "-F", "\x1f"], input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:2000])
    lines, summ, run = {}, {}, None
    for ln in r.stdout.strip().split("\n"):
        if not ln:
            continue
        rt, inst, bar, side, verdict, data = ln.split("\x1f")
        j = json.loads(data)
        if rt == "LINE":
            lines[(inst, bar, side)] = (verdict, j)
        elif rt == "SUMMARY":
            summ[inst] = (verdict, j)
        else:
            run = j
    return lines, summ, run


def variant(text, old, new, count):
    n = text.count(old)
    if n != count:
        sys.exit(f"variant: {old[:80]!r} found {n} times, want {count}")
    return text.replace(old, new)


def check(name, ok, detail):
    if (ONLY and name.split(" ")[0] not in ONLY) or name.split(" ")[0] in SKIP:
        return
    results.append((name, ok))
    print(("pass " if ok else "FAIL ") + name + ": " + detail)


def pick(exp, pred, what):
    for x in exp:
        if pred(x):
            return x
    sys.exit(f"no line for {what} in the data (a planted case did not come out on this seed)")


def rows_of(pair, bar, side=None):
    w = f"kind = 'signal' and rule = '{ID}' and pair = '{pair}' and bar_time = '{iso(bar)}'" + (f" and side = '{side}'" if side else "")
    return w


def want(name):
    return (not ONLY or name in ONLY) and name not in SKIP


IN21 = lambda x: 1797800400000 <= x["bar"] < 1799010000000  # keys 20261221 (the switch, 2026-12-20 21:00 UTC) to 20270103
# ---------------- the pairs ----------------
if want("s1"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and not x["both"] and x["pair"] != "USD/JPY", "a single-side ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, summ, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"delete from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    v = lines.get(k, ("-",))[0]
    check("s1 a row deleted", v == "missing" and summ[x["pair"]][1]["missing"] == 1, f"{k} -> {v}, SUMMARY missing {summ[x['pair']][1]['missing']}")
if want("s2"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "after_close" and x["pair"] != "USD/JPY", "a pair's after-close ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    end = x["bar"] + 3600000
    for off, exp_odd in ((330000, False), (359999, False), (360000, True)):
        lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(end + off)}' where {rows_of(x['pair'], x['bar'])}"])
        v, j = lines[k]
        odd = "closed_at_outside_window_rows" in j
        check(f"s2 catch-up row at end + {off / 1000:g} s", v == "ok" and odd == exp_odd, f"{k} -> {v}, closed_at_outside_window_rows {j.get('closed_at_outside_window_rows')}")
        if off == 330000:
            t2 = variant(PSQL_TEXT, "359.999::float8", "300::float8", 5)
            lines2, _, _ = answer(PDB, t2, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(end + off)}' where {rows_of(x['pair'], x['bar'])}"])
            check("s2 teeth: catch_s 300 tells the 5:30 row", "closed_at_outside_window_rows" in lines2[k][1], f"variant: {lines2[k][1].get('closed_at_outside_window_rows')}")
if want("s4"):
    x = pick(PEXP, lambda x: x["pair"] == "EUR/USD" and fmt(x["bar"]) == "2026-12-25 20:00" and x["verdict"] == "ok", "the Friday 20:00 in-bar row (EUR/USD 2026-12-25)")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(x['bar'] + 3630000)}' where {rows_of(x['pair'], x['bar'])}"])
    v, j = lines[k]
    check("s4 closed_at in the weekend window (Friday 21:00:30)", j.get("closed_at_outside_window_rows") == 1, f"{k} -> {v}, {j.get('why')}")
if want("s5"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "in_bar" and x["side"] == "SELL" and x["pair"] != "USD/JPY", "an in-bar SELL ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    sym = x["pair"].replace("/", "_")
    d = 3 if "JPY" in x["pair"] else 5
    q = (f"select (e->>'high')::float8 from public.gmo_kline_files f, jsonb_array_elements(f.body->'data') e where f.symbol = '{sym}' and f.price_type = 'BID' "
         f"and e->>'openTime' = '{x['bar']}' order by f.date_key desc limit 1")
    bh = float(subprocess.run(BASE + ["-d", PDB, "-At", "-c", q], capture_output=True, text=True).stdout.strip())
    for entry, exp_out in ((round(bh + 10 ** -d, d), True), (bh, False)):
        lines, summ, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set entry = {entry!r} where {rows_of(x['pair'], x['bar'])}"])
        v, j = lines[k]
        check(f"s5 in-bar SELL entry {'1 tick above' if exp_out else 'at'} the BID high", ("entry_outside_bar_rows" in j) == exp_out and v == "ok",
              f"{k} entry {entry} (BID high {bh}) -> {v}, entry_outside_bar_rows {j.get('entry_outside_bar_rows')}, SUMMARY entry_outside_bar {summ[x['pair']][1]['entry_outside_bar']}")
if want("s6"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "after_close" and x["pair"] != "USD/JPY", "an after-close ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    d = 3 if "JPY" in x["pair"] else 5
    lines, summ, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set entry = {round(x['paid'] + 10 ** -d, d)!r} where {rows_of(x['pair'], x['bar'])}"])
    v, j = lines[k]
    check("s6 a catch-up entry a tick off the close", j.get("entry_diff_ticks") == 1 and summ[x["pair"]][1]["entry_differs"] == 1, f"{k} -> {v}, entry_diff_ticks {j.get('entry_diff_ticks')}")
if want("s7"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and not x["both"] and x["pair"] != "USD/JPY", "a single-side ok line")
    other = "BUY" if x["side"] == "SELL" else "SELL"
    k, k2 = (x["pair"], fmt(x["bar"]), x["side"]), (x["pair"], fmt(x["bar"]), other)
    lines, summ, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) select kind, pair, interval, bar_time, closed_at + interval '1 minute', "
        f"'{other}', entry, rule, status, sent_at + interval '1 minute', who from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    check("s7 a row of the other side on a mailed bar", lines[k][0] == "ok" and lines[k][1].get("other_side") is True and lines.get(k2, ("-",))[0] == "extra" and lines[k2][1].get("other_side") is True,
          f"{k} {lines[k][0]}, {k2} {lines.get(k2, ('-', {}))[0]} ({lines.get(k2, ('-', {}))[1].get('why')}), SUMMARY other_side {summ[x['pair']][1]['other_side']}")
if want("s8"):
    bars = {(x["pair"], x["bar"]) for x in PEXP}
    b = next(t for t in range(1797901200000, 1797973200000, 3600000) if ("AUD/JPY", t) not in bars and key_start(t) == key_start(1797901200000))
    k = ("AUD/JPY", fmt(b), "SELL")
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(b), [
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) values ('signal', 'AUD/JPY', '1h', '{iso(b)}', '{iso(b + 600000)}', 'SELL', 109.5, '{ID}', 'sent', '{iso(b + 602000)}', 'u1')"])
    v, j = lines.get(k, ("-", {}))
    check("s8 a row on a bar with no touch", v == "extra" and bool(j.get("why")), f"{k} -> {v} ({j.get('why')})")
if want("s9"):
    x0 = 1797800400000  # key 20261221's START_MS (the switch)
    lines, summ, _ = answer(PDB, PSQL_TEXT, x0, [
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) values ('signal', 'USD/JPY', '1h', '{iso(x0 + 3600000)}', '{iso(x0 + 7201000)}', 'SELL', 158.0, 'macdx_12_26_9_w600_1h_fade100of120_in_v15', 'sent', '{iso(x0 + 7203000)}', 'u1')"])
    n = summ["USD/JPY"][1]["guard"]["other_macdx_1h_rows"]
    check("s9 a v15 '1h' row (v54's close rule) on key 20261221", n == 1 and "other_macdx_1h_rule_rows=1" in (summ["USD/JPY"][1]["attention"] or ""), f"USD/JPY other_macdx_1h_rows {n}")
    lines, summ, _ = answer(GDB, GSQL_TEXT, x0, [
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) values ('signal', 'XAU/USD', '30min', '{iso(x0 + 7200000)}', '{iso(x0 + 9061000)}', 'BUY', 3980.0, 'macdx_12_26_9_w600_30min_fade100of120_in_v15', 'sent', '{iso(x0 + 9063000)}', 'u1')"])
    n = summ["XAU/USD"][1]["guard"]["other_macdx_1h_rows"]
    check("s9 a gold '30min' v15 row on key 20261221", n == 1, f"XAU/USD other_macdx_1h_rows {n}")
if want("s11"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["both"], "an ok line of a both bar")
    other = "BUY" if x["side"] == "SELL" else "SELL"
    k, k2 = (x["pair"], fmt(x["bar"]), x["side"]), (x["pair"], fmt(x["bar"]), other)
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) select kind, pair, interval, bar_time, closed_at + interval '1 minute', "
        f"'{other}', entry, rule, status, sent_at + interval '1 minute', who from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    ok = all(lines.get(q, ("-", {}))[0] == "ok" and lines[q][1].get("both") is True and lines[q][1].get("other_side") is True for q in (k, k2))
    check("s11 a both bar mailed on both sides", ok, f"{k} {lines.get(k, ('-',))[0]}, {k2} {lines.get(k2, ('-',))[0]} (both, other_side on each)")
if want("s13") or want("s14"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["pair"] != "USD/JPY", "an ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set stop = 1.5 where {rows_of(x['pair'], x['bar'])}"])
    check("s13 a stop set", lines[k][1].get("stop_or_target_rows") == 1, f"{k} -> {lines[k][0]}, stop_or_target_rows {lines[k][1].get('stop_or_target_rows')}")
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set status = 'failed', sent_at = null where {rows_of(x['pair'], x['bar'])}"])
    check("s14 status failed", lines[k][0] == "not_sent", f"{k} -> {lines[k][0]}")
if want("s15"):
    x = pick(PEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "in_bar" and x["pair"] == "USD/JPY", "a USD/JPY in-bar ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, _, _ = answer(PDB, PSQL_TEXT, key_start(x["bar"]), [
        "insert into public.signal_alert_subscriptions (who, pair, interval, rule) values ('u3', 'USD/JPY', '1h', 'macdx')",
        f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) select kind, pair, interval, bar_time, closed_at + interval '2 minutes', "
        f"side, entry, rule, status, sent_at + interval '2 minutes', 'u3' from public.signal_alerts where {rows_of(x['pair'], x['bar'])} and who = 'u1'"])
    v, j = lines[k]
    check("s15 a third follower's row two minutes later", v == "ok" and j.get("seen") == "in_bar" and j.get("mail_rows") == 3 and j["seen_max_s"] - j["seen_min_s"] == 120 and not j.get("why"),
          f"{k} -> {v}, seen {j.get('seen')}, seen_min_s {j.get('seen_min_s')}, seen_max_s {j.get('seen_max_s')}, why {j.get('why')}")
# ---------------- gold ----------------
if want("s3"):
    x = pick(GEXP, lambda x: x["verdict"] == "ok" and x["seen"] == "after_close", "a gold after-close ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    end = x["bar"] + 3600000
    for off, exp_odd in ((1800000, False), (1801000, True), (59000, True), (60000, False)):
        lines, _, _ = answer(GDB, GSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(end + off)}' where {rows_of(x['pair'], x['bar'])}"])
        v, j = lines[k]
        check(f"s3 gold catch-up row at end + {off / 1000:g} s", v == "ok" and ("closed_at_outside_window_rows" in j) == exp_odd, f"{k} -> {v}, closed_at_outside_window_rows {j.get('closed_at_outside_window_rows')}")
        if off == 1800000:
            t2 = variant(GSQL_TEXT, "r.seen_s > 3600 + y.catch_s", "r.seen_s >= 3600 + y.catch_s", 1)
            lines2, _, _ = answer(GDB, t2, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(end + off)}' where {rows_of(x['pair'], x['bar'])}"])
            check("s3 teeth: '>=' for '>' tells the row at end + 30 min", "closed_at_outside_window_rows" in lines2[k][1], f"variant: {lines2[k][1].get('closed_at_outside_window_rows')}")
if want("s10"):
    x = pick(GEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "in_bar" and x["src"] == "ticks" and (x["kFirst"] or 0) >= 2 and x["side"] == "SELL", "a gold in-bar ok line on the minutes")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    kf = x["kFirst"]
    lines, summ, _ = answer(GDB, GSQL_TEXT, key_start(x["bar"]), [f"update public.signal_alerts set closed_at = '{iso(x['bar'] + (kf - 2) * 60000 + 30000)}' where {rows_of(x['pair'], x['bar'])}"])
    v, j = lines[k]
    check("s10 a gold in-bar row two minutes before the minutes reach the edge (a read in the minute after the clock's is allowed)", j.get("rows_not_by_their_source") == 1 and "rows_not_by_their_source=1" in (summ["XAU/USD"][1]["attention"] or ""),
          f"{k} (k_first {kf}) -> {v}, rows_not_by_their_source {j.get('rows_not_by_their_source')}")
if want("s12"):
    x = pick(GEXP, lambda x: IN21(x) and x["verdict"] == "ok" and x["seen"] == "in_bar" and x["src"] == "ticks", "a gold in-bar ok line on the minutes only")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, summ, _ = answer(GDB, GSQL_TEXT, key_start(x["bar"]), [f"delete from public.gold_tick_bars where minute >= '{iso(x['bar'])}' and minute < '{iso(x['bar'] + 3600000)}'"])
    v, j = lines.get(k, ("-", {}))
    check("s12 an hour's minutes deleted", v == "unchecked" and (j.get("why") or "").startswith("no_minutes") and summ["XAU/USD"][1]["guard"]["inbar_hours_without_minutes"] == 1,
          f"{k} -> {v} ({j.get('why')}), inbar_hours_without_minutes {summ['XAU/USD'][1]['guard']['inbar_hours_without_minutes']}")
if want("s16"):
    x = pick(GEXP, lambda x: IN21(x) and x["verdict"] == "ok" and not x["both"], "a gold ok line")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    day = dt.datetime.fromtimestamp((x["bar"] + 3600000) / 1000, UTC).strftime("%Y-%m-%d")
    cap = [f"insert into public.twelve_data_usage (day, used) values ('{day}', 790)"]
    lines, _, _ = answer(GDB, GSQL_TEXT, key_start(x["bar"]), cap)
    check("s16 a mail on a day at Twelve Data's cap", lines[k][0] == "ok" and lines[k][1].get("why") == "mailed although twelve_daily_cap", f"{k} -> {lines[k][0]} ({lines[k][1].get('why')})")
    lines, summ, _ = answer(GDB, GSQL_TEXT, key_start(x["bar"]), cap + [f"delete from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    v, j = lines.get((x["pair"], fmt(x["bar"]), x["side"]), ("-", {}))
    # every expectation of a bar whose close falls on that UTC day reads the cap: the bar whose rows were deleted, and the day's bars mailed by nobody (a both bar,
    # a last-minute one: on 2026-12-20, gold's Sunday 22:00 bar on both sides)
    cday = lambda b: dt.datetime.fromtimestamp((b + 3600000) / 1000, UTC).strftime("%Y-%m-%d")
    n_cap = 1 + len({y["bar"] for y in GEXP if cday(y["bar"]) == day and y["verdict"] != "ok" and y["bar"] != x["bar"] and key_start(y["bar"]) == key_start(x["bar"])})
    check("s16 the same with its rows deleted", v == "not_mailable" and "twelve_daily_cap" in (j.get("why") or "") and f"twelve_daily_cap:{n_cap}" in (summ["XAU/USD"][1]["not_mailable_why"] or ""),
          f"{k} -> {v} ({j.get('why')}), not_mailable_why {summ['XAU/USD'][1]['not_mailable_why']} (want twelve_daily_cap:{n_cap})")
# E4: the last minute and the minutes apart (the planted bars of 2026-12-22), with the need rule's bounds moved as the teeth
if want("e4"):
    lm = pick(GEXP, lambda x: fmt(x["bar"]) == "2026-12-22 07:00" and x["verdict"] == "not_mailable", "the planted last-minute bar (2026-12-22 07:00)")
    s22 = key_start(lm["bar"])
    k = (lm["pair"], fmt(lm["bar"]), lm["side"])
    lines, _, _ = answer(GDB, GSQL_TEXT, s22)
    check("e4 a touch in minute 59 only", lines[k][0] == "not_mailable" and lines[k][1].get("why") == "last_minute" and lines[k][1].get("k_first") == 59, f"{k} -> {lines[k][0]} ({lines[k][1].get('why')})")
    t2 = variant(GSQL_TEXT, "e.v_t <= 59", "e.v_t <= 60", 1)
    lines2, _, _ = answer(GDB, t2, s22)
    check("e4 teeth: minute 59 counted as mailable", lines2[k][0] == "missing", f"variant: {k} -> {lines2[k][0]}")
    m58 = pick(GEXP, lambda x: fmt(x["bar"]) == "2026-12-22 09:00" and x["verdict"] == "ok" and x["kFirst"] == 58, "the planted minute-58 bar (2026-12-22 09:00)")
    k = (m58["pair"], fmt(m58["bar"]), m58["side"])
    rm = [f"delete from public.signal_alerts where {rows_of(m58['pair'], m58['bar'])}"]
    lines, _, _ = answer(GDB, GSQL_TEXT, s22, rm)
    check("e4 a touch first in minute 58, its rows deleted", lines[k][0] == "missing", f"{k} -> {lines[k][0]}")
    t2 = variant(GSQL_TEXT, "e.v_b <= 59", "e.v_b <= 58", 1)
    lines2, _, _ = answer(GDB, t2, s22, rm)
    check("e4 teeth: minute 58 read as the last minute", lines2[k][0] == "not_mailable", f"variant: {k} -> {lines2[k][0]} ({lines2[k][1].get('why')})")
    adj = pick(GEXP, lambda x: fmt(x["bar"]) == "2026-12-22 05:00" and x["kOther"] == x["kFirst"] + 1 if x.get("kOther") is not None else False, "the planted bar with both sides a minute apart (2026-12-22 05:00)")
    k = (adj["pair"], fmt(adj["bar"]), "BOTH")
    rm = [f"delete from public.signal_alerts where {rows_of(adj['pair'], adj['bar'])}"]
    lines, _, _ = answer(GDB, GSQL_TEXT, s22, rm)
    check("e4 both sides a minute apart, the rows deleted", lines.get(k, ("-",))[0] == "both", f"{k} -> {lines.get(k, ('-',))[0]}")
    t2 = variant(GSQL_TEXT, "e.v_t < greatest(l.k_bot, c.s0)", "e.v_t <= greatest(l.k_bot, c.s0)", 1)
    t2 = variant(t2, "e.v_b < greatest(l.k_top, c.s0)", "e.v_b <= greatest(l.k_top, c.s0)", 1)
    lines2, _, _ = answer(GDB, t2, s22, rm)
    check("e4 teeth: the other side's minute + 1 in place of + 2", lines2.get(k, ("-",))[0] == "missing", f"variant: {k} -> {lines2.get(k, ('-',))[0]}")
# E3: the stored row as Saturday finds it (read at Friday 20:01:05 UTC, the last read before the sweep stops: the 20:00 bar forming, left out): the Friday 20:00 bar
# recounted on the minutes through the phantom bar; the lines the minutes give the same as with the whole row; no STALE_ROW; phantom_bar_utc set. Teeth: without
# the phantom the bar's rows are unchecked (no_window) and its expectation is gone
if want("e3"):
    for fri in ("2026-12-25", "2027-01-08"):
        f20 = int(dt.datetime.fromisoformat(fri + "T20:00:00+00:00").timestamp() * 1000)
        cut = [f"update public.live_chart_fallback set bars = (select jsonb_agg(e.x order by e.o) from jsonb_array_elements(bars) with ordinality e(x, o) where e.x ->> 'datetime' <= '{fri} 20:00:00'), "
               f"fetched_at = '{fri}T20:01:05Z' where pair = 'XAU/USD' and interval = '1h'"]
        full, fs, _ = answer(GDB, GSQL_TEXT, key_start(f20))
        lines, summ, _ = answer(GDB, GSQL_TEXT, key_start(f20), cut)
        sv, sj = summ["XAU/USD"]
        bar = fmt(f20)
        want_l = {k: v[0] for k, v in full.items() if k[1] != bar or "ticks" in (v[1].get("src") or "")}
        got_l = {k: v[0] for k, v in lines.items()}
        ph = [k for k in lines if k[1] == bar]
        check(f"e3 the row cut at {fri} 20:01:05, the Friday 20:00 bar on the minutes", sv != "STALE_ROW" and sj["guard"]["phantom_bar_utc"] == bar and want_l == got_l
              and all(lines[k][1].get("phantom") is True for k in ph),
              f"SUMMARY {sv} (full row {fs['XAU/USD'][0]}), phantom_bar_utc {sj['guard']['phantom_bar_utc']}, lines of the 20:00 bar {[(k[2], lines[k][0]) for k in ph] or 'none'}, "
              f"the other lines the same: {want_l == got_l}")
        if ph:
            t2 = variant(GSQL_TEXT, "where n.ot >= pp.start_ms and n.ot < pp.end_ms", "where false and n.ot >= pp.start_ms and n.ot < pp.end_ms", 1)
            lines2, _, _ = answer(GDB, t2, key_start(f20), cut)
            ph2 = {k: lines2[k][0] for k in lines2 if k[1] == bar}
            check(f"e3 teeth ({fri}): no phantom bar", ph2 != {k: lines[k][0] for k in ph} and all(v in ("unchecked",) for v in ph2.values()), f"variant: {ph2 or 'no line of the bar'}")

# s17: gold's first bars after the switch, Sunday 2026-12-20 (key 20261221; gold shut until 23:00 UTC, no minute): the 21:00 bar caught up only (a mail required:
# Twelve Data's bar alone on the top), its row's closed_at in and out of the catch-up's window; the 22:00 bar on both sides (no mail required: both); neither read
# weekend_window, no minute asked for them (inbar_hours_without_minutes counts only the hours gold trades); teeth: gold's hour off counted in hj2
if want("s17"):
    SW = 1797800400000
    x = pick(GEXP, lambda x: x["bar"] == SW and x["verdict"] == "ok" and x["seen"] == "after_close", "gold's Sunday 21:00 bar caught up (2026-12-20)")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    end = x["bar"] + 3600000
    lines, summ, _ = answer(GDB, GSQL_TEXT, SW)
    v, j = lines[k]
    b22 = (x["pair"], fmt(SW + 3600000), "BOTH")
    sj = summ["XAU/USD"][1]
    gb = json.load(open(f"{GDIR}/bars.json", encoding="utf-8"))["XAU_USD"]
    no_min = [h for h in range(SW + 7200000, SW + 86400000, 3600000) if str(h) not in gb["minutes"]]
    check("s17 gold's Sunday 21:00 bar: caught up on Twelve Data's bar, not weekend_window", v == "ok" and j.get("src") == "twelve" and j.get("seen") == "after_close"
          and "weekend_window" not in (j.get("why") or "") and "weekend_window" not in (sj.get("not_mailable_why") or ""), f"{k} -> {v} {j.get('src')} {j.get('seen')} {j.get('why')}")
    check("s17 gold's Sunday 22:00 bar on both sides: both, no mail", lines.get(b22, ("-", {}))[0] == "both" and not lines[b22][1].get("why"),
          f"{b22} -> {lines.get(b22, ('-', {}))[0]} {lines.get(b22, ('-', {}))[1].get('why')}")
    check("s17 no minute asked for gold's shut hours (Sunday 21:00 and 22:00)", sj["guard"]["inbar_hours_without_minutes"] == len(no_min),
          f"inbar_hours_without_minutes {sj['guard']['inbar_hours_without_minutes']}, hours from 23:00 without a minute in the data {len(no_min)}")
    t2 = variant(GSQL_TEXT, " and extract(hour from to_timestamp(h / 1000.0) at time zone 'America/New_York') <> 17", "", 1)
    _, s2, _ = answer(GDB, t2, SW)
    check("s17 teeth: gold's hour off counted as an in-bar hour", s2["XAU/USD"][1]["guard"]["inbar_hours_without_minutes"] == len(no_min) + 1,
          f"variant: inbar_hours_without_minutes {s2['XAU/USD'][1]['guard']['inbar_hours_without_minutes']}")
    for off, exp_odd in ((30000, True), (60000, False), (1800000, False), (1801000, True), (-1800000, True)):
        lines, _, _ = answer(GDB, GSQL_TEXT, SW, [f"update public.signal_alerts set closed_at = '{iso(end + off)}' where {rows_of(x['pair'], x['bar'])}"])
        v, j = lines[k]
        what = f"end {'+' if off >= 0 else '-'} {abs(off) / 1000:g} s" + (" (21:30, in the bar: the weekend window)" if off < 0 else "")
        check(f"s17 the Sunday 21:00 bar's row at {what}", v == "ok" and ("closed_at_outside_window_rows" in j) == exp_odd, f"{k} -> {v}, closed_at_outside_window_rows {j.get('closed_at_outside_window_rows')}")
    lines, summ, _ = answer(GDB, GSQL_TEXT, SW, [f"delete from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    check("s17 the Sunday 21:00 bar's rows deleted: missing (a mail was required)", lines[k][0] == "missing", f"{k} -> {lines[k][0]}")
# s18: the pairs' first bar after the switch, the week's first (Sunday 2026-12-20 22:00 UTC, the bar before it on Friday): ok; its rows deleted -> missing
if want("s18"):
    x = pick(PEXP, lambda x: x["bar"] == 1797804000000 and x["verdict"] == "ok" and not x["both"], "a pair's week-open bar (2026-12-20 22:00) mailed")
    k = (x["pair"], fmt(x["bar"]), x["side"])
    lines, summ, _ = answer(PDB, PSQL_TEXT, 1797800400000)
    v0 = lines[k][0]
    lines, summ, _ = answer(PDB, PSQL_TEXT, 1797800400000, [f"delete from public.signal_alerts where {rows_of(x['pair'], x['bar'])}"])
    v = lines.get(k, ("-", {}))[0]
    check("s18 the pairs' week-open bar (Sunday 22:00, after Friday): ok; its rows deleted -> missing", v0 == "ok" and v == "missing" and summ[x["pair"]][1]["missing"] == 1,
          f"{k} -> {v0}, deleted -> {v}, SUMMARY missing {summ[x['pair']][1]['missing']}")

fails = [n for n, ok in results if not ok]
print(f"scen21: {len(results) - len(fails)} of {len(results)} passed" + (f"; FAILED: {', '.join(fails)}" if fails else ""))
sys.exit(1 if fails else 0)
