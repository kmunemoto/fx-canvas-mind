#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""research/triangle-spec.md recomputed apart from the TypeScript (Python, the standard library only): its check 2.

The owner asked whether a break of the app's automatic trend lines wins (the "triangle" of ① and ④, and ②), on
1-hour bars of FX, gold and shares; the plan was approved with 「その案で続けて」. The spec makes it exact. This file
reads the same data files again and computes every row of rows.csv and every number of summary.json again (and, for
the null walks 1 and 2, null.json's entries; and guides.csv), and holds them against the TypeScript's, exactly: each
row cell by cell as text, each number field by field, then both files as text.

Written from the spec's text alone: research/triangle.ts (the TypeScript), src/lib/trendGuide.ts and
src/test/trend-guide.test.ts were not read. Reused, as the spec's "Code reused" names them: research/flowz-check.py
(load_tf, keys_of, round_chart, js_round, mulberry32, is_market_closed, ms_of, iso, ymd, js_day, utc_hour, median,
add_in_order, Seek), research/macd90-check.py (js_str), research/stockmacd-check.py raw_bars (copied here as
share_raw_bars, with the volume-0 rule (a) of the spec's "Shares" added), research/macdfade15-check.py js_json1
(copied: importing that file runs its environment checks). Read for the data, as the spec names them:
track-outcomes/quotes.ts mergeSides (load_tf follows it), _shared/market-hours.ts (barFullyClosed), live-chart
logic.ts historyRead (closed bars, mid candles rounded with toFixed) and stocks.ts parseYahooChart,
analyze/price-source.ts midCandle. The Python's own, from the spec: the guide (steps 1 to 11), the ATR, gold's
reading (the join, the fill, the weekend), the labels, the follows (A) and (B), the next open, the baselines, the
three kinds of draws, the summaries, the choice and the call, and the comparison.

Before any file is read it reproduces the spec's worked examples E1 to E3, their ATR values and mulberry32's test
values (check 5 a), its own hand cases (check 6) and some invariants of its guide on made-up windows; a failure
there is counted as a difference.

Usage (the constants LOAD_FROM, START, END, MID, SHARE_START, SHARE_MID, RULES_SEEN, DRAWS from the environment;
not given: the real job's):
  python3 -I research/triangle-check.py --gmo DIR --duka DIR --yahoo DIR --out OUT
      DIR: <gmo>/<USD_JPY ...>/1hour/{bid,ask}/<day key>.json, <duka>/XAUUSD/h1/{BID,ASK}/<YYYY-MM>.json,
      <yahoo>/<SYM>.json. OUT: the TypeScript's rows.csv and summary.json (read only). In the real job
      --gmo research/.cache --duka research/out/dukascopy --yahoo research/out/yahoo (the folders are given, never
      assumed).
  python3 -I research/triangle-check.py --guides FILE
      check 5 (b): the 2,000 made-up windows' guides and ATRs against the TypeScript's guides.csv, as text.
  python3 -I research/triangle-check.py --null FILE --summary FILE --walks DIR
      the null walks 1 and 2 (DIR/walk1, DIR/walk2, each with gmo/, duka/, yahoo/, rows.csv, summary.json,
      checked as --out) and null.json's entries of those two walks, and null.json's call recomputed from
      summary.json's F and chosenWalks (seeds 3 to 39 as read).
  The three may be given together. --self DIR (not in the spec; for testing this file without the TypeScript):
  writes the Python's own rows.csv and summary.json (with --gmo, --duka, --yahoo) and guides.csv into DIR, compares
  nothing.
Exit: 0 when everything is the same (last line TRIANGLE-CHECK AGREES); otherwise 1 (last line
TRIANGLE-CHECK DISAGREES: n differences, after the first twenty). Printed (check 11): counts, times, R, pips and a
percent to at most two decimals, never a gold or share price level. A difference is printed with both values only in
an fx or gold line of rows.csv whose half is 1 and in guides.csv (made-up numbers); in a shares line of rows.csv, or
in an fx or gold line whose half is 2, with the line's sym, openAt, side, size and field and "differs", without the
values; in summary.json or null.json by its place (the path of keys and indices) and "differs" only. An error this file did not write itself is printed as its exception type
with the instrument and the time being read, never its message.
"""
import argparse
import bisect
import importlib.util
import json
import math
import os
import re
import sys
import time

sys.dont_write_bytecode = True        # flowz-check.py and macd90-check.py are loaded without writing __pycache__
HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name, file):
    sp = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(mod)
    return mod


m90 = _load('macd90_check', 'macd90-check.py')
fc = m90.fc
js_str = m90.js_str

HOUR, DAY = fc.HOUR, fc.DAY
M32 = 0xFFFFFFFF
INF = float('inf')
MAX_LINES = 20                        # the differences printed (the spec: "with the first twenty")

# ---------------------------------------------------------------- the spec's constants
REAL = dict(LOAD_FROM='2023-10-01T00:00:00Z', START='2024-01-01T00:00:00Z', END='2026-12-05T00:00:00Z',
            MID='2025-06-18T12:00:00Z', SHARE_START='2025-02-03T00:00:00Z', SHARE_MID='2026-01-04T00:00:00Z',
            RULES_SEEN='2026-10-26T00:00:00Z')
TIME_KEYS = ['LOAD_FROM', 'START', 'END', 'MID', 'SHARE_START', 'SHARE_MID', 'RULES_SEEN']


class Env:
    """the constants of the run (read_env fills them from the environment)"""
    LOAD_FROM = START = END = MID = SHARE_START = SHARE_MID = RULES_SEEN = 0
    DRAWS = 1000


SEED_BASE = 20261208
MIN_TRADES = 100
WINDOW = 120                          # the chart's 120 closed bars (CHART_BARS)
LAST = WINDOW - 1                     # the newest closed bar's index in the window
PIVOT = 4                             # TREND_GUIDE.pivot
MIN_BARS = 30                         # TREND_GUIDE.minBars
ATR_N = 14
FX_TP_PIPS = 10
GOLD_TP_USD = 10
SHARE_TP = [0.1, 0.25, 0.5, 1.0]      # percent of the entry; String(x): 0.1, 0.25, 0.5, 1
NULL_SEEDS = list(range(1, 11))
EXTRA_SEEDS = list(range(11, 40))
GUIDE_SEED = 20261207                 # guides.csv's windows
GUIDE_WINDOWS = 2000
CHECK_EVERY = 97                      # check 9: every 97th baseline trade followed again bar by bar

INSTR = [('USD/JPY', 'fx'), ('EUR/JPY', 'fx'), ('AUD/JPY', 'fx'), ('EUR/USD', 'fx'), ('AUD/USD', 'fx'),
         ('XAU/USD', 'gold'),
         ('4063.T', 'shares'), ('6861.T', 'shares'), ('7974.T', 'shares'), ('8035.T', 'shares'), ('META', 'shares'),
         ('TSLA', 'shares'), ('7203.T', 'shares'), ('8306.T', 'shares'), ('MSFT', 'shares'), ('7267.T', 'shares'),
         ('8058.T', 'shares'), ('9983.T', 'shares')]
GROUPS = ['fx', 'gold', 'shares']
UNIT = {'fx': 'pips', 'gold': 'usd', 'shares': 'pct'}
SCOPES = [(s, [i]) for i, (s, _) in enumerate(INSTR)] + [
    ('fx', [0, 1, 2, 3, 4]), ('gold', [5]), ('shares', list(range(6, 18))),
    ('tse', [i for i in range(6, 18) if INSTR[i][0].endswith('.T')]),
    ('us', [i for i in range(6, 18) if not INSTR[i][0].endswith('.T')])]
GROUP_ZI = {'fx': 18, 'gold': 19, 'shares': 20}
KINDS = ['main', 'steep', 'counter', 'provisional']
SETS = ['main', 'steep', 'counter', 'provisional', 'triangle', 'any']
DIRS = ['flow', 'fade']
SIDES = ['BUY', 'SELL']               # a side is 0 (BUY) or 1 (SELL) below
# the flow side of a broken line (0 BUY, 1 SELL): a close above a falling line BUY, below a rising line SELL
FLOW_SIDE = {('down', 'main'): 0, ('down', 'steep'): 0, ('down', 'counter'): 1, ('down', 'provisional'): 1,
             ('up', 'main'): 1, ('up', 'steep'): 1, ('up', 'counter'): 0, ('up', 'provisional'): 0}
# the seeds' offsets: (kind, entry) -> off; entry 'c' the close, 'x' the next open, 'p' the call's second line
OFF = {('uniform', 'c'): 0, ('uniform', 'x'): 3000, ('uniform', 'p'): 6000,
       ('hour', 'c'): 1000, ('hour', 'x'): 4000, ('hour', 'p'): 7000,
       ('shift', 'c'): 2000, ('shift', 'x'): 5000, ('shift', 'p'): 8000}
DRAW_KINDS = ['uniform', 'hour', 'shift']

COLS = ('sym,group,openAt,T0,half,move,has,broke,tri,side,flowIn,fadeIn,entry,cls,atr,aCost,aOut,aRWorst,aRBest,'
        'aBars,aGap,aCut,size,bOut,bPl,bMae,bBars,bHours,xCost,xOut,xRWorst,xRBest,xBars,xGap,xbOut,xbPl,xbMae,'
        'xbBars,xbHours').split(',')
GUIDE_COLS = ('w,move,mainA,mainPa,mainB,mainPb,mainBroken,steepA,steepPa,steepB,steepPb,steepBroken,counterA,'
              'counterPa,counterB,counterPb,counterBroken,provA,provPa,provB,provPb,provBroken,extremeAt,extreme,'
              'atr').split(',')
GA_KEYS = ['trades', 'buy', 'sell', 'tp', 'sl', 'amb', 'open', 'gapExits', 'winWorst', 'winBest', 'rWorstSum',
           'rWorstMean', 'rBestSum', 'rBestMean', 'rWorstMix', 'plWorstMean', 'plBestMean', 'openRSum', 'openRWorst',
           'barsMedian', 'barsMax', 'costMean', 'entryShut', 'overlapped', 'apartRWorstMean', 'sameHour']
GB_KEYS = ['trades', 'buy', 'sell', 'tp', 'open', 'win', 'openShare', 'plSum', 'plMean', 'plMedian', 'openPlSum',
           'openPlMean', 'openPlWorst', 'tpHoursMedian', 'tpHoursP90', 'tpHoursMax', 'within1', 'within24',
           'within168', 'maeMedian', 'maeP90', 'maeMax', 'tpMaeMax', 'openMaeMax', 'openHoursMedian',
           'openHoursMedianBuy', 'openHoursMedianSell', 'openHoursMax', 'hoursHeld', 'hoursHeldBuy',
           'hoursHeldSell', 'plMix', 'winMix', 'openShareMix', 'openPlMeanMix', 'plGap', 'winGap']
RA_KEYS = ['n', 'buy', 'sell', 'draws', 'rWorstDrawMean', 'rWorstDrawSd', 'rWorstDrawLo', 'rWorstDrawHi',
           'rBestDrawMean', 'winWorstDrawMean', 'winBestDrawMean', 'costDrawMean', 'excess', 'pRWorst', 'pRBest',
           'pWinWorst', 'pWinBest']

WHERE = ['', '']                       # the instrument and the time being read (for an error's line)


class InputError(Exception):
    """an error this file writes itself (its message holds no price)"""


def die(msg):
    print('ERROR: ' + msg)
    print('TRIANGLE-CHECK DISAGREES: 1 differences')
    sys.exit(1)


def read_env():
    for k in TIME_KEYS:
        v = os.environ.get(k) or REAL[k]
        try:
            setattr(Env, k, fc.ms_of(v))
        except Exception:  # noqa: BLE001
            die(f'{k} {v!r}: not a time')
    v = os.environ.get('DRAWS') or '1000'
    try:
        x = float(v)
    except ValueError:
        x = math.nan
    if not (math.isfinite(x) and x.is_integer() and x >= 1):
        die(f'DRAWS {v!r}: a whole number, at least 1')
    Env.DRAWS = int(x)
    if not (Env.LOAD_FROM <= Env.START < Env.MID < Env.END and Env.LOAD_FROM <= Env.SHARE_START < Env.SHARE_MID
            < Env.END):
        die('LOAD_FROM <= START < MID < END and LOAD_FROM <= SHARE_START < SHARE_MID < END do not hold')


def iso(ms):
    """the time rule: new Date(ms).toISOString() less .000"""
    return fc.iso(ms)


# ---------------------------------------------------------------- numbers and files as JavaScript writes them
def cell(v):
    if v is None:
        return ''
    return v if isinstance(v, str) else js_str(v)


def js_json1(v, ind=''):
    """JSON.stringify(v, null, 1) (copied from research/macdfade15-check.py)"""
    nxt = ind + ' '
    if v is None:
        return 'null'
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return js_str(v) if math.isfinite(v) else 'null'
    if isinstance(v, str):
        return json.dumps(v, ensure_ascii=False)
    if isinstance(v, dict):
        if not v:
            return '{}'
        return '{\n' + ',\n'.join(nxt + json.dumps(k, ensure_ascii=False) + ': ' + js_json1(x, nxt)
                                  for k, x in v.items()) + '\n' + ind + '}'
    if not v:
        return '[]'
    return '[\n' + ',\n'.join(nxt + js_json1(x, nxt) for x in v) + '\n' + ind + ']'


def csv_text(head, rows):
    """fields joined by one comma, no quoting, every line ended by a newline"""
    return ','.join(head) + '\n' + ''.join(','.join(cell(x) for x in r) + '\n' for r in rows)


def add(xs):
    return fc.add_in_order(xs)


def mean(xs):
    return add(xs) / len(xs) if xs else None


def median(xs):
    return fc.median(xs)


def p90(xs):
    """the value at rank (9 k + 9) // 10 (1-based) in ascending order"""
    return sorted(xs)[(9 * len(xs) + 9) // 10 - 1] if xs else None


def vmax(xs):
    return max(xs) if xs else None


def vmin(xs):
    return min(xs) if xs else None


def div(a, b):
    """a / b, null when there is no value"""
    return None if a is None or b is None or b == 0 else a / b


# ---------------------------------------------------------------- the guide (the spec's steps 1 to 11)
def swings_of(X, last):
    """step 2: sw[p] when X has a swing at p: p - 4 >= 0, p + 4 <= last, the 4 values before below X[p], the 4
    after at or below it (of equal values the earlier is the swing)"""
    sw = [False] * (last + 1)
    for p in range(PIVOT, last - PIVOT + 1):
        xp = X[p]
        if (X[p - 4] < xp and X[p - 3] < xp and X[p - 2] < xp and X[p - 1] < xp
                and X[p + 1] <= xp and X[p + 2] <= xp and X[p + 3] <= xp and X[p + 4] <= xp):
            sw[p] = True
    return sw


def line_at(line, i):
    """step 3: at(i) = pa + ((pb - pa) * (i - a)) / (b - a), in that order"""
    a, pa, b, pb = line[0], line[1], line[2], line[3]
    return pa + ((pb - pa) * (i - a)) / (b - a)


def read_down(X, Y, Z):
    """steps 4 to 11 on a down move (X the highs, Y the lows, Z the closes; already negated for an up move).
    A line is (a, pa, b, pb, brokenAt). Returns (main, steep, counter, provisional, (kL, Y[kL]))."""
    m = len(X)
    last = m - 1
    k0 = kL = 0
    for k in range(m):                                   # step 4
        if X[k] >= X[k0]:
            k0 = k
        if Y[k] <= Y[kL]:
            kL = k
    swX = swings_of(X, last)

    def falling(top):                                    # step 5: the shallowest fall, the later of equal ones
        best = None
        xt = X[top]
        for k in range(top + PIVOT, kL + 1):
            if not swX[k] or not X[k] < xt:
                continue
            s = (X[k] - xt) / (k - top)
            if best is None or s >= best[1]:
                best = (k, s)
        return best

    def line_of(top):                                    # step 6
        f = falling(top)
        if f is None:
            return None
        a, pa, b, pb = top, X[top], f[0], X[f[0]]
        broken = None
        for t in range(max(b + 1, kL), last + 1):
            if Z[t] > pa + ((pb - pa) * (t - a)) / (b - a):
                broken = t
                break
        return (a, pa, b, pb, broken)

    main = line_of(k0) if k0 < kL else None              # step 7
    steep = None                                         # step 8
    if main is not None:
        k1 = -1
        for k in range(main[2] + 1, kL + 1):
            if swX[k] and (k1 < 0 or X[k] >= X[k1]):
                k1 = k
        if k1 >= 0 and k1 <= kL - PIVOT:
            ln = line_of(k1)
            if ln is not None and (ln[3] - ln[1]) / (ln[2] - ln[0]) < (main[3] - main[1]) / (main[2] - main[0]):
                steep = ln

    def rising(v):                                       # step 9's line
        a, pa, b, pb = kL, Y[kL], v, Y[v]
        broken = None
        for t in range(v + 1, last + 1):
            if Z[t] < pa + ((pb - pa) * (t - a)) / (b - a):
                broken = t
                break
        return (a, pa, b, pb, broken)

    Nn = [-y for y in Y]                                 # step 9: a swing of N = -Y (a swing low of Y)
    swN = swings_of(Nn, last)
    counter = None
    for k in range(kL + 1, last + 1):
        if swN[k] and Y[k] > Y[kL]:
            counter = rising(k)
            break
    prov = None                                          # step 10
    if counter is None:
        best = None
        for v in range(kL + 1, last):
            if not Y[v] < Y[v - 1]:
                continue
            j = v + 1
            while j <= last and Y[j] == Y[v]:
                j += 1
            if j > last or not Y[j] > Y[v]:
                continue
            s = (Y[v] - Y[kL]) / (v - kL)
            if best is None or s <= best[1]:
                best = (v, s)
        if best is not None:
            prov = rising(best[0])
    return main, steep, counter, prov, (kL, Y[kL])       # step 11: the extreme


def _neg(ln):
    return None if ln is None else (ln[0], -ln[1], ln[2], -ln[3], ln[4])


def guide(H, L, C):
    """step 1: (move, main, steep, counter, provisional, extreme) on the arrays (None under MIN_BARS bars)"""
    m = len(H)
    if m < MIN_BARS:
        return None
    kH = kL = 0
    for k in range(m):
        if H[k] >= H[kH]:
            kH = k
        if L[k] <= L[kL]:
            kL = k
    if kH <= kL:
        main, steep, counter, prov, ext = read_down(H, L, C)
        return ('down', main, steep, counter, prov, ext)
    main, steep, counter, prov, ext = read_down([-x for x in L], [-x for x in H], [-x for x in C])
    return ('up', _neg(main), _neg(steep), _neg(counter), _neg(prov), (ext[0], -ext[1]))


def atr_series(H, L, C, n=ATR_N):
    """pine.ts pineAtr as the spec writes it: Wilder's RMA of the true range, seeded by the mean of the first n"""
    m = len(H)
    out = [None] * m
    tr = [0.0] * m
    for i in range(m):
        if i == 0:
            tr[0] = H[0] - L[0]
        else:
            pc = C[i - 1]
            tr[i] = max(H[i] - L[i], abs(H[i] - pc), abs(L[i] - pc))
    if m < n:
        return out
    s = 0
    for k in range(n):
        s += tr[k]
    a = s / n
    out[n - 1] = a
    for i in range(n, m):
        a = (tr[i] + (n - 1) * a) / n
        out[i] = a
    return out


def broken_at_last(g, last):
    """the kinds whose line is broken at the window's last bar, in KINDS' order"""
    return [k for k, ln in zip(KINDS, g[1:5]) if ln is not None and ln[4] == last]


def has_of(g):
    return [k for k, ln in zip(KINDS, g[1:5]) if ln is not None]


def tri_of(g):
    return g[1] is not None and (g[3] is not None or g[4] is not None)


# ---------------------------------------------------------------- the data: FX (GMO), gold (Dukascopy), shares (Yahoo)
def load_fx(gmo, sym, ld):
    """GMO's 1-hour day files, both sides (flowz-check.py load_tf: mergeSides, the period, the weekend inside);
    the chart's bar the mid of each price rounded as drawn; bid and ask GMO's own rows. (t, chart, bid, ask, flat)"""
    dc = 3 if 'JPY' in sym else 5
    got = fc.load_tf(gmo, sym.replace('/', '_'), '1hour', HOUR, fc.keys_of(Env.LOAD_FROM, Env.END), Env.LOAD_FROM,
                     Env.END, ld)
    out = []
    for t, b, a in got:
        bid = (b[1], b[2], b[3], b[4])
        ask = (a[1], a[2], a[3], a[4])
        chart = tuple(fc.round_chart((bid[k] + ask[k]) / 2, dc) for k in range(4))
        out.append((t, chart, bid, ask, 0))
    return out


def month_key(ms):
    y, m, _ = fc.ymd(ms)
    return '%04d-%02d' % (y, m)


MONTH_FILE = re.compile(r'[0-9]{4}-[0-9]{2}\.json')


def duka_rows(path):
    try:
        with open(path, 'rb') as f:
            body = json.loads(f.read())
    except Exception as e:  # noqa: BLE001
        raise InputError(f'gold file {os.path.basename(path)} not read ({type(e).__name__})')
    rows = body.get('rows') if isinstance(body, dict) else None
    if not isinstance(rows, list):
        raise InputError(f'gold file {os.path.basename(path)}: no rows array')
    out = []
    for r in rows:
        if not (isinstance(r, list) and len(r) >= 5 and all(type(x) in (int, float) for x in r[:5])):
            raise InputError(f'gold file {os.path.basename(path)}: a row that is not [ms, o, h, l, c, v]')
        out.append(r)
    return out


def load_gold(duka):
    """the spec's "Gold": the months read, the join (gold.ts readJoined as the spec writes it), the rows kept, the
    fill (fillAsTwelve, FILL=twelve), the weekend (barFullyClosed), the chart (mid rounded to 2)."""
    lo, hi = month_key(Env.LOAD_FROM), month_key(Env.END)
    names = {}
    for side in ('BID', 'ASK'):
        d = os.path.join(duka, 'XAUUSD', 'h1', side)
        if not os.path.isdir(d):
            raise InputError(f'no gold folder XAUUSD/h1/{side}')
        names[side] = sorted(nm for nm in os.listdir(d) if MONTH_FILE.fullmatch(nm) and lo <= nm[:7] <= hi)
    nb, na = set(names['BID']), set(names['ASK'])
    st = dict(rows=0, unmatched=len(nb - na) + len(na - nb), oneSide=0, friday=0, sunday=0, weekday=0,
              fullyClosed=0)
    pairs = []
    months_with_rows = set()
    for nm in names['BID']:
        if nm not in na:
            continue
        WHERE[:] = ['XAU/USD', nm[:7]]
        bid = duka_rows(os.path.join(duka, 'XAUUSD', 'h1', 'BID', nm))
        ask = duka_rows(os.path.join(duka, 'XAUUSD', 'h1', 'ASK', nm))
        amap = {}
        for r in ask:
            amap[r[0]] = r
        for r in bid:
            x = amap.pop(r[0], None)
            if x is None:
                st['oneSide'] += 1
                continue
            pairs.append((r[0], r, x))
        st['oneSide'] += len(amap)
    pairs.sort(key=lambda p: p[0])
    for p in pairs:
        months_with_rows.add(month_key(p[0]))
    kept = [p for p in pairs if p[0] >= Env.LOAD_FROM and p[0] + HOUR <= Env.END]
    st['rows'] = len(kept)
    filled = []
    for i, (ta, b, a) in enumerate(kept):
        filled.append((ta, (b[1], b[2], b[3], b[4]), (a[1], a[2], a[3], a[4]), 0))
        if i + 1 >= len(kept):
            continue
        tb = kept[i + 1][0]
        fb = (b[4], b[4], b[4], b[4])
        fa = (a[4], a[4], a[4], a[4])
        gap = tb - ta
        if gap <= HOUR:
            continue
        if gap > 24 * HOUR:
            if fc.js_day(ta) == 5:
                h = ta + HOUR
                lim = (ta // DAY) * DAY + 21 * HOUR
                while h <= lim and h < tb:
                    filled.append((h, fb, fa, 1))
                    st['friday'] += 1
                    h += HOUR
            if fc.js_day(tb) == 0:
                h = max((tb // DAY) * DAY + 17 * HOUR, ta + HOUR)
                while h < tb:
                    filled.append((h, fb, fa, 1))
                    st['sunday'] += 1
                    h += HOUR
        elif gap <= 3 * HOUR:
            h = ta + HOUR
            while h < tb:
                filled.append((h, fb, fa, 1))
                st['weekday'] += 1
                h += HOUR
    out = []
    for t, bid, ask, flat in filled:
        if bar_fully_closed(t, HOUR):
            st['fullyClosed'] += 1
            continue
        chart = tuple(fc.round_chart((bid[k] + ask[k]) / 2, 2) for k in range(4))
        out.append((t, chart, bid, ask, flat))
    # the real run stops when a month from LOAD_FROM's to the month before END's has no row after the join; the
    # walks hold every month, so here it is only counted (a data line)
    missing = []
    y, mo = fc.ymd(Env.LOAD_FROM)[:2]
    while '%04d-%02d' % (y, mo) < hi:
        if '%04d-%02d' % (y, mo) not in months_with_rows:
            missing.append('%04d-%02d' % (y, mo))
        mo += 1
        if mo > 12:
            y, mo = y + 1, 1
    return out, st, missing


def bar_fully_closed(t, step):
    """market-hours.ts barFullyClosed"""
    if not (step > 0) or step > 47 * HOUR:
        return False
    e = t + step - 1
    if fc.js_day(e) == 0 and fc.utc_hour(e) >= 17:
        return False
    return fc.is_market_closed(t) and fc.is_market_closed(e)


def is_num(v):
    """a JavaScript finite number: a JSON number (true and false are not), finite"""
    return type(v) in (int, float) and math.isfinite(v)


def _get(obj, key):
    return obj.get(key) if isinstance(obj, dict) else None


def _at(arr, k):
    return arr[k] if isinstance(arr, list) and 0 <= k < len(arr) else None


def share_raw_bars(body, sym):
    """research/stockmacd-check.py raw_bars (Yahoo's answer to bars; live-chart/stocks.ts parseYahooChart), with
    the spec's volume-0 rule (a): the last point of volume 0 less than an hour after the last bar pushed is joined to
    it. Returns ([ms, o, h, l, c] before the rounding and END, the number of timestamps)."""
    r = _at(_get(_get(body, 'chart'), 'result'), 0)
    if not isinstance(r, dict):
        raise InputError(f'{sym}: chart.result[0] is missing')
    ts = r.get('timestamp')
    if not isinstance(ts, list):
        raise InputError(f'{sym}: chart.result[0].timestamp is not an array')
    q = _at(_get(_get(r, 'indicators'), 'quote'), 0)
    if not isinstance(q, dict):
        raise InputError(f'{sym}: chart.result[0].indicators.quote[0] is missing')
    reg = _get(_get(_get(r, 'meta'), 'currentTradingPeriod'), 'regular')
    s_start, s_end = _get(reg, 'start'), _get(reg, 'end')
    se = s_end if is_num(s_start) and is_num(s_end) and s_end > s_start else None
    opens, highs, lows, closes = (q.get(k) for k in ('open', 'high', 'low', 'close'))
    vol = q.get('volume')
    bars = []
    last_ms = None
    nts = len(ts)
    for i in range(nts):
        tk = ts[i]
        o, h, l, c = _at(opens, i), _at(highs, i), _at(lows, i), _at(closes, i)
        if not (is_num(tk) and is_num(o) and is_num(h) and is_num(l) and is_num(c)):
            continue
        if c <= 0 or l <= 0 or h < l:
            continue
        ms = tk * 1000
        if isinstance(ms, float) and ms.is_integer():
            ms = int(ms)
        v = _at(vol, i)
        last_point = bool(bars) and i == nts - 1 and is_num(v) and v == 0 and ms - last_ms < HOUR      # (a)
        if bars and (last_point or (se is not None and ms >= se * 1000 and ms - last_ms < DAY)):     # (b)
            b = bars[-1]
            b[2] = max(b[2], h)
            b[3] = min(b[3], l)
            b[4] = c
            continue
        bars.append([ms, o, h, l, c])
        last_ms = ms
    return bars, nts


def load_share(yahoo, sym, dc):
    path = os.path.join(yahoo, sym + '.json')
    try:
        with open(path, 'rb') as f:
            body = json.loads(f.read())
    except Exception as e:  # noqa: BLE001
        raise InputError(f'{sym}: the Yahoo file not read ({type(e).__name__})')
    raw, nts = share_raw_bars(body, sym)
    last_open = raw[-1][0] if raw else None
    out = []
    for ms, o, h, l, c in raw:
        if ms < Env.END:
            chart = (fc.round_chart(o, dc), fc.round_chart(h, dc), fc.round_chart(l, dc), fc.round_chart(c, dc))
            out.append((ms, chart, chart, chart, 0))
    return out, nts, last_open


# ---------------------------------------------------------------- one instrument: its bars, judged bars and follows
class JB:
    """a judged bar: its window's guide and ATR, its labels, and the follows of a BUY (0) and a SELL (1) entered
    at its close (A, B) and at the next bar's open (X, XB)"""
    __slots__ = ('k', 'n', 't', 'T', 'half', 'move', 'lines', 'kinds', 'tri', 'Ap', 'atrU', 'cls', 'shut', 'm',
                 'aCost', 'xCost', 'A', 'X', 'cut', 'B', 'XB', 'sets', 'both')


class Inst:
    def __init__(self, ii):
        self.ii = ii
        self.sym, self.group = INSTR[ii]
        if self.group == 'fx':
            self.dc = self.dp = 3 if 'JPY' in self.sym else 5
        elif self.group == 'gold':
            self.dc, self.dp = 2, 3
        else:
            self.dc = self.dp = 1 if self.sym.endswith('.T') else 2
        self.scale = 10.0 ** self.dp                    # the exact number 10, 100, 1000 or 100000
        self.unit = UNIT[self.group]
        self.start = Env.SHARE_START if self.group == 'shares' else Env.START
        self.mid = Env.SHARE_MID if self.group == 'shares' else Env.MID
        self.sizes = SHARE_TP if self.group == 'shares' else [10]
        self.gold = None
        self.big_moves = None
        self.jbs = []

    def P(self, x):
        """P(x) = Math.round(x * 10^dp): the price in whole points"""
        return fc.js_round(x * self.scale)

    def U(self, x, E):
        """the unit of x points: FX pips, gold dollars, shares percent of the entry E (in points)"""
        if self.group == 'fx':
            return x / 10
        if self.group == 'gold':
            return x / 1000
        return (100 * x) / E

    def set_bars(self, bars):
        """bars: (t, chart (o, h, l, c), bid (o, h, l, c), ask (o, h, l, c), flat), oldest first"""
        self.N = len(bars)
        self.t = [b[0] for b in bars]
        self.h = [b[1][1] for b in bars]
        self.l = [b[1][2] for b in bars]
        self.c = [b[1][3] for b in bars]
        self.flat = [b[4] for b in bars]
        P = self.P
        self.pbo = [P(b[2][0]) for b in bars]
        self.pbh = [P(b[2][1]) for b in bars]
        self.pbl = [P(b[2][2]) for b in bars]
        self.pbc = [P(b[2][3]) for b in bars]
        self.pao = [P(b[3][0]) for b in bars]
        self.pah = [P(b[3][1]) for b in bars]
        self.pal = [P(b[3][2]) for b in bars]
        self.pac = [P(b[3][3]) for b in bars]
        self.index()

    def index(self):
        """the search index (flowz-check.py Seek: blocks' minimum and maximum) and the bars' own tables"""
        N = self.N
        self.s_bh, self.s_bl = fc.Seek(self.pbh, False), fc.Seek(self.pbl, True)
        self.s_ah, self.s_al = fc.Seek(self.pah, False), fc.Seek(self.pal, True)
        nxt = [None] * N                                 # the first bar after n with flat 0
        k = None
        for n in range(N - 1, -1, -1):
            nxt[n] = k
            if not self.flat[n]:
                k = n
        self.nxt = nxt
        sess = [0] * N                                   # a share's place in its session (UTC day)
        for n in range(1, N):
            if self.t[n] // DAY == self.t[n - 1] // DAY:
                sess[n] = sess[n - 1] + 1
        self.sess = sess
        self.L1 = -1                                     # the last bar (any) with T < mid
        for n in range(N):
            if self.t[n] + HOUR < self.mid:
                self.L1 = n

    # ---- (A) take profit and stop at ATR x 1
    def follow_a(self, n, j0, buy, E, Ap, m=None):
        """from bar j0 (n + 1 at the close; m at the next open, where no gap is counted at m):
        (out, rWorst, rBest, bars, gap). Index: the first bar reaching each level (a whole number of points d
        reaches Ap when d >= ceil(Ap))."""
        N = self.N
        c = math.ceil(Ap)
        if buy:
            ku, kd = self.s_bh.first(j0, E + c), self.s_bl.first(j0, E - c)
        else:
            ku, kd = self.s_al.first(j0, E - c), self.s_ah.first(j0, E + c)
        if ku < 0 and kd < 0:
            r = ((self.pbc[N - 1] - E) if buy else (E - self.pac[N - 1])) / Ap
            return ('open', r, r, N - 1 - n, 0)
        if kd < 0 or (0 <= ku < kd):
            out, j = 'tp', ku
        elif ku < 0 or kd < ku:
            out, j = 'sl', kd
        else:
            out, j = 'amb', ku
        return self._a_out(n, j, out, buy, E, Ap, m)

    def _a_out(self, n, j, out, buy, E, Ap, m):
        gap = 0
        if j != m:
            if buy:
                o = self.pbo[j]
                gu, gd = o - E >= Ap, E - o >= Ap
            else:
                o = self.pao[j]
                gu, gd = E - o >= Ap, o - E >= Ap
            gap = int(gu if out == 'tp' else gd if out == 'sl' else (gu or gd))
        if out == 'tp':
            return ('tp', 1, 1, j - n, gap)
        if out == 'sl':
            return ('sl', -1, -1, j - n, gap)
        return ('amb', -1, 1, j - n, gap)

    def walk_a(self, n, j0, buy, E, Ap, m=None):
        """(A) bar by bar, as the spec writes it (check 9)"""
        N = self.N
        for j in range(j0, N):
            if buy:
                up, dn = self.pbh[j] - E >= Ap, E - self.pbl[j] >= Ap
            else:
                up, dn = E - self.pal[j] >= Ap, self.pah[j] - E >= Ap
            if up and dn:
                return self._a_out(n, j, 'amb', buy, E, Ap, m)
            if up:
                return self._a_out(n, j, 'tp', buy, E, Ap, m)
            if dn:
                return self._a_out(n, j, 'sl', buy, E, Ap, m)
        r = ((self.pbc[N - 1] - E) if buy else (E - self.pac[N - 1])) / Ap
        return ('open', r, r, N - 1 - n, 0)

    def cut_of(self, n, buy, E, Ap, res):
        """the cut follow: rWorst when the trade is out at or before L1 and not open; else open at L1's close"""
        if n + res[3] <= self.L1 and res[0] != 'open':
            return res[1]
        L1 = self.L1
        return ((self.pbc[L1] - E) if buy else (E - self.pac[L1])) / Ap

    # ---- (B) the owner's way: take profit, no stop
    def target_of(self, buy, E, size):
        if self.group == 'fx':
            return (E + 100 if buy else E - 100), FX_TP_PIPS
        if self.group == 'gold':
            return (E + 10000 if buy else E - 10000), GOLD_TP_USD
        return (E * (1 + size / 100) if buy else E * (1 - size / 100)), size

    def follow_b(self, n, j0, buy, E, size):
        """from bar j0: (out, pl, mae, bars, hours). Index: the first bar reaching the target (a whole number of
        points p >= target when p >= ceil(target); p <= target when p <= floor(target)); the worst over the bars
        followed through the bar out from the blocks' extremes."""
        N = self.N
        target, tpv = self.target_of(buy, E, size)
        k = self.s_bh.first(j0, math.ceil(target)) if buy else self.s_al.first(j0, math.floor(target))
        if k >= 0:
            out, ex, pl = 'tp', k, tpv
        else:
            out, ex = 'open', N - 1
            pl = self.U((self.pbc[ex] - E) if buy else (E - self.pac[ex]), E)
        worst = 0
        if j0 <= ex:
            w = E - self.s_bl.ext(j0, ex) if buy else self.s_ah.ext(j0, ex) - E
            if w > worst:
                worst = w
        return (out, pl, self.U(worst, E), ex - n, (self.t[ex] - self.t[n]) / HOUR)

    def walk_b(self, n, j0, buy, E, size):
        """(B) bar by bar, as the spec writes it: the worst first, then the target (check 9)"""
        N = self.N
        target, tpv = self.target_of(buy, E, size)
        worst = 0
        for j in range(j0, N):
            w = E - self.pbl[j] if buy else self.pah[j] - E
            if w > worst:
                worst = w
            if (self.pbh[j] >= target) if buy else (self.pal[j] <= target):
                return ('tp', tpv, self.U(worst, E), j - n, (self.t[j] - self.t[n]) / HOUR)
        ex = N - 1
        pl = self.U((self.pbc[ex] - E) if buy else (E - self.pac[ex]), E)
        return ('open', pl, self.U(worst, E), ex - n, (self.t[ex] - self.t[n]) / HOUR)

    # ---- the judged bars
    def label(self, n):
        """the next bar with flat 0 (m, or None) and the entry's label: shut when there is none, when it opens more
        than 1 hour after t[n], or when n is a .T share's bar opening at 02:00 UTC (t[n] mod 86400000 == 7200000:
        11:00 JST, it ends at 11:30 for the lunch break, though Yahoo stamps the next bar 03:00 UTC)"""
        m = self.nxt[n]
        lunch = self.group == 'shares' and self.sym.endswith('.T') and self.t[n] % DAY == 2 * HOUR
        return m, m is None or self.t[m] - self.t[n] > HOUR or lunch

    def judge(self, prob, require=True):
        N, t, h, l, c, flat = self.N, self.t, self.h, self.l, self.c, self.flat
        self.before = self.short = self.flat_skipped = 0
        jbs = []
        for n in range(N):
            T = t[n] + HOUR
            if T < self.start:
                self.before += 1
                continue
            if n < LAST:
                self.short += 1
                continue
            if flat[n]:
                self.flat_skipped += 1
                continue
            WHERE[:] = [self.sym, iso(t[n])]
            lo = n - LAST
            H, L, C = h[lo:n + 1], l[lo:n + 1], c[lo:n + 1]
            g = guide(H, L, C)
            Ap = atr_series(H, L, C)[LAST] * self.scale
            if not Ap > 0:
                raise InputError(f'{self.sym} {iso(t[n])}: the ATR is not above 0 (the run stops)')
            jb = JB()
            jb.k, jb.n, jb.t, jb.T = len(jbs), n, t[n], T
            jb.half = 1 if T < self.mid else 2
            jb.move, jb.lines = g[0], g[1:5]
            jb.kinds = broken_at_last(g, LAST)
            jb.tri = tri_of(g)
            jb.Ap = Ap
            jb.atrU = self.U(Ap, self.pbc[n])            # a share's entry P(c[n]) either way
            jb.cls = (t[n] % DAY) // HOUR if self.group != 'shares' else self.sess[n]
            m, jb.shut = self.label(n)
            jb.m = m
            E = (self.pac[n], self.pbc[n])               # a BUY at the ask close, a SELL at the bid close
            jb.aCost = (self.pac[n] - self.pbc[n]) / Ap
            jb.A = tuple(self.follow_a(n, n + 1, s == 0, E[s], Ap) for s in (0, 1))
            jb.cut = tuple(self.cut_of(n, s == 0, E[s], Ap, jb.A[s]) for s in (0, 1)) if jb.half == 1 else None
            jb.B = tuple(tuple(self.follow_b(n, n + 1, s == 0, E[s], x) for x in self.sizes) for s in (0, 1))
            if m is not None:
                E2 = (self.pao[m], self.pbo[m])
                jb.xCost = (self.pao[m] - self.pbo[m]) / Ap
                jb.X = tuple(self.follow_a(n, m, s == 0, E2[s], Ap, m) for s in (0, 1))
                jb.XB = tuple(tuple(self.follow_b(n, m, s == 0, E2[s], x) for x in self.sizes) for s in (0, 1))
            else:
                jb.xCost = jb.X = jb.XB = None
            jb.sets, jb.both = sets_of(jb.move, jb.kinds, jb.tri)
            if jb.kinds or len(jbs) % CHECK_EVERY == 0:
                self.walk_check(jb, E, prob)
            jbs.append(jb)
        self.jbs = jbs
        if not require:
            return
        if self.short:
            raise InputError(f'{self.sym}: {self.short} bars at or after the start with fewer than 119 bars before '
                             f'them (short; the run stops)')
        if not any(jb.half == 1 for jb in jbs) or not any(jb.half == 2 for jb in jbs):
            raise InputError(f'{self.sym}: no judged bar in one of the halves (the run stops)')

    def walk_check(self, jb, E, prob):
        """check 9: the follows with the index against the bar-by-bar walk"""
        n, m, Ap = jb.n, jb.m, jb.Ap
        for s in (0, 1):
            prob['walks'] += 1
            got = [jb.A[s]] + list(jb.B[s])
            ref = [self.walk_a(n, n + 1, s == 0, E[s], Ap)] + [self.walk_b(n, n + 1, s == 0, E[s], x)
                                                               for x in self.sizes]
            if m is not None:
                E2 = self.pao[m] if s == 0 else self.pbo[m]
                got += [jb.X[s]] + list(jb.XB[s])
                ref += [self.walk_a(n, m, s == 0, E2, Ap, m)] + [self.walk_b(n, m, s == 0, E2, x) for x in self.sizes]
            if got != ref:
                prob['bad'].append(f'{self.sym} {iso(jb.t)} {SIDES[s]}: a follow with the index differs from the '
                                   f'bar-by-bar walk')


def sets_of(move, kinds, tri):
    """the sets a bar gives trades in: set -> (its flow sides, its fade sides); and whether its signals have both
    flow sides (bothSides)"""
    res = {}
    flows = []
    for k in kinds:
        f = FLOW_SIDE[(move, k)]
        res[k] = ((f,), (1 - f,))
        if f not in flows:
            flows.append(f)
    flows.sort()
    if kinds:
        anyv = (tuple(flows), tuple(sorted(1 - f for f in flows)))
        if tri:
            res['triangle'] = anyv
        res['any'] = anyv
    return res, len(flows) == 2


# ---------------------------------------------------------------- the summaries (GA, GB) and the baselines
def in_half(jb, half):
    return half == 'all' or jb.half == half


def ga_of(items, base):
    """GA over the trades (each (side, out, rWorst, rBest, bars, gap, cost, atr, shut, overlapped, sameHour), in the
    order of adding); base: (the BUY GA, the SELL GA) of the same object for rWorstMix, or None for a baseline"""
    n = len(items)
    buy = sum(1 for x in items if x[0] == 0)
    sell = n - buy
    outs = [x[1] for x in items]
    tp, sl, amb, op = outs.count('tp'), outs.count('sl'), outs.count('amb'), outs.count('open')
    rw = [x[2] for x in items]
    rb = [x[3] for x in items]
    rws = add(rw) if n else None
    rbs = add(rb) if n else None
    opens = [x[2] for x in items if x[1] == 'open']
    bars = [x[4] for x in items]
    g = dict(trades=n, buy=buy, sell=sell, tp=tp, sl=sl, amb=amb, open=op, gapExits=sum(x[5] for x in items),
             winWorst=(100 * tp) / n if n else None, winBest=(100 * (tp + amb)) / n if n else None,
             rWorstSum=rws, rWorstMean=rws / n if n else None, rBestSum=rbs, rBestMean=rbs / n if n else None)
    if base is None or n == 0:
        g['rWorstMix'] = None
    else:
        g['rWorstMix'] = (buy * base[0]['rWorstMean'] + sell * base[1]['rWorstMean']) / n
    # plWorstMean, plBestMean: rWorst x atr, rBest x atr, atr the row's (U(Ap); a share's in percent of P(c[n]), also
    # at the next open: read so, the spec names the row's atr)
    g.update(plWorstMean=mean([x[2] * x[7] for x in items]), plBestMean=mean([x[3] * x[7] for x in items]),
             openRSum=add(opens) if opens else None, openRWorst=vmin(opens),
             barsMedian=median(bars), barsMax=vmax(bars), costMean=mean([x[6] for x in items]),
             entryShut=sum(1 for x in items if x[8]))
    if base is None:
        g.update(overlapped=None, apartRWorstMean=None, sameHour=None)
    else:
        g.update(overlapped=sum(1 for x in items if x[9]), apartRWorstMean=mean([x[2] for x in items if not x[9]]),
                 sameHour=sum(1 for x in items if x[10]))
    return {k: g[k] for k in GA_KEYS}


def gb_of(items, base):
    """GB over the trades (each (side, out, pl, mae, hours), in the order of adding); base as ga_of's"""
    n = len(items)
    buy = sum(1 for x in items if x[0] == 0)
    sell = n - buy
    tps = [x for x in items if x[1] == 'tp']
    ops = [x for x in items if x[1] == 'open']
    tp, op = len(tps), len(ops)
    pls = [x[2] for x in items]
    pls_sum = add(pls) if n else None
    ops_pl = [x[2] for x in ops]
    ops_sum = add(ops_pl) if op else None
    tph = [x[4] for x in tps]
    maes = [x[3] for x in items]
    hrs_b = [x[4] for x in items if x[0] == 0]
    hrs_s = [x[4] for x in items if x[0] == 1]
    g = dict(trades=n, buy=buy, sell=sell, tp=tp, open=op, win=(100 * tp) / n if n else None,
             openShare=(100 * op) / n if n else None, plSum=pls_sum, plMean=pls_sum / n if n else None,
             plMedian=median(pls), openPlSum=ops_sum, openPlMean=ops_sum / op if op else None,
             openPlWorst=vmin(ops_pl), tpHoursMedian=median(tph), tpHoursP90=p90(tph), tpHoursMax=vmax(tph),
             within1=sum(1 for v in tph if v <= 1), within24=sum(1 for v in tph if v <= 24),
             within168=sum(1 for v in tph if v <= 168), maeMedian=median(maes), maeP90=p90(maes), maeMax=vmax(maes),
             tpMaeMax=vmax([x[3] for x in tps]), openMaeMax=vmax([x[3] for x in ops]),
             openHoursMedian=median([x[4] for x in ops]),
             openHoursMedianBuy=median([x[4] for x in ops if x[0] == 0]),
             openHoursMedianSell=median([x[4] for x in ops if x[0] == 1]),
             openHoursMax=vmax([x[4] for x in ops]),
             hoursHeld=add([x[4] for x in items]) if n else None,
             hoursHeldBuy=add(hrs_b) if hrs_b else None, hoursHeldSell=add(hrs_s) if hrs_s else None)
    if base is None or n == 0:
        g.update(plMix=None, winMix=None, openShareMix=None, openPlMeanMix=None, plGap=None, winGap=None)
    else:
        B, S = base
        g['plMix'] = (buy * B['plMean'] + sell * S['plMean']) / n
        g['winMix'] = (buy * B['win'] + sell * S['win']) / n
        g['openShareMix'] = (buy * B['openShare'] + sell * S['openShare']) / n
        num = buy * (B['openPlSum'] if B['openPlSum'] is not None else 0) + \
            sell * (S['openPlSum'] if S['openPlSum'] is not None else 0)
        den = buy * B['open'] + sell * S['open']
        g['openPlMeanMix'] = num / den if den != 0 else None
        g['plGap'] = g['plMean'] - g['plMix']
        g['winGap'] = g['win'] - g['winMix']
    return {k: g[k] for k in GB_KEYS}


# ---------------------------------------------------------------- the random entries
class Pool:
    """an instrument's judged bars in a half (at the next open those with a next bar; 'p': before RULES_SEEN),
    in order, with the (A) result of the BUY and of the SELL at each, at the same entry"""

    def __init__(self, inst, half, entry):
        jbs = [jb for jb in inst.jbs if jb.half == half and (entry != 'x' or jb.m is not None)
               and (entry != 'p' or jb.T < Env.RULES_SEEN)]
        self.t = [jb.t for jb in jbs]
        self.M = len(jbs)
        nx = entry == 'x'
        res = [jb.X if nx else jb.A for jb in jbs]
        self.rw = [[r[s][1] for r in res] for s in (0, 1)]
        self.rb = [[r[s][2] for r in res] for s in (0, 1)]
        self.tp = [[1 if r[s][0] == 'tp' else 0 for r in res] for s in (0, 1)]
        self.amb = [[1 if r[s][0] == 'amb' else 0 for r in res] for s in (0, 1)]
        self.cost = [jb.xCost if nx else jb.aCost for jb in jbs]
        self.cut = [[jb.cut[s] if jb.cut is not None else None for jb in jbs] for s in (0, 1)]
        self.by_cls = {}
        for p, jb in enumerate(jbs):
            self.by_cls.setdefault(jb.cls, []).append(p)


def draw_uniform(seed, pool, nB, nS, D):
    """D draws: nB times the pool's bar floor(next() * M) and the BUY there, then nS times for a SELL"""
    M = pool.M
    sW, sB, sC, tpd, ambd = [0.0] * D, [0.0] * D, [0.0] * D, [0] * D, [0] * D
    s = seed & M32
    cost = pool.cost
    for d in range(D):
        w = b = cc = 0.0
        tp = am = 0
        for side, cnt in ((0, nB), (1, nS)):
            rw, rb, tpf, amf = pool.rw[side], pool.rb[side], pool.tp[side], pool.amb[side]
            for _ in range(cnt):
                s = (s + 0x6D2B79F5) & M32
                t = ((s ^ (s >> 15)) * (s | 1)) & M32
                t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & M32))) & M32
                i = int((((t ^ (t >> 14)) & M32) / 4294967296) * M)
                w += rw[i]
                b += rb[i]
                cc += cost[i]
                tp += tpf[i]
                am += amf[i]
        sW[d], sB[d], sC[d], tpd[d], ambd[d] = w, b, cc, tp, am
    return sW, sB, sC, tpd, ambd, None


def draw_hour(seed, pool, trades, D, want_cut):
    """D draws: for each of the set's trades (its hour class, its side) in order, the bar floor(next() * M_c) of the
    pool's bars of that class, on the trade's side; with want_cut also the drawn trades' rCut"""
    sW, sB, sC, tpd, ambd = [0.0] * D, [0.0] * D, [0.0] * D, [0] * D, [0] * D
    sCut = [0.0] * D if want_cut else None
    s = seed & M32
    cost = pool.cost
    plan = [(pool.by_cls[c], len(pool.by_cls[c]), pool.rw[sd], pool.rb[sd], pool.tp[sd], pool.amb[sd], pool.cut[sd])
            for c, sd in trades]
    for d in range(D):
        w = b = cc = cu = 0.0
        tp = am = 0
        for lst, M, rw, rb, tpf, amf, cut in plan:
            s = (s + 0x6D2B79F5) & M32
            t = ((s ^ (s >> 15)) * (s | 1)) & M32
            t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & M32))) & M32
            i = lst[int((((t ^ (t >> 14)) & M32) / 4294967296) * M)]
            w += rw[i]
            b += rb[i]
            cc += cost[i]
            tp += tpf[i]
            am += amf[i]
            if want_cut:
                cu += cut[i]
        sW[d], sB[d], sC[d], tpd[d], ambd[d] = w, b, cc, tp, am
        if want_cut:
            sCut[d] = cu
    return sW, sB, sC, tpd, ambd, sCut


def draw_shift(seed, pools, trades, D):
    """D draws of one whole-day shift a draw, shared by the scope's members: pools the members' pools (in order),
    trades (member, t, side) in the scope's order. None when Dn < 2."""
    firsts = [p.t[0] // DAY for p in pools if p.M]
    lasts = [p.t[-1] // DAY for p in pools if p.M]
    if not firsts:
        return None
    d0, d1 = min(firsts), max(lasts)
    Dn = d1 - d0 + 1
    if Dn < 2:
        return None
    sW, sB, sC, tpd, ambd = [0.0] * D, [0.0] * D, [0.0] * D, [0] * D, [0] * D
    s = seed & M32
    memo = {}
    for d in range(D):
        s = (s + 0x6D2B79F5) & M32
        t = ((s ^ (s >> 15)) * (s | 1)) & M32
        t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & M32))) & M32
        sh = 1 + int((((t ^ (t >> 14)) & M32) / 4294967296) * (Dn - 1))
        got = memo.get(sh)
        if got is None:                                  # a draw's sums depend on its shift alone
            w = b = cc = 0.0
            tp = am = 0
            for mi, tn, sd in trades:
                p = pools[mi]
                k = tn // DAY
                x = (d0 + ((k - d0 + sh) % Dn)) * DAY + (tn - k * DAY)
                i = bisect.bisect_left(p.t, x)
                if i >= p.M:
                    i = 0
                w += p.rw[sd][i]
                b += p.rb[sd][i]
                cc += p.cost[i]
                tp += p.tp[sd][i]
                am += p.amb[sd][i]
            got = (w, b, cc, tp, am)
            memo[sh] = got
        sW[d], sB[d], sC[d], tpd[d], ambd[d] = got
    return sW, sB, sC, tpd, ambd, None


