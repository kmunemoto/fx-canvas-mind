#!/usr/bin/env python3
"""routine/prompt-v22.txt (README.md v22), no database:
  1. it is what src/mkprompt22.py makes from routine/prompt-v21.txt, byte for byte (made again in a temporary folder);
  2. step 1 is prompt-v21's, byte for byte, and step 2 (1) prompt-v21's with stocks-v22 written for stocks-v21, nothing else;
  3. step 2 (1), run for every name on the first and the last GMO day key of each of prompt-v21's sets and some more (--all: every key from 20261121 to 20270131); its
     show() reads this folder's files instead of `git show origin/main:...`, the same bytes once this folder is on main: every other name gives what prompt-v21 gives
     (VERSION, SQL, MD5, CHARS, or refused alike), stocks-v22 is sent on exactly the keys prompt-v21 sends stocks-v21 (from 20261221 on), and stocks-v21 is no name of
     prompt-v22;
  4. no line of prompt-v21 is lost: five lines are added, named here by their first words and their place, and every other line is prompt-v21's with the name written
     anew, but for the six lines with new words (the list of rules, v21's rule, the shares' reading, the seconds from seen to sent, the report's number of lines, the
     report's shares' line);
  5. the sentences the shares' report rests on are there, once each, and stocks-v21 is named only where the v22 rule says what it replaces.
usage: python3 -I prompt22.py [--all]       Exit 1 on any difference.
"""
import datetime as dt
import os
import re
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
TOP = os.path.abspath(os.path.join(HERE, ".."))
UTC = dt.timezone.utc
bad = 0


def say(name, ok, detail=""):
    global bad
    bad += not ok
    print(("pass " if ok else "FAIL ") + name + (f": {detail}" if detail else ""))


def text(v):
    return open(os.path.join(TOP, "routine", f"prompt-{v}.txt"), encoding="utf-8").read()


def blocks(t):
    b = re.findall(r"python3 -I - (?:文 START_MS END_MS )?<<'PY'\n(.*?)\nPY\n", t, re.S)
    if len(b) != 2:
        sys.exit(f"{len(b)} python blocks, want 2 (step 1 and step 2 (1))")
    return b


SHOW = ("    g = subprocess.run(['git', '-C', '/home/user/fx-canvas-mind', 'show', f'origin/main:scripts/morning-check/{fname}'], capture_output=True)\n"
        "    if g.returncode: sys.exit('git show に失敗: ' + g.stderr.decode(errors='replace')[:300])\n"
        "    return g.stdout\n")


def local(step2):
    if step2.count(SHOW) != 1:
        sys.exit("step 2 (1)'s show() not found as expected")
    return step2.replace(SHOW, f"    return open('{TOP}/' + fname, 'rb').read()\n")


def names(step2):
    return [n.strip().strip("'") for n in re.search(r"^NAMES = \((.*)\)$", step2, re.M).group(1).split(",")]


