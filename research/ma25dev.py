#!/usr/bin/env python3
"""The owner's picture (2026-12-25): buy a share 20% under its 25-day average, sell when it is back at the average, "if it goes wrong, sell at once".
Does it work? Counted on Yahoo's daily bars, 2000-01-01 to 2026-12-24. Research only: nothing of the app is changed by it.

RULE, written before any number was seen. SMA = the mean of the last 25 closes, the day's own included; d = close / SMA - 1.
 close  judged at the day's close, done at the next day's open: buy after the first close with d <= -20% (the close before it: d > -20%); sell after the first close >= SMA.
 touch  done at the price itself: buy when the day's low reaches the price x at which d would be -20% (x = 0.8 S / 24.2, S = the 24 closes before the day; the close
        before has d > -20%), at x or at a lower open; sell from the next day on when the high reaches the average (y = S / 24), at y or at a higher open.
 stops  none; or 5, 10, 20% under the price paid: when a day's low reaches it, at the stop or at a lower open (a day that reaches both the stop and the average: the stop).
 A position still held at the end is valued at the last close and counted apart. No costs, no tax, no dividends.
UNIVERSES  A: the 22 shares the app lists (today's big companies: chosen with hindsight). B: Tokyo codes drawn at random (seed 25), those Yahoo has as shares.
 Both hold only shares listed today: companies that failed are missing, which flatters a rule that buys falls.
ODD DATA  a close more than 45% under or 80% over the close before it (a split not adjusted, a wrong row): a trade whose bars, from 25 before the buy to the sale, hold one is left
 out and counted.
COMPARISON  each closed trade against the mean over all days of the same share's change over the same number of days, open to open (what holding it at any time gave).
Every "reaches" and "back at" is taken with a billionth to spare (1e-9), so that rounding decides nothing.
Printed: counts and percentages over all shares of a universe, never a price, a symbol or a share's own result. ma25dev-check.ts, written apart, must give the same trades.

usage: python3 -I ma25dev.py trades DIR OUT.json      every trade (not to be printed or kept)
       python3 -I ma25dev.py report A.json B.json     the tables
       python3 -I ma25dev.py selftest                 cases worked out by hand
       python3 -I ma25dev.py walks DIR N SEED         made-up files in Yahoo's form
"""
import collections
import datetime as dt
import json
import math
import os
import random
import statistics as st
import sys

END = dt.date(2026, 12, 24)
STOPS = (None, 5, 10, 20)
UP, DN = 1 + 1e-9, 1 - 1e-9
VARIANTS = [(m, s) for m in ("close", "touch") for s in STOPS]


def bars_of(j):
    """[(date, open, high, low, close)] of a Yahoo answer, up to END, a day once"""
    r = j["chart"]["result"][0]
    off = r["meta"].get("gmtoffset", 0)
    q = r["indicators"]["quote"][0]
    out = {}
    for i, t in enumerate(r.get("timestamp") or []):
        v = [q[k][i] for k in ("open", "high", "low", "close")]
        if any(x is None or not (x > 0) for x in v):
            continue
        o, h, l, c = v
        d = dt.datetime.fromtimestamp(t + off, dt.timezone.utc).date()
        if d <= END:
            out[d] = (d, o, max(o, h, l, c), min(o, h, l, c), c)
    return [out[d] for d in sorted(out)]