def sum_draws(parts, D):
    """a scope's uniform or hour draws: the members' draws d added from 0 in the instruments' order"""
    parts = [p for p in parts if p is not None]
    if not parts:
        return None
    out = []
    for q in range(6):
        if parts[0][q] is None:
            out.append(None)
            continue
        zero = 0.0 if q in (0, 1, 2, 5) else 0
        acc = [zero] * D
        for p in parts:
            arr = p[q]
            for d in range(D):
                acc[d] += arr[d]
        out.append(acc)
    return tuple(out)


def pct_of(v, xs):
    """(100 * (below + equal / 2)) / DRAWS: the place of v among the draws' values"""
    below = sum(1 for x in xs if x < v)
    equal = sum(1 for x in xs if x == v)
    return (100 * (below + equal / 2)) / len(xs)


def ra_of(g, dr, D):
    """RA of a set's GA g and its draws dr (sW, sB, sC, tp, amb, sCut); None with no trade or no draws"""
    if dr is None or g['trades'] == 0:
        return None
    n = g['trades']
    sW, sB, sC, tpd, ambd = dr[:5]
    v = [x / n for x in sW]
    mw = add(v) / D
    ss = 0.0
    for x in v:
        ss += (x - mw) * (x - mw)
    vs = sorted(v)
    q = math.floor(0.025 * D)
    vb = [x / n for x in sB]
    out = dict(n=n, buy=g['buy'], sell=g['sell'], draws=D, rWorstDrawMean=mw, rWorstDrawSd=math.sqrt(ss / D),
               rWorstDrawLo=vs[q], rWorstDrawHi=vs[D - 1 - q], rBestDrawMean=add(vb) / D,
               winWorstDrawMean=add([(100 * x) / n for x in tpd]) / D,
               winBestDrawMean=add([(100 * (x + y)) / n for x, y in zip(tpd, ambd)]) / D,
               costDrawMean=add([x / n for x in sC]) / D, excess=g['rWorstMean'] - mw,
               pRWorst=pct_of(g['rWorstMean'], v), pRBest=pct_of(g['rBestMean'], vb),
               pWinWorst=pct_of(g['tp'], tpd), pWinBest=pct_of(g['tp'] + g['amb'], [x + y for x, y in zip(tpd, ambd)]))
    return {k: out[k] for k in RA_KEYS}


