#!/usr/bin/env python3
"""Rows changed on purpose for gold15-v19 (README.md v19), on a bench database that check12.py has loaded (gen_gold19.py or gen_gold12.py, then sim12.ts with
gold's go-live G15_LIVE): since v52 gold's MACD fade is judged and mailed on BOTH its 1-hour chart (gold1h-v17's '1h' rows under the '1h' v15 id) and its
15-minute chart (gold15-v19's), so gold's '1h' v15 rows are expected on any day and must not make gold15-v19 say CHECK; gold's '30min' rows (v48 and v49's chart,
counted by gold1h-v17) are not gold15-v19's either. Rows of another id still must show.

  s1  every answer (RUN, SUMMARY and LINE rows, but the clock fields elapsed_s and db_now_utc) of every day, without and then with gold '1h' rows under the '1h' v15
      id (one a weekday key at 10:00 UTC, and on the switch day 2026-12-10 two more, at 08:00 and 09:00 UTC, the hour of G15_LIVE) and gold '30min' rows under
      the '30min' v15 id (one a weekday key at 10:30 UTC): the same, row for row
  s2  the same rows, with gold15-v19 as mkgold15.py makes it but WITHOUT its two changes of the other rows (othr and late1h put back as gold-v12 has them):
      every weekday key CHECK other_macdx_1h_rule_rows, and every key whose 1-hour row closed after G15_LIVE macdx_1h_rows_after_end_1h above 0 (so the two
      changes are what keeps s1 quiet)
  s3  a gold '1h' row under v11's id (96%) whose bar closes after G15_LIVE: gold15-v19 CHECK with other_macdx_1h_rule_rows=1 and macdx_1h_rows_after_end_1h=1
  s4  a gold '15min' row under v12's id (96%): CHECK with other_macdx_1h_rule_rows=1, macdx_1h_rows_after_end_1h 0
The rows added here are deleted again at the end (who = 'scen19'), so the database is as check12.py left it.

usage: python3 -I scen19.py [--db NAME] [--sql FILE] [--from YYYYMMDD] [--to YYYYMMDD] [--live MS]
  (MC_PSQL as check12.py's; --db default mc19g; --sql default ../gold15-v19.min.sql; the keys --from .. --to, Monday to Saturday, default 20261024 .. 20261231;
   --live, G15_LIVE, default 1796895000000)
Exit 1 on any problem.
"""
import datetime as dt
import json
import os
import shlex
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
DB = opt("--db", "mc19g")
PSQL = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
SQL = open(opt("--sql", os.path.join(HERE, "..", "gold15-v19.min.sql")), encoding="utf-8").read()
LIVE = int(opt("--live", "1796895000000"))
UTC = dt.timezone.utc
ID15 = "macdx_12_26_9_w600_15min_fade100of120_in_v15"
ID1H = "macdx_12_26_9_w600_1h_fade100of120_in_v15"
ID30 = "macdx_12_26_9_w600_30min_fade100of120_in_v15"
ID11 = "macdx_12_26_9_w600_1h_fade96of120_in_v11"
ID12 = "macdx_12_26_9_w600_15min_fade96of120_in_v12"
probs = []


def psql(sql, *extra):
    r = subprocess.run(PSQL + list(extra), input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:3000])
    return r.stdout


def run(text, s, e):
    t = text.replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(e))
    rows = []
    for ln in psql(t, "-At", "-F", "\x1f").strip().split("\n"):
        if not ln:
            continue
        rt, inst, bar, side, verdict, data = ln.split("\x1f")
        j = json.loads(data)
        j.pop("elapsed_s", None)
        j.pop("db_now_utc", None)
        rows.append((rt, inst, bar, side, verdict, json.dumps(j, sort_keys=True)))
    return rows


def ms(d, h, m=0):
    return int(dt.datetime(d.year, d.month, d.day, h, m, tzinfo=UTC).timestamp() * 1000)


