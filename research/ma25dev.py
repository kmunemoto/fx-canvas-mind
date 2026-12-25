#!/usr/bin/env python3
"""The owner's picture (2026-12-25): buy a share 20% under its 25-day average, sell when it is back at the average, "if it goes wrong, sell at once".
Does it work? Counted on Yahoo's daily bars, 2000-01-01 to 2026-12-24. Research only: nothing of the app is changed by it.

RULE, written before any number was seen (late and wait were added later, as they say). SMA = the mean of the last 25 closes, the day's own included; d = close / SMA - 1.
 close  judged at the day's close, done at the next day's open: buy after the first close with d <= -20% (the close before it: d > -20%); sell after the first close >= SMA.
 touch  done at the price itself: buy when the day's low reaches the price x at which d would be -20% (x = 0.8 S / 24.2, S = the 24 closes before the day; the close
        before has d > -20%), at x or at a lower open; sell from the next day on when the high reaches the average (y = S / 24), at y or at a higher open.
 late   (added after the second run) the same signals as close, but filled a whole session later, at the close of the day after: is the gain only in an open nobody could get?
        the sale is judged from the day after the buy. No stop.
 wait   (added after the third run) the owner never sells at a loss, but close does, when the average comes down to the price before the price is back: some 3 trades in 10. So: the
        buys of close; sold at the next open after a close that is at the average or over it AND at the price paid or over it, if that open is at the price paid or over it too;
        else held on. No stop. Every sale is a gain by construction, on any series: what this row says is what is still open, how deep it went, and how long it took.
 stops  none; or 5, 10, 20% under the price paid: when a day's low reaches it, at the stop or at a lower open (a day that reaches both the stop and the average: the stop).
 A share is held once at a time: a signal that comes while it is held buys nothing. A position still held at the end is valued at the last close and counted apart.
 No costs, no tax, no dividends.
UNIVERSES  A: the 22 shares the app lists (today's big companies: chosen with hindsight). B: Tokyo codes drawn at random (seed 25), those Yahoo has as shares.
 C (added after the third run: the eight US shares of A are too few to say anything): US tickers of three letters drawn at random (seed 26), those Yahoo has as shares.
 All hold only shares listed today: companies that failed are missing, which flatters a rule that buys falls, and wait most of all.
ODD DATA  a close more than 45% under or 80% over the close before it (a split not adjusted, a wrong row): a trade whose bars, from 25 before the buy to the sale, hold one is left
 out and counted. A real crash of that size goes out with them (the one in A was one, seen on another source's bars; the US has no daily limits, so C may hold more), so since
 the fourth run the numbers with these trades in, as they stand, are printed too.
COMPARISON  each closed trade against the mean over all days of the same share's change over the same number of days, open to open (what holding it at any time gave), stretches
 that hold an odd day left out (the first run, 51756650106, had them in: B's comparison was too high, some +5% for 18 days). Not for wait, which picks its own day to sell.
Added after the first run, whose trades came out better than chance, to doubt them: SHUFFLED, the same shares with their days (each day's moves from the close before) put in a
 random order, odd days out: same moves, same drift, no memory; what the rule makes of them is what it makes of nothing. SIGNS (added after the second run), the same
 shares with each day's moves mirrored or not by the toss of a coin (a move x of the close before becomes 2 - x, the high and the low change place), the days in their real
 order: calm and wild weeks stay where they were, only the direction is chance, and a day's mean move is 0; days with a high of 1.9 times the close before or more, or (since the
 fourth run) a close more than 45% over it, left out: mirrored, they would be odd days, and only their losing trades would go. TURNOVER, the median of close x volume over the
 25 days before the buy. MONTHS, the mean of each month's trades, months counted alike.
OTHER DROPS (chosen before their numbers were seen; they decide nothing): the shares at -10, -15, -25, -30% (is -20% a lucky number?), and the app's six currency pairs and gold at -5%,
 because -20% was met there once in some 20 years (second run); -5% is this file's choice, not the picture's. Rules close and wait, no stop. FX and gold: buying only, no swap,
 no spread.
FILLS (added after the third run)  trades bought or sold on a day without volume; on a day of one single price on the wrong side (locked at the limit: up when buying, down when selling);
 at an open more than 45% under or 80% over the close before: how many, and the numbers without them.
"Lowest on the way" is the lowest low while held (the sale's price too, never above 0), the open trades' too; beside it the same with closes only, which one wrong low cannot make.
Every "reaches" and "back at" is taken with a billionth to spare (1e-9), so that rounding decides nothing.
Printed: counts and percentages over all shares of a universe, never a price, a symbol or a share's own result. ma25dev-check.ts, written apart, must give the same trades.

usage: python3 -I ma25dev.py trades DIR OUT.json [DROP]   every trade (not to be printed or kept); with a DROP (5, 10, ...) only the rules close and wait, without a stop
       python3 -I ma25dev.py report NAME=FILE.json ...                the tables
       python3 -I ma25dev.py shuffle DIR OUT_DIR TIMES SEED           shuffled files in Yahoo's form
       python3 -I ma25dev.py signs DIR OUT_DIR TIMES SEED             the same with the signs tossed
       python3 -I ma25dev.py fx DIR                   currency pairs and gold: does a close ever stand 20% under the average?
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
VARIANTS = [(m, s) for m in ("close", "touch") for s in STOPS] + [("late", None), ("wait", None)]
PLAIN = [("close", None), ("wait", None)]  # with another drop


def bars_of(j):
    """[(date, open, high, low, close, volume)] of a Yahoo answer, up to END, a day once"""
    r = j["chart"]["result"][0]
    off = r["meta"].get("gmtoffset", 0)
    q = r["indicators"]["quote"][0]
    out = {}
    for i, t in enumerate(r.get("timestamp") or []):
        v = [q[k][i] for k in ("open", "high", "low", "close")]
        if any(x is None or not (x > 0) for x in v):
            continue
        o, h, l, c = v
        # an hour more: Yahoo gives today's offset for every day, and a summer midnight in London or New York would fall on the day before
        d = dt.datetime.fromtimestamp(t + off + 3600, dt.timezone.utc).date()
        if d <= END:
            out[d] = (d, o, max(o, h, l, c), min(o, h, l, c), c, (q.get("volume") or {i: 0})[i] or 0)
    return [out[d] for d in sorted(out)]


def averages(bars):
    """the mean of the last 25 closes, the day's own included, and the sum of the 24 before the day. Each summed anew: in a running total a share whose old prices, adjusted for its
    many joinings, stand millions of times over today's would lose its last digits"""
    c = [b[4] for b in bars]
    return [None if t < 24 else math.fsum(c[t - 24:t + 1]) / 25 for t in range(len(c))], [None if t < 24 else math.fsum(c[t - 24:t]) for t in range(len(c))]


