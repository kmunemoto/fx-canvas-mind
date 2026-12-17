// #113: the live chart — five pairs, the app's own drawing, RSI + SAR and
// the GA-style rule marked on it.
//
// The request (2026-09-25): 「リアルタイムのチャートを表示するようにできる？
// 5パターンぐらいでいい」, then, asked what the five were and how to build it:
// five currency pairs, drawn by the app (not an embedded TradingView chart),
// so the app's signals can sit on it.
//
// Two reads, both from GMO Coin's public API (no key, the feed every signal
// is settled on):
//   * bars: the last READ_BARS closed bars and the one forming, bid/ask, read
//     for RSI + SAR and the GA-style rule exactly as the analysis and the
//     alerts read them (closed bars only). The client asks again when a bar
//     closes.
//   * ticker: one request for every pair's bid and ask now. The client asks
//     every few seconds and moves the forming bar with it.
//
// Everything here is Deno-free: src/test/live-chart.test.ts imports it.

import { parseCandles, type Candle } from "../analyze/indicators.ts";
import { barFullyClosed, barInsideClosure, isMarketClosed, isPossiblyClosed } from "../_shared/market-hours.ts";
import { chartRsiSar, readRsiSar } from "../analyze/rsisar.ts";
import { chartGainz, readGainz } from "../analyze/gainz.ts";
import { barOpenMs } from "../analyze/state.ts";
import { fetchRecentQuotes, midCandle } from "../analyze/price-source.ts";
import { fetchYearQuotes } from "../signal-alerts/logic.ts";
import {
  GMO_HOST,
  GMO_INTERVALS,
  GMO_SYMBOLS,
  dateKeys,
  jstDayKey,
  jstYearKey,
  klineUrl,
  mergeSides,
  parseKlines,
  usableBars,
  type Fetcher,
  type QuoteCandle,
} from "../track-outcomes/quotes.ts";
import { dowTheory } from "../_shared/dow.ts";
import { STOCK_INTERVALS, isStock, stockDecimals, type StockCandle } from "./stocks.ts";

// #127: and gold (XAU/USD), which GMO does not carry — see "gold" below.
// #153: every pair GMO serves (all 21 are among the owner's broker's, 楽天FX),
// in that broker's order, then gold. #154: and 15 of the broker's other 17
// pairs, read as gold is (see "the broker's pairs GMO does not serve"
// below); CNH/JPY and CNH/HKD have no feed here (docs §8.66). The broker's
// other commodities are not added (the owner's choice, docs §8.65).
// #175: only the yen pairs, and gold (「通貨のペアを円とどれかだけにして」,
// the whole app, 「金は残す」; docs §8.86): the broker's 17 yen pairs that
// are read here, in its order (12 from GMO, 5 read as gold is), then gold.
// #177: and EUR/USD again (「ユーロドル追加して」, docs §8.88), in its place
// in the broker's order, from GMO. #178: and AUD/USD again (「豪ドル/ドル、
// 追加して」, docs §8.89), likewise. #180: and USD/CAD again (「ドルカナダ
// ドルも追加して」, docs §8.91), in its place, read as gold is (as #154 had it).
export const LIVE_PAIRS = [
  "USD/JPY", "EUR/JPY", "GBP/JPY", "AUD/JPY",
  "EUR/USD", "AUD/USD", "MXN/JPY", "NZD/JPY",
  "ZAR/JPY", "CAD/JPY", "CHF/JPY", "TRY/JPY",
  "USD/CAD", "HKD/JPY", "SGD/JPY", "NOK/JPY",
  "HUF/JPY", "SEK/JPY", "PLN/JPY", "CZK/JPY",
  "XAU/USD",
] as const;
// #146: and the 5-minute chart, for every pair (「1分足と5分足を追加して、
// 全てのペアに」). #181: the broker's (楽天FX) bar timeframes, in its menu's
// order (「足の種類、これだけ追加して」, with its menu: 1・2・3・4・5・10・
// 15・30分足, 1・2・4・8時間足, 日足, 週足, 月足 and TICK, docs §8.92) — TICK
// is not a bar of a fixed length and is not one of these. The emails keep
// their own lists (signal-alerts INDICATOR_INTERVALS, ALERT_INTERVALS).
export const LIVE_INTERVALS = [
  "1min", "2min", "3min", "4min", "5min", "10min", "15min", "30min",
  "1h", "2h", "4h", "8h", "1day", "1week", "1month",
] as const;

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const LIVE_STEP_MS: Record<string, number> = {
  "1min": MIN,
  "2min": 2 * MIN,
  "3min": 3 * MIN,
  "4min": 4 * MIN,
  // #129: read for the Dow theory panel; #146: charted too
  "5min": 5 * MIN,
  "10min": 10 * MIN,
  "15min": 15 * MIN,
  "30min": 30 * MIN,
  "1h": HOUR,
  "2h": 2 * HOUR,
  "4h": 4 * HOUR,
  "8h": 8 * HOUR,
  "1day": DAY,
  "1week": 7 * DAY,
  // #181: a month is not one length. This is the longest, for the questions
  // a length answers whichever month it is (a bar this long always holds
  // trading hours: market-hours barFullyClosed); when a month's bar closes
  // is barEndMs's.
  "1month": 31 * DAY,
};

// #181: when a bar that opened at `openMs` closes: its open and its length,
// and for a month's bar the next month's open at the same time of day — GMO
// stamps a month at 06:00 JST on its first day (21:00 UTC the day before,
// measured 2026-10-02: USD_JPY 1month 2026 opens 2025-12-31T21:00Z,
// 2026-01-31T21:00Z, ..., 2026-09-30T21:00Z), Twelve Data on the 1st, read
// as 00:00 UTC (docs §8, the weekend bars: 「本番の月足は 1 日始まり」).
// NaN for a timeframe the chart does not have.
export const barEndMs = (interval: string, openMs: number): number => {
  if (!Number.isFinite(openMs)) return Number.NaN;
  if (interval === "1month") {
    // the month the bar is of: GMO's open is 3 hours before the 1st (UTC)
    const d = new Date(openMs + 12 * HOUR);
    const start = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1) + (openMs - start);
  }
  const step = LIVE_STEP_MS[interval];
  return step === undefined ? Number.NaN : openMs + step;
};

// ---- #181: the timeframes the feeds do not serve as they are ------------------------------
//
// GMO's files (read 2026-10-02 from GitHub's runners, USD_JPY BID; docs
// §8.92): 10min and 30min are day files (YYYYMMDD) on GMO's 06:00 JST day,
// 8hour, 1week and 1month year files (YYYY); 2min, 3min, 4min and 2hour it
// answers 404. Its 8-hour bars open at 0, 8 and 16 UTC, as its 4-hour ones at
// 0, 4, 8 ... UTC (a week's opening hours are in the Sunday 16:00 / 20:00 UTC
// bar), its weeks at 21:00 UTC on Saturday (06:00 JST Sunday), its months at
// 06:00 JST on the 1st. So 2min, 3min and 4min are made of its 1-minute bars,
// and 2h of its hourly ones on the even UTC hours, the grid its 4- and 8-hour
// bars are on. GMO's old timeframes are read as they always were
// (GMO_INTERVALS, fetchLiveQuotes); only these go the way below.
//
// Twelve Data (the 7 symbols GMO does not serve): its 1min, 5min, 15min, 1h,
// 4h and 1day are read as before, and 1week and 1month as they are (the
// analysis asked it for both). The rest are made of the bars read and kept
// for a shorter timeframe (its row in live_chart_fallback, read again when a
// bar of the longer one has closed since), so a read for them is that
// timeframe's read and counts against its daily cap (TWELVE_CAPS): 2, 3 and 4 minutes
// of 1-minute bars, 10 minutes of 5-minute bars, 30 minutes of 15-minute
// bars, 2 hours of hourly bars on the odd UTC hours and 8 hours of its 4-hour
// bars from 21:00 UTC — the grid its 4-hour bars are on (01, 05, 09 ... UTC,
// measured on the stored bars, docs §8.67).
export interface BuiltFrom {
  // the timeframe read, in the app's spelling
  base: string;
  // how many of its bars make one; 1: read as it is
  of: number;
  // the grid's offset from the UTC epoch's (whole hours of the day)
  offsetMs: number;
}
export interface ChartGmoSpec extends BuiltFrom {
  // GMO's own name for the file read, and how it is keyed
  name: string;
  key: "day" | "year";
}
export const CHART_GMO: Record<string, ChartGmoSpec> = {
  "2min": { name: "1min", key: "day", base: "1min", of: 2, offsetMs: 0 },
  "3min": { name: "1min", key: "day", base: "1min", of: 3, offsetMs: 0 },
  "4min": { name: "1min", key: "day", base: "1min", of: 4, offsetMs: 0 },
  "10min": { name: "10min", key: "day", base: "10min", of: 1, offsetMs: 0 },
  "30min": { name: "30min", key: "day", base: "30min", of: 1, offsetMs: 0 },
  "2h": { name: "1hour", key: "day", base: "1h", of: 2, offsetMs: 0 },
  "8h": { name: "8hour", key: "year", base: "8h", of: 1, offsetMs: 0 },
  "1week": { name: "1week", key: "year", base: "1week", of: 1, offsetMs: 0 },
  "1month": { name: "1month", key: "year", base: "1month", of: 1, offsetMs: 0 },
};
export const isChartGmoInterval = (interval: string): boolean => CHART_GMO[interval] !== undefined;