def iso(x):
    return dt.datetime.fromtimestamp(x / 1000, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def row(interval, bar, step_ms, rule):
    return (f"insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, stop, target, rule, status, created_at, sent_at, who) values "
            f"('signal', 'XAU/USD', '{interval}', '{iso(bar)}', '{iso(bar + step_ms)}', 'SELL', 4000.5, null, null, '{rule}', 'sent', '{iso(bar + step_ms + 61000)}', "
            f"'{iso(bar + step_ms + 62000)}', 'scen19');")


first = dt.datetime.strptime(opt("--from", "20261024"), "%Y%m%d").date()
last = dt.datetime.strptime(opt("--to", "20261231"), "%Y%m%d").date()
days = []
d = first
while d <= last:
    if d.weekday() < 6:
        s = ms(d, 21) - 86400000
        days.append((d, d.strftime("%Y%m%d"), s, s + 86400000))
    d += dt.timedelta(days=1)

psql("delete from public.signal_alerts where who = 'scen19';")
base = {k: run(SQL, s, e) for _, k, s, e in days}
# s1: the '1h' v15 and '30min' v15 rows of gold
ins = []
h1_after = set()
for d, k, s, e in days:
    if d.weekday() < 5:
        ins.append(row("1h", ms(d, 10), 3600000, ID1H))
        ins.append(row("30min", ms(d, 10, 30), 1800000, ID30))
        if ms(d, 10) + 3600000 > LIVE:
            h1_after.add(k)
sw = dt.date(2026, 12, 10)
if any(d == sw for d, _, _, _ in days):
    ins.append(row("1h", ms(sw, 8), 3600000, ID1H))
    ins.append(row("1h", ms(sw, 9), 3600000, ID1H))
psql("\n".join(ins))
n1 = int(psql("select count(*) from public.signal_alerts where who = 'scen19' and interval = '1h'", "-At").strip())
n30 = int(psql("select count(*) from public.signal_alerts where who = 'scen19' and interval = '30min'", "-At").strip())
same = 0
for _, k, s, e in days:
    got = run(SQL, s, e)
    if got == base[k]:
        same += 1
    else:
        probs.append(f"s1 {k}: the answer changed with the '1h' / '30min' v15 rows: " + str([g for g in got if g not in base[k]][:2])[:600])
print(f"s1 gold '1h' v15 rows {n1} and '30min' v15 rows {n30} added: {same} of {len(days)} days answer exactly as without them")
# s2: the same rows, the statement without mkgold15.py's two changes of the other rows
plain = SQL
for new, old in (
    (f" and not (a.interval = '1h' and a.rule = '{ID1H}')", ""),
    (f"a.interval = '1h' and a.rule like 'macdx%' and a.rule <> '{ID1H}'", "a.interval = '1h' and a.rule like 'macdx%'"),
):
    if plain.count(new) != 1:
        sys.exit(f"scen19: {new!r} found {plain.count(new)} times in the statement, want 1")
    plain = plain.replace(new, old)
chk = late = 0
for d, k, s, e in days:
    if d.weekday() >= 5:
        continue
    summ = [json.loads(r[5]) for r in run(plain, s, e) if r[0] == "SUMMARY"]
    att = (summ[0].get("attention") or "") if summ else ""
    want_n = 3 if d == sw else 1
    if f"other_macdx_1h_rule_rows={want_n}" in att:
        chk += 1
    else:
        probs.append(f"s2 {k}: attention {att!r}, want other_macdx_1h_rule_rows={want_n}")
    lt = summ[0].get("macdx_1h_rows_after_end_1h") if summ else None
    want_lt = (1 if k in h1_after else 0) + (1 if d == sw else 0)  # on the switch day the 09:00 row closes 10:00, after 09:30; the 08:00 row closes 09:00, before
    if lt == want_lt:
        late += 1 if lt else 0
    else:
        probs.append(f"s2 {k}: macdx_1h_rows_after_end_1h {lt}, want {want_lt}")
print(f"s2 without mkgold15.py's othr / late1h changes: other_macdx_1h_rule_rows on {chk} weekday keys (want all {sum(1 for d, _, _, _ in days if d.weekday() < 5)}), "
      f"macdx_1h_rows_after_end_1h above 0 on {late} keys (want {len(h1_after)})")


def one(k, label, want_att, want_lt):
    for _, kk, s, e in days:
        if kk == k:
            ans = run(SQL, s, e)
            summ = [json.loads(r[5]) for r in ans if r[0] == "SUMMARY"]
            verdict = [r[4] for r in ans if r[0] == "SUMMARY"]
            att = summ[0].get("attention") or ""
            lt = summ[0].get("macdx_1h_rows_after_end_1h")
            ok = verdict == ["CHECK"] and all(w in att for w in want_att) and lt == want_lt
            print(f"{label} key {k}: {verdict[0]} [{att}], macdx_1h_rows_after_end_1h {lt}: " + ("as wanted" if ok else "NOT as wanted"))
            if not ok:
                probs.append(f"{label} {k}: {verdict} {att!r} {lt}")
            return
    probs.append(f"{label}: key {k} not in the range")


# s3: a '1h' row of v11's id after G15_LIVE (key 20261215, the bar opened 12:00 UTC: no s1 row there)
psql(row("1h", ms(dt.date(2026, 12, 15), 12), 3600000, ID11))
one("20261215", "s3 a gold '1h' v11 row", ["other_macdx_1h_rule_rows=1", "macdx_1h_rows_after_end_1h=1"], 1)
# s4: a '15min' row of v12's id (key 20261216, the bar opened 12:15 UTC)
psql(row("15min", ms(dt.date(2026, 12, 16), 12, 15), 900000, ID12))
one("20261216", "s4 a gold '15min' v12 row", ["other_macdx_1h_rule_rows=1"], 0)
psql("delete from public.signal_alerts where who = 'scen19';")
back = sum(1 for _, k, s, e in days[:: max(1, len(days) // 6)] if run(SQL, s, e) == base[k])
print(f"rows deleted again; {back} of {len(days[:: max(1, len(days) // 6)])} days looked at answer as before")
if back != len(days[:: max(1, len(days) // 6)]):
    probs.append("the database is not as before")
print(f"scen19 problems {len(probs)}")
for p in probs[:20]:
    print("  ", p)
sys.exit(1 if probs else 0)