def trades(bars, mode, stop, drop=20, known=None):
    """every trade of one share: (buy day's index, sale day's index, paid, sold, lowest reached / paid - 1, still open)"""
    n, f = len(bars), (100 - drop) / 100
    o, h, l, c = ([b[k] for b in bars] for k in (1, 2, 3, 4))
    sma, before = known or averages(bars)
    out, pos, order = [], None, None  # pos: [buy index, paid, lowest]; order: "buy" / "sell" at the next open

    def close_at(t, price):
        nonlocal pos
        out.append((pos[0], t, pos[1], price, min(pos[2], price) / pos[1] - 1, False))
        pos = None

    for t in range(25, n):
        if mode != "touch":
            late, bought = mode == "late", False
            if order == "sell":
                if late:
                    pos[2] = min(pos[2], l[t])
                if mode != "wait" or o[t] >= pos[1] * DN:
                    close_at(t, c[t] if late else o[t])
            elif order == "buy":
                paid = c[t] if late else o[t]
                pos, bought = [t, paid, paid], late
            order = None
            if pos and not bought:
                cut = pos[1] * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, min(o[t], cut))
                else:
                    pos[2] = min(pos[2], l[t])
                    if c[t] >= sma[t] * DN and (mode != "wait" or c[t] >= pos[1] * DN):
                        order = "sell"
            if not pos and c[t - 1] > f * sma[t - 1] * UP and c[t] <= f * sma[t] * UP:
                order = "buy"
        else:
            s24 = before[t]
            if pos:
                cut = pos[1] * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, min(o[t], cut))
                elif h[t] >= s24 / 24 * DN:
                    close_at(t, max(o[t], s24 / 24))
                else:
                    pos[2] = min(pos[2], l[t])
            elif c[t - 1] > f * sma[t - 1] * UP and l[t] <= f * s24 / (25 - f) * UP:
                paid = min(o[t], f * s24 / (25 - f))
                pos = [t, paid, paid]
                cut = paid * (1 - stop / 100) if stop else None
                if cut is not None and l[t] <= cut * UP:
                    close_at(t, cut)
                else:
                    pos[2] = l[t]
    if pos:
        out.append((pos[0], n - 1, pos[1], c[-1], pos[2] / pos[1] - 1, True))
    return out


