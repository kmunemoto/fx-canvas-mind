#!/usr/bin/env python3
"""Synthetic GMO 1-hour day files (BID and ASK) for the five pairs, made of minutes, for the local test bench of morning-check v21 (README.md v21.3).

usage: python3 -I gen21.py SEED OUTDIR [--plant]
  --plant  the planted bars (PLANTS below, README.md v21.3): a minute's BID and ASK high pushed 8% up ("hi") or its low 8% down ("lo"), so that the line
           reaches the pane's top or bottom at a known minute (the week's first bar after the switch, Sunday 2026-12-20 22:00 UTC, its bar before on Friday;
           both sides in one bar, the bar's last minute, Friday's last bar; two bars of the switch day after v55's first answer, README.md v21.11); or the last
           minute's high and close ("chi") or low and close ("clo") moved 8%, so that the bar CLOSES at the edge (v54's close rule has an entry on it: the switch
           day's boundary, the pairs' last bar v54 read, 2026-12-21 11:00 UTC, and the first bar v55 judged, 12:00 UTC, README.md v21.12; the next bar opens
           where the walk was, so a close moved is a one-bar spike); applied after the walk, so every other price is the same as without it
writes OUTDIR/files.tsv  (symbol, price_type, interval, date_key, body json: the rows of public.gmo_kline_files, as gen.py writes them)
       OUTDIR/bars.json  ({symbol: {pair, d, bars: [[openMs, bid o,h,l,c, ask o,h,l,c] as strings], minutes: {openMs: [[k, bid o,h,l,c, ask o,h,l,c] in ticks]}}})
The walk is gen.py's kind (trending spells, so that the MACD line goes to the pane's edges often), but each hour is made of 60 minutes of BID prices (three
steps a minute) and each minute's ASK is its BID plus a spread of 2 to 5 ticks, field by field; the hour's BID and ASK bars are the minutes' (open of the first,
highest high, lowest low, close of the last). The minutes are written for the hours from 2026-12-14 21:00 UTC on (signal-alerts v55 judges a pair's forming
1-hour bar every minute from the switch, 2026-12-20 21:00 UTC: the pairs' first bar opens Sunday 22:00 UTC); the data run to Friday 2027-02-26 (ten weeks of the
touch rule). Made-up prices only.
"""
import datetime as dt
import json
import random
import sys

seed = int(sys.argv[1])
out = sys.argv[2]
rnd = random.Random(seed * 104729 + 21)
UTC = dt.timezone.utc
H0 = dt.datetime(2026, 9, 20, 21, tzinfo=UTC)
H1 = dt.datetime(2027, 2, 26, 22, tzinfo=UTC)
MIN_FROM = int(dt.datetime(2026, 12, 14, 21, tzinfo=UTC).timestamp() * 1000)
PLANT = "--plant" in sys.argv[3:]
# (symbol, the bar's open UTC) -> [(what, minute)]
PLANTS = {
    ("USD_JPY", "2026-12-20 22:00"): [("hi", 15)],  # the week's first bar after the switch (the bar before it on Friday): a top touch at minute 15
    ("EUR_JPY", "2026-12-20 22:00"): [("hi", 15)],  # the same on two more pairs (a touch is blocked when the bar before closed at that edge); on a release that
    ("AUD_USD", "2026-12-20 22:00"): [("lo", 20)],  # slipped past the switch these give the bounds of v55's first minute (E1, E2)
    ("USD_JPY", "2026-12-22 03:00"): [("hi", 10), ("lo", 12)],  # both sides, the top first (mailed while it forms)
    ("USD_JPY", "2026-12-22 05:00"): [("hi", 30), ("lo", 30)],  # both sides in one minute (no mail)
    ("EUR_JPY", "2026-12-25 20:00"): [("hi", 59)],  # Friday's last bar: a touch in its last minute only (no catch-up)
    ("AUD_USD", "2026-12-23 10:00"): [("hi", 59)],  # a touch in the last minute only (the catch-up)
    ("EUR_USD", "2026-12-25 20:00"): [("lo", 40)],  # Friday's last bar: a touch while it forms
    ("EUR_USD", "2026-12-21 13:00"): [("hi", 20)],  # the switch day (README.md v21.11: v55 first answered 2026-12-21 12:09 UTC, v54 before it): a top touch
    ("AUD_JPY", "2026-12-21 16:00"): [("lo", 25)],  # while it forms after v55 began, and the same at the bottom (v55's rows on that day, the cross counts)
    # README.md v21.12, the switch day's boundary (v54's last pairs bar opened 11:00 UTC, read at 12:00, 12:03, 12:05; v55's first opened 12:00): EUR/USD's 11:00
    # bar closes at the top (v54's close rule SELL, kept: written before 12:09; before_v55 for v55; EUR/USD's 13:00 plant above still reaches the top, the
    # spike's line having fallen back by then, and its other plant is at the bottom; AUD/JPY was tried first and is blocked on seed 1, whose 10:00 bar closed
    # at the top) and EUR/JPY's 12:00 bar closes at the bottom (v54's BUY would come at 13:00, after v54 stopped: `missing` by design in pairs1h-v18; v55's
    # touch in the last minute or its catch-up; EUR/JPY's other plants are at the top)
    ("EUR_USD", "2026-12-21 11:00"): [("chi", 59)],
    ("EUR_JPY", "2026-12-21 12:00"): [("clo", 59)],
}
SYMS = [("USD_JPY", "USD/JPY", 3, 158.6), ("EUR_JPY", "EUR/JPY", 3, 177.1), ("AUD_JPY", "AUD/JPY", 3, 109.2), ("EUR_USD", "EUR/USD", 5, 1.1086), ("AUD_USD", "AUD/USD", 5, 0.6840)]


