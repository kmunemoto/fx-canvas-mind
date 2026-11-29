#!/usr/bin/env python3
"""Synthetic GMO 5-minute day files (BID and ASK) for the five pairs, for the local test bench of morning-check v13 (README.md v13.4). Made-up prices only.

usage: python3 -I gen13.py SEED OUTDIR
writes OUTDIR/files.tsv  (symbol, price_type, interval, date_key, body json: the rows of public.gmo_kline_files, interval '5min')
       OUTDIR/meta.json  (the span, and per symbol its pair, decimals and the bars' count: for the Deno side and check13.py)
gen12.py (v12's 15-minute generator) on 5-minute bars: the same walk with trending spells (so that the MACD line goes to the pane's edges often), the same spreads (the ask is
the bid plus 2 to 5 ticks, field by field, so the mids carry half ticks), the same winter hours (Sunday 22:00 to Friday 22:00 UTC) and the same day keys (a bar opened at t
belongs to the GMO day of t + 3 h: key K holds K-1 21:00 .. K 20:55, 288 bars; a Monday key from Sunday 22:00, 276; a Saturday key the Friday 21:00 .. 21:55 bars, 12: the bench's model of winter hours, not read
from production; README v7 saw production's Saturday keys stored with 0 bars on 2026-10-26).
The span, 2026-11-15 22:00 to 2026-12-18 22:00 UTC, holds the go-live of v43 (live_ms 1795986000000 = 2026-11-29 21:00 UTC, GMO day 20261130) with two weeks before it and
three weeks after.
"""
import datetime as dt
import json
import random
import sys

seed = int(sys.argv[1])
out = sys.argv[2]
rnd = random.Random(seed * 104729 + 13)
UTC = dt.timezone.utc
STEP = dt.timedelta(minutes=5)
H0 = dt.datetime(2026, 11, 15, 22, tzinfo=UTC)
H1 = dt.datetime(2026, 12, 18, 22, tzinfo=UTC)
SYMS = [("USD_JPY", "USD/JPY", 3, 158.6), ("EUR_JPY", "EUR/JPY", 3, 177.1), ("AUD_JPY", "AUD/JPY", 3, 109.2), ("EUR_USD", "EUR/USD", 5, 1.1086), ("AUD_USD", "AUD/USD", 5, 0.6840)]


def is_open(t):
    # winter hours: Sunday 22:00 UTC to Friday 22:00 UTC
    wd, h = t.weekday(), t.hour  # Monday = 0
    if wd == 5:
        return False
    if wd == 6:
        return h >= 22
    if wd == 4:
        return h < 22
    return True


def key_of(t):
    return (t + dt.timedelta(hours=3)).strftime("%Y%m%d")


files = {}
meta = {"from": int(H0.timestamp() * 1000), "to": int(H1.timestamp() * 1000), "symbols": {}}
for sym, pair, d, base in SYMS:
    tick = 10 ** -d
    px = round(base / tick)  # in ticks (bid)
    vol = 0.0003 / 3 ** 0.5 * base / tick  # ticks of one 5-minute bar's standard deviation (gen12.py's 15-minute one over the root of 3)
    drift = 0.0
    spell = 0
    n = 0
    t = H0
    while t < H1:
        if is_open(t):
            if spell <= 0:
                spell = rnd.randint(60, 400)
                drift = rnd.choice([-0.3, -0.16, 0.0, 0.0, 0.16, 0.3]) * vol
            spell -= 1
            o = px
            hi = lo = o
            p = o
            for _ in range(3):
                p += rnd.gauss(drift / 3, vol / 3 ** 0.5)
                hi = max(hi, p)
                lo = min(lo, p)
            c = round(p)
            bo, bh, bl, bc = o, max(round(hi), o, c), min(round(lo), o, c), c
            so, sh, sl, sc = (rnd.randint(2, 5) for _ in range(4))
            ao, ah, al, ac = bo + so, bh + sh, bl + sl, bc + sc
            ah = max(ah, ao, ac)
            al = min(al, ao, ac)
            f = lambda v: f"{v * tick:.{d}f}"
            ms = str(int(t.timestamp() * 1000))
            k = key_of(t)
            files.setdefault((sym, "BID", k), []).append({"openTime": ms, "open": f(bo), "high": f(bh), "low": f(bl), "close": f(bc)})
            files.setdefault((sym, "ASK", k), []).append({"openTime": ms, "open": f(ao), "high": f(ah), "low": f(al), "close": f(ac)})
            n += 1
            px = c
        t += STEP
    meta["symbols"][sym] = {"pair": pair, "d": d, "bars": n}

with open(f"{out}/files.tsv", "w", encoding="utf-8") as fo:
    for (sym, side, k), data in sorted(files.items()):
        day = dt.datetime.strptime(k, "%Y%m%d")
        body = {"status": 0, "data": data, "responsetime": day.strftime("%Y-%m-%dT21:00:0") + f"{rnd.randint(1, 4)}.{rnd.randint(100, 999)}Z"}
        fo.write("\t".join([sym, side, "5min", k, json.dumps(body, separators=(",", ":"))]) + "\n")
with open(f"{out}/meta.json", "w", encoding="utf-8") as fo:
    json.dump(meta, fo)
print("files", len(files), "bars per symbol", {s: v["bars"] for s, v in meta["symbols"].items()})