def odd_days(bars):
    c = [b[4] for b in bars]
    return [i for i in range(1, len(c)) if not 0.55 <= c[i] / c[i - 1] <= 1.8]


def study(bars, drop=None):
    """a row for every trade: mode, stop, day bought, day sold, paid, sold at, gain, days, lowest, still open, odd data ("" or the first odd day's kind and time), the comparison,
    turnover, lowest by closes, marks (q: a day without volume, s: one single price on the wrong side, w: an odd open; on the day bought or sold)"""
    _, o, h, l, c, v = ([b[k] for b in bars] for k in range(6))
    odd = odd_days(bars)
    upto = [0] * (len(bars) + 1)  # odd days before index i
    for i in range(len(bars)):
        upto[i + 1] = upto[i] + (i in odd)
    rows, base, known = [], {}, averages(bars)
    for mode, stop in VARIANTS if drop is None else PLAIN:
        for b, s, paid, sold, low, is_open in trades(bars, mode, stop, drop or 20, known):
            bad = next((f"{'fall' if c[i] < c[i - 1] else 'rise'} {'before' if i < b else 'held'}" for i in odd if b - 25 <= i <= s), "")
            k = s - b
            if k not in base:
                w = [o[i + k] / o[i] - 1 for i in range(len(o) - k) if upto[i + k + 1] == upto[i]] if 0 < k < len(o) else []
                base[k] = sum(w) / len(w) if w else 0.0
            closes = c[b + (mode == "late"):s + 1 if is_open else s]
            lowc = min([paid] + closes + ([] if is_open else [sold])) / paid - 1
            ends = [(b, 1)] if is_open else [(b, 1), (s, -1)]
            marks = ("q" if any(not v[i] for i, _ in ends) else "") + ("s" if any(h[i] == l[i] and side * (o[i] - c[i - 1]) > 0 for i, side in ends) else "") + \
                    ("w" if any(not 0.55 <= o[i] / c[i - 1] <= 1.8 for i, _ in ends) else "")
            rows.append([mode, stop or 0, str(bars[b][0]), str(bars[s][0]), paid, sold, sold / paid - 1, k, low, is_open, bad, base[k],
                         st.median(x[4] * x[5] for x in bars[b - 25:b]), lowc, marks])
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


HEAD = ("timing | stop | sold | won | win rate | a trade, mean [95% by month] | median | won, mean | lost, mean | worst, best | lowest on the way (the open ones too): median, worst 10%, worst; "
        "worst by closes | days to the sale: median, mean, 90%, longest | still open | all, the open ones at the last close: won, a trade | against holding at any time [95%] | odd data left out")