// The timeframes Twelve Data is asked for, by their names there. Nothing
// else is ever sent to it: a name it does not know would still take the
// day's read and bring no bars.
export const TWELVE_SERVED = ["1min", "5min", "15min", "1h", "4h", "1day", "1week", "1month"] as const;
export const isTwelveServed = (interval: string): boolean => (TWELVE_SERVED as readonly string[]).includes(interval);
export const TWELVE_BUILT: Record<string, BuiltFrom> = {
  "2min": { base: "1min", of: 2, offsetMs: 0 },
  "3min": { base: "1min", of: 3, offsetMs: 0 },
  "4min": { base: "1min", of: 4, offsetMs: 0 },
  "10min": { base: "5min", of: 2, offsetMs: 0 },
  "30min": { base: "15min", of: 2, offsetMs: 0 },
  "2h": { base: "1h", of: 2, offsetMs: HOUR },
  "8h": { base: "4h", of: 2, offsetMs: 5 * HOUR },
};
// What is read from Twelve Data for a timeframe: its own bars, or the
// shorter ones it is made of
export const twelveSourceOf = (interval: string): BuiltFrom => TWELVE_BUILT[interval] ?? { base: interval, of: 1, offsetMs: 0 };

// The grid a built timeframe's bars are made on, moved to where the shorter
// bars read actually open (the newest of them): Twelve Data's 4-hour bars
// were measured opening at 01, 05 ... UTC in Sydney's winter and New York's
// summer, and whether they move with daylight saving is not known (gold's
// research, research/gold.ts). Two of them make an 8-hour bar whichever hour
// they open on, and a bar is never made of parts of two. TWELVE_BUILT's
// offset where the bars say nothing.
export const twelveBuiltOffset = (interval: string, bars: ReadonlyArray<{ datetime: string }>): number => {
  const from = TWELVE_BUILT[interval];
  if (!from) return 0;
  const baseLen = LIVE_STEP_MS[from.base];
  const last = bars[bars.length - 1];
  const t = last ? barOpenMs(last.datetime) : Number.NaN;
  if (baseLen === undefined || !Number.isFinite(t)) return from.offsetMs;
  const phase = ((t % baseLen) + baseLen) % baseLen;
  return from.offsetMs + ((((phase - from.offsetMs) % baseLen) + baseLen) % baseLen);
};

// How many bars a read of a timeframe asks Twelve Data for. A read costs one
// credit whatever the number (§8.87), so the 1-minute one reads enough for
// the 3- and 4-minute charts made of it to reach back past the fixed start
// of Q-Trend and ULTRA (ANCHOR_WINDOW, 600 bars, and the chart's 120): 3,000
// one-minute bars are 750 four-minute ones. The chart's own reads of the
// 1-minute bars use the newest TWELVE_CHART_BARS of them, as before.
export const TWELVE_1MIN_BARS = 3000;
export const twelveReadBars = (interval: string): number => (interval === "1min" ? TWELVE_1MIN_BARS : GOLD_BARS);

// The open of the bar of length `lenMs` an instant falls in, on the grid
// `offsetMs` from the epoch's
export const bucketOpenMs = (ms: number, lenMs: number, offsetMs: number): number =>
  Math.floor((ms - offsetMs) / lenMs) * lenMs + offsetMs;

// Bars of `lenMs` made of shorter ones, oldest first: each the first one's
// open, the highest high, the lowest low and the last one's close, stamped
// with its own open by `stampOf`. The first is left out: the bars read may
// begin partway into it, and a bar short of its start would be drawn as
// whole. A bar that has a gap (no shorter bar while the market was shut, or
// none was traded) is made of those there are.
const buildBars = <T>(
  items: readonly T[],
  timeOf: (x: T) => number,
  lenMs: number,
  offsetMs: number,
  make: (group: T[], openMs: number) => T,
): T[] => {
  const groups: Array<{ open: number; items: T[] }> = [];
  for (const x of items) {
    const t = timeOf(x);
    if (!Number.isFinite(t)) continue;
    const open = bucketOpenMs(t, lenMs, offsetMs);
    const last = groups[groups.length - 1];
    if (last && last.open === open) last.items.push(x);
    else groups.push({ open, items: [x] });
  }
  return groups.slice(1).map((g) => make(g.items, g.open));
};
const joined = (group: Candle[], datetime: string): Candle => ({
  datetime,
  open: group[0].open,
  high: Math.max(...group.map((c) => c.high)),
  low: Math.min(...group.map((c) => c.low)),
  close: group[group.length - 1].close,
});
// Twelve Data's candles ("YYYY-MM-DD HH:mm:ss", UTC), as they are stamped
export const buildCandles = (bars: readonly Candle[], lenMs: number, offsetMs: number): Candle[] =>
  buildBars(bars, (c) => barOpenMs(c.datetime), lenMs, offsetMs, (g, open) => joined(g, utcStamp(open)));
// GMO's bid and ask bars (ISO, as parseKlines stamps them), each side alike
export const buildQuotes = (bars: readonly QuoteCandle[], lenMs: number, offsetMs: number): QuoteCandle[] =>
  buildBars(bars, (q) => Date.parse(q.datetime), lenMs, offsetMs, (g, open) => {
    const at = new Date(open).toISOString();
    return { datetime: at, bid: joined(g.map((q) => q.bid), at), ask: joined(g.map((q) => q.ask), at) };
  });

// Closed bars read (the alerts read the same number) and bars drawn
export const READ_BARS = 200;
export const CHART_BARS = 120;
// #124: closed bars read for the chart's history — the candles before the
// ones drawn, which Zone Shift's 200-bar average needs before its first
// value. Asked for only while that indicator is on, and apart from the
// bars above, so the signals read exactly what they did.
export const HISTORY_BARS = 600;

export const isLivePair = (v: unknown): v is string => typeof v === "string" && (LIVE_PAIRS as readonly string[]).includes(v);
export const isLiveInterval = (v: unknown): v is string => typeof v === "string" && (LIVE_INTERVALS as readonly string[]).includes(v);

