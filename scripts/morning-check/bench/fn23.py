#!/usr/bin/env python3
"""Local test bench of the morning check v23 (README.md v23): the function form. Made-up data only.
  cmp    every key: mc.morning(KEY) against the statements it is made from (pairs1h-v21, gold1h-v21 and stocks-v22 .min.sql, and prompt-v22's query (d) of the mails):
         the same rows in the same order, but for the RUN rows' sql_md5, sql_chars, via, elapsed_s and db_now_utc; every function says the md5 and the length of its .fn.sql
         file; the first row MORNING, the last END (complete, errors 0, rows_before = the rows before it)
  scen   the rest: two keys in one call; keys refused; a part that fails (the others still answer, END says errors); a read-only transaction; who may use it; the
         migrations with a character changed (they stop and leave everything as it was); and that `cmp` sees a changed function
  rows   the shares' rows and rows of other rule ids, at random (--seed), written as SQL
usage: python3 -I fn23.py cmp --db NAME [--from YYYYMMDD] [--to YYYYMMDD] | scen --db NAME --scratch NAME | rows --seed N
(the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres".) Exit 1 on any FAIL.
"""
import datetime as dt
import hashlib
import json
import os
import random
import shlex
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.join(HERE, "..")
MIG = os.path.join(TOP, "..", "..", "supabase", "migrations")
args = sys.argv[1:]
MODE = args[0]
opt = lambda k, default=None: (args[args.index(k) + 1] if k in args else default)
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres"))
rd = lambda p: open(p, encoding="utf-8").read()
UTC = dt.timezone.utc
PARTS = (("pairs1h-v21", "mc.pairs1h_v21"), ("gold1h-v21", "mc.gold1h_v21"), ("stocks-v22", "mc.stocks_v22"))
TEXT = {p: rd(f"{TOP}/{p}.min.sql") for p, _ in PARTS}
SELF = {p: (hashlib.md5(rd(f"{TOP}/{p}.fn.sql").encode()).hexdigest(), len(rd(f"{TOP}/{p}.fn.sql")), "function " + f) for p, f in PARTS}
SELF_M = (hashlib.md5(rd(f"{TOP}/morning-v23.fn.sql").encode()).hexdigest(), len(rd(f"{TOP}/morning-v23.fn.sql")))
V10, V16 = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10", "macdx_12_26_9_w600_1h_fade100of120_in_v16"
SIX = {"USD/JPY", "EUR/JPY", "AUD/JPY", "EUR/USD", "AUD/USD", "XAU/USD"}
D = ("select pair, interval, rule, count(*) as mail_rows, count(*) filter (where status = 'sent') as sent_rows from public.signal_alerts where kind = 'signal' and (rule like 'macdx%' or "
     "rule like 'stockmacd%') and bar_time >= to_timestamp(START_MS / 1000.0) and bar_time < to_timestamp(END_MS / 1000.0) group by pair, interval, rule order by pair, interval, rule")
assert D in rd(f"{TOP}/routine/prompt-v22.txt"), "prompt-v22's query (d)"
start = lambda key: int(dt.datetime.strptime(key, "%Y%m%d").replace(tzinfo=UTC).timestamp() * 1000) - 10800000
fails, passes = [], 0


def check(name, ok, detail=""):
    global passes
    print(("pass " if ok else "FAIL ") + name + (": " + detail if detail else ""))
    if ok:
        passes += 1
    else:
        fails.append(name)


def psql(db, sql, *extra, ok=True):
    r = subprocess.run(BASE + ["-d", db, "-q", "-v", "ON_ERROR_STOP=1", *extra], input=sql, capture_output=True, text=True)
    if ok and r.returncode:
        sys.exit("psql failed: " + r.stderr[:2000])
    return r


def rows(db, sql, *extra):
    return [ln.split("\x1f") for ln in psql(db, sql, "-At", "-F", "\x1f", *extra).stdout.strip("\n").split("\n") if ln]


def norm(rt, data):
    j = json.loads(data)
    if rt == "RUN":
        for k in ("sql_md5", "sql_chars", "via", "elapsed_s", "db_now_utc"):
            j.pop(k, None)
    return json.dumps(j)  # the fields in their order


def statement(db, part, s):
    return [(r[0], r[1], r[2], r[3], r[4], norm(r[0], r[5])) for r in rows(db, TEXT[part].replace("{{START_MS}}", str(s)).replace("{{END_MS}}", str(s + 86400000)))]


CALL = "select key, part, n, row_type, instrument, bar_open_utc, side, verdict, data from mc.morning({})"


