#!/usr/bin/env python3
"""First, routine/prompt-v21.txt is what src/mkprompt21.py makes from routine/prompt-v20.txt with the constants as they are (mkprompt21.py's own, and V55_FIRST,
GOLD_STATE_FIRST and GOLD_STATE_READ from src/build21.sh, the ones the statements were built with): it is made again in a temporary folder and must be the same
bytes. And mkprompt21.py, on copies of it and of build21.sh with other values, refuses a planned GOLD_STATE_FIRST where there is no plan (gold's first minute at
minute 30 to 51 of an hour) and takes read ones (and says before_v55 can fall in key 20261222 too only when a read GOLD_STATE_FIRST leaves a bar of it before it).
Then the Routine's step 1 and step 2 (1) of routine/prompt-v21.txt, taken out of the prompt and run (README.md v21.5). The only change made to them: step 2 (1)'s show()
reads this folder's files instead of `git show origin/main:scripts/morning-check/...` (the same bytes once this folder is on main). Step 1 is run for the days given;
step 2 (1) for every name of prompt-v21's NAMES on every GMO day key from 20261121 to 20261231, and the same with prompt-v20's step 2 (1) for its names: on every key up
to 20261220 prompt-v21 must give what prompt-v20 gives (the same VERSION, SQL, MD5 and CHARS, or refused alike) and refuse the three new names; key 20261221 (the
switch, 2026-12-20 21:00 UTC) is the SWITCH DAY (README.md v21.11: v55 released late, v54's last answer 12:08 UTC, v55's first 12:09): it must send the three new
names AND prompt-v20's three for that key (pairs1h-v18, gold30-v20, stocks-v20, the same VERSION, SQL, MD5 and CHARS as prompt-v20 gives) and refuse the other old
names as prompt-v20 does; from key 20261222 it must send the three new names only. Tuesday 2026-12-22 (X) must give keys 20261221 and 20261218 (先週金曜), the first
with the six statements, the second with prompt-v20's three (pairs1h-v18, gold30-v20, stocks-v20). mkprompt21.py, on copies with other values, also refuses a
switch day it has no reading for (v55's first minute at minute 0 to 5 of an hour after 2026-12-20 23:00 UTC), and the prompt as built holds the switch-day
reading. README.md v21.12: the switch-day reading's boundary times (the pairs' last v54 bar and first v55 bar, gold's 30-minute close v54 stopped at, the
30-minute bar the release cut short, gold's first 1-hour bar v55 caught up and its window, the Sunday 21:00 to 21:30 UTC no version judged) are worked out here on
their own (the formulas of bench/switch21.py) from build21.sh's V55_FIRST and mkprompt21.py's V54_LAST_UTC, and each sentence that names them must be in the
prompt as built and in each switch-day case's prompt with that case's values; the built prompt must hold none of the hour-dependent ones worked out for a
release an hour later. The temporary files step 2 (1) writes are removed.
usage: python3 -I prompt21.py [X ...]      (X = a day YYYY-MM-DD for step 1; default 2026-12-18 2026-12-19 2026-12-22 2026-12-23 2026-12-15)
Exit 1 on any difference.
"""
import datetime as dt
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.abspath(os.path.join(HERE, ".."))
UTC = dt.timezone.utc


def blocks(prompt):
    text = open(os.path.join(TOP, "routine", prompt), encoding="utf-8").read()
    b = re.findall(r"python3 -I - (?:文 START_MS END_MS )?<<'PY'\n(.*?)\nPY\n", text, re.S)
    if len(b) != 2:
        sys.exit(f"{prompt}: {len(b)} python blocks, want 2 (step 1 and step 2 (1))")
    step1, step2 = b
    old = ("    g = subprocess.run(['git', '-C', '/home/user/fx-canvas-mind', 'show', f'origin/main:scripts/morning-check/{fname}'], capture_output=True)\n"
           "    if g.returncode: sys.exit('git show に失敗: ' + g.stderr.decode(errors='replace')[:300])\n"
           "    return g.stdout\n")
    if step2.count(old) != 1:
        sys.exit(f"{prompt}: step 2 (1)'s show() not found as expected")
    step2 = step2.replace(old, f"    return open('{TOP}/' + fname, 'rb').read()\n")
    names = re.search(r"^NAMES = \((.*)\)$", step2, re.M).group(1)
    return step1, step2, [n.strip().strip("'") for n in names.split(",")]