// ---- #127: gold -----------------------------------------------------------------------
//
// The request (2026-09-26), with a TradingView chart of 金CFD (US$/oz):
// 「金cFDを追加して」. GMO's FX feed has no gold (its /symbols lists 21 FX
// pairs), so gold's chart has its own two reads:
//   * bars: Twelve Data's XAU/USD ("Gold Spot / US Dollar", on the Basic
//     plan: its symbol_search with show_plan says so), kept in
//     public.live_chart_fallback and read again once a bar has closed since;
//   * price: Swissquote's public quotes (no key), every few seconds with the
//     FX ticker, moving the forming bar as GMO's price does for the pairs.
// #146: every timeframe, the 1- and 5-minute ones too (they had been left
// out for the key's daily allowance; see "Twelve Data's day" below).
export const GOLD = "XAU/USD";
export const isGold = (pair: string): boolean => pair.toUpperCase() === GOLD;
export const GOLD_INTERVALS = LIVE_INTERVALS;
// #389: a share, the timeframes Yahoo has as they are (stocks.ts)
export const intervalsFor = (pair: string): readonly string[] =>
  isStock(pair) ? STOCK_INTERVALS : isGold(pair) ? GOLD_INTERVALS : LIVE_INTERVALS;

// ---- #146: Twelve Data's day ---------------------------------------------------------
//
// The key allows 800 reads a day (its day ends at 00:00 UTC, 9:00 in
// Japan) and eight a minute. Gold's bars are read again once a bar has
// closed, so a 1-minute chart left open all day would read 1,440 times and
// a 5-minute one 288 — the key's day gone by the afternoon, and with it
// every gold chart and the pairs' fallback while GMO is down. So the live
// chart counts its reads (public.twelve_data_usage, the UTC day's count)
// and stops reading for a timeframe once the count reaches that
// timeframe's cap: the 1-minute one first, the 5-minute one next, the rest
// last. Past its cap a chart shows the bars it last read and says so. The
// 80 left under the key's 800 are for the other functions' reads (the
// analysis's, now rare), which are not counted here.
export const TWELVE_DAILY_LIMIT = 800;
export const TWELVE_CAPS: Record<string, number> = { "1min": 450, "5min": 600 };
export const TWELVE_CAP_REST = 720;
export const twelveCapFor = (interval: string): number => TWELVE_CAPS[interval] ?? TWELVE_CAP_REST;
// Bars read at once: enough for the chart, its signals and Zone Shift's history
// (#154: for every pair read as gold is). #176: and the Zero-lag TEMA's deep
// history (DEEP_HISTORY_BARS, below), 800 before: a read costs Twelve Data
// one credit whatever the number of bars (its "Credits" article, read
// 2026-10-01: "/time_series ... (1 credit) * (3 symbols) = 3 credits")
export const GOLD_BARS = 1400;
// #176: the newest of them the chart's own reads use (its bars and signals,
// the other indicators' history, the Dow reading), as many as they read
// before (the newest 800 of a read of 1,400 are a read of 800), so nothing
// but the Zero-lag TEMA reads deeper
export const TWELVE_CHART_BARS = 800;
// Stored gold bars (#154: any pair's read as gold is) are fresh while no bar
// has closed since they were read (a bar opens on the UTC grid of its
// length, as Twelve Data's do); while the market may be shut, for
// FALLBACK_TTL_MS
export const goldFresh = (fetchedAtMs: number, nowMs: number, interval: string, marketShut: boolean): boolean => {
  const step = LIVE_STEP_MS[interval];
  if (!Number.isFinite(fetchedAtMs) || step === undefined) return false;
  if (marketShut) return nowMs - fetchedAtMs < FALLBACK_TTL_MS;
  return fetchedAtMs >= Math.floor(nowMs / step) * step;
};

// #181: the stored bars a longer timeframe is made of (TWELVE_BUILT) are
// fresh while none of its own bars has closed since they were read, on its
// own grid; while the market may be shut, as goldFresh
export const builtFresh = (
  fetchedAtMs: number,
  nowMs: number,
  interval: string,
  marketShut: boolean,
  // the grid the bars are made on (twelveBuiltOffset)
  offsetMs: number = TWELVE_BUILT[interval]?.offsetMs ?? 0,
): boolean => {
  const len = LIVE_STEP_MS[interval];
  const from = TWELVE_BUILT[interval];
  if (!Number.isFinite(fetchedAtMs) || len === undefined || !from) return false;
  if (marketShut) return nowMs - fetchedAtMs < FALLBACK_TTL_MS;
  return fetchedAtMs >= bucketOpenMs(nowMs, len, offsetMs);
};

// #181: Twelve Data's weeks and months, stamped as it stamps them (which day
// its weeks are stamped on has not been seen here), go by the newest bar
// read: while it is forming, they are read again once a UTC day (it moves
// all week, all month); once it has closed since, at once; read when it had
// already closed (the next not listed yet), again after FALLBACK_TTL_MS.
// While the market may be shut, as goldFresh.
export const newestBarFresh = (
  fetchedAtMs: number,
  nowMs: number,
  interval: string,
  bars: readonly Candle[],
  marketShut: boolean,
): boolean => {
  if (!Number.isFinite(fetchedAtMs) || bars.length === 0) return false;
  if (marketShut) return nowMs - fetchedAtMs < FALLBACK_TTL_MS;
  const end = barEndMs(interval, barOpenMs(bars[bars.length - 1].datetime));
  if (!Number.isFinite(end)) return false;
  if (end <= fetchedAtMs) return nowMs - fetchedAtMs < FALLBACK_TTL_MS;
  if (end <= nowMs) return false;
  return fetchedAtMs >= Math.floor(nowMs / DAY) * DAY;
};

// #181: the fewest of a timeframe's bars Twelve Data's answer must have to be
// kept: a month's or a week's chart may have fewer than the others' 60 (an
// answer not kept is asked for again on the next read, a read each time)
export const twelveMinBars = (interval: string): number => (interval === "1week" || interval === "1month" ? 12 : 60);

// Swissquote's public quote for a pair ("XAU/USD" -> .../instrument/XAU/USD)
export const swissquoteUrl = (pair: string): string =>
  `https://forex-data-feed.swissquote.com/public-quotes/bboquotes/instrument/${pair.toUpperCase()}`;
export const GOLD_QUOTE_URL = swissquoteUrl(GOLD);
// A quote older than this is not a market trading now (the daily break, the weekend)
export const GOLD_QUOTE_STALE_MS = 3 * 60_000;
// [{topo: {platform}, spreadProfilePrices: [{spreadProfile: "standard",
// bid, ask}, ...], ts}] — the "standard" profile, on whichever platform has
// it, else the first platform's first; and only a sane book. #154: the
// platforms come in another order from one answer to the next and only one
// of them has a "standard" profile (read 2026-09-28, 15 pairs), so taking
// the first platform's made the spread jump between two profiles.
export const parseSwissquote = (body: unknown, nowMs: number): Tick | null => {
  if (!Array.isArray(body)) return null;
  const tickOf = (pick: Record<string, unknown> | undefined, tsv: unknown): Tick | null => {
    const bid = Number(pick?.bid);
    const ask = Number(pick?.ask);
    const ts = Number(tsv);
    if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask < bid || !Number.isFinite(ts)) return null;
    return { bid, ask, mid: (bid + ask) / 2, time: new Date(ts).toISOString(), open: nowMs - ts < GOLD_QUOTE_STALE_MS };
  };
  let first: Tick | null = null;
  for (const platform of body) {
    if (typeof platform !== "object" || platform === null) continue;
    const p = platform as { spreadProfilePrices?: unknown; ts?: unknown };
    if (!Array.isArray(p.spreadProfilePrices) || p.spreadProfilePrices.length === 0) continue;
    const profiles = p.spreadProfilePrices.filter((x): x is Record<string, unknown> => typeof x === "object" && x !== null);
    const standard = tickOf(profiles.find((x) => x.spreadProfile === "standard"), p.ts);
    if (standard) return standard;
    first ??= tickOf(profiles[0], p.ts);
  }
  return first;
};