def compare(db, key, tell=print):
    """the differences of mc.morning(key) from the statements"""
    s = start(key)
    got = rows(db, CALL.format(f"'{key}'"))
    bad = []
    first, last = got[0], got[-1]
    mj, ej = json.loads(first[8]), json.loads(last[8])
    if first[3] != "MORNING" or (mj["sql_md5"], mj["sql_chars"]) != SELF_M or mj["keys"] != key or mj["version"] != "v23":
        bad.append(("MORNING", first))
    if last[3] != "END" or last[7] != "complete" or ej["errors"] != 0 or ej["rows_before"] != len(got) - 1:
        bad.append(("END", last, len(got) - 1))
    mid = got[1:-1]
    order = [r[1] for r in mid]
    if order != sorted(order, key=lambda p: ("pairs1h-v21", "gold1h-v21", "stocks-v22", "mails").index(p)) or any(r[0] != key for r in mid):
        bad.append(("order or key", order))
    n = 0
    for part, _ in PARTS:
        a = statement(db, part, s)
        mine = [r for r in mid if r[1] == part]
        b = [(r[3], r[4], r[5], r[6], r[7], norm(r[3], r[8])) for r in mine]
        n += len(a)
        if a != b:
            bad.append((part, [x for x in a if x not in b][:1], [x for x in b if x not in a][:1]))
        if [r[2] for r in mine] != [str(i + 1) for i in range(len(mine))]:
            bad.append((part, "n"))
        run = json.loads(mine[0][8]) if mine and mine[0][3] == "RUN" else {}
        if (run.get("sql_md5"), run.get("sql_chars"), run.get("via")) != SELF[part]:
            bad.append((part, "RUN", run))
    d = rows(db, D.replace("START_MS", str(s)).replace("END_MS", str(s + 86400000)))
    m = [(r[4], json.loads(r[8]), r[7]) for r in mid if r[1] == "mails"]
    if [[x[0], x[1]["interval"], x[1]["rule"], str(x[1]["mail_rows"]), str(x[1]["sent_rows"])] for x in m] != d:
        bad.append(("mails", d[:2], m[:2]))
    if any(v != ("in_check" if r[1] == "1h" and (r[2] == V10 or (r[2] == V16 and r[0] in SIX)) else "outside") for r, (_, _, v) in zip(d, m)):
        bad.append(("mails", "in_check"))
    return bad, n + len(d), sum(1 for x in m if x[2] == "outside"), sum(1 for r in mid if r[3] == "LINE")


if MODE == "rows":
    rnd = random.Random(int(opt("--seed", "7")))
    iso = lambda x: dt.datetime.fromtimestamp(x / 1000, UTC).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    out = ["insert into public.signal_alert_subscriptions (who, pair, interval, rule) values " + ", ".join(
        f"('{w}', '{p}', '15min', 'stockmacd')" for p in ("7203.T", "6758.T", "AMZN", "META", "TSLA") for w in (("u1", "u2") if p in ("7203.T", "META") else ("u1",))) + ";"]
    day = dt.date(2026, 12, 21)
    while day <= dt.date(2027, 2, 27):
        s = start(day.strftime("%Y%m%d"))
        for p in ("7203.T", "6758.T", "9432.T", "AMZN", "META", "TSLA"):
            if day.weekday() < 5 and rnd.random() < 0.6:
                grid = 0 if p.endswith(".T") else 1800000
                for h in rnd.sample(range(3, 10) if p.endswith(".T") else range(17, 24), rnd.choice((1, 1, 2, 3))):
                    side = rnd.choice(("SELL", "BUY"))
                    for i in range(rnd.choice((1, 1, 1, 2, 4))):
                        bt = s + h * 3600000 + grid + (0 if rnd.random() < 0.7 else rnd.randrange(1, 3599) * 1000)
                        c = bt + rnd.randrange(0, 7200000)
                        st = rnd.choice(("sent", "sent", "sent", "sent", "failed", "pending"))
                        rule = V10 if rnd.random() < 0.9 else V10.replace("_v10", "_v9")
                        out.append("insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at, who) values ('signal', "
                                   f"'{p}', '{'1h' if rnd.random() < 0.95 else '15min'}', '{iso(bt)}', '{iso(c)}', '{side if rnd.random() < 0.95 else 'BUY'}', {rnd.choice(('100.5', '101', 'null'))}, "
                                   f"'{rule}', '{st}', " + (f"'{iso(c + rnd.randrange(500, 9000))}'" if st == "sent" else "null") + f", '{rnd.choice(('u1', 'u2'))}');")
        # rows of other rule ids and charts: "outside"
        for p, iv, rule in (("XAU/USD", "30min", "macdx_12_26_9_w600_30min_fade100of120_in_v15"), ("EUR/USD", "1h", "macdx_12_26_9_w600_1h_fade100of120_in_v15"),
                            ("GBP/USD", "1h", V16), ("USD/JPY", "5min", V16)):
            if rnd.random() < 0.1:
                bt = s + rnd.randrange(0, 86400000)
                out.append("insert into public.signal_alerts (kind, pair, interval, bar_time, closed_at, side, entry, rule, status, sent_at) values ('signal', "
                           f"'{p}', '{iv}', '{iso(bt)}', '{iso(bt + 60000)}', 'SELL', 1.5, '{rule}', 'sent', '{iso(bt + 62000)}');")
        day += dt.timedelta(days=1)
    print("\n".join(out))
    sys.exit(0)