def seed_of(kind, entry, x, hh, si, di):
    return SEED_BASE + OFF[(kind, entry)] + (((x * 2 + hh) * 6 + si) * 2 + di)


# ---------------------------------------------------------------- a whole run (one data set)
class Dataset:
    def __init__(self, insts):
        self.insts = insts
        self.by_ii = {inst.ii: inst for inst in insts}
        self.pools = {}
        self.idraws = {}
        self.prob = None

    def prepare(self):
        """the trades of each instrument, set and direction (by bar, the BUY before the SELL), the overlap flags
        and the same-hour keys"""
        self.same = {}
        for inst in self.insts:
            inst.trades = {}
            for si, sname in enumerate(SETS):
                for di in (0, 1):
                    trs = []
                    for jb in inst.jbs:
                        if sname in jb.sets:
                            sides = jb.sets[sname][di]
                            for s in (0, 1):
                                if s in sides:
                                    trs.append((jb, s))
                    inst.trades[(sname, di)] = trs
                    for jb, s in trs:
                        self.same.setdefault((inst.group, sname, di, s, jb.T), set()).add(inst.ii)
            # overlapped: read as a property of the trade over the whole period (an earlier trade of the same
            # instrument, set, direction and side, in either half), with the follow of its own entry (the close's
            # aBars at the close and for aLive, xBars among the trades with a next bar at the next open). sameHour
            # (the keys above): another instrument of the group with a signal trade of the same set, direction, side
            # and T0, whatever its entry; the same flag at the close, aLive and the next open.
            inst.ov = {}
            for key, trs in inst.trades.items():
                for entry in ('a', 'x'):
                    flags = {}
                    for s in (0, 1):
                        end = -1
                        for jb, sd in trs:
                            if sd != s:
                                continue
                            if entry == 'x' and jb.m is None:
                                continue
                            r = jb.X[s] if entry == 'x' else jb.A[s]
                            flags[(jb.n, s)] = end > jb.n
                            e = INF if r[0] == 'open' else jb.n + r[3]
                            if e > end:
                                end = e
                    inst.ov[(entry,) + key] = flags

    def members(self, zi):
        return [self.by_ii[i] for i in SCOPES[zi][1] if i in self.by_ii]

    # ---- the trades of a scope, in the order of adding
    def a_items(self, members, half, sname, di, entry, pre=False):
        out = []
        for inst in members:
            ov = inst.ov[('x' if entry == 'aNext' else 'a', sname, di)]
            for jb, s in inst.trades[(sname, di)]:
                if not in_half(jb, half) or (pre and not jb.T < Env.RULES_SEEN):
                    continue
                if entry == 'aLive' and jb.shut:
                    continue
                if entry == 'aNext':
                    if jb.m is None:
                        continue
                    r, cost = jb.X[s], jb.xCost
                else:
                    r, cost = jb.A[s], jb.aCost
                sh = len(self.same[(inst.group, sname, di, s, jb.T)]) > 1
                out.append((s, r[0], r[1], r[2], r[3], r[4], cost, jb.atrU, jb.shut, ov[(jb.n, s)], sh))
        return out

    def b_items(self, members, half, sname, di, entry, q):
        out = []
        for inst in members:
            for jb, s in inst.trades[(sname, di)]:
                if not in_half(jb, half):
                    continue
                if entry == 'bLive' and jb.shut:
                    continue
                if entry == 'bNext':
                    if jb.m is None:
                        continue
                    r = jb.XB[s][q]
                else:
                    r = jb.B[s][q]
                out.append((s, r[0], r[1], r[2], r[4]))
        return out

    def base_items(self, members, half, entry, q=None):
        """the baseline's BUY, SELL and both (by bar, the BUY before the SELL), members in order"""
        buy, sell, both = [], [], []
        nx = entry in ('aNext', 'bNext')
        live = entry in ('aLive', 'bLive')
        for inst in members:
            for jb in inst.jbs:
                if not in_half(jb, half) or (live and jb.shut) or (nx and jb.m is None):
                    continue
                for s in (0, 1):
                    if q is None:
                        r = jb.X[s] if nx else jb.A[s]
                        it = (s, r[0], r[1], r[2], r[3], r[4], jb.xCost if nx else jb.aCost, jb.atrU, jb.shut,
                              None, None)
                    else:
                        r = jb.XB[s][q] if nx else jb.B[s][q]
                        it = (s, r[0], r[1], r[2], r[4])
                    (buy if s == 0 else sell).append(it)
                    both.append(it)
        return buy, sell, both

    def A_of(self, members, half, entry):
        bb, bs, both = self.base_items(members, half, entry)
        B, S, BO = ga_of(bb, None), ga_of(bs, None), ga_of(both, None)
        out = {}
        for sname in SETS:
            d = {}
            for di in (0, 1):
                d[DIRS[di]] = ga_of(self.a_items(members, half, sname, di, entry), (B, S))
            f, fd = d['flow'], d['fade']
            d['paired'] = (f['rWorstMean'] - fd['rWorstMean']) / 2 if f['trades'] else None
            out[sname] = d
        out['base'] = {'BUY': B, 'SELL': S, 'both': BO}
        return out

    def BB_of(self, members, half, entry):
        out = {}
        for q, x in enumerate(members[0].sizes):
            bb, bs, both = self.base_items(members, half, entry, q)
            B, S, BO = gb_of(bb, None), gb_of(bs, None), gb_of(both, None)
            g = {}
            for sname in SETS:
                g[sname] = {DIRS[di]: gb_of(self.b_items(members, half, sname, di, entry, q), (B, S)) for di in (0, 1)}
            g['base'] = {'BUY': B, 'SELL': S, 'both': BO}
            out['tp' + js_str(x)] = g
        return out

    # ---- the draws
    def pool(self, inst, half, entry):
        key = (inst.ii, half, entry)
        p = self.pools.get(key)
        if p is None:
            p = Pool(inst, half, entry)
            self.pools[key] = p
        return p

    def inst_draws(self, inst, half, entry, sname, di, kind):
        """an instrument's uniform or hour draws for (half, set, direction, entry); entry 'c', 'x' or 'p'"""
        key = (inst.ii, half, entry, sname, di, kind)
        if key in self.idraws:
            return self.idraws[key]
        trs = [(jb, s) for jb, s in inst.trades[(sname, di)] if jb.half == half
               and (entry != 'x' or jb.m is not None) and (entry != 'p' or jb.T < Env.RULES_SEEN)]
        if not trs:
            self.idraws[key] = None
            return None
        pool = self.pool(inst, half, entry)
        si = SETS.index(sname)
        seed = seed_of(kind, entry, inst.ii, half - 1, si, di)
        D = Env.DRAWS
        if kind == 'uniform':
            nB = sum(1 for _, s in trs if s == 0)
            got = draw_uniform(seed, pool, nB, len(trs) - nB, D)
        else:
            got = draw_hour(seed, pool, [(jb.cls, s) for jb, s in trs], D, half == 1 and entry == 'c')
        self.idraws[key] = got
        return got

    def scope_draws(self, zi, half, entry, sname, di, kind):
        members = self.members(zi)
        if kind != 'shift':
            return sum_draws([self.inst_draws(inst, half, entry, sname, di, kind) for inst in members], Env.DRAWS)
        pools = [self.pool(inst, half, entry) for inst in members]
        trades = []
        for mi, inst in enumerate(members):
            for jb, s in inst.trades[(sname, di)]:
                if jb.half == half and (entry != 'x' or jb.m is not None) and (entry != 'p' or jb.T < Env.RULES_SEEN):
                    trades.append((mi, jb.t, s))
        if not trades:
            return None
        seed = seed_of('shift', entry, zi, half - 1, SETS.index(sname), di)
        return draw_shift(seed, pools, trades, Env.DRAWS)

    def Q_of(self, zi, half, entry, A):
        out = {}
        for sname in SETS:
            d = {}
            for di in (0, 1):
                g = A[sname][DIRS[di]]
                if g['trades'] == 0:
                    d[DIRS[di]] = {'uniform': None, 'hour': None, 'shift': None}
                    continue
                d[DIRS[di]] = {k: ra_of(g, self.scope_draws(zi, half, entry, sname, di, k), Env.DRAWS)
                               for k in DRAW_KINDS}
            out[sname] = d
        return out

    # ---- the scopes
    def H_of(self, zi, half):
        members = self.members(zi)
        judged = sum(1 for inst in members for jb in inst.jbs if in_half(jb, half))
        a = self.A_of(members, half, 'a')
        aNext = self.A_of(members, half, 'aNext')
        return dict(judged=judged, a=a, rand=None if half == 'all' else self.Q_of(zi, half, 'c', a),
                    b=self.BB_of(members, half, 'b'), aLive=self.A_of(members, half, 'aLive'),
                    bLive=self.BB_of(members, half, 'bLive'), aNext=aNext,
                    randNext=None if half == 'all' else self.Q_of(zi, half, 'x', aNext),
                    bNext=self.BB_of(members, half, 'bNext'))

    def S_of(self, zi):
        name, mem = SCOPES[zi]
        unit = UNIT[INSTR[mem[0]][1]]
        return dict(scope=name, unit=unit, halves={'h1': self.H_of(zi, 1), 'h2': self.H_of(zi, 2),
                                                   'all': self.H_of(zi, 'all')})

    def I_of(self, inst):
        jbs = inst.jbs
        sig = [jb for jb in jbs if jb.kinds]
        lines = {k: sum(1 for jb in jbs if jb.lines[q] is not None) for q, k in enumerate(KINDS)}
        lines['triangle'] = sum(1 for jb in jbs if jb.tri)
        L1 = inst.L1
        return dict(sym=inst.sym, group=inst.group, unit=inst.unit, bars=inst.N, first=iso(inst.t[0]),
                    last=iso(inst.t[-1]), short=inst.short, flatSkipped=inst.flat_skipped, judged=len(jbs),
                    **{'from': iso(jbs[0].T)}, mid=iso(inst.mid), to=iso(inst.t[-1] + HOUR),
                    lastH1=iso(inst.t[L1]) if L1 >= 0 else None,
                    judgedH1=sum(1 for jb in jbs if jb.half == 1), judgedH2=sum(1 for jb in jbs if jb.half == 2),
                    judgedLive=sum(1 for jb in jbs if not jb.shut), judgedShut=sum(1 for jb in jbs if jb.shut),
                    noNext=sum(1 for jb in jbs if jb.m is None), down=sum(1 for jb in jbs if jb.move == 'down'),
                    up=sum(1 for jb in jbs if jb.move == 'up'), lines=lines,
                    broken={k: sum(1 for jb in jbs if k in jb.kinds) for k in KINDS}, signalBars=len(sig),
                    bothSides=sum(1 for jb in sig if jb.both), triangleSignalBars=sum(1 for jb in sig if jb.tri),
                    signalShut=sum(1 for jb in sig if jb.shut),
                    trades={s: len(inst.trades[(s, 0)]) for s in SETS}, bigMoves=inst.big_moves, gold=inst.gold)

    # ---- the choice and the confirmation
    def candidates(self, scopes):
        out = []
        for g in GROUPS:
            zi = GROUP_ZI[g]
            members = self.members(zi)
            for si, sname in enumerate(SETS):
                for di in (0, 1):
                    a = scopes[zi]['halves']['h1']['a'][sname][DIRS[di]]
                    n = a['trades']
                    cuts, cross = [], 0
                    for inst in members:
                        for jb, s in inst.trades[(sname, di)]:
                            if jb.half != 1:
                                continue
                            cuts.append(jb.cut[s])
                            if jb.n + jb.A[s][3] > inst.L1:
                                cross += 1
                    c = dict(group=g, set=sname, dir=DIRS[di], trades=n, crossMid=cross, rCutMean=mean(cuts),
                             rCutDrawMean=None, rCutDrawSd=None, score=None)
                    if n:
                        dr = self.scope_draws(zi, 1, 'c', sname, di, 'hour')
                        u = [x / n for x in dr[5]]
                        D = Env.DRAWS
                        mu = add(u) / D
                        ss = 0.0
                        for x in u:
                            ss += (x - mu) * (x - mu)
                        sd = math.sqrt(ss / D)
                        c['rCutDrawMean'], c['rCutDrawSd'] = mu, sd
                        if n >= MIN_TRADES and sd > 0:
                            c['score'] = (c['rCutMean'] - mu) / sd
                    out.append(c)
        return out

    @staticmethod
    def choose(cands):
        best = None
        for c in cands:
            if c['score'] is None:
                continue
            if best is None or c['score'] > best['score'] or (c['score'] == best['score'] and
                                                              c['trades'] > best['trades']):
                best = c
        if best is None:
            return None
        return {k: best[k] for k in ('group', 'set', 'dir', 'trades', 'score')}

    def pre_of(self, g, sname, di):
        """the call's second line: half 2 at the close, the group scope, the judged bars with T >= RULES_SEEN left
        out as trades and from the pools"""
        zi = GROUP_ZI[g]
        members = self.members(zi)
        items = self.a_items(members, 2, sname, di, 'a', pre=True)
        n = len(items)
        out = dict(trades=n, rWorstMean=None, excess=None, pUniform=None, pHour=None, pShift=None, aboveDraws=False)
        if n == 0:
            return out
        buy = sum(1 for x in items if x[0] == 0)
        g0 = dict(trades=n, buy=buy, sell=n - buy, rWorstMean=add([x[2] for x in items]) / n,
                  rBestMean=add([x[3] for x in items]) / n, tp=sum(1 for x in items if x[1] == 'tp'),
                  amb=sum(1 for x in items if x[1] == 'amb'))
        ra = {k: ra_of(g0, self.scope_draws(zi, 2, 'p', sname, di, k), Env.DRAWS) for k in DRAW_KINDS}
        out['rWorstMean'] = g0['rWorstMean']
        out['excess'] = ra['hour']['excess'] if ra['hour'] else None
        out['pUniform'], out['pHour'], out['pShift'] = (ra[k]['pRWorst'] if ra[k] else None for k in DRAW_KINDS)
        out['aboveDraws'] = all(out[k] is not None and out[k] >= 97.5 for k in ('pUniform', 'pHour', 'pShift'))
        return out

    def confirm_of(self, scopes, chosen):
        if chosen is None:
            return None
        g, sname, dname = chosen['group'], chosen['set'], chosen['dir']
        zi = GROUP_ZI[g]
        h2 = scopes[zi]['halves']['h2']
        a = h2['a'][sname][dname]
        q = h2['rand'][sname][dname]
        qn = h2['randNext'][sname][dname]
        n = a['trades']
        f = dict(group=g, set=sname, dir=dname, trades=n, buy=a['buy'], sell=a['sell'], rWorstMean=a['rWorstMean'],
                 rWorstMix=a['rWorstMix'], excess=q['hour']['excess'] if q['hour'] else None,
                 pUniform=q['uniform']['pRWorst'] if q['uniform'] else None,
                 pHour=q['hour']['pRWorst'] if q['hour'] else None,
                 pShift=q['shift']['pRWorst'] if q['shift'] else None)
        f['aboveDraws'] = all(f[k] is not None and f[k] >= 97.5 for k in ('pUniform', 'pHour', 'pShift'))
        f['nextPHour'] = qn['hour']['pRWorst'] if qn['hour'] else None
        f['pre'] = self.pre_of(g, sname, DIRS.index(dname))
        return f

    # ---- the files
    def rows(self):
        rows = []
        for inst in self.insts:
            for jb in inst.jbs:
                if not jb.kinds:
                    continue
                has = '+'.join(has_of_lines(jb.lines))
                broke = '+'.join(jb.kinds)
                for s in (0, 1):
                    flow_in = '+'.join(sn for sn in SETS if sn in jb.sets and s in jb.sets[sn][0])
                    fade_in = '+'.join(sn for sn in SETS if sn in jb.sets and s in jb.sets[sn][1])
                    a = jb.A[s]
                    head = [inst.sym, inst.group, iso(jb.t), iso(jb.T), jb.half, jb.move, has, broke,
                            1 if jb.tri else 0, SIDES[s], flow_in, fade_in, 'shut' if jb.shut else 'live', jb.cls,
                            jb.atrU, jb.aCost, a[0], a[1], a[2], a[3], a[4], jb.cut[s] if jb.cut else None]
                    for q, x in enumerate(inst.sizes):
                        b = jb.B[s][q]
                        row = head + [x, b[0], b[1], b[2], b[3], b[4]]
                        if jb.m is None:
                            row += [None, 'none', None, None, None, None, 'none', None, None, None, None]
                        else:
                            xa, xb = jb.X[s], jb.XB[s][q]
                            row += [jb.xCost, xa[0], xa[1], xa[2], xa[3], xa[4], xb[0], xb[1], xb[2], xb[3], xb[4]]
                        rows.append(row)
        return rows

    def summary(self):
        scopes = [self.S_of(zi) for zi in range(len(SCOPES))]
        cands = self.candidates(scopes)
        chosen = self.choose(cands)
        return dict(meta=meta_of(), instruments=[self.I_of(inst) for inst in self.insts], scopes=scopes,
                    selection=dict(candidates=cands, chosen=chosen), confirm=self.confirm_of(scopes, chosen))


