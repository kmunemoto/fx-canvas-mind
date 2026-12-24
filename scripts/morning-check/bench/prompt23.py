#!/usr/bin/env python3
"""The Routine's prompt v23 (routine/prompt-v23.txt, README.md v23): what can be checked by a program.
  the file is what src/mkprompt23.py makes; the four md5 and lengths in it are the .fn.sql files'; step 1, taken out of the prompt and run, gives the days step 1 of
  prompt-v22 gives and one call of mc.morning with their keys (Tuesday: two), and refuses the keys before 20261222; step 5's queries are prompt-v22's (the chart '1h' put
  in) and run on made-up run records (--db NAME: made there, in a transaction that is rolled back).
usage: python3 -I prompt23.py [--db NAME]        (the database: MC_PSQL, default "psql -h 127.0.0.1 -p 54361 -U postgres"). Exit 1 on any FAIL.
"""
import datetime as dt
import hashlib
import os
import re
import shlex
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.join(HERE, "..")
args = sys.argv[1:]
DB = args[args.index("--db") + 1] if "--db" in args else None
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres"))
rd = lambda p: open(p, encoding="utf-8").read()
P, V22 = rd(f"{TOP}/routine/prompt-v23.txt"), rd(f"{TOP}/routine/prompt-v22.txt")
fails, passes = [], 0


def check(name, ok, detail=""):
    global passes
    print(("pass " if ok else "FAIL ") + name + (": " + detail if detail else ""))
    if ok:
        passes += 1
    else:
        fails.append(name)


with tempfile.TemporaryDirectory() as d:
    subprocess.run([sys.executable, "-I", "mkprompt23.py", f"{d}/p.txt"], cwd=f"{TOP}/src", check=True, capture_output=True)
    check("the file is what src/mkprompt23.py makes", rd(f"{d}/p.txt") == P, f"{len(P)} chars md5 {hashlib.md5(P.encode()).hexdigest()}")
for name in ("pairs1h-v21", "gold1h-v21", "stocks-v22", "morning-v23"):
    t = rd(f"{TOP}/{name}.fn.sql")
    check(f"{name}: its md5 and length", P.count(f"{hashlib.md5(t.encode()).hexdigest()} {len(t)}字") == 1)


def step1(text, day):
    block = text[text.index("\npython3 -I - <<'PY'\nimport datetime as dt, sys") + 1:]
    block = block[:block.index("\nPY\n")].split("\n", 1)[1]
    r = subprocess.run([sys.executable, "-I", "-", day], input=block, capture_output=True, text=True)
    return r.stdout.strip().split("\n") if r.returncode == 0 else [r.stderr]


call = re.compile(r"^送る文: (select \* from mc\.morning\(('\d{8}'(?:, '\d{8}')?)\))$")
day, bad, n, tue = dt.date(2026, 12, 23), [], 0, 0
while day <= dt.date(2027, 4, 3):
    a, b = step1(V22, day.isoformat()), step1(P, day.isoformat())
    keys = [ln.split("K=")[1][:8] for ln in a if " K=" in ln]
    if min(keys) < "20261222":
        ok = b[:len(keys) + 1] == a[:len(keys) + 1] and any("読めない日がある" in ln for ln in b) and not any(ln.startswith("送る文") for ln in b)
    else:
        m = [call.match(ln) for ln in b if ln.startswith("送る文")]
        ok = len(m) == 1 and m[0] and m[0].group(2) == ", ".join(f"'{k}'" for k in keys) and [ln for ln in b if not ln.startswith("送る文")] == a
    if not ok:
        bad.append((str(day), a, b))
    n, tue, day = n + 1, tue + (len(keys) == 2), day + dt.timedelta(days=1)
check("step 1: prompt-v22's days, and one call with their keys", not bad, f"{n} days ({tue} Tuesdays), {len(bad)} differ {bad[:1]}")
check("step 1 refuses key 20261221", any("読めない日がある" in ln for ln in step1(P, "2026-12-22")) and not any(ln.startswith("送る文") for ln in step1(P, "2026-12-22")))
check("step 1's examples in the prompt", all(x in P for x in ("\n出力の確かめ（形の例）: X=2026-12-25（金）なら 前日 " + step1(P, "2026-12-25")[1].split("前日 ")[1], step1(P, "2026-12-29")[3])))
qs = [ln for ln in P.split("\n") if ln.startswith("with r as materialized (")]
old = [ln for ln in V22.split("\n") if ln.startswith("with r as materialized (")]
check("step 5's queries are prompt-v22's", len(qs) == 4 == len(old) and [q for q in qs if q not in old] == [old[0].replace(" = IV ", " = '1h' ")], f"{len(qs)}")
check("no words of the day only prompt-v22 reads", not re.search(r"gold30-v20|pairs1h-v18|stocks-v20|eurjpy15|pairs4|min\.sql|IV を", P))
if DB:
    rec = ("begin;\ncreate schema if not exists net;\ncreate table net._http_response (created timestamptz, status_code int, content text);\n"
           "insert into net._http_response values ('2026-12-24 18:31+00', 200, '{\"mode\":\"indicators\",\"reads\":[{\"pair\":\"USD/JPY\",\"interval\":\"1h\",\"touch\":true,\"open\":\"2026-12-24 18:00:00\","
           "\"state\":\"hit\",\"entry\":\"SELL\",\"state_from\":\"memo\",\"signals\":[\"macdx:SELL\"]},{\"pair\":\"USD/JPY\",\"interval\":\"1h\",\"newest\":\"2026-12-24 17:00:00\",\"fade\":{\"fresh\":true},\"signals\":[]}]}'),"
           "('2026-12-24 15:31+00', 200, '{\"mode\":\"stocks\",\"reads\":[{\"pair\":\"AMZN\",\"forming\":\"2026-12-24 15:30:00\",\"market_time\":\"2026-12-24T15:30:41.000Z\",\"touch\":{\"high\":1,\"low\":1},\"signals\":[]}]}');\n")
    sub = lambda q: q.replace("'PAIR'", "'USD/JPY'").replace("'SYM'", "'AMZN'").replace("'BAR+00'", "'2026-12-24 15:30+00'")
    r = subprocess.run(BASE + ["-d", DB, "-q", "-At", "-F", " | ", "-v", "ON_ERROR_STOP=1"], input=rec + "".join(sub(q) + ";\n" for q in qs) + "rollback;\n", capture_output=True, text=True)
    got = r.stdout.strip().split("\n")
    check("step 5's queries run", r.returncode == 0 and len(got) == 4, str(got)[:300] + r.stderr[:200])
print(f"prompt23.py: {passes} passed, {len(fails)} failed")
sys.exit(1 if fails else 0)