// A pair's stored Twelve Data bars -> the chart's read, and its closed bars
// for the history (#154: gold's and the pairs' alike, told apart by `feed`)
export const twelveRead = (
  pair: string,
  bars: Candle[],
  interval: string,
  nowMs: number,
  fetchedAt: string,
  limited = false,
  ticksFrom: string | null = null,
  // #291: gold's 1-minute bars, the minutes recorded (isGoldMinute)
  recorded = false,
) => fallbackRead(pair, interval, bars, nowMs, { source: "twelvedata", feed: isGold(pair) ? "gold" : "twelve", fetchedAt, limited, ticksFrom, recorded });
export const goldRead = (bars: Candle[], interval: string, nowMs: number, fetchedAt: string, limited = false, ticksFrom: string | null = null) =>
  twelveRead(GOLD, bars, interval, nowMs, fetchedAt, limited, ticksFrom);

// ---- #154: the broker's pairs GMO does not serve ----------------------------------------
//
// The request (2026-09-28), with the owner's broker's (楽天FX) 38 pairs:
// 「画像のペアと銘柄を全て追加して」. GMO serves 21 of them (#153). The rest,
// on the owner's choice of the free plans (「個人向けプランで追加して」,
// 「1進んで」), are read as gold is: bars from Twelve Data (each of these on
// its Basic plan: symbol_search with show_plan, read 2026-09-28), the
// moving price from Swissquote's public quotes (each answered, 2026-09-28),
// within the same day's reads as gold's ("Twelve Data's day"). Twelve Data
// has no CNH/JPY (its forex_pairs has the offshore yuan only against USD
// and CNY; its CNY/JPY is the onshore yuan, another price) and neither feed
// has CNH/HKD, so those two are not here. #175: the yen pairs only (docs
// §8.86); the other 10 are no longer read. #180: USD/CAD again (docs §8.91).
export const TWELVE_FX_PAIRS = [
  "USD/CAD", "HKD/JPY", "SGD/JPY", "NOK/JPY", "PLN/JPY", "CZK/JPY",
] as const;
export const isTwelveFx = (pair: string): boolean => (TWELVE_FX_PAIRS as readonly string[]).includes(pair.toUpperCase());
// Every pair whose bars are Twelve Data's own, gold's too: fresh by
// goldFresh, GOLD_BARS deep, moved by Swissquote's price
export const isTwelvePair = (pair: string): boolean => isGold(pair) || isTwelveFx(pair);

// A pair's price from Swissquote. Its time is when the book last changed,
// and a quiet pair's can be many minutes old while it is still the price
// (USD/HKD's was 18 minutes old on a Monday night, 2026-09-28, the other
// pairs' a second or two). So unlike gold, whose daily break shows as a
// quote left standing, a pair is trading while the FX week is open; only in
// the hours that may or may not be shut (the week's two edges, which move
// with daylight saving) does a quote unchanged for GOLD_QUOTE_STALE_MS say
// it is shut. While trading, the price is the price now: it is stamped with
// when it was read, so the chart's next bar starts on it.
export const parseSwissquoteFx = (body: unknown, nowMs: number): Tick | null => {
  const t = parseSwissquote(body, nowMs);
  if (!t) return null;
  const open = !isMarketClosed(nowMs) && (!isPossiblyClosed(nowMs) || t.open);
  return { ...t, open, time: open ? new Date(nowMs).toISOString() : t.time };
};

// Which of those pairs' prices a ticker read asks Swissquote for: the pair
// on screen, when it was last tried more than `viewedMs` ago (as often as
// gold's), and of the others those not tried for `othersMs`, the longest
// untried first, at most `perRead` — so the list's prices come round in turn
export const swissquoteDue = (
  viewed: string | null,
  lastTry: (pair: string) => number | undefined,
  nowMs: number,
  viewedMs: number,
  othersMs: number,
  perRead: number,
): string[] => {
  const since = (p: string) => nowMs - (lastTry(p) ?? 0);
  const onScreen = viewed && isTwelveFx(viewed) && since(viewed) > viewedMs ? [viewed] : [];
  const others = TWELVE_FX_PAIRS.filter((p) => p !== viewed && since(p) >= othersMs)
    .sort((a, b) => since(b) - since(a))
    .slice(0, perRead);
  return [...onScreen, ...others];
};

// ---- #147: gold between Twelve Data's reads ---------------------------------------------
//
// The request (2026-09-28): 「チャートはいつもリアルタイムで表示するように」.
// When gold's bars cannot be read again (the day's reads spent, Twelve Data
// not answering), the chart goes on from the bars it last read with the
// prices recorded since: Swissquote's mid, which the ticker reads every few
// seconds while anyone has a live chart open, kept one row a minute in
// public.gold_tick_bars. Only while someone was watching: a minute nobody
// watched has no row, and a bar with no minute in it is not made.

export interface TickMinute {
  // the minute's start, ISO
  minute: string;
  open: number;
  high: number;
  low: number;
  close: number;
  // the minute's last price's time, ISO
  lastAt: string;
}

// The table's rows, oldest first; anything malformed left out
export const parseTickMinutes = (rows: unknown): TickMinute[] => {
  if (!Array.isArray(rows)) return [];
  const out: TickMinute[] = [];
  for (const r of rows) {
    if (typeof r !== "object" || r === null) continue;
    const x = r as Record<string, unknown>;
    const [open, high, low, close] = [x.open, x.high, x.low, x.close].map(Number);
    const minute = typeof x.minute === "string" ? x.minute : null;
    const lastAt = typeof x.last_at === "string" ? x.last_at : null;
    if (!minute || !lastAt || !Number.isFinite(Date.parse(minute)) || !Number.isFinite(Date.parse(lastAt))) continue;
    if (![open, high, low, close].every((v) => Number.isFinite(v) && v > 0) || high < low) continue;
    out.push({ minute, open, high, low, close, lastAt });
  }
  return out.sort((a, b) => Date.parse(a.minute) - Date.parse(b.minute));
};

// #291 (docs §8.112, the third review): a pair's recorded minutes read
// through the REST API, which answers a limited number of rows at a time
// (a thousand by Supabase's default; asked for TICK_PAGE_ROWS at most) — a
// page at a time, each after the last minute of the one before (not by
// offset: the oldest rows are deleted meanwhile), until a page comes back
// empty: a short page is not taken for the end, so a lower limit on the
// API's side reads whole too. Two days are kept, 2,880 rows: TICK_MAX_PAGES
// is a bound. `page(after)`: the rows after the minute `after` (from the
// start when null), oldest first; null when the read failed. The answer is
// null when a page failed, when the bound was reached, and when a page's
// last row has no minute: a part of them would end the bars early
export const TICK_PAGE_ROWS = 1_000;
export const TICK_MAX_PAGES = 10;
export const readTickPages = async (
  page: (after: string | null) => Promise<unknown[] | null>,
  maxPages = TICK_MAX_PAGES,
): Promise<unknown[] | null> => {
  const rows: unknown[] = [];
  let after: string | null = null;
  for (let n = 0; n < maxPages; n++) {
    const got = await page(after);
    if (got === null) return null;
    if (got.length === 0) return rows;
    rows.push(...got);
    const last = got[got.length - 1];
    const minute = typeof last === "object" && last !== null ? (last as Record<string, unknown>).minute : null;
    if (typeof minute !== "string") return null;
    after = minute;
  }
  return null;
};

const utcStamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