def has_of_lines(lines):
    return [k for k, ln in zip(KINDS, lines) if ln is not None]


def meta_of():
    return dict(loadFrom=iso(Env.LOAD_FROM), start=iso(Env.START), end=iso(Env.END), mid=iso(Env.MID),
                shareStart=iso(Env.SHARE_START), shareMid=iso(Env.SHARE_MID), rulesSeen=iso(Env.RULES_SEEN),
                draws=Env.DRAWS, seedBase=SEED_BASE, minTrades=MIN_TRADES, window=WINDOW, pivot=PIVOT,
                minBars=MIN_BARS, atrN=ATR_N, fxTpPips=FX_TP_PIPS, goldTpUsd=GOLD_TP_USD, shareTpPct=list(SHARE_TP),
                instruments=[s for s, _ in INSTR], sets=list(SETS), scopes=[s for s, _ in SCOPES])


# ---------------------------------------------------------------- reading a run's files
def load_dataset(gmo, duka, yahoo, prob, log):
    insts = []
    ld = fc.LoadStats()
    for ii in range(len(INSTR)):
        t0 = time.time()
        inst = Inst(ii)
        WHERE[:] = [inst.sym, 'its files']
        extra = ''
        if inst.group == 'fx':
            bars = load_fx(gmo, inst.sym, ld)
            if ld.failed:
                raise InputError(f'{inst.sym}: {ld.failed} GMO files not read ({"; ".join(ld.failed_ex)})')
            extra = f'GMO files read so far {ld.files}'
        elif inst.group == 'gold':
            bars, st, missing = load_gold(duka)
            inst.gold = st
            extra = ('rows {rows}, unmatched {unmatched}, one side {oneSide}, flat hours friday {friday} sunday '
                     '{sunday} weekday {weekday}, fully closed {fullyClosed}').format(**st)
            if missing:
                extra += (f'; months with no row after the join: {", ".join(missing)} (the TypeScript\'s real run '
                          f'stops on this; this check only notes it)')
        else:
            bars, nts, last_open = load_share(yahoo, inst.sym, inst.dc)
            extra = f'timestamps {nts}'
            # noted, never stopped on: the TypeScript's real run stops on these before this check runs, and a walk's
            # last bar opens before END by design (synthYahoo stops at the last whole weekday before END)
            if last_open is None or last_open < Env.END:
                extra += ('; its last bar opens before END (the TypeScript\'s real run stops on this, a walk does not; '
                          'this check only notes it)')
            if nts < 1000:
                extra += ('; fewer than 1,000 timestamps (the TypeScript\'s real run stops on this; this check only '
                          'notes it)')
        if not bars:
            raise InputError(f'{inst.sym}: no bars')
        inst.set_bars(bars)
        if inst.group == 'shares':
            big = 0
            for n in range(1, inst.N):
                r = inst.c[n] / inst.c[n - 1] - 1
                if abs(r) > 0.3:
                    raise InputError(f'{inst.sym} {iso(inst.t[n])}: the close moved {100 * r:.1f}% from the bar '
                                     f'before (a split or a broken file suspected; the run stops)')
                if abs(r) > 0.15:
                    big += 1
                    log(f'  {inst.sym} {iso(inst.t[n])}: a move of {100 * r:.1f}% from the bar before')
            inst.big_moves = big                         # over every chart bar loaded (the spec names no range)
        inst.judge(prob)
        WHERE[:] = [inst.sym, 'after its bars']
        sig = sum(1 for jb in inst.jbs if jb.kinds)
        log(f'  {inst.sym}: bars {inst.N} ({iso(inst.t[0])} to {iso(inst.t[-1])}), judged {len(inst.jbs)}, '
            f'flat skipped {inst.flat_skipped}, signal bars {sig}; {extra} ({time.time() - t0:.1f}s)')
        for k in ('h', 'l', 'c', 'pbo', 'pbh', 'pbl', 'pbc', 'pao', 'pah', 'pal', 'pac', 's_bh', 's_bl', 's_ah',
                  's_al', 'nxt', 'sess', 'flat'):
            setattr(inst, k, None)                       # the follows are done
        insts.append(inst)
    ds = Dataset(insts)
    ds.prepare()
    return ds


