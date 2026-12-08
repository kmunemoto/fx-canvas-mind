# The app's automatic trend lines ① ② ④ broken on the 1-hour chart: does a break win? (FX, gold, shares)

Status: a study rule, written 2026-12-08 on branch `claude/app-confirmation-jvmk03` (cf73713) before its code
(research/triangle.ts, research/triangle-check.py, .github/workflows/triangle.yml), and revised the same day after a
review, still before its code. No number of this study had been seen when it was written or revised. Nothing here
changes the chart or an email. The lines are drawn on the chart only (src/lib/trendGuide.ts: "no signal, alert or
record is judged on it, and none of it has been measured on past data").

**The rules were made on charts from November 2026, inside half 2.** The owner's lesson on an AUD/USD 1-hour chart was
on 2026-11-04 (trendGuide.ts's header); the lines were first drawn on the app's chart on 2026-11-05 (#261) and the
provisional line on 2026-12-02 (#303); the owner has seen the lines on the charts since. So half 2 is not wholly
unseen. The call is also printed with the weeks from `RULES_SEEN` (2026-10-26) on left out ("Out of sample").

## Why

The owner asked whether a break of the app's automatic trend lines wins, the "triangle" of ① and ④. On an up move ① is
the rising line from the lowest low, and ④ is the highest high with the falling line from it (dotted, provisional,
until the swing it goes through is confirmed); on a down move the same, mirrored; ② is the steeper line of the last
leg. The chart marks the first close through a line: 「①を上抜け」, 「②を上抜け」, 「④の線を上抜け」 / 「④の線を下抜け」,
「④の仮の線を上抜け」 / 「④の仮の線を下抜け」 (and the other ways round). The owner approved the plan this file makes exact
(「その案で続けて」). The plan fixed: the instruments and the 1-hour bars; the signal (a line broken at the newest closed
bar, on the bars the chart draws, with no look-ahead); flow and fade both; the triangle subset and "any line"; the entry
at the bar's close; two exits, (A) take profit and stop at ATR(14) × 1 against random entries and (B) the owner's way;
halves by time with one variant chosen on the first and confirmed or not on the second; four checks. Choices this file
had to make beyond the plan are listed at the end ("Choices this rule makes").

## How it is measured (CLAUDE.md)

- **Two measures.** (A) a take profit and a stop at the same distance, ATR(14) × 1, results in R (a win +1, a loss
  −1, a trade still open at its unrealized R at the last bar). (B) the owner's way (CLAUDE.md, docs §8.102): a take
  profit (FX 10 pips, gold $10, shares 0.1 / 0.25 / 0.5 / 1 percent), **no stop**, funds unlimited, every signal taken,
  followed to the last bar loaded. Every text that shows (B) says "take profit, no stop".
- **(B)'s win share says little by itself.** With no stop and the trades held to the last bar, the share reaching the
  target is high for any entry (research/macdfade15-spec.md: about 98% for the fade, for its other side and for no
  signal at all, on GMO's prices and on driftless walks). It is never shown alone. Next to it go the mean P/L a trade
  (open trades at their unrealized P/L), the number of open trades and their unrealized P/L (sum and worst), the
  largest move against a trade on the way (`mae`), the holding time, the orders not filled (none: every entry is at a
  bar's close, not a limit order) and the same holding with no signal (the baseline below). Read is the gap between a
  set and the baseline, not the share.
- **The baseline matches the set's sides.** With no stop, a side's (B) P/L is set mostly by the instrument's net move
  over the period, through the trades still open at the last bar. A set that is mostly BUYs (or SELLs) would show the
  trend as a gap against a baseline of half BUYs and half SELLs; the driftless walks have no trend and cannot show it.
  So every gap is taken against the baseline weighted by the set's own BUY and SELL counts ("The baselines").
- **The mean a trade apart** (as research/macdfade15-spec.md): a (B) tp trade's P/L is the target exactly, so the mean
  a trade is set mostly by the open trades' P/L at the last bar; the print gives the open trades' mean (`openPlMean`)
  next to the mean of all.
- **END a week earlier** (as research/macdfade15-spec.md): the workflow runs the study again with `END` 2026-11-28 (the
  same files; the Python run on it too) and prints (B)'s mean a trade, open count and open sum for both `END`s side by
  side: the open trades valued a week earlier and that week's entries left out.
- **Costs not counted, but shown in size.** (B) holds trades for months: a yen cross's swap, gold's financing and a
  short share's dividends are not counted (GMO's swap rates were not read). Every (B) line prints the trade-days held
  (BUY and SELL apart), so their size can be judged.
- **(A)'s win share.** With the stop as far as the target, on a market with no drift a little under half the trades
  should reach the target first (the spread is paid). That is reasoning, not measured; the driftless walks show the
  number. Read is the mean R against random entries (three kinds, "Random entries") and against the side-matched
  baseline. The spread in R (`aCost`) depends on the hour and on the ATR, and break bars may differ from other bars in
  both: the hour-matched draws and the paired gap (flow against fade on the same bars) are there for that.
- **The entry at the close.** Every trade is entered at its bar's close, also when the market then shuts (a week's last
  bar, a share's last bar of a session or before a break, gold's last bar before its daily break): such entries are
  labelled `shut`. The print shows each set also without its `shut` trades, and with the entry at the next bar's open
  (one sensitivity of the delay before an order).
- **A result near 100% is first suspected of look-ahead** (CLAUDE.md; once, a matching error made the emails' hits
  look 100%, docs §8.84). Checks 1 and 4 below.
- **The noise of every gap.** Driftless walks (MODE=null, ten seeds) go through the same code. **A real gap inside the
  walks' range is not evidence.** Ten walks give a range, not a test: a gap with no edge at all still falls outside the
  range of `N` walks about 2 times in `N + 1` (18% with 10). The print also counts how many of its cells chance alone
  would put at the edges ("The workflow", MODE=print).
- **Out of sample.** One variant is chosen on the first half by the rule below, written before any number was seen,
  and is confirmed or not on the second half. Every other number here is exploration. Half 2 holds the weeks the rules
  were made on (Status).
- Nothing here says that a price will come back.

## Instruments and bars

**The instruments**, in this order (the index `ii`, 0 to 17):

| ii | instrument | group | unit | `dc` (chart decimals) | `dp` (point decimals) |
|---|---|---|---|---|---|
| 0-4 | USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD | fx | pips | 3 on a yen pair, 5 on the others | as `dc` |
| 5 | XAU/USD | gold | usd | 2 | 3 |
| 6-17 | 4063.T, 6861.T, 7974.T, 8035.T, META, TSLA, 7203.T, 8306.T, MSFT, 7267.T, 8058.T, 9983.T | shares | pct | 1 on a `.T` share, 2 on a US share | as `dc` |

**The scopes** (the place `zi`, 0 to 22): the 18 instruments in order, then `fx` (0-4), `gold` (5), `shares` (6-17),
`tse` (the nine `.T` shares, in the instruments' order) and `us` (META, TSLA, MSFT). `tse` and `us` are printed as
exploration only; they are not variants.

All on 1-hour bars. **The period and the constants** (environment variables of both implementations; these the
defaults, the real job's):

| name | value | what |
|---|---|---|
| `LOAD_FROM` | 2023-10-01T00:00:00Z | the first bar loaded |
| `START` | 2024-01-01T00:00:00Z | FX and gold judged from here |
| `END` | 2026-12-05T00:00:00Z | a Saturday 00:00 UTC: every session of Friday 2026-12-04 whole |
| `MID` | 2025-06-18T12:00:00Z | FX and gold's halves: the midpoint of `START` and `END` |
| `SHARE_START` | 2025-02-03T00:00:00Z | shares judged from here |
| `SHARE_MID` | 2026-01-04T00:00:00Z | shares' halves: the midpoint of `SHARE_START` and `END` |
| `RULES_SEEN` | 2026-10-26T00:00:00Z | the call's second line leaves out half 2 from here |
| `DRAWS` | 1000 | the draws of each kind |
| `NULL_SEEDS` | 1 to 10 | the driftless walks of every scope |
| `EXTRA_SEEDS` | 11 to 39 | more walks, the chosen variant's group only |

`RULES_SEEN` is the Monday before the owner's lesson of 2026-11-04: the lesson's 1-hour chart showed some days before
it (which bars it showed was not checked). The syn job sets its own values ("The workflow"); the run with `END` a week
earlier sets `END` 2026-11-28T00:00:00Z and nothing else.

Each instrument gives a list of chart bars, oldest first, index `n` = 0 to `N − 1`: `t[n]` its open (ms), `T(n) = t[n] +
1 hour` its close (for every bar, a share's last half-hour bar of a session and a `.T` share's half-hour bar before
the lunch break too), the chart's `h[n]`, `l[n]`, `c[n]`
(high, low, close as the chart draws them), for FX and gold the bar's bid `bo bh bl bc` and ask `ao ah al ac`, and
`flat[n]` (1 for gold's filled hours below, 0 for every other bar).

### FX: GMO's 1-hour bars

- GMO's 1-hour day files (interval `1hour`, both sides), read as research/macdfade15-spec.md "On 1-hour bars" reads
  them: research/trend-data.ts `loadTf(src, pair, "1h", LOAD_FROM, END, st, weekendOutOf("inside"))`. The files oldest
  first; quotes.ts `mergeSides` (one bar a time: the first bid row of a time with the **last** ask row of that time; a
  bar on one side only, or whose ask close is under its bid close, left out, and then the time's next bid row, if any,
  tried the same way); bars opened at or after `LOAD_FROM` and closed by `END`; a bar wholly inside the weekend
  closure (market-hours.ts `barInsideClosure`) left out. The last three day keys, and a kept day file GMO made before
  its day ended (ownerhold-data.ts `wholeDayFile`), are read again from GMO and written into the cache. The real run
  stops if a file could not be read.
- **The chart's bars**: trend-data.ts `quotesOf`, then live-chart/logic.ts `historyRead(pair, "1h", quotes, END)`:
  each a mid candle (analyze/price-source.ts `midCandle`: `(bid + ask) / 2` of the open, the high, the low and the
  close, each apart, the bid added first), rounded as drawn, `Number(v.toFixed(dc))`. The run stops unless the candles
  are the loaded bars one for one (the same count and opens).
- **Bid and ask**: GMO's own 1-hour rows the bar was made of (the pair `mergeSides` kept), as GMO wrote them.
- **The Python**: `sym` = the pair with `/` replaced by `_`; the files `<GMO>/<sym>/1hour/{bid,ask}/<key>.json` for
  each `key` of research/flowz-check.py `keys_of(LOAD_FROM, END)`, read by `load_tf(<GMO>, sym, '1hour', HOUR, keys,
  LOAD_FROM, END, ld)` (as research/macdfade15-check.py reads the 1-hour files). It reads the cache exactly as MODE=real
  left it (MODE=real wrote there what it read again from GMO); it fetches nothing, and it stops when `load_tf` counts a
  file it could not read (`ld.failed > 0`). The chart bar: `o = round_chart((bid_o + ask_o) / 2, dc)`, and the same
  for `h`, `l`, `c`.

### Gold: Dukascopy's hourly bars

- Dukascopy's hourly candles, bid and ask, as research/dukascopy.py keeps them:
  `<DUKA>/XAUUSD/h1/{BID|ASK}/{YYYY-MM}.json`, `{"status", "dropped", "rows": [[ms, open, high, low, close, volume],
  ...]}`. The prices are stored as decimals (dukascopy.py divides the feed's integers by 1000 before it writes them)
  and are read as stored, not divided again. An hour without a tick is not kept. Each file's `rows` are read whatever
  its `status` says (a month answered 404 is written with none).
- **The months read**: in each folder, only the names `YYYY-MM.json` with `LOAD_FROM`'s month `<= YYYY-MM <=` `END`'s
  month (2023-10 to 2026-12; with `END` a week earlier, to 2026-11), in name order. Every other name is ignored and not
  counted.
- **Fetched afresh in each real run** (the earlier `dukascopy-xau-` caches are not restored): dukascopy.py fetches a
  month again only within 33 days of its first day, so a month kept while it was going on would later be read as whole.
  Dukascopy may not serve the month in progress (research/gold.ts: "the month in progress has no hourly file yet");
  then gold's bars end at the last hour held. The real run stops if a month from `LOAD_FROM`'s to the month before
  `END`'s has no row after the join.
- **The join** (research/gold.ts `readJoined`, copied: research/gold.ts cannot be imported, its top level runs the
  gold study): a name read in one folder only is counted (`unmatched`: the BID-only names plus the ASK-only names) and
  left out. For each name in both, in name order: the ask rows put in a map by time (a later row of the same time
  replaces an earlier one); each bid row in file order with the ask row of its time, which is then taken out of the
  map; a bid row with none, and each ask row left in the map, is one side only (`oneSide`, counted over every row of
  the joined files, inside or outside the period, and left out). The pairs sorted by time (a stable sort).
- **Kept**: `t >= LOAD_FROM` and `t + 1 hour <= END` (before the fill below, so no filled hour reaches past `END`).
  Their count is `rows`.
- **The fill** (research/gold.ts `fillAsTwelve`, FILL=twelve, copied: the hours Twelve Data prices and Dukascopy does
  not, research/gold.ts "THE MEASURE"). For each kept row `i` in order: the row itself; then, with `a = t[i]` and
  `b = t[i + 1]` (none after the last row):
  - `b − a <= 1 hour`: nothing;
  - `b − a > 24 hours`: if `a` is a Friday (UTC): a flat hour at `h` for `h = a + 1 hour`, stepping 1 hour, while
    `h <= floor(a / 1 day) × 1 day + 21 hours` and `h < b` (`friday`); then, if `b` is a Sunday (UTC): a flat hour at
    `h` for `h = max(floor(b / 1 day) × 1 day + 17 hours, a + 1 hour)`, stepping 1 hour, while `h < b` (`sunday`);
  - otherwise, `b − a <= 3 hours`: a flat hour at `h = a + 1 hour`, stepping 1 hour, while `h < b` (`weekday`);
  - otherwise nothing.
  A flat hour from row `i`: its bid open, high, low and close all row `i`'s bid close; its ask's all row `i`'s ask
  close; `flat` 1.
- **The weekend** (as the app drops Twelve Data's bars), after the fill: each bar (a kept row or a flat hour) for which
  market-hours.ts `barFullyClosed(t, 1 hour)` holds is removed, with its bid, its ask and its flag (`fullyClosed`
  counts them, flat hours included). `barFullyClosed(t, 1 hour)`: with `e = t + 1 hour − 1 ms`, not when `e` is a
  Sunday at or after 17:00 UTC; otherwise when `isMarketClosed(t)` and `isMarketClosed(e)` (`isMarketClosed(x)`: a
  Saturday, a Friday from 22:00 UTC, or a Sunday before 21:00 UTC). Then the chart bars.
- **The chart's bars**: live-chart/logic.ts `historyRead("XAU/USD", "1h", quotes, END)`: mid candles rounded to
  `dc` = 2. **Bid and ask**: the rows (or the flat hours).
- **The flat hours are drawn but never judged** (below). A flat hour's close is the last real close, so a moving line
  can be "broken" at it by time alone and its entry would be a stale price; and it exists only because a row at or after
  its own close exists. It stays in the windows (the chart draws Twelve Data's bar at that hour) and in the follows.
- These are not the bars the app draws (Twelve Data's). research/gold.ts compared the same feed's mid with the app's
  Twelve Data bars: the hourly close $0.87 apart at the median over 557 bars (its "THE RESULT"). research/gold.ts made
  its hours from Dukascopy's minutes where it held them and from the hourly files before; here the hourly files only
  (gold.ts found 3 of 15,978 hours where the two differ by more than $0.0015).

### Shares: Yahoo's 1-hour bars

- Yahoo's chart answer, one file a share, fetched in the run:
  `https://query1.finance.yahoo.com/v8/finance/chart/{SYM}?interval=60m&range=730d&includePrePost=false`, kept as
  `<YAHOO>/{SYM}.json` (research/out/yahoo in the real job: not cached, not uploaded). About three years of hourly bars
  (730 sessions: the stockmacd real job of 2026-10-31 got US shares from 2023-12-04 and `.T` shares from 2023-11-01),
  ending when the file is fetched; judged from `SHARE_START` only, so a later fetch does not move the judged bars.
- **The chart's bars**: research/stockmacd.ts `barsOf(sym, body, END)`: live-chart/stocks.ts `parseYahooChart(sym,
  body, "1h", END)`, then each price `Number(v.toFixed(dc))`, the bars with `t < END` kept. For the Python
  (research/stockmacd-check.py `raw_bars`, plus rule (a) below, which the Python implements itself):
  - the session end `se` = `meta.currentTradingPeriod.regular.end` (seconds): **one instant** (the fetch day's
    session), not a time of every day; there is none unless `regular.start` and `regular.end` are both finite numbers
    and `end > start`;
  - for each index `i` of `timestamp` in order: `ms = timestamp[i] × 1000` and the open, high, low and close of
    `indicators.quote[0]` at `i`; skipped unless all five are finite numbers, the close and the low above 0 and the
    high not under the low;
  - joined into the last bar pushed (its high the larger, its low the smaller, its close the point's; its open and time
    unchanged) when at least one bar has been pushed and (a) `i` is the last index of `timestamp`, `volume[i]` is a
    finite number equal to 0 and `ms − lastMs < 3600000`, or (b) there is a session end, `ms >= se × 1000` and
    `ms − lastMs < 86400000`; `lastMs` is the `ms` of the last bar pushed (a join does not change it);
  - otherwise pushed as a new bar at `ms` (`lastMs = ms`).
  Then `o`, `h`, `l`, `c` = `round_chart(v, dc)` each, and the bars with `ms < END` kept.
- **Prices**: the chart's bars only (no bid and ask): no spread. Below, a share's `bo bh bl bc` and `ao ah al ac` are
  both its chart bar's `o h l c` (`o` the open, rounded as the others), so every rule written on the bid and the ask
  holds for it.
- **The real run stops** unless each file holds at least 1,000 timestamps, its last bar opens at or after `END` (so
  every point joined at the file's end joins a bar opening at or after `END`, which is cut), and its first bar with
  `T >= SHARE_START` has at least 119 bars before it (`short` 0, below; a fetch much later than December 2026 may fail
  this).
- **Splits**: the run stops if a share's close moves by more than 30% from one bar to the next (`|c[n] / c[n − 1] − 1| >
  0.3`), printing only the time and the percent: a split or a broken file is suspected first. Every move over 15% is
  listed in the data lines (time and percent) and counted (`bigMoves`). Whether Yahoo's hourly bars are adjusted for
  splits was not checked.

### Points and units

- `P(x) = Math.round(x × 10^dp)` (`10^dp` the exact number: 10, 100, 1000 or 100000). GMO's prices, Dukascopy's and
  the rounded share prices have at most `dp` decimals, so `P` gives their whole number exactly. Every price is held
  against another in whole points.
- **The unit** of a P/L or a distance of `x` points: FX pips `x / 10`; gold dollars `x / 1000`; shares percent of the
  entry `(100 × x) / E` (`E` the entry in points). Written `U(x)` below.

## The lines at a bar's close

**Judged bars**: FX `n >= 119` and `T(n) >= START`; gold the same and `flat[n] = 0`; shares `n >= 119` and `T(n) >=
SHARE_START`. `short`: `T(n) >=` the instrument's start (`START` or `SHARE_START`) and `n < 119`: expected 0 on every
instrument, real or walk; the run stops if not. `flatSkipped`: gold's flat hours with `n >= 119` and `T(n) >= START`.

**The window** `W(n)` of a judged bar: an array of its own of the 120 chart bars `n − 119` to `n` (flat hours among
them as drawn), index 0 bar `n − 119`, index 119 bar `n`, each `{high: h, low: l, close: c}`. **The guide** `G(n)` =
src/lib/trendGuide.ts `trendGuide(W(n), 0, 119)` with `TREND_GUIDE` (`pivot` 4, `minBars` 30). This is the chart's call
in its default view (no zoom, no pan): PriceChart.tsx calls it on the candles on screen, the 120 closed bars live-chart
`readBars` draws (`CHART_BARS`) and the forming one, from index 0 to the newest closed bar. **Never** `trendGuide(all
bars, n − 119, n)`: its swing test reads `p − pivot < 0` against index 0, not against `from`, so near the window's start
it would read bars before the window.

### The guide, step by step (for the Python; it does not read trendGuide.ts)

On arrays `H`, `L`, `C` (high, low, close) of length `m` (120 here; at least `minBars` = 30, or there is no guide), with
`last = m − 1` and `pivot = 4`:

1. `kH = 0`, `kL = 0`; for `k = 0..last`: if `H[k] >= H[kH]` then `kH = k`; if `L[k] <= L[kL]` then `kL = k` (the later
   of equal ones). If `kH <= kL` the move is **down** (one bar holding both is down): `R = readDown(H, L, C)`. Otherwise
   it is **up**: `R = readDown(−L, −H, −C)` (each value negated: the lows read as highs), and then every line's `pa` and
   `pb` and the extreme's price are negated back (the indices and `brokenAt` stay).
2. **A swing** of an array `X` at `p`: `p − 4 >= 0` and `p + 4 <= last`, every `X[k]` for `k = p − 4..p − 1` **below**
   `X[p]` (`X[k] >= X[p]` fails it) and every `X[k]` for `k = p + 1..p + 4` **at or below** `X[p]` (`X[k] > X[p]` fails
   it): of equal values the earlier is the swing. Known 4 bars later; none within 4 bars of either end of the window.
3. **A line** `{a, pa, b, pb, brokenAt}` goes through bar `a` at `pa` and bar `b` at `pb` (`b > a`); its value at bar
   `i` is `at(i) = pa + ((pb − pa) × (i − a)) / (b − a)`, evaluated in that order.

`readDown(X, Y, Z)` (`X` the highs, `Y` the lows, `Z` the closes, already negated for an up move, so the move is down):

4. `k0 = 0`, `kL = 0`; for `k = 0..last`: if `X[k] >= X[k0]` then `k0 = k`; if `Y[k] <= Y[kL]` then `kL = k`.
5. `falling(top)`: `best` none; for `k = top + 4..kL`: skip unless `k` is a swing of `X` and `X[k] < X[top]`;
   `s = (X[k] − X[top]) / (k − top)`; if `best` is none or `s >= best.s` then `best = (k, s)` (the shallowest fall, the
   later of equal ones). Returns `best` or none.
6. `lineOf(top)`: `f = falling(top)`; none gives no line. The line `{a: top, pa: X[top], b: f.k, pb: X[f.k]}`; its
   `brokenAt` the first `t` from `max(f.k + 1, kL)` to `last` with `Z[t] > at(t)`, or null (the bar making the low may
   be the break; a close above the line before the low is not one).
7. **① `main`** = `lineOf(k0)` when `k0 < kL`, otherwise none.
8. **② `steep`**: none unless `main`. `k1 = −1`; for `k = main.b + 1..kL`: if `k` is a swing of `X` and (`k1 < 0` or
   `X[k] >= X[k1]`) then `k1 = k` (the highest swing after ①'s touch, the later of equal ones). When `k1 >= 0` and
   `k1 <= kL − 4`: `l = lineOf(k1)`; `steep = l` when `l` exists and `(l.pb − l.pa) / (l.b − l.a) < (main.pb −
   main.pa) / (main.b − main.a)`.
9. **④ `counter`**: with `N[k] = −Y[k]`, `c` the first `k` from `kL + 1` to `last` that is a swing of `N` (a swing low
   of `Y`: the 4 lows before it above it, the 4 after at or above it) with `Y[k] > Y[kL]`. When there is one, `counter
   = rising(c)`. `rising(v)`: the line `{a: kL, pa: Y[kL], b: v, pb: Y[v]}`; its `brokenAt` the first `t` from
   `v + 1` to `last` with `Z[t] < at(t)`, or null.
10. **④'s provisional line**, only when `counter` is none: `best` none; for `v = kL + 1..last − 1`: skip unless
    `Y[v] < Y[v − 1]`; `j = v + 1`; while `j <= last` and `Y[j] == Y[v]`: `j = j + 1`; skip if `j > last` or not
    `Y[j] > Y[v]`; `s = (Y[v] − Y[kL]) / (v − kL)`; if `best` is none or `s <= best.s` then `best = (v, s)` (the
    shallowest rise, the later of equal ones). `provisional = rising(best.v)` when there is a `best`.
11. **The extreme** ④: `(kL, Y[kL])`.

The guide: the move; `main`, `steep`, `counter`, `provisional` (each a line or null); the extreme. In real prices a down
move's ① and ② fall and are broken by a close above them, its ④ lines rise and are broken by a close below; an up move's
① and ② rise and are broken by a close below, its ④ lines fall and are broken by a close above. (Every equality and
comparison above is of doubles, exactly. The Python computes an up move on the negated arrays, as written, so that no
rewriting of the arithmetic on the real prices has to be relied on.)

### Worked examples

Computed with src/lib/trendGuide.ts and supabase/functions/_shared/pine.ts in the development container on 2026-12-08
(Deno), on made-up numbers. Each bar's high is its close + 1 and its low its close − 1. The closes of bars 0 to 40 of
E1 and E2 (41 values; turning points 100, 120, 108, 116, 100, 112, 96, 104, 88, 96, 80 at bars 0, 4, ..., 40, straight
between):

```
100,105,110,115,120,117,114,111,108,110,112,114,116,112,108,104,100,103,106,109,112,
108,104,100,96,98,100,102,104,100,96,92,88,90,92,94,96,92,88,84,80
```

- **E1** (52 bars): those, then `84,88,92,90,88,86,88,90,92,94,84`. Guide on all 52 (from 0, last 51): down; main
  `{a 4, pa 121, b 20, pb 113, brokenAt null}` (the swings at 12 and 20 fall equally from the top: the later, 20);
  steep `{28, 105, 36, 97, brokenAt 43}`; extreme `(40, 79)`; counter `{40, 79, 46, 85, brokenAt 51}`; provisional
  null. At the last bar: counter broken (flow SELL); the window holds main and counter (triangle). ATR(14) (below) at
  index 13 `4.214285714285714`, at 14 `4.270408163265306`, at 51 `4.341986487264311`.
- **E2** (47 bars): those, then `84,88,92,90,95,101`. Down; main `{4, 121, 20, 113, brokenAt 46}`; steep `{28, 105,
  36, 97, brokenAt 43}`; extreme `(40, 79)`; counter null; provisional `{40, 79, 44, 89, brokenAt null}`. At the last
  bar: main broken (flow BUY); triangle. ATR(14) at 46 `4.600859656400718`.
- **E3** (47 bars): each close of E2 as `200 − close`. Up; main `{4, 79, 20, 87, brokenAt 46}`; steep `{28, 95, 36,
  103, brokenAt 43}`; extreme `(40, 121)`; counter null; provisional `{40, 121, 44, 111, brokenAt null}`. At the last
  bar: main broken (flow SELL); triangle. ATR(14) at 46 `4.600859656400718`.
- Each prefix `[0..t]` read on its own (from 0, last `t`, `t` from 30 to the last), the lines broken at its last bar:
  E1 `t` 43 steep, 51 counter; E2 43 steep, 46 main; E3 43 steep, 46 main; no other `t`.
- **The steps held against the code** (the development container, 2026-12-08): steps 1 to 11 and "The ATR" below,
  written into a throwaway Python from this text (not kept), gave the same guide, every number, and the same ATR at
  index 119, as trendGuide.ts and pineAtr (Deno) on 4,000 made-up 120-bar windows (a third on a coarse price grid, for
  ties; 1,980 up moves; lines broken at index 119: main 40, steep 31, counter 35, provisional 96), and the examples
  above. The review of this file reported a second throwaway, written apart, with 0 differences on 6,000 such windows
  (not kept). Check 5 (b) keeps such a comparison in the study itself.

## Signals, sides and sets

- **A signal** at judged bar `n`: a line of `G(n)` (`main` ①, `steep` ②, `counter` ④, `provisional` ④ dotted) with
  `brokenAt == 119`: the break mark on the newest bar.
- **Its flow side** (the breakout's): a close above a falling line BUY, a close below a rising line SELL. So on a down
  move `main` and `steep` BUY, `counter` and `provisional` SELL; on an up move `main` and `steep` SELL, `counter` and
  `provisional` BUY. **Its fade side** the other.
- **Triangle bar**: `G(n)` holds `main` and (`counter` or `provisional`), broken or not. **"Triangle" here: ① and a ④
  line both drawn; the lines are not tested for converging; ② breaks are included.** A provisional line is drawn on
  many windows with no confirmed ④ (not measured how many), so a triangle bar may be close to "a bar where ① is drawn":
  the print gives the share of judged windows and of signal bars that are triangle bars.
- **The sets**, in this order: `main`, `steep`, `counter`, `provisional`, `triangle`, `any`. In a kind's set, a bar
  where that kind breaks gives one trade on its flow side (flow) and one on its fade side (fade). In `any`, a bar with
  at least one signal gives one trade on each distinct flow side of its signals (flow) and one on each distinct fade
  side (fade): one trade a bar and side. A bar whose signals have both flow sides (lines broken both ways at once)
  gives a BUY and a SELL in `any` flow and the same two in `any` fade; it is counted (`bothSides`). `triangle` is `any`
  on triangle bars only.
- **A trade** is (instrument, bar, side). The same trade can be in several sets and in flow of one set and fade of
  another; it is followed once. An instrument's set and direction lists its trades by bar, the BUY before the SELL.
- **Overlap**: a line can break again during one move (the provisional line moves to each new dip), so a set's trades
  may overlap in time and `trades` may count one move several times. Counted (`overlapped`, below).

## The ATR

`ATR(n)` = supabase/functions/_shared/pine.ts `pineAtr(W(n), 14)` at index 119: the window's own (Wilder's RMA of the
true range, as Pine's `ta.atr`). On the window's bars `0..119`: `tr[0] = h − l`; `tr[i] = max(h[i] − l[i], |h[i] −
c[i − 1]|, |l[i] − c[i − 1]|)`; `sum` adds `tr[0..13]` one by one from 0; the value at 13 is `sum / 14`; then `atr[i] =
(tr[i] + 13 × atr[i − 1]) / 14`. On the chart's bars (mid, rounded), so it reads no bar after `n`. **`Ap = ATR(n) ×
10^dp`** (a double, in points). The run stops if `Ap <= 0` on a judged bar (not expected).

## The trades

### The entry

At the judged bar `n`'s close (`T0 = T(n)`). `E`, in points: a BUY `P(ac[n])`, a SELL `P(bc[n])` (a share `P(c[n])`
either way: no spread). `aCost = (P(ac[n]) − P(bc[n])) / Ap`: the spread in R (0 on a share). There is no limit order:
every trade is entered (orders not filled: none). Funds unlimited: any number of trades open at once. The trade is
followed on the bars `j = n + 1..N − 1` of the same instrument, flat hours included, on the side it goes out on: a BUY
on the bid (`bo bh bl bc`), a SELL on the ask (`ao ah al ac`); a share on its chart bars (both sides the same).

- **The entry's label** `entry` (it reads the next bar's time: it describes the trade and is not part of the signal;
  check 1 does not compare it): `shut` when the first bar after `n` with `flat = 0` opens more than 1 hour after `t[n]`,
  or there is none (a week's last bar, a share's last bar of a session or before a break, gold's last bar before its
  daily break or the weekend), or `n` is a `.T` share's bar opening at 02:00 UTC (`t[n] mod 86400000 == 7200000`;
  11:00 JST: it ends at 11:30 for the lunch break, and Yahoo stamps the next bar 03:00 UTC though it opens at 12:30, so
  the time test alone would call it `live`; found by the review of 2026-12-08): no order could be filled at that close until the market opens again, and the gap to the
  next open is inside the trade; `live` otherwise. Every trade is entered at the close all the same; each set is also
  shown without its `shut` trades (`aLive`, `bLive`).
- **The hour class** `cls` of a judged bar: FX and gold `Math.floor((t[n] mod 86400000) / 3600000)` (the UTC hour of
  its open); a share the number of its bars `k < n` with `Math.floor(t[k] / 86400000) == Math.floor(t[n] / 86400000)`
  (its place in its session: 0 for the day's first bar; no session crosses midnight UTC). Read from `t` up to `n`.

### The next open (one sensitivity of the delay before an order)

The same trade entered at the next bar's open instead: `m` = the first bar after `n` with `flat = 0` (none: no such
trade; counted, `noNext`). `E'`: a BUY `P(ao[m])`, a SELL `P(bo[m])` (a share `P(o[m])`); `Ap` the signal bar's;
`xCost = (P(ao[m]) − P(bo[m])) / Ap`. Followed from bar `m`, its own high and low included (they come after its open),
by the rules of (A) and (B) below with `E'` for `E` and `j = m..N − 1`; at bar `m` no gap is counted (its open is the
entry). Bars and hours still count from `n`. It measures one delay only (to the next bar's open: an hour, or a closure,
later), not the minutes the app and the owner take. It is printed beside every set and decides nothing.

### (A) take profit and stop at ATR × 1

For each `j` in order:

- `up`: `P(bh[j]) − E >= Ap` (SELL: `E − P(al[j]) >= Ap`); `dn`: `E − P(bl[j]) >= Ap` (SELL: `P(ah[j]) − E >= Ap`).
- both: **amb** (the order inside the bar is not known; there are no minutes): `rWorst = −1`, `rBest = +1`; out.
- `up` only: **tp**, `rWorst = rBest = +1`; `dn` only: **sl**, both `−1`; out.
- `aBars = j − n`. `aGap = 1` when the bar out opens at or beyond the level it went out at (tp: `P(bo[j]) − E >= Ap`,
  SELL `E − P(ao[j]) >= Ap`; sl: `E − P(bo[j]) >= Ap`, SELL `P(ao[j]) − E >= Ap`; amb: either), else 0. Such a trade is
  still ±1 R exactly: what the gap adds or costs is not measured; the trades are counted (`gapExits`).
- No such bar through `N − 1`: **open**, `rWorst = rBest = (P(bc[N − 1]) − E) / Ap` (SELL `(E − P(ac[N − 1])) / Ap`);
  `aBars = N − 1 − n`; `aGap` 0. A trade at the last bar (`n = N − 1`) is open at its own bar's close.
- **The cut follow** (for the choice only, "Out of sample"): a half-1 trade followed only through `L1` (the
  instrument's last bar with `T < mid`, "The halves"): `rCut` = its `rWorst` when its bar out `n + aBars` is at or
  before `L1` and it is not open; otherwise it is open at `L1`'s close, `rCut = (P(bc[L1]) − E) / Ap` (SELL `(E −
  P(ac[L1])) / Ap`). So the choice reads no bar of half 2. A trade with `n + aBars > L1` is counted (`crossMid`).
- In the files: `aOut` (`tp`, `sl`, `amb`, `open`), `aRWorst`, `aRBest`, `aBars`, `aGap`, `aCut` (`rCut`; empty in
  half 2); at the next open `xOut`, `xRWorst`, `xRBest`, `xBars`, `xGap`.

### (B) the owner's way: take profit, no stop

- **The target**, in points: FX a BUY `E + 100`, a SELL `E − 100` (10 pips: signal-alerts/indicators.ts `ultraUnit`,
  0.01 on a yen pair and 0.0001 on the others, times 10); gold a BUY `E + 10000`, a SELL `E − 10000` ($10: `ultraUnit`
  $1 times 10); a share, for each size `x` in 0.1, 0.25, 0.5, 1 (percent, as research/stockmacd.ts), a BUY `E × (1 +
  x / 100)`, a SELL `E × (1 − x / 100)` (doubles, evaluated so).
- For each `j` in order: first the worst against the trade, `worst` (from 0) kept when larger: a BUY `E − P(bl[j])`, a
  SELL `P(ah[j]) − E`; then the target: **tp** at the first `j` with `P(bh[j]) >= target` (SELL: `P(al[j]) <= target`).
  Out at the target exactly, even when the bar opens beyond it.
- **tp**: `bPl` 10 (FX, pips), 10 (gold, dollars), `x` (a share, percent); the exit bar `j`.
- **open**: no such bar through `N − 1`; valued at bar `N − 1`'s close on its side: `bPl = U(P(bc[N − 1]) − E)` (SELL
  `U(E − P(ac[N − 1]))`); the exit bar `N − 1`.
- `bMae = U(worst)` (over the bars followed through the bar out, the bar out included: in a bar the worst is taken
  before the target); `bBars` = exit bar − `n`; `bHours = (t[exit] − t[n]) / 1 hour` (from the entry at `T(n)` to the
  exit bar's close; weekends and nights included). No stop and no other way out. At the next open the same with `E'`
  (`U` of a share's P/L in percent of `E'`): `xbOut`, `xbPl`, `xbMae`, `xbBars`, `xbHours`.

### The baselines

The same trades with no signal: at **every judged bar**, a BUY and a SELL, each in at that bar's close and followed
exactly as above, (A), the cut follow (half 1) and (B); and at the next open where the bar has one. No rows;
summary.json only. The (A) baseline is also the pool the random entries are drawn from.

**Read beside a set, the baseline is side-matched.** For a set with `buy` BUYs and `sell` SELLs (`trades` = `buy +
sell`), from the `BUY` and `SELL` baselines of the same scope and half, in the same object (`a`, `aLive` or `aNext`;
`b`, `bLive` or `bNext`) and at the same size, each evaluated as written:

- (A) `rWorstMix = (buy × BUY.rWorstMean + sell × SELL.rWorstMean) / trades`;
- (B) `plMix = (buy × BUY.plMean + sell × SELL.plMean) / trades`; `winMix` the same with `win`; `openShareMix` the same
  with `openShare`; `openPlMeanMix = (buy × BUY.openPlSum + sell × SELL.openPlSum) / (buy × BUY.open + sell ×
  SELL.open)` (a null sum taken as 0; null when the divisor is 0); `plGap = plMean − plMix`; `winGap = win − winMix`.

The `both` baseline (half BUYs and half SELLs) is kept in the files and is not what a gap is read against.

## The halves

Fixed before any number; they do not move with the data a run gets. FX and gold: `mid` = `MID`; shares: `mid` =
`SHARE_MID`. A judged bar (and its trades, signal or baseline) is in half 1 when `T(n) < mid`, otherwise in half 2.
`L1` = the instrument's last bar (any bar) with `T < mid`. The run stops unless each instrument has a judged bar in each
half. Gold may end before `END` (Dukascopy may not serve December 2026); its halves do not move. A half-1 trade is
followed past `mid`, into half 2, through `N − 1`, in every number but the choice, which uses the cut follow.

## Random entries (A)

For each scope, half (1, 2), set, direction (flow, fade) and entry (the close, the next open) with `n >= 1` trades
(`nB` BUYs and `nS` SELLs), three kinds of draws, `DRAWS` (1000) each. Every kind draws from **the pool**: an
instrument's judged bars in that half, in order (at the next open, those with a next bar), with the (A) result of the
BUY and of the SELL at each, at the same entry (the baseline's).

- **The generator**: mulberry32 (research/flowz-lib.ts `mulberry32`, imported; Python research/flowz-check.py
  `mulberry32`), a new one for each (instrument or scope, half, set, direction, entry, kind), seeded
  `20261208 + off + (((x × 2 + hh) × 6 + si) × 2 + di)`: `hh` 0 for half 1 and 1 for half 2; `si` the set's place 0
  to 5; `di` 0 flow and 1 fade; `x` and `off`:

  | kind | `x` | `off`: the close | the next open | the call's second line (before `RULES_SEEN`) |
  |---|---|---|---|---|
  | uniform | the instrument's `ii` | 0 | 3000 | 6000 |
  | hour | the instrument's `ii` | 1000 | 4000 | 7000 |
  | shift | the scope's `zi` | 2000 | 5000 | 8000 |

  ```
  s = seed >>> 0
  next(): s = (s + 0x6d2b79f5) >>> 0; t = s; t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  ```

  (flowz-lib.ts writes it with `seed | 0` and `| 0`: the same numbers.) Test values: seed 20261208 gives
  `0.542741094250232`, `0.5620936970226467`, `0.782015377888456`; seed 20261639 (the last uniform seed at the close)
  gives `0.98502690019086`, `0.7020832891575992`; seed 99 gives `0.2604658124037087` first (flowz-lib.ts in Deno and
  flowz-check.py agreed, 2026-12-08).
- **uniform** (an instrument): in draw `d`, `nB` times the pool's bar `Math.floor(next() × M)` (`M` the pool's size;
  with replacement) and the BUY there; then `nS` times the same for a SELL.
- **hour** (an instrument): in draw `d`, for each of the set's trades in order, the bar `Math.floor(next() × M_c)` of
  the pool's bars of the trade's hour class `c` (`M_c` of them, in order; never 0, the trade's own bar is one), on the
  trade's side. It keeps each trade's hour (FX, gold) or place in its session (shares), and so the hour's spread.
- **shift** (a scope, its members together): the scope's days `d0` = the smallest `Math.floor(t / 86400000)` of a
  member's first pool bar, `d1` the largest of a member's last pool bar, `Dn = d1 − d0 + 1` (none when `Dn < 2`). In
  draw `d`: `D = 1 + Math.floor(next() × (Dn − 1))`, one a draw; then for each of the scope's trades in the scope's
  order ("The order of adding"), with `k = Math.floor(t[n] / 86400000)`: `x = (d0 + ((k − d0 + D) % Dn)) × 86400000 +
  (t[n] − k × 86400000)`; the member's first pool bar with `t >= x`, or, with none, the member's first pool bar; on the
  trade's side. One shift moves every member's trades together: it keeps the hour of day, the trades' spacing (but at a
  closure, where a shifted time moves to the next bar) and the members' trades at the same time. On an instrument's
  scope the same with one member.
- **Of a draw**: `sW_d` and `sB_d` (`rWorst`, `rBest` added one by one from 0 in draw order), `sC_d` (the drawn bars'
  `aCost`, at the next open `xCost`, so added), `tp_d`, `amb_d` (counts); in half 1's hour draws at the close also
  `sCut_d` (the drawn trades' `rCut`, so added).
- **A scope of several instruments**, uniform and hour: draw `d` is the member instruments' draws `d` together: `sW_d`
  the members' `sW_d` added from 0 in the instruments' order, and the same for `sB_d`, `sC_d`, `sCut_d`, `tp_d`,
  `amb_d`; `n`, `nB`, `nS` their sums (a member with no trade adds nothing). Shift: the scope's own draws, as above.
- **Of the draws** (`RA`, keys in this order): `n`, `buy`, `sell`, `draws`; with `v_d = sW_d / n`: `rWorstDrawMean` the
  `v_d` added from 0 in draw order, over `DRAWS`; `rWorstDrawSd` = `Math.sqrt(s / DRAWS)`, `s` the `(v_d −
  rWorstDrawMean) × (v_d − rWorstDrawMean)` added from 0 in draw order; `rWorstDrawLo`, `rWorstDrawHi`: the `v_d`
  sorted ascending, at index `floor(0.025 × DRAWS)` and `DRAWS − 1 − floor(0.025 × DRAWS)` (25 and 974 of 1000);
  `rBestDrawMean` as `rWorstDrawMean` with `sB_d`; `winWorstDrawMean` the draws' `(100 × tp_d) / n`, `winBestDrawMean`
  the draws' `(100 × (tp_d + amb_d)) / n`, `costDrawMean` the draws' `sC_d / n`, each added from 0 in draw order, over
  `DRAWS`; `excess` = the set's `rWorstMean` − `rWorstDrawMean`; then the percentiles `pRWorst`, `pRBest`, `pWinWorst`,
  `pWinBest`: of the set's value `v` among the draws', `(100 × (below + equal / 2)) / DRAWS` (`below` the draws under
  `v`, `equal` those equal). `pRWorst` compares `rWorstMean` with each `sW_d / n`, `pRBest` `rBestMean` with `sB_d /
  n`; `pWinWorst` compares the counts `tp` with `tp_d`, `pWinBest` `tp + amb` with `tp_d + amb_d` (whole numbers,
  exactly).
- Null where the set has no trade (and shift where `Dn < 2`). A percentile is a place among the draws, not a test.
  Uniform and hour draws treat the trades as independent; the signals' trades overlap and cluster in time, and the
  members of a group move together, so their spread may be narrower than the signals' own noise (not measured). The
  shift draws keep the clustering; whether they fit a market's noise is not measured either. On the walks the print
  shows how often each kind puts a cell at `pRWorst >= 97.5` and `<= 2.5` (each about 2.5% if the draws fit the walks).

## Out of sample: the one variant

**The variants**: group (fx, gold, shares) × set (6) × direction (flow, fade): 36, in the order group, then set, then
flow before fade.

**The choice, on half 1** (written 2026-12-08 before any number; revised the same day, before any number): for each
variant, over the group's half-1 trades at the close: `trades`, `crossMid`, `rCutMean` (the trades' `rCut` added in the
group's order, over `trades`), and from the hour draws of half 1 at the close (the same generators and the same bars
drawn as summary.json's `hour`, each drawn trade read at its `rCut`), with `u_d = sCut_d / n`: `rCutDrawMean` (the
`u_d` added from 0 in draw order, over `DRAWS`) and `rCutDrawSd` (`Math.sqrt(s / DRAWS)`, `s` the `(u_d −
rCutDrawMean) × (u_d − rCutDrawMean)` added from 0 in draw order). A variant with at least `MIN_TRADES` = 100 trades
and `rCutDrawSd > 0` has `score = (rCutMean − rCutDrawMean) / rCutDrawSd`; any other has none and cannot be chosen.
**The chosen variant**: the highest score; equal scores, the one with more trades; still equal, the earlier in the order
above. It is chosen whatever its score (even below 0). With no variant with a score: none, and nothing is confirmed.
The score is the gap in the draws' standard deviations, so a variant with few trades is not favoured for its noise
alone. The chosen variant's half-1 numbers are raised by the choice (the highest of 36): the print says so beside them.

**The confirmation, on half 2** (the chosen variant's group scope, half 2, at the close):

- `excess` = its `rWorstMean` − the hour draws' `rWorstDrawMean`; `pUniform`, `pHour`, `pShift` the three kinds'
  `pRWorst`; `aboveDraws` = all three non-null and each at least 97.5.
- **The walks**: the same variant (group, set, direction) on the driftless walks `NULL_SEEDS` and `EXTRA_SEEDS` (1 to
  39; 11 to 39 only for the chosen group's instruments), each walk's half-2 `excess` found the same way. `walksMax` =
  the largest non-null of them; `walksN` = how many are non-null.
- **"confirmed on the second half"** only when `aboveDraws` is true, `walksN >= 1` and `excess > walksMax` (strictly).
  Otherwise **"not confirmed"**; with `walksN = 0` the print says the walks gave no band (with no call to read, the reason that holds). The print shows `excess`,
  `walksMax`, `walksN`, `pUniform`, `pHour`, `pShift` and `aboveDraws`, so the call can be checked by hand from
  null.json's `call` (uploaded; summary.json is not: "Files") and the print.
- The walks' condition alone passes a variant with no edge about 1 time in `N + 1` (1 in 40 with 39 walks; it would be
  1 in 11, 9%, with 10). How often the call as a whole is wrong is not measured.
- **Without the weeks the rules were made on**: the same computed again with the half-2 judged bars with `T(n) >=
  RULES_SEEN` left out, as trades and from the pools (their follow unchanged), on the real data and on the 39 walks
  (`pre`). Printed on a second line beside the call. The call of record is the full half 2's; the second line is not a
  second call.
- The next open's `pHour` (hour draws, half 2) is printed on the call's line; it decides nothing. The call is on (A):
  take profit and stop at ATR × 1, in R; not the owner's way (no stop). The chosen variant's (B) lines (its group,
  half 2, at the close, every size) and the baselines are printed beside it, and (B) decides nothing. Nothing else is called confirmed; every other number is exploration.

**The run of record.** The real job runs only by hand ("The workflow"). The run of record is the first real run in
which every Python step agrees (the main run, the run with `END` a week earlier, and the null walks with null.json) and
check 12 holds. Its chosen variant and its call are reported whatever later runs show. Every later real run is listed
with its commit, what changed and its own choice and call. A real run that stopped before that is listed with its
commit and the step that stopped it; its choice and call are not looked at: no result number and not the chosen variant is printed
before every Python step agrees (MODE=null's extra walks name neither its group nor check 1's count of bars on them),
rows.csv and summary.json are not uploaded, a run that fails uploads only its fx and gold lines of half 1
(`rows-fxgold-h1.csv`: "Files"), and the Python prints a difference in summary.json or null.json by its place only and
one in a half-2 line of rows.csv without its values (check 11). The null step's running time still grows with the
chosen group's instruments (walks 11 to 39), and a check that fails on an extra walk names its instrument (check 11);
neither is read. A fix made after such a run is listed with what it changed. (The review of
2026-12-08: without this, a run that stopped could show the half-2 call before the run of record exists.)

## Files

All in `OUT` (research/out/triangle in the real job). No field is a gold or share price level: R, pips, dollar
distances, percent, counts and times only (guides.csv's made-up numbers excepted). **But a share's percent fields give
its prices back**: each is the exact double of `100 × x / E` with `x` and `E` whole numbers of points, so its full
digits give the fraction `x / E` back and with it the entry `E` in points (the review of 2026-12-08 got `E` back from
rows.csv on made-up walks at about 95% of the share signal bars; an open trade's `bPl` then gives the last close). So
**rows.csv and summary.json are not uploaded**; the real job uploads null.json (R, counts and the walks' made-up
numbers) and `rows-fxgold.csv`, made in the job from each run's rows.csv by keeping the header and the lines whose
`group` is `fx` or `gold` (FX prices; gold's fields are dollar distances, which give no level), and nothing else.
When a step fails, only `rows-fxgold-h1.csv`: rows-fxgold.csv's header and its lines whose `half` is 1 (no half-2
number before every Python step agrees: "The run of record"). The print rounds (MODE=print). **Nothing is rounded in the files**:
every number is the double as computed, written as JavaScript's `String()` writes it (rows.csv, guides.csv) or as
`JSON.stringify` does (the JSON files). **No object key is a canonical array index** (JSON.stringify writes such keys
first, whatever order they were put in); every object's keys are written in the order this file gives.

- Medians: the middle value, or of the two middle ones `(a + b) / 2`. P90 of `k` values: the value at rank `(9 × k +
  9) // 10` (1-based) in ascending order. `openRWorst` and `openPlWorst`: the smallest value (the most negative) over
  the open trades. Every `…Max`: the largest value. Each of these null over no trade. Null where there is no value (a
  sum over no trade included); a count over no trade is 0.
- Times as `new Date(ms).toISOString()` less `.000` (`2024-01-02T03:00:00Z`). The print rounds for display only.
- **The order of adding.** An instrument's set: its trades in rows.csv's order (for (B) at size `x`, the rows of size
  `x` in file order; for (A), a share's size-0.1 row). The baseline: by bar, the BUY before the SELL (`both`; `BUY` and
  `SELL` alone by bar). A scope of several instruments: every trade's value added one by one from 0, its member
  instruments in order and within each its trades in the order above; never the members' sums added. Means are that
  sum over the scope's count; medians, P90, worst and max over the scope's pooled values. (The uniform and hour draws
  alone add the members' per-draw sums, as written under "Random entries".)

### rows.csv

One row a signal trade and size. For each instrument (in order), each judged bar with at least one signal (in time):
the BUY's rows, then the SELL's (both always: one is a flow side and the other a fade side of some set). FX and gold:
one row a side (size 10). A share: the BUY's four rows (sizes 0.1, 0.25, 0.5, 1), then the SELL's four: side outer,
size inner. For (A), at the close and at the next open, a share's trade is its size-0.1 row; its four rows carry the
same (A) columns. The header, verbatim:

```
sym,group,openAt,T0,half,move,has,broke,tri,side,flowIn,fadeIn,entry,cls,atr,aCost,aOut,aRWorst,aRBest,aBars,aGap,aCut,size,bOut,bPl,bMae,bBars,bHours,xCost,xOut,xRWorst,xRBest,xBars,xGap,xbOut,xbPl,xbMae,xbBars,xbHours
```

The header and every data line are the fields joined by a single `,` with no space and no quoting; every line, the
last included, ends with `\n`. No field holds a comma. A null is an empty field.

- `sym`; `group` (`fx`, `gold`, `shares`); `openAt`: the bar's open time `t[n]`, `T0`: its close time `T(n)`, each
  written by the time rule (never a price); `half` 1 or 2; `move` `down` or `up`;
- `has` the lines `G(n)` holds, `broke` those with `brokenAt == 119`, each in the order main, steep, counter,
  provisional, joined by `+` (empty when none); `tri` 1 on a triangle bar, else 0;
- `side` `BUY` or `SELL`; `flowIn` the sets in which this side is a flow trade at this bar, `fadeIn` those in which it
  is a fade trade, in the sets' order, joined by `+` (empty when none);
- `entry` `live` or `shut`; `cls` the hour class; `atr` `U(Ap)` (FX pips, gold dollars, shares percent of the entry);
  `aCost`;
- `aOut`, `aRWorst`, `aRBest`, `aBars`, `aGap`, `aCut` as (A);
- `size` `10`, `0.1`, `0.25`, `0.5` or `1`; `bOut` (`tp`, `open`), `bPl`, `bMae`, `bBars`, `bHours` as (B);
- `xCost`, `xOut`, `xRWorst`, `xRBest`, `xBars`, `xGap`: (A) at the next open; `xbOut`, `xbPl`, `xbMae`, `xbBars`,
  `xbHours`: (B) at the next open. With no next bar `xOut` and `xbOut` are `none` and the other nine empty.

### summary.json

`JSON.stringify(x, null, 1)`, nothing after the closing brace (no newline at the end; null.json the same). Keys in the
order written:

```
{ "meta": { "loadFrom", "start", "end", "mid", "shareStart", "shareMid", "rulesSeen", "draws", "seedBase",
            "minTrades", "window", "pivot", "minBars", "atrN", "fxTpPips", "goldTpUsd", "shareTpPct", "instruments",
            "sets", "scopes" },
  "instruments": [ I ],             // in the instruments' order
  "scopes": [ S ],                  // the 23 scopes in order
  "selection": { "candidates": [ C ], "chosen": { "group", "set", "dir", "trades", "score" } | null },
  "confirm": F | null }
```

- `meta`: the times as ISO; `draws` 1000; `seedBase` 20261208; `minTrades` 100; `window` 120; `pivot` 4; `minBars` 30;
  `atrN` 14; `fxTpPips` 10; `goldTpUsd` 10; `shareTpPct` `[0.1, 0.25, 0.5, 1]`; `instruments` the 18 names; `sets` the
  six; `scopes` the 23.
- `I` = `{ "sym", "group", "unit", "bars", "first", "last", "short", "flatSkipped", "judged", "from", "mid", "to",
  "lastH1", "judgedH1", "judgedH2", "judgedLive", "judgedShut", "noNext", "down", "up", "lines": { "main", "steep",
  "counter", "provisional", "triangle" }, "broken": { "main", "steep", "counter", "provisional" }, "signalBars",
  "bothSides", "triangleSignalBars", "signalShut", "trades": { the six sets }, "bigMoves", "gold": { "rows",
  "unmatched", "oneSide", "friday", "sunday", "weekday", "fullyClosed" } | null }`: `bars` the chart bars `N`;
  `first`, `last` the first and last bar's open; `from` the first judged bar's `T`, `mid` the half's constant, `to`
  `T(N − 1)`, `lastH1` the open of `L1`; `judgedLive`, `judgedShut` the judged bars by label; `noNext` the judged bars
  with no next bar; `down`, `up` the judged windows by move; `lines` the judged windows holding each line (`triangle`:
  triangle bars); `broken` the signals of each kind; `signalBars` the bars with at least one signal; `bothSides` those
  whose signals have both flow sides; `triangleSignalBars` the triangle bars with at least one signal; `signalShut`
  the signal bars labelled `shut`; `trades` each set's flow trades over the whole period (its fade trades are as many);
  `bigMoves` on a share the bar-to-bar close moves over 15%, null elsewhere; `gold` on XAU/USD only (the counts named
  under "Gold"). The counts of windows, lines, signals and trades are over judged bars.
- `S` = `{ "scope", "unit", "halves": { "h1": H, "h2": H, "all": H } }`.
- `H` = `{ "judged", "a": A, "rand": Q | null, "b": BB, "aLive": A, "bLive": BB, "aNext": A, "randNext": Q | null,
  "bNext": BB }`: `judged` the scope's judged bars in the half; `a`, `rand`, `b` at the close; `aLive`, `bLive` at the
  close over the trades labelled `live` only (signal and baseline); `aNext`, `randNext`, `bNext` at the next open;
  `rand` and `randNext` null on `all`.
  - `A` = `{ "main": { "flow": GA, "fade": GA, "paired": x }, ... (the six sets), "base": { "BUY": GA, "SELL": GA,
    "both": GA } }`; `paired` = `(flow.rWorstMean − fade.rWorstMean) / 2` (null with no trade): flow against fade on
    the same bars, from which a cost both sides pay drops out.
  - `Q` = `{ "main": { "flow": QD, "fade": QD }, ... (the six sets) }`; `QD` = `{ "uniform": RA | null, "hour": RA |
    null, "shift": RA | null }`; `RA` as "Random entries".
  - `BB` = `{ "<key>": B }`, the keys `"tp10"` on FX and gold scopes, `"tp0.1"`, `"tp0.25"`, `"tp0.5"`, `"tp1"` on
    share scopes (each share, `shares`, `tse`, `us`). `B` = `{ "main": { "flow": GB, "fade": GB }, ... (the six sets),
    "base": { "BUY": GB, "SELL": GB, "both": GB } }`.
- `GA` = `{ "trades", "buy", "sell", "tp", "sl", "amb", "open", "gapExits", "winWorst", "winBest", "rWorstSum",
  "rWorstMean", "rBestSum", "rBestMean", "rWorstMix", "plWorstMean", "plBestMean", "openRSum", "openRWorst",
  "barsMedian", "barsMax", "costMean", "entryShut", "overlapped", "apartRWorstMean", "sameHour" }`: `winWorst = (100 ×
  tp) / trades`, `winBest = (100 × (tp + amb)) / trades`; `rWorstMix` as "The baselines"; `plWorstMean`,
  `plBestMean` the mean of `rWorst × atr`, `rBest × atr` (R in the scope's unit; at the next open too the row's `atr`,
  for a share percent of the close's entry `E`, not of `E'`); `openRSum`, `openRWorst` over the
  open trades (R the same both ways); `barsMedian`, `barsMax` of the bars (`aBars` or `xBars`) over all trades;
  `costMean` the mean of `aCost` (at the next open `xCost`); `entryShut` the trades labelled `shut`; `overlapped` the
  trades entered while an earlier trade of the same instrument, set, direction and side, at bar `n' < n`, is still out
  (its result `open`, or `n' + bars' > n`); `apartRWorstMean` the mean `rWorst` of the trades not overlapped;
  `sameHour` the trades for which another instrument of the same group has a trade of the same set, direction and side
  with the same `T0`. Both are flags of each trade, then counted over the object's trades: `overlapped` over all of the
  set's trades of the instrument, direction and side in the whole period (the earlier trade may be in the other half):
  at the close over every close trade (`shut` ones included, by `aOut` and `aBars`; `aLive` counts the flags of its
  trades), at the next open over the trades with a next bar (by `xOut` and `xBars`); `sameHour` over the group's close
  trades, used the same way in `a`, `aLive` and `aNext`. (Both implementations took this reading apart, 2026-12-08.) One trade counts once (a share's four rows are one trade for (A): its size-0.1 row's). In the
  baselines `rWorstMix`, `overlapped`, `apartRWorstMean` and `sameHour` are null.
- `GB` = `{ "trades", "buy", "sell", "tp", "open", "win", "openShare", "plSum", "plMean", "plMedian", "openPlSum",
  "openPlMean", "openPlWorst", "tpHoursMedian", "tpHoursP90", "tpHoursMax", "within1", "within24", "within168",
  "maeMedian", "maeP90", "maeMax", "tpMaeMax", "openMaeMax", "openHoursMedian", "openHoursMedianBuy",
  "openHoursMedianSell", "openHoursMax", "hoursHeld", "hoursHeldBuy", "hoursHeldSell", "plMix", "winMix",
  "openShareMix", "openPlMeanMix", "plGap", "winGap" }`: `win = (100 × tp) / trades`, `openShare = (100 × open) /
  trades`; `pl…` over all trades, open ones at their unrealized P/L; `openPlMean = openPlSum / open`; `tpHours…` and
  `within…` (tp with `bHours` at most 1, 24, 168) over tp; `mae…` over all; `tpMaeMax` over tp; `open…` over open
  (`…Buy`, `…Sell` over the open BUYs, SELLs); `hoursHeld` the sum of `bHours` over all trades, `hoursHeldBuy`,
  `hoursHeldSell` over the BUYs, SELLs (trade-days held = hours / 24, in the print); the `…Mix` and `…Gap` fields as
  "The baselines" (null in the baselines). In the scope's unit.
- `C` (36, in the variants' order) = `{ "group", "set", "dir", "trades", "crossMid", "rCutMean", "rCutDrawMean",
  "rCutDrawSd", "score" }` (half 1; "Out of sample").
- `F` = `{ "group", "set", "dir", "trades", "buy", "sell", "rWorstMean", "rWorstMix", "excess", "pUniform", "pHour",
  "pShift", "aboveDraws", "nextPHour", "pre": { "trades", "rWorstMean", "excess", "pUniform", "pHour", "pShift",
  "aboveDraws" } }`: half 2 at the close, the chosen variant's group scope ("Out of sample"); `nextPHour` the next
  open's hour `pRWorst`. With no trade, `trades` 0, the numbers null and `aboveDraws` false (the same in `pre`).

### null.json

Written by MODE=null:

```
{ "meta": { summary's meta, then "seeds", "extraSeeds" },
  "walks": [ { "seed", "chosen": { "group", "set", "dir", "trades", "score" } | null,
               "confirm": { "trades", "excess", "pUniform", "pHour", "pShift", "aboveDraws" } | null,
               "gaps": { "<scope>": { "<set>": { "flow": NG, "fade": NG, "paired": { "h1", "h2" } } } } } ],
  "chosenWalks": { "group", "set", "dir", "seeds", "excess", "excessPre" } | null,
  "call": { "group", "set", "dir", "excess", "walksMax", "walksN", "pUniform", "pHour", "pShift", "aboveDraws",
            "confirmed", "pre": { "excess", "walksMax", "walksN", "pUniform", "pHour", "pShift", "aboveDraws",
            "confirmed" } } | null }
NG = { "h1": NA, "h2": NA, "b": { "<key>": { "trades", "plGap", "winGap" } } }
NA = { "trades", "excess", "pUniform", "pHour", "pShift" }
```

- `walks`: `NULL_SEEDS` in order, every scope; each walk's own choice and confirmation (`confirm`'s `aboveDraws` as
  `F`'s). `NA`: at the close, the half's `trades`, `excess` (hour) and the three kinds' `pRWorst`; `b`: the whole
  period's (B) at the close, `plGap` and `winGap` side-matched; `paired`: `A`'s `paired` of halves 1 and 2.
- `chosenWalks`: the variant summary.json chose (MODE=null reads it from `OUT/summary.json`; null when none):
  `seeds` 1 to 39 in order; `excess` and `excessPre` the walk's half-2 `excess` (hour, group scope, at the close), the
  full half and without `RULES_SEEN` on, one a seed (null with no trade).
- `call`: from summary.json's `F` and `chosenWalks` ("Out of sample"); null when nothing was chosen.
- The print shows null.json only when its `meta` less `seeds` and `extraSeeds` equals summary.json's.

### guides.csv (MODE=synthetic)

Check 5 (b): 2,000 made-up windows of 120 bars, from one mulberry32 with seed 20261207, drawn in order. For window `w`
(0 to 1999): `g = (w % 3 == 0)` (a whole-number grid, for ties); `c = 100`; for bar `i` = 0 to 119: `c = c + (next() −
0.5) × 4`; `hh = c + next() × 2`; `ll = c − next() × 2`; the bar `{high: g ? Math.floor(hh) : hh, low: g ?
Math.floor(ll) : ll, close: g ? Math.floor(c) : c}` (`c` itself is not floored). Its guide `trendGuide(window, 0, 119)`
and its ATR at index 119. The header, verbatim, then a line a window (joined and ended as rows.csv; a null line's five
fields empty, a null `brokenAt` empty):

```
w,move,mainA,mainPa,mainB,mainPb,mainBroken,steepA,steepPa,steepB,steepPb,steepBroken,counterA,counterPa,counterB,counterPb,counterBroken,provA,provPa,provB,provPb,provBroken,extremeAt,extreme,atr
```

## Checks

1. **Look-ahead** (the TypeScript, in every mode, before anything is written). For every signal bar and every judged bar
   `n` with `(n − n0) % 97 == 0` (`n0` the first judged bar): the guide (every number), `ATR(n)`, the signals and
   their sides, the triangle flag, the hour class and the close's entry prices (BUY and SELL) computed (i) on the
   instrument's arrays, (ii) on the arrays cut after `n` (length `n + 1`) and (iii) on the arrays with every bar after
   `n` changed (every price of bar `j > n` that the reading takes: the chart's high, low and close and the bid and ask
   closes, times `1 + (u − 0.5) × 0.1`, `u` one `next()` of mulberry32(99) a bar, in order; the opens and the bid and
   ask highs and lows are not passed to it) must be the same, bit for bit. (iv) wherever the bars were read from files
   (MODE=synthetic, MODE=real and its run with `END` a week earlier, the null walks 1 and 2; the in-memory walks have no
   raw rows, their bars being the generator's own, and check 8 holds memory equal to files on the syn walks): **the bars
   rebuilt from the raw input** with
   every row or point at or after `T(n)` removed (from the raw rows read once and held in memory): FX the day files'
   rows, both sides, opening at or after `T(n)`, before `mergeSides`; gold the rows of both folders opening at or after
   `T(n)`, before the join, the fill and the weekend; shares the points with `ms >= T(n)`, from `timestamp` and every
   array of `indicators.quote[0]` (meta unchanged); then built as above (FX and gold with `historyRead(…, T(n))`, shares
   with `barsOf(sym, body, END)`): exactly `n + 1` bars, equal to bars 0 to `n` of the run (times, chart prices, bid,
   ask, `flat`), bit for bit. And no trade at the close follows a bar at or before `n`; a trade at the next open
   follows from its bar `m > n`, from its open.
2. **The Python** (research/triangle-check.py, the standard library only, written apart from the TypeScript from this
   file; research/triangle.ts was not read) reads the same files and recomputes every row and every number of
   summary.json: each row cell by cell as text, each number field by field, then both files as text. It runs on the
   syn job's walks 1 and 2 and its guides.csv; then, in the real job, on the real files, on the run with `END` a week
   earlier, and on the null walks 1 and 2 (written as files over the real period with their rows.csv and summary.json),
   where it also holds null.json's entries of those two walks (`walks`, and `chosenWalks`' `excess` and `excessPre` of
   seeds 1 and 2) field by field and recomputes null.json's `call` from summary.json's `F` and `chosenWalks` (seeds 3
   to 39 as read). All before any number is printed. Its last line is `TRIANGLE-CHECK AGREES` (exit 0); otherwise
   `TRIANGLE-CHECK DISAGREES: n differences` (exit 1), with the first twenty. A difference stops the job.
   **Agreement shows that the two implementations read this file alike. Only the guide is held against the chart's own
   code. The follows, the draws and the summaries rest on this text and on the hand cases (check 6).**
3. **Driftless walks** (MODE=null, `NULL_SEEDS` 1 to 10; `EXTRA_SEEDS` 11 to 39 for the chosen group): the noise band
   of every gap (null.json), printed next to the real gaps. A real gap inside it is not evidence. Each walk of
   `NULL_SEEDS` also goes through the choice and the confirmation (null.json `chosen`, `confirm`); the print says on
   how many walks `aboveDraws` was true (a walk has nothing to find: each such walk is a false call by the draws alone),
   and how often each kind of draw put a (walk, scope, set, direction, half) cell at `pRWorst >= 97.5` and at `<= 2.5`.
4. **Near 100%**: the print marks every (A) `GA` with at least 30 trades and `winWorst >= 80` as "suspected first of
   look-ahead (CLAUDE.md): not read as a result until looked into". (B)'s shares near 100% come from having no stop;
   they are printed with the side-matched baseline beside them, never alone.
5. **The worked examples and test values** above. (a) Both implementations reproduce E1 to E3, the ATR values and
   mulberry32's values before reading any file. (b) MODE=synthetic writes guides.csv; the Python makes the same windows,
   its own guides and ATRs, and holds the file as text.
6. **Hand cases** (each implementation its own, worked out by hand apart): (A) a BUY whose bar touches both levels
   (amb, −1 and +1), a SELL whose bar opens beyond its stop (sl, `aGap` 1), a BUY reaching neither (open at the last bid
   close), a half-1 trade whose tp comes after `L1` (`aCut` open at `L1`'s bid close, counted in `crossMid`); (B) a BUY
   whose target bar also sets its worst (that bar's bid low in `bMae`), a SELL never reaching its target (open at the
   last ask close), a share at size 0.25; at the next open a BUY whose entry bar's bid low reaches its stop (sl at `m`,
   `xGap` 0, `xBars = m − n`); a gold flat hour where a line breaks (no signal, no baseline); a share's last bar of a
   session (`shut`); a `.T` share's bar at 02:00 UTC followed by its bar at 03:00 UTC (`shut`), and a US share's bar
   followed one hour later by the next (`live`).
7. **The counts add up**: in every `GA`, `buy + sell = trades` and `tp + sl + amb + open = trades`, and `overlapped`,
   `sameHour` and `entryShut` at most `trades`; flow and fade of a set have the same trades and flow's `buy` is fade's
   `sell`; each `GB` has the `trades`, `buy` and `sell` of its `GA` and `tp + open = trades`; `aLive`'s trades are `a`'s
   less `entryShut`; the baseline's `BUY` and `SELL` each `judged`, `both` twice that (`aLive`: the live judged bars;
   `aNext`: the judged bars with a next bar); `RA.n`, `buy`, `sell` the set's; rows = the signal bars × 2 × the sizes;
   `aCut` set exactly on the half-1 rows; `I.trades.any` the distinct sides of the signal bars; `judged + short +
   flatSkipped +` the bars closing before the instrument's start `= bars`; `judgedH1 + judgedH2 = judged`;
   `judgedLive + judgedShut = judged`.
8. **The files read back** (MODE=synthetic): each walk written as the real files (GMO's, Dukascopy's, Yahoo's), read
   back through the real loaders; rows.csv and summary.json must equal those of the same walk computed in memory, byte
   for byte.
9. **An index** (if one is used to find a trade's exit, as research/macdfade15-spec.md's segment trees): every signal
   trade and every 97th baseline trade followed again bar by bar must give the same numbers.
10. **The data** (the real run; printed, not held by the Python, no gold or share price): GMO's files (read, fetched,
    failed, one side, crossed, repeated) and the hours between consecutive bars longer than 1 hour outside the weekend;
    gold's rows a month, the fill's counts and the flat hours; each share's bars, first and last time, and its moves
    over 15% (time and percent). The stops named above.
11. **Messages and the public log.** Every message of either implementation, on success or failure (checks 1, 5, 6, 7,
    8, 9, every stop, the data lines), names the instrument, the bar's time, the field and, for a difference, the word
    "differs". It prints a value only when the value is FX's or is a count, a time, R, pips, or a
    percent rounded to two decimals (a share's percent at full digits gives its entry back: "Files"). It never prints a
    gold or share price, a line's level or extreme, a bar's price, an entry, a target or an ATR in price units. Each
    implementation catches every error at its top level; an error it did not write itself is printed as its name
    (`error.name`, the Python's exception type) with the instrument and the time being read, never its message. The
    Python prints a difference with both values only in an `fx` or `gold` line of rows.csv whose `half` is 1 and in
    guides.csv (made-up numbers); a difference in a `shares` line of rows.csv, or in an `fx` or `gold` line whose `half`
    is 2, is printed with the line's `sym`, `openAt`, `side`, `size`
    and field and the word "differs", without the values; a difference in summary.json or null.json by its place (the
    path of keys and indices) and the word "differs" only (their half-2 numbers are not shown before every Python step
    agrees: "The run of record"). MODE=synthetic, MODE=real and MODE=null print only the data lines and the checks'
    outcomes, never a result number nor the chosen variant (MODE=null's extra walks name neither its group nor check 1's
    count of bars on them, which would tell the group apart; a walk on which check 1 reads no bar fails); result numbers are printed by MODE=print only, after the Python has agreed.

12. **The choice does not see half 2** (the real job, after the run with `END` a week earlier; the syn job on walk 1): its `selection` equals
    the main run's (`jq -cS .selection` of the two summary.json, compared as text; nothing printed but "same" or
    "differs"). The choice reads no bar after `L1`, so moving `END` inside half 2 must not move it. A difference stops
    the job.

## The walks

- **FX**: research/trend-data.ts `walk5(pair, pi, { seed: w }, LOAD_FROM, END)` (no `kind`: no drift; `pi` the pair's
  index 0 to 4), `coarsen(·, "1h")`, written as GMO's files by `writeWalk(dir, pair, { "5min": emptyBars(0),
  "15min": emptyBars(0), "1h": hourly, "4h": emptyBars(0) }, LOAD_FROM, END)` and read back through `loadTf`.
- **Gold**: a walk of its own in research/triangle.ts (research/gold.ts's cannot be imported): hours on the UTC grid
  from `LOAD_FROM` to `END` with `isPossiblyClosed(t)`, `isPossiblyClosed(t + 1 hour − 1 ms)` and `isGoldBreak(t)` all
  false; the mid moves in 60 steps an hour, each `(u − 0.5) × 4.5` dollars (`u` from mulberry32 with seed `w × 7919 +
  31`; about $10 an hour), from a made-up level far from zero (set in the code; not a gold price); the bid the path's
  open, highest, lowest and last less $0.15, the ask plus $0.15, each `Number(v.toFixed(3))`; written as dukascopy.py's
  files (one a month from `LOAD_FROM`'s to `END`'s, `status` 200, `dropped` 0, volume 1) and read back by the same
  reader. It stops if a bid low reaches 0. Its gaps (the weekend, the daily hour) go through the fill.
- **Shares**: research/stockmacd.ts `synthYahoo(sym, 1000 × w + k, 1100, END)` for share `k` (0 to 11, in order),
  written as `{SYM}.json` and read back by `barsOf`. Its walk starts on 2023-01-03 and stops at the last whole weekday
  before `END` (2023-01-03 to 2026-12-04 holds 1,024 weekdays, fewer than 1,100): 7 hourly bars a weekday (`.T` from
  00:00 UTC, US from 13:30 UTC), no holiday and no lunch break, so its labels are not the real shares' (most bars
  `live`; a `.T` bar at 02:00 UTC is `shut` by the clock rule of "The entry's label" all the same).
- **Where the files go** (each walk `walkK`): `walkK/gmo/<SYM>/1hour/{bid,ask}/<key>.json` (and the other intervals'
  files `writeWalk` makes), `walkK/duka/XAUUSD/h1/{BID,ASK}/<YYYY-MM>.json`, `walkK/yahoo/<SYM>.json`, and rows.csv and
  summary.json in `walkK`. The Python runs with `--gmo walkK/gmo --duka walkK/duka --yahoo walkK/yahoo --out walkK`,
  with the job's constants in the environment.
- **Seeds**: `SEEDS` 1 and 2 for the syn job (MODE=synthetic, its own period, research/out/triangle-syn/walk1, walk2).
  `NULL_SEEDS` 1 to 10 over the real job's own constants (MODE=null): walks 1 and 2 written as files (research/out/
  triangle-null/walk1, walk2) and read back through the real loaders, with their rows.csv and summary.json; walks 3 to
  10 in memory (the same code after the loaders; check 8 holds the two ways equal on the syn walks). `EXTRA_SEEDS` 11
  to 39: only the chosen group's instruments, in memory.
- The walks' prices are the generators', not the markets' (how far they differ was not measured). Each instrument's
  walk has its own seed: the walks' members move independently; the markets' do not.

## The workflow

.github/workflows/triangle.yml, read-only (`permissions: contents: read`), no secret, nothing written to the
repository.

- **syn**: on a push to `claude/app-confirmation-jvmk03` touching the study's files or the code they run (the files
  under "Code reused"), and by hand. Its constants: `LOAD_FROM` 2023-10-01T00:00:00Z, `START` 2024-01-01T00:00:00Z,
  `END` 2024-07-01T00:00:00Z, `MID` 2024-04-01T00:00:00Z, `SHARE_START` 2024-01-01T00:00:00Z, `SHARE_MID`
  2024-04-01T00:00:00Z, `RULES_SEEN` 2024-06-01T00:00:00Z. MODE=synthetic `SEEDS=1,2` (research/out/triangle-syn:
  walk1, walk2 and guides.csv); then the Python on each walk and on guides.csv; then check 12 on the walks:
  MODE=synthetic `SEEDS=1` with `END` 2024-06-24T00:00:00Z (research/out/triangle-syn-early) and its walk 1's
  `selection` compared with walk 1's as in the real job (made-up data: only "same" or "differs" printed all the same).
  The walk with the earlier `END` is not a strict prefix of the other: GMO's and Dukascopy's rows before it are the
  same, but synthYahoo writes a closing point after its last whole weekday and a meta naming that session, so each
  Yahoo file differs and one share bar (4063.T 2024-06-21T05:00Z on walk 1, after the shares' `L1`) differs; nothing
  the choice reads differs (checked 2026-12-08). A failure stops here.
- **real**: **only by hand** (`workflow_dispatch`; `if: github.event_name == 'workflow_dispatch'`), after syn. In order:
  the GMO caches restored as macdfade15.yml's real job restores them (and `gmo-triangle-`); the twelve Yahoo files
  fetched into research/out/yahoo (four tries, at least 1,000 timestamps; printed: the count and the first and last
  time, never a price; when a fetch fails, only the HTTP status, the byte count and `jq -c '.chart.error'`: **never the
  body**, so not stockmacd.yml's `head -c 300`, whose first 300 bytes may hold `meta.regularMarketPrice`); Dukascopy's
  hourly files fetched afresh with `python3 research/dukascopy.py --start <END's date> --end <the day before>
  --hours-from 2023-10 --workers 2 --attempts 8 --budget-minutes 30` (no minute file: the start is after the end; never
  `--report` or `--closes`, which print prices), in up to five passes: a pass fetches only the files not yet held (a
  failed file is not written) and the month in progress again, until no file failed or was not started (the closing
  JSON's `failed + notStarted` is 0), else the step stops. (The first real run, 2026-12-08 on a78a5f0, had one pass
  with four workers: Dukascopy refused 112 of 243 requests, 17 of 78 files were given up, and MODE=real stopped on
  "XAU/USD: no hourly row in 2024-06 after the join", before any result was written), then, in a step that runs always, Dukascopy's folder (dukascopy.py writes research/.cache/dukascopy)
  moved to research/out/dukascopy (`DUKA_DIR`), so no gold file is under research/.cache when the cache is saved;
  MODE=real (`--allow-net=forex-api.coin.z.com` for GMO's files read again); the GMO cache saved as
  `gmo-triangle-<run id>` (always) with the two paths `research/.cache/*` and `!research/.cache/dukascopy`, and restored
  with the same two (actions/cache's version is a hash of the path list, so a restore matches only the same list; and
  `research/.cache` with the `!` line kept everything, Dukascopy's folder included: a directory matched whole is never
  descended, so the `!` line never applies; the review of 2026-12-08); the Python on the real files; MODE=real again
  with `END` 2026-11-28T00:00:00Z and `OUT` research/out/triangle-early, and the Python on it; check 12; MODE=null (it
  reads research/out/triangle/summary.json's chosen variant); the Python on the null walks 1 and 2 and null.json; the
  artifact (null.json and the two runs' `rows-fxgold.csv`: "Files"; no data file, no walk file, no summary.json, no
  share line; when a step fails, only the `rows-fxgold-h1.csv` made so far: rows-fxgold.csv's lines of half 1); MODE=print.
- **Public logs**: nothing printed holds a gold or share price level (R, pips, dollar distances, percent rounded to
  two decimals, counts, times); check 11. The data files, rows.csv and summary.json are not uploaded.

**MODE=print** (the TypeScript), in this order:

1. The data lines (check 10), each instrument with its last bar in the run and in the run with `END` a week earlier
   (gold ends at its own last hour when Dukascopy has no file for `END`'s month yet: its two runs then differ by less
   than a week, and its week-earlier comparison spans only from the early `END` to its last bar). Every percent in
   MODE=print is shown to at most two decimals.
2. **What chance alone gives**, before any table: over the (scope, set, direction, half 1 or 2) cells at the close with
   a non-null draw (`M` of them), for each kind: "cells at pRWorst >= 97.5: X of M (about 2.5% of M with no edge;
   median over the walks: Y)", the same line for `<= 2.5`, and "outside the walks' range: Z of M (about 2 in 11 with no
   edge)" (the real hour `excess` outside the lowest and highest non-null `NA.excess` of the ten walks); then the draws'
   calibration on the walks (check 3).
3. The 36 candidates (`trades`, `crossMid`, `rCutMean`, `rCutDrawMean`, `rCutDrawSd`, `score`) and the chosen variant;
   its half-1 numbers marked "chosen on half 1 (raised by the choice)".
4. **The call**, headed "the call is on (A): take profit and stop at ATR × 1, in R; not the owner's way (no stop),
   whose (B) decides nothing": `F`'s `trades` (`buy`, `sell`), `rWorstMean` and `rWorstMix` (with the BUY and SELL baselines'
   `rWorstMean`), `excess`, `pUniform`, `pHour`, `pShift`, `aboveDraws`, `walksMax`, `walksN`, the call, and the next
   open's `pHour`; on a second line the same from `pre` ("without the weeks from RULES_SEEN on: the rules were made on
   charts from November 2026; not a second call"); `pUniform`, `pHour`, `pShift` to two decimals and `excess`, `walksMax` to six (so which side of 97.5 and which is
   larger can be read); with `walksN = 0`, "not confirmed (the walks gave no band)"; with no call to read,
   "not confirmed" and the reason in brackets (no null.json, null.json for another run, null.json holding no call, or
   its call for another variant); then the chosen variant's (B) lines
   at the close, its group, half 2, one a size, with every companion of item 5, marked "decides nothing"; the run's id
   and commit, and "the run of record is the first real run in which every Python step agrees and check 12 holds".
5. **The exploration tables**, each line marked "exploration, not a result": per scope (23), half, set and direction:
   (A) at the close: `trades` (`buy`, `sell`), `trades − overlapped` and `apartRWorstMean`, `sameHour`, `entryShut`,
   `winWorst` / `winBest`, `rWorstMean` / `rBestMean`, `rWorstMix` (with the BUY and SELL baselines' `rWorstMean`),
   `plWorstMean` / `plBestMean` in the unit, `open`, `openRSum`, `barsMedian`, `costMean` against the hour draws'
   `costDrawMean`, each kind's `excess` and `pRWorst`, `paired`; the same on one line each for `aLive` and `aNext`. (B)
   per size at the close: `trades` (`buy`, `sell`), `win` with `winMix` and `winGap`, `plMean` with `plMix` and `plGap`,
   `openPlMean` with `openPlMeanMix`, `open` (count, `openShare` with `openShareMix`, sum, worst), `maeMax`,
   `tpHoursMedian` / `tpHoursMax`, `openHoursMedian` (BUY, SELL) / `openHoursMax`, the BUY and SELL baselines' `win`
   and `plMean`, and beside them, from the run with `END` a week earlier, `plMean`, `open` and `openPlSum`; the same on
   one line each for `bLive` and `bNext`. Every (B) line says "take profit, no stop", "limit orders not filled: 0
   (every entry at the close)" (on the next-open line "(every entry at the next bar's open)") and "swap, financing and
   dividends not counted: N trade-days held (BUY a, SELL b)" (`hoursHeld / 24` of that line's own `GB`: `b`, `bLive` or
   `bNext`); on a share scope also "no spread, commission or dividend; at 0.1% the spread may be much of the
   target (not measured)".
6. The triangle line: `lines.triangle / judged` and `triangleSignalBars / signalBars`, each instrument and in all, with
   "triangle here: ① and a ④ line both drawn; the lines are not tested for converging; ② breaks are included".
7. The walks' band beside every real gap (`excess`, `paired`, `plGap`, `winGap`: the ten walks' lowest and highest),
   printed right after the number it bounds, named and at that number's decimals (winGap and its band to two decimals;
   e.g. "hour excess −0.090 (walks' hour excess −0.090..+0.019; on an edge at these digits: inside)", "plGap −3.589
   (walks' plGap −4.850..+9.240)"): rounding keeps the order, so a number inside the band never reads as outside it;
   where the number's shown digits equal an edge's, the band adds "on an edge at these digits:" and "inside", "below
   the band" or "above the band", from the unrounded numbers; `excess` is the hour draws', so the uniform and shift parts carry no
   band and the header says so; and on how many walks `aboveDraws` was true.
8. The marks of check 4.
9. When the chosen group is `shares`: the chosen variant's numbers for `tse` and `us` apart, as exploration.

## Code reused

**The TypeScript** imports: src/lib/trendGuide.ts `trendGuide`, `TREND_GUIDE` (the chart's own code: the lines are the
chart's); supabase/functions/_shared/pine.ts `pineAtr`; research/flowz-lib.ts `mulberry32`; research/trend-data.ts
`loadTf`, `quotesOf`, `walk5`, `coarsen`, `writeWalk`; research/trend-labels.ts `weekendOutOf`, `emptyBars`;
research/ownerhold-data.ts `newLoadStats`, `digitsOf`, `Source`; supabase/functions/live-chart/logic.ts `historyRead`;
supabase/functions/_shared/market-hours.ts `barFullyClosed`, `isPossiblyClosed`, `isGoldBreak`; research/stockmacd.ts
`barsOf`, `synthYahoo` (importing it runs no study: its `import.meta.main` guard); research/lib.ts's times. It copies,
as written above, research/gold.ts `readJoined` and `fillAsTwelve`.

**The Python** may reuse the earlier checks, each written apart from its TypeScript and held against it before:
research/flowz-check.py (`load_tf`, `keys_of`, `round_chart`, `js_round`, `mulberry32`, `is_market_closed`,
`bar_inside_closure`, `ms_of`, `iso`, `median`, `add_in_order`); research/macd90-check.py `js_str`;
research/stockmacd-check.py `raw_bars` (Yahoo's answer to bars; not `read_bars`, whose `END` is that study's), with the
volume-0 rule (a) of "Shares" added by the Python itself; research/macdfade15-check.py `js_json1` copied (importing that
file runs its environment checks). It may read the production code named here for the data (quotes.ts `mergeSides`,
market-hours.ts, live-chart's `historyRead` and `parseYahooChart`, analyze/price-source.ts `midCandle`), as the earlier
checks did. It does not read research/triangle.ts, src/lib/trendGuide.ts or src/test/trend-guide.test.ts. Its own: the
guide (from the steps above), the ATR, gold's reading, the labels, the follows, the draws, the summaries, the call and
the comparison.

**Run**: `python3 -I research/triangle-check.py --gmo DIR --duka DIR --yahoo DIR --out OUT` (rows.csv and summary.json
in `OUT`; in the real job `--gmo research/.cache --duka research/out/dukascopy --yahoo research/out/yahoo`), with the
constants (`LOAD_FROM`, `START`, `END`, `MID`, `SHARE_START`, `SHARE_MID`, `RULES_SEEN`, `DRAWS`) from the environment;
it holds summary.json's `meta` against them. `--guides FILE`: check 5 (b). `--null FILE --summary FILE --walks DIR`:
the null walks 1 and 2 (`DIR/walk1`, `DIR/walk2`, each checked as `--out`) and null.json (check 2). How long it takes
was not measured.

## Not measured here

- Other timeframes: only 1-hour bars (the chart draws the lines on every timeframe).
- The time between the bar's close and an order: the app's read of the chart minutes after the close, the owner seeing
  the mark, the order by hand. Every trade is in at the bar's exact close, also when the market then shuts (labelled
  `shut`); the next bar's open is the one delay measured, as a sensitivity.
- The chart zoomed or panned, another number of bars on screen, bars the chart builds from prices since its last read:
  the window is the default view's 120 closed bars.
- Inside a bar: which of the target and the stop came first (no minutes: ambiguous bars both ways); what a bar opening
  beyond a level adds or costs ((A) out at ±1 R exactly; counted).
- Prices: FX on GMO's (not the owner's broker's); gold on Dukascopy's hourly files (not Twelve Data's, which the chart
  draws, nor the minutes); shares on Yahoo's bars (no spread, no commission, no cost of a short sale, no dividend;
  whether they are adjusted for splits was not checked). Costs beyond the spread (swap, financing, dividends; (B) holds
  trades for months): not counted; the trade-days held are printed.
- Whether the trades are independent: they overlap in time (counted), and the uniform and hour draws treat them as
  independent. Whether any kind of draw fits a market's noise (the walks' calibration is on the walks only).
- The walks' members are independent; the markets' are not (the yen pairs move together, and so do the TSE shares).
- How often the call as a whole is wrong (the walks' condition alone: about 1 in 40).
- Half 2 holds the weeks the rules were made on; the second line of the call leaves them out.
- Whether ① and ④ converge (a closing triangle); the chart's ③ (srZones).
- A stop of any kind in (B); any other target.
- No email is built or sent from this.

## Choices this rule makes

The owner's plan left these open; this file settles them so that both implementations can be held to them:

1. The window is passed to `trendGuide` as an array of its own (index 0 its oldest bar), as the chart passes its
   candles; on the whole series with `from` the swing test would read bars before the window.
2. `ATR(14)` is Pine's (`pineAtr`) over the 120-bar window, its value at the newest bar: seeded inside the window,
   not on the whole series.
3. Gold from Dukascopy's hourly files only (not the minutes), fetched afresh in each run; it may end before `END`.
   Gold's filled (flat) hours are drawn but never judged: a line broken at one would be broken by time alone at a stale
   price.
4. `END` 2026-12-05T00:00:00Z for every instrument; `START` 2024-01-01 and `LOAD_FROM` 2023-10-01 (macdfade15's
   1-hour `LOAD_FROM`, so its GMO caches serve); the shares judged from `SHARE_START` 2025-02-03, so a later fetch from
   Yahoo does not move them.
5. The halves fixed now: `MID` and `SHARE_MID` the midpoints of the judged periods; they do not move with the data.
6. `any` and `triangle`: one trade a bar and side; lines broken both ways at one bar give a BUY and a SELL, counted as
   `bothSides`. `triangle` is every signal at a bar whose window holds ① and a ④ line.
7. (A): a bar touching both levels is ambiguous whatever its open; a level reached at a gap is still ±1 R (counted); an
   open trade at its R at the last bar; a trade at the last bar open at its own close.
8. (B) on 1-hour bars: in a bar the worst first, then the target; `mae` includes the bar out.
9. Prices held in whole points (`P`), as research/macdfade15-spec.md.
10. The entry at the close stays the measure; trades after which the market shuts are labelled `shut` and shown apart;
    the next bar's open is the one sensitivity of the delay.
11. Three kinds of random entries, the same BUY and SELL counts: uniform over the half's judged bars (the plan's), the
    same hour class (the spread and the hour), and one whole-day shift shared by a scope's members (the clustering and
    the members' moving together); mulberry32 seeded per (instrument or scope, half, set, direction, entry, kind);
    percentiles by mid-rank.
12. Every baseline beside a set weighted by the set's BUY and SELL counts.
13. The choice on half 1: the hour draws' standardised gap of (A)'s mean R with ambiguous bars as losses, on the cut
    follow (no bar of half 2 read), at least 100 trades. The call on half 2: all three kinds at or above the 97.5th
    percentile and the `excess` above the highest of 39 driftless walks; printed again without the weeks from
    `RULES_SEEN` on. The run of record is the first real run in which every Python step agrees and check 12 holds; the
    real job runs by hand only.
14. MODE=null (driftless walks) added to the plan's modes for check 3; the syn job on a shorter period; the run with
    `END` a week earlier.
15. Walks: FX `walk5`, gold a new walk in research/triangle.ts, shares `synthYahoo` (1,100 weekdays, cut at `END`).
16. (A) is the same for a share's four sizes (one trade); (B) a row a size.
17. The baselines at every judged bar's close (not a bar's first minute, as macdfade15's).
18. Nothing rounded in the files; so rows.csv and summary.json are not uploaded (a share's percent at full digits gives
    its entry back), and the print rounds percent to two decimals (the review of 2026-12-08).
19. A share stops the run at a bar-to-bar move over 30% (a split suspected); moves over 15% are listed.
20. The scopes `tse` and `us` (exploration only).
21. The review of 2026-12-08, before any real number (five reviewers, each finding put to a skeptic): gold's files went
    into the cache (the `!` line had no effect); a share's percent at full digits gave its entry back; a stopped run
    could show the half-2 call; the print's trade-days, bands, call header and the no-walks wording; Tokyo's pre-lunch
    bar labelled `live`; gold's week-earlier comparison. Each was settled in this file first, then in both
    implementations (the Python from this file's words), which agree again on the syn walks. One change to the Python
    (which differences it prints with values, check 11) was made by an agent that had read the TypeScript for the
    TypeScript's own fixes; it touches only what is printed, not any number held.
