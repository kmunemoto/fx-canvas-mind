#!/usr/bin/env python3
"""The Routine's prompt v23 (README.md v23): src/prompt-v23.part with the functions' md5 and lengths and step 5's queries put in.
usage: python3 -I mkprompt23.py [OUT]        (default ../routine/prompt-v23.txt)
The queries of the run records are prompt-v22's, taken from routine/prompt-v22.txt line by line (IV, the chart, is '1h' here: every pair and gold are on it).
"""
import hashlib
import sys

out = sys.argv[1] if len(sys.argv) > 1 else "../routine/prompt-v23.txt"
rd = lambda p: open(p, encoding="utf-8").read()
v22 = rd("../routine/prompt-v22.txt").split("\n")
t = rd("prompt-v23.part")


def line(*must):
    q = [ln for ln in v22 if ln.startswith("with r as materialized (") and all(m in ln for m in must)]
    assert len(q) == 1, (must, len(q))
    return q[0]


after = line("(e->'fade')::text", "IV")
assert after.count(" = IV ") == 1
row = lambda name, fn, part: f"　{part}: {name} {hashlib.md5(rd(f'../{fn}.fn.sql').encode()).hexdigest()} {len(rd(f'../{fn}.fn.sql'))}字"
table = "\n".join(["　（名前・md5・字数。リポジトリの scripts/morning-check/ の .fn.sql と同じもの）",
                   row("sql pairs1h.sql v21・via function mc.pairs1h_v21", "pairs1h-v21", "pairs1h-v21"),
                   row("sql gold1h.sql v21・via function mc.gold1h_v21", "gold1h-v21", "gold1h-v21"),
                   row("sql stocks.sql v22・via function mc.stocks_v22", "stocks-v22", "stocks-v22"),
                   row("mc.morning", "morning-v23", "MORNING")])
log = ("select log_attributes['version'] as version, log_attributes['response.status_code'] as status, count(*) as n, count(distinct toStartOfMinute(timestamp)) as minutes, "
       "min(timestamp) as first, max(timestamp) as last from logs where source = 'function_edge_logs' and log_attributes['request.pathname'] = '/functions/v1/signal-alerts' "
       "group by version, status order by version, status")
for k, v in (("TABLE", table), ("Q_AFTER", after.replace(" = IV ", " = '1h' ")), ("Q_INBAR", line("first_judged_utc")), ("Q_STOCK", line("order by r.created desc limit 20", "'SYM'")),
             ("Q_BAR", line("'BAR+00'")), ("Q_LOG", log)):
    assert t.count("{{" + k + "}}") == 1, k
    t = t.replace("{{" + k + "}}", v)
assert "{{" not in t and t.endswith("\n")
with open(out, "w", encoding="utf-8") as f:
    f.write(t)
print(f"{out.rsplit('/', 1)[-1]}: {len(t)} chars md5 {hashlib.md5(t.encode()).hexdigest()}")