def compute(gmo, duka, yahoo, prob, log):
    ds = load_dataset(gmo, duka, yahoo, prob, log)
    t0 = time.time()
    rows = ds.rows()
    summ = ds.summary()
    prob['bad'] += counts_add_up(ds, summ, rows)
    log(f'  rows {len(rows)}; the summaries and the draws {time.time() - t0:.1f}s')
    return ds, rows, summ


def counts_add_up(ds, summ, rows):
    """check 7 on the Python's own numbers"""
    bad = []

    def ga_ok(where, g, trades=None):
        if g['buy'] + g['sell'] != g['trades'] or g['tp'] + g['sl'] + g['amb'] + g['open'] != g['trades']:
            bad.append(f'{where}: buy + sell or tp + sl + amb + open is not trades')
        for k in ('overlapped', 'sameHour', 'entryShut'):
            if g[k] is not None and g[k] > g['trades']:
                bad.append(f'{where}: {k} above trades')
        if trades is not None and g['trades'] != trades:
            bad.append(f'{where}: trades {g["trades"]}, expected {trades}')

    names = [s for s, _ in SCOPES]
    for S in summ['scopes']:
        members = ds.members(names.index(S['scope']))
        for hn, H in S['halves'].items():
            w = f'{S["scope"]} {hn}'
            half = {'h1': 1, 'h2': 2, 'all': 'all'}[hn]
            jbs = [jb for inst in members for jb in inst.jbs if in_half(jb, half)]
            judged = H['judged']
            if judged != len(jbs):
                bad.append(f'{w}: judged {judged}, the bars {len(jbs)}')
            live = sum(1 for jb in jbs if not jb.shut)
            nxt = sum(1 for jb in jbs if jb.m is not None)
            for obj, base_n in (('a', judged), ('aLive', live), ('aNext', nxt)):
                A = H[obj]
                ga_ok(f'{w} {obj} base BUY', A['base']['BUY'], base_n)
                ga_ok(f'{w} {obj} base SELL', A['base']['SELL'], base_n)
                ga_ok(f'{w} {obj} base both', A['base']['both'], 2 * base_n)
                for sname in SETS:
                    f, d = A[sname]['flow'], A[sname]['fade']
                    ga_ok(f'{w} {obj} {sname} flow', f)
                    ga_ok(f'{w} {obj} {sname} fade', d)
                    if f['trades'] != d['trades'] or f['buy'] != d['sell']:
                        bad.append(f'{w} {obj} {sname}: flow and fade differ in trades, or flow buy is not fade sell')
            for sname in SETS:
                a, al = H['a'][sname], H['aLive'][sname]
                for dn in DIRS:
                    if al[dn]['trades'] != a[dn]['trades'] - a[dn]['entryShut']:
                        bad.append(f'{w} {sname} {dn}: aLive trades is not a less entryShut')
            for bobj, aobj in (('b', 'a'), ('bLive', 'aLive'), ('bNext', 'aNext')):
                for key, B in H[bobj].items():
                    for sname in SETS + ['base']:
                        for dn in (DIRS if sname != 'base' else ['BUY', 'SELL', 'both']):
                            gb, ga = B[sname][dn], H[aobj][sname][dn]
                            if (gb['trades'], gb['buy'], gb['sell']) != (ga['trades'], ga['buy'], ga['sell']) or \
                                    gb['tp'] + gb['open'] != gb['trades']:
                                bad.append(f'{w} {bobj} {key} {sname} {dn}: the counts are not its GA\'s')
            for rk, ak in (('rand', 'a'), ('randNext', 'aNext')):
                if H[rk] is None:
                    continue
                for sname in SETS:
                    for dn in DIRS:
                        ga = H[ak][sname][dn]
                        for kind, ra in H[rk][sname][dn].items():
                            if ra is not None and (ra['n'], ra['buy'], ra['sell']) != (ga['trades'], ga['buy'],
                                                                                       ga['sell']):
                                bad.append(f'{w} {rk} {sname} {dn} {kind}: n, buy, sell are not the set\'s')
    nsig = 0
    for inst, I in zip(ds.insts, summ['instruments']):
        sig = [jb for jb in inst.jbs if jb.kinds]
        nsig += len(sig) * len(inst.sizes)
        if I['trades']['any'] != sum(len(jb.sets['any'][0]) for jb in sig):
            bad.append(f'{inst.sym}: trades.any is not the distinct sides of the signal bars')
        if I['judged'] + I['short'] + I['flatSkipped'] + inst.before != I['bars']:
            bad.append(f'{inst.sym}: judged + short + flatSkipped + the bars before the start is not bars')
        if I['judgedH1'] + I['judgedH2'] != I['judged'] or I['judgedLive'] + I['judgedShut'] != I['judged']:
            bad.append(f'{inst.sym}: the halves or the labels do not add up to judged')
    if len(rows) != 2 * nsig:
        bad.append(f'rows {len(rows)}: not the signal bars x 2 x the sizes ({2 * nsig})')
    for r in rows:
        if (r[4] == 1) != (r[21] is not None):
            bad.append(f'{r[0]} {r[2]}: aCut not set exactly on the half-1 rows')
            break
    return bad


