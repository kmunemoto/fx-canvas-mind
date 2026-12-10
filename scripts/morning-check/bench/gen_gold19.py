#!/usr/bin/env python3
"""Synthetic gold data for the local test bench of morning-check v19 (README.md v19): gold's stored 15-minute row (Twelve Data's bars), as gen_gold12.py writes it
(the same walk, the same hours, the same output files), but from an earlier first bar, so that the bench holds 59 GMO day keys with the switch of v52
(G15_LIVE, 2026-12-10 09:30 UTC) inside them (gen_gold12.py starts on 2026-11-01 22:00 UTC, which leaves 52 keys; it stays as it is).

usage: python3 -I gen_gold19.py SEED OUTDIR [FIRST]
  FIRST  the first bar's day (a Sunday, the bar opened 22:00 UTC), default 2026-10-18: keys 20261019 to 20261231; check12.py --from 20261024 then reads 59 keys
writes OUTDIR/gold.sql   (the row of public.live_chart_fallback, pair XAU/USD, interval '15min', read a minute after the period's end)
       OUTDIR/bars.json  ({"XAU_USD": {pair, d, gold: true, bars: [[openMs, open, high, low, close]]}})
The hours are gen_gold12.py's: Sunday 22:00 to Friday 21:00 UTC (the Friday 20:45 bar is the last, and it closes at 21:00, in the weekend window).
"""
import datetime as dt
import json
import random
import sys

seed = int(sys.argv[1])
out = sys.argv[2]
first = dt.date.fromisoformat(sys.argv[3]) if len(sys.argv) > 3 else dt.date(2026, 10, 18)
if first.weekday() != 6:
    sys.exit(f"gen_gold19: FIRST {first} is not a Sunday")
M = 15
rnd = random.Random(seed * 7919 + M + 19)
UTC = dt.timezone.utc
STEP = dt.timedelta(minutes=M)
H0 = dt.datetime(first.year, first.month, first.day, 22, tzinfo=UTC)
H1 = dt.datetime(2026, 12, 31, 21, tzinfo=UTC)


def is_open(t):
    wd, h = t.weekday(), t.hour
    if wd == 5:
        return False
    if wd == 6:
        return h >= 22
    if wd == 4:
        return h < 21
    return True


px = 398000  # cents
vol = 0.00045 * px
drift = 0.0
spell = 0
bars = []
t = H0
while t < H1:
    if is_open(t):
        if spell <= 0:
            spell = rnd.randint(30, 160)
            drift = rnd.choice([-0.3, -0.16, 0.0, 0.0, 0.16, 0.3]) * vol
        spell -= 1
        o = px
        p = float(o)
        hi = lo = p
        for _ in range(M):
            p += rnd.gauss(drift / M, vol / M ** 0.5)
            hi = max(hi, p)
            lo = min(lo, p)
        c = round(p)
        th = max(round(hi) + rnd.randint(-6, 6), o, c)
        tl = min(round(lo) + rnd.randint(-6, 6), o, c)
        ms = int(t.timestamp() * 1000)
        bars.append([ms, o / 100, th / 100, tl / 100, c / 100])
        px = c
    t += STEP

row = [{"datetime": dt.datetime.fromtimestamp(b[0] / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S"), "open": b[1], "high": b[2], "low": b[3], "close": b[4]} for b in bars]
with open(f"{out}/gold.sql", "w", encoding="utf-8") as f:
    f.write("insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '15min', '" + json.dumps(row, separators=(",", ":")) + "'::jsonb, 'twelvedata', '" + (H1 + dt.timedelta(minutes=1)).strftime("%Y-%m-%dT%H:%M:%SZ") + "');\n")
with open(f"{out}/bars.json", "w", encoding="utf-8") as f:
    json.dump({"XAU_USD": {"pair": "XAU/USD", "d": 2, "gold": True, "bars": bars}}, f)
print("gold bars", len(bars), "from", bars[0][0], "to", bars[-1][0])
