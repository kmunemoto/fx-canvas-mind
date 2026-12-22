#!/usr/bin/env python3
"""Step 5's two queries of the shares' run records (routine/prompt-v22.txt; README.md v22), taken out of the prompt as they are (SYM and BAR filled in) and run on made-up
records of net._http_response: one record a minute from 18:20 to 21:29 UTC on 2026-12-22 (what is left at 00:16 UTC: about 6 hours), two shares in each and one record of
another mode beside it, in two forms: as signal-alerts v55 with its fault (in the second minute of a bar the bar's open is the time of Yahoo's last price, told by that one
price, and the mail goes a second time) and as v56 (always the bar's open).
  q1  v21's query (for closed_at_outside_window) gives the share's newest 20 reads: on the records with the fault it shows no wrong open, though three are there, so it cannot
      be used for a bar mailed twice (why q2 was added: the review of 2026-12-22)
  q2  the query of the bar's first 20 minutes: on the records with the fault the 19:30 bar's wrong open, its one price and both mails' minutes; on v56's none; a bar whose
      records are gone: no row; a bar whose first records are gone (the query sent at 01:32 UTC): its first row is two minutes or more after the open, which the prompt
      tells apart from "no wrong open"; a bar that first trades 35 minutes after its open (a halt): the wrong open is not in the first 20 minutes, and is in the query
      with the 60 minutes the prompt says to write then
  both: one SELECT, no price in the answer, no word that writes or touches a person's data
usage: python3 -I records22.py [--db NAME]      (MC_PSQL as the other benches'; --db default mc22q; it makes the schema net there: a scratch database only). Exit 1 on any FAIL.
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
DB = args[args.index("--db") + 1] if "--db" in args else "mc22q"
BASE = shlex.split(os.environ.get("MC_PSQL", "psql -h 127.0.0.1 -p 54361 -U postgres")) + ["-d", DB, "-q", "-v", "ON_ERROR_STOP=1"]
UTC = dt.timezone.utc
lines = open(os.path.join(HERE, "..", "routine", "prompt-v22.txt"), encoding="utf-8").read().split("\n")
after = lambda head: lines[next(i for i, ln in enumerate(lines) if ln.startswith(head)) + 1]
Q1 = after("株（stocks-v22）の closed_at_outside_window の行は、次の形で見る")
Q2 = after("株（stocks-v22）の dup・bar_times_differ・bar_time_not_its_open の行（v56 が判定した足だけ）は、上の問い合わせではなく、")
PRICE = 123.45
bad = 0


def say(name, ok, detail=""):
    global bad
    bad += not ok
    print(("pass " if ok else "FAIL ") + name + (f": {detail}" if detail else ""))


def psql(sql):
    r = subprocess.run(BASE + ["-At", "-F", "|"], input=sql, capture_output=True, text=True)
    if r.returncode:
        sys.exit("psql failed: " + r.stderr[:1500])
    return [ln.split("|") for ln in r.stdout.strip().split("\n") if ln]


def records(fault, late=False):
    """one record a minute; the bars open at 18:30, 19:30 and 20:30 (the last one 30 minutes long); late: the 19:30 bar's first trade is at 20:05:12"""
    out, t = [], dt.datetime(2026, 12, 22, 18, 20, tzinfo=UTC)
    while t < dt.datetime(2026, 12, 22, 21, 30, tzinfo=UTC):
        bar = t.replace(minute=30) if t.minute >= 30 else t.replace(minute=30) - dt.timedelta(hours=1)
        live = t < dt.datetime(2026, 12, 22, 21, 0, tzinfo=UTC)
        since = (t - bar).total_seconds()
        last = bar + dt.timedelta(seconds=max(0, since - 18)) if since else bar
        alone = since <= 60  # the bar's own row not in Yahoo's answer yet: told by the last price alone
        first = last if alone and fault else bar
        if late and bar.hour == 19:
            trade = bar + dt.timedelta(seconds=2112)
            last = trade if t > trade else bar - dt.timedelta(seconds=5)
            alone, live = t <= trade + dt.timedelta(minutes=2), t > trade  # no trade in the bar yet: Yahoo's last price is the bar before's, nothing forms
            first = trade if alone and fault else bar
        hi = PRICE if alone else PRICE + 1
        reads = [{"pair": p, "bars": 600, "newest": "2026-12-22 17:30:00", "market_time": last.strftime("%Y-%m-%dT%H:%M:%S.000Z"),
                  "forming": first.strftime("%Y-%m-%d %H:%M:%S") if live else None, "signals": ["stockmacd:SELL"] if live else [],
                  "touch": {"entry": "SELL", "price": PRICE, "high": hi, "low": PRICE}} for p in ("AMZN", "META")]
        made = t + dt.timedelta(seconds=4)
        out.append((made, {"ok": True, "mode": "stocks", "version": "made-up", "reads": reads}))
        out.append((made, {"ok": True, "mode": "indicators", "version": "made-up", "reads": [{"pair": "AMZN", "forming": "2026-12-22 00:00:00"}]}))
        t += dt.timedelta(minutes=1)
    return out


