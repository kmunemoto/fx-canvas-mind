#!/usr/bin/env python3
"""The structure checks of the four v20 statements (README.md v20), with no database, as structure19.py's: the .min.sql ASCII only, every code line of the .sql
ASCII; `strip(X.sql) == X.min.sql`; `{{START_MS}}` and `{{END_MS}}` once each and no other marker; outside quoted strings no `;` and none of the words insert /
update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge; the Routine's own check of step 2 (1) of
routine/prompt-v20.txt (the same words with into, user_id, event_id, email, vault, cron, auth, pg_, lo_, dblink, http, net.; starts with "with", ends with a
newline); the lines that differ from the statement each was made from (difflib on the .min.sql files: only the lines mk20.py changes or adds); and the texts
mk20.py writes, each counted (the constants, the end of the judgeable bars, the reason after_end and its comparison, the other rows, the RUN names, the switch of
the shares by created_at).

usage: python3 -I structure20.py [DIR]      (DIR: the folder of the statements, default ..)
Exit 1 on any problem.
"""
import difflib
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..")
WORDS = "insert update delete drop create alter truncate grant revoke copy call set do execute merge".split()
ID1H, ID15, ID30 = (f"macdx_12_26_9_w600_{c}_fade100of120_in_v15" for c in ("1h", "15min", "30min"))
S1H = "stockmacd_12_26_9_w600_1h_fade100of120_in_v9"
G1H_LIVE, G1H_END, G15_LIVE, G15_END, G30_LIVE, STOCK_SW = "1796652000000", "1796994000000", "1796895000000", "1796959800000", "1796994000000", "1796961000000"
END_TEXT = lambda st: [
    (re.escape(f"where not ((c.cdw = 5 and c.chh >= 21) or c.cdw = 6 or (c.cdw = 0 and c.chh < 22)) and h + {st} <= (select max(chart_end_ms) from syms)"), 1),
    (re.escape("select j.*, y.symbol, y.ord, y.live_ms, y.chart_end_ms, y.d, coalesce(sb.n, 0) as subs,"), 1),
    (re.escape(f"case when j2.ot < j2.live_ms then 'before_go_live' end, case when j2.ot + {st} > j2.chart_end_ms then 'after_end' end,"), 1),
    (re.escape("count(v.pair) filter (where v.verdict = 'not_mailable' and v.reasons like '%after_end%') as nm_end,"), 1),
    (re.escape("case when c.nm_end > 0 then 'after_end:' || c.nm_end end,"), 1),
    (re.escape("'chart_end_utc', (select to_char(to_timestamp(max(chart_end_ms) / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI') from syms),"), 1),
    (r"chart_end_ms", 5),
]
SPEC = {
    "gold1h-v20": ("gold1h-v17", 9, 0, [
        (re.escape(f"1 as ord, {G1H_LIVE}::bigint as live_ms, 2 as d, {G1H_END}::bigint as chart_end_ms),"), 1),
        (re.escape(f"and not (a.interval = '1h' and a.rule = '{ID1H}') and not (a.interval = '30min' and a.rule = '{ID30}')"), 1),
        (r"'gold1h\.sql v20'", 1), (r"'gold1h\.sql v17'", 0), (r"'15min'", 0), (r"(?<![0-9])0\.96(?![0-9])", 0), (r"(?<![0-9.])1::float8", 8),
    ] + END_TEXT(3600000)),
    "gold15-v20": ("gold15-v19", 8, 0, [
        (re.escape(f"1 as ord, {G15_LIVE}::bigint as live_ms, 2 as d, {G15_LIVE}::bigint as end_1h_ms, {G15_END}::bigint as chart_end_ms),"), 1),
        (re.escape(f"not (a.interval = '15min' and a.rule = '{ID15}') and not (a.interval = '1h' and a.rule = '{ID1H}')"), 1),
        (re.escape(f"a.interval = '1h' and a.rule like 'macdx%' and a.rule <> '{ID1H}'"), 1),
        (r"'gold15\.sql v20'", 1), (r"'gold15\.sql v19'", 0), (r"'30min'", 0), (r"(?<![0-9])0\.96(?![0-9])", 0), (r"(?<![0-9.])1::float8", 8),
    ] + END_TEXT(900000)),
    "gold30-v20": ("gold30-v15", 3, 0, [
        (re.escape(f"1 as ord, {G30_LIVE}::bigint as live_ms, 2 as d, {G1H_END}::bigint as end_1h_ms),"), 1),
        (re.escape(f"not (a.interval = '30min' and a.rule = '{ID30}') and not (a.interval = '1h' and a.rule = '{ID1H}')"), 1),
        (r"a\.interval = '1h' and a\.rule like 'macdx%'\n", 1),
        (re.escape("case when j2.ot < j2.live_ms then 'before_go_live' end,") + "\n", 1),
        (r"'gold30\.sql v20'", 1), (r"'gold30\.sql v15'", 0), (r"1796203800000|1796205600000", 0), (r"chart_end_ms|'after_end'", 0), (r"(?<![0-9.])1::float8", 8),
    ]),
    "stocks-v20": ("stocks-v16", 5, 1, [
        (re.escape(f"\nsw as (select {STOCK_SW}::bigint as sw_ms),\n"), 1),
        (re.escape("cross join lateral (select a.created_at >= to_timestamp((select sw_ms from sw) / 1000.0) as after_sw) n, pp"), 1),
        (re.escape(f"case when n.after_sw then '1h' else coalesce(c.chart, '15min') end as chart, case when n.after_sw then '{S1H}' else "), 1),
        (re.escape("case when n.after_sw then 3600 else coalesce(c.max_len, 900) end as max_len"), 1),
        (re.escape("coalesce((select string_agg(distinct r.chart, ',' order by r.chart) from sr r where r.pair = q.pair), case when (select sw_ms from sw) < (select end_ms from pp) then '1h' else coalesce(c.chart, '15min') end) as chart"), 1),
        (re.escape("'switch_utc', (select to_char(to_timestamp(sw_ms / 1000.0) at time zone 'UTC', 'YYYY-MM-DD HH24:MI:SS') from sw), 'chart_after_switch', '1h',"), 1),
        (r"\('[0-9A-Z.]+', '(1h|30min|5min)', 'stockmacd_12_26_9_w600_\1_fade100of120_in_v9', (3600|1800|600)\)", 12),
        (r"created_at", 1), (r"closed_at - a\.bar_time", 1), (r"'stocks\.sql v20'", 1), (r"'stocks\.sql v16'", 0),
    ]),
}