def is_open(t):
    # winter hours: Sunday 22:00 UTC to Friday 22:00 UTC (as gen.py: GMO's files hold the Friday 21:00 bar)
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
bars_out = {}
for sym, pair, d, base in SYMS:
    tick = 10 ** -d
    px = round(base / tick)  # in ticks (bid)
    vol = 0.0006 * base / tick  # ticks of one hour's standard deviation
    drift = 0.0
    spell = 0
    rows = []
    minutes = {}
    t = H0
    while t < H1:
        if is_open(t):
            if spell <= 0:
                spell = rnd.randint(8, 40)
                drift = rnd.choice([-0.55, -0.3, 0.0, 0.0, 0.3, 0.55]) * vol
            spell -= 1
            p = float(px)
            mins = []
            for k in range(60):
                mo = round(p)
                hi = lo = p
                for _ in range(3):
                    p += rnd.gauss(drift / 180, vol / 180 ** 0.5)
                    hi = max(hi, p)
                    lo = min(lo, p)
                mc = round(p)
                bo, bh, bl, bc = mo, max(round(hi), mo, mc), min(round(lo), mo, mc), mc
                so, sh, sl, sc = (rnd.randint(2, 5) for _ in range(4))
                ao, ah, al, ac = bo + so, bh + sh, bl + sl, bc + sc
                ah = max(ah, ao, ac)
                al = min(al, ao, ac)
                mins.append([k, bo, bh, bl, bc, ao, ah, al, ac])
            walk_close = mins[-1][4]  # the walk goes on from here, whatever the plants do to the bar (a close moved is a one-bar spike)
            for what, k in PLANTS.get((sym, t.strftime("%Y-%m-%d %H:%M")), []) if PLANT else []:
                x = round(0.08 * px)
                m = mins[k]
                if what in ("hi", "chi"):
                    m[2] += x
                    m[6] += x
                    if what == "chi":
                        m[4], m[8] = m[2], m[6]
                else:
                    m[3] -= x
                    m[7] -= x
                    if what == "clo":
                        m[4], m[8] = m[3], m[7]
            bo, bh, bl, bc = mins[0][1], max(m[2] for m in mins), min(m[3] for m in mins), mins[-1][4]
            ao, ah, al, ac = mins[0][5], max(m[6] for m in mins), min(m[7] for m in mins), mins[-1][8]
            f = lambda v: f"{v * tick:.{d}f}"
            ms = int(t.timestamp() * 1000)
            rows.append((ms, f(bo), f(bh), f(bl), f(bc), f(ao), f(ah), f(al), f(ac)))
            if ms >= MIN_FROM:
                minutes[str(ms)] = mins
            px = walk_close
        t += dt.timedelta(hours=1)
    bars_out[sym] = {"pair": pair, "d": d, "bars": rows, "minutes": minutes}
    for r in rows:
        k = key_of(dt.datetime.fromtimestamp(r[0] / 1000, UTC))
        files.setdefault((sym, "BID", k), []).append({"openTime": str(r[0]), "open": r[1], "high": r[2], "low": r[3], "close": r[4]})
        files.setdefault((sym, "ASK", k), []).append({"openTime": str(r[0]), "open": r[5], "high": r[6], "low": r[7], "close": r[8]})

with open(f"{out}/files.tsv", "w", encoding="utf-8") as f:
    for (sym, side, k), data in sorted(files.items()):
        day = dt.datetime.strptime(k, "%Y%m%d")
        body = {"status": 0, "data": data, "responsetime": day.strftime("%Y-%m-%dT21:00:0") + f"{rnd.randint(1, 4)}.{rnd.randint(100, 999)}Z"}
        f.write("\t".join([sym, side, "1hour", k, json.dumps(body, separators=(",", ":"))]) + "\n")
with open(f"{out}/bars.json", "w", encoding="utf-8") as f:
    json.dump(bars_out, f)
print("files", len(files), "bars per symbol", {s: len(v["bars"]) for s, v in bars_out.items()}, "hours with minutes", {s: len(v["minutes"]) for s, v in bars_out.items()})