def trades(bars, mode, stop):
    """every trade of one share: (buy day's index, sale day's index, paid, sold, lowest reached / paid - 1, still open)"""
    n = len(bars)
    o, h, l, c = ([b[k] for b in bars] for k in (1, 2, 3, 4))
    cum = [0.0]
    for x in c:
        cum.append(cum[-1] + x)
    sma = [None if t < 24 else (cum[t + 1] - cum[t - 24]) / 25 for t in range(n)]
    out, pos, order = [], None, None  # pos: [buy index, paid, lowest]; order: "buy" / "sell" at the next open

    def close_at(t, price):
        nonlocal pos
        out.append((pos[0], t, pos[1], price, min(pos[2], price) / pos[1] - 1, False))
        pos = None

    for t in range(25, n):
        if mode == "close":
            if order == "sell":
                close_at(t, o[t])
            elif order == "buy":
                pos = [t, o[t], o[t]]
            order = None
            if pos:
                cut = pos[1] * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, min(o[t], cut))
                else:
                    pos[2] = min(pos[2], l[t])
                    if c[t] >= sma[t] * DN:
                        order = "sell"
            if not pos and c[t - 1] > 0.8 * sma[t - 1] * UP and c[t] <= 0.8 * sma[t] * UP:
                order = "buy"
        else:
            s24 = cum[t] - cum[t - 24]
            if pos:
                cut = pos[1] * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, min(o[t], cut))
                elif h[t] >= s24 / 24 * DN:
                    close_at(t, max(o[t], s24 / 24))
                else:
                    pos[2] = min(pos[2], l[t])
            elif c[t - 1] > 0.8 * sma[t - 1] * UP and l[t] <= 0.8 * s24 / 24.2 * UP:
                paid = min(o[t], 0.8 * s24 / 24.2)
                pos = [t, paid, paid]
                cut = paid * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, cut)
                else:
                    pos[2] = l[t]
    if pos:
        out.append((pos[0], n - 1, pos[1], c[-1], pos[2] / pos[1] - 1, True))
    return out


def study(bars):
    c, o = [b[4] for b in bars], [b[1] for b in bars]
    odd = [i for i in range(1, len(c)) if not 0.55 <= c[i] / c[i - 1] <= 1.8]
    rows = []
    for mode, stop in VARIANTS:
        for b, s, paid, sold, low, is_open in trades(bars, mode, stop):
            bad = any(b - 25 <= i <= s for i in odd)
            days = s - b
            rows.append([mode, stop or 0, str(bars[b][0]), str(bars[s][0]), paid, sold, sold / paid - 1, days, low, is_open, bad])
    base = {}
    for r in rows:
        k = r[7]
        if k not in base:
            w = [o[i + k] / o[i] - 1 for i in range(len(o) - k)] if 0 < k < len(o) else []
            base[k] = sum(w) / len(w) if w else 0.0
        r.append(base[k])
    return rows


def cluster_ci(vals, keys, reps=2000):
    """95% of the mean, months drawn again as a whole (falls come in the same weeks for many shares)"""
    g = collections.defaultdict(list)
    for v, k in zip(vals, keys):
        g[k].append(v)
    g = [(sum(x), len(x)) for x in g.values()]
    rnd = random.Random(1)
    m = []
    for _ in range(reps):
        d = rnd.choices(g, k=len(g))
        m.append(sum(x[0] for x in d) / sum(x[1] for x in d))
    m.sort()
    return m[int(0.025 * reps)], m[int(0.975 * reps) - 1]


pc = lambda x: f"{100 * x:+.1f}%"
qt = lambda v, p: sorted(v)[min(len(v) - 1, max(0, math.ceil(p * len(v)) - 1))]


