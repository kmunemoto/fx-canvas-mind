#!/usr/bin/env python3
"""The structure checks of gold15-v19 (README.md v19), with no database, as structure15.py's for gold30-v14: both files ASCII only; `strip(X.sql) == X.min.sql`;
`{{START_MS}}` and `{{END_MS}}` once each and no other marker; syms holds live_ms = end_1h_ms = G15_LIVE (13 digits, on the 15-minute grid); no `{{RUN_OTHER_PAIRS}}`
slot and no macdx_15min_rows_other_pairs; outside quoted strings no `;` and none of the words insert / update / delete / drop / create / alter / truncate / grant /
revoke / copy / call / set / do / execute / merge; the Routine's own check of step 2 (1) of the prompt (the same words with into, user_id, event_id, email, vault,
cron, auth, pg_, lo_, dblink, http, net.; starts with "with", ends with a newline); and mkgold15.py's changes in place: the 15-minute chart's constants kept
(900000 fourteen times, '15min' five times, the stored row (XAU/USD, '15min')), no 0.96, no fade96, no v12 id, the '15min' v15 id three times, the '1h' v15 id
twice (the other rows and the 1-hour rows after the end leave it out), the RUN name 'gold15.sql v19' once, the share 1 eight times; and the go-live comparison
`j2.ot < j2.live_ms` (a bar opened before live_ms is before_go_live) once, as run19.sh's edge step tries it.

usage: python3 -I structure19.py [DIR] [--live MS]      (DIR: the folder of the statements, default ..; --live: G15_LIVE, default 1796895000000)
Exit 1 on any problem.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[1:]
LIVE = argv[argv.index("--live") + 1] if "--live" in argv else "1796895000000"
rest = [a for i, a in enumerate(argv) if not a.startswith("--") and not (i > 0 and argv[i - 1] == "--live")]
D = rest[0] if rest else os.path.join(HERE, "..")
WORDS = "insert update delete drop create alter truncate grant revoke copy call set do execute merge".split()
ID15 = "macdx_12_26_9_w600_15min_fade100of120_in_v15"
ID1H = "macdx_12_26_9_w600_1h_fade100of120_in_v15"


def strip(t):
    return "\n".join(s for s in (ln.strip() for ln in t.split("\n")) if s and not s.startswith("--")) + "\n"


a = open(os.path.join(D, "gold15-v19.sql"), encoding="utf-8").read()
m = open(os.path.join(D, "gold15-v19.min.sql"), encoding="utf-8").read()
probs = []
for name, t in ((".sql", a), (".min.sql", m)):
    if not t.isascii():
        probs.append(f"{name} not ASCII")
    markers = sorted(re.findall(r"\{\{[A-Za-z0-9_]+\}\}", t))
    if markers != ["{{END_MS}}", "{{START_MS}}"]:
        probs.append(f"{name} markers {markers}")
if strip(a) != m:
    probs.append("strip(.sql) != .min.sql")
u = re.sub(r"'(?:[^']|'')*'", "''", m)
if ";" in u:
    probs.append("; outside quoted strings")
words = [w for w in WORDS if re.search(r"\b" + w + r"\b", u, re.I)]
if words:
    probs.append(f"words {words} outside quoted strings")
# the prompt's step 2 (1), on the statement with the two numbers in (as the Routine sends it)
t = m.replace("{{START_MS}}", "1796850000000").replace("{{END_MS}}", "1796936400000")
q = re.sub(r"'(?:[^']|'')*'", "''", t)
w = re.search(r"\b(insert|update|delete|drop|create|alter|truncate|grant|revoke|copy|call|set|do|execute|merge|into|user_id|event_id|email|vault|cron|auth)\b|\b(pg_|lo_|dblink|http|net\.)", q, re.I)
if not (t.startswith("with") and t.endswith("\n") and "{{" not in t and ";" not in q and not w):
    probs.append(f"the Routine's check would refuse it: {w.group(0) if w else 'form'}")
if "macdx_15min_rows_other_pairs" in m:
    probs.append("holds macdx_15min_rows_other_pairs")
for pat, n in (
    (r"(?<![0-9])900000(?![0-9])", 14),
    (r"'15min'", 5),
    (r"f\.pair = 'XAU/USD' and f\.interval = '15min'", 1),
    (r"(?<![0-9])0\.96(?![0-9])", 0),
    (r"fade96", 0),
    (r"_v12\b", 0),
    (r"(?<![0-9.])1::float8", 8),
    (re.escape(ID15), 3),
    (re.escape(ID1H), 2),
    (re.escape(f"not (a.interval = '1h' and a.rule = '{ID1H}')"), 1),
    (re.escape(f"a.interval = '1h' and a.rule like 'macdx%' and a.rule <> '{ID1H}'"), 1),
    (r"'gold15\.sql v19'", 1),
    (r"'30min'", 0),
    (re.escape("case when j2.ot < j2.live_ms then 'before_go_live' end"), 1),
):
    if len(re.findall(pat, m)) != n:
        probs.append(f"{pat} x{len(re.findall(pat, m))} (want {n})")
if not re.fullmatch(r"1[0-9]{12}", LIVE) or int(LIVE) % 900000:
    probs.append(f"--live {LIVE} is not a 13-digit epoch on the 15-minute grid")
if len(re.findall(re.escape(f"syms as (select 'XAU_USD'::text as symbol, 'XAU/USD'::text as pair, 1 as ord, {LIVE}::bigint as live_ms, 2 as d, {LIVE}::bigint as end_1h_ms)"), m)) != 1:
    probs.append(f"syms does not hold live_ms = end_1h_ms = {LIVE}")
print(f"gold15-v19: {len(m):,} chars (.min.sql), {len(a):,} (.sql): " + ("ok" if not probs else "; ".join(probs)))
print(f"problems {len(probs)}")
sys.exit(1 if probs else 0)
