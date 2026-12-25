#!/usr/bin/env python3
"""Yahoo's daily bars for ma25dev.py, on GitHub's runner (the development container cannot reach Yahoo). Prints counts only.
usage: python3 -I ma25dev-fetch.py DIR_A DIR_B CODES DIR_F DIR_C TICKERS
 DIR_A  the 22 shares the app lists (all must come)
 DIR_B  CODES Tokyo codes from 1300 to 9999 drawn at random (seed 25), kept when Yahoo has one as a share (instrumentType EQUITY). No list of listed shares is used.
 DIR_F  the six currency pairs the app's mails watch, and gold (Yahoo's gold is the New York future, not the spot price the app shows)
 DIR_C  TICKERS strings of three letters drawn at random (seed 26), kept when Yahoo has one as a share on a US exchange (not over the counter)
A symbol is taken as "no share" only on a plain answer (HTTP 400 or 404, another kind of instrument, or a name without daily bars: counted by kind, since some of these may be companies
that are gone); any other answer is asked for again, and if it stays the run fails.
"""
import collections
import concurrent.futures as cf
import itertools
import json
import os
import random
import string
import sys
import threading
import time
import urllib.error
import urllib.request

LISTED = "NVDA INTC AAPL MSFT GOOGL AMZN META TSLA 7203.T 6758.T 9984.T 8306.T 6861.T 9983.T 8035.T 7974.T 9432.T 6501.T 7267.T 6920.T 4063.T 8058.T".split()
FX = "USDJPY=X EURJPY=X GBPJPY=X AUDJPY=X EURUSD=X AUDUSD=X GC=F".split()
US = {"NYQ": "New York", "NMS": "Nasdaq", "NGM": "Nasdaq", "NCM": "Nasdaq", "ASE": "American", "PCX": "Arca", "BTS": "Cboe"}
URL = "https://query1.finance.yahoo.com/v8/finance/chart/%s?period1=946684800&period2=1798156800&interval=1d&includePrePost=false"
seen, lock, stop, lost = collections.Counter(), threading.Lock(), threading.Event(), []


def read(sym, d, kinds=("EQUITY",), us=False):
    kind = "not asked"
    for attempt in range(4):
        if stop.is_set():
            break
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % sym, headers={"User-Agent": "Mozilla/5.0"}), timeout=40) as r:
                body = r.read()
            r = json.loads(body)["chart"]["result"][0]
            m = r["meta"]
            kind = str(m.get("instrumentType"))
            if m.get("dataGranularity") != "1d" or not r.get("timestamp"):
                kind = f"no daily bars ({kind})"
            if us and kind == "EQUITY" and m.get("exchangeName") not in US:
                kind = "a share elsewhere"
            time.sleep(0.4)
            break
        except urllib.error.HTTPError as e:
            e.close()
            if e.code in (400, 404):
                kind = f"HTTP {e.code}"
                time.sleep(0.4)
                break
            kind = f"no answer (HTTP {e.code})"
            if e.code == 429:
                with lock:
                    seen["HTTP 429, waited"] += 1
                    if seen["HTTP 429, waited"] > 30:
                        stop.set()
            time.sleep((20 if e.code == 429 else 5) * (attempt + 1))
        except Exception as e:  # a cut connection: again
            kind = f"no answer ({type(e).__name__})"
            time.sleep(3 * (attempt + 1))
    with lock:
        seen[kind] += 1
        if kind.startswith(("no answer", "not asked")):
            lost.append(sym)
    if kind in kinds:
        with open(os.path.join(d, sym + ".json"), "wb") as f:
            f.write(body)
        return True
    return False


def draw(name, symbols, d, us=False):
    seen.clear()
    with cf.ThreadPoolExecutor(4) as ex:
        got = sum(ex.map(lambda s: read(s, d, us=us), symbols))
    print(f"{name}: {got} shares; answers {dict(seen)}")
    if lost or stop.is_set():
        sys.exit(f"{len(lost)} symbols without an answer: stopped, so that none is taken for 'no share'")


a, b, n, x, c, k = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4], sys.argv[5], int(sys.argv[6])
for d in (a, b, x, c):
    os.makedirs(d, exist_ok=True)
if not all([read(s, a) for s in LISTED]):
    sys.exit(f"a listed share did not come: {dict(seen)}")
if not all([read(s, x, ("CURRENCY", "FUTURE")) for s in FX]):
    sys.exit(f"a currency pair or gold did not come: {dict(seen)}")
print("the listed shares, the pairs and gold:", dict(seen))
draw(f"{n} Tokyo codes at random", [f"{v}.T" for v in random.Random(25).sample(range(1300, 10000), n)], b)
draw(f"{k} US tickers of three letters at random", random.Random(26).sample(["".join(v) for v in itertools.product(string.ascii_uppercase, repeat=3)], k), c, us=True)
