#!/usr/bin/env python3
"""Yahoo's daily bars for ma25dev.py, on GitHub's runner (the development container cannot reach Yahoo). Prints counts only.
usage: python3 -I ma25dev-fetch.py DIR_A DIR_B CODES DIR_F
 DIR_A  the 22 shares the app lists (all must come)
 DIR_B  CODES Tokyo codes from 1300 to 9999 drawn at random (seed 25), kept when Yahoo has one as a share (instrumentType EQUITY). No list of listed shares is used.
 DIR_F  the app's currency pairs and gold (Yahoo's gold is the New York future, not the spot price the app shows)
"""
import collections
import concurrent.futures as cf
import json
import os
import random
import sys
import threading
import time
import urllib.error
import urllib.request

LISTED = "NVDA INTC AAPL MSFT GOOGL AMZN META TSLA 7203.T 6758.T 9984.T 8306.T 6861.T 9983.T 8035.T 7974.T 9432.T 6501.T 7267.T 6920.T 4063.T 8058.T".split()
FX = "USDJPY=X EURJPY=X GBPJPY=X AUDJPY=X EURUSD=X AUDUSD=X GC=F".split()
URL = "https://query1.finance.yahoo.com/v8/finance/chart/%s?period1=946684800&period2=1798156800&interval=1d&includePrePost=false"
seen, lock, stop = collections.Counter(), threading.Lock(), threading.Event()


def read(sym, d, any_kind=False):
    for attempt in range(4):
        if stop.is_set():
            return None
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % sym, headers={"User-Agent": "Mozilla/5.0"}), timeout=40) as r:
                body = r.read()
            j = json.loads(body)
            m = j["chart"]["result"][0]["meta"]
            kind = m.get("instrumentType") if m.get("dataGranularity") == "1d" and j["chart"]["result"][0].get("timestamp") else "no daily bars"
            time.sleep(0.4)
            break
        except urllib.error.HTTPError as e:
            kind = f"HTTP {e.code}"
            e.close()
            if e.code == 429:
                with lock:
                    seen["HTTP 429, waited"] += 1
                    if seen["HTTP 429, waited"] > 30:
                        stop.set()
                time.sleep(20 * (attempt + 1))
                continue
            time.sleep(0.4)
            break
        except Exception as e:  # a cut connection: again
            kind = type(e).__name__
            time.sleep(3 * (attempt + 1))
    with lock:
        seen[kind] += 1
    if kind == "EQUITY" or (any_kind and kind in ("CURRENCY", "FUTURE")):
        with open(os.path.join(d, sym + ".json"), "wb") as f:
            f.write(body)
        return True
    return False


a, b, n, x = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
for d in (a, b, x):
    os.makedirs(d, exist_ok=True)
if not all(read(s, a) for s in LISTED):
    sys.exit(f"a listed share did not come: {dict(seen)}")
if not all(read(s, x, True) for s in FX):
    sys.exit(f"a currency pair or gold did not come: {dict(seen)}")
print("the listed shares, the pairs and gold:", dict(seen))
seen.clear()
codes = [f"{c}.T" for c in random.Random(25).sample(range(1300, 10000), n)]
with cf.ThreadPoolExecutor(4) as ex:
    got = list(ex.map(lambda s: read(s, b), codes))
print(f"{n} Tokyo codes at random: {sum(1 for g in got if g)} shares; answers {dict(seen)}")
if stop.is_set():
    sys.exit("Yahoo refused too often: stopped")
