#!/usr/bin/env python3
"""Synthetic gold data for the local test bench of morning-check v21 (README.md v21.3): gen_gold.py's walk unchanged (the same random numbers in the same
order, so the same Twelve Data bars up to gen_gold.py's end, 2027-01-08, and the walk continued to Friday 2027-02-26), plus Twelve Data's Sunday 17:00 to 21:00
UTC bars (flat, at the Friday close; no minute is recorded for them), as production's stored row holds them (signal-alerts index.ts fadeStateMade and
_shared/macd-fade-touch.ts: Twelve Data returns a bar for every hour from Sunday 17:00 UTC, the hours before gold's open and its daily hour off included; seen on
US summer time's stored bars by the v55 work, not read on production here), and the recorded minutes of each hour from 2026-12-14 21:00 UTC on in bars.json for
the simulation. No minute is recorded in gold's daily hour off (17:00 to 18:00 New York: 22:00 UTC in winter, Sunday's 22:00 UTC bar included, gold opening at
23:00), as production records none while gold is shut (isPossiblyClosedFor): the walk is the same (the same random numbers drawn), its minutes of those hours are
just not written, and the Twelve Data bar of the hour stays. Made-up prices only.

usage: python3 -I gen_gold21.py SEED OUTDIR [--plant]
  --plant  the planted bars (PLANTS below, README.md v21.3): a recorded minute's high pushed 8% up ("hi") or its low 8% down ("lo"), or Twelve Data's bar's
           high ("twh") or low ("twl"), 8% or the percentage given as a third value (25% on gold's first bars after the switch: after a weekend's flat bars 8% up
           does not put the line at the top on every seed, the histogram staying above it), so that the line reaches an edge at a known minute or in one feed only (both sides, the order of the two, the last minute,
           Friday's last bar, gold's first bars after the switch on Sunday 2026-12-20: the 21:00 and 22:00 UTC Twelve Data bars, with no minute, and the 23:00
           bar, its first of trading; two bars of the switch day, 2026-12-21 11:00 and 12:00 UTC, README.md v21.11); applied after the walk, so every other price is the same as without it (a planted minute that was not recorded is recorded,
           a planted hour with no minute gets its minutes; no hi / lo plant in gold's hour off)
writes OUTDIR/gold.sql   (the row of public.live_chart_fallback (XAU/USD, '1h', read 2027-02-26 21:01 UTC) and the rows of public.gold_tick_bars)
       OUTDIR/bars.json  ({"XAU_USD": {pair, d, gold: true, bars: [[openMs, open, high, low, close]], minutes: {openMs: [[k, open, high, low, close]]}}})
"""
import datetime as dt
import json
import random
import sys

seed = int(sys.argv[1])
out = sys.argv[2]
rnd = random.Random(seed * 7919)
UTC = dt.timezone.utc
H0 = dt.datetime(2026, 9, 20, 22, tzinfo=UTC)
H1 = dt.datetime(2027, 2, 26, 21, tzinfo=UTC)
MIN_FROM = int(dt.datetime(2026, 12, 14, 21, tzinfo=UTC).timestamp() * 1000)


PLANT = "--plant" in sys.argv[3:]
# the bar's open UTC -> [(what, minute)]
PLANTS = {
    "2026-12-20 21:00": [("twh", 0, 25)],  # the first bar after the switch, a flat Sunday bar before gold's open: Twelve Data's bar alone on the top (caught up at
                                           # 22:01 to 22:30: a mail required; the catch-up's bound for v55's first minute on a slipped release, E2)
    "2026-12-20 22:00": [("twh", 0, 25), ("twl", 0, 25)],  # Sunday 22:00 (gold still shut, no minute): Twelve Data's bar on both sides (no mail required: both)
    "2026-12-20 23:00": [("hi", 3, 25), ("lo", 10, 25)],  # gold's first bar of trading, the first judged while it forms: S at minute 3, S' at minute 10 (a state at minute 1:
                                                  # S mailed alone; a state made at minute 11 or later sees both at once: both; E5)
    "2026-12-27 22:00": [("twl", 0)],  # the next Sunday 22:00 bar: Twelve Data's bar alone at the bottom (caught up at 23:01 to 23:30)
    "2026-12-25 20:00": [("hi", 5)],  # Friday's last bar: a touch while it forms (on Saturday the stored row lacks the bar: the phantom)
    "2027-01-08 20:00": [("lo", 5)],  # another Friday's last bar, the bottom
    "2026-12-22 03:00": [("hi", 3), ("lo", 10)],  # both sides, the top first by 7 minutes (mailed while it forms)
    "2026-12-22 05:00": [("hi", 20), ("lo", 21)],  # both sides a minute apart (one read can see both)
    "2026-12-22 07:00": [("hi", 59)],  # the last minute only
    "2026-12-22 09:00": [("lo", 58)],  # the minute before the last (seen at the last read)
    "2026-12-23 03:00": [("twh", 0), ("twl", 0)],  # Twelve Data's bar alone on both sides (the catch-up: no mail)
    "2026-12-23 05:00": [("twh", 0)],  # Twelve Data's bar alone on the top (the catch-up mails)
    "2027-01-01 20:00": [("twl", 0)],  # Friday's last bar, Twelve Data's bar alone (no catch-up)
    "2026-12-21 11:00": [("twh", 0)],  # the switch day (README.md v21.11: v55 first answered 2026-12-21 12:09 UTC): Twelve Data's bar alone on the top, caught
                                       # up by v55 from 12:09 to 12:30 (the hour v54 judged on its 30-minute bars too: judged twice, on two charts)
    "2026-12-21 12:00": [("hi", 20)],  # the bar running at v55's first answer: a top touch at minute 20, judged while it forms from GOLD_STATE_FIRST 12:09
}