// The bars read at `fetchedAt`, and after them the bars made from the
// minutes recorded since, on the bars' own grid: the bar that was forming
// when they were read goes on with the minutes after it (its open kept, its
// high and low widened, its close the newest), each later bar is made of
// its minutes alone. The bars are then as of the newest price recorded
// (`fetchedAt` in the answer): a bar whose time is up by then is closed.
// Unchanged when no minute was recorded since.
export const extendWithTicks = (
  bars: Candle[],
  interval: string,
  fetchedAt: string,
  minutes: TickMinute[],
): { bars: Candle[]; fetchedAt: string; ticksFrom: string | null } => {
  const step = LIVE_STEP_MS[interval];
  const readMs = Date.parse(fetchedAt);
  const same = { bars, fetchedAt, ticksFrom: null };
  if (step === undefined || !Number.isFinite(readMs) || bars.length === 0) return same;
  const lastOpen = barOpenMs(bars[bars.length - 1].datetime);
  if (!Number.isFinite(lastOpen)) return same;
  // the minute the bars were read in, and those after it
  const since = minutes.filter((m) => Date.parse(m.minute) + MIN > readMs && Date.parse(m.minute) >= lastOpen);
  if (since.length === 0) return same;
  // #181: a month's bars by the calendar (barEndMs), the others by their length
  const bucketOf = (ms: number) => {
    if (interval !== "1month") return lastOpen + Math.floor((ms - lastOpen) / step) * step;
    let open = lastOpen;
    while (barEndMs(interval, open) <= ms) open = barEndMs(interval, open);
    return open;
  };
  const partial = barEndMs(interval, lastOpen) > readMs ? bars[bars.length - 1] : null;
  const kept = partial ? bars.slice(0, -1) : bars;
  const made = new Map<number, Candle>();
  if (partial) made.set(lastOpen, { ...partial });
  for (const m of since) {
    const at = bucketOf(Date.parse(m.minute));
    const cur = made.get(at);
    made.set(
      at,
      cur
        ? { ...cur, high: Math.max(cur.high, m.high), low: Math.min(cur.low, m.low), close: m.close }
        : { datetime: utcStamp(at), open: m.open, high: m.high, low: m.low, close: m.close },
    );
  }
  const added = [...made.entries()].sort((a, b) => a[0] - b[0]);
  const newest = Math.max(...since.map((m) => Date.parse(m.lastAt)));
  return {
    bars: [...kept, ...added.map(([, c]) => c)],
    fetchedAt: new Date(Math.max(newest, readMs)).toISOString(),
    // the first bar with recorded prices in it (the one forming when read, if any)
    ticksFrom: new Date(added[0][0]).toISOString(),
  };
};

// ---- #291: gold's 1-minute bars, recorded all day ------------------------------------------
//
// The request (2026-10-11): the owner's video's way on the moving-average
// chart, and gold's 1-minute email judged by it (docs §8.112). Asked where
// gold's 1-minute bars should come from — Twelve Data's free key allows 800
// reads a day, and reading them after every 1-minute close takes some 1,380
// — the owner chose 「Swissquoteで、チャートもそろえる」. So the signal-alerts
// function reads Swissquote's gold price every few seconds all day (its
// "gold-ticks" run, every minute) into public.gold_tick_bars, beside the
// ticker's while a live chart is open (#147), and gold's 1-minute chart is
// those minutes: the bars the email judges. The minutes before the recording
// began were filled once from Twelve Data's 1-minute bars (the table's
// source 'twelvedata'). A minute in which no price was recorded is no bar.
// The 2-, 3- and 4-minute charts are still made of Twelve Data's.
export const isGoldMinute = (pair: string, interval: string): boolean => isGold(pair) && interval === "1min";

// The recorded minutes (parseTickMinutes, oldest first) as the chart's
// candles, stamped as Twelve Data's are ("YYYY-MM-DD HH:mm:ss", UTC)
export const tickMinuteCandles = (minutes: ReadonlyArray<TickMinute>): Candle[] =>
  minutes.map((m) => ({ datetime: utcStamp(Date.parse(m.minute)), open: m.open, high: m.high, low: m.low, close: m.close }));

// (#389: a share's, stocks.ts)
const decimalsOf = (pair: string) =>
  isStock(pair) ? stockDecimals(pair) : isGold(pair) ? 2 : pair.toUpperCase().includes("JPY") ? 3 : 5;
const round = (v: number | null | undefined, d: number): number | null =>
  v === null || v === undefined || !Number.isFinite(v) ? null : Number(v.toFixed(d));

// READ_BARS closed bars and the one forming, oldest first (#124: or as
// many as asked for, for the history)
export const fetchLiveQuotes = async (
  pair: string,
  interval: string,
  nowMs: number,
  deadlineMs: number,
  fetcher: Fetcher,
  count: number = READ_BARS + 1,
): Promise<QuoteCandle[] | null> => {
  // #181: the timeframes read the new way (CHART_GMO), that way — and as
  // the old way's walk does, a read stopped short is none
  if (isChartGmoInterval(interval)) {
    const got = await fetchChartQuotes(pair, interval, count, nowMs, deadlineMs, fetcher);
    return got && got.complete ? got.bars : null;
  }
  const spec = GMO_INTERVALS[interval];
  if (!spec || !isLivePair(pair) || !isLiveInterval(interval)) return null;
  if (spec.key === "day") {
    const got = await fetchRecentQuotes(pair, interval, count, nowMs, deadlineMs, fetcher);
    return got ? got.bars : null;
  }
  return fetchYearQuotes(pair, interval, count, nowMs, fetcher);
};

// The closed bars (mid) and the one still forming, if the feed has it
export const splitBars = (quotes: QuoteCandle[], interval: string, nowMs: number) => {
  const closed: QuoteCandle[] = [];
  let forming: QuoteCandle | null = null;
  for (const q of quotes) {
    const t = Date.parse(q.datetime);
    // #181: its close by barEndMs (a month's by the calendar)
    const end = barEndMs(interval, t);
    if (!Number.isFinite(end)) continue;
    if (end <= nowMs) closed.push(q);
    else if (t <= nowMs) forming = q;
  }
  return { closed: closed.map(midCandle), forming: forming ? midCandle(forming) : null, formingQuote: forming };
};

// Where a read's bars came from: GMO, or — v3, while GMO cannot be read —
// Twelve Data's last bars (see fallbackBars below); #389: a share's, Yahoo's
export interface ReadSource {
  source: "gmo" | "twelvedata" | "yahoo";
  // why GMO was not used: "maintenance" | "unavailable" — or "gold" (#127):
  // Twelve Data is gold's own feed, GMO has none; #154: "twelve", the same
  // for a pair GMO does not serve; #389: "stock", a share's own (Yahoo's)
  feed: string | null;
  // when the fallback bars were fetched, ISO
  fetchedAt: string | null;
  // #146: they could not be read again: the day's reads for this
  // timeframe are spent ("Twelve Data's day")
  limited?: boolean;
  // #147: the first bar built from the prices recorded since (gold's
  // extendWithTicks), ISO
  ticksFrom?: string | null;
  // #291: the bars are the minutes recorded in public.gold_tick_bars (gold's
  // 1-minute chart: isGoldMinute), not a read of Twelve Data's
  recorded?: boolean;
}
const GMO_SOURCE: ReadSource = { source: "gmo", feed: null, fetchedAt: null };

// What the client draws: the candles (the forming one last), RSI and the
// SAR aligned to them, both rules' signals as marks, and each rule's
// reading on the newest closed bar.
export const liveRead = (pair: string, interval: string, quotes: QuoteCandle[], nowMs: number) => {
  const { closed, forming, formingQuote } = splitBars(quotes, interval, nowMs);
  const spread = formingQuote ? formingQuote.ask.close - formingQuote.bid.close : null;
  return readBars(pair, interval, closed, forming, spread, nowMs, GMO_SOURCE);
};

