# Gold's MACD fade at 100%: the 30-minute chart against the 1-hour chart, on Dukascopy's minutes

Status: a study rule, written 2026-12-11 on branch `research-goldtf` (main f0ee979, signal-alerts v53) before its code
(research/macdfadegold.ts, research/macdfadegold-check.py, .github/workflows/macdfadegold.yml) and before any number of
this rule on gold was seen. Research only: nothing here changes an email, the screen or production.

## Why

The owner (2026-12-11): 「金の判断1時間足でやるか30分足でやるかどっちが正確やと思う？ちょっと測ってみて。過去のデータから。」 —
which chart is more accurate for gold's (XAU/USD) "MACD の逆張り" emails, the 1-hour or the 30-minute one, measured on
past data. The rule is the one the emails use now (signal-alerts v49 on: 100%, `FADE_SHARE` 1), which has not been
measured on any chart (docs §8.159). Both charts are cut from the **same** minutes, judged over the **same** period.

How it is told (CLAUDE.md): the owner holds without a stop, funds unlimited. A win rate never comes alone: with it go
the P/L a trade, the largest unrealised loss of each trade (`mae`), the holding time, the trades still open at the end
with their unrealised P/L, and the orders not filled (none: in at the bar's close). With no stop and a $1.00 target the
win rate is near 100% for any entry, by construction; a result near 100% is first suspected of look-ahead (checks 2, 7).

## Constants (environment variables of both implementations; these the defaults)

| name | value | |
|---|---|---|
| `LOAD_FROM` | 2023-11-01T00:00:00Z | the first minute read (warm-up: 600 bars of either chart before `START`) |
| `START` | 2024-01-01T00:00:00Z | bars closing from here are judged |
| `END` | 2026-12-10T00:00:00Z | the last minute read opens before it; the last minute file is 2026-12-09 |
| `MID` | 2025-06-21T00:00:00Z | the halves (the midpoint of `START` and `END`, a Saturday) |
| `DUKA` | research/.cache/dukascopy | holds `XAUUSD/m1/{BID,ASK}/YYYY-MM-DD.json` (research/dukascopy.py) |
| `OUT` | research/out/macdfadegold | `OUT/twelve/`, `OUT/none/` (one per fill), `OUT/null.json` |
| `SEEDS`, `NULL_SEEDS` | 1,2 and 1..10 | the synthetic walks and the driftless walks |

Fixed (not environment): the charts `30min` (`D` = 30 minutes) and `1h` (`D` = 60 minutes); the fills `twelve` and
`none` (every run does both); `W` = 600 (macd-level.ts `LEVEL_WINDOW`), the pane 120 bars (`ZONE_BARS`); the target
$1.00 (the owner's gold choice, research/macdfade96-spec.md Q2(a): 10 pips = $1.00 an ounce); the horizons `H` = 60,
240 and 1,440 minutes; the weeks of the period `(END − START) / 7 days` = 153.43.

Points: `P(x) = Math.round(x × 1000)` (Dukascopy's prices have at most 3 decimals). Every price is held against another
in whole points; a P/L or a distance of `x` points is written in dollars as `x / 1000`.

## (a) The bars

**Minutes.** For each UTC date from `LOAD_FROM`'s to the day before `END`'s, Saturdays left out (dukascopy.py
`targets`), both `BID/<date>.json` and `ASK/<date>.json`, `{"status", "dropped", "rows": [[ms, o, h, l, c, v], ...]}`,
prices as stored (decimals), `rows` read whatever `status` says (404: none). A date missing in either folder stops the
run (`filesMissing`, the dates printed). A row is a minute stamped at its **open** (dukascopy.py: the file's start plus
the candle's seconds; research/gold.ts found the hourly files and the hours built from the minutes the same in 15,975 of
15,978 hours), so a minute `u` ends at `u + 1 minute`. A minute with no tick is not in the files (dukascopy.py drops the
feed's volume-0 fill candles): it is simply absent.
- **The join** (research/gold.ts `readJoined`, as research/triangle-spec.md "The join" writes it, on the minute files):
  per date in both folders, in date order, the ask rows put in a map by time (a later row of a time replaces an earlier
  one); each bid row in file order with the ask row of its time, then taken out of the map; a bid row with none, and
  each ask row left in the map, is `oneSide` (left out). The pairs sorted by time (stable).
- A minute whose ask close is under its bid close is left out (`crossed`). Kept: `LOAD_FROM <= u` and `u + 1 minute <=
  END`. Minute `j`: `u[j]`, bid `bo bh bl bc`, ask `ao ah al ac`.

**The chart's bars**, chart `C` of length `D`, from the kept minutes:
1. **Cut** on the UTC grid: a minute's bar opens at `floor(u / D) × D`; each side's open the first minute's, high the
   highest, low the lowest, close the last minute's; `flat` 0. A slot with no minute has no bar here.
2. **The fill.** `none`: nothing. `twelve`: research/gold.ts `fillAsTwelve` (the hours Twelve Data prices and Dukascopy
   does not; found on the app's 1-hour bars, gold.ts "THE MEASURE") with its hour replaced by `D`, copied (gold.ts, its
   `readJoined` and `quotesOf` cannot be imported: its top level runs the gold study). For each bar `i` in
   order, with `a = t[i]` and `b = t[i + 1]` (none after the last): `b − a <= D` nothing; `b − a > 24 h`: if `a` is a
   Friday (UTC), a flat bar at `h = a + D`, stepping `D`, while `h + D <= floor(a / 1 day) × 1 day + 22 h` and `h < b`
   (`friday`: the bar closes by Friday 22:00 UTC, so on `1h` the 21:00 bar, as gold.ts; on `30min` the 21:00 and
   21:30 bars); then, if `b` is a Sunday, a flat bar at `h` from `max(floor(b / 1 day) × 1 day + 17 h, a + D)`, stepping
   `D`, while `h < b` (`sunday`); otherwise, `b − a <= 3 h`: a flat bar at `h = a + D`, stepping `D`, while `h < b`
   (`weekday`: gold's daily hour off, one flat bar on `1h`, two on `30min`); otherwise nothing. A flat bar from bar `i`:
   each side's open, high, low and close all bar `i`'s close of that side; `flat` 1. On `1h` this is gold.ts's
   `FILL=twelve` exactly; on `30min` it is assumed (Twelve Data's 30-minute gold bars were never compared, docs §8.158).
3. **The weekend**: a bar for which market-hours.ts `barFullyClosed(t, D)` holds is removed (`removedWeekend`).
   `barFullyClosed(t, D)`: with `e = t + D − 1 ms`, false when `e` is a Sunday at or after 17:00 UTC; otherwise
   `isMarketClosed(t) && isMarketClosed(e)`, `isMarketClosed(x)`: a Saturday, a Friday from 22:00 UTC, a Sunday before
   21:00 UTC.
4. **As drawn**: gold.ts `quotesOf`, copied (each bar a QuoteCandle, `datetime` its ISO open, bid and ask candles), then
   live-chart/logic.ts `historyRead("XAU/USD", C, quotes, END).candles`: each field the mid `(bid + ask) / 2` (bid added
   first), rounded to 2 decimals as the chart draws gold (`Number(v.toFixed(2))`; Python: research/flowz-check.py
   `round_chart(v, 2)`). The run stops unless these are the bars one for one (count and opens).

Bar `n` (oldest first): `t[n]` its open, `T(n) = t[n] + D` its close, `c[n]` its chart close, `bc[n]`/`ac[n]` its bid
and ask close, `flat[n]`. Gold's daily hour off and the weekend need no rule of their own: Dukascopy has no minute then,
and steps 2 and 3 do what the app's Twelve Data bars do (on `1h`) or are assumed to do (on `30min`).

## (b) The signal

Bars in range (`inRange`): `T(n)` in [`START`, `END`), taken in this order: `n < 599` is `short` (the run stops if any:
the warm-up must cover it); else `w` = `c[n − 599 .. n]`, and `closeZonesAt(w)` null is `zoneless`; else a flat bar is
`flatInRange`; the rest are `judged`.
- **The rule, by the shipped code**: `_shared/macd-fade.ts` `fadeCloseEntryAt(w)` (imported, not copied): the MACD
  (12, 26, 9, Pine's EMAs) of the 600 closes; at index 599 the line `m` and the pane's `top`/`bottom` (the highest and
  lowest of the line, the signal line, the histogram and 0 over indices 480..599, macd-level.ts `zoneAt`); the same at
  598 (`Zp`: the bar before, in bar `n`'s window). Top side: `top > 0 && m >= FADE_SHARE × top`, bottom side: `bottom <
  0 && m <= FADE_SHARE × bottom`, `FADE_SHARE` 1 (so `m === top` or `m === bottom`); an entry on a side that `Z(n)` is
  at and `Zp(n)` is not; top SELL, bottom BUY; at most one side a bar. `zoneless` (a close not a finite number) stops
  the run if any.
- **Flat bars** (`flatInRange`) get the rule too (production judges Twelve Data's bar at that close), its entries
  counted as `flatSignals` (mailed / not, below) and **not traded**: their close is the last price before a break or
  the weekend, and the market is shut at their close. The baseline leaves them out too.
- **Mailed** (the production run's reads, shipped code): the run reads at `now = T + r minutes + 1 second`, `r` = 0..59
  (startWaitMs), judges the bar when signal-alerts/indicators.ts `twelveCloseDue(C, now) === T`, and does not run while
  market-hours.ts `isPossiblyClosed(now)`. A signal is mailed when some `r` passes both. This gives `r` = 1..19 on
  `30min` (`freshFor` 20 minutes) and 1..29 on `1h` (30 minutes); the Python writes it so, with `isPossiblyClosed(x)`:
  a Saturday, a Friday from 21:00 UTC, a Sunday before 22:00 UTC. Not mailed: `notMailed`, no trade.
- **An entry** is a mailed signal on a judged bar: `T0 = T(n)`, `zside`, `side`, `share0` (macd-fade.ts: `m / top` or
  `m / bottom`).
- **Nothing after `T(n)`**: the 600 bars close by `T(n)`; a bar holds only minutes that ended by its close; a flat bar
  takes an earlier bar's close; the entry price is bar `n`'s last minute's (below). Held by check 2.

## (c) The trades

Each entry gives **fade** (the email's side) and **flow** (the other side, for comparison). In at bar `n`'s **ask close
`ac[n]` for a BUY, bid close `bc[n]` for a SELL** (the spread paid; `E = P(...)`; `spread = (P(ac[n]) − P(bc[n])) /
1000`), followed on the minutes from `kFrom`, the first minute with `u >= T0` (none: the run stops), through the last
minute kept. Every entry is taken (funds unlimited): any number of trades open at once.

**(1) The owner's holding: take profit $1.00, no stop.** Target: BUY `E + 1000`, SELL `E − 1000`. In each minute in
time, first the worst against the trade (BUY `E − P(bl)`, SELL `P(ah) − E`, kept when larger, from 0), then the target
(BUY `P(bh) >= target`, SELL `P(al) <= target`): **tp**, out at the target exactly (`pl` = 1, a minute opening beyond it
too), `T` that minute's end. None through the last minute: **open**, valued at the last minute's close on the side it
goes out on (BUY `(P(bc) − E) / 1000`, SELL `(E − P(ac)) / 1000`), `T` the last minute's end. `mae` the worst `/ 1000`;
`minutes = (T − T0) / 1 minute`.

**(2) Fixed exits at the same clock times on both charts.** For each `H`: when `T0 + H > END`, `beyond` (left out of
that horizon). Else valued at the close of the last minute with `u + 1 minute <= T0 + H` (the last price known at
`T0 + H`; with no minute since the entry, bar `n`'s own last minute: the P/L is minus the spread), BUY `(P(bc) − E) /
1000`, SELL `(E − P(ac)) / 1000`. `plH` that value; **in profit** when `plH > 0`.

**(3) The baseline: the same holdings with no signal.** On each chart, every judged, mailed, non-flat bar (with a signal
or not): a BUY in at its ask close and a SELL in at its bid close, at `T0 = T(n)`, (1) and (2) exactly as above.

**(4) The flow side** is (1) and (2) on flow's trades, beside fade's.

**(5) Groups.** Per fill, chart and direction (`fade`, `flow`, `base`): `all`, `BUY`, `SELL`, `half1` (`T0 < MID`),
`half2`; the baseline also `half1BUY`, `half1SELL`, `half2BUY`, `half2SELL`. Signals a week: `entries / weeks` (and
`signals / weeks`).

**Each group's numbers `G`** (keys in this order): `trades, tp, open, winPct` (`100 * tp / trades`), `plSum, plMean,
plMedian` (all trades, open ones at their unrealised P/L), `maeMedian, maeP90, maeP99, maeMax, maeAtLeast` (`{"1",
"5", "10", "50", "100", "500"}`: trades with `mae >=` that many dollars), `tpMinutesMedian, tpMinutesP90, tpMinutesMax`
(over tp), `openPlSum, openPlWorst, openMaeMax, openMinutesMax` (over open), `h` (`{"60", "240", "1440"}`, each
`{trades, beyond, profit, profitPct, plSum, plMean, plMedian}` over the trades not beyond; `profitPct = 100 * profit /
trades`). Sums add the trades one by one from 0 in rows.csv's order (the baseline's: by `T0`, the BUY before the SELL);
a mean is the sum over the count; a median the middle value or `(a + b) / 2` of the two; P90 and P99 of `k` values the
value at rank `(9k + 9) // 10` and `(99k + 99) // 100` (1-based, ascending). Null where there is no value; a count over
no trade is 0.

**The gap, signal minus no signal, at the signal's own sides.** Gold rose over the period, so the baseline's BUYs and
SELLs differ; the baseline is weighted to the direction's sides. For a group `g` of `fade` or `flow` with `b` BUY and
`s` SELL trades (at `H`: those not beyond), and a number `X` (`winPct`, or `profitPct` / `plMean` at `H`):
`match = (b * XB + s * XS) / (b + s)`, `XB` and `XS` the baseline's `X` in its cells `BUY` and `SELL` (for `g` = `all`,
`BUY`, `SELL`), `half1BUY` and `half1SELL` (`half1`), `half2BUY` and `half2SELL` (`half2`); a term whose weight is 0
is 0 (its cell not read); a cell read with no trade, or `b + s` 0: null. **edge** = `X(g) − match`: `win` (the
owner's holding), and at each `H` `pct` (from `profitPct`) and `pl` (from `plMean`). **Δ** (`compare`) = fade's edge on
`30min` less fade's edge on `1h`, for `all`, `half1`, `half2`: `win`, and at each `H` `pct` and `pl` (null when either
is).

## Files (no price level in any of them)

`OUT/<fill>/rows.csv`, one row a fade or flow trade, ordered by `T0`, then `30min` before `1h`, then fade before flow:
`chart,dir,open,T0,zside,side,spread,share0,result,T,pl,mae,minutes,pl60,pl240,pl1440` (times as `2024-01-02T03:30:00Z`;
numbers as JavaScript's `String()`; `plH` empty when beyond). The header first; every line ends with `\n`.

`OUT/<fill>/summary.json` (`JSON.stringify(x, null, 1)`, no newline at the end):
```
{ meta: { loadFrom, start, end, mid, fill, tpUsd: 1, horizons: [60, 240, 1440], fadeShare, window: 600, pane: 120,
          reads: { "30min": [1, 19], "1h": [1, 29] } },
  data: { files, emptyFiles, oneSide, crossed, minutes, shortDays },
  charts: { "30min": CH, "1h": CH },
  compare: { win: { all, half1, half2 }, "60": CMP, "240": CMP, "1440": CMP } }
CH  = { bars, flat: { friday, sunday, weekday }, removedWeekend, inRange, short, zoneless, flatInRange, judged,
        flatSignals: { mailed, notMailed }, signals, entries, notMailed, top, bottom, entriesPerWeek, baseEntries,
        fade: GR, flow: GR, base: GR + { half1BUY, half1SELL, half2BUY, half2SELL }, edge: { fade: ED, flow: ED } }
GR  = { all, BUY, SELL, half1, half2 } of G;   ED = the same keys, each { win, "60": {pct, pl}, "240": …, "1440": … }
CMP = { all: {pct, pl}, half1: {pct, pl}, half2: {pct, pl} }
```
`data`: the minute files read and those with no row (`emptyFiles`), `oneSide`, `crossed`, the minutes kept, and
`shortDays` `[[date, minutes], …]`: each date other than a Sunday with under 1,000 minutes kept (holidays, early closes,
or a file cut short: printed for the reader, not a stop). `signals = entries + notMailed` (judged bars only).

`OUT/null.json` (MODE=null): `{ meta: <summary meta less fill> + { seeds }, walks: [ { seed, twelve: NW, none: NW } ] }`,
`NW = { "30min": { entries, winPct, edge: ED restricted to all, half1, half2 }, "1h": …, compare: <as summary> }`.

Every field is a count, a time, a ratio (`share0`, percentages) or a dollar difference; none is a price. Check 8 holds it.

## (d) Checks

Run in MODE=synthetic (two walks and the hand cases) before any real run, and those marked *real* again in MODE=real
before anything is written. A failed check stops the run; nothing but the check's name and counts is printed.

**The walks.** research/flowz-lib.ts `mulberry32(seed × 7919 + 31)`; every minute `u` from `LOAD_FROM` to `END` with
neither `isPossiblyClosed(u)` nor market-hours.ts `isGoldBreak(u)`; `x` starts at **50,000** (made up: far from any
gold price); each minute `o = x`, then 10 steps `x += (rnd() − 0.5) × 1.2` (high and low kept), so about gold's median
hourly range in 2026 ($14, research/gold.ts); bid = each of `o, high, low, x` − 0.175, ask + 0.175 (spread $0.35),
`Number(v.toFixed(3))`; the walk stops if a price leaves [30,000, 70,000]. No drift. Planted on every walk (written so
in its files, so the walk in memory and the walk read back are one): with `q = floor(u / 30 min)`, `v = u / 1 min`, the
first rule that holds: both sides removed for the whole half hour when `q % 211 == 5` (a slot with no minute: a flat
`30min` bar under `twelve`); removed (no tick) when `v % 37 == 3`; the ask row removed (one side) when `v % 101 == 7`;
the ask close set to the bid close − 0.01 (crossed) when `v % 307 == 11`; and the first Wednesday on or after `START + 14
days` written as empty files (`status` 404, no row; a day with no fill). The walks give gold's hours, the daily break
and the weekend as market-hours.ts has them; Dukascopy's own may differ by an hour (Friday in New York's winter).

1. **Hand cases** (research/macdfadegold.ts `handCases`; the Python's `hand_cases` worked out apart, by hand):
   (a) *bars*: minute files written by hand (level 50,000) over a Thursday to Monday in New York's winter and one in its
   summer, with a missing minute, a half hour with no minute, a one-sided and a crossed minute, the daily hour off, the
   Friday close and the Sunday open: both charts' bars (opens, `flat`, bid and ask OHLC, the chart close) under both
   fills, against a table written by hand. (b) *the follow*: a BUY whose tp minute also sets its `mae` (the worst first);
   a BUY through a minute that opens beyond the target (pl exactly 1); a SELL never reaching it (open, at the last ask
   close); a horizon with no minute since the entry (P/L minus the spread); a horizon whose last minute ends exactly at
   `T0 + H` (included). (c) *the planted signal*: closes `c_k = 50000 − 0.02·k²` for `k` = 0..799, then `c_k = c_799 +
   0.02·(k − 799)²` for `k` = 800..1199, each `Number(v.toFixed(2))`: through the shipped function bar by bar (`n` =
   599..1199), **exactly one entry: a SELL at `n` = 928, `share0` 1** (the line strictly falling stays at the bottom;
   once at the top while rising, it stays); the closes mirrored (`Number((100000 − c_k).toFixed(2))`) give exactly one
   BUY at 928. The Python's own MACD gives the same. (Run against the shipped function in the development container,
   2026-12-11.) (d) *the reads*: on 2024-01-12 (a Friday) and 2024-01-14 (a Sunday), bars closing Friday 20:30, 21:00,
   21:30 and Sunday 21:30, 22:00, 22:30 on `30min` (mailed: Friday 20:30, Sunday 22:00 and 22:30) and Friday 20:00,
   21:00, 22:00 and Sunday 21:00, 22:00, 23:00 on `1h` (mailed: Friday 20:00, Sunday 22:00 and 23:00), from the shipped
   `twelveCloseDue` and `isPossiblyClosed` (the same, 2026-12-11).
2. **Look-ahead** (*real*): on each chart, for the entries at 10%, 35%, 60% and 85% of its entries in time and four
   baseline bars the same way, under both fills: (i) every minute at or after `T0` removed, and (ii) every price of every
   minute at or after `T0` moved by +$300 (bid and ask): the bars up to `n` (opens, `flat`, bid, ask, chart closes) bit
   for bit, the signal at `n` (none or the same side and `share0`) and the entry price are unchanged; (iii) every price
   at or after `T0 + H` moved: that trade's `plH` unchanged; at or after a tp trade's `T` moved: its result, `T`, `pl`,
   `mae` unchanged.
3. **Files read back**: each walk written as dukascopy.py's files (`OUT/walkK/duka/XAUUSD/m1/...`), read back through
   the real loader: rows.csv and summary.json byte for byte the walk's in memory (both fills).
4. **The shipped code** (*real*; as research/macdfade-prod-check.ts, here inside the study since it imports the
   function): the run stops unless `FADE_SHARE === 1`, `LEVEL_WINDOW === 600`, `ZONE_BARS === 120`, `freshFor("30min")`
   is 20 minutes and `freshFor("1h")` 30; at every judged and flat bar `closeZonesAt(w)` equals bit for bit `zoneAt(
   macd(w), 599)` and `zoneAt(macd(c[n − 599 .. n − 1]), 598)`; and the Python's entries (written from this text) are
   the study's row for row (check 7).
5. **The follow, two ways** (*real*): both implementations may find the tp minute and the range extremes with an index
   (a sparse table or a segment tree over `P(bh)`, `P(al)`, `P(bl)`, `P(ah)`); every fade and flow trade and every
   97th baseline trade is followed again minute by minute and must be equal.
6. **The counts** (*real*): `inRange = short + zoneless + flatInRange + judged`; `signals = entries + notMailed`; fade
   and flow the same entries, fade's BUY flow's SELL; `tp + open = trades` and `BUY + SELL = half1 + half2 = all` in
   every group; the baseline `2 × baseEntries` trades, BUY and SELL one an entry each; `h[H].trades + h[H].beyond =
   trades` at each `H`; `bars` = the cut bars + the flat bars − `removedWeekend`.
7. **The Python** (research/macdfadegold-check.py, the standard library only, written from this text without reading
   research/macdfadegold.ts; it may reuse research/macd90-check.py `zones_of`, `zone_ref`, `js_str`, `js_div` and
   research/flowz-check.py `round_chart`, as research/macdfade15-check.py does): from the same minute files it rebuilds
   the bars, the signals, the trades, the baseline and every number, both fills, runs its own hand cases (1a to 1d) and
   checks 5 and 6, and holds rows.csv cell by cell (text equal; numbers `==` as doubles) and summary.json field by field
   (keys and order too). It exits 0 only when all agree (last line `PYTHON AGREES`); else the first 20 differences by
   row and field. On walks 1 and 2 in the syn job and on the real files in the real job, **before anything is printed**.
8. **No level** (MODE=synthetic): in walks 1 and 2's rows.csv and summary.json, every number other than the counts and
   minutes fields is under 20,000 in absolute value (the walks' prices are 30,000 to 70,000), and no field name is a
   price's (`entry`, `target`, `exit`, `close`). In MODE=real nothing prints a price: the data lines are counts and
   dates; never dukascopy.py `--report` or `--closes` (they print prices).
9. **Driftless walks** (MODE=null, `NULL_SEEDS`): the walks above over the real `LOAD_FROM`..`END`, through the same
   code, both fills: on them no signal can beat no signal, so their edges and Δs are the noise of the real ones. Ten
   walks give a range, not a test: a gap with no edge at all falls outside the range of ten about 2 times in 11. The
   walks' price moves are the generator's, not gold's.

## (e) The workflow (.github/workflows/macdfadegold.yml, "Research macdfadegold")

On push to `claude/app-confirmation-jvmk03` with paths `research/macdfadegold*` and the workflow itself, and by
`workflow_dispatch`. `permissions: contents: read`; `concurrency: macdfadegold` (no cancel). Deno v2.9.6. Read-only:
public files fetched; nothing written to the repository; no secret. The repository and its logs are public: **no step
prints a gold price level** (counts, percentages to 2 decimals, dollar P/L and move sizes, durations, dates only).

- **syn** (60 min; `LOAD_FROM` 2023-11-01, `START` 2024-01-01, `END` 2024-04-01, `MID` 2024-02-15T12:00:00Z: New York's
  winter and summer, the walks' weekends and breaks): `MODE=synthetic` (hand cases, walks 1 and 2 in memory and read
  back, checks 1 to 8; `OUT` research/out/macdfadegold-syn), then the Python on each walk's files and rows
  (`--duka OUT/walkK/duka --out OUT/walkK`). On failure only the walks' rows.csv and summary.json are uploaded.
- **real** (needs syn; 355 min; the constants above):
  1. `actions/cache/restore` path `research/.cache/dukascopy`, key `dukascopy-xau-none`, restore-keys `dukascopy-xau-`
     (as gold.yml; the same path list, so gold.yml's caches are found; they may be gone after 7 days unused).
  2. Fetch (step timeout 240 min): `python3 research/dukascopy.py --start 2023-11-01 --end 2026-12-09 --workers 2
     --attempts 8 --budget-minutes 45` in passes (up to 5, a wait of `pass × 60` s between), as triangle.yml, until a
     pass's closing JSON has `failed + notStarted` 0 (about 1,946 files if nothing is kept; a kept file is not fetched
     again). No `--hours-from`, `--report` or `--closes`. dukascopy.py prints each file's path and HTTP statuses only.
  3. `if: always()`: `actions/cache/save`, path `research/.cache/dukascopy`, key
     `dukascopy-xau-${{ github.run_id }}-${{ github.run_attempt }}` (a re-run keeps the run id; the attempt makes each
     attempt's key new, so what it fetched is saved too; step 1's prefix restores the newest).
  4. Every date held: the expected names absent from either folder counted; if any, the count and the first 20 dates
     are printed and the job stops ("run the workflow again: the cache keeps what was fetched").
  5. `MODE=real` (no network; `--allow-read=. --allow-write=research/out --allow-env`): the data lines (counts and
     dates), checks 2 and 4 to 6, `OUT/{twelve,none}/{rows.csv,summary.json}`; no result printed.
  6. The Python on `research/.cache/dukascopy` and `OUT` (check 7).
  7. `MODE=null` (`NULL_SEEDS` 1..10): `OUT/null.json`.
  8. `MODE=print`, only after 6 passed and only when null.json's `meta` (less `seeds`) is summary.json's (less `fill`):
     the numbers of (f), the verdict worked out mechanically, sha256 of each file.
  9. Upload `OUT/{twelve,none}/*` and `OUT/null.json` (no price in them), 30 days; never the minute files.

## (f) The answer to the owner (fixed before any real number is seen)

**What decides "more accurate".** Accurate = the price goes the way the email says more often than it does with no
signal, on the same chart, at the same clock horizon. For each `H`: `Δpct(H)` = fade's edge `pct` on `30min` less on
`1h` (`compare`, fill `twelve`).
- **The 30-minute chart is more accurate** when at every `H` (1, 4 and 24 hours): `Δpct(H)` (`all`) is above the
  highest of the ten driftless walks' `Δpct(H)`, and `Δpct(H)` is above 0 in `half1` and in `half2`.
- **The 1-hour chart is more accurate** in the mirror case (below the walks' lowest at every `H`, below 0 in both
  halves).
- **Otherwise: not told apart** on this data. The answer then says so, and does not name a chart as more accurate.
- Beside it, for each chart: whether the fade is **better than no signal** (its `pct` edge above the walks' highest at
  every `H`), and the dollar edges (`pl`), which do not decide.
- The verdict is fill `twelve`'s (on `1h` the bars nearest the app's); fill `none`'s verdict is printed beside it. When
  the two differ, the answer says the result depends on how the break and pre-open bars are cut, which is not known on
  the 30-minute chart.

**What the owner also gets (the owner's own measure, 2026-11-19: the higher win rate).** For each chart and fill: the
owner's holding (take profit $1.00, no stop, funds unlimited, every mailed signal taken): win rate with P/L a trade
(mean, median), `mae` (median, P90, P99, max, and the counts at $1 / 5 / 10 / 50 / 100 / 500), time to the target
(median, P90, longest), the trades still open at `END` (count, unrealised P/L sum and worst, the longest held), orders
not filled (0), and the same for flow and for the baseline; Fisher's exact test (two-sided) on tp / open between the two
charts' fade (the trades overlap, so the real evidence is weaker); signals a week, `notMailed` and the flat-bar signals;
everything by side and by half. The win rate is near 100% on both charts and on the baseline by construction (a $1.00
target against a median hourly range of about $14): it is told, said to be so, and does not decide. If it and the
verdict point different ways, the answer says so.

**What it cannot tell.**
- Production reads Twelve Data's bars; these are Dukascopy's (the 1-hour close $0.87 from Twelve Data's at the median,
  research/gold.ts). Twelve Data's 30-minute gold bars, and its flat bars at the break and before Sunday's open on the
  30-minute chart, were never compared. A signal here may fall on another bar in production.
- Flat-bar signals are emails in production but are not traded here (counted only). Twelve Data's flat bars can pull the
  line off the pane's edge and put it back at the next bar: a re-entry after each break that fill `none` does not have.
- The time from the close to the owner's order (the email is sent 1 to 19 minutes after a 30-minute close, 1 to 29
  after a 1-hour one) and the price then; costs beyond Dukascopy's spread (financing of trades held for months).
- One period, 2024 to 2026, in which gold rose strongly (the sides are shown apart); not the future.
- Trades overlap and are not independent; ten driftless walks give a range, not a test.