def cells(label, a):
    """one row of the table: the trades a, of one timing and stop"""
    ok = [r for r in a if not r[10]]
    d, op = [r for r in ok if not r[9]], [r for r in ok if r[9]]
    if not d:
        return f"| {label} | 0 |"
    ret, key, ex, days = [r[6] for r in d], [r[2][:7] for r in d], [r[6] - r[11] for r in d], [r[7] for r in d]
    win, los, every, low = [x for x in ret if x > 0], [x for x in ret if x <= 0], [r[6] for r in ok], [r[8] for r in ok]
    (lo, hi), (elo, ehi) = cluster_ci(ret, key), cluster_ci(ex, key)
    held = [r[7] for r in op]
    still = f"{len(op)}" + (f" (now {pc(st.mean([r[6] for r in op]))}, the worst {pc(min(r[6] for r in op))}, under water {sum(r[6] < 0 for r in op)}; held {st.median(held):.0f} days, the longest {max(held)})" if op else "")
    return (f"| {label} | {len(d)} | {len(win)} | {100 * len(win) / len(d):.1f}% | {pc(st.mean(ret))} [{pc(lo)}, {pc(hi)}] | {pc(st.median(ret))} | {pc(st.mean(win)) if win else '-'} | "
            f"{pc(st.mean(los)) if los else '-'} | {pc(min(ret))}, {pc(max(ret))} | {pc(st.median(low))}, {pc(qt(low, 0.1))}, {pc(min(low))}; {pc(min(r[13] for r in ok))} | "
            f"{st.median(days):.0f}, {st.mean(days):.0f}, {qt(days, 0.9)}, {max(days)} | {still} | {100 * sum(x > 0 for x in every) / len(every):.1f}%, {pc(st.mean(every))} | "
            f"{'-' if a[0][0] == 'wait' else f'{pc(st.mean(ex))} [{pc(elo)}, {pc(ehi)}]'} | {len(a) - len(ok)} |")


won = lambda v: f"{len(v)} trades, won {sum(x > 0 for x in v)} ({100 * sum(x > 0 for x in v) / len(v):.0f}%), a trade {pc(st.mean(v))}, median {pc(st.median(v))}" if v else "0 trades"


def groups(name):
    """the parts of a universe that get a row of their own: name, which share (by its id), which trade"""
    tokyo, gold, any_ = lambda i: i.split("_")[0].endswith(".T"), lambda i: i.startswith("GC=F"), lambda r: True
    if name.startswith("FX"):
        return [("the six pairs", lambda i: not gold(i), any_), ("gold", gold, any_)]
    if name.startswith(("A,", "shuffled A")):
        return [("the US ones", lambda i: not tokyo(i), any_), ("the Tokyo ones", tokyo, any_)]
    if name.startswith("B,"):
        return [("under 10 million yen a day", None, lambda r: r[12] < 1e7), ("10 to 100 million yen", None, lambda r: 1e7 <= r[12] < 1e8), ("100 million yen or more", None, lambda r: r[12] >= 1e8)]
    if name.startswith("C,"):
        return [("under 1 million dollars a day", None, lambda r: r[12] < 1e6), ("1 to 10 million dollars", None, lambda r: 1e6 <= r[12] < 1e7), ("10 million dollars or more", None, lambda r: r[12] >= 1e7)]
    return []