if MODE == "cmp":
    db = opt("--db")
    day, last = (dt.datetime.strptime(opt(k, v), "%Y%m%d").date() for k, v in (("--from", "20261222"), ("--to", "20270227")))
    t0, keys, nrows, out, lines = time.time(), 0, 0, 0, 0
    while day <= last:
        if day.weekday() < 6:
            bad, n, o, ln = compare(db, day.strftime("%Y%m%d"))
            keys, nrows, out, lines = keys + 1, nrows + n, out + o, lines + ln
            for b in bad:
                print("DIFFERENT", day, str(b)[:900])
                fails.append(str(day))
        day += dt.timedelta(days=1)
    print(f"cmp {db} {opt('--from', '20261222')} to {opt('--to', '20270227')}: {keys} keys, {nrows} rows ({lines} LINEs, {out} mails of other ids), {len(fails)} differences, {time.time() - t0:.0f} s")
    sys.exit(1 if fails or not lines else 0)

assert MODE == "scen", MODE
db, scratch = opt("--db"), opt("--scratch")
sig = lambda rs: [(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], norm(r[3], r[8]) if r[3] in ("RUN", "SUMMARY", "LINE", "MAILS") else "") for r in rs]
one = lambda *k: rows(db, CALL.format(", ".join("null" if x is None else f"'{x}'" for x in k)))
types = lambda rs: [(r[1], r[3]) for r in rs]

a, b = one("20261228"), one("20261225")
two = one("20261228", "20261225")
check("two keys in one call: the first key's rows, then the second's", sig(two)[1:-1] == sig(a)[1:-1] + sig(b)[1:-1] and two[-1][7] == "complete" and json.loads(two[-1][8])["rows_before"] == len(two) - 1,
      f"{len(a)} + {len(b)} rows, {len(two)} together")
for k in ("20261221", "2026122", "20261332", "20270230", "20270100", "20270000", "abc", "", None):
    r = one(k, "20261223")
    check(f"key {k!r} is refused, the next key answered", r[1][3] == "REFUSED" and r[1][7] == "REFUSED" and r[-1][7] == "errors" and json.loads(r[-1][8])["errors"] == 1
          and sig(r)[2:-1] == sig(one("20261223"))[1:-1], str(r[1][:4]))


def broken(ddl, key="20261228"):
    return rows(db, f"begin;\n{ddl};\n{CALL.format(repr(key))};\nrollback;\n")


good = {p: [x for x in sig(a) if x[1] == p] for p in ("pairs1h-v21", "gold1h-v21", "stocks-v22", "mails")}
for name, ddl, bad in (("a table only gold reads is gone", "alter table public.twelve_data_usage rename to gone", {"gold1h-v21"}),
                       ("the pairs' files are gone", "alter table public.gmo_kline_files rename to gone", {"pairs1h-v21"}),
                       ("the subscriptions are gone", "alter table public.signal_alert_subscriptions rename to gone", {"pairs1h-v21", "gold1h-v21", "stocks-v22"}),
                       ("a function is gone", "drop function mc.stocks_v22(bigint, bigint)", {"stocks-v22"})):
    r = broken(ddl)
    err = {x[1] for x in r if x[3] == "ERROR"}
    rest = all([x for x in sig(r) if x[1] == p] == good[p] for p in good if p not in bad)
    check(f"{name}: ERROR rows of {sorted(bad)} and nothing else changed", err == bad and rest and r[-1][7] == "errors" and json.loads(r[-1][8])["errors"] == len(bad)
          and json.loads(r[-1][8])["rows_before"] == len(r) - 1, str([(x[1], json.loads(x[8])["sqlstate"]) for x in r if x[3] == "ERROR"]))