def load(rows):
    enc = lambda j: json.dumps(j, separators=(",", ":")).replace("'", "''")
    psql("drop schema if exists net cascade; create schema net; create table net._http_response (id bigserial, status_code int, content text, created timestamptz);\n"
         + "insert into net._http_response (status_code, content, created) values " + ", ".join(f"(200, '{enc(j)}', '{t.isoformat()}')" for t, j in rows) + ";")


for nm, q in (("q1", Q1), ("q2", Q2)):
    w = re.search(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b", re.sub(r"'(?:[^']|'')*'", "''", q), re.I)
    say(f"{nm} is one SELECT with no word that writes or touches a person's data", q.startswith("with r as materialized (select ") and ";" not in q and not w, w.group(0) if w else "")
fill = lambda q, bar="": q.replace("'SYM'", "'AMZN'").replace("'BAR+00'", f"'{bar}+00'")
say("q2 has BAR at two places and SYM at one, q1 SYM at one", Q2.count("'BAR+00'") == 2 and Q2.count("'SYM'") == 1 and Q1.count("'SYM'") == 1 and "BAR" not in Q1)
odd = lambda rows: [r for r in rows if not r[2].endswith(":30:00")]
for fault in (True, False):
    load(records(fault))
    word = "with v55's fault" if fault else "as v56"
    there = psql("select count(*) from net._http_response r, jsonb_array_elements(r.content::jsonb->'reads') e where r.content like '%\"mode\":\"stocks\"%' and e->>'pair' = 'AMZN' and e->>'forming' not like '%:30:00'")[0][0]
    a = psql(fill(Q1))
    say(f"q1 on the records {word}: the newest 20 reads, no wrong open among them", len(a) == 20 and a[0][0] == "12-22 20:59:04" and a[-1][0] == "12-22 20:40:04" and not odd(a), f"{a[-1][0]} to {a[0][0]}; wrong opens in the table: {there}")
    b = psql(fill(Q2, "2026-12-22 19:30"))
    want = [["12-22 19:31:04", "2026-12-22T19:30:42.000Z", "2026-12-22 19:30:42", "t", '["stockmacd:SELL"]']] if fault else []
    say(f"q2 on the records {word}: the bar's first 20 minutes, {'its wrong open' if fault else 'no wrong open'}", len(b) == 20 and b[0][0] == "12-22 19:30:04" and b[-1][0] == "12-22 19:49:04" and odd(b) == want
        and [r[3] for r in b[:3]] == ["t", "t", "f"], f"{b[0][0]} to {b[-1][0]}; wrong opens: {odd(b)}")
    say(f"no price in the answers {word}", not any(str(PRICE) in x or str(PRICE + 1) in x for r in a + b for x in r))
    say(f"q2 on a bar whose records are gone ({word})", psql(fill(Q2, "2026-12-22 14:30")) == [])
    psql("delete from net._http_response where created < '2026-12-22 19:32:00+00'")
    c = psql(fill(Q2, "2026-12-22 19:30"))
    say(f"q2 on a bar whose first records are gone ({word}): its first row two minutes or more after the open", bool(c) and c[0][0] == "12-22 19:32:04" and not odd(c), f"{len(c)} rows from {c[0][0]}")
load(records(True, late=True))
wide = Q2.replace("'20 minutes'", "'60 minutes'")
assert wide != Q2 and wide.endswith(" limit 20")
wide = wide[: -len("20")] + "60"
a, b = psql(fill(Q2, "2026-12-22 19:30")), psql(fill(wide, "2026-12-22 19:30"))
say("q2 on a bar first traded 35 minutes after its open: nothing in the first 20 minutes, its wrong open in the hour", a == [] and len(odd(b)) == 2 and {r[2] for r in odd(b)} == {"2026-12-22 20:05:12"},
    f"{len(a)} rows; {len(b)} rows, wrong opens {[(r[0], r[2]) for r in odd(b)]}")
psql("drop schema net cascade")
print("records22: " + ("all passed" if not bad else f"{bad} FAILED"))
sys.exit(1 if bad else 0)