def gold_break(t):
    # gold's daily hour off: 17:00 to 18:00 New York (market-hours.ts isGoldBreak; US winter time all through the bench's data: 22:00 UTC)
    try:
        import zoneinfo
        return t.astimezone(zoneinfo.ZoneInfo("America/New_York")).hour == 17
    except Exception:
        return t.hour == 22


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
vol = 0.0009 * px
drift = 0.0
spell = 0
bars = []
minutes = {}
tick_rows = []
t = H0
while t < H1:
    ms = int(t.timestamp() * 1000)
    if is_open(t):
        if spell <= 0:
            spell = rnd.randint(8, 40)
            drift = rnd.choice([-0.55, -0.3, 0.0, 0.0, 0.3, 0.55]) * vol
        spell -= 1
        o = px
        p = float(o)
        mins = []
        for m in range(60):
            mo = p
            hi = lo = p
            for _ in range(3):
                p += rnd.gauss(drift / 180, vol / 180 ** 0.5)
                hi = max(hi, p)
                lo = min(lo, p)
            mins.append((m, mo, hi, lo, p))
        c = round(p)
        hi = max(max(x[2] for x in mins), o, c)
        lo = min(min(x[3] for x in mins), o, c)
        th = round(hi) + rnd.randint(-6, 6)
        tl = round(lo) + rnd.randint(-6, 6)
        if rnd.random() < 0.12:
            th += rnd.randint(30, 160)
        if rnd.random() < 0.12:
            tl -= rnd.randint(30, 160)
        if rnd.random() < 0.12:
            k = max(range(60), key=lambda i: mins[i][2])
            mins[k] = (mins[k][0], mins[k][1], mins[k][2] + rnd.randint(30, 160), mins[k][3], mins[k][4])
        if rnd.random() < 0.12:
            k = min(range(60), key=lambda i: mins[i][3])
            mins[k] = (mins[k][0], mins[k][1], mins[k][2], mins[k][3] - rnd.randint(30, 160), mins[k][4])
        th = max(th, o, c)
        tl = min(tl, o, c)
        plants = PLANTS.get(t.strftime("%Y-%m-%d %H:%M"), []) if PLANT else []
        for what, k, *pct in plants:
            x = round((pct[0] if pct else 8) / 100 * px)
            if what == "twh":
                th += x
            elif what == "twl":
                tl -= x
            elif what == "hi":
                mins[k] = (mins[k][0], mins[k][1], mins[k][2] + x, mins[k][3], mins[k][4])
            else:
                mins[k] = (mins[k][0], mins[k][1], mins[k][2], mins[k][3] - x, mins[k][4])
        bars.append([ms, o / 100, th / 100, tl / 100, c / 100])
        kept = [x for x in mins if rnd.random() > 0.03]
        recorded = kept and rnd.random() > 0.02
        if any(w[0] in ("hi", "lo") for w in plants):
            kept = [x for x in mins if x in kept or any(x[0] == w[1] for w in plants) or not recorded]
            recorded = True
        if recorded and gold_break(t):
            # gold is shut: production records no minute (the random numbers above are drawn all the same)
            assert not any(w[0] in ("hi", "lo") for w in plants), t
            recorded = False
        if recorded:
            rec = []
            for m, mo, xh, xl, xc in kept:
                mt = (t + dt.timedelta(minutes=m)).strftime("%Y-%m-%dT%H:%M:00Z")
                v = [round(mo * 10) / 1000, round(xh * 10) / 1000, round(xl * 10) / 1000, round(xc * 10) / 1000]
                tick_rows.append(f"('{mt}', {v[0]}, {v[1]}, {v[2]}, {v[3]}, '{mt}', '{mt}', 3, 'swissquote')")
                rec.append([m] + v)
            if ms >= MIN_FROM:
                minutes[str(ms)] = rec
        px = c
    elif t.weekday() == 6 and 17 <= t.hour <= 21:
        # Twelve Data's Sunday bars before the open: flat at the Friday close (no recorded minute); a planted Twelve Data high / low (twh / twl) on them
        th = tl = px
        for what, k, *pct in (PLANTS.get(t.strftime("%Y-%m-%d %H:%M"), []) if PLANT else []):
            assert what in ("twh", "twl"), (t, what)
            if what == "twh":
                th += round((pct[0] if pct else 8) / 100 * px)
            else:
                tl -= round((pct[0] if pct else 8) / 100 * px)
        bars.append([ms, px / 100, th / 100, tl / 100, px / 100])
    t += dt.timedelta(hours=1)

row = [{"datetime": dt.datetime.fromtimestamp(b[0] / 1000, UTC).strftime("%Y-%m-%d %H:%M:%S"), "open": b[1], "high": b[2], "low": b[3], "close": b[4]} for b in bars]
with open(f"{out}/gold.sql", "w", encoding="utf-8") as f:
    f.write("insert into public.live_chart_fallback (pair, interval, bars, source, fetched_at) values ('XAU/USD', '1h', '" + json.dumps(row, separators=(",", ":")) + "'::jsonb, 'twelvedata', '" + (H1 + dt.timedelta(minutes=1)).strftime("%Y-%m-%dT%H:%M:%SZ") + "');\n")
    for i in range(0, len(tick_rows), 2000):
        f.write("insert into public.gold_tick_bars (minute, open, high, low, close, first_at, last_at, samples, source) values\n" + ",\n".join(tick_rows[i:i + 2000]) + ";\n")
with open(f"{out}/bars.json", "w", encoding="utf-8") as f:
    json.dump({"XAU_USD": {"pair": "XAU/USD", "d": 2, "gold": True, "bars": bars, "minutes": minutes}}, f)
print("gold bars", len(bars), "hours with minutes (written)", len(minutes), "minute rows", len(tick_rows))
