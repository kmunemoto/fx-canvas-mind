#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""research/macdfadegold-spec.md recomputed apart from the TypeScript (Python, the standard library only, from the
same Dukascopy minute files): check 7 of the spec.

The owner (2026-12-11): 「金の判断1時間足でやるか30分足でやるかどっちが正確やと思う？ちょっと測ってみて。過去のデータから。」
Gold's MACD fade email (100%: the MACD line, 600 closes, at the edge of the newest 120 bars' pane on a side the bar
before was not at; top SELL, bottom BUY; in at the bar's close) on the 30-minute chart and on the 1-hour chart, both
cut from the same minutes; measured as the owner holds (take profit $1.00, no stop, every mailed signal taken), the
other side (flow) beside it, the same holding with no signal (the baseline), and fixed exits at 1, 4 and 24 hours.

Written from the spec's text alone: research/macdfadegold.ts (the TypeScript) was not read for it. Reused, as the
spec allows: research/macd90-check.py zones_of (the window's MACD, Z and Zp, in the order of pine.ts's arithmetic),
zone_ref (macd.ts and zoneAt copied as they are, the slow form), js_str and js_div, and research/flowz-check.py
round_chart (Number(v.toFixed(2))). Everything else (the files, the join, the bars, the fill, the weekend, the reads,
the trades, the index, the groups, the edges, the files' forms, the hand cases) is written here from the spec.

What is held against the TypeScript's files, for both fills (twelve, none):
  rows.csv      every row, cell by cell, as text (numbers as JavaScript's String()), and as doubles, and the header;
  summary.json  every field: its keys in their order (JavaScript's: integer-like keys first, ascending), every number
                as a double, every string; then the whole file as text (JSON.stringify(x, null, 1), no newline at the
                end).
The Python's own checks (a failure is counted as a difference): the hand cases 1a to 1d (worked out apart, by hand),
Z and Zp of the fast form against the slow form at every signal's bar and every 97th bar in range, check 5 (every fade
and flow trade and every 97th baseline trade followed minute by minute equals the indexed follow) and check 6 (the
counts).

Usage:
  [LOAD_FROM=… START=… END=… MID=…] python3 -I research/macdfadegold-check.py --duka DIR --out OUT
      DIR: <DIR>/XAUUSD/m1/{BID,ASK}/YYYY-MM-DD.json (research/dukascopy.py's form)
      OUT: research/macdfadegold.ts's OUT/{twelve,none}/{rows.csv,summary.json} (read only)
  [...] python3 -I research/macdfadegold-check.py --duka DIR --self OUT2
      writes the Python's own OUT2/{twelve,none}/{rows.csv,summary.json}, compares nothing
  The defaults are the spec's: LOAD_FROM 2023-11-01T00:00:00Z, START 2024-01-01T00:00:00Z, END 2026-12-10T00:00:00Z,
  MID 2025-06-21T00:00:00Z.
Exit: 0 = every row and number the same (last line PYTHON AGREES); 1 = a difference, a failed check or a bad input
(the first 20 differences by row and field, last line PYTHON DISAGREES: n differences).
Printed: counts only (files, minutes, bars, judged, baseline bars, checks); never a price, never a result.
"""
import argparse
import bisect
import datetime
import importlib.util
import json
import math
import os
import sys
from array import array

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name, file):
    sp = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(mod)
    return mod


m90 = _load('macd90_check', 'macd90-check.py')
zones_of, zone_ref, js_str, js_div = m90.zones_of, m90.zone_ref, m90.js_str, m90.js_div
round_chart = m90.fc.round_chart

MIN = 60_000
HOUR = 60 * MIN
DAY = 24 * HOUR
WEEK = 7 * DAY
WINDOW = 600                    # macd-level.ts LEVEL_WINDOW
FADE_SHARE = 100 / 100          # macd-fade.ts FADE_PCT / 100
TP = 1000                       # $1.00 in points
HORIZONS = (60, 240, 1440)
AT_LEAST = (1, 5, 10, 50, 100, 500)
CHARTS = ('30min', '1h')
LEN = {'30min': 30 * MIN, '1h': HOUR}
READS = {'30min': (1, 19), '1h': (1, 29)}      # minutes after the close the production run judges the bar
FILLS = ('twelve', 'none')
EVERY = 97                      # baseline trades walked minute by minute; bars in range checked the slow way
BLK = 64                        # the index's block
COLS = ['chart', 'dir', 'open', 'T0', 'zside', 'side', 'spread', 'share0', 'result', 'T', 'pl', 'mae', 'minutes',
        'pl60', 'pl240', 'pl1440']
TEXT_COLS = {'chart', 'dir', 'open', 'T0', 'zside', 'side', 'result', 'T'}
DEFAULTS = dict(LOAD_FROM='2023-11-01T00:00:00Z', START='2024-01-01T00:00:00Z', END='2026-12-10T00:00:00Z',
                MID='2025-06-21T00:00:00Z')
MAX_LINES = 20

PROBLEMS = []


def problem(where, what):
    PROBLEMS.append(f'{where}: {what}')


def die(msg):
    print('ERROR: ' + msg)
    print('PYTHON DISAGREES: 1 differences')
    sys.exit(1)


# ---------------------------------------------------------------- times (UTC, ms)
_EPOCH_DAY = 719163          # date(1970, 1, 1).toordinal()


def js_day(ms):
    """getUTCDay: Sunday 0 .. Saturday 6 (1970-01-01 was a Thursday)"""
    return (ms // DAY + 4) % 7


def utc_hour(ms):
    return (ms % DAY) // HOUR


def ms_of(text):
    """'YYYY-MM-DDTHH:MM:SSZ' (or with .000) as ms"""
    t = text.strip().replace('Z', '')
    date, _, clock = t.partition('T')
    y, mo, d = (int(x) for x in date.split('-'))
    hh, mm, ss = (clock.split('.')[0].split(':') + ['0', '0', '0'])[:3]
    days = datetime.date(y, mo, d).toordinal() - _EPOCH_DAY
    return days * DAY + int(hh) * HOUR + int(mm) * MIN + int(ss) * 1000


def iso_z(ms):
    d = datetime.date.fromordinal(ms // DAY + _EPOCH_DAY)
    r = ms % DAY
    return f'{d.isoformat()}T{r // HOUR:02d}:{(r % HOUR) // MIN:02d}:{(r % MIN) // 1000:02d}Z'


def date_of(ms):
    return iso_z(ms)[:10]


# market-hours.ts, as the spec writes it
def is_market_closed(x):
    d, h = js_day(x), utc_hour(x)
    return d == 6 or (d == 5 and h >= 22) or (d == 0 and h < 21)


def is_possibly_closed(x):
    d, h = js_day(x), utc_hour(x)
    return d == 6 or (d == 5 and h >= 21) or (d == 0 and h < 22)


def bar_fully_closed(t, D):
    e = t + D - 1
    if js_day(e) == 0 and utc_hour(e) >= 17:
        return False
    return is_market_closed(t) and is_market_closed(e)


def mailed(chart, T):
    """the production run reads the bar r minutes (and a second) after its close, r in READS; it does not run while
    isPossiblyClosed: mailed when some read is not shut"""
    r0, r1 = READS[chart]
    return any(not is_possibly_closed(T + r * MIN + 1000) for r in range(r0, r1 + 1))


def P(x):
    """Math.round(x * 1000)"""
    y = x * 1000
    f = math.floor(y)
    return int(f + 1 if y - f >= 0.5 else f)


# ---------------------------------------------------------------- the period
class Period:
    def __init__(self, load_from, start, end, mid):
        self.load_from, self.start, self.end, self.mid = load_from, start, end, mid
        if load_from % DAY or end % DAY:
            die('LOAD_FROM and END must be UTC midnights')
        if not (load_from <= start < mid < end):
            die('LOAD_FROM <= START < MID < END')
        self.weeks = (end - start) / WEEK


def period_env():
    v = {k: (os.environ.get(k) or '').strip() or d for k, d in DEFAULTS.items()}
    try:
        return Period(ms_of(v['LOAD_FROM']), ms_of(v['START']), ms_of(v['END']), ms_of(v['MID']))
    except (ValueError, IndexError):
        die('LOAD_FROM, START, END, MID: times as YYYY-MM-DDTHH:MM:SSZ')


def dates_of(p):
    """the UTC dates from LOAD_FROM's to the day before END's, Saturdays left out"""
    out = []
    d = p.load_from // DAY * DAY
    while d < p.end // DAY * DAY:
        if js_day(d) != 6:
            out.append(date_of(d))
        d += DAY
    return out


# ---------------------------------------------------------------- the minutes
class Minutes:
    """the kept minutes, in time order: u (the minute's open), each side's open/high/low/close, and P of the six the
    trades read"""

    def __init__(self):
        self.u = array('q')
        self.cols = {k: array('d') for k in ('bo', 'bh', 'bl', 'bc', 'ao', 'ah', 'al', 'ac')}

    def finish(self):
        self.n = len(self.u)
        c = self.cols
        self.bo, self.bh, self.bl, self.bc = c['bo'], c['bh'], c['bl'], c['bc']
        self.ao, self.ah, self.al, self.ac = c['ao'], c['ah'], c['al'], c['ac']
        self.p = {k: array('q', (P(x) for x in c[k])) for k in ('bh', 'bl', 'bc', 'ah', 'al', 'ac')}
        self.ul = list(self.u)
        return self


def join_days(days, p):
    """days: [(date, bid rows, ask rows)] in date order. Per day: the ask rows in a map by their time (a later row
    replaces an earlier one); each bid row in its file's order with the ask row of its time, which is then taken out;
    a bid row without one, and each ask row left over, is one-sided. The pairs sorted by time (stable). A pair whose
    ask close is under its bid close is crossed; kept: LOAD_FROM <= u and u + 1 minute <= END."""
    st = dict(files=0, emptyFiles=0, oneSide=0, crossed=0)
    pairs = []
    for _date, bid, ask in days:
        st['files'] += 2
        st['emptyFiles'] += (len(bid) == 0) + (len(ask) == 0)
        amap = {}
        for r in ask:
            amap[r[0]] = r
        for r in bid:
            a = amap.pop(r[0], None)
            if a is None:
                st['oneSide'] += 1
            else:
                pairs.append((r, a))
        st['oneSide'] += len(amap)
    pairs.sort(key=lambda q: q[0][0])
    m = Minutes()
    per_date = {}
    for b, a in pairs:
        if a[4] < b[4]:
            st['crossed'] += 1
            continue
        u = int(b[0])
        if not (p.load_from <= u and u + MIN <= p.end):
            continue
        m.u.append(u)
        for k, side, i in (('bo', b, 1), ('bh', b, 2), ('bl', b, 3), ('bc', b, 4),
                           ('ao', a, 1), ('ah', a, 2), ('al', a, 3), ('ac', a, 4)):
            m.cols[k].append(float(side[i]))
        per_date[u // DAY] = per_date.get(u // DAY, 0) + 1
    m.finish()
    short = []
    for date, _b, _a in days:
        day = ms_of(date + 'T00:00:00Z') // DAY
        if js_day(day * DAY) == 0:
            continue
        k = per_date.get(day, 0)
        if k < 1000:
            short.append([date, k])
    data = dict(files=st['files'], emptyFiles=st['emptyFiles'], oneSide=st['oneSide'], crossed=st['crossed'],
                minutes=m.n, shortDays=short)
    return m, data


def read_files(duka, p):
    """each date's BID and ASK files; a date missing in either stops the run (the dates printed). Read day by day,
    joined as they are read (the join is per day; the sort by time is over all the pairs)."""
    missing = []
    days = []
    for date in dates_of(p):
        sides = []
        for side in ('BID', 'ASK'):
            path = os.path.join(duka, 'XAUUSD', 'm1', side, date + '.json')
            try:
                with open(path, encoding='utf-8') as f:
                    body = json.load(f)
            except FileNotFoundError:
                if date not in missing:
                    missing.append(date)
                sides.append([])
                continue
            rows = body.get('rows') if isinstance(body, dict) else None
            sides.append(rows if isinstance(rows, list) else [])
        days.append((date, sides[0], sides[1]))
    if missing:
        die(f'filesMissing {len(missing)}: ' + ' '.join(missing[:20]))
    return days


# ---------------------------------------------------------------- the bars of a chart
class Bars:
    pass


def make_bars(m, chart, fill, p):
    """cut on the UTC grid; the fill (twelve: research/gold.ts fillAsTwelve with the bar's length); the weekend
    (barFullyClosed) removed; the chart's close: the mid (bid + ask) / 2 to 2 decimals"""
    D = LEN[chart]
    cut = []          # [t, bo, bh, bl, bc, ao, ah, al, ac]
    k = 0
    n = m.n
    u = m.ul
    while k < n:
        t = u[k] // D * D
        j = k
        bh = bl = ah = al = None
        while j < n and u[j] // D * D == t:
            x = m.bh[j]
            bh = x if bh is None or x > bh else bh
            x = m.bl[j]
            bl = x if bl is None or x < bl else bl
            x = m.ah[j]
            ah = x if ah is None or x > ah else ah
            x = m.al[j]
            al = x if al is None or x < al else al
            j += 1
        cut.append([t, m.bo[k], bh, bl, m.bc[j - 1], m.ao[k], ah, al, m.ac[j - 1]])
        k = j
    fills = dict(friday=0, sunday=0, weekday=0)
    seq = []          # (t, source bar, flat)
    for i, row in enumerate(cut):
        seq.append((row[0], i, 0))
        if fill == 'none' or i + 1 == len(cut):
            continue
        a, b = row[0], cut[i + 1][0]
        gap = b - a
        if gap <= D:
            continue
        if gap > DAY:
            if js_day(a) == 5:
                h = a + D
                while h + D <= a // DAY * DAY + 22 * HOUR and h < b:
                    seq.append((h, i, 1))
                    fills['friday'] += 1
                    h += D
            if js_day(b) == 0:
                h = max(b // DAY * DAY + 17 * HOUR, a + D)
                while h < b:
                    seq.append((h, i, 1))
                    fills['sunday'] += 1
                    h += D
        elif gap <= 3 * HOUR:
            h = a + D
            while h < b:
                seq.append((h, i, 1))
                fills['weekday'] += 1
                h += D
    B = Bars()
    B.chart, B.D, B.cut, B.fills, B.removed = chart, D, len(cut), fills, 0
    B.t, B.flat, B.q, B.c = [], [], [], []
    for t, i, f in seq:
        if bar_fully_closed(t, D):
            B.removed += 1
            continue
        src = cut[i]
        q = (src[4],) * 4 + (src[8],) * 4 if f else tuple(src[1:9])
        B.t.append(t)
        B.flat.append(f)
        B.q.append(q)
        B.c.append(round_chart((q[3] + q[7]) / 2, 2))
    B.n = len(B.t)
    return B


# ---------------------------------------------------------------- the signal
def at_top(m, top):
    return top > 0 and m >= FADE_SHARE * top


def at_bottom(m, bottom):
    return bottom < 0 and m <= FADE_SHARE * bottom


def signals(B, p):
    """the bars in range (their close in [START, END)): short, zoneless, flat (the rule run, the signals counted),
    judged; the entries (mailed signals on judged bars) and the baseline's bars (judged and mailed)"""
    rng = [n for n in range(B.n) if p.start <= B.t[n] + B.D < p.end]
    S = dict(inRange=len(rng), short=0, zoneless=0, flatInRange=0, judged=0, flatMailed=0, flatNotMailed=0,
             notMailed=0, entries=[], base=[])
    if not rng:
        return S
    if rng != list(range(rng[0], rng[-1] + 1)):
        die('the bars in range are not one run')
    S['short'] = sum(1 for n in rng if n < WINDOW - 1)
    if S['short']:
        die(f"short {S['short']} ({B.chart}): the warm-up does not cover the bars in range")
    m9, t9, b9, m8, t8, b8 = zones_of(B.c, rng[0], rng[-1] + 1)
    for idx, n in enumerate(rng):
        z = (m9[n], t9[n], b9[n])
        zp = (m8[n], t8[n], b8[n])
        if any(v is None or not math.isfinite(v) for v in z + zp):
            S['zoneless'] += 1
            continue
        top_in = at_top(z[0], z[1]) and not at_top(zp[0], zp[1])
        bot_in = at_bottom(z[0], z[2]) and not at_bottom(zp[0], zp[2])
        if top_in and bot_in:
            die(f'{B.chart}: the line at the share on both sides')
        e = None
        if top_in:
            e = ('top', 'SELL', z[0] / z[1])
        elif bot_in:
            e = ('bottom', 'BUY', z[0] / z[2])
        if e is not None or idx % EVERY == 0:
            w = B.c[n - WINDOW + 1:n + 1]
            if zone_ref(w, WINDOW - 1) != z or zone_ref(B.c[n - WINDOW + 1:n], WINDOW - 2) != zp:
                problem(f'zones {B.chart} bar {n}', 'the fast form is not the slow form')
        T = B.t[n] + B.D
        ml = mailed(B.chart, T)
        if B.flat[n]:
            S['flatInRange'] += 1
            if e is not None:
                S['flatMailed' if ml else 'flatNotMailed'] += 1
            continue
        S['judged'] += 1
        if ml:
            S['base'].append(n)
        if e is not None:
            if ml:
                S['entries'].append((n, T) + e)
            else:
                S['notMailed'] += 1
    if S['zoneless']:
        die(f"zoneless {S['zoneless']} ({B.chart})")
    return S


# ---------------------------------------------------------------- the index
class Index:
    """blocks of BLK values and of BLK blocks, each holding the highest (is_max) or lowest value"""

    def __init__(self, a, is_max):
        self.a, self.mx = a, is_max
        f = max if is_max else min
        n = len(a)
        self.blk = [f(a[i:i + BLK]) for i in range(0, n, BLK)]
        self.sup = [f(self.blk[i:i + BLK]) for i in range(0, len(self.blk), BLK)]
        self.f = f

    def _hit(self, v, x):
        return v >= x if self.mx else v <= x

    def _in_block(self, bi, x):
        a = self.a
        for k in range(bi * BLK, min(len(a), bi * BLK + BLK)):
            if self._hit(a[k], x):
                return k
        return -1

    def first(self, l, x):
        """the first k >= l whose value reaches x (>= for highs, <= for lows); -1 for none"""
        a, n = self.a, len(self.a)
        e = (l // BLK + 1) * BLK
        for k in range(l, min(n, e)):
            if self._hit(a[k], x):
                return k
        if e >= n:
            return -1
        nb = len(self.blk)
        b0 = e // BLK
        e2 = (b0 // BLK + 1) * BLK
        for bi in range(b0, min(nb, e2)):
            if self._hit(self.blk[bi], x):
                return self._in_block(bi, x)
        if e2 >= nb:
            return -1
        for si in range(e2 // BLK, len(self.sup)):
            if self._hit(self.sup[si], x):
                for bi in range(si * BLK, min(nb, si * BLK + BLK)):
                    if self._hit(self.blk[bi], x):
                        return self._in_block(bi, x)
        return -1

    def ext(self, l, r):
        """the highest (lowest) of a[l..r], both in"""
        a, f = self.a, self.f
        res = a[l]
        i, j = l, r
        while i <= j and i % BLK:
            res = f(res, a[i])
            i += 1
        while j >= i and (j + 1) % BLK:
            res = f(res, a[j])
            j -= 1
        if i > j:
            return res
        bi, bj = i // BLK, (j + 1) // BLK - 1
        while bi <= bj and bi % BLK:
            res = f(res, self.blk[bi])
            bi += 1
        while bj >= bi and (bj + 1) % BLK:
            res = f(res, self.blk[bj])
            bj -= 1
        if bi > bj:
            return res
        for si in range(bi // BLK, (bj + 1) // BLK):
            res = f(res, self.sup[si])
        return res


class Book:
    def __init__(self, m):
        self.m = m
        pp = m.p
        self.hi_bid = Index(pp['bh'], True)
        self.lo_ask = Index(pp['al'], False)
        self.lo_bid = Index(pp['bl'], False)
        self.hi_ask = Index(pp['ah'], True)


# ---------------------------------------------------------------- the trades
def follow(bk, side, E, T0, k0, end):
    """(1) take profit $1.00, no stop; (2) the fixed exits. With the index."""
    m = bk.m
    last = m.n - 1
    if side == 'BUY':
        k = bk.hi_bid.first(k0, E + TP)
        worst = max(0, E - bk.lo_bid.ext(k0, k if k >= 0 else last))
    else:
        k = bk.lo_ask.first(k0, E - TP)
        worst = max(0, bk.hi_ask.ext(k0, k if k >= 0 else last) - E)
    if k >= 0:
        result, T, pl = 'tp', m.ul[k] + MIN, 1.0
    else:
        T = m.ul[last] + MIN
        result = 'open'
        pl = (m.p['bc'][last] - E) / 1000 if side == 'BUY' else (E - m.p['ac'][last]) / 1000
    ph = []
    for H in HORIZONS:
        at = T0 + H * MIN
        if at > end:
            ph.append(None)
            continue
        j = bisect.bisect_right(m.ul, at - MIN) - 1
        ph.append((m.p['bc'][j] - E) / 1000 if side == 'BUY' else (E - m.p['ac'][j]) / 1000)
    return dict(result=result, T=T, pl=pl, mae=worst / 1000, minutes=(T - T0) // MIN, ph=ph)


def follow_walk(m, side, E, T0, k0, end):
    """the same, minute by minute: in each minute first the worst against the trade, then the target"""
    pp = m.p
    worst = 0
    hit = None
    for k in range(k0, m.n):
        if side == 'BUY':
            worst = max(worst, E - pp['bl'][k])
            if pp['bh'][k] >= E + TP:
                hit = k
                break
        else:
            worst = max(worst, pp['ah'][k] - E)
            if pp['al'][k] <= E - TP:
                hit = k
                break
    last = m.n - 1
    if hit is not None:
        result, T, pl = 'tp', m.ul[hit] + MIN, 1.0
    else:
        result, T = 'open', m.ul[last] + MIN
        pl = (pp['bc'][last] - E) / 1000 if side == 'BUY' else (E - pp['ac'][last]) / 1000
    ph = []
    for H in HORIZONS:
        at = T0 + H * MIN
        if at > end:
            ph.append(None)
            continue
        j = k0 - 1
        while j + 1 < m.n and m.ul[j + 1] + MIN <= at:
            j += 1
        ph.append((pp['bc'][j] - E) / 1000 if side == 'BUY' else (E - pp['ac'][j]) / 1000)
    return dict(result=result, T=T, pl=pl, mae=worst / 1000, minutes=(T - T0) // MIN, ph=ph)


def same_follow(a, b):
    return all(a[k] == b[k] for k in ('result', 'T', 'pl', 'mae', 'minutes')) and a['ph'] == b['ph']


def trade(bk, B, n, dirn, side, zside, share0, p):
    T0 = B.t[n] + B.D
    k0 = bisect.bisect_left(bk.m.ul, T0)
    if k0 >= bk.m.n:
        die(f'no minute after an entry ({B.chart})')
    q = B.q[n]
    pa, pb = P(q[7]), P(q[3])
    E = pa if side == 'BUY' else pb
    t = dict(chart=B.chart, dir=dirn, n=n, open=B.t[n], T0=T0, zside=zside, side=side, spread=(pa - pb) / 1000,
             share0=share0, E=E, k0=k0)
    t.update(follow(bk, side, E, T0, k0, p.end))
    return t


def chart_run(bk, chart, fill, p):
    B = make_bars(bk.m, chart, fill, p)
    S = signals(B, p)
    fade, flow, base = [], [], []
    for (n, _T, zside, side, share0) in S['entries']:
        fade.append(trade(bk, B, n, 'fade', side, zside, share0, p))
        flow.append(trade(bk, B, n, 'flow', 'BUY' if side == 'SELL' else 'SELL', zside, share0, p))
    for n in S['base']:
        base.append(trade(bk, B, n, 'base', 'BUY', '', 0, p))
        base.append(trade(bk, B, n, 'base', 'SELL', '', 0, p))
    return dict(B=B, S=S, fade=fade, flow=flow, base=base)


# ---------------------------------------------------------------- the groups
def total(xs):
    if not xs:
        return None
    s = 0.0
    for x in xs:
        s += x
    return s


def mean(xs):
    return total(xs) / len(xs) if xs else None


def median(xs):
    if not xs:
        return None
    s = sorted(xs)
    k = len(s)
    return s[(k - 1) // 2] if k % 2 else (s[k // 2 - 1] + s[k // 2]) / 2


def at_rank(xs, rank):
    if not xs:
        return None
    return sorted(xs)[rank(len(xs)) - 1]


def p90(xs):
    return at_rank(xs, lambda k: (9 * k + 9) // 10)


def p99(xs):
    return at_rank(xs, lambda k: (99 * k + 99) // 100)


def hi(xs):
    return max(xs) if xs else None


def lo(xs):
    return min(xs) if xs else None


def stats(ts):
    tp = [t for t in ts if t['result'] == 'tp']
    op = [t for t in ts if t['result'] == 'open']
    pl = [t['pl'] for t in ts]
    mae = [t['mae'] for t in ts]
    h = {}
    for i, H in enumerate(HORIZONS):
        vs = [t['ph'][i] for t in ts if t['ph'][i] is not None]
        prof = sum(1 for v in vs if v > 0)
        h[str(H)] = dict(trades=len(vs), beyond=len(ts) - len(vs), profit=prof,
                         profitPct=100 * prof / len(vs) if vs else None, plSum=total(vs), plMean=mean(vs),
                         plMedian=median(vs))
    return dict(
        trades=len(ts), tp=len(tp), open=len(op), winPct=100 * len(tp) / len(ts) if ts else None,
        plSum=total(pl), plMean=mean(pl), plMedian=median(pl),
        maeMedian=median(mae), maeP90=p90(mae), maeP99=p99(mae), maeMax=hi(mae),
        maeAtLeast={str(k): sum(1 for v in mae if v >= k) for k in AT_LEAST},
        tpMinutesMedian=median([t['minutes'] for t in tp]), tpMinutesP90=p90([t['minutes'] for t in tp]),
        tpMinutesMax=hi([t['minutes'] for t in tp]),
        openPlSum=total([t['pl'] for t in op]), openPlWorst=lo([t['pl'] for t in op]),
        openMaeMax=hi([t['mae'] for t in op]), openMinutesMax=hi([t['minutes'] for t in op]),
        h=h)


def member(key, t, mid):
    first = t['T0'] < mid
    return {
        'all': True, 'BUY': t['side'] == 'BUY', 'SELL': t['side'] == 'SELL', 'half1': first, 'half2': not first,
        'half1BUY': first and t['side'] == 'BUY', 'half1SELL': first and t['side'] == 'SELL',
        'half2BUY': (not first) and t['side'] == 'BUY', 'half2SELL': (not first) and t['side'] == 'SELL',
    }[key]


GROUP_KEYS = ('all', 'BUY', 'SELL', 'half1', 'half2')
BASE_KEYS = GROUP_KEYS + ('half1BUY', 'half1SELL', 'half2BUY', 'half2SELL')
CELLS = {'all': ('BUY', 'SELL'), 'BUY': ('BUY', 'SELL'), 'SELL': ('BUY', 'SELL'),
         'half1': ('half1BUY', 'half1SELL'), 'half2': ('half2BUY', 'half2SELL')}


def groups(ts, keys, mid):
    out = {}
    for k in keys:
        sub = [t for t in ts if member(k, t, mid)]
        out[k] = (sub, stats(sub))
    return out


def weighted(b, s, xb, xs):
    """(b * XB + s * XS) / (b + s); a weight 0's term is 0 and its cell is not read; a cell read with no value, or
    b + s = 0: None"""
    if b + s == 0:
        return None
    tb = 0
    ts_ = 0
    if b:
        x = xb()
        if x is None:
            return None
        tb = b * x
    if s:
        x = xs()
        if x is None:
            return None
        ts_ = s * x
    return (tb + ts_) / (b + s)


def minus(x, y):
    return None if x is None or y is None else x - y


def edges(gs, base):
    out = {}
    for k in GROUP_KEYS:
        ts, g = gs[k]
        gb, gsl = base[CELLS[k][0]][1], base[CELLS[k][1]][1]
        nb = sum(1 for t in ts if t['side'] == 'BUY')
        e = {'win': minus(g['winPct'], weighted(nb, len(ts) - nb, lambda: gb['winPct'], lambda: gsl['winPct']))}
        for i, H in enumerate(HORIZONS):
            hk = str(H)
            keep = [t for t in ts if t['ph'][i] is not None]
            kb = sum(1 for t in keep if t['side'] == 'BUY')
            ks = len(keep) - kb
            e[hk] = {
                'pct': minus(g['h'][hk]['profitPct'],
                             weighted(kb, ks, lambda: gb['h'][hk]['profitPct'], lambda: gsl['h'][hk]['profitPct'])),
                'pl': minus(g['h'][hk]['plMean'],
                            weighted(kb, ks, lambda: gb['h'][hk]['plMean'], lambda: gsl['h'][hk]['plMean'])),
            }
        out[k] = e
    return out


# ---------------------------------------------------------------- one fill
def cell(v):
    if v is None:
        return ''
    return v if isinstance(v, str) else js_str(v)


def fill_run(bk, data, fill, p):
    runs = {c: chart_run(bk, c, fill, p) for c in CHARTS}
    rows = []
    for c in CHARTS:
        for a, b in zip(runs[c]['fade'], runs[c]['flow']):
            rows += [a, b]
    rows.sort(key=lambda t: (t['T0'], CHARTS.index(t['chart']), 0 if t['dir'] == 'fade' else 1))
    lines = [','.join(COLS)]
    for t in rows:
        vals = dict(chart=t['chart'], dir=t['dir'], open=iso_z(t['open']), T0=iso_z(t['T0']), zside=t['zside'],
                    side=t['side'], spread=t['spread'], share0=t['share0'], result=t['result'], T=iso_z(t['T']),
                    pl=t['pl'], mae=t['mae'], minutes=t['minutes'], pl60=t['ph'][0], pl240=t['ph'][1],
                    pl1440=t['ph'][2])
        lines.append(','.join(cell(vals[k]) for k in COLS))
    charts = {}
    ed = {}
    for c in CHARTS:
        r = runs[c]
        B, S = r['B'], r['S']
        fg = groups(r['fade'], GROUP_KEYS, p.mid)
        wg = groups(r['flow'], GROUP_KEYS, p.mid)
        bg = groups(r['base'], BASE_KEYS, p.mid)
        ed[c] = {'fade': edges(fg, bg), 'flow': edges(wg, bg)}
        ents = S['entries']
        charts[c] = {
            'bars': B.n, 'flat': dict(B.fills), 'removedWeekend': B.removed, 'inRange': S['inRange'],
            'short': S['short'], 'zoneless': S['zoneless'], 'flatInRange': S['flatInRange'], 'judged': S['judged'],
            'flatSignals': {'mailed': S['flatMailed'], 'notMailed': S['flatNotMailed']},
            'signals': len(ents) + S['notMailed'], 'entries': len(ents), 'notMailed': S['notMailed'],
            'top': sum(1 for e in ents if e[2] == 'top'), 'bottom': sum(1 for e in ents if e[2] == 'bottom'),
            'entriesPerWeek': len(ents) / p.weeks, 'baseEntries': len(S['base']),
            'fade': {k: v[1] for k, v in fg.items()}, 'flow': {k: v[1] for k, v in wg.items()},
            'base': {k: v[1] for k, v in bg.items()}, 'edge': ed[c],
        }

    def delta(k, pick):
        return minus(pick(ed['30min']['fade'][k]), pick(ed['1h']['fade'][k]))
    compare = {'win': {k: delta(k, lambda e: e['win']) for k in ('all', 'half1', 'half2')}}
    for H in HORIZONS:
        hk = str(H)
        compare[hk] = {k: {'pct': delta(k, lambda e: e[hk]['pct']), 'pl': delta(k, lambda e: e[hk]['pl'])}
                       for k in ('all', 'half1', 'half2')}
    meta = {'loadFrom': iso_z(p.load_from), 'start': iso_z(p.start), 'end': iso_z(p.end), 'mid': iso_z(p.mid),
            'fill': fill, 'tpUsd': TP // 1000, 'horizons': list(HORIZONS), 'fadeShare': FADE_SHARE,
            'window': WINDOW, 'pane': 120, 'reads': {c: list(READS[c]) for c in CHARTS}}
    summary = {'meta': meta, 'data': data, 'charts': charts, 'compare': compare}
    return dict(runs=runs, rows=rows, csv='\n'.join(lines) + '\n', summary=summary)


# ---------------------------------------------------------------- checks 5 and 6
def check_walk(bk, fr, fill, p):
    n = 0
    for c in CHARTS:
        r = fr['runs'][c]
        for t in r['fade'] + r['flow'] + [t for i, t in enumerate(r['base']) if i % EVERY == 0]:
            q = follow_walk(bk.m, t['side'], t['E'], t['T0'], t['k0'], p.end)
            if not same_follow(t, q):
                problem(f'check 5 {fill} {c} {t["dir"]} {iso_z(t["T0"])}', 'the index and the minute walk differ')
            n += 1
    return n


def check_counts(fr, fill):
    s = fr['summary']['charts']
    for c in CHARTS:
        ch = s[c]
        r = fr['runs'][c]
        B = r['B']
        w = f'check 6 {fill} {c}'
        if ch['inRange'] != ch['short'] + ch['zoneless'] + ch['flatInRange'] + ch['judged']:
            problem(w, 'inRange')
        if ch['signals'] != ch['entries'] + ch['notMailed']:
            problem(w, 'signals')
        if ch['top'] + ch['bottom'] != ch['entries']:
            problem(w, 'top + bottom')
        if len(r['fade']) != ch['entries'] or len(r['flow']) != ch['entries']:
            problem(w, 'fade and flow')
        for a, b in zip(r['fade'], r['flow']):
            if a['T0'] != b['T0'] or a['side'] == b['side']:
                problem(w, 'fade and flow at an entry')
        if len(r['base']) != 2 * ch['baseEntries']:
            problem(w, 'baseline trades')
        for i in range(0, len(r['base']), 2):
            if r['base'][i]['side'] != 'BUY' or r['base'][i + 1]['side'] != 'SELL':
                problem(w, 'baseline BUY and SELL')
        if B.n != B.cut + sum(B.fills.values()) - B.removed:
            problem(w, 'bars')
        for d in ('fade', 'flow', 'base'):
            gr = ch[d]
            for k, g in gr.items():
                if g['tp'] + g['open'] != g['trades']:
                    problem(w, f'{d} {k} tp + open')
                for hk, h in g['h'].items():
                    if h['trades'] + h['beyond'] != g['trades']:
                        problem(w, f'{d} {k} h{hk}')
            if gr['BUY']['trades'] + gr['SELL']['trades'] != gr['all']['trades']:
                problem(w, f'{d} BUY + SELL')
            if gr['half1']['trades'] + gr['half2']['trades'] != gr['all']['trades']:
                problem(w, f'{d} half1 + half2')


# ---------------------------------------------------------------- JSON as JavaScript writes it
def _index_key(k):
    return k.isdigit() and (k == '0' or k[0] != '0') and int(k) < 2 ** 32 - 1


def js_items(d):
    """an object's keys in JavaScript's order: integer-like keys first, ascending, then the others as inserted"""
    ints = sorted((k for k in d if _index_key(k)), key=int)
    return [(k, d[k]) for k in ints] + [(k, d[k]) for k in d if not _index_key(k)]


def js_json(v, ind=''):
    """JSON.stringify(v, null, 1)"""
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
        return '{\n' + ',\n'.join(nxt + json.dumps(k, ensure_ascii=False) + ': ' + js_json(x, nxt)
                                  for k, x in js_items(v)) + '\n' + ind + '}'
    if not v:
        return '[]'
    return '[\n' + ',\n'.join(nxt + js_json(x, nxt) for x in v) + '\n' + ind + ']'


class Pairs(list):
    """a JSON object read with its keys in order"""


def compare_tree(where, mine, theirs):
    if isinstance(mine, dict):
        if not isinstance(theirs, Pairs):
            problem(where, 'an object expected')
            return
        mk = [k for k, _ in js_items(mine)]
        tk = [k for k, _ in theirs]
        if mk != tk:
            problem(where, f'keys {mk} / {tk}')
            return
        for (k, x), (_, y) in zip(js_items(mine), theirs):
            compare_tree(f'{where}.{k}', x, y)
    elif isinstance(mine, list):
        if not isinstance(theirs, list) or isinstance(theirs, Pairs) or len(mine) != len(theirs):
            problem(where, 'a list of another length')
            return
        for i, (x, y) in enumerate(zip(mine, theirs)):
            compare_tree(f'{where}[{i}]', x, y)
    elif mine is None or theirs is None:
        if mine is not None or theirs is not None:
            problem(where, f'{cell(mine) or "null"} / {cell(theirs) or "null"}')
    elif isinstance(mine, str) or isinstance(theirs, str):
        if mine != theirs:
            problem(where, f'{mine!r} / {theirs!r}')
    elif float(mine) != float(theirs):
        problem(where, f'{js_str(mine)} / {js_str(theirs)}')


def compare_fill(fr, out_dir, fill):
    path = os.path.join(out_dir, fill, 'rows.csv')
    try:
        with open(path, encoding='utf-8', newline='') as f:
            text = f.read()
    except FileNotFoundError:
        problem(path, 'missing')
        return
    theirs = text.split('\n')
    mine = fr['csv'].split('\n')
    if text != fr['csv'] and len(theirs) != len(mine):
        problem(f'{fill} rows.csv', f'{len(theirs) - 2} rows / the Python {len(mine) - 2}')
    for i, (a, b) in enumerate(zip(mine, theirs)):
        if a == b:
            continue
        ca, cb = a.split(','), b.split(',')
        if len(ca) != len(cb):
            problem(f'{fill} rows.csv line {i + 1}', 'another number of cells')
            continue
        head = COLS if i else None
        for j, (x, y) in enumerate(zip(ca, cb)):
            if x == y:
                continue
            name = head[j] if head else f'header {j}'
            if head and name not in TEXT_COLS and x and y:
                try:
                    same_double = float(x) == float(y)
                except ValueError:
                    same_double = False
                what = 'the same double, another text' if same_double else f'{x} / {y}'
            else:
                what = f'{x!r} / {y!r}'
            problem(f'{fill} rows.csv line {i + 1} {name}', what)
    path = os.path.join(out_dir, fill, 'summary.json')
    try:
        with open(path, encoding='utf-8') as f:
            stext = f.read()
    except FileNotFoundError:
        problem(path, 'missing')
        return
    compare_tree(f'{fill} summary', fr['summary'], json.loads(stext, object_pairs_hook=Pairs))
    if js_json(fr['summary']) != stext:
        problem(f'{fill} summary.json', 'the text differs')


# ---------------------------------------------------------------- check 1: the hand cases (worked out by hand)
def _bar(spec, D):
    """'2024-01-11T21:00 . bo bh bl bc / ao ah al ac = c' (a bar), '2024-01-11T22:00 f bc / ac = c' (a flat bar), or
    '... f*k bc / ac = c' (k flat bars in a row)"""
    head, _, close = spec.partition('=')
    left, _, right = head.partition('/')
    parts = left.split()
    t = ms_of(parts[0] + ':00Z')
    kind = parts[1]
    bid = [float(x) for x in parts[2:]]
    ask = [float(x) for x in right.split()]
    c = float(close)
    if kind == '.':
        return [(t, 0, tuple(bid + ask), c)]
    k = int(kind[2:]) if kind.startswith('f*') else 1
    return [(t + i * D, 1, (bid[0],) * 4 + (ask[0],) * 4, c) for i in range(k)]


def hand_bars():
    """1a: minute rows written by hand over a Thursday to Monday in New York's winter and one in its summer"""
    def mrow(at, bid, ask):
        u = ms_of(at)
        return ([u] + bid + [1]) if bid else None, ([u] + ask + [1]) if ask else None
    winter_rows = [
        mrow('2024-01-11T21:00:00Z', [50000.1, 50000.5, 49999.9, 50000.2], [50000.4, 50000.8, 50000.2, 50000.5]),
        mrow('2024-01-11T21:02:00Z', [50000.2, 50000.9, 50000.0, 50000.6], [50000.5, 50001.2, 50000.3, 50000.9]),
        mrow('2024-01-11T21:31:00Z', [50001.0, 50001.0, 50001.0, 50001.0], []),
        mrow('2024-01-11T21:32:00Z', [], [50001.3, 50001.3, 50001.3, 50001.3]),
        mrow('2024-01-11T21:45:00Z', [50000.7, 50000.8, 50000.6, 50000.7], [50001.0, 50001.1, 50000.9, 50000.65]),
        mrow('2024-01-11T21:59:00Z', [50000.6, 50000.7, 50000.1, 50000.3], [50000.9, 50001.0, 50000.4, 50000.6]),
        mrow('2024-01-11T23:00:00Z', [50000.3, 50000.35, 49999.5, 49999.8], [50000.6, 50000.65, 49999.8, 50000.1]),
        mrow('2024-01-12T00:00:00Z', [49999.8, 50000.0, 49999.7, 49999.9], [50000.1, 50000.3, 50000.0, 50000.2]),
        mrow('2024-01-12T20:10:00Z', [50002.123, 50002.5, 50002.0, 50002.4],
             [50002.444, 50002.8, 50002.321, 50002.717]),
        mrow('2024-01-12T21:20:00Z', [50002.4, 50003.0, 50002.2, 50002.9], [50002.7, 50003.3, 50002.5, 50003.2]),
        mrow('2024-01-12T21:59:00Z', [50002.9, 50003.1, 50002.8, 50003.0], [50003.2, 50003.4, 50003.1, 50003.3]),
        mrow('2024-01-12T22:10:00Z', [50003.0, 50003.05, 50002.95, 50003.05], [50003.3, 50003.35, 50003.25, 50003.35]),
        mrow('2024-01-14T23:00:00Z', [50004.0, 50004.5, 50003.8, 50004.2], [50004.3, 50004.8, 50004.1, 50004.5]),
        mrow('2024-01-14T23:31:00Z', [50004.2, 50004.3, 50004.0, 50004.1], [50004.5, 50004.6, 50004.3, 50004.4]),
        mrow('2024-01-15T00:00:00Z', [50004.1, 50004.6, 50004.05, 50004.55], [50004.4, 50004.9, 50004.35, 50004.85]),
    ]
    summer_rows = [
        mrow('2024-06-13T20:30:00Z', [50010.0, 50010.4, 50009.8, 50010.2], [50010.3, 50010.7, 50010.1, 50010.5]),
        mrow('2024-06-13T20:59:00Z', [50010.2, 50010.6, 50010.1, 50010.4], [50010.5, 50010.9, 50010.4, 50010.7]),
        mrow('2024-06-13T22:00:00Z', [50010.4, 50010.5, 50009.9, 50010.0], [50010.7, 50010.8, 50010.2, 50010.3]),
        mrow('2024-06-13T22:00:00Z', [50020.0, 50020.0, 50020.0, 50020.0], []),
        mrow('2024-06-14T20:00:00Z', [], [50030.0, 50030.0, 50030.0, 50030.0]),
        mrow('2024-06-14T20:00:00Z', [50011.0, 50011.2, 50010.9, 50011.1], [50011.3, 50011.5, 50011.2, 50011.4]),
        mrow('2024-06-14T20:59:00Z', [50011.1, 50011.6, 50011.0, 50011.5], [50011.4, 50011.9, 50011.3, 50011.8]),
        mrow('2024-06-16T22:00:00Z', [50012.0, 50012.3, 50011.9, 50012.2], [50012.3, 50012.6, 50012.2, 50012.5]),
        mrow('2024-06-17T00:15:00Z', [50012.2, 50012.4, 50012.1, 50012.3], [50012.5, 50012.7, 50012.4, 50012.6]),
    ]

    def days_of(rows, dates):
        out = []
        for d in dates:
            out.append((d, [b for b, _ in rows if b and date_of(b[0]) == d], [a for _, a in rows if a and date_of(a[0]) == d]))
        return out
    winter = (days_of(winter_rows, ['2024-01-11', '2024-01-12', '2024-01-14', '2024-01-15']),
              Period(ms_of('2024-01-11T00:00:00Z'), ms_of('2024-01-11T00:00:00Z'), ms_of('2024-01-16T00:00:00Z'),
                     ms_of('2024-01-13T00:00:00Z')),
              (8, 2, 1, 12))
    summer = (days_of(summer_rows, ['2024-06-13', '2024-06-14', '2024-06-16', '2024-06-17']),
              Period(ms_of('2024-06-13T00:00:00Z'), ms_of('2024-06-13T00:00:00Z'), ms_of('2024-06-18T00:00:00Z'),
                     ms_of('2024-06-15T00:00:00Z')),
              (8, 1, 0, 7))
    # (season, chart, fill): (cut, friday, sunday, weekday, removed), the bars by hand
    table = {
        ('winter', '1h', 'twelve'): ((8, 0, 6, 1, 1), [
            '2024-01-11T21:00 . 50000.1 50000.9 49999.9 50000.3 / 50000.4 50001.2 50000.2 50000.6 = 50000.45',
            '2024-01-11T22:00 f 50000.3 / 50000.6 = 50000.45',
            '2024-01-11T23:00 . 50000.3 50000.35 49999.5 49999.8 / 50000.6 50000.65 49999.8 50000.1 = 49999.95',
            '2024-01-12T00:00 . 49999.8 50000.0 49999.7 49999.9 / 50000.1 50000.3 50000.0 50000.2 = 50000.05',
            '2024-01-12T20:00 . 50002.123 50002.5 50002.0 50002.4 / 50002.444 50002.8 50002.321 50002.717 = 50002.56',
            '2024-01-12T21:00 . 50002.4 50003.1 50002.2 50003.0 / 50002.7 50003.4 50002.5 50003.3 = 50003.15',
            '2024-01-14T17:00 f*6 50003.05 / 50003.35 = 50003.2',
            '2024-01-14T23:00 . 50004.0 50004.5 50003.8 50004.1 / 50004.3 50004.8 50004.1 50004.4 = 50004.25',
            '2024-01-15T00:00 . 50004.1 50004.6 50004.05 50004.55 / 50004.4 50004.9 50004.35 50004.85 = 50004.7']),
        ('winter', '1h', 'none'): ((8, 0, 0, 0, 1), [
            '2024-01-11T21:00 . 50000.1 50000.9 49999.9 50000.3 / 50000.4 50001.2 50000.2 50000.6 = 50000.45',
            '2024-01-11T23:00 . 50000.3 50000.35 49999.5 49999.8 / 50000.6 50000.65 49999.8 50000.1 = 49999.95',
            '2024-01-12T00:00 . 49999.8 50000.0 49999.7 49999.9 / 50000.1 50000.3 50000.0 50000.2 = 50000.05',
            '2024-01-12T20:00 . 50002.123 50002.5 50002.0 50002.4 / 50002.444 50002.8 50002.321 50002.717 = 50002.56',
            '2024-01-12T21:00 . 50002.4 50003.1 50002.2 50003.0 / 50002.7 50003.4 50002.5 50003.3 = 50003.15',
            '2024-01-14T23:00 . 50004.0 50004.5 50003.8 50004.1 / 50004.3 50004.8 50004.1 50004.4 = 50004.25',
            '2024-01-15T00:00 . 50004.1 50004.6 50004.05 50004.55 / 50004.4 50004.9 50004.35 50004.85 = 50004.7']),
        ('winter', '30min', 'twelve'): ((11, 0, 12, 4, 1), [
            '2024-01-11T21:00 . 50000.1 50000.9 49999.9 50000.6 / 50000.4 50001.2 50000.2 50000.9 = 50000.75',
            '2024-01-11T21:30 . 50000.6 50000.7 50000.1 50000.3 / 50000.9 50001.0 50000.4 50000.6 = 50000.45',
            '2024-01-11T22:00 f*2 50000.3 / 50000.6 = 50000.45',
            '2024-01-11T23:00 . 50000.3 50000.35 49999.5 49999.8 / 50000.6 50000.65 49999.8 50000.1 = 49999.95',
            '2024-01-11T23:30 f 49999.8 / 50000.1 = 49999.95',
            '2024-01-12T00:00 . 49999.8 50000.0 49999.7 49999.9 / 50000.1 50000.3 50000.0 50000.2 = 50000.05',
            '2024-01-12T20:00 . 50002.123 50002.5 50002.0 50002.4 / 50002.444 50002.8 50002.321 50002.717 = 50002.56',
            '2024-01-12T20:30 f 50002.4 / 50002.717 = 50002.56',
            '2024-01-12T21:00 . 50002.4 50003.0 50002.2 50002.9 / 50002.7 50003.3 50002.5 50003.2 = 50003.05',
            '2024-01-12T21:30 . 50002.9 50003.1 50002.8 50003.0 / 50003.2 50003.4 50003.1 50003.3 = 50003.15',
            '2024-01-14T17:00 f*12 50003.05 / 50003.35 = 50003.2',
            '2024-01-14T23:00 . 50004.0 50004.5 50003.8 50004.2 / 50004.3 50004.8 50004.1 50004.5 = 50004.35',
            '2024-01-14T23:30 . 50004.2 50004.3 50004.0 50004.1 / 50004.5 50004.6 50004.3 50004.4 = 50004.25',
            '2024-01-15T00:00 . 50004.1 50004.6 50004.05 50004.55 / 50004.4 50004.9 50004.35 50004.85 = 50004.7']),
        ('winter', '30min', 'none'): ((11, 0, 0, 0, 1), [
            '2024-01-11T21:00 . 50000.1 50000.9 49999.9 50000.6 / 50000.4 50001.2 50000.2 50000.9 = 50000.75',
            '2024-01-11T21:30 . 50000.6 50000.7 50000.1 50000.3 / 50000.9 50001.0 50000.4 50000.6 = 50000.45',
            '2024-01-11T23:00 . 50000.3 50000.35 49999.5 49999.8 / 50000.6 50000.65 49999.8 50000.1 = 49999.95',
            '2024-01-12T00:00 . 49999.8 50000.0 49999.7 49999.9 / 50000.1 50000.3 50000.0 50000.2 = 50000.05',
            '2024-01-12T20:00 . 50002.123 50002.5 50002.0 50002.4 / 50002.444 50002.8 50002.321 50002.717 = 50002.56',
            '2024-01-12T21:00 . 50002.4 50003.0 50002.2 50002.9 / 50002.7 50003.3 50002.5 50003.2 = 50003.05',
            '2024-01-12T21:30 . 50002.9 50003.1 50002.8 50003.0 / 50003.2 50003.4 50003.1 50003.3 = 50003.15',
            '2024-01-14T23:00 . 50004.0 50004.5 50003.8 50004.2 / 50004.3 50004.8 50004.1 50004.5 = 50004.35',
            '2024-01-14T23:30 . 50004.2 50004.3 50004.0 50004.1 / 50004.5 50004.6 50004.3 50004.4 = 50004.25',
            '2024-01-15T00:00 . 50004.1 50004.6 50004.05 50004.55 / 50004.4 50004.9 50004.35 50004.85 = 50004.7']),
        ('summer', '1h', 'twelve'): ((5, 1, 5, 2, 0), [
            '2024-06-13T20:00 . 50010.0 50010.6 50009.8 50010.4 / 50010.3 50010.9 50010.1 50010.7 = 50010.55',
            '2024-06-13T21:00 f 50010.4 / 50010.7 = 50010.55',
            '2024-06-13T22:00 . 50010.4 50010.5 50009.9 50010.0 / 50010.7 50010.8 50010.2 50010.3 = 50010.15',
            '2024-06-14T20:00 . 50011.0 50011.6 50010.9 50011.5 / 50011.3 50011.9 50011.2 50011.8 = 50011.65',
            '2024-06-14T21:00 f 50011.5 / 50011.8 = 50011.65',
            '2024-06-16T17:00 f*5 50011.5 / 50011.8 = 50011.65',
            '2024-06-16T22:00 . 50012.0 50012.3 50011.9 50012.2 / 50012.3 50012.6 50012.2 50012.5 = 50012.35',
            '2024-06-16T23:00 f 50012.2 / 50012.5 = 50012.35',
            '2024-06-17T00:00 . 50012.2 50012.4 50012.1 50012.3 / 50012.5 50012.7 50012.4 50012.6 = 50012.45']),
        ('summer', '1h', 'none'): ((5, 0, 0, 0, 0), [
            '2024-06-13T20:00 . 50010.0 50010.6 50009.8 50010.4 / 50010.3 50010.9 50010.1 50010.7 = 50010.55',
            '2024-06-13T22:00 . 50010.4 50010.5 50009.9 50010.0 / 50010.7 50010.8 50010.2 50010.3 = 50010.15',
            '2024-06-14T20:00 . 50011.0 50011.6 50010.9 50011.5 / 50011.3 50011.9 50011.2 50011.8 = 50011.65',
            '2024-06-16T22:00 . 50012.0 50012.3 50011.9 50012.2 / 50012.3 50012.6 50012.2 50012.5 = 50012.35',
            '2024-06-17T00:00 . 50012.2 50012.4 50012.1 50012.3 / 50012.5 50012.7 50012.4 50012.6 = 50012.45']),
        ('summer', '30min', 'twelve'): ((6, 2, 10, 5, 0), [
            '2024-06-13T20:30 . 50010.0 50010.6 50009.8 50010.4 / 50010.3 50010.9 50010.1 50010.7 = 50010.55',
            '2024-06-13T21:00 f*2 50010.4 / 50010.7 = 50010.55',
            '2024-06-13T22:00 . 50010.4 50010.5 50009.9 50010.0 / 50010.7 50010.8 50010.2 50010.3 = 50010.15',
            '2024-06-14T20:00 . 50011.0 50011.2 50010.9 50011.1 / 50011.3 50011.5 50011.2 50011.4 = 50011.25',
            '2024-06-14T20:30 . 50011.1 50011.6 50011.0 50011.5 / 50011.4 50011.9 50011.3 50011.8 = 50011.65',
            '2024-06-14T21:00 f*2 50011.5 / 50011.8 = 50011.65',
            '2024-06-16T17:00 f*10 50011.5 / 50011.8 = 50011.65',
            '2024-06-16T22:00 . 50012.0 50012.3 50011.9 50012.2 / 50012.3 50012.6 50012.2 50012.5 = 50012.35',
            '2024-06-16T22:30 f*3 50012.2 / 50012.5 = 50012.35',
            '2024-06-17T00:00 . 50012.2 50012.4 50012.1 50012.3 / 50012.5 50012.7 50012.4 50012.6 = 50012.45']),
        ('summer', '30min', 'none'): ((6, 0, 0, 0, 0), [
            '2024-06-13T20:30 . 50010.0 50010.6 50009.8 50010.4 / 50010.3 50010.9 50010.1 50010.7 = 50010.55',
            '2024-06-13T22:00 . 50010.4 50010.5 50009.9 50010.0 / 50010.7 50010.8 50010.2 50010.3 = 50010.15',
            '2024-06-14T20:00 . 50011.0 50011.2 50010.9 50011.1 / 50011.3 50011.5 50011.2 50011.4 = 50011.25',
            '2024-06-14T20:30 . 50011.1 50011.6 50011.0 50011.5 / 50011.4 50011.9 50011.3 50011.8 = 50011.65',
            '2024-06-16T22:00 . 50012.0 50012.3 50011.9 50012.2 / 50012.3 50012.6 50012.2 50012.5 = 50012.35',
            '2024-06-17T00:00 . 50012.2 50012.4 50012.1 50012.3 / 50012.5 50012.7 50012.4 50012.6 = 50012.45']),
    }
    n = 0
    for (season, chart, fill), (counts, specs) in table.items():
        days, p, want_data = winter if season == 'winter' else summer
        m, data = join_days(days, p)
        got_data = (data['files'], data['oneSide'], data['crossed'], data['minutes'])
        if got_data != want_data:
            problem(f'check 1a {season} {chart} {fill}', f'data {got_data} / by hand {want_data}')
        B = make_bars(m, chart, fill, p)
        got_counts = (B.cut, B.fills['friday'], B.fills['sunday'], B.fills['weekday'], B.removed)
        if got_counts != counts:
            problem(f'check 1a {season} {chart} {fill}', f'counts {got_counts} / by hand {counts}')
        want = [b for s in specs for b in _bar(s, LEN[chart])]
        got = list(zip(B.t, B.flat, B.q, B.c))
        if len(got) != len(want):
            problem(f'check 1a {season} {chart} {fill}', f'{len(got)} bars / by hand {len(want)}')
        for i, (g, w) in enumerate(zip(got, want)):
            if g != w:
                problem(f'check 1a {season} {chart} {fill} bar {i}', 'differs from the hand table')
        n += 1
    return n


def hand_follow():
    """1b: minutes from T0 = Wednesday 2024-01-10 10:00 UTC (ask = bid + 0.3 unless given); kFrom the minute at T0"""
    T0 = ms_of('2024-01-10T10:00:00Z')
    end = T0 + 1000 * MIN

    def book(rows):
        m = Minutes()
        for at, bid, ask in rows:
            m.u.append(T0 + at * MIN)
            ask = ask or [round_chart(v + 0.3, 3) for v in bid]
            for k, v in zip(('bo', 'bh', 'bl', 'bc', 'ao', 'ah', 'al', 'ac'), bid + ask):
                m.cols[k].append(v)
        return Book(m.finish())
    base = [-1, [50000.0, 50000.1, 49999.9, 50000.0], None]
    cases = [
        # BUY in at 50000.300 (target 50001.300): at +1 the bid's low 49998.000 sets the mae (2.300) in the minute
        # whose high reaches the target exactly; the horizons read the +2 minute's bid close 50008.000
        ('the tp minute sets the mae', 'BUY', [base, [0, [50000.0, 50000.2, 49999.5, 50000.1], None],
                                               [1, [50000.1, 50001.3, 49998.0, 50000.5], None],
                                               [2, [50000.5, 50009.0, 50000.4, 50008.0], None]],
         dict(result='tp', T=T0 + 2 * MIN, pl=1.0, mae=2.3, minutes=2, ph=[7.7, 7.7, None])),
        # BUY through a minute opening at 50003.000, beyond the target: out at the target (pl 1)
        ('a minute opens beyond the target', 'BUY', [base, [0, [50000.0, 50000.5, 49999.9, 50000.4], None],
                                                     [1, [50003.0, 50003.5, 50002.8, 50003.2], None]],
         dict(result='tp', T=T0 + 2 * MIN, pl=1.0, mae=0.4, minutes=2, ph=[2.9, 2.9, None])),
        # SELL in at 50000.000 (target 49999.000): the ask's low comes to 49999.001 at most; open at the last ask close
        # 49999.500 (+0.5), the worst the ask's high 50001.500 (1.5)
        ('a SELL never reaching it', 'SELL', [base,
                                              [0, [50000.0, 50000.5, 49999.5, 50000.3], [50000.3, 50000.8, 50000.1, 50000.6]],
                                              [1, [50000.3, 50001.2, 49999.0, 50000.7], [50000.6, 50001.5, 49999.2, 50001.0]],
                                              [5, [50000.6, 50000.6, 49998.7, 49999.2], [50000.9, 50000.9, 49999.001, 49999.5]]],
         dict(result='open', T=T0 + 6 * MIN, pl=0.5, mae=1.5, minutes=6, ph=[0.5, 0.5, None])),
        # BUY with no minute until +120: at 60 the entry bar's own last minute (minus the spread, -0.3); the +239 minute
        # ends exactly at T0 + 240 (in: 50000.800, +0.5); the +240 minute opens beyond the target; 1440 is past END
        ('the horizons', 'BUY', [base, [120, [50000.5, 50000.6, 50000.4, 50000.55], None],
                                 [239, [50000.75, 50000.9, 50000.7, 50000.8], None],
                                 [240, [50009.0, 50009.0, 50009.0, 50009.0], None]],
         dict(result='tp', T=T0 + 241 * MIN, pl=1.0, mae=0.0, minutes=241, ph=[-0.3, 0.5, None])),
    ]
    for name, side, rows, want in cases:
        bk = book(rows)
        E = bk.m.p['ac'][0] if side == 'BUY' else bk.m.p['bc'][0]
        for how, got in (('index', follow(bk, side, E, T0, 1, end)), ('walk', follow_walk(bk.m, side, E, T0, 1, end))):
            if not same_follow(got, want):
                problem(f'check 1b {name} ({how})', 'differs from the hand values')
    # the index against plain scans on a longer column
    import random
    rnd = random.Random(77)
    a = array('q', (rnd.randrange(100000) for _ in range(9000)))
    mx, mn = Index(a, True), Index(a, False)
    for l in range(0, len(a), 7):
        for x in (99000, 99990, 99999, 100000):
            want = next((k for k in range(l, len(a)) if a[k] >= x), -1)
            if mx.first(l, x) != want:
                problem('check 1b index', f'first from {l}')
            want = next((k for k in range(l, len(a)) if a[k] <= 100000 - x), -1)
            if mn.first(l, 100000 - x) != want:
                problem('check 1b index', f'first (low) from {l}')
        r = min(len(a) - 1, l + rnd.randrange(9000))
        if mx.ext(l, r) != max(a[l:r + 1]) or mn.ext(l, r) != min(a[l:r + 1]):
            problem('check 1b index', f'range {l}..{r}')
    return len(cases)


def hand_planted():
    """1c: c_k = 50000 - 0.02 k^2 (k = 0..799), then c_799 + 0.02 (k - 799)^2 (k = 800..1199), to 2 decimals: by the
    Python's own MACD, one entry, a SELL at 928 (share0 1); mirrored (100000 - c), a BUY at 928"""
    c = [round_chart(50000 - 0.02 * k ** 2, 2) for k in range(800)]
    c += [round_chart(c[799] + 0.02 * (k - 799) ** 2, 2) for k in range(800, 1200)]
    mirror = [round_chart(100000 - v, 2) for v in c]
    for xs, want in ((c, [(928, 'SELL', 1.0)]), (mirror, [(928, 'BUY', 1.0)])):
        m9, t9, b9, m8, t8, b8 = zones_of(xs, 599, 1200)
        got = []
        for n in range(599, 1200):
            if at_top(m9[n], t9[n]) and not at_top(m8[n], t8[n]):
                got.append((n, 'SELL', m9[n] / t9[n]))
            elif at_bottom(m9[n], b9[n]) and not at_bottom(m8[n], b8[n]):
                got.append((n, 'BUY', m9[n] / b9[n]))
        if got != want:
            problem('check 1c', f'{want[0][1]}: {len(got)} entries, not the one by hand')
    return 2


def hand_reads():
    """1d: which closes of Friday 2024-01-12 and Sunday 2024-01-14 are mailed"""
    cases = [('30min', '2024-01-12T20:30:00Z', True), ('30min', '2024-01-12T21:00:00Z', False),
             ('30min', '2024-01-12T21:30:00Z', False), ('30min', '2024-01-14T21:30:00Z', False),
             ('30min', '2024-01-14T22:00:00Z', True), ('30min', '2024-01-14T22:30:00Z', True),
             ('1h', '2024-01-12T20:00:00Z', True), ('1h', '2024-01-12T21:00:00Z', False),
             ('1h', '2024-01-12T22:00:00Z', False), ('1h', '2024-01-14T21:00:00Z', False),
             ('1h', '2024-01-14T22:00:00Z', True), ('1h', '2024-01-14T23:00:00Z', True)]
    for chart, at, want in cases:
        if mailed(chart, ms_of(at)) != want:
            problem('check 1d', f'{chart} {at}')
    return len(cases)


# ---------------------------------------------------------------- main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--duka', required=True)
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument('--out')
    g.add_argument('--self', dest='self_out')
    a = ap.parse_args()
    p = period_env()
    print(f'check 1a (bars by hand): {hand_bars()} cases; 1b (the follow by hand, the index): {hand_follow()} cases; '
          f'1c (the planted signal): {hand_planted()} series; 1d (the reads): {hand_reads()} closes')
    m, data = join_days(read_files(a.duka, p), p)
    if m.n == 0:
        die('no minute kept')
    print(f"data: files {data['files']} (empty {data['emptyFiles']}), one side {data['oneSide']}, crossed "
          f"{data['crossed']}, minutes {data['minutes']}, short days {len(data['shortDays'])}")
    bk = Book(m)
    for fill in FILLS:
        fr = fill_run(bk, data, fill, p)
        walked = check_walk(bk, fr, fill, p)
        check_counts(fr, fill)
        print(f'{fill}: ' + '; '.join(
            f"{c} bars {fr['runs'][c]['B'].n} judged {fr['runs'][c]['S']['judged']} baseline bars "
            f"{len(fr['runs'][c]['S']['base'])}" for c in CHARTS) + f'; check 5 {walked} trades walked; check 6')
        if a.self_out:
            os.makedirs(os.path.join(a.self_out, fill), exist_ok=True)
            with open(os.path.join(a.self_out, fill, 'rows.csv'), 'w', encoding='utf-8', newline='') as f:
                f.write(fr['csv'])
            with open(os.path.join(a.self_out, fill, 'summary.json'), 'w', encoding='utf-8') as f:
                f.write(js_json(fr['summary']))
        else:
            compare_fill(fr, a.out, fill)
    if PROBLEMS:
        for line in PROBLEMS[:MAX_LINES]:
            print('DIFF ' + line)
        print(f'PYTHON DISAGREES: {len(PROBLEMS)} differences')
        sys.exit(1)
    print('PYTHON AGREES' if not a.self_out else 'PYTHON CHECKS PASSED (--self: nothing compared)')


if __name__ == '__main__':
    main()