def run(code, *argv):
    r = subprocess.run([sys.executable, "-I", "-", *argv], input=code, capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip()
    m = re.search(r"FILE=(\S+)", out)
    if m and os.path.exists(m.group(1)):
        os.remove(m.group(1))
    return r.returncode, re.sub(r" FILE=\S+", "", out)


bad = 0
MKP = os.path.join(TOP, "src", "mkprompt21.py")
SW0, P00, MN0, HR0 = 1797800400000, 1797804000000, 60000, 3600000


def bounds(v55, v54):
    """README.md v21.12: the sentences of the switch-day reading that name its boundary times, worked out from V55_FIRST and V54_LAST (bench/switch21.py's
    formulas, not mkprompt21.py's code): (hour-dependent ones, fixed ones)"""
    hm = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%H:%M")
    hmd = lambda ms: (lambda t: f"{t.month}/{t.day} {t:%H:%M}")(dt.datetime.fromtimestamp(ms / 1000, UTC))
    span = lambda a, b: hmd(a) if a == b else f"{hmd(a)}〜{hmd(b)}"
    hb = v55 // HR0 * HR0
    pl = hb - HR0
    c30 = (v54 - MN0) // (30 * MN0) * (30 * MN0)
    fg = next(b for b in range(SW0, SW0 + 86400000 + HR0, HR0) if v55 < b + HR0 + 30 * MN0)
    dep = [f"12/20 22:00 UTC に始まる週の初めの足から {hmd(pl)} UTC に始まる足まで（{hm(pl)} の足は {hm(hb)} UTC に確定し、v54 が {hm(hb)}・{hm(hb + 3 * MN0)}・{hm(hb + 5 * MN0)} UTC に読んだ）",
           f"bar_open_utc が {hmd(hb)} UTC 以後の LINE は、v54 が止まった後の足",
           f"その銘柄の {hm(hb)} UTC 以後の missing の LINE の数を引いて書く",
           f"{hm(pl)} UTC に始まる足までの LINE は、ほかの日と同じに読む",
           f"bar_open_utc が {hmd(c30)} UTC 以後の30分足の LINE は、v54 が止まった後の足",
           f"5ペアの {span(P00, pl)} UTC に始まる足（(1) の v54 が判定した足）",
           f"金の {span(SW0, fg - HR0)} UTC に始まる1時間足",
           f"金の {hm(fg)} UTC に始まる1時間足は、v55 が確定の後の見直し（{hm(max(v55, fg + HR0 + MN0))}〜{hm(fg + HR0 + 30 * MN0)} UTC、Twelve Data の保存足）で判定できた",
           f"5ペアは {hm(pl)} UTC に始まる足までが v54、{hm(hb)} UTC に始まる足からが v55 で",
           f"確定の分〈v54。{hm(pl)} UTC に始まる足まで〉と足の途中の分〈v55。{hm(hb)} UTC に始まる足から〉",
           f"5ペアの interval 1h・macdx_12_26_9_w600_1h_fade100of120_in_v15〈{hmd(pl)} UTC に始まる足まで〉",
           f"XAU/USD の interval 30min・macdx_12_26_9_w600_30min_fade100of120_in_v15〈{hmd(c30)} UTC に確定した足まで〉"]
    if c30 + 20 * MN0 > v54:  # the 30-minute bar closed at c30 cut short
        dep.append(f"{hm(c30 - 30 * MN0)} UTC に始まる足（{hm(c30)} に確定）は、v54 が判定できたのが {hm(c30 + MN0)}〜{hm(v54)} UTC だけ")
    fixed = ["前半の日曜 21:00〜21:30 UTC は金の閉まっている時間で、どの版も判定していない", "金をどの版も判定しない時間は、日曜 21:00〜21:30 UTC（金の閉まっている時間。(5)）だけ",
             "ただし日曜 21:00 UTC に始まる30分足は、週末の窓の中〈21:30 UTC。v54 は日曜 22:00 UTC まで巡回しない〉に確定し、v54 は判定していない"]
    return dep, fixed


def bounds_missing(text, v55, v54):
    dep, fixed = bounds(v55, v54)
    return [x for x in dep + fixed if x not in text]

with tempfile.TemporaryDirectory() as tmp:
    # the prompt as built: made again from prompt-v20, byte for byte
    r = subprocess.run([sys.executable, "-I", MKP, os.path.join(TOP, "routine", "prompt-v20.txt"), os.path.join(tmp, "prompt-v21.txt")], capture_output=True, text=True)
    made = open(os.path.join(tmp, "prompt-v21.txt"), "rb").read() if r.returncode == 0 else None
    same = made == open(os.path.join(TOP, "routine", "prompt-v21.txt"), "rb").read()
    print(f"== src/mkprompt21.py routine/prompt-v20.txt -> {'the same bytes as routine/prompt-v21.txt' if same else 'NOT routine/prompt-v21.txt'}"
          + ("" if r.returncode == 0 else f" (it stopped: {(r.stdout + r.stderr).strip()[:300]})"))
    bad += not same
    # mkprompt21.py on copies with other values: (V55_FIRST, its UTC text, GOLD_STATE_FIRST, GOLD_STATE_READ, taken, the before_v55 keys' words or None)
    b21 = open(os.path.join(TOP, "src", "build21.sh"), encoding="utf-8").read()
    mkp = open(MKP, encoding="utf-8").read()
    os.makedirs(os.path.join(tmp, "src"))
    G23, MN, HR = 1797807600000, 60000, 3600000
    utc = lambda ms: dt.datetime.fromtimestamp(ms / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S")
    ONE, TWO = "日の鍵 20261221 の初めの足だけ: ", "日の鍵 20261221 と 20261222 の初めの足だけ: "
    cases = [
        (G23 + 30 * MN, G23 + HR + MN, "0", False, None),      # v55 23:30, planned 00:01: no plan, refused
        (G23 + 30 * MN, G23 + HR + MN, "1", True, ONE),        # read 00:01
        (G23 + 35 * MN, G23 + 41 * MN, "1", True, ONE),        # read 23:41 (the fallback at minute 41, earlier than the next hour)
        (G23 + 51 * MN, G23 + 51 * MN, "0", False, None),      # v55 23:51: no plan
        (G23 + 52 * MN, G23 + HR + MN, "0", True, ONE),        # v55 23:52, planned 00:01
        (1797643800000, G23 + HR + MN, "1", True, ONE),        # on time, read 00:01 (Twelve Data's reads failed through the 23:00 bar)
        (1797643800000, G23 + 23 * HR - MN, "1", True, ONE),   # read 12/21 21:59: the bars that ended before it are all of key 20261221
        (1797643800000, G23 + 23 * HR, "1", True, TWO),        # read 12/21 22:00: the bar opened 12/21 21:00 (key 20261222) ended before it
        (G23 + 13 * HR + 3 * MN, G23 + 13 * HR + 3 * MN, "1", False, "a reading of its own"),  # v55 12/21 12:03: the pairs' 11:00 bar read by both, no reading
        (G23 + 13 * HR + 9 * MN, G23 + 13 * HR + 9 * MN, "1", True, ONE),  # v55 12/21 12:09 (as read): the switch day's reading
    ]
    for v, g, rd, taken, words in cases:
        b = re.sub(r"^V55_FIRST=[0-9]{13} ", f"V55_FIRST={v} ", b21, flags=re.M)
        b = re.sub(r"^GOLD_STATE_FIRST=[0-9]{13} ", f"GOLD_STATE_FIRST={g} ", b, flags=re.M)
        b = re.sub(r"^GOLD_STATE_READ=[01] ", f"GOLD_STATE_READ={rd} ", b, flags=re.M)
        m = re.sub(r'^V55_FIRST_UTC = "[^"]*"', f'V55_FIRST_UTC = "{utc(v)}"', mkp, flags=re.M)
        m = re.sub(r'^V54_LAST_UTC = "[^"]*"', f'V54_LAST_UTC = "{utc(v - MN)}"', m, flags=re.M)
        m = re.sub(r'^PAIRS_STATE_FIRST = \{.*\}$', 'PAIRS_STATE_FIRST = None', m, flags=re.M)
        open(os.path.join(tmp, "src", "build21.sh"), "w", encoding="utf-8").write(b)
        open(os.path.join(tmp, "src", "mkprompt21.py"), "w", encoding="utf-8").write(m)
        out = os.path.join(tmp, "case.txt")
        if os.path.exists(out):
            os.remove(out)
        r = subprocess.run([sys.executable, "-I", os.path.join(tmp, "src", "mkprompt21.py"), os.path.join(TOP, "routine", "prompt-v20.txt"), out],
                           capture_output=True, text=True)
        text = open(out, encoding="utf-8").read() if r.returncode == 0 else ""
        ok = (r.returncode == 0) == taken and (not taken or (words in text and (words == TWO or TWO not in text)))
        if not taken:
            ok = ok and ("no plan" in r.stdout + r.stderr if words is None else words in r.stdout + r.stderr)
        elif v > G23:
            # a release past 2026-12-20 23:00 UTC: v54 judged bars of key 20261221, a switch day with its reading and six statements
            ok = ok and "v21 の切り替えの日（日の鍵 20261221）の読み方" in text and "elif S < V24_FROM: send = ('pairs1h-v18', 'pairs1h-v21'," in text
            miss = bounds_missing(text, v, v - MN)
            ok = ok and not miss
            if miss:
                print(f"   the boundary sentences not in the case's prompt: {miss}")
        else:
            ok = ok and "v21 の切り替えの日" not in text and "V24_FROM" not in text
        bad += not ok
        print(f"   mkprompt21.py with V55_FIRST {utc(v)[5:16]}, GOLD_STATE_FIRST {utc(g)[5:16]}, GOLD_STATE_READ {rd}: "
              f"{'written' if r.returncode == 0 else 'refused'}{' (' + words.split(' の初め')[0] + ')' if r.returncode == 0 and words else ''}"
              f"{' with the switch-day reading' if r.returncode == 0 and 'v21 の切り替えの日（日の鍵 20261221）の読み方' in text else ''}"
              f"{'' if ok else ' -- NOT AS EXPECTED: ' + (r.stdout + r.stderr).strip()[:300]}")
s1, s2, names21 = blocks("prompt-v21.txt")
_, s2_20, names20 = blocks("prompt-v20.txt")
V23 = 1797800400000  # V23_FROM: 2026-12-20 21:00 UTC, the start of key 20261221
V24 = 1797886800000  # V24_FROM: 2026-12-21 21:00 UTC, the start of key 20261222 (the day after the switch day)
SWITCH6 = ["pairs1h-v18", "pairs1h-v21", "gold30-v20", "gold1h-v21", "stocks-v20", "stocks-v21"]
TUESDAY = {"20261221": SWITCH6, "20261218": ["pairs1h-v18", "gold30-v20", "stocks-v20"]}
built = open(os.path.join(TOP, "routine", "prompt-v21.txt"), encoding="utf-8").read()
has = "v21 の切り替えの日（日の鍵 20261221）の読み方（README v21.11）" in built
print(f"== routine/prompt-v21.txt holds the switch-day reading: {has}")
bad += not has
# README.md v21.12: its boundary times, worked out on their own from build21.sh's V55_FIRST and mkprompt21.py's V54_LAST_UTC
V55B = int(re.search(r"^V55_FIRST=([0-9]{13}) ", open(os.path.join(TOP, "src", "build21.sh"), encoding="utf-8").read(), re.M).group(1))
V54B = int(dt.datetime.strptime(re.search(r'^V54_LAST_UTC = "([^"]*)"', open(MKP, encoding="utf-8").read(), re.M).group(1), "%Y-%m-%d %H:%M:%S")
           .replace(tzinfo=UTC).timestamp() * 1000)
dep, fixed = bounds(V55B, V54B)
miss = bounds_missing(built, V55B, V54B)
late = [x for x in bounds(V55B + HR0, V54B + HR0)[0] if x in built]
print(f"== the switch-day reading's boundary sentences (V55_FIRST {dt.datetime.fromtimestamp(V55B / 1000, UTC):%m-%d %H:%M}, V54_LAST "
      f"{dt.datetime.fromtimestamp(V54B / 1000, UTC):%m-%d %H:%M}): {len(dep) + len(fixed) - len(miss)} of {len(dep) + len(fixed)} in the prompt"
      + (f" -- MISSING: {miss}" if miss else "") + f"; those of a release an hour later in it: {len(late)} of {len(dep)}" + (f" -- {late}" if late else ""))
bad += bool(miss) + bool(late)
for x in sys.argv[1:] or ["2026-12-18", "2026-12-19", "2026-12-22", "2026-12-23", "2026-12-15"]:
    code, out = run(s1, x)
    print(f"== step 1, X={x}\n{out}")
    keys = re.findall(r"K=(\d{8}) START_MS=(\d{13})", out)
    for k, s in keys:
        sends, sent = [], []
        for n in names21:
            c, o = run(s2, n, s, str(int(s) + 86400000))
            if c == 0:
                sends.append(o)
                sent.append(n)
        print(f"   key {k}: step 2 (1) sends\n      " + "\n      ".join(sends))
        if x == "2026-12-22" and sorted(sent) != sorted(TUESDAY.get(k, ["?"])):
            bad += 1
            print(f"DIFF Tuesday 2026-12-22 key {k}: sends {sent}, want {TUESDAY.get(k)}")
    if x == "2026-12-22" and [k for k, _ in keys] != ["20261221", "20261218"]:
        bad += 1
        print(f"DIFF Tuesday 2026-12-22: keys {[k for k, _ in keys]}, want 20261221 and 20261218 (先週金曜)")
print(f"== step 2 (1), every key 20261121 to 20261231: prompt-v21's {len(names21)} names, prompt-v20's {len(names20)}")
assert names21[:3] == ["pairs1h-v21", "gold1h-v21", "stocks-v21"] and names21[3:] == names20, "NAMES"
same = sent_old = refused_new = sent_new = switch_old = 0
k = dt.date(2026, 11, 21)
while k <= dt.date(2026, 12, 31):
    s = int(dt.datetime(k.year, k.month, k.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000
    e = s + 86400000
    for n in names21:
        c21, o21 = run(s2, n, str(s), str(e))
        if n in names20:
            c20, o20 = run(s2_20, n, str(s), str(e))
            if s < V24:
                # up to the switch day: as prompt-v20 (on key 20261221 prompt-v20 sends pairs1h-v18, gold30-v20 and stocks-v20, the switch day's v54 part)
                if (c21 == 0) != (c20 == 0) or (c21 == 0 and o21 != o20) or (s == V23 and (c21 == 0) != (n in SWITCH6)):
                    bad += 1
                    print(f"DIFF key {k:%Y%m%d} {n}: v21 {o21[:160]!r} / v20 {o20[:160]!r}")
                else:
                    same += 1
                    sent_old += c21 == 0
                    switch_old += s == V23 and c21 == 0
            elif c21 == 0:
                bad += 1
                print(f"DIFF key {k:%Y%m%d} {n}: sent from key 20261222")
        else:
            if (c21 == 0) != (s >= V23):
                bad += 1
                print(f"DIFF key {k:%Y%m%d} {n}: {'sent' if c21 == 0 else 'refused'}: {o21[:200]}")
            elif c21 == 0:
                sent_new += 1
            else:
                refused_new += 1
    k += dt.timedelta(days=1)
print(f"keys up to 20261221: {same} outcomes of prompt-v20's names the same in prompt-v21 ({sent_old} of them sends; on the switch day, key 20261221, "
      f"{switch_old}: pairs1h-v18, gold30-v20 and stocks-v20); the new names refused {refused_new} times up to key 20261220; from key 20261221: the new names sent "
      f"{sent_new} times; DIFFS {bad}")
sys.exit(1 if bad else 0)