def table(name, u):
    of = lambda mode, stop, share=None, trade=None: [r for s in u["shares"] if share is None or share(s["id"]) for r in s["rows"] if r[0] == mode and r[1] == (stop or 0) and (trade is None or trade(r))]
    if u.get("drop"):
        name += f", at -{u['drop']:g}%"
    years = sum(s["bars"] for s in u["shares"]) / 245
    print(f"\n## {name}: {len(u['shares'])} shares, {years:.0f} share-years of daily bars ({u['note']}; {sum(s['last'] < '2026-12-01' for s in u['shares'])} whose last bar is before December 2026)")
    print(f"| {HEAD} |\n|{'---|' * (HEAD.count('|') + 1)}")
    for mode, stop in PLAIN if u.get("drop") else VARIANTS:
        print(cells(f"{mode} | {'none' if stop is None else f'-{stop}%'}", of(mode, stop)))
    for mode, _ in PLAIN:
        for w, share, trade in groups(name):
            print(cells(f"{mode}, {w} | none", of(mode, None, share, trade)))
    for mode in ("close", "touch", "late", "wait") if not u.get("drop") else ("close", "wait") if name.startswith("FX") else ():
        a = of(mode, None)
        ok = [r for r in a if not r[10]]
        d = [r for r in ok if not r[9]]
        if not d:
            continue
        months = collections.Counter(r[2][:7] for r in d)
        top = sum(n for _, n in months.most_common(5))
        have = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] for r in s["rows"]))
        recent = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] and r[2] >= "2021-12-25" for r in s["rows"]))
        print(f"\n{mode}, no stop: {len(ok) / years:.2f} trades a share a year; shares with one ever {have} of {len(u['shares'])}, in the last five years {recent}; "
              f"the five busiest months hold {top} of {len(d)} trades ({', '.join(m for m, _ in months.most_common(5))}), {len(months)} months in all")
        for x, y in (("2000", "2007"), ("2008", "2009"), ("2010", "2019"), ("2020", "2020"), ("2021", "2026")):
            v, n = [r[6] for r in d if x <= r[2][:4] <= y], [r[6] for r in ok if r[9] and x <= r[2][:4] <= y]
            print(f"   bought {x}-{y}: {won(v)}" + (f"; still open {len(n)}, now {pc(st.mean(n))}" if n else ""))
        for x, y in ((0, 10), (11, 20), (21, 30), (31, 60), (21, 10**6), (61, 10**6), (246, 10**6), (736, 10**6), (1226, 10**6)) if mode == "wait" else ((0, 10), (11, 20), (21, 30), (31, 60), (61, 10**6), (21, 10**6)):
            v, n = [r[6] for r in d if x <= r[7] <= y], sum(r[9] and x <= r[7] <= y for r in ok)
            if v or n:
                print(f"   days to the sale {x}-{y if y < 10**6 else 'more'}: {won(v)}" + (f"; and {n} still open after as many days" if n else ""))
        m = collections.defaultdict(list)
        for r in d:
            m[r[2][:7]].append(r[6])
        mm, x = [st.mean(v) for v in m.values()], [r[6] for r in d]
        print(f"   by month bought: {len(mm)} months, {sum(v > 0 for v in mm)} with a gain on average, the mean of the months {pc(st.mean(mm))}, their median {pc(st.median(mm))}")
        print(f"   lost 10% or more: {sum(v <= -0.1 for v in x)} of {len(x)}, 20%: {sum(v <= -0.2 for v in x)}, 30%: {sum(v <= -0.3 for v in x)}, 50%: {sum(v <= -0.5 for v in x)}; "
              f"won 10% or more: {sum(v >= 0.1 for v in x)}, 20%: {sum(v >= 0.2 for v in x)}, 50%: {sum(v >= 0.5 for v in x)}, 100%: {sum(v >= 1 for v in x)}")
        if mode in ("close", "wait"):
            bad, both, still = collections.Counter(r[10] for r in a if r[10]), [r[6] for r in a if not r[9]], [r[6] for r in a if r[9]]
            print(f"   left out for odd data: {sum(bad.values())} (the first odd day: {', '.join(f'{k} {n}' for k, n in sorted(bad.items())) or '-'}); with them in as they stand: {won(both)}, "
                  f"each gain cut at +100% {pc(st.mean([min(v, 1) for v in both]))}" + (f"; still open {len(still)}, now {pc(st.mean(still))}" if still else ""))
            for k, w in (("q", "on a day without volume"), ("s", "on a day of one single price on the wrong side"), ("w", "at an open more than 45% under or 80% over the close before")):
                n = sum(k in r[14] for r in d)
                print(f"   bought or sold {w}: {n}" + (f"; without them {won([r[6] for r in d if k not in r[14]])}" if n else ""))