// The same read from mid candles already split into closed and forming
export const readBars = (
  pair: string,
  interval: string,
  closed: Candle[],
  forming: Candle | null,
  spreadNow: number | null,
  nowMs: number,
  from: ReadSource,
) => {
  const d = decimalsOf(pair);
  const rs = readRsiSar(closed);
  const ga = readGainz(closed);
  const drawn = chartRsiSar(rs, CHART_BARS, d);
  const shown = closed.slice(-CHART_BARS);
  // the chart's volume pane: a share's bar carries Yahoo's volume where it
  // has one (stocks.ts StockCandle); no other read's bars carry any, so the
  // pairs' and gold's answers are as they were
  const volumes = from.source === "yahoo";
  const candle = (c: Candle): { datetime: string; open: number; high: number; low: number; close: number; volume?: number } => {
    const out = { datetime: c.datetime, open: round(c.open, d)!, high: round(c.high, d)!, low: round(c.low, d)!, close: round(c.close, d)! };
    const v = volumes ? (c as StockCandle).volume : undefined;
    return typeof v === "number" && Number.isFinite(v) && v >= 0 ? { ...out, volume: v } : out;
  };
  const candles = [...shown.map(candle), ...(forming ? [candle(forming)] : [])];
  // the forming bar has no RSI yet; its SAR is the one it is measured against
  const rsi = [...drawn.rsi, ...(forming ? [null] : [])];
  const sar = [...drawn.sar, ...(forming ? [round(rs.next?.sar?.level, d)] : [])];
  const sarBelow = [...drawn.sar_below, ...(forming ? [rs.next?.sar?.long ?? null] : [])];
  const first = shown[0]?.datetime ?? null;
  // barsAgo is counted from the newest CLOSED bar, as everywhere else
  const marks = first === null
    ? []
    : [...drawn.marks, ...chartGainz(ga, CHART_BARS, d)]
      .filter((m) => m.datetime >= first)
      .sort((a, b) => (a.datetime < b.datetime ? -1 : a.datetime > b.datetime ? 1 : 0));
  const lastClosed = closed[closed.length - 1] ?? null;
  const lastOpen = lastClosed ? barOpenMs(lastClosed.datetime) : Number.NaN;
  // when the bar now forming closes: the client asks again then (#181: by
  // barEndMs, a month's by the calendar)
  const formingOpen = forming ? barOpenMs(forming.datetime) : Number.NaN;
  const nextCloseMs = forming
    ? barEndMs(interval, formingOpen)
    : Number.isFinite(lastOpen) ? barEndMs(interval, barEndMs(interval, lastOpen)) : null;
  const newest = (rule: string) => {
    const own = marks.filter((m) => m.rule === rule);
    return own.length > 0 ? own[own.length - 1] : null;
  };
  return {
    pair,
    interval,
    ok: rs.ok,
    reason: rs.reason,
    decimals: d,
    candles,
    rsi,
    sar,
    sar_below: sarBelow,
    marks,
    now: {
      datetime: lastClosed?.datetime ?? null,
      rsi: round(rs.now?.rsi, 1),
      sar_below: rs.now?.long ?? null,
      rsi_sar: rs.now?.signal ?? null,
      gainz: ga.now?.signal ?? null,
    },
    latest: { rsi_sar: newest("rsi_sar"), gainz: newest("gainz") },
    spread: round(spreadNow, d),
    next_close: nextCloseMs !== null && Number.isFinite(nextCloseMs) ? new Date(nextCloseMs).toISOString() : null,
    // #181: the forming bar's open, so the client need not work it back
    // from next_close (a month is not one length)
    forming_open: Number.isFinite(formingOpen) ? new Date(formingOpen).toISOString() : null,
    at: new Date(nowMs).toISOString(),
    source: from.source,
    feed: from.feed,
    fetched_at: from.fetchedAt,
    limited: from.limited === true,
    ticks_from: from.ticksFrom ?? null,
    recorded: from.recorded === true,
  };
};

export type LiveRead = ReturnType<typeof liveRead>;

// ---- #129: Dow theory on four timeframes ---------------------------------------------------
//
// _shared/dow.ts reads each timeframe's closed bars; this answers for all of
// them at once, so the chart can say where each stands and draw the higher
// ones' lines. #146: gold's 5-minute one too, now that it has the chart
// (it had been left out for Twelve Data's allowance).
export const DOW_TFS = ["4h", "1h", "15min", "5min"] as const;
// #389: a share has no 4-hour bars (stocks.ts STOCK_INTERVALS)
export const STOCK_DOW_TFS = ["1h", "15min", "5min"] as const;
export const dowTfsFor = (pair: string): readonly string[] => (isStock(pair) ? STOCK_DOW_TFS : DOW_TFS);
// closed bars read per timeframe (the swings need a few dozen; the state
// is carried from the first of them)
export const DOW_BARS = 300;

export const fetchDowQuotes = async (
  pair: string,
  tf: string,
  nowMs: number,
  deadlineMs: number,
  fetcher: Fetcher,
): Promise<QuoteCandle[] | null> => {
  const spec = GMO_INTERVALS[tf];
  if (!spec || !isLivePair(pair) || !(DOW_TFS as readonly string[]).includes(tf)) return null;
  if (spec.key === "day") {
    const got = await fetchRecentQuotes(pair, tf, DOW_BARS + 1, nowMs, deadlineMs, fetcher);
    return got ? got.bars : null;
  }
  return fetchYearQuotes(pair, tf, DOW_BARS + 1, nowMs, fetcher);
};

// One timeframe's reading, its bars named by their datetimes (the chart's own)
export const dowOf = (pair: string, tf: string, closed: Candle[]) => {
  const d = decimalsOf(pair);
  const r = dowTheory(closed);
  const at = (i: number | null) => (i === null ? null : closed[i]?.datetime ?? null);
  const px = (v: number) => round(v, d)!;
  const lastOf = (kind: "H" | "L") => {
    for (let k = r.swings.length - 1; k >= 0; k--) if (r.swings[k].kind === kind) return r.swings[k];
    return null;
  };
  const hi = lastOf("H");
  const lo = lastOf("L");
  return {
    tf,
    state: r.state,
    since: at(r.since),
    key: r.key ? { kind: r.key.kind, price: px(r.key.price), at: at(r.key.i) } : null,
    high: hi ? { price: px(hi.price), at: at(hi.i) } : null,
    low: lo ? { price: px(lo.price), at: at(lo.i) } : null,
    swings: r.swings.slice(-30).map((s) => ({ kind: s.kind, label: s.label, price: px(s.price), at: at(s.i) })),
    events: r.events.slice(-20).map((e) => ({ kind: e.kind, dir: e.dir, level: px(e.level), at: at(e.i) })),
    as_of: at(closed.length - 1),
  };
};

// #146: a stored bar that was still forming when the bars were read is not
// a closed bar once its time is up: what was read of it stops where the
// read did. Until the bars are read again it is left out.
// #181: by the bar's close (barEndMs), not its open and a length
const closedBy = (endMs: number, nowMs: number, fetchedAt: string | null): boolean => {
  const read = fetchedAt === null ? Number.NaN : Date.parse(fetchedAt);
  return endMs <= nowMs && !(Number.isFinite(read) && endMs > read);
};

// The closed bars of a read (mid candles), the forming one left out (a
// timeframe without a length: each bar taken as closed at its open, as before)
export const closedOf = (bars: Candle[], tf: string, nowMs: number, fetchedAt: string | null = null): Candle[] =>
  bars.filter((c) => {
    const open = barOpenMs(c.datetime);
    const end = barEndMs(tf, open);
    return closedBy(Number.isFinite(end) ? end : open, nowMs, fetchedAt);
  });

// #124: the closed bars (mid, rounded as the chart's), oldest first — the
// client keeps those older than the chart's own and computes over both
export const historyRead = (pair: string, interval: string, quotes: QuoteCandle[], nowMs: number) =>
  historyOf(pair, interval, splitBars(quotes, interval, nowMs).closed, nowMs);

// #127: the same from mid candles (gold's), those not closed left out
export const historyOfBars = (pair: string, interval: string, bars: Candle[], nowMs: number, fetchedAt: string | null = null) =>
  historyOf(pair, interval, closedOf(bars, interval, nowMs, fetchedAt), nowMs);

