#!/usr/bin/env python3
"""Bench data for morning-check v20 (README.md v20): a gold data folder (gen_gold.py / gen_gold19.py / gen_gold12.py, then sim11.ts or sim12.ts) made into the
day a chart of gold stopped, as production saw it on 2026-12-11 (v53 stopped gold's 15-minute chart, v54 its 1-hour chart). The simulations play the function
as it is today on every bar; this says what production did not do after the stop, without touching the simulations or the checkers:

  end   python3 -I mkend20.py end SRC OUT --step MS --end MS [--cut MS]
        END is the close of the last bar production judged on the chart. Rows of signal_alerts whose bar closed after END are dropped from rows.sql (no
        version judged those bars); every expected entry on a bar that closes after END becomes not_mailable with the reason after_end added to its reasons
        (expect.json), which is what gold1h-v20 / gold15-v20 must answer. With --cut, the stored row is the row as read at CUT (the read that stored it last:
        the bars opened before CUT, the last of them forming) and expected entries on bars not closed by CUT are dropped (the statement cannot see them).
        Writes OUT/rows.sql, OUT/expect.json, OUT/gold.sql (SRC's, with the row cut if asked), OUT/row.sql (the row's insert alone, to replace it in a
        database that holds other rows), OUT/bars.json (SRC's).
  addbar  python3 -I mkend20.py addbar DIR --step MS --open MS
        Before the simulation: one flat bar opened at OPEN (open, high, low and close all the next bar's open, a price of the data itself) put into
        DIR/bars.json and DIR/gold.sql's row. The bench's Sunday bars start at 22:00 UTC; a bar opened 21:30 (30-minute chart) closes at 22:00, which the
        statements count as judgeable, so a Monday key reads CHECK judgeable_hours_without_a_bar=1 on the bench (README v15.3, v19.3). This lets one Monday
        key read as production's would when the bar is there.
No price is written by this script: every price comes from the folder's own data.
"""
import json
import os
import re
import shutil
import sys
import datetime as dt

UTC = dt.timezone.utc
ROW = re.compile(r"^insert into public\.live_chart_fallback \(pair, interval, bars, source, fetched_at\) values \('XAU/USD', '([0-9a-z]+)', '(.*)'::jsonb, 'twelvedata', '([^']+)'\);$")
SIG = re.compile(r"^insert into public\.signal_alerts \(kind, pair, interval, bar_time, closed_at, .*? values \('signal', '[^']+', '[^']+', '([^']+)', '([^']+)', ")
args = sys.argv[1:]
opt = lambda k: int(args[args.index(k) + 1]) if k in args else None
ms_of = lambda s: int(dt.datetime.fromisoformat(s.replace("Z", "+00:00")).timestamp() * 1000)
dt_ms = lambda s: int(dt.datetime.strptime(s, "%Y-%m-%d %H:%M:%S").replace(tzinfo=UTC).timestamp() * 1000)
iso = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def row_line(lines):
    hits = [i for i, ln in enumerate(lines) if ROW.match(ln)]
    if len(hits) != 1:
        sys.exit(f"mkend20: {len(hits)} rows of live_chart_fallback in gold.sql, want 1")
    return hits[0]


mode = args[0]
STEP = opt("--step")
if not STEP:
    sys.exit("mkend20: --step MS is required")
if mode == "addbar":
    d = args[1]
    OPEN = opt("--open")
    src = json.load(open(f"{d}/bars.json"))
    (key,) = src.keys()
    bars = src[key]["bars"]
    if any(b[0] == OPEN for b in bars):
        sys.exit(f"mkend20 addbar: a bar opened at {OPEN} is there already")
    nxt = [b for b in bars if b[0] > OPEN]
    if not nxt or nxt[0][0] != OPEN + STEP:
        sys.exit("mkend20 addbar: the bar after OPEN is not OPEN + STEP")
    o = nxt[0][1]
    bars.append([OPEN, o, o, o, o])
    bars.sort(key=lambda b: b[0])
    json.dump(src, open(f"{d}/bars.json", "w"))
    lines = open(f"{d}/gold.sql", encoding="utf-8").read().split("\n")
    i = row_line(lines)
    m = ROW.match(lines[i])
    row = json.loads(m.group(2))
    stamp = dt.datetime.fromtimestamp(OPEN / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S")
    row.append({"datetime": stamp, "open": o, "high": o, "low": o, "close": o})
    row.sort(key=lambda x: x["datetime"])
    lines[i] = (f"insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '{m.group(1)}', '"
                + json.dumps(row, separators=(",", ":")) + f"'::jsonb, 'twelvedata', '{m.group(3)}');")
    open(f"{d}/gold.sql", "w", encoding="utf-8").write("\n".join(lines))
    print(f"addbar: a flat bar opened {stamp} UTC put into {d} ({len(bars)} bars)")
    sys.exit(0)
if mode != "end":
    sys.exit(f"mkend20: mode {mode!r}, not end or addbar")
src, out = args[1], args[2]
END = opt("--end")
CUT = opt("--cut")
if END is None or END % STEP:
    sys.exit("mkend20 end: --end MS on the chart's grid is required")
if CUT is not None and CUT < END:
    sys.exit("mkend20 end: --cut before --end")
os.makedirs(out, exist_ok=True)
shutil.copy(f"{src}/bars.json", f"{out}/bars.json")
# the mail rows: none on a bar that closed after END (and, with --cut, none after CUT: none either, as CUT >= END)
kept, dropped = [], 0
for ln in open(f"{src}/rows.sql", encoding="utf-8").read().split("\n"):
    m = SIG.match(ln)
    if m and ms_of(m.group(2)) > END:
        if ms_of(m.group(2)) - ms_of(m.group(1)) != STEP:
            sys.exit(f"mkend20 end: a row whose closed_at is not its bar + STEP: {ln[:160]}")
        dropped += 1
        continue
    kept.append(ln)
open(f"{out}/rows.sql", "w", encoding="utf-8").write("\n".join(kept))
# the expected lines
x = json.load(open(f"{src}/expect.json"))
after, gone = 0, 0
y = []
for e in x:
    if CUT is not None and e["bar"] + STEP > CUT:
        gone += 1
        continue
    if e["bar"] + STEP > END:
        why = [w for w in e["why"].split(";") if w] + ["after_end"]
        e = dict(e, verdict="not_mailable", why=";".join(why))
        after += 1
    y.append(e)
json.dump(y, open(f"{out}/expect.json", "w"))
# the stored row
lines = open(f"{src}/gold.sql", encoding="utf-8").read().split("\n")
i = row_line(lines)
if CUT is not None:
    m = ROW.match(lines[i])
    row = [b for b in json.loads(m.group(2)) if dt_ms(b["datetime"]) < CUT]
    lines[i] = (f"insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '{m.group(1)}', '"
                + json.dumps(row, separators=(",", ":")) + f"'::jsonb, 'twelvedata', '{iso(CUT)}');")
open(f"{out}/gold.sql", "w", encoding="utf-8").write("\n".join(lines))
open(f"{out}/row.sql", "w", encoding="utf-8").write(lines[i] + "\n")
print(f"end {iso(END)}: mail rows dropped {dropped}; expected entries after the end {after} (not_mailable after_end)"
      + (f"; stored row as read {iso(CUT)}: {len(json.loads(ROW.match(lines[i]).group(2)))} bars, entries not seen dropped {gone}" if CUT is not None else ""))