def fx(d):
    """how far under its 25-day average each pair's close has stood: percentages and dates, no price"""
    print("\n## Currency pairs and gold: the close against its 25-day average")
    for f in sorted(os.listdir(d)):
        bars = bars_of(json.load(open(os.path.join(d, f))))
        c = [b[4] for b in bars]
        dev = [(c[t] / (sum(c[t - 24:t + 1]) / 25) - 1, bars[t][0]) for t in range(24, len(c))]
        low = []
        for v, day in sorted(dev):
            if all(abs((day - x[1]).days) > 60 for x in low):
                low.append((v, day))
            if len(low) == 4:
                break
        print(f"{f[:-5]}: {len(bars)} days from {bars[0][0]} to {bars[-1][0]}; days at -20% or lower {sum(v <= -0.2 for v, _ in dev)}, -15% {sum(v <= -0.15 for v, _ in dev)}, "
              f"-10% {sum(v <= -0.1 for v, _ in dev)}, -5% {sum(v <= -0.05 for v, _ in dev)}; the lowest (60 days apart): {', '.join(f'{pc(v)} on {day}' for v, day in low)}; "
              f"buys at -20% {len(trades(bars, 'close', None))}")


def as_yahoo(rows, offset=32400):
    """[(date, o, h, l, c)] in Yahoo's form (tests and walks)"""
    ts = [int(dt.datetime(r[0].year, r[0].month, r[0].day, tzinfo=dt.timezone.utc).timestamp()) for r in rows]
    q = {k: [r[i] if len(r) > i else 1000 for r in rows] for i, k in ((1, "open"), (2, "high"), (3, "low"), (4, "close"), (5, "volume"))}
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
    # another drop: a close of 94 is -5.8% under its SMA of 99.76: a buy at -5%, none at -20%
    b7 = mk([(96.0, 96.0, 94.0, 94.0), (94.0, 95.0, 93.0, 94.5), (95.0, 100.0, 95.0, 100.0), (101.0, 101.0, 100.0, 100.0)])
    t = trades(b7, "close", None, 5)
    assert trades(b7, "close", None) == [] and len(t) == 1 and near(t[0], (41, 43, 94.0, 101.0, 93.0 / 94.0 - 1, False)), t
    # -20% exactly counts; -19.9% does not; after a stop no new buy until the close has been above the line
    b4 = mk([(85.0, 85.0, 79.5, 79.5)] * 3)
    assert trades(b4, "close", None) == [] or trades(b4, "close", None)[0][0] >= 41
    # the price does not come back, the average comes down to it: sold at a loss
    b5 = mk([(95.0, 95.0, 75.0, 75.0)] + [(74.0, 74.5, 73.5, 74.0)] * 30)
    t = trades(b5, "close", None)
    assert len(t) == 1 and not t[0][5] and t[0][3] == 74.0 and t[0][2] == 74.0, t
    # late: bought at the close of day 41 (90); judged from day 42 on, whose close 99 is over 98.72: sold at the close of day 43 (97); the lowest on the way is day 42's 89
    t = trades(b, "late", None)
    assert len(t) == 1 and near(t[0], (41, 43, 90.0, 97.0, 89.0 / 90.0 - 1, False)), t
    # wait: bought at 74; the closes stay at 70 until the average is there too: close sells at the open of day 66 at a loss, wait does not; day 71 closes at 76, over both, but day 72 opens
    # at 73, under the price paid: held on; day 72 closes at 77: sold at the open of day 73. Without the last three days it is still held, at 70
    tail = [(95.0, 95.0, 75.0, 75.0), (74.0, 74.0, 69.0, 70.0)] + [(70.0, 71.0, 69.0, 70.0)] * 29
    b8 = mk(tail + [(71.0, 76.0, 71.0, 76.0), (73.0, 77.5, 72.0, 77.0), (78.0, 79.0, 77.0, 78.0)])
    assert near(trades(b8, "close", None)[0], (41, 66, 74.0, 70.0, 69.0 / 74.0 - 1, False)), trades(b8, "close", None)
    t = trades(b8, "wait", None)
    assert len(t) == 1 and near(t[0], (41, 73, 74.0, 78.0, 69.0 / 74.0 - 1, False)), t
    t = trades(mk(tail), "wait", None)
    assert len(t) == 1 and near(t[0], (41, 70, 74.0, 70.0, 69.0 / 74.0 - 1, True)), t
    m = mirrored((1.0, 1.02, 0.95, 0.96, 7))
    assert all(abs(x - y) < 1e-12 for x, y in zip(m, (1.0, 1.05, 0.98, 1.04, 7))), m
    r = study(bars_of(as_yahoo(b)))
    assert len(r) == len(VARIANTS) == 10 and all(len(x) == 15 for x in r) and r[0][12] == 100000.0 and r[0][13] == 0 and all(x[10] == x[14] == "" for x in r), r[0]
    assert [fair((1.0, h, 0.9, c)) for h, c in ((1.5, 1.45), (1.5, 1.46), (1.9, 1.2))] == [True, False, False]
    # the lowest by closes: 70 under a price paid of 74; an odd day before the buy or while held; a buy at one price over the close before, without volume; an open of half the close before
    r = study(bars_of(as_yahoo(b8)))
    assert abs(r[0][13] - (70 / 74 - 1)) < 1e-9 and r[0][8] < r[0][13], r[0]
    kind = lambda tail: [(x[0], x[10], x[14]) for x in study(bars_of(as_yahoo(mk(tail)))) if x[:2] in (["close", 0], ["wait", 0])]
    assert kind([(95.0, 95.0, 50.0, 50.0), (50.0, 51.0, 49.0, 50.0)]) == [("close", "fall before", ""), ("wait", "fall before", "")]
    assert kind([(95.0, 95.0, 79.0, 79.0), (78.0, 160.0, 78.0, 150.0), (150.0, 150.0, 149.0, 150.0)]) == [("close", "rise held", ""), ("wait", "rise held", "")]
    assert kind([(95.0, 95.0, 79.0, 79.0), (85.0, 85.0, 85.0, 85.0, 0)])[0][2] == "qs" and kind([(95.0, 95.0, 79.0, 79.0), (40.0, 80.0, 40.0, 78.0)])[0][2] == "w"
    assert kind([(95.0, 95.0, 79.0, 79.0), (78.0, 78.0, 78.0, 78.0)])[0][2] == ""  # one price, but down: a buyer gets it
    # an odd day (a split not adjusted) is in no stretch of the comparison: flat before and after, so 0
    b6 = bars_of(as_yahoo(mk([(95.0, 95.0, 79.0, 79.0), (78.0, 91.0, 77.0, 90.0), (90.0, 99.5, 89.0, 99.0), (97.0, 98.0, 96.0, 97.0)] + [(97.0, 97.0, 97.0, 97.0)] * 30 + [(970.0, 970.0, 970.0, 970.0)] * 60)))
    assert odd_days(b6) == [74] and abs(study(b6)[0][11]) < 0.02, study(b6)[0]
    # Yahoo's gaps: a row of nulls is no day, a later row of the same date replaces the first, a day after END is left out
    j = as_yahoo(b)
    q = j["chart"]["result"][0]["indicators"]["quote"][0]
    q["close"][3] = None
    assert len(bars_of(j)) == len(b) - 1
    j = as_yahoo([(dt.date(2024, 7, 1), 1.0, 1.0, 1.0, 1.0)], 0)
    j["chart"]["result"][0]["timestamp"][0] += 23 * 3600  # midnight in London on 2 July, read in winter
    assert bars_of(j)[0][0] == dt.date(2024, 7, 2)
    print("self-test: all right")