def run(code, *argv):
    r = subprocess.run([sys.executable, "-I", "-", *argv], input=code, capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip()
    m = re.search(r"FILE=(\S+)", out)
    if m and os.path.exists(m.group(1)):
        os.remove(m.group(1))
    return r.returncode, re.sub(r" FILE=\S+", "", out)


t21, t22 = text("v21"), text("v22")
with tempfile.TemporaryDirectory() as tmp:
    o = os.path.join(tmp, "p.txt")
    r = subprocess.run([sys.executable, "-I", os.path.join(TOP, "src", "mkprompt22.py"), os.path.join(TOP, "routine", "prompt-v21.txt"), o], capture_output=True, text=True)
    say("1. src/mkprompt22.py makes routine/prompt-v22.txt", r.returncode == 0 and open(o, encoding="utf-8").read() == t22, (r.stdout + r.stderr).strip().split("/")[-1])
(a1, a2), (b1, b2) = blocks(t21), blocks(t22)
say("2. step 1 is prompt-v21's, byte for byte", a1 == b1)
say("2. step 2 (1) is prompt-v21's with stocks-v22 for stocks-v21", a2.replace("stocks-v21", "stocks-v22") == b2 and a2 != b2, f"{a2.count('stocks-v21')} places")
l21, l22 = local(a2), local(b2)
n21, n22 = names(a2), names(b2)
say("3. the names", [n.replace("stocks-v21", "stocks-v22") for n in n21] == n22 and "stocks-v21" not in n22, f"{len(n22)}")
# the first and the last key of each set (step 2 (1)'s V12_FROM to V24_FROM), and some more
ENDS = ["1121", "1129", "1130", "1201", "1202", "1203", "1206", "1207", "1208", "1209", "1210", "1211", "1212", "1220", "1221", "1222", "1223", "1224", "1231"]
DAYS = [dt.date(2026, int(k[:2]), int(k[2:])) for k in ENDS] + [dt.date(2027, 1, 31)]
if "--all" in sys.argv:
    DAYS = [dt.date(2026, 11, 21) + dt.timedelta(days=i) for i in range((dt.date(2027, 1, 31) - dt.date(2026, 11, 21)).days + 1)]
sent22, sent21, diff, keys = [], [], [], 0
for k in DAYS:
    s = int(dt.datetime(k.year, k.month, k.day, 21, tzinfo=UTC).timestamp() * 1000) - 86400000
    e = s + 86400000
    keys += 1
    for n in n21:
        ra = run(l21, n, str(s), str(e))
        rb = run(l22, n.replace("stocks-v21", "stocks-v22"), str(s), str(e))
        if n == "stocks-v21":
            if ra[0] == 0:
                sent21.append(k)
            if rb[0] == 0:
                sent22.append(k)
                want = "VERSION=v22 SQL=stocks-v22.min.sql MD5="
                if not rb[1].startswith(want):
                    diff.append((k, n, rb[1][:120]))
        elif ra[0] != rb[0] or (ra[0] == 0 and ra[1] != rb[1]) or (ra[0] and ra[1].replace("stocks-v21", "stocks-v22") != rb[1]):
            diff.append((k, n, ra[1][:120], rb[1][:120]))
say(f"3. step 2 (1) on {'every key' if '--all' in sys.argv else 'the first and the last key of each set and four more'}: the other names as prompt-v21, stocks-v22 where prompt-v21 sends stocks-v21", not diff and sent21 == sent22 == [k for k in DAYS if k >= dt.date(2026, 12, 21)], f"{keys} keys, stocks-v22 sent on {len(sent22)} from {sent22[0]}" + (f"; {diff[:3]}" if diff else ""))
c, o = run(l22, "stocks-v21", "1797886800000", "1797973200000")
say("3. stocks-v21 is refused", c != 0 and "引数は文の名前" in o)
# the lines added, by their first words, with the first words of the line that must stand right above each; the rest of prompt-v22 is prompt-v21 line for line, with the name
# written anew, but for the lines with new words
ADDED = [("・v22（株の1本の足に2通出た誤りの直し。signal-alerts v56。", "・v21（足の途中で判定。"),
         ("株（stocks-v22）の dup・bar_times_differ・bar_time_not_its_open の行（v56 が判定した足だけ）は、上の問い合わせではなく、", "forming はその読み込みで途中だった足の始まり、market_time は"),
         ("with r as materialized (select created, content from net._http_response where content like '%\"mode\":\"stocks\"%' and created >= 'BAR+00'::timestamptz", "株（stocks-v22）の dup・"),
         ("forming が足の始まり（東証は毎正時、米国は毎時30分）でない読み込みがあれば、", "with r as materialized"),
         ("日の鍵 20261222（v56 の最初の日。", "日の鍵 20261221（v21 の最初の日。")]
WORDS = [3, 4, 94, 228, 249, 256]
CUT = {249: "に2つの版の日を読む日"}  # the only words taken out: "a Tuesday that reads days of two versions", now every Tuesday
x, y = [ln.replace("stocks-v21", "stocks-v22").replace("stocks.sql v21", "stocks.sql v22") for ln in t21.split("\n")], t22.split("\n")
at = [[i for i, ln in enumerate(y) if ln.startswith(a)] for a, _ in ADDED]
say(f"4. the {len(ADDED)} lines added, once each, each in its place", all(len(a) == 1 for a in at) and all(y[a[0] - 1].startswith(b) for a, (_, b) in zip(at, ADDED)),
    ", ".join(str(a[0] + 1) if a else "-" for a in at))
z = [ln for i, ln in enumerate(y) if [i] not in at]
diff = [i + 1 for i in range(len(x)) if i >= len(z) or x[i] != z[i]]
say("4. every other line is prompt-v21's with the name written anew, but for the lines with new words", len(z) == len(x) and diff == WORDS, f"{len(x) - 1} lines, new words on {diff}")


def within(a, b):
    """every character of a in b, in order"""
    it = iter(b)
    return all(c in it for c in a)


old = {i: x[i - 1].replace(CUT[i], "", 1) if i in CUT else x[i - 1] for i in WORDS}
say("4. those lines hold what they held, in order: new words put in, nothing taken out but the words of CUT", all(CUT[i] in x[i - 1] for i in CUT)
    and all(len(z[i - 1]) > len(old[i]) and within(old[i], z[i - 1]) for i in WORDS),
    ", ".join(f"{i}: {len(x[i - 1])} -> {len(z[i - 1])} characters" for i in WORDS))
# the sentences the shares' report rests on (the second review of 2026-12-22): a later edit of src/mkprompt22.py that loses one, or names stocks-v21 there, is told
MUST = ["(ア) v56 が判定した足（米国の 2026-12-22 14:30 UTC に始まる足から。東証は 2026-12-23 の足から）: 報告のいちばん先に書く。", "手順5 の、その足の最初の20分の読み込みも見る。",
        "(イ) 東証の 2026-12-22 の足（日の鍵 20261222。v55 が判定した）: bar_times_differ か bar_time_not_its_open が出たら、いちばん先ではなく株の行に、", "その足の LINE の値で（SUMMARY の同じ名前の値には、その株のほかの足の行も入る）",
        "米国の銘柄〈.T で終わらない記号〉の SUMMARY の bars の合計と、duplicates の合計", "米国の LINE の seen_min_s がどれも 300 より大きければ、続けて",
        "米国の銘柄の SUMMARY が1つも無ければ（株の行が無い日も、東証の行だけの日も）、2つ目の文を「米国の株のメールが無く、直しが効いたかはまだ確かめられていない」にする。",
        "stocks-v22 の答えが無ければ、「直しが効いたかは確認できず」にする。", "株の行が1つも無い日は「株は、その日はメールが無かった（届きがあったかは確認できていない）」と書く。",
        "「ずれは無かった」とは書かず、「足の最初の記録が無い（約6時間で消える）。原因不明」と書く。", "火曜（前日と先週金曜の2日分を書く。"]
say("5. the sentences the shares' report rests on, once each", all(t22.count(m) == 1 for m in MUST), f"{sum(t22.count(m) == 1 for m in MUST)} of {len(MUST)}")
say("5. stocks-v21 is named once, in the v22 rule's own line", [i for i, ln in enumerate(y) if "stocks-v21" in ln] == at[0] and t22.count("stocks-v21") == 1, f"{t22.count('stocks-v21')}")
print("prompt22: " + ("all passed" if not bad else f"{bad} FAILED"))
sys.exit(1 if bad else 0)