# ---------------------------------------------------------------- comparing
class Diff:
    def __init__(self):
        self.n = 0
        self.lines = []
        self.fields = 0

    def bad(self, msg):
        self.n += 1
        if len(self.lines) < MAX_LINES:
            self.lines.append(msg)


def row_name(r):
    """a rows.csv line named by its sym, openAt, side and size (none of them a price)"""
    return f'{r[0]} {r[2]} {r[9]} size {r[22]}'


ROW_SYMS = {s for s, _ in INSTR}
ROW_SIZES = {js_str(x) for x in SHARE_TP + [FX_TP_PIPS, GOLD_TP_USD]}
ROW_TIME = re.compile(r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z')
ROW_HALF = COLS.index('half')


def ts_row_name(a):
    """a line of the TypeScript's named as row_name names it, only when those four cells are of the spec's form (a
    line out of form may hold a price where its name would be)"""
    if (len(a) == len(COLS) and a[0] in ROW_SYMS and ROW_TIME.fullmatch(a[2]) and a[9] in SIDES and
            a[22] in ROW_SIZES):
        return row_name(a)
    return f'(a line not of the spec\'s form, {len(a)} cells)'


def compare_rows(D, label, mine, text):
    """rows.csv: the header verbatim, then each row cell by cell as text. Check 11: both values are printed only in
    an fx or gold line whose half is 1 (FX prices, gold's dollar distances: no gold price level); a difference in a
    shares line (a share's percent at full digits gives its entry back: the spec's "Files"), or in an fx or gold line
    whose half is 2 (not shown before every Python step agrees: "The run of record"), is printed with the line's sym,
    openAt, side, size and field and the word "differs", without the values"""
    lines = text.split('\n')
    if lines and lines[-1] == '':
        lines.pop()
    else:
        D.bad(f'{label} rows.csv: the last line differs (no newline after it)')
    head = lines[0].split(',') if lines else []
    D.fields += len(COLS)
    if head != COLS:
        # the spec's own names only: a header that is not the spec's may be a data line
        k = next((q for q in range(len(COLS)) if q >= len(head) or head[q] != COLS[q]), None)
        at = (f'at column {k + 1} (the spec\'s {COLS[k]})' if k is not None else
              f'(TS {len(head)} columns, the spec {len(COLS)})')
        D.bad(f'{label} rows.csv header differs {at}')
    theirs = [ln.split(',') for ln in lines[1:]]
    if len(theirs) != len(mine):
        D.bad(f'{label} rows.csv: the row count differs: TS {len(theirs)} / Python {len(mine)}')
    for q in range(max(len(theirs), len(mine))):
        a = theirs[q] if q < len(theirs) else None
        b = [cell(x) for x in mine[q]] if q < len(mine) else None
        if a is None or b is None:
            name = row_name(b) if a is None else ts_row_name(a)
            D.bad(f'{label} rows.csv row {q + 1} {name} differs: only in the {"Python" if a is None else "TS"}')
            continue
        D.fields += len(COLS)
        if a == b:
            continue
        if len(a) != len(COLS):
            D.bad(f'{label} rows.csv row {q + 1} ({row_name(b)}) differs: TS has {len(a)} cells')
            continue
        # the values only when both lines are the same fx or gold instrument (sym and group the same on both sides)
        # and both are of half 1: a half-2 line's values are not shown before every Python step agrees ("The run of
        # record"), so its difference is named as a shares line's is
        values = (b[1] in ('fx', 'gold') and a[0] == b[0] and a[1] == b[1] and
                  a[ROW_HALF] == '1' and b[ROW_HALF] == '1')
        for k, x, y in zip(COLS, a, b):
            if x != y:
                D.bad(f'{label} rows.csv {row_name(b)} {k} differs' + (f': TS {x!r} / Python {y!r}' if values else ''))


def same_value(a, b):
    if a is None or b is None:
        return a is None and b is None
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return float(a) == float(b)
    return a == b


def compare_tree(D, where, theirs, mine):
    """every field: the keys in their order, every number as the same double, every string, true, false, null.
    Check 11: summary.json and null.json (the only trees compared) hold half 2's numbers, which are not shown before
    every Python step agrees ("The run of record"), and a share's percents at full digits: a difference is printed by
    its place (the path of keys and indices) and the word "differs" only, never a value, a count or a TS key"""
    if isinstance(mine, dict):
        if not isinstance(theirs, dict):
            D.bad(f'{where} differs')
            return
        if list(theirs.keys()) != list(mine.keys()):
            D.bad(f'{where} differs')                    # the keys or their order
            for k in mine:
                if k not in theirs:
                    D.bad(f'{where}.{k} differs')        # a key the Python has (its own name) and the TS has not
        for k, v in mine.items():
            if k in theirs:
                compare_tree(D, f'{where}.{k}', theirs[k], v)
        return
    if isinstance(mine, list):
        if not isinstance(theirs, list) or len(theirs) != len(mine):
            D.bad(f'{where} differs')
            return
        for q, v in enumerate(mine):
            compare_tree(D, f'{where}[{q}]', theirs[q], v)
        return
    D.fields += 1
    if not same_value(theirs, mine):
        D.bad(f'{where} differs')


def read_text(path):
    try:
        with open(path, encoding='utf-8', newline='') as f:
            return f.read()
    except Exception as e:  # noqa: BLE001
        raise InputError(f'{path} not read ({type(e).__name__})')


def check_out(D, gmo, duka, yahoo, out, prob, label):
    """one run: the Python's rows and summary against OUT's rows.csv and summary.json"""
    print(f'{label}: reading {gmo}, {duka}, {yahoo}')
    ds, rows, summ = compute(gmo, duka, yahoo, prob, print)
    rtext = csv_text(COLS, rows)
    stext = js_json1(summ)
    their_rows = read_text(os.path.join(out, 'rows.csv'))
    their_summ = read_text(os.path.join(out, 'summary.json'))
    try:
        S = json.loads(their_summ)
    except ValueError:
        raise InputError(f'{label} summary.json is not JSON')
    n0 = D.n
    compare_rows(D, label, rows, their_rows)
    compare_tree(D, f'{label} summary', S, summ)
    same_rows, same_summ = their_rows == rtext, their_summ == stext
    if D.n == n0 and not same_rows:
        D.bad(f'{label} rows.csv: every cell the same, the text differs')
    if D.n == n0 and not same_summ:
        D.bad(f'{label} summary.json: every field the same, the text differs (JSON.stringify(x, null, 1), no '
              f'newline at the end)')
    print(f'{label}: {len(rows)} rows; rows.csv the same text {same_rows}, summary.json the same text {same_summ}')
    return ds, summ


# ---------------------------------------------------------------- guides.csv (check 5 b)
def guide_windows():
    """the spec's 2,000 made-up windows of 120 bars, from one mulberry32 with seed 20261207, in order"""
    r = fc.mulberry32(GUIDE_SEED)
    for w in range(GUIDE_WINDOWS):
        g = w % 3 == 0
        c = 100
        H, L, C = [], [], []
        for _ in range(WINDOW):
            c = c + (r() - 0.5) * 4
            hh = c + r() * 2
            ll = c - r() * 2
            if g:
                H.append(float(math.floor(hh)))
                L.append(float(math.floor(ll)))
                C.append(float(math.floor(c)))
            else:
                H.append(hh)
                L.append(ll)
                C.append(c)
        yield w, H, L, C


def guide_rows():
    rows = []
    for w, H, L, C in guide_windows():
        g = guide(H, L, C)
        row = [w, g[0]]
        for ln in g[1:5]:
            row += [None] * 5 if ln is None else [ln[0], ln[1], ln[2], ln[3], ln[4]]
        row += [g[5][0], g[5][1], atr_series(H, L, C)[LAST]]
        rows.append(row)
    return rows


def check_guides(D, path):
    mine = guide_rows()
    text = read_text(path)
    lines = text.split('\n')
    if lines and lines[-1] == '':
        lines.pop()
    else:
        D.bad('guides.csv: the last line differs (no newline after it)')
    head = lines[0].split(',') if lines else []
    if head != GUIDE_COLS:
        D.bad(f'guides.csv header differs: TS {",".join(head)}')
    theirs = [ln.split(',') for ln in lines[1:]]
    if len(theirs) != len(mine):
        D.bad(f'guides.csv: the window count differs: TS {len(theirs)} / Python {len(mine)}')
    for q in range(min(len(theirs), len(mine))):
        a, b = theirs[q], [cell(x) for x in mine[q]]
        D.fields += len(GUIDE_COLS)
        if a != b:
            if len(a) != len(b):
                D.bad(f'guides.csv window {q} differs: TS has {len(a)} cells')
                continue
            for k, x, y in zip(GUIDE_COLS, a, b):
                if x != y:
                    D.bad(f'guides.csv window {q} {k} differs: TS {x!r} / Python {y!r}')
    same = text == csv_text(GUIDE_COLS, mine)
    print(f'guides.csv: {len(mine)} windows; the same text {same}')
    if not same and D.n == 0:
        D.bad('guides.csv: every cell the same, the text differs')


# ---------------------------------------------------------------- null.json (the null walks 1 and 2, and the call)
def walk_entry(seed, summ):
    """null.json's walks entry of one walk, from its own summary"""
    F = summ['confirm']
    gaps = {}
    for S in summ['scopes']:
        h1, h2, al = S['halves']['h1'], S['halves']['h2'], S['halves']['all']
        per = {}
        for sname in SETS:
            d = {}
            for dn in DIRS:
                ng = {}
                for hn, H in (('h1', h1), ('h2', h2)):
                    q = H['rand'][sname][dn]
                    ng[hn] = dict(trades=H['a'][sname][dn]['trades'],
                                  excess=q['hour']['excess'] if q['hour'] else None,
                                  pUniform=q['uniform']['pRWorst'] if q['uniform'] else None,
                                  pHour=q['hour']['pRWorst'] if q['hour'] else None,
                                  pShift=q['shift']['pRWorst'] if q['shift'] else None)
                ng['b'] = {key: {k: B[sname][dn][k] for k in ('trades', 'plGap', 'winGap')}
                           for key, B in al['b'].items()}
                d[dn] = ng
            d['paired'] = dict(h1=h1['a'][sname]['paired'], h2=h2['a'][sname]['paired'])
            per[sname] = d
        gaps[S['scope']] = per
    return dict(seed=seed, chosen=summ['selection']['chosen'],
                confirm=None if F is None else {k: F[k] for k in ('trades', 'excess', 'pUniform', 'pHour', 'pShift',
                                                                  'aboveDraws')},
                gaps=gaps)


def call_of(F, ex, ex_pre, chosen):
    """null.json's call from summary.json's F and chosenWalks' excess and excessPre"""
    if chosen is None or F is None:
        return None

    def line(excess, ws, p):
        vals = [x for x in ws if x is not None]
        wmax = max(vals) if vals else None
        n = len(vals)
        conf = bool(p['aboveDraws']) and n >= 1 and excess is not None and excess > wmax
        return dict(excess=excess, walksMax=wmax, walksN=n, pUniform=p['pUniform'], pHour=p['pHour'],
                    pShift=p['pShift'], aboveDraws=p['aboveDraws'], confirmed=conf)

    full = line(F['excess'], ex, F)
    pre = line(F['pre']['excess'], ex_pre, F['pre'])
    out = dict(group=chosen['group'], set=chosen['set'], dir=chosen['dir'])
    out.update(full)
    out['pre'] = pre
    return out


def check_null(D, null_path, summary_path, walks_dir, prob):
    try:
        N = json.loads(read_text(null_path))
        R = json.loads(read_text(summary_path))
    except ValueError:
        raise InputError('null.json or summary.json is not JSON')
    chosen = R['selection']['chosen']
    mine = {}
    for k in (1, 2):
        wd = os.path.join(walks_dir, f'walk{k}')
        ds, summ = check_out(D, os.path.join(wd, 'gmo'), os.path.join(wd, 'duka'), os.path.join(wd, 'yahoo'), wd, prob,
                             f'walk{k}')
        ent = walk_entry(k, summ)
        ex = exp = None
        if chosen is not None:
            g, sname, dname = chosen['group'], chosen['set'], chosen['dir']
            q = summ['scopes'][GROUP_ZI[g]]['halves']['h2']['rand'][sname][dname]['hour']
            ex = q['excess'] if q else None
            exp = ds.pre_of(g, sname, DIRS.index(dname))['excess']
        mine[k] = (ent, ex, exp)
        del ds
    meta = N.get('meta', {}) if isinstance(N, dict) else {}
    compare_tree(D, 'null.json meta', {k: v for k, v in meta.items() if k not in ('seeds', 'extraSeeds')}, meta_of())
    compare_tree(D, 'null.json meta.seeds', meta.get('seeds'), NULL_SEEDS)
    compare_tree(D, 'null.json meta.extraSeeds', meta.get('extraSeeds'), EXTRA_SEEDS)
    walks = N.get('walks')
    # check 11: null.json's differences by their place only (see compare_tree)
    if not isinstance(walks, list) or len(walks) != len(NULL_SEEDS):
        D.bad('null.json walks differs')
    else:
        for q, w in enumerate(walks):
            if not isinstance(w, dict) or not same_value(w.get('seed'), NULL_SEEDS[q]):
                D.bad(f'null.json walks[{q}].seed differs')
        for k in (1, 2):
            compare_tree(D, f'null.json walks[{k - 1}]', walks[k - 1], mine[k][0])
    cw = N.get('chosenWalks')
    if chosen is None:
        compare_tree(D, 'null.json chosenWalks', cw, None)
        compare_tree(D, 'null.json call', N.get('call'), None)
        return
    if not isinstance(cw, dict):
        D.bad('null.json chosenWalks differs')
        return
    for k in ('group', 'set', 'dir'):
        compare_tree(D, f'null.json chosenWalks.{k}', cw.get(k), chosen[k])
    compare_tree(D, 'null.json chosenWalks.seeds', cw.get('seeds'), NULL_SEEDS + EXTRA_SEEDS)
    ex, exp = cw.get('excess'), cw.get('excessPre')
    nall = len(NULL_SEEDS) + len(EXTRA_SEEDS)
    if not (isinstance(ex, list) and len(ex) == nall):
        D.bad('null.json chosenWalks.excess differs')
    if not (isinstance(exp, list) and len(exp) == nall):
        D.bad('null.json chosenWalks.excessPre differs')
    if not (isinstance(ex, list) and isinstance(exp, list) and len(ex) == nall and len(exp) == nall):
        return
    for k in (1, 2):
        compare_tree(D, f'null.json chosenWalks.excess[{k - 1}]', ex[k - 1], mine[k][1])
        compare_tree(D, f'null.json chosenWalks.excessPre[{k - 1}]', exp[k - 1], mine[k][2])
    ex2 = [mine[1][1], mine[2][1]] + ex[2:]
    exp2 = [mine[1][2], mine[2][2]] + exp[2:]
    compare_tree(D, 'null.json call', N.get('call'), call_of(R['confirm'], ex2, exp2, chosen))
    print(f'null.json: walks 1 and 2, chosenWalks seeds 1 and 2 and the call compared')


# ---------------------------------------------------------------- check 5 (a), check 6 and the guide's invariants
E_CLOSES = [100, 105, 110, 115, 120, 117, 114, 111, 108, 110, 112, 114, 116, 112, 108, 104, 100, 103, 106, 109, 112,
            108, 104, 100, 96, 98, 100, 102, 104, 100, 96, 92, 88, 90, 92, 94, 96, 92, 88, 84, 80]
E1 = E_CLOSES + [84, 88, 92, 90, 88, 86, 88, 90, 92, 94, 84]
E2 = E_CLOSES + [84, 88, 92, 90, 95, 101]
E3 = [200 - x for x in E2]


def hlc(closes):
    """the worked examples' bars: high = close + 1, low = close - 1"""
    C = [float(x) for x in closes]
    return [x + 1 for x in C], [x - 1 for x in C], C


def worked_examples():
    """check 5 (a): E1 to E3 (the guide on all bars, the prefixes' breaks), the ATR values, mulberry32's values"""
    bad = []
    want = {
        'E1': (E1, ('down', (4, 121, 20, 113, None), (28, 105, 36, 97, 43), (40, 79, 46, 85, 51), None, (40, 79)),
               {13: 4.214285714285714, 14: 4.270408163265306, 51: 4.341986487264311}, {43: ['steep'], 51: ['counter']}),
        'E2': (E2, ('down', (4, 121, 20, 113, 46), (28, 105, 36, 97, 43), None, (40, 79, 44, 89, None), (40, 79)),
               {46: 4.600859656400718}, {43: ['steep'], 46: ['main']}),
        'E3': (E3, ('up', (4, 79, 20, 87, 46), (28, 95, 36, 103, 43), None, (40, 121, 44, 111, None), (40, 121)),
               {46: 4.600859656400718}, {43: ['steep'], 46: ['main']}),
    }
    for name, (closes, g_want, atrs, breaks) in want.items():
        H, L, C = hlc(closes)
        g = guide(H, L, C)
        if g != g_want:
            bad.append(f'{name}: the guide {g!r} / the spec {g_want!r}')
        a = atr_series(H, L, C)
        for i, v in atrs.items():
            if a[i] != v:
                bad.append(f'{name}: ATR at {i} {a[i]!r} / the spec {v!r}')
        got = {}
        for t in range(30, len(closes)):
            gp = guide(H[:t + 1], L[:t + 1], C[:t + 1])
            k = broken_at_last(gp, t)
            if k:
                got[t] = k
        if got != breaks:
            bad.append(f'{name}: the prefixes broken at their last bar {got!r} / the spec {breaks!r}')
    for seed, vals in ((20261208, [0.542741094250232, 0.5620936970226467, 0.782015377888456]),
                       (20261639, [0.98502690019086, 0.7020832891575992]), (99, [0.2604658124037087])):
        r = fc.mulberry32(seed)
        got = [r() for _ in vals]
        if got != vals:
            bad.append(f'mulberry32({seed}): {got!r} / the spec {vals!r}')
    if seed_of('uniform', 'c', 17, 1, 5, 1) != 20261639:
        bad.append('the last uniform seed at the close is not 20261639')

    class FakePool:                                      # the draws' inlined generator against flowz-check.py's
        M = 997
        rw = [[float(i) for i in range(997)], [float(-i) for i in range(997)]]
        rb = rw
        tp = [[0] * 997, [0] * 997]
        amb = tp
        cost = [0.0] * 997
        cut = [[0.0] * 997, [0.0] * 997]
        by_cls = {0: list(range(997))}
        t = list(range(997))
    r = fc.mulberry32(4242)
    ref = []
    for _ in range(3):
        ref.append(float(sum(math.floor(r() * 997) for _ in range(2))) - float(math.floor(r() * 997)))
    got = draw_uniform(4242, FakePool, 2, 1, 3)[0]
    got_h = draw_hour(4242, FakePool, [(0, 0), (0, 0), (0, 1)], 3, False)[0]
    if got != ref or got_h != ref:
        bad.append(f'the draws\' generator {got!r} {got_h!r} / flowz-check.py mulberry32 {ref!r}')
    return bad


def mini(ii, bars, start=None, mid=None):
    """a made-up instrument (bars as Inst.set_bars takes them)"""
    inst = Inst(ii)
    if start is not None:
        inst.start = start
    if mid is not None:
        inst.mid = mid
    inst.set_bars(bars)
    return inst


def hand_cases():
    """check 6: cases worked out by hand from the spec (USD/JPY: 1 point = 0.001, so 150.000 is 150000 points;
    META: 1 point = 0.01). Each follow also walked bar by bar."""
    bad = []
    T0 = fc.ms_of('2024-03-04T00:00:00Z')                # a Monday

    def bar(k, bid, ask, flat=0):
        return (T0 + k * HOUR, tuple((bid[q] + ask[q]) / 2 for q in range(4)), bid, ask, flat)

    def same(what, got, want):
        if got != want:
            bad.append(f'hand case "{what}": {got!r} / by hand {want!r}')

    e0 = bar(0, (149.99,) * 4, (150.0,) * 4)            # a BUY in at 150000, a SELL at 149990
    # (A) a BUY whose bar touches both levels (Ap 200 points): up 250, down 210: amb, -1 and +1, no gap
    f = mini(0, [e0, bar(1, (150.0, 150.25, 149.79, 150.0), (150.01, 150.26, 149.8, 150.01))])
    same('A: amb', (f.pac[0], f.follow_a(0, 1, True, 150000, 200.0), f.walk_a(0, 1, True, 150000, 200.0)),
         (150000, ('amb', -1, 1, 1, 0), ('amb', -1, 1, 1, 0)))
    # (A) a SELL whose bar opens beyond its stop: ask high 150300 (310 against it), ask open 150250 (260): sl, gap 1
    f = mini(0, [e0, bar(1, (150.24, 150.29, 150.19, 150.24), (150.25, 150.3, 150.2, 150.25))])
    same('A: a SELL opening beyond its stop', (f.pbc[0], f.follow_a(0, 1, False, 149990, 200.0),
                                                f.walk_a(0, 1, False, 149990, 200.0)),
         (149990, ('sl', -1, -1, 1, 1), ('sl', -1, -1, 1, 1)))
    # (A) a BUY reaching neither level: open at the last bid close 150050: (150050 - 150000) / 200 = 0.25 R
    f = mini(0, [e0, bar(1, (150.0, 150.15, 149.85, 150.1), (150.01, 150.16, 149.86, 150.11)),
                 bar(2, (150.1, 150.15, 149.95, 150.05), (150.11, 150.16, 149.96, 150.06))])
    same('A: a BUY reaching neither', (f.follow_a(0, 1, True, 150000, 200.0), f.walk_a(0, 1, True, 150000, 200.0)),
         (('open', 0.25, 0.25, 2, 0), ('open', 0.25, 0.25, 2, 0)))
    # (A) a half-1 trade whose tp comes after L1 (L1 = bar 1, mid at bar 2's close): tp at bar 2, aBars 2; the cut
    # follow open at L1's bid close 150080: 80 / 200 = 0.4; crossMid (0 + 2 > 1)
    f = mini(0, [e0, bar(1, (150.0, 150.1, 149.9, 150.08), (150.01, 150.11, 149.91, 150.09)),
                 bar(2, (150.08, 150.25, 150.0, 150.2), (150.09, 150.26, 150.01, 150.21))], mid=T0 + 3 * HOUR)
    res = f.follow_a(0, 1, True, 150000, 200.0)
    same('A: tp after L1, the cut follow', (f.L1, res, f.cut_of(0, True, 150000, 200.0, res), 0 + res[3] > f.L1),
         (1, ('tp', 1, 1, 2, 0), 0.4, True))
    # (B) a BUY whose target bar (150120 >= 150100) also sets its worst: bid lows 149970 then 149940: mae 6 pips
    f = mini(0, [e0, bar(1, (150.0, 150.05, 149.97, 150.0), (150.01, 150.06, 149.98, 150.01)),
                 bar(2, (150.0, 150.12, 149.94, 150.1), (150.01, 150.13, 149.95, 150.11))])
    same('B: the target bar sets the worst', (f.follow_b(0, 1, True, 150000, 10), f.walk_b(0, 1, True, 150000, 10)),
         (('tp', 10, 6.0, 2, 2.0), ('tp', 10, 6.0, 2, 2.0)))
    # (B) a SELL never reaching its target 149890: open at the last ask close 150040: -5 pips; worst ask high
    # 150070: 8 pips
    f = mini(0, [e0, bar(1, (149.98, 150.06, 149.94, 150.0), (149.99, 150.07, 149.95, 150.01)),
                 bar(2, (150.0, 150.02, 149.91, 150.03), (150.01, 150.03, 149.92, 150.04))])
    same('B: a SELL never reaching its target', (f.follow_b(0, 1, False, 149990, 10),
                                                  f.walk_b(0, 1, False, 149990, 10)),
         (('open', -5.0, 8.0, 2, 2.0), ('open', -5.0, 8.0, 2, 2.0)))
    # (B) a share (META, 100.00 = 10000 points) at size 0.25: target 10000 * 1.0025; highs 10020 then 10030 (tp at
    # bar 2); lows 9990 then 9980: mae 20 points = 0.2 percent of the entry
    sb = [(100.0,) * 4, (100.0, 100.2, 99.9, 100.1), (100.1, 100.3, 99.8, 100.2)]
    f = mini(10, [(T0 + k * HOUR, x, x, x, 0) for k, x in enumerate(sb)])
    same('B: a share at 0.25', (f.pbc[0], f.follow_b(0, 1, True, 10000, 0.25), f.walk_b(0, 1, True, 10000, 0.25)),
         (10000, ('tp', 0.25, 0.2, 2, 2.0), ('tp', 0.25, 0.2, 2, 2.0)))
    # the next open: a BUY in at bar 1's ask open 150020; that bar's bid low 149800 is 220 against it: sl at m, no
    # gap counted at m (its bid open 149810 would be one), xBars = m - n = 1
    f = mini(0, [e0, bar(1, (149.81, 150.1, 149.8, 150.0), (150.02, 150.11, 149.81, 150.01))])
    m, _ = f.label(0)
    same('next open: sl in the entry bar', (m, f.pao[1], f.follow_a(0, m, True, 150020, 200.0, m),
                                            f.walk_a(0, m, True, 150020, 200.0, m), f.follow_a(0, m, True, 150020,
                                                                                               200.0)),
         (1, 150020, ('sl', -1, -1, 1, 0), ('sl', -1, -1, 1, 0), ('sl', -1, -1, 1, 1)))
    # a gold flat hour where a line breaks: 73 bars at 100 (high 101, low 99), E2's bars 0 to 44, a bar closing at
    # 100.2 (high 101.2, low 99.2), then a flat hour at 100.2: ① (77, 121, 93, 113) is 100.5 at 118 and 100 at 119,
    # so the flat hour's close breaks it. Not judged (flatSkipped 1, no signal, no baseline); judged when not flat.
    closes = [100.0] * 73 + [float(x) for x in E2[:45]] + [100.2]
    gb = [(T0 + k * HOUR, (c, c + 1, c - 1, c), None, None, 0) for k, c in enumerate(closes)]
    gb.append((T0 + 119 * HOUR, (100.2,) * 4, None, None, 1))
    gb = [(t, ch, ch, ch, fl) for t, ch, _, _, fl in gb]
    g = guide([b[1][1] for b in gb], [b[1][2] for b in gb], [b[1][3] for b in gb])
    f = mini(5, gb, start=T0 + 120 * HOUR, mid=T0 + 200 * HOUR)
    f.judge(dict(walks=0, bad=[]), require=False)
    f2 = mini(5, gb[:119] + [(gb[119][0], gb[119][1], gb[119][2], gb[119][3], 0)], start=T0 + 120 * HOUR,
              mid=T0 + 200 * HOUR)
    f2.judge(dict(walks=0, bad=[]), require=False)
    same('a gold flat hour where a line breaks', (g[0], g[1], broken_at_last(g, LAST), f.flat_skipped, len(f.jbs),
                                                  f.short, [jb.kinds for jb in f2.jbs]),
         ('down', (77, 121.0, 93, 113.0, 119), ['main'], 1, 0, 0, [['main']]))
    # a share's last bar of a session: META at 19:30 UTC, the next bar the next day at 14:30: shut; the 14:30 bar
    # (the 15:30 one an hour later) live; the last bar loaded shut; the place in the session 0, 0, 1
    ts = [fc.ms_of(x) for x in ('2025-03-03T19:30:00Z', '2025-03-04T14:30:00Z', '2025-03-04T15:30:00Z')]
    f = mini(10, [(x, (100.0,) * 4, (100.0,) * 4, (100.0,) * 4, 0) for x in ts])
    same('a share\'s last bar of a session', ([f.label(n) for n in range(3)], f.sess),
         ([(1, True), (2, False), (None, True)], [0, 0, 1]))
    # a .T share's bar at 02:00 UTC (11:00 JST, ended at 11:30 by the lunch break) followed by its bar at 03:00 UTC
    # (Yahoo's stamp; it opens at 12:30 JST): shut by the clock rule, though the next bar is stamped one hour later.
    # The bars beside it, each followed one hour later, live: 01:00 and 03:00 (4063.T, made-up prices). Then a US
    # share's bars (META at 13:30 and 14:30 UTC, each followed one hour later): live
    ts = [fc.ms_of(x) for x in ('2025-03-04T01:00:00Z', '2025-03-04T02:00:00Z', '2025-03-04T03:00:00Z',
                                '2025-03-04T04:00:00Z')]
    f = mini(6, [(x, (100.0,) * 4, (100.0,) * 4, (100.0,) * 4, 0) for x in ts])
    same('a .T share\'s bar at 02:00 UTC', ([f.label(n) for n in range(3)], f.t[1] % DAY),
         ([(1, False), (2, True), (3, False)], 7200000))
    ts = [fc.ms_of(x) for x in ('2025-03-04T13:30:00Z', '2025-03-04T14:30:00Z', '2025-03-04T15:30:00Z')]
    f = mini(10, [(x, (100.0,) * 4, (100.0,) * 4, (100.0,) * 4, 0) for x in ts])
    same('a US share\'s bar followed one hour later', ([f.label(n) for n in range(2)], f.sess),
         ([(1, False), (2, False)], [0, 1, 2]))
    return bad


def guide_invariants():
    """the guide on made-up windows: negating the bars (highs <-> -lows) mirrors it exactly when the highest high and
    the lowest low are on different bars; doubling every price doubles every price of it and moves no index"""
    bad = []
    r = fc.mulberry32(4243)
    n_mirror = 0
    for w in range(600):
        grid = w % 3 == 0
        c = 50.0
        H, L, C = [], [], []
        for _ in range(WINDOW):
            c += (r() - 0.5) * 3
            hh, ll = c + r() * 1.5, c - r() * 1.5
            if grid:
                H.append(float(math.floor(hh)))
                L.append(float(math.floor(ll)))
                C.append(float(math.floor(c)))
            else:
                H.append(hh)
                L.append(ll)
                C.append(c)
        g = guide(H, L, C)
        g2 = guide([2 * x for x in H], [2 * x for x in L], [2 * x for x in C])
        dbl = (lambda ln: None if ln is None else (ln[0], 2 * ln[1], ln[2], 2 * ln[3], ln[4]))
        if g2 != (g[0], dbl(g[1]), dbl(g[2]), dbl(g[3]), dbl(g[4]), (g[5][0], 2 * g[5][1])):
            bad.append(f'guide invariant (doubled) fails on window {w}')
        kH = max(k for k in range(WINDOW) if H[k] == max(H))
        kL = max(k for k in range(WINDOW) if L[k] == min(L))
        if kH != kL:
            n_mirror += 1
            gm = guide([-x for x in L], [-x for x in H], [-x for x in C])
            flip = 'up' if g[0] == 'down' else 'down'
            if gm != (flip, _neg(g[1]), _neg(g[2]), _neg(g[3]), _neg(g[4]), (g[5][0], -g[5][1])):
                bad.append(f'guide invariant (mirrored) fails on window {w}')
        for ln, rising in ((g[1], g[0] == 'up'), (g[2], g[0] == 'up'), (g[3], g[0] == 'down'),
                           (g[4], g[0] == 'down')):
            if ln is None:
                continue
            if not ln[0] < ln[2] or (ln[4] is not None and not ln[2] < ln[4]):
                bad.append(f'guide invariant (a line\'s bars a < b < brokenAt) fails on window {w}')
            if ln[4] is not None:
                v = line_at(ln, ln[4])
                if (C[ln[4]] < v) != rising or C[ln[4]] == v:
                    bad.append(f'guide invariant (the break is a close through the line) fails on window {w}')
        if g[3] is not None and g[4] is not None:
            bad.append(f'guide invariant (a provisional line only without a counter line) fails on window {w}')
    if n_mirror < 500:
        bad.append(f'guide invariants: only {n_mirror} windows mirrored')
    return bad


def self_tests():
    return worked_examples() + hand_cases() + guide_invariants()


# ---------------------------------------------------------------- main
def write_self(out, gmo, duka, yahoo, prob):
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, 'guides.csv'), 'w', encoding='utf-8', newline='') as f:
        f.write(csv_text(GUIDE_COLS, guide_rows()))
    if gmo and duka and yahoo:
        _, rows, summ = compute(gmo, duka, yahoo, prob, print)
        with open(os.path.join(out, 'rows.csv'), 'w', encoding='utf-8', newline='') as f:
            f.write(csv_text(COLS, rows))
        with open(os.path.join(out, 'summary.json'), 'w', encoding='utf-8', newline='') as f:
            f.write(js_json1(summ))
    print(f'written to {out}')