// ---- #176: the deep history -------------------------------------------------------------
//
// The request (2026-10-01): 「これ追加して」, TradingView's Zero-lag TEMA
// Crosses [Loxx]; and, told that its slow line (six EMAs of 144 in a row)
// comes to TradingView's only some 1,200 bars in, the owner's choice
// 「TradingView と同じにする」 (src/lib/zlTema.ts, docs §8.87). So while it
// is on, the chart reads DEEP_HISTORY_BARS closed bars instead of
// HISTORY_BARS. The other indicators keep reading HISTORY_BARS (the pairs
// read as gold is, TWELVE_CHART_BARS), so nothing they draw moves, nor do
// the emails, which judge from a start of their own (anchoredStart).
//
// A year's file (4h, 1day) is read back year by year, DEEP_YEARS at most,
// and stops where GMO has no more; a day's (1min to 1h) newest first, as
// fetchRecentQuotes walks, and on the hourly chart that is some 60 days of
// files, both sides. Past the read's own time a partial answer is given
// (`complete: false`) and the client asks again: the caller keeps the ended
// files (index.ts), so the next read goes on from where this one stopped.
export const DEEP_HISTORY_BARS = 1400;
export const DEEP_YEARS = 8;
// The days of a day-keyed chart's files the deep read walks for `count`
// bars: the span fetchRecentQuotes walks (open days, padded for weekends
// and two more), and three days more
export const deepDaySpan = (interval: string, count: number): number => {
  const step = LIVE_STEP_MS[interval] ?? HOUR;
  const perDay = Math.max(1, Math.floor((24 * HOUR) / step));
  return Math.ceil((Math.ceil(count / perDay) * 7) / 5) + 5;
};

export interface DeepQuotes {
  // oldest first, the newest `count` at most
  bars: QuoteCandle[];
  // false: stopped by the time allowed or a file not read, so asking again
  // may bring more; true: as many as asked for, or all GMO has
  complete: boolean;
}

// GMO's 404, a file it does not have: the JST day before GMO's own day has
// begun (its 06:00 JST roll; track-outcomes/quotes.ts jstDayKey, measured
// 2026-09-04), and any other day or year it has no file for. A file with
// no bars, as the regular read takes a file not answered (parseKlines) and
// the research scripts take the 404: the walk goes on past it. The caller
// gives this for the 404 alone; a timeout or another failure is null, and
// stops the walk short. Never kept: the file may yet come.
export const NO_KLINE_FILE: { readonly status: 0; readonly data: readonly unknown[] } = Object.freeze({
  status: 0 as const,
  data: Object.freeze([] as unknown[]),
});

// GMO answered (status 0 with its list; a day with no bars is an empty one)
const gmoAnswered = (body: unknown): boolean =>
  typeof body === "object" && body !== null && (body as { status?: unknown }).status === 0 &&
  Array.isArray((body as { data?: unknown }).data);

