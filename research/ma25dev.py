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
        signals of close (one that comes while the share is still held buys nothing, so there are fewer buys); sold at the next open after a close that is at the average or over it
        AND at the price paid or over it, if that open is at the price paid or over it too; else held on. No stop. No sale is at a loss, by construction, on any series (one at the
        price paid exactly is 0% and not counted as won): what this row says is what is still open on the last day, how deep it went, and how long it took.
 stops  none; or 5, 10, 20% under the price paid: when a day's low reaches it, at the stop or at a lower open (a day that reaches both the stop and the average: the stop).
 A share is held once at a time: a signal that comes while it is held buys nothing. A position still held at the end is valued at the last close and counted apart.
 No costs, no tax, no dividends. Days in the order of their dates, a later row of the same date in place of the earlier, a row without a price no day; under 250 days a share is left out.
UNIVERSES  A: the 22 shares the app lists (today's big companies: chosen with hindsight). B: Tokyo codes drawn at random (seed 25), those Yahoo has as shares.
 C (added after the third run: the eight US shares of A are too few to say anything): US tickers of three letters drawn at random (seed 26), those Yahoo has as shares.
 All hold only shares listed today: companies that failed are missing, which flatters a rule that buys falls, and wait most of all.
ODD DATA  a close more than 45% under or 80% over the close before it (a split not adjusted, a wrong row): a trade whose bars, from 25 before the buy to the sale, hold one is left
 out and counted. A real crash of that size goes out with them (the one in A was one, seen on another source's bars; the US has no daily limits, so C may hold more), so since
 the fourth run the numbers with these trades in, as they stand, are printed too. wait holds for years, so of its trades it is rather the stuck ones that meet an odd day, and while
 such a trade is held the share buys nothing else: leaving them out flatters it. So since the fifth run every row says how many of those left out are still open and where they stand,
 and the numbers are given with the trades back in that met their first odd day only while held: valued at the last close before that day (right when the odd day is a fault of the
 data), and as they stand, each gain cut at +100% (right when it is real). A trade never sold counts as held on, also after the share's bars have ended.
COMPARISON  each closed trade against the mean over all days of the same share's change over the same number of days, open to open (what holding it at any time gave), stretches
 that hold an odd day left out (the first run, 51756650106, had them in: B's comparison was too high, some +5% for 18 days). Not for wait: its sales are never losses, so the
 difference would say nothing; and since it holds longer, a market that rises lifts it more: it is to be read against the shuffled days, not against close.
Added after the first run, whose trades came out better than chance, to doubt them: SHUFFLED, the same shares with their days (each day's moves from the close before) put in a
 random order, odd days out: same moves, same drift, no memory; what the rule makes of them is what it makes of nothing. SIGNS (added after the second run), the same
 shares with each day's moves mirrored or not by the toss of a coin (a move x of the close before becomes 2 - x, the high and the low change place), the days in their real
 order: calm and wild weeks stay where they were, only the direction is chance, and a day's mean move is 0; days with a high of 1.9 times the close before or more, or (since the
 fourth run) a close more than 45% over it, left out: mirrored, they would be odd days, and only their losing trades would go. TURNOVER, the median of close x volume over the
 25 days before the buy. MONTHS, the mean of each month's trades, months counted alike.
 TOSSED TOGETHER (added after the fourth run): SHUFFLED and SIGNS draw for each share apart, so the days on which all shares fall together are gone, and chance looks steadier than it is.
 Here one coin a day turns that day over for all shares of the universe or for none, each day at its own date; a Tokyo day takes the coin of the weekday before it, because Tokyo opens on
 what the US did the day before. Close and wait only: the range of 100 rounds, and how many of them did as well as the real days; of A the US and the Tokyo shares apart too.
 As it is since the eighth run: when turned, a move x becomes g / x and the high and the low change place, g being the square of the share's own mean day in ratios: a fall of 20%
 becomes a rise of some 25%, as many times over the mean day as it was under it. Only the direction of a day is chance: how far it goes stays at its date. Then all days of a share in
 a round are moved by one small factor, so that the share ends where its real days end without those that are out: its rise over the years is kept. A day is out if, as it is or
 turned, it is odd or has a low at a tenth of the close before, or comes within 2% of that (kept: closes from 0.561 to 1.7647 times the close before, lows over 0.102); the first g is
 taken from all days that are not odd, the next from those that are left, until no more go, and a day once out stays out. In one more round, -1, no day is turned: the real days
 without those that are out. It is what the rounds are to be compared with, for where the direction of a day is chance, it is a round like any other. On some 5,000 made-up markets
 whose wild weeks come at any time, the real days beat all rounds as often as is due, or less often. Where days get much wilder after a fall, a rule without any power can beat every
 round in the win rate, and in the gain a trade by some 1.2 points at most (made-up markets of the size of B; 4.3 in small ones): so read the gain a trade first, and by how much it leads.
 Before that: in the fifth run (51778288128, 20 rounds) x became 2 - x, which takes away the rise of the shares, so that a market that only rises could look like a rule that works;
 in the sixth and the seventh (51786234191, 51788881233) g - x, g being twice the mean day, which keeps the rise, but is a little kind to the rule if days are even in ratios, gives
 each round another rise by luck, and left the days up by 45 to 80% on the real side alone.
 WHAT THE COIN CANNOT SEE: it turns the days of shares that are still listed. If shares that have fallen far rise a little faster, as pay for the risk that they fail, and those that
 did fail are missing, a rule without any power can beat every round (seen on made-up markets with a quarter of the companies missing). So the last column says how many trades more, each
 a total loss, for every 100 it would take to bring the real days down to the best round.
 A sale at exactly the price paid counts as not won everywhere in this print; real prices stand on ticks and have such sales, tossed ones hardly ever, so here the win rate stands
 also without the trades at exactly the price paid, sold or still open: that is the one to compare. One row alone says little: where there is nothing to find, about 1 row in 100 shows 0 of 100 all the same.
OTHER DROPS (chosen before their numbers were seen; they decide nothing): the shares at -10, -15, -25, -30% (is -20% a lucky number?), and the six currency pairs the app's mails watch and gold at -5%,
 because -20% was met there once in some 20 years (second run); -5% is this file's choice, not the picture's. Rules close and wait, no stop. FX and gold: buying only, no swap,
 no spread.
FILLS (added after the third run)  trades bought or sold on a day without volume; on a day of one single price on the wrong side (locked at the limit: up when buying, down when selling);
 at an open more than 45% under or 80% over the close before: how many, and the numbers without them.
"Lowest on the way" is the lowest low while held (the sale's price too, never above 0), the open trades' too; beside it the same with closes only, which one wrong low cannot make.
Every "reaches" and "back at" is taken with a billionth to spare (1e-9), so that rounding decides nothing.
Printed: counts and percentages over all shares of a universe, never a price or one share's own result; only the currency pairs and gold are named and shown one by one.
ma25dev-check.ts, written apart, must give the same trades.

usage: python3 -I ma25dev.py trades DIR OUT.json [DROP]   every trade (not to be printed or kept); with a DROP (5, 10, ...) only the rules close and wait, without a stop
       python3 -I ma25dev.py report NAME=FILE.json ...                the tables
       python3 -I ma25dev.py shuffle DIR OUT_DIR TIMES SEED           shuffled files in Yahoo's form
       python3 -I ma25dev.py signs DIR OUT_DIR TIMES SEED             the same with the signs tossed
       python3 -I ma25dev.py together DIR OUT_DIR TIMES SEED FIRST    one coin a day for all shares: the rounds FIRST, FIRST + 1, ...; in round -1 no day is turned
       python3 -I ma25dev.py rounds NAME=REAL.json OUT.json ...       the trades of these rounds beside the real ones and those of round -1
       python3 -I ma25dev.py fx DIR OUT.json          currency pairs and gold: does a close ever stand 20% under the average? (OUT.json: their trades, without a DROP)
       python3 -I ma25dev.py selftest                 cases worked out by hand
       python3 -I ma25dev.py walks DIR N SEED         made-up files in Yahoo's form
"""
import collections
import contextlib
import datetime as dt
import functools
import io
import itertools
import json
import math
import os
import random
import statistics as st
import sys
import tempfile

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


def mean_day(bars):
    """the mean change from close to close, odd days out"""
    odd = set(odd_days(bars))
    return st.fmean(bars[i][4] / bars[i - 1][4] for i in range(1, len(bars)) if i not in odd) - 1


def study(bars, drop=None):
    """a row for every trade: mode, stop, day bought, day sold, paid, sold at, gain, days, lowest, still open, odd data ("" or the first odd day's kind and time), the comparison,
    turnover, lowest by closes, marks (q: a day without volume, s: one single price on the wrong side, w: an odd open; on the day bought or sold), and if the first odd day came
    while held, the gain at the last close before it (at the price paid if it is the day bought), else None"""
    _, o, h, l, c, v = ([b[k] for b in bars] for k in range(6))
    odd = odd_days(bars)
    upto = [0] * (len(bars) + 1)  # odd days before index i
    for i in range(len(bars)):
        upto[i + 1] = upto[i] + (i in odd)
    rows, base, known = [], {}, averages(bars)
    for mode, stop in VARIANTS if drop is None else PLAIN:
        for b, s, paid, sold, low, is_open in trades(bars, mode, stop, drop or 20, known):
            bad = next((f"{'fall' if c[i] < c[i - 1] else 'rise'} {'before' if i < b else 'held'}" for i in odd if b - 25 <= i <= s), "")
            i = next((i for i in odd if b - 25 <= i <= s), 0)
            unsold = (c[i - 1] if i > b else paid) / paid - 1 if bad.endswith("held") else None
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
                         st.median(x[4] * x[5] for x in bars[b - 25:b]), lowc, marks, unsold])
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


LEGEND = """How to read the tables. Won, win rate and "a trade" are of the trades sold; "all" has the open ones too, at the last close. wait never sells under the price paid, so its win rate and its mean say
nothing by themselves: read "still open" and "all", and since it holds longer and a rising market lifts it more, read it against the shuffled days and the coin's rounds, not against close. "Added up" grows with the number of shares, and a made-up set holds each share several times: compare it only within a set. Days are trading days (245 a year). "now" is a mean, at the last close. Companies that are no longer traded are missing, which flatters every row, and
wait most of all. A trade with a close more than 45% under or 80% over the one before, from 25 days before the buy to the sale, is left out: it stands in the last column and in the
lines that say so, nowhere else."""
HEAD = ("timing | stop | sold | won | win rate | a trade, mean [95% by month; none for wait, or under ten months] | median | won, mean | lost, mean | worst, best | "
        "lowest on the way (the open ones too): median, worst 10%, worst; worst by closes | days to the sale (the sold ones only): median, mean, 90%, longest | still open | "
        "all, the open ones at the last close: won, a trade, added up (1 = the stake of one trade) | against holding at any time [95%] | odd data left out")
EVEN = 1e-9  # a sale at the price paid: neither won nor lost


def part(k, n):
    """k of n in percent, never 100 or 0 when it is not exactly that"""
    return f"{min(max(100 * k / n, 0.1), 99.9) if 0 < k < n else 100 * k / n:.1f}%"


def now(v):
    return f"now {pc(st.mean([r[6] for r in v]))}"


def cells(label, a):
    """one row of the table: the trades a, of one timing and stop"""
    ok, out = [r for r in a if not r[10]], [r for r in a if r[10]]
    d, op, gone = [r for r in ok if not r[9]], [r for r in ok if r[9]], [r for r in out if r[9]]
    left = f"{len(out)}" + (f" ({len(out) - len(gone)} sold, {len(gone)} still open, {now(gone)})" if gone else "")
    if not ok:
        return f"| {label} | 0 |{' - |' * 12} {left} |"
    ret, key, days, held = [r[6] for r in d], [r[2][:7] for r in d], [r[7] for r in d], [r[7] for r in op]
    win, los, every, low = [x for x in ret if x > EVEN], [x for x in ret if x < -EVEN], [r[6] for r in ok], [r[8] for r in ok]
    even, wait = len(d) - len(win) - len(los), a[0][0] == "wait"
    ci = lambda v: "" if wait or len(set(key)) < 10 else " [%s, %s]" % tuple(map(pc, cluster_ci(v, key)))
    still = f"{len(op)}" + (f" ({now(op)}, the worst {pc(min(r[6] for r in op))}, under water {sum(r[6] < 0 for r in op)}; held {st.median(held):.0f} days in the median, the longest {max(held)})" if op else "")
    sold = (f"{len(win)} | {part(len(win), len(d))} | {pc(st.mean(ret))}{ci(ret)} | {pc(st.median(ret))} | {pc(st.mean(win)) if win else '-'} | {pc(st.mean(los)) if los else '-'}"
            f"{f' ({even} at the price paid)' if even else ''} | {pc(min(ret))}, {pc(max(ret))}") if d else "- | - | - | - | - | - | -"
    ex = [r[6] - r[11] for r in d]
    return (f"| {label} | {len(d)} | {sold} | {pc(st.median(low))}, {pc(qt(low, 0.1))}, {pc(min(low))}; {pc(min(r[13] for r in ok))} | "
            f"{f'{st.median(days):.0f}, {st.mean(days):.0f}, {qt(days, 0.9)}, {max(days)}' if d else '-'} | {still} | {part(sum(x > EVEN for x in every), len(every))}, {pc(st.mean(every))}, {sum(every):+.1f} | "
            f"{'-' if wait or not d else pc(st.mean(ex)) + ci(ex)} | {left} |")


def won(v):
    n, even = sum(x > EVEN for x in v), sum(abs(x) <= EVEN for x in v)
    return f"{len(v)} trades, won {n} ({part(n, len(v))}){f', {even} at the price paid' if even else ''}, a trade {pc(st.mean(v))}, median {pc(st.median(v))}" if v else "0 trades"


def sold_within(d, op, days=(20, 60, 245, 735, 1225)):
    """of all bought, the part sold within so many days, the open ones counted for as long as they were watched (Kaplan and Meier)"""
    sales, watched, left, steps = collections.Counter(r[7] for r in d), [r[7] for r in d + op], 1.0, []
    for k in sorted(sales):
        left *= 1 - sales[k] / sum(x >= k for x in watched)
        steps.append((k, left))
    return [1 - next((v for k, v in reversed(steps) if k <= x), 1.0) for x in days]


def within(d, op, days=(20, 60, 245, 735, 1225)):
    """sold_within in words; as long as a trade is open, no figure for a time that no trade was watched for, and none that says all were sold"""
    n = [sum(r[7] >= k for r in d + op) for k in days]
    return ", ".join(f"{k} days {'-' if op and (not m or x == 1) else part(round(1e6 * x), 10**6)} ({m})" for k, x, m in zip(days, sold_within(d, op, days), n))


def passed(u):
    """the buys of close; those that wait lets pass because it still holds the share; and how many of these behind a trade that is left out for odd data"""
    n = p = q = 0
    for s in u["shares"]:
        w = [r for r in s["rows"] if r[0] == "wait"]
        for r in s["rows"]:
            if r[0] == "close" and r[1] == 0:
                n += 1
                if all(r[2] != x[2] for x in w):
                    p += 1
                    q += any(x[10] and x[2] < r[2] <= x[3] for x in w)
    return n, p, q


def most_held(u):
    """the most shares that wait held at once, and the first day of it"""
    change, n, best = collections.Counter(), 0, (0, "-")
    for s in u["shares"]:
        for r in s["rows"]:
            if r[0] == "wait":
                change[r[2]] += 1
                change[r[3]] -= not r[9]
    for day in sorted(change):
        n += change[day]
        if n > best[0]:
            best = (n, day)
    return best


def put_back(mode, ok, out):
    """the numbers with the trades back in whose first odd day came only while they were held: at the last close before it, and as they stand"""
    v = [r for r in out if r[15] is not None]
    if not v:
        return f"{mode}: no trade met its first odd day while held"
    say = lambda x: f"won {part(sum(y > EVEN for y in x), len(x))}, a trade {pc(st.mean(x))}, added up {sum(x):+.1f}"
    base = [r[6] for r in ok]
    return (f"{mode}, all with the open ones: {say(base) if base else 'none'}; with the {len(v)} back in that met an odd day only while held ({sum(r[9] for r in v)} still open): "
            f"at the last close before it {say(base + [r[15] for r in v])}; as they stand, each of their gains cut at +100%, {say(base + [min(r[6], 1) for r in v])}")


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
    years = sum((dt.date.fromisoformat(s["last"]) - dt.date.fromisoformat(s["first"])).days for s in u["shares"]) / 365.25
    print(f"\n## {name}: {len(u['shares'])} shares, {years:.0f} share-years of daily bars ({u['note']}; of those counted {sum(s['last'] < '2026-12-01' for s in u['shares'])} have their last bar before December 2026)")
    print(f"| {HEAD} |\n|{'---|' * (HEAD.count('|') + 1)}")
    for mode, stop in PLAIN if u.get("drop") else VARIANTS:
        print(cells(f"{mode} | {'none' if stop is None else f'-{stop}%'}", of(mode, stop)))
    for mode, _ in PLAIN:
        for w, share, trade in groups(name):
            print(cells(f"{mode}, {w} | none", of(mode, None, share, trade)))
    if u.get("drop") and not name.startswith("FX"):
        print()
        for mode, _ in PLAIN:
            a = of(mode, None)
            print("- " + put_back(mode, [r for r in a if not r[10]], [r for r in a if r[10]]))
        return
    for mode in ("close", "touch", "late", "wait") if not u.get("drop") else ("close", "wait"):
        a = of(mode, None)
        ok, out = [r for r in a if not r[10]], [r for r in a if r[10]]
        d, op = [r for r in ok if not r[9]], [r for r in ok if r[9]]
        if not a:
            continue
        months = collections.Counter(r[2][:7] for r in d)
        top = sum(n for _, n in months.most_common(5))
        have = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] for r in s["rows"]))
        recent = sum(1 for s in u["shares"] if any(r[0] == mode and r[1] == 0 and not r[10] and r[2] >= "2021-12-25" for r in s["rows"]))
        print(f"\n{mode}, no stop: {len(ok) / years:.2f} trades a share a year, sold or open; shares with one ever {have} of {len(u['shares'])}, in the last five years {recent}; "
              f"the five busiest months hold {top} of the {len(d)} sold ({', '.join(m for m, _ in months.most_common(5))}), {len(months)} months in all; "
              f"the results of all added up, the open ones at the last close: {100 * sum(r[6] for r in ok) / years:+.1f}% of the stake of one trade a share a year")
        if mode == "wait":
            n, p, q = passed(u)
            print(f"- (in this line those left out for odd data are counted too) {p} of the {n} buys of close were let pass because the share was still held, {q} of them behind a trade left out for odd "
                  f"data; still held on the last day {sum(r[9] for r in a)} of the {len(u['shares'])} shares, the most at once {'%d, on %s' % most_held(u)}")
            print("- held on average, the open ones for as long as they have been held: " + (f"{st.mean([r[7] for r in ok]):.0f} days" if ok else "none without odd data")
                  + (f"; with those left out for odd data in, {st.mean([r[7] for r in a]):.0f} days" if out else ""))
            print("- of those bought, how many were sold within so many days, the open ones counted for as long as they were watched (in brackets how many were watched so long): "
                  + (within(d, op) if ok else "none without odd data") + (f"; with those left out for odd data in, {within([r for r in a if not r[9]], [r for r in a if r[9]])}" if out else ""))
        for x, y in (("2000", "2007"), ("2008", "2009"), ("2010", "2019"), ("2020", "2020"), ("2021", "2026")):
            v, n = [r[6] for r in d if x <= r[2][:4] <= y], [r for r in op if x <= r[2][:4] <= y]
            print(f"- bought {x}-{y}: {won(v)}" + (f"; still open {len(n)}, {now(n)}" if n else ""))
        top = 10**6
        for w, x, y in [("", 0, 10), ("", 11, 20), ("", 21, 30), ("", 31, 60), ("", 61, top)] + ([("of these ", x, top) for x in (246, 736, 1226)] if mode == "wait" else []) + [("in all ", 21, top)]:
            v, n = [r[6] for r in d if x <= r[7] <= y], sum(x <= r[7] <= y for r in op)
            if v or n:
                print(f"- {w}{f'{x} to {y}' if y < top else f'{x} or more'} days to the sale: {won(v)}" + (f"; and {n} open, held so long so far" if n else ""))
        count, what = (ok, "sold or open, the open ones at the last close") if mode == "wait" else (d, "sold")  # wait sells no losers: only with the open ones do these lines say anything
        if count:
            m = collections.defaultdict(list)
            for r in count:
                m[r[2][:7]].append(r[6])
            mm, x = [st.mean(v) for v in m.values()], [r[6] for r in count]
            print(f"- by month bought ({what}): {len(mm)} months, {sum(v > EVEN for v in mm)} with a gain on average, the mean of the months {pc(st.mean(mm))}, their median {pc(st.median(mm))}")
            print(f"- of the {len(x)} {what}: lost 10% or more: {sum(v <= -0.1 for v in x)}, 20%: {sum(v <= -0.2 for v in x)}, 30%: {sum(v <= -0.3 for v in x)}, 50%: {sum(v <= -0.5 for v in x)}; "
                  f"won 10% or more: {sum(v >= 0.1 for v in x)}, 20%: {sum(v >= 0.2 for v in x)}, 50%: {sum(v >= 0.5 for v in x)}, 100%: {sum(v >= 1 for v in x)}")
        if mode in ("close", "wait"):
            bad, both, still = collections.Counter(r[10] for r in out), [r[6] for r in a if not r[9]], [r for r in a if r[9]]
            print(f"- left out for odd data: {len(out)} (the first odd day: {', '.join(f'{k} {n}' for k, n in sorted(bad.items())) or '-'}); with them in as they stand: {won(both)}"
                  + (f", each gain cut at +100% {pc(st.mean([min(v, 1) for v in both]))}" if both else "") + (f"; still open {len(still)}, {now(still)}" if still else "")
                  + f"; sold and open together {len(a)}, won {part(sum(r[6] > EVEN for r in a), len(a))}, each gain cut at +100% {pc(st.mean([min(r[6], 1) for r in a]))}")
            print("- " + put_back(mode, ok, out))
            for k, w in (("q", "on a day without volume"), ("s", "on a day of one single price on the wrong side"), ("w", "at an open more than 45% under or 80% over the close before")):
                if k == "q" and name.startswith("FX"):
                    continue  # Yahoo has no volume for the pairs
                n = sum(k in r[14] for r in d)
                print(f"- bought or sold {w}: {n} of the {len(d)} sold" + (f" (without them {won([r[6] for r in d if k not in r[14]])})" if n else "")
                      + f", {sum(k in r[14] for r in op)} of the {len(op)} open, {sum(k in r[14] for r in out)} of the {len(out)} left out")
            if not name.startswith("FX"):
                print(f"- turnover of 0 before the buy (no volume in the data, or no trade on most days): {sum(not r[12] for r in ok)} of the {len(ok)} sold or open")


def rounds(name, real, files):
    """the coins' rounds beside the real trades and those of round -1, in which no day is turned; sold and open trades together, those left out for odd data not"""
    r = collections.defaultdict(list)
    for f in files:
        for s in json.load(open(f))["shares"]:
            r[s["id"].rsplit("_", 1)[1]].append(s)
    shares, same = json.load(open(real))["shares"], r.pop("-1")
    rate, one = lambda v: sum(x > EVEN for x in v) / len(v), lambda x: part(round(1e6 * x), 10**6)
    moved = lambda v: rate([x for x in v if abs(x) > EVEN] or [0])  # the win rate without those at the price paid
    rows = lambda v, mode, share=None: [x for s in v if share is None or share(s["id"]) for x in s["rows"] if x[0] == mode and x[1] == 0]
    gains = lambda *a: [x[6] for x in rows(*a) if not x[10]]
    print(f"\n## {name}: one coin a day for all shares, {len(r)} rounds ({len(shares)} shares; in a round {min(map(len, r.values()))} to {max(map(len, r.values()))})")
    print("| | real | real, without the days that no round holds | the rounds: lowest, median, highest | rounds that did as well as the second column, or better | "
          "trades more, each a total loss, for every 100, that would bring the second column down to the best round |\n|---|---|---|---|---|---|")
    for w, mode, share in [(f"{m}, all with the open ones{g and ', ' + g}", m, share) for g, share in [("", None)] + [x[:2] for x in groups(name) if x[1]] for m in ("close", "wait")]:
        a, c, *b = [gains(v, mode, share) for v in (shares, same, *r.values())]
        for what, f, say in (("win rate", rate, one), ("win rate without those at the price paid", moved, one), ("a trade", st.mean, pc)):
            if not a or not c or not all(b):
                print(f"| {w}: {what} | - | - | - | no trade in {f'{sum(not v for v in b)} of the {len(b)} rounds' if a and c else 'the real days'} | - |")
                continue
            x, z, y = f(a), f(c), sorted(map(f, b))
            # k more at -100% make (n z - k) / (n + k) of a mean z of n trades, n z / (n + k) of a rate
            more = None if z <= y[-1] else (z - y[-1]) / (1 + y[-1]) if f is st.mean else z / y[-1] - 1 if y[-1] else None
            print(f"| {w}: {what} | {say(x)} | {say(z)} | {say(y[0])}, {say(st.median(y))}, {say(y[-1])} | {sum(v >= z for v in y)} of {len(y)} | {'-' if more is None else f'{100 * more:.1f}'} |")
    kept = {s["id"].rsplit("_", 1)[0]: s["bars"] for s in same}
    days = sum(s["bars"] - 1 for s in shares if s["id"] in kept)
    odd = sum(bool(x[10]) for v in (same, *r.values()) for mode in ("close", "wait") for x in rows(v, mode))
    print(f"\n- days that no round holds (odd or nearly so, as they are or turned): {days - sum(kept.values())} of {days}; trades of the rounds left out for an odd day all the same: {odd}")
    n = sorted(len(gains(v, "close")) for v in r.values())
    print(f"- trades of close, sold or open: real {len(gains(shares, 'close'))}, without those days {len(gains(same, 'close'))}, the rounds {n[0]} to {n[-1]}")
    m = sorted(st.fmean(s["day"] for s in v) for v in r.values())
    print(f"- the mean day of a share, odd days out: real {100 * st.fmean(s['day'] for s in shares):+.4f}%, without those days {100 * st.fmean(s['day'] for s in same):+.4f}%, "
          f"the rounds {100 * m[0]:+.4f}% to {100 * m[-1]:+.4f}%, their mean {100 * st.fmean(m):+.4f}%")
    even = lambda v, mode: sum(abs(x[6]) <= EVEN and not x[9] and not x[10] for x in rows(v, mode))
    print("- sold at the price paid: "
          + ", ".join(f"{mode} {even(shares, mode)} of the real ones, {even(same, mode)} without those days, at most {max(even(v, mode) for v in r.values())} in a round" for mode in ("close", "wait")))
    print("- to compare like with like: the second column with the rounds, and of the win rates the one without those at the price paid (real prices stand on ticks, tossed ones do not)")


def fx(d, out):
    """how far under its 25-day average each pair's close has stood: percentages and dates, no price; the buys from the trades both programs agree on"""
    buys = {s["id"]: sum(r[0] == "close" and r[1] == 0 for r in s["rows"]) for s in json.load(open(out))["shares"]}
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
              f"buys at -20% {buys.get(f[:-5], '- (under 250 days)')}")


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
    # wait: a close and an open at the price paid exactly (74) are enough: sold at 0%
    t = trades(mk(tail + [(71.0, 74.0, 71.0, 74.0), (74.0, 75.0, 73.0, 74.0)]), "wait", None)
    assert len(t) == 1 and near(t[0], (41, 72, 74.0, 74.0, 69.0 / 74.0 - 1, False)), t
    # sold the day after it was bought (day 41 closes at 100, over the average of 99), and the close of the day of the sale is the next signal (70 against 97.8): bought again at 71
    t = trades(mk([(95.0, 95.0, 75.0, 75.0), (74.0, 101.0, 73.0, 100.0), (99.0, 100.0, 69.0, 70.0), (71.0, 72.0, 70.0, 71.5)]), "wait", None)
    assert len(t) == 2 and near(t[0], (41, 42, 74.0, 99.0, 73.0 / 74.0 - 1, False)) and near(t[1], (43, 43, 71.0, 71.5, 70.0 / 71.0 - 1, True)), t
    # held for 1,200 days under the price paid, then sold
    t = trades(mk(tail + [(70.0, 71.0, 69.0, 70.0)] * 1170 + [(71.0, 76.0, 71.0, 76.0), (75.0, 77.0, 74.0, 77.0)]), "wait", None)
    assert len(t) == 1 and near(t[0], (41, 1242, 74.0, 75.0, 69.0 / 74.0 - 1, False)), t
    # of three bought, one sold after 10 days, one after 30, one held for 20 so far: a third within 20 days, all within 30
    k = lambda n: [0] * 7 + [n]
    # three sold after 3, 4 and 60 days, one open after 10: no figure that says all were sold, and none for a time nobody was watched for
    assert within([k(3), k(4), k(60)], [k(10)], (4, 20, 60, 70)) == "4 days 50.0% (3), 20 days 50.0% (1), 60 days - (1), 70 days - (0)" and within([k(3)], [], (2, 9)) == "2 days 0.0% (1), 9 days 100.0% (0)"
    assert within([k(3)], [k(10)], (9, 11)) == "9 days 50.0% (1), 11 days - (0)"
    assert near(sold_within([k(10), k(30)], [k(20)], (5, 20, 30)), (0.0, 1 / 3, 1.0))
    assert [part(*x) for x in ((99999, 100000), (1, 100000), (0, 5), (5, 5), (2, 3))] == ["99.9%", "0.1%", "0.0%", "100.0%", "66.7%"]
    m = mirrored((1.0, 1.02, 0.95, 0.96, 7))
    assert all(abs(x - y) < 1e-12 for x, y in zip(m, (1.0, 1.05, 0.98, 1.04, 7))), m
    m = inverted((1.0, 1.25, 0.8, 0.96, 7), 1.02)
    assert all(abs(x - y) < 1e-12 for x, y in zip(m, (1.02, 1.275, 0.816, 1.0625, 7))), m
    # may a day be turned? among 20 days on which nothing moves: its close, its low, its high (turned, the low)
    stays = lambda h, l, c: len(tossable([(0, (1.0, h, l, c, 1))] + [(i, (1.0, 1.0, 1.0, 1.0, 1)) for i in range(20)])[0]) == 21
    assert [stays(max(c, 1.0), min(c, 1.0), c) for c in (0.5611, 0.5609, 1.764, 1.765)] == [True, False, True, False]
    assert [stays(1.0, l, 1.0) for l in (0.1021, 0.1019)] + [stays(h, 1.0, 1.0) for h in (9.8, 9.81)] == [True, False, True, False]
    # turned, 0.5612 would be odd: out; the mean of those left is higher, and now 0.58 would be odd when turned: out too
    x = [(i, (1.0, 1.05, 0.5, c, 1)) for i, c in enumerate([0.5612, 0.58] + [1.05] * 30)]
    assert tossable(x)[0] == x[2:] and abs(tossable(x)[1] - 1.05 ** 2) < 1e-12, tossable(x)
    # one coin a day: two US shares and one of Tokyo, which moves a weekday after them; each day as it was or turned about the share's own mean, for all or for none; all ends where it did
    with tempfile.TemporaryDirectory() as tmp:
        rnd, d = random.Random(5), days_from(dt.date(2023, 1, 2), 400)
        news = [rnd.gauss(0.002, 0.03) for _ in d]
        for name, late, size in (("AAA", 0, 1.0), ("BBB", 0, 0.5), ("7203.T", 1, 0.8)):
            p, rows = 100.0, []
            for i, day in enumerate(d):
                # nearly odd: out; odd (a split not adjusted): out, before g is taken; with that g 0.572 may just be turned; so may 1.5
                x = {("AAA", 100): 1.77, ("AAA", 200): 10.0, ("AAA", 250): 0.572, ("BBB", 300): 1.5}.get((name, i), 1 + size * news[max(i - late, 0)])
                rows.append((day, p, p * max(1, x) * 1.001, p * min(1, x) * 0.999, p * x))
                p *= x
            os.makedirs(os.path.join(tmp, "in"), exist_ok=True)
            json.dump(as_yahoo(rows), open(os.path.join(tmp, "in", name + ".json"), "w"))
        with contextlib.redirect_stdout(io.StringIO()):
            together(os.path.join(tmp, "in"), os.path.join(tmp, "out"), 3, 1, 4)
            together(os.path.join(tmp, "in"), os.path.join(tmp, "out"), 1, 1, -1)
        move = lambda f: {y[0]: y[4] / x[4] for x, y in itertools.pairwise(bars_of(json.load(open(os.path.join(tmp, f)))))}
        close = lambda f, i: bars_of(json.load(open(os.path.join(tmp, f))))[i][4]
        turned = {}
        for name, out in (("AAA", (d[100], d[200])), ("BBB", ()), ("7203.T", ())):
            was = {day: x for day, x in move(f"in/{name}.json").items() if day not in out}
            g = math.exp(2 * st.fmean(map(math.log, was.values())))
            assert name != "AAA" or 1.8 / 1.02 * 0.572 / 1.01 < g < 1.8 / 1.02 * 0.572, g
            for t in (-1, 4, 5, 6):
                now_ = move(f"out/{name}_{t}.json")
                a = max(now_, key=lambda day: abs(was[day] - 1))
                small = [k for k in (now_[a] / was[a], now_[a] * was[a] / g) if all(min(abs(now_[x] / was[x] / k - 1), abs(now_[x] * was[x] / g / k - 1)) < 1e-9 for x in now_)]
                assert list(now_) == list(was)[1:] and len(small) == 1 and (abs(small[0] - 1) < 1e-9 if t < 0 else 1e-6 < abs(small[0] - 1) < 0.01), (name, t, small)
                assert abs(close(f"out/{name}_{t}.json", -1) / close(f"in/{name}.json", 0) / g ** (len(was) / 2) - 1) < 1e-9, "where it ends"
                turned[name, t] = {x: abs(now_[x] / was[x] / small[0] - 1) > 1e-9 for x in now_}
        same = lambda x, y, t: [turned[x, t][k] == turned[y, t][k] for k in turned[x, t]]
        assert all(same("AAA", "BBB", t) == [True] * 396 for t in (-1, 4, 5, 6)) and not any(turned["BBB", -1].values()) and turned["BBB", 4] != turned["BBB", 5], "coins"
        late = [(turned["7203.T", 4].get(k + dt.timedelta(3 if k.weekday() == 4 else 1)), v) for k, v in turned["BBB", 4].items()]
        assert len(late) == 398 and all(x == v for x, v in late[:-1]) and all(170 < sum(turned["BBB", t].values()) < 230 for t in (4, 5, 6)), "Tokyo's coins"
    r = study(bars_of(as_yahoo(b)))
    assert len(r) == len(VARIANTS) == 10 and all(len(x) == 16 and x[15] is None for x in r) and r[0][12] == 100000.0 and r[0][13] == 0 and all(x[10] == x[14] == "" for x in r), r[0]
    assert [fair((1.0, h, 0.9, c)) for h, c in ((1.5, 1.45), (1.5, 1.46), (1.9, 1.2))] == [True, False, False]
    # the lowest by closes: 70 under a price paid of 74; an odd day before the buy or while held; a buy at one price over the close before, without volume; an open of half the close before
    r = study(bars_of(as_yahoo(b8)))
    assert abs(r[0][13] - (70 / 74 - 1)) < 1e-9 and r[0][8] < r[0][13], r[0]
    # the last close before the odd day: bought at 78, closes 80, 78, then 40 (half): 78; on the day bought itself: the price paid, 0
    r = [x for x in study(bars_of(as_yahoo(mk([(95.0, 95.0, 79.0, 79.0), (78.0, 81.0, 77.0, 80.0), (80.0, 80.0, 77.0, 78.0), (41.0, 41.0, 39.0, 40.0)])))) if x[:2] in (["close", 0], ["wait", 0])]
    assert [(x[10], x[15], x[9]) for x in r] == [("fall held", 0.0, True)] * 2 and abs(r[0][6] - (40 / 78 - 1)) < 1e-9, r
    r = [x for x in study(bars_of(as_yahoo(mk([(95.0, 95.0, 79.0, 79.0), (78.0, 81.0, 77.0, 80.0), (41.0, 41.0, 39.0, 40.0)])))) if x[:2] in (["close", 0], ["wait", 0])]
    assert all(abs(x[15] - (80 / 78 - 1)) < 1e-9 for x in r) and len(r) == 2, r
    r = study(bars_of(as_yahoo(mk([(95.0, 95.0, 79.0, 79.0), (78.0, 160.0, 78.0, 150.0)]))))
    assert r[0][10] == "rise held" and r[0][15] == 0.0, r[0]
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
    """may this day's sign be tossed? mirrored, it must neither reach 0 nor be an odd day"""
    return m[1] < 1.9 and m[3] <= 1.45


def inverted(m, g):
    """a day's moves turned over in ratios: with g = 1 down to 4/5 becomes up to 5/4; with g the square of the share's mean day, as many times over it as it was under it"""
    return (g / m[0], g / m[2], g / m[1], g / m[3], m[4])


def mean_ratio(moves):
    """so many times the close before, day after day, and the share ends where it ends"""
    return math.exp(st.fmean(math.log(m[3]) for m in moves))


def tossable(moves):
    """the days (date, moves) that may be turned, and g: as it is or turned, a day must be no odd day and have no low at a tenth of the close before, with 2% to spare, because a round moves
    all its days a little. The fewer the days, the other g is, so again until all that are left may be turned"""
    while True:
        g = mean_ratio([m for _, m in moves]) ** 2
        left = [(day, m) for day, m in moves if all(x[2] > 0.1 * 1.02 and 0.55 * 1.02 <= x[3] <= 1.8 / 1.02 for x in (m, inverted(m, g)))]
        if len(left) == len(moves):
            return moves, g
        moves = left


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


def together(d, out, times, seed, first):
    """one coin a day for all shares: each day's moves turned about the share's own mean day for every share or for none, at its own date, and the share ends where it did; in round -1 no day is turned"""
    os.makedirs(out, exist_ok=True)
    coin = functools.lru_cache(None)(lambda t, day: t >= 0 and random.Random(f"{seed} {t} {day}").random() < 0.5)
    before = lambda day: day - dt.timedelta({0: 3, 6: 2}.get(day.weekday(), 1))  # the weekday before
    n = 0
    for f in sorted(os.listdir(d)):
        bars = bars_of(json.load(open(os.path.join(d, f))))
        if len(bars) < 250:
            continue
        odd = set(odd_days(bars))
        moves, g = tossable([(bars[i][0], tuple(bars[i][k] / bars[i - 1][4] for k in (1, 2, 3, 4)) + (bars[i][5],)) for i in range(1, len(bars)) if i not in odd])
        news = [before(day) if f.endswith(".T.json") else day for day, _ in moves]
        for t in range(first, first + times):
            tossed = [inverted(m, g) if coin(t, x) else m for x, (_, m) in zip(news, moves)]
            small = math.sqrt(g) / mean_ratio(tossed)  # without it luck would give each round another rise over the years, and the real days stand on theirs
            p, rows = bars[0][4], []
            for (day, _), m in zip(moves, tossed):
                p *= small
                rows.append((day, p * m[0], p * m[1], p * m[2], p * m[3], m[4]))
                p *= m[3]
            json.dump(as_yahoo(rows, 0), open(os.path.join(out, f"{f[:-5]}_{t}.json"), "w"))
            n += 1
    print(f"{n} series, one coin a day for all")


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
        fx(a[1], a[2])
    elif a[:1] in (["shuffle"], ["signs"]):
        shuffle(a[1], a[2], int(a[3]), int(a[4]), a[0] == "signs")
    elif a[:1] == ["together"]:
        together(a[1], a[2], int(a[3]), int(a[4]), int(a[5]))
    elif a[:1] == ["rounds"]:
        rounds(*a[1].rsplit("=", 1), a[2:])
    elif a[:1] == ["trades"]:
        shares, short, drop = [], 0, float(a[3]) if len(a) > 3 else None
        for f in sorted(os.listdir(a[1])):
            bars = bars_of(json.load(open(os.path.join(a[1], f))))
            if len(bars) < 250:
                short += 1
                continue
            shares.append({"id": f[:-5], "bars": len(bars), "first": str(bars[0][0]), "last": str(bars[-1][0]), "day": mean_day(bars), "rows": study(bars, drop)})
        json.dump({"shares": shares, "drop": drop, "note": f"{short} more with fewer than 250 bars left out"}, open(a[2], "w"))
        print(f"{len(shares)} shares, {sum(len(s['rows']) for s in shares)} rows, {short} too short")
    elif a[:1] == ["report"]:
        print("\n" + LEGEND)
        for x in a[1:]:
            name, p = x.rsplit("=", 1)
            table(name, json.load(open(p)))
    else:
        sys.exit(__doc__)