def main():
    ap = argparse.ArgumentParser(description='research/triangle-spec.md check 2 (the Python apart from the TypeScript)')
    ap.add_argument('--gmo')
    ap.add_argument('--duka')
    ap.add_argument('--yahoo')
    ap.add_argument('--out')
    ap.add_argument('--guides')
    ap.add_argument('--null')
    ap.add_argument('--summary')
    ap.add_argument('--walks')
    ap.add_argument('--self', dest='self_dir')
    a = ap.parse_args()
    read_env()
    t0 = time.time()
    D = Diff()
    prob = dict(walks=0, bad=[])
    print(f'triangle-check: loadFrom {iso(Env.LOAD_FROM)} start {iso(Env.START)} end {iso(Env.END)} mid {iso(Env.MID)}'
          f' shareStart {iso(Env.SHARE_START)} shareMid {iso(Env.SHARE_MID)} rulesSeen {iso(Env.RULES_SEEN)} '
          f'draws {Env.DRAWS}')
    try:
        st = self_tests()
        for msg in st:
            D.bad('CHECK ' + msg)
        print(f'check 5 (a) (E1 to E3, the ATR values, mulberry32), check 6 (the hand cases) and the guide\'s '
              f'invariants: {len(st)} failures')
        if a.self_dir:
            write_self(a.self_dir, a.gmo, a.duka, a.yahoo, prob)
        if a.guides:
            check_guides(D, a.guides)
        if a.out:
            if not (a.gmo and a.duka and a.yahoo):
                raise InputError('--out needs --gmo, --duka and --yahoo')
            check_out(D, a.gmo, a.duka, a.yahoo, a.out, prob, 'run')
        if a.null:
            if not (a.summary and a.walks):
                raise InputError('--null needs --summary and --walks')
            check_null(D, a.null, a.summary, a.walks, prob)
        if not (a.self_dir or a.guides or a.out or a.null):
            raise InputError('nothing to check: give --out (with --gmo, --duka, --yahoo), --guides or --null')
    except InputError as e:
        print('ERROR: ' + str(e))
        D.bad('ERROR ' + str(e))
    except Exception as e:  # noqa: BLE001
        print(f'ERROR: {type(e).__name__} while reading {WHERE[0]} {WHERE[1]}'.rstrip())
        D.bad(f'ERROR {type(e).__name__} while reading {WHERE[0]} {WHERE[1]}'.rstrip())
    for msg in prob['bad']:
        D.bad('CHECK ' + msg)
    print(f'compared {D.fields} cells and fields; the Python\'s own follows walked bar by bar {prob["walks"]}; '
          f'{time.time() - t0:.0f}s')
    if D.n:
        for msg in D.lines:
            print('DIFF ' + msg)
        print(f'TRIANGLE-CHECK DISAGREES: {D.n} differences')
        sys.exit(1)
    print('TRIANGLE-CHECK AGREES')
    sys.exit(0)


if __name__ == '__main__':
    main()