r = rows(db, f"begin read only;\n{CALL.format(repr('20261228'))};\ncommit;\n")
check("a read-only transaction: the same answer", sig(r)[:-1] == sig(a)[:-1] and r[-1][7] == "complete")
for role in ("anon", "authenticated", "service_role"):
    e = psql(db, f"set role {role};\n{CALL.format(repr('20261228'))};\n", ok=False).stderr
    check(f"{role} may not use it", "permission denied for schema mc" in e, e.strip().split("\n")[0][:60])
q = rows(db, "select p.oid::regprocedure, p.provolatile, p.prosecdef, p.proconfig, p.proacl, l.lanname from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang where n.nspname = 'mc' order by 1")
check("four functions: stable, the caller's rights, search_path empty, the owner's only", len(q) == 4 and all(x[1:5] == ["s", "f", '{"search_path=\\"\\""}', "{postgres=X/postgres}"] for x in q), str([x[0] for x in q]))
w = psql(db, "select mc.morning('20261228'); explain (verbose) select * from mc.pairs1h_v21(1, 2)", ok=False)
check("no error on a second look", w.returncode == 0, w.stderr[:100])

# the migrations: with a character changed they stop and leave everything as it was
FILES = sorted(f for f in os.listdir(MIG) if "_morning_check_v23_" in f)
state = lambda: rows(scratch, "select coalesce(string_agg(p.proname || ' ' || md5(p.prosrc), ' ' order by p.proname), 'none') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'mc'")[0][0]
apply = lambda text: psql(scratch, text, "-1", ok=False).stderr
check("three migrations", len(FILES) == 3, str(FILES))
before = state()
check("a fresh database: no function", before == "none", before)
for f, x, y in ((FILES[0], ">= 480 then greatest", ">= 481 then greatest"), (FILES[1], "g.tw_raw_top and not x.p_top as t", "g.tw_raw_top and not x.p_bot as t"),
                (FILES[2], "(z.bt - 1800000)", "(z.bt - 180000)"), (FILES[2], "k >= '20261222'", "k >= '20261221'")):
    t = rd(f"{MIG}/{f}")
    assert t.count(x) == 1, (f, x)
    e = apply(t.replace(x, y))
    check(f"{f} with {y!r}: stopped, nothing created", "differs from the repository" in e and state() == before, e.strip().split("\n")[-1 if "ERROR" not in e else 0][-150:])
for f in FILES:
    e = apply(rd(f"{MIG}/{f}"))
    check(f"{f}: in", "ERROR" not in e, e.strip()[:80])
after = state()
e = apply(rd(f"{MIG}/{FILES[0]}").replace(">= 480 then greatest", ">= 481 then greatest"))
check("over the right function, a changed file: stopped, the right one stays", "differs from the repository" in e and state() == after)
e = apply(rd(f"{MIG}/{FILES[0]}"))
check("the same file again: the same functions", "ERROR" not in e and state() == after)

# `cmp` sees a changed function (the check's own teeth): each change of a function in the database must give differences somewhere in the keys tried
for name, fn, x, y in (("the pairs' pane 30 bars long", "mc.pairs1h_v21(bigint,bigint)", "when r.t + 1 >= 480 then greatest", "when r.t + 1 >= 570 then greatest"),
                       ("gold's ticks not read", "mc.gold1h_v21(bigint,bigint)", "from grun g cross join syms y", "from grun g cross join syms y where false"),
                       ("New York's bars on the hour", "mc.stocks_v22(bigint,bigint)", "(z.bt - 1800000) % 3600000", "z.bt % 3600000")):
    # on a copy of the data's database, dropped after
    text = psql(db, "select pg_get_functiondef('%s'::regprocedure)" % fn, "-At").stdout
    assert text.count(x) == 1, (name, text.count(x))
    copy = db + "t"
    psql("postgres", f"drop database if exists {copy}")
    psql("postgres", f"create database {copy} template {db}")
    psql(copy, text.replace(x, y))
    diff, tried = 0, 0
    for k in ("20261222", "20261223", "20261224", "20261228", "20261229", "20261230", "20261231", "20270104", "20270105", "20270106", "20270107", "20270108"):
        tried += 1
        bad = [z for z in compare(copy, k)[0] if len(z) == 3 and z[1] != "RUN"]
        diff += bool(bad)
        if diff:
            break
    psql("postgres", f"drop database {copy}")
    check(f"teeth: {name}", diff > 0, f"seen after {tried} keys")
print(f"fn23.py scen: {passes} passed, {len(fails)} failed")
sys.exit(1 if fails else 0)
