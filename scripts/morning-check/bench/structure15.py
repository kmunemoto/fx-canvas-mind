#!/usr/bin/env python3
"""The structure checks of gold30-v14 (README.md v15.3), with no database, as structure12.py's: both files ASCII only; `strip(X.sql) == X.min.sql`; `{{START_MS}}` and
`{{END_MS}}` once each; the go-live markers GO_LIVE_MS_GOLD and END_1H_MS_GOLD once each while not set, none once set (--released: syms then holds two 13-digit numbers,
live_ms and end_1h_ms); no `{{RUN_OTHER_PAIRS}}` slot and no macdx_15min_rows_other_pairs; outside quoted strings no `;` and none of the words insert / update / delete /
drop / create / alter / truncate / grant / revoke / copy / call / set / do / execute / merge; and the 30-minute chart's constants (mkgold30.py's changes) in place: no
900000 step, no '15min', no v12 id, the v14 id three times, '30min' five times.

usage: python3 -I structure15.py [DIR] [--released]
Exit 1 on any problem.
"""
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:] if not a.startswith("--")]
D = args[0] if args else os.path.join(HERE, "..")
RELEASED = "--released" in sys.argv
WORDS = "insert update delete drop create alter truncate grant revoke copy call set do execute merge".split()
MARKERS = ("GO_LIVE_MS_PAIRS", "END_1H_MS_PAIRS", "GO_LIVE_MS_GOLD", "END_1H_MS_GOLD", "RUN_OTHER_PAIRS")
WANT = {} if RELEASED else {"GO_LIVE_MS_GOLD": 1, "END_1H_MS_GOLD": 1}


def strip(t):
    return "\n".join(s for s in (ln.strip() for ln in t.split("\n")) if s and not s.startswith("--")) + "\n"


a = open(os.path.join(D, "gold30-v14.sql"), encoding="utf-8").read()
m = open(os.path.join(D, "gold30-v14.min.sql"), encoding="utf-8").read()
probs = []
for name, t in ((".sql", a), (".min.sql", m)):
    if not t.isascii():
        probs.append(f"{name} not ASCII")
    for mk in ("START_MS", "END_MS"):
        if t.count("{{" + mk + "}}") != 1:
            probs.append(f"{name} {{{{{mk}}}}} x{t.count('{{' + mk + '}}')}")
    got = {k: t.count("{{" + k + "}}") for k in MARKERS if t.count("{{" + k + "}}")}
    if got != WANT:
        probs.append(f"{name} markers {got} (want {WANT})")
if strip(a) != m:
    probs.append("strip(.sql) != .min.sql")
u = re.sub(r"'(?:[^']|'')*'", "''", m)
if ";" in u:
    probs.append("; outside quoted strings")
words = [w for w in WORDS if re.search(r"\b" + w + r"\b", u, re.I)]
if words:
    probs.append(f"words {words} outside quoted strings")
if "macdx_15min_rows_other_pairs" in m:
    probs.append("holds macdx_15min_rows_other_pairs")
for pat, n in ((r"(?<![0-9])900000(?![0-9])", 0), (r"'15min'", 0), (r"_in_v12\b", 0), (r"macdx_12_26_9_w600_30min_fade96of120_in_v14", 3), (r"'30min'", 5), (r"'gold30\.sql v14'", 1)):
    if len(re.findall(pat, m)) != n:
        probs.append(f"{pat} x{len(re.findall(pat, m))} (want {n})")
if RELEASED and len(re.findall(r"\('XAU_USD'::text as symbol, 'XAU/USD'::text as pair, 1 as ord, \d{13}::bigint as live_ms, 2 as d, \d{13}::bigint as end_1h_ms\)", m)) != 1:
    problems = "syms does not hold 13-digit live_ms and end_1h_ms"
    probs.append(problems)
print(f"gold30-v14: {len(m):,} chars (.min.sql), {len(a):,} (.sql): " + ("ok" if not probs else "; ".join(probs)))
print(f"problems {len(probs)}")
sys.exit(1 if probs else 0)