def table(name, u):
    rows = [r for s in u["shares"] for r in s["rows"]]
    years = sum(s["bars"] for s in u["shares"]) / 245
    print(f"\n## {name}: {len(u['shares'])} shares, {years:.0f} share-years of daily bars ({u['note']})")
    print("| timing | stop | trades | won | win rate | a trade, mean [95% by month] | median | won, mean | lost, mean | worst | lowest on the way: median, worst 10%, worst | days: median, 90%, longest | still open (mean now) | against holding at any time [95%] | odd data left out |")
    print("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|")
    for mode, stop in VARIANTS:
        a = [r for r in rows if r[0] == mode and r[1] == (stop or 0)]
        ok = [r for r in a if not r[10]]
        d, op = [r for r in ok if not r[9]], [r for r in ok if r[9]]
        if not d:
            print(f"| {mode} | {stop} | 0 |")
            continue
        ret, key = [r[6] for r in d], [r[2][:7] for r in d]
        win, los = [x for x in ret if x > 0], [x for x in ret if x <= 0]
        lo, hi = cluster_ci(ret, key)
        ex = [r[6] - r[11] for r in d]
        elo, ehi = cluster_ci(ex, key)
        low, days = [r[8] for r in d], [r[7] for r in d]
        print(f"| {mode} | {'none' if stop is None else f'-{stop}%'} | {len(d)} | {len(win)} | {100 * len(win) / len(d):.1f}% | {pc(st.mean(ret))} [{pc(lo)}, {pc(hi)}] | {pc(st.median(ret))} | "
              f"{pc(st.mean(win)) if win else '-'} | {pc(st.mean(los)) if los else '-'} | {pc(min(ret))} | {pc(st.median(low))}, {pc(qt(low, 0.1))}, {pc(min(low))} | "
              f"{st.median(days):.0f}, {qt(days, 0.9)}, {max(days)} | {len(op)} ({pc(st.mean([r[6] for r in op])) if op else '-'}) | {pc(st.mean(ex))} [{pc(elo)}, {pc(ehi)}] | {len(a) - len(ok)} |")
    for mode in ("close", "touch"):
        d = [r for r in rows if r[0] == mode and r[1] == 0 and not r[9] and not r[10]]
        months = collections.Counter(r[2][:7] for r in d)
        top = sum(n for _, n in months.most_common(5))
        have = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] for r in s["rows"]))
        recent = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] and r[2] >= "2021-12-25" for r in s["rows"]))
        print(f"{mode}, no stop: {len(d) / years:.2f} trades a share a year; shares with one ever {have} of {len(u['shares'])}, in the last five years {recent}; "
              f"the five busiest months hold {top} of {len(d)} trades ({', '.join(m for m, _ in months.most_common(5))}), {len(months)} months in all")
        for a, b in (("2000", "2007"), ("2008", "2009"), ("2010", "2019"), ("2020", "2020"), ("2021", "2026")):
            x = [r[6] for r in d if a <= r[2][:4] <= b]
            if x:
                print(f"   bought {a}-{b}: {len(x)} trades, won {100 * sum(v > 0 for v in x) / len(x):.0f}%, a trade {pc(st.mean(x))}, median {pc(st.median(x))}")
        for a, b in ((0, 10), (11, 20), (21, 30), (31, 60), (61, 10**6)):
            x = [r[6] for r in d if a <= r[7] <= b]
            if x:
                print(f"   back at the average within {a}-{b if b < 10**6 else 'more'} days: {len(x)} trades, won {100 * sum(v > 0 for v in x) / len(x):.0f}%, a trade {pc(st.mean(x))}")
        x = [r[6] for r in d]
        if x:
            q = [sum(v <= -k / 100 for v in x) for k in (10, 20, 30, 50)]
            print(f"   lost 10% or more: {q[0]} of {len(x)}, 20%: {q[1]}, 30%: {q[2]}, 50%: {q[3]}; won 10% or more: {sum(v >= 0.1 for v in x)}, 20%: {sum(v >= 0.2 for v in x)}")


def as_yahoo(rows, offset=32400):
    """[(date, o, h, l, c)] in Yahoo's form (tests and walks)"""
    ts = [int(dt.datetime(r[0].year, r[0].month, r[0].day, tzinfo=dt.timezone.utc).timestamp()) for r in rows]
    q = {k: [r[i] for r in rows] for i, k in ((1, "open"), (2, "high"), (3, "low"), (4, "close"))}
    return {"chart": {"result": [{"meta": {"gmtoffset": offset, "instrumentType": "EQUITY"}, "timestamp": ts, "indicators": {"quote": [q]}}]}}


def days_from(d, n):
    out = []
    while len(out) < n:
        if d.weekday() < 5:
            out.append(d)
        d += dt.timedelta(days=1)
    return out