export const fetchDeepQuotes = async (
  pair: string,
  interval: string,
  count: number,
  nowMs: number,
  deadlineMs: number,
  fetcher: Fetcher,
): Promise<DeepQuotes | null> => {
  // #181: the timeframes read the new way (CHART_GMO), that way
  if (isChartGmoInterval(interval)) return fetchChartQuotes(pair, interval, count, nowMs, deadlineMs, fetcher);
  const symbol = GMO_SYMBOLS[pair];
  const spec = GMO_INTERVALS[interval];
  const step = LIVE_STEP_MS[interval];
  if (!symbol || !spec || step === undefined || !isLivePair(pair) || isTwelvePair(pair)) return null;
  let keys: string[];
  if (spec.key === "year") {
    const year = Number(jstYearKey(nowMs));
    keys = Array.from({ length: DEEP_YEARS }, (_, k) => String(year - k));
  } else {
    const today = jstDayKey(nowMs);
    keys = dateKeys(nowMs - deepDaySpan(interval, count) * 24 * HOUR, nowMs, "day").filter((k) => k <= today).reverse();
  }
  let bid: Array<{ t: number; c: Candle }> = [];
  let ask: Array<{ t: number; c: Candle }> = [];
  const merged = () => usableBars(mergeSides(bid, ask), step, nowMs);
  const answer = (complete: boolean): DeepQuotes | null => {
    const m = merged();
    return m.length > 0 ? { bars: m.slice(-count), complete } : null;
  };
  let found = false;
  for (const key of keys) {
    if (Date.now() > deadlineMs) return answer(false);
    if (spec.key === "day") {
      // a whole JST day inside the weekend break holds no bar
      const dayStart = Date.parse(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T00:00:00Z`) - 9 * HOUR;
      if (isPossiblyClosed(dayStart) && isPossiblyClosed(dayStart + 24 * HOUR - 1)) continue;
    }
    const [b, a] = await Promise.all([fetcher(klineUrl(symbol, "bid", spec.name, key)), fetcher(klineUrl(symbol, "ask", spec.name, key))]);
    if (!gmoAnswered(b) || !gmoAnswered(a)) return answer(false);
    const bRows = parseKlines(b);
    const aRows = parseKlines(a);
    // a year with nothing, after one with bars: GMO has no more
    if (spec.key === "year" && found && bRows.length === 0 && aRows.length === 0) break;
    if (bRows.length > 0) found = true;
    bid = [...bRows, ...bid];
    ask = [...aRows, ...ask];
    if (merged().length >= count) return answer(true);
  }
  return answer(true);
};

// #181: whether a GMO file read for an added timeframe may be kept as
// ended (keptReader). A year's file is taken as ended on 2 January
// (klineFileEnded), but a file of weeks may end with a week that runs into
// the next year: GMO files a week under the year of its JST Sunday (its 2025
// file's last week opens 2025-12-27 21:00 UTC and runs to 2026-01-03), so it
// is kept only once that week has closed.
export const gmoFileClosed = (gmoInterval: string, body: unknown, nowMs: number): boolean => {
  if (gmoInterval !== "1week") return true;
  const rows = parseKlines(body);
  const last = rows[rows.length - 1];
  return !last || last.t + 7 * DAY <= nowMs;
};

// #181: the days of GMO's day files a read of `count` bars of a CHART_GMO
// timeframe walks: those of its own (or its shorter) bars, one bar more of
// the shorter ones than it is made of, for the first bar left out
export const chartGmoBaseCount = (interval: string, count: number): number => {
  const spec = CHART_GMO[interval];
  return spec && spec.of > 1 ? (count + 1) * spec.of : count;
};
export const chartDaySpan = (interval: string, count: number): number => {
  const spec = CHART_GMO[interval];
  return spec ? deepDaySpan(spec.base, chartGmoBaseCount(interval, count)) : deepDaySpan(interval, count);
};

// #181: a CHART_GMO timeframe's bars from GMO — the bars read, the forming
// one last, `count` at most — as the deep read walks its files (a year's
// newest first, back to where GMO has no more and DEEP_YEARS at most; a
// day's newest first), for the chart's bars, its history and the deep
// history alike. A bar is left out only when the market was shut for the
// whole of it, not for where its stamp falls: GMO stamps its weeks on
// Saturday 21:00 UTC and its 8-hour bar holding a week's first trading hours
// on Sunday 16:00 UTC, which a test of the stamp alone would throw away.
// #182: by the narrow predicate at both ends (barInsideClosure), the one
// usableBars asks of GMO's bars since, not barFullyClosed, whose Sunday
// pre-open band is Twelve Data's: GMO filed flat filler bars for HUF/JPY and
// SEK/JPY on Sunday 2026-09-13 17:00-20:59 UTC (1 minute to 1 hour, in the
// Sunday JST file, which the walk below skips; and a daily and a 4-hour one,
// docs §8.93), which that band would keep. On what this reads the two
// answer the same today; one rule decides GMO's bars everywhere. Made of shorter bars where GMO has
// none of this length (buildQuotes). `complete` as fetchDeepQuotes's.
export const fetchChartQuotes = async (
  pair: string,
  interval: string,
  count: number,
  nowMs: number,
  deadlineMs: number,
  fetcher: Fetcher,
): Promise<DeepQuotes | null> => {
  const symbol = GMO_SYMBOLS[pair];
  const spec = CHART_GMO[interval];
  const len = LIVE_STEP_MS[interval];
  const baseLen = spec ? LIVE_STEP_MS[spec.base] : undefined;
  if (!symbol || !spec || len === undefined || baseLen === undefined || !isLivePair(pair) || isTwelvePair(pair)) return null;
  const want = chartGmoBaseCount(interval, count);
  let keys: string[];
  if (spec.key === "year") {
    const year = Number(jstYearKey(nowMs));
    keys = Array.from({ length: DEEP_YEARS }, (_, k) => String(year - k));
  } else {
    const today = jstDayKey(nowMs);
    keys = dateKeys(nowMs - chartDaySpan(interval, count) * 24 * HOUR, nowMs, "day").filter((k) => k <= today).reverse();
  }
  let bid: Array<{ t: number; c: Candle }> = [];
  let ask: Array<{ t: number; c: Candle }> = [];
  const merged = () =>
    mergeSides(bid, ask).filter((q) => {
      const t = Date.parse(q.datetime);
      return Number.isFinite(t) && t <= nowMs + 60_000 && !barInsideClosure(t, baseLen);
    });
  const answer = (complete: boolean): DeepQuotes | null => {
    const m = merged();
    const bars = spec.of > 1 ? buildQuotes(m, len, spec.offsetMs) : m;
    return bars.length > 0 ? { bars: bars.slice(-count), complete } : null;
  };
  let found = false;
  for (const key of keys) {
    if (Date.now() > deadlineMs) return answer(false);
    if (spec.key === "day") {
      // a whole JST day inside the weekend break holds no bar
      const dayStart = Date.parse(`${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6, 8)}T00:00:00Z`) - 9 * HOUR;
      if (isPossiblyClosed(dayStart) && isPossiblyClosed(dayStart + 24 * HOUR - 1)) continue;
    }
    const [b, a] = await Promise.all([fetcher(klineUrl(symbol, "bid", spec.name, key)), fetcher(klineUrl(symbol, "ask", spec.name, key))]);
    if (!gmoAnswered(b) || !gmoAnswered(a)) return answer(false);
    const bRows = parseKlines(b);
    const aRows = parseKlines(a);
    // a year with nothing, after one with bars: GMO has no more
    if (spec.key === "year" && found && bRows.length === 0 && aRows.length === 0) break;
    if (bRows.length > 0) found = true;
    bid = [...bRows, ...bid];
    ask = [...aRows, ...ask];
    if (merged().length >= want) return answer(true);
  }
  return answer(true);
};

const historyOf = (pair: string, interval: string, closed: Candle[], nowMs: number) => {
  const d = decimalsOf(pair);
  return {
    pair,
    interval,
    decimals: d,
    candles: closed.map((c) => ({ datetime: c.datetime, open: round(c.open, d)!, high: round(c.high, d)!, low: round(c.low, d)!, close: round(c.close, d)! })),
    at: new Date(nowMs).toISOString(),
  };
};

// ---- v3: the fallback while GMO cannot be read ------------------------------------------
//
// The request (2026-09-26), after the chart stood empty through GMO's
// Saturday maintenance: show the chart up to the last close from another
// feed. Twelve Data, the analysis's own feed — whose shared key allows eight
// requests a minute, so these bars are kept in public.live_chart_fallback
// and fetched again at most every FALLBACK_TTL_MS per pair and timeframe
// (while the market is shut they cannot change anyway). No live price: the
// chart says it is showing the last bars, not the market now.

export const FALLBACK_TTL_MS = 30 * MIN;
// Enough closed bars for RSI and the SAR to settle and a chart to draw
export const FALLBACK_BARS = 260;

export const twelveDataUrl = (pair: string, interval: string, apiKey: string, outputsize: number = FALLBACK_BARS): string =>
  `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(pair)}&interval=${encodeURIComponent(interval)}` +
  `&outputsize=${outputsize}&timezone=UTC&apikey=${encodeURIComponent(apiKey)}`;

// Twelve Data's time_series body -> oldest-first candles with the app's
// timestamps: intraday "YYYY-MM-DD HH:mm:ss" (UTC) as sent, daily bars
// ("YYYY-MM-DD") given a time so every reader parses them, and bars that
// lie wholly inside the weekend closure dropped, as the analysis drops them
export const parseTwelveData = (body: unknown, interval: string): Candle[] | null => {
  if (typeof body !== "object" || body === null) return null;
  const b = body as { status?: unknown; values?: unknown };
  if (b.status === "error" || !Array.isArray(b.values)) return null;
  const step = LIVE_STEP_MS[interval] ?? 0;
  return parseCandles(b.values)
    .map((c) => (/^\d{4}-\d{2}-\d{2}$/.test(c.datetime) ? { ...c, datetime: `${c.datetime} 00:00:00` } : c))
    .filter((c) => !barFullyClosed(barOpenMs(c.datetime), step));
};

// Stored bars -> the same read as GMO's, the newest bar forming if it has
// not closed yet
export const fallbackRead = (pair: string, interval: string, bars: Candle[], nowMs: number, from: ReadSource) => {
  const closed: Candle[] = [];
  let forming: Candle | null = null;
  for (const c of bars) {
    const t = barOpenMs(c.datetime);
    // #181: its close by barEndMs (a month's by the calendar)
    const end = barEndMs(interval, t);
    if (!Number.isFinite(end)) continue;
    // #146: one still forming when the bars were read is left out once its
    // time is up (closedBy)
    if (closedBy(end, nowMs, from.fetchedAt)) closed.push(c);
    else if (t <= nowMs && nowMs < end) forming = c;
  }
  return readBars(pair, interval, closed, forming, null, nowMs, from);
};

// GMO answers every public call with {"status": 5, messages: [{message_code:
// "ERR-5201", message_string: "MAINTENANCE. ..."}]} while its feed is down
// for maintenance (seen on a Saturday morning, 2026-09-26): no bars and no
// prices, which is not an error of ours and should not read as one.
export const isMaintenance = (body: unknown): boolean => {
  if (typeof body !== "object" || body === null) return false;
  const b = body as { status?: unknown; messages?: unknown };
  if (b.status === 5) return true;
  return Array.isArray(b.messages) &&
    b.messages.some((m) => typeof m === "object" && m !== null && (m as { message_code?: unknown }).message_code === "ERR-5201");
};

// ---- the ticker ----------------------------------------------------------------------

export const TICKER_URL = `${GMO_HOST}/ticker`;

export interface Tick {
  bid: number;
  ask: number;
  mid: number;
  // when GMO priced it, ISO
  time: string | null;
  // GMO's own flag: the pair is trading now
  open: boolean;
}

// {status: 0, data: [{symbol: "USD_JPY", bid: "150.123", ask: "150.126",
// timestamp: "...", status: "OPEN"}]} — only the live pairs, and only a
// sane book
export const parseTicker = (body: unknown): Record<string, Tick> => {
  const out: Record<string, Tick> = {};
  if (typeof body !== "object" || body === null) return out;
  const data = (body as { data?: unknown }).data;
  if (!Array.isArray(data)) return out;
  const bySymbol = new Map(Object.entries(GMO_SYMBOLS).map(([pair, sym]) => [sym, pair]));
  for (const row of data) {
    if (typeof row !== "object" || row === null) continue;
    const r = row as Record<string, unknown>;
    const pair = typeof r.symbol === "string" ? bySymbol.get(r.symbol) : undefined;
    if (!pair || !isLivePair(pair)) continue;
    const bid = Number(r.bid);
    const ask = Number(r.ask);
    if (!Number.isFinite(bid) || !Number.isFinite(ask) || bid <= 0 || ask < bid) continue;
    out[pair] = {
      bid,
      ask,
      mid: (bid + ask) / 2,
      time: typeof r.timestamp === "string" ? r.timestamp : null,
      open: r.status === "OPEN",
    };
  }
  return out;
};