def mirrored(m):
    """a day's moves (open, high, low, close over the close before; volume) turned over: up as much as it was down"""
    return (2 - m[0], 2 - m[2], 2 - m[1], 2 - m[3], m[4])


def fair(m):
    """may this day be tossed? mirrored, it must neither reach 0 nor be an odd day"""
    return m[1] < 1.9 and m[3] <= 1.45


def shuffle(d, out, times, seed, signs=False):
    """each share's days in a random order (or in their order, each mirrored or not by chance), `times` times: the moves from the close before, odd days out, the first close kept"""
    rnd = random.Random(seed)
    os.makedirs(out, exist_ok=True)
    n = 0
    for f in sorted(os.listdir(d)):
        bars = bars_of(json.load(open(os.path.join(d, f))))
        if len(bars) < 250:
            continue
        odd = set(odd_days(bars))
        moves = [tuple(bars[i][k] / bars[i - 1][4] for k in (1, 2, 3, 4)) + (bars[i][5],) for i in range(1, len(bars)) if i not in odd]
        if signs:
            moves = [m for m in moves if fair(m)]
        for t in range(times):
            if signs:
                order = [mirrored(m) if rnd.random() < 0.5 else m for m in moves]
            else:
                rnd.shuffle(moves)
                order = moves
            p, rows = bars[0][4], []
            for day, m in zip((b[0] for b in bars[1:]), order):
                rows.append((day, p * m[0], p * m[1], p * m[2], p * m[3], m[4]))
                p *= m[3]
            json.dump(as_yahoo(rows, 0), open(os.path.join(out, f"{f[:-5]}_{t}.json"), "w"))
            n += 1
    print(f"{n} series with {'the signs tossed' if signs else 'the days shuffled'}")