def selftest():
    flat = [(100.0,) * 4] * 40
    mk = lambda tail: [(d, *v) for d, v in zip(days_from(dt.date(2024, 1, 1), 40 + len(tail)), flat + tail)]
    near = lambda a, b: all(x == y or (isinstance(x, float) and abs(x - y) < 1e-9) for x, y in zip(a, b))
    # a close of 79: SMA 99.16, d -20.3% -> bought at the next open 78; the next close 90 is under SMA (99.16*25-100+90)/25 = 98.76, then 99 >= 98.72 -> sold at the next open 97
    b = mk([(95.0, 95.0, 79.0, 79.0), (78.0, 91.0, 77.0, 90.0), (90.0, 99.5, 89.0, 99.0), (97.0, 98.0, 96.0, 97.0)])
    t = trades(b, "close", None)
    assert len(t) == 1 and near(t[0], (41, 43, 78.0, 97.0, 77.0 / 78.0 - 1, False)), t
    # touch: S = 2400, x = 1920 / 24.2 = 79.3388...; low 79 -> bought there; y the next days (2379 / 24 = 99.125; then 2369 / 24 = 98.708...) -> sold on day 42 at 98.7083
    t = trades(b, "touch", None)
    assert len(t) == 1 and near(t[0], (40, 42, 1920 / 24.2, 2369 / 24, 77.0 / (1920 / 24.2) - 1, False)), t
    # a stop of 5%: close: paid 78, stop 74.1; a day that opens at 73 is sold at 73
    b2 = mk([(95.0, 95.0, 79.0, 79.0), (78.0, 80.0, 76.0, 77.0), (73.0, 75.0, 70.0, 74.0), (74.0, 75.0, 73.0, 74.0)])
    t = trades(b2, "close", 5)
    assert len(t) == 1 and near(t[0], (41, 42, 78.0, 73.0, 73.0 / 78.0 - 1, False)), t
    # no stop: still held at the end, at the last close
    t = trades(b2, "close", None)
    assert len(t) == 1 and near(t[0], (41, 43, 78.0, 74.0, 70.0 / 78.0 - 1, True)), t
    # stopped out within the day it was bought (touch): the low 70 is under 0.95 x 79.33
    b3 = mk([(95.0, 95.0, 70.0, 72.0), (72.0, 73.0, 71.0, 72.0)])
    t = trades(b3, "touch", 5)
    assert len(t) == 1 and near(t[0], (40, 40, 1920 / 24.2, 0.95 * 1920 / 24.2, -0.05, False)), t
    # -20% exactly counts; -19.9% does not; after a stop no new buy until the close has been above the line
    b4 = mk([(85.0, 85.0, 79.5, 79.5)] * 3)
    assert trades(b4, "close", None) == [] or trades(b4, "close", None)[0][0] >= 41
    # the price does not come back, the average comes down to it: sold at a loss
    b5 = mk([(95.0, 95.0, 75.0, 75.0)] + [(74.0, 74.5, 73.5, 74.0)] * 30)
    t = trades(b5, "close", None)
    assert len(t) == 1 and not t[0][5] and t[0][3] == 74.0 and t[0][2] == 74.0, t
    r = study(bars_of(as_yahoo(b)))
    assert len(r) == 8 and all(len(x) == 12 for x in r)
    # Yahoo's gaps: a row of nulls is no day, a later row of the same date replaces the first, a day after END is left out
    j = as_yahoo(b)
    q = j["chart"]["result"][0]["indicators"]["quote"][0]
    q["close"][3] = None
    assert len(bars_of(j)) == len(b) - 1
    print("self-test: all right")


def walks(d, n, seed):
    rnd = random.Random(seed)
    os.makedirs(d, exist_ok=True)
    for k in range(n):
        p, rows, vol = 1000.0, [], rnd.choice((0.015, 0.025, 0.04))
        for i, day in enumerate(days_from(dt.date(2018, 1, 1), 1500)):
            crash = rnd.random() < 0.004
            op = p * math.exp(rnd.gauss(0, vol / 3))
            cl = op * math.exp(rnd.gauss(0, vol) - (rnd.uniform(0.1, 0.3) if crash else 0))
            hi, lo = max(op, cl) * math.exp(abs(rnd.gauss(0, vol / 3))), min(op, cl) * math.exp(-abs(rnd.gauss(0, vol / 3)))
            rows.append((day, op, hi, lo, cl))
            p = cl
        json.dump(as_yahoo(rows), open(os.path.join(d, f"W{k:03d}.json"), "w"))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["selftest"]:
        selftest()
    elif a[:1] == ["walks"]:
        walks(a[1], int(a[2]), int(a[3]))
    elif a[:1] == ["trades"]:
        shares, short = [], 0
        for f in sorted(os.listdir(a[1])):
            bars = bars_of(json.load(open(os.path.join(a[1], f))))
            if len(bars) < 250:
                short += 1
                continue
            shares.append({"id": f[:-5], "bars": len(bars), "first": str(bars[0][0]), "last": str(bars[-1][0]), "rows": study(bars)})
        json.dump({"shares": shares, "note": f"{short} more with fewer than 250 bars left out"}, open(a[2], "w"))
        print(f"{len(shares)} shares, {sum(len(s['rows']) for s in shares)} rows, {short} too short")
    elif a[:1] == ["report"]:
        for name, p in (("A, the 22 shares the app lists", a[1]), ("B, Tokyo shares at random", a[2])):
            table(name, json.load(open(p)))
    else:
        sys.exit(__doc__)