def strip(t):
    return "\n".join(s for s in (ln.strip() for ln in t.split("\n")) if s and not s.startswith("--")) + "\n"


probs_all = 0
for name, (src, n_changed, n_added, pats) in SPEC.items():
    a = open(os.path.join(D, f"{name}.sql"), encoding="utf-8").read()
    m = open(os.path.join(D, f"{name}.min.sql"), encoding="utf-8").read()
    old = open(os.path.join(D, f"{src}.min.sql"), encoding="utf-8").read()
    probs = []
    if not m.isascii():
        probs.append(".min.sql not ASCII")
    if not all(ln.isascii() for ln in a.split("\n") if ln.strip() and not ln.strip().startswith("--")):
        probs.append(".sql code line not ASCII")
    for nm, t in ((".sql", a), (".min.sql", m)):
        markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", t))
        if markers != ["{{END_MS}}", "{{START_MS}}"]:
            probs.append(f"{nm} markers {markers}")
    if strip(a) != m:
        probs.append("strip(.sql) != .min.sql")
    u = re.sub(r"'(?:[^']|'')*'", "''", m)
    if ";" in u:
        probs.append("; outside quoted strings")
    words = [w for w in WORDS if re.search(r"\b" + w + r"\b", u, re.I)]
    if words:
        probs.append(f"words {words} outside quoted strings")
    t = m.replace("{{START_MS}}", "1796936400000").replace("{{END_MS}}", "1797022800000")
    q = re.sub(r"'(?:[^']|'')*'", "''", t)
    w = re.search(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b|\b(pg_|lo_|dblink|http|net\.)", q, re.I)
    if not (t.startswith("with") and t.endswith("\n") and "{{" not in t and ";" not in q and not w):
        probs.append(f"the Routine's check would refuse it: {w.group(0) if w else 'form'}")
    # the lines that differ from the statement it was made from
    ch = ad = de = 0
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(a=old.split("\n"), b=m.split("\n"), autojunk=False).get_opcodes():
        if op == "replace":
            ch += max(i2 - i1, j2 - j1)
            if i2 - i1 != j2 - j1:
                probs.append(f"a replace of {i2 - i1} lines by {j2 - j1}")
        elif op == "insert":
            ad += j2 - j1
        elif op == "delete":
            de += i2 - i1
    if (ch, ad, de) != (n_changed, n_added, 0):
        probs.append(f"against {src}.min.sql: {ch} lines changed, {ad} added, {de} deleted (want {n_changed}, {n_added}, 0)")
    for pat, n in pats:
        k = len(re.findall(pat, m))
        if k != n:
            probs.append(f"{pat[:90]} x{k} (want {n})")
    print(f"{name}: {len(m):,} chars (.min.sql), {len(a):,} (.sql); against {src}: {ch} lines changed, {ad} added: " + ("ok" if not probs else "; ".join(probs)))
    probs_all += len(probs)
print(f"problems {probs_all}")
sys.exit(1 if probs_all else 0)