def walks(d, n, seed):
    """made-up shares for the check: crashes, days of one price, days without volume, a jump to half or double that no split explains"""
    rnd = random.Random(seed)
    os.makedirs(d, exist_ok=True)
    for k in range(n):
        p, rows, vol = 1000.0, [], rnd.choice((0.015, 0.025, 0.04))
        for i, day in enumerate(days_from(dt.date(2018, 1, 1), 1500)):
            crash = rnd.random() < 0.004
            op = p * math.exp(rnd.gauss(0, vol / 3)) * (rnd.choice((0.5, 2)) if rnd.random() < 0.0007 else 1)
            cl = op * math.exp(rnd.gauss(0, vol) - (rnd.uniform(0.1, 0.3) if crash else 0))
            hi, lo = max(op, cl) * math.exp(abs(rnd.gauss(0, vol / 3))), min(op, cl) * math.exp(-abs(rnd.gauss(0, vol / 3)))
            if rnd.random() < 0.02:
                op = hi = lo = cl
            rows.append((day, op, hi, lo, cl, 0 if rnd.random() < 0.02 else rnd.randint(1, 10**6)))
            p = cl
        json.dump(as_yahoo(rows), open(os.path.join(d, f"W{k:03d}.json"), "w"))


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["selftest"]:
        selftest()
    elif a[:1] == ["walks"]:
        walks(a[1], int(a[2]), int(a[3]))
    elif a[:1] == ["fx"]:
        fx(a[1])
    elif a[:1] in (["shuffle"], ["signs"]):
        shuffle(a[1], a[2], int(a[3]), int(a[4]), a[0] == "signs")
    elif a[:1] == ["trades"]:
        shares, short, drop = [], 0, float(a[3]) if len(a) > 3 else None
        for f in sorted(os.listdir(a[1])):
            bars = bars_of(json.load(open(os.path.join(a[1], f))))
            if len(bars) < 250:
                short += 1
                continue
            shares.append({"id": f[:-5], "bars": len(bars), "first": str(bars[0][0]), "last": str(bars[-1][0]), "rows": study(bars, drop)})
        json.dump({"shares": shares, "drop": drop, "note": f"{short} more with fewer than 250 bars left out"}, open(a[2], "w"))
        print(f"{len(shares)} shares, {sum(len(s['rows']) for s in shares)} rows, {short} too short")
    elif a[:1] == ["report"]:
        for x in a[1:]:
            name, p = x.rsplit("=", 1)
            table(name, json.load(open(p)))
    else:
        sys.exit(__doc__)
