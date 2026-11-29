#!/usr/bin/env python3
"""The structure checks of the morning check v13's statements (README.md v13.4), with no database: for pairs-v13 and stocks-v13, both files ASCII only; `strip(X.sql) ==
X.min.sql` (what src/assemble.py --strip does); `{{START_MS}}` and `{{END_MS}}` once each in both files and no other `{{...}}` marker; outside quoted strings the .min.sql
holds no `;` and none of the words insert / update / delete / drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge, and passes the
Routine's own check (routine/prompt-v13.txt step 2: also into, user_id, event_id, email, vault, cron, auth, pg_, lo_, dblink, http, net.); no `select *` on signal_alerts and
no `error` column of it; it starts with `with` and ends with one newline. pairs-v13: the five pairs' rows of syms each hold the go-live constant (MC_LIVE_MS, default
1795986000000) and nothing of another chart is left (no 15-minute or 1-hour step, no '15min' / '1hour' file, no v12 id, no switch field). stocks-v13: the chart map holds
signal-alerts v45's twelve rows (4063.T, 6861.T, 7974.T, 8035.T, META and TSLA on '1h' under v6, 7203.T, 8306.T and MSFT on '30min' under v8, 7267.T, 8058.T and 9983.T on
'5min' under v7) and nothing else, and the four ids are read.

usage: python3 -I structure13.py [DIR]   (DIR: the folder of the statements, default ..)
Exit 1 on any problem.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
D = args[0] if args else os.path.join(HERE, "..")
LIVE = os.environ.get("MC_LIVE_MS", "1795986000000")
WORDS = "insert update delete drop create alter truncate grant revoke copy call set do execute merge".split()
ROUTINE = re.compile(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b|\b(pg_|lo_|dblink|http|net\.)", re.I)
R13 = "macdx_12_26_9_w600_5min_fade96of120_in_v13"
V5 = "stockmacd_12_26_9_w600_15min_fade96of120_in_v5"
V6 = "stockmacd_12_26_9_w600_1h_fade96of120_in_v6"
V7 = "stockmacd_12_26_9_w600_5min_fade96of120_in_v7"  # signal-alerts v44
V8 = "stockmacd_12_26_9_w600_30min_fade96of120_in_v8"  # signal-alerts v45


def strip(t):
    return "\n".join(s for s in (ln.strip() for ln in t.split("\n")) if s and not s.startswith("--")) + "\n"


bad = 0
for base in ("pairs-v13", "stocks-v13"):
    a = open(os.path.join(D, base + ".sql"), encoding="utf-8").read()
    m = open(os.path.join(D, base + ".min.sql"), encoding="utf-8").read()
    probs = []
    for name, t in ((".sql", a), (".min.sql", m)):
        if not t.isascii():
            probs.append(f"{name} not ASCII")
        for mk in ("START_MS", "END_MS"):
            if t.count("{{" + mk + "}}") != 1:
                probs.append(f"{name} {{{{{mk}}}}} x{t.count('{{' + mk + '}}')}")
        left = sorted(set(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", t)) - {"{{START_MS}}", "{{END_MS}}"})
        if left:
            probs.append(f"{name} markers left {left}")
    if strip(a) != m:
        probs.append("strip(.sql) != .min.sql")
    if not (m.startswith("with") and m.endswith("\n") and not m.endswith("\n\n")):
        probs.append("does not start with 'with' or end with one newline")
    u = re.sub(r"'(?:[^']|'')*'", "''", m)
    if ";" in u:
        probs.append("; outside quoted strings")
    words = [w for w in WORDS if re.search(r"\b" + w + r"\b", u, re.I)]
    if words:
        probs.append(f"words {words} outside quoted strings")
    w = ROUTINE.search(u.replace("{{START_MS}}", "1").replace("{{END_MS}}", "2"))
    if w:
        probs.append(f"the Routine's check stops at {w.group(0)!r}")
    for x in re.finditer(r"select\s+\*.*?\bfrom\s+(\S+)", m, re.I | re.S):
        if "signal_alerts" in x.group(1):
            probs.append("select * on signal_alerts")
    if re.search(r"\b\w+\.error\b|\berror\b\s*(,|from)", u, re.I):
        probs.append("an error column is read")
    if base == "pairs-v13":
        rows = re.findall(r"\('(USD_JPY|EUR_JPY|AUD_JPY|EUR_USD|AUD_USD)', '[A-Z/]+', (\d), (\d+)::bigint, (\d)\)", m)
        if sorted(r[0] for r in rows) != sorted(["USD_JPY", "EUR_JPY", "AUD_JPY", "EUR_USD", "AUD_USD"]) or any(r[2] != LIVE for r in rows):
            probs.append(f"syms rows {rows} (want the five pairs with live_ms {LIVE})")
        if m.count(R13) != 4:
            probs.append(f"the v13 id x{m.count(R13)} (want 4: mails, othr, the RUN rule and its other_macdx_5min_rule_rows)")
        for k in ("'15min'", "'1hour'", "'1h'", "_15min_", "_in_v12", "end_1h", "switch_", "late1h", "swb"):
            if k in m:
                probs.append(f"holds {k}")
        for k in ("900000", "899999", "3600000", "- 13,"):
            if re.search(r"(?<!\d)" + re.escape(k) + r"(?!\d)", m):
                probs.append(f"holds the number {k}")
        for k in ("'macdx_rows_not_5min'", "'macdx_5min_rows_other_pairs'", "'other_macdx_5min_rule_rows'", "f.interval = '5min'", "ot + 299999", "j.ot + 300000",
                  "pp.end_ms - 300000", "/ 300000", "::date - 8,", "'no BID/ASK 5min file for key '", "'closed_at_not_bar_close'", "'sent_outside_window'",
                  "a.bar_time + interval '5 minutes'", "a.bar_time + interval '15 minutes'"):
            if k not in m:
                probs.append(f"lacks {k}")
    else:
        rows = [f"('{p}', '1h', '{V6}', 3600)" for p in ("4063.T", "6861.T", "7974.T", "8035.T", "META", "TSLA")]
        rows += [f"('{p}', '30min', '{V8}', 1800)" for p in ("7203.T", "8306.T", "MSFT")]
        rows += [f"('{p}', '5min', '{V7}', 600)" for p in ("7267.T", "8058.T", "9983.T")]
        for row in rows:
            if m.count(row) != 1:
                probs.append(f"the chart map row {row}")
        chm = re.search(r"ch as \(select \* from \(values (.*?)\) v\(pair, chart, rule, max_len\)\)", m, re.S)
        if not chm or len(re.findall(r"\('[^']*', '[^']*', '[^']*', [0-9]+\)", chm.group(1))) != 12:
            probs.append("the chart map holds other rows than v45's twelve")
        if f"a.rule in ('{V5}', '{V6}', '{V7}', '{V8}')" not in m:
            probs.append("the rows of the four ids are not read")
        if f"a.rule not in ('{V5}', '{V6}', '{V7}', '{V8}')" not in m:
            probs.append("another id is not every id but the four")
        if f"'rule_5min', '{V7}', 'rule_30min', '{V8}'" not in m:
            probs.append("the RUN row lacks rule_5min or rule_30min")
    bad += len(probs)
    print(f"{base}: {len(m):,} chars (.min.sql), {len(a):,} (.sql): " + ("ok" if not probs else "; ".join(probs)))
print(f"problems {bad}")
sys.exit(1 if bad else 0)
