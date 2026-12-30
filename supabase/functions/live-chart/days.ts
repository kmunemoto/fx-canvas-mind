// v22 (2026-12-25, docs §8.172): a Tokyo share's days as Yahoo answers them,
// for the owner's 25-day-average method (_shared/dev25.ts). Apart from
// stocks.ts, which signal-alerts bundles too: the emails' code stays as it is.

import { YAHOO_CHART } from "./stocks.ts";
import type { Dev25Row, Priced } from "../_shared/dev25.ts";

type Rec = Record<string, unknown>;

// Every day from 2000 on (or the share's listing), in the form the study read
// them (research/ma25dev-fetch.py): what was bought more than ten years ago and
// never came back is there too. The chart's own bars are the newest of the same
// answer.
const FROM_S = 946_684_800; // 2000-01-01T00:00:00Z
export const yahooDaysUrl = (symbol: string, nowMs: number): string =>
  `${YAHOO_CHART}/${encodeURIComponent(symbol)}?interval=1d&period1=${FROM_S}&period2=${Math.floor(nowMs / 1000) + 86_400}&includePrePost=false`;

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const rec = (v: unknown): Rec | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : null);
const first = (v: unknown): Rec | null => rec(Array.isArray(v) ? v[0] : null);

// The exchange's own date of a time in seconds; null for what is no time
const dayAt = (s: unknown, offsetMs: number): string | null => {
  const v = num(s);
  const ms = v === null ? NaN : v * 1000 + offsetMs;
  return ms >= 0 && ms < 4_102_444_800_000 ? new Date(ms).toISOString().slice(0, 10) : null; // to the year 2100
};

// ---- the newest day, made whole -----------------------------------------------------------
//
// From midnight in Japan until the morning Yahoo leaves the close of the Tokyo
// day just over out of the daily rows of its longer answers, on both nights
// looked at: 2026-12-26 at 1:57 to 2:01 (434 shares of 434, 59 of 60, 60 of 61)
// and 2026-12-29 at 0:05 to 3:55 (40 of 40, each of which had it at 23:55; 39 of
// them from 2:00 on), though the row has its open, high and low (428 of the 434,
// counted at 3:15; five on which nothing was traded that day had no price at
// all). In the morning it is there again: at 7:00 on the first of them in each of
// 61 shares, at 8:50 on the second in each of the 40. A row without a close is no
// bar, so all night the day just finished would be missing from the chart and
// from the method — the very hours in which its signal has to be seen. But the
// close stands in the same answer: the last price (meta.regularMarketPrice),
// which is of that day. So of the day of the last price the rows are made one,
// and the last price is its close: always while it is that day in Japan (the row
// may lag behind the price), and later where the row has none. `oneDay`: Yahoo's
// answer of that day alone (the ticker's request), which had the whole row at the
// same hours, for a day the long answer lacks altogether. `lacking`: that day is
// not whole without it.
// (A day before it that still had no close once the next one's first price is in
// would be left without one, and said not to be there: dev25Read. v22 took the
// close that the one-day answer names as the one before; but that is not always
// that day's. In the first minutes after a day's first price it was another in
// most shares, on both mornings looked at, 2026-12-28 and 29; and on the 29th, at
// 9:44, it was another in each of the 16 shares of 195 that began to trade
// without their dividend that day — the close less the dividend in 10, some other
// number in 6 — and the right one in the other 179.)
// (v24, docs §8.177: a share of New York lacks its close too, but on the evening of
// the day itself: on 2026-12-29 from 20:00 to 21:20 there, in each of 38 shares,
// not at 19:40 nor from 21:40 on (in ten of them, looked at more often: at 21:30
// still, at 21:35 no more). The evening before, at 21:21, some price was
// missing from it in the 3 shares looked at. From 21:40 on the row of one of the 38
// closed at another number than the last price; so had those of 3 to 5 of them
// while they traded, at 9:36 and 9:50 that day. By how much, and which of the two
// was the newer, was not looked at. v23 drew the row's close, and while New York
// trades the screen puts the last price on the bar in any case. So for it, `behind`
// false, a row that has its close stands as it came, on the day itself as well, and
// the last price is put in only where there is none.)
// (Yahoo's rows are in single precision, 150.10000610351562 where meta says
// 150.1: a price put into a row is made so too, or it would be under the same
// price paid on another day. And on the morning of a share split the rows may
// be divided already while the last price is not: one off its day's own prices
// by more than a hundredth is of another size, and is not taken for that day's
// close.)
const parts = (body: unknown) => {
  const chart = rec(rec(body)?.chart);
  const r = first(chart?.result);
  const meta = rec(r?.meta);
  const q = first(rec(r?.indicators)?.quote);
  const ts = r?.timestamp;
  if (!chart || !r || !meta || !q || !Array.isArray(ts)) return null;
  const offsetMs = (num(meta.gmtoffset) ?? 0) * 1000;
  const rows = ts.map((s, i) => ({ s: s as unknown, day: dayAt(s, offsetMs), v: PRICES.map((k) => num((q[k] as unknown[] | undefined)?.[i])) }));
  return { chart, r, meta, q, rows, dayOf: (s: unknown) => dayAt(s, offsetMs), day: dayAt(meta.regularMarketTime, offsetMs) };
};
const PRICES = ["open", "high", "low", "close", "volume"] as const;
export const newestWhole = (body: unknown, nowMs: number, oneDay: unknown = null, behind = true): { body: unknown; lacking: boolean } => {
  const b = parts(body);
  const last = num(b?.meta.regularMarketPrice);
  if (!b || b.day === null || last === null || last <= 0) return { body, lacking: false };
  const price = Math.fround(last);
  const day = b.day;
  const o = parts(oneDay);
  let lacking = false;
  const fits = (p: number, lows: number[], highs: number[]) => p >= 0.99 * Math.min(...lows) && p <= 1.01 * Math.max(...highs);
  // (high and low hold the close it is given; one that a New York row has of its own widens nothing: the day would be drawn
  // another way that evening than from the next one on)
  const closing = (v: (number | null)[], close: number) => [v[0], Math.max(v[1] ?? close, close), Math.min(v[2] ?? close, close), close, v[4]];
  const same = (x: (number | null)[], y: (number | null)[]) => x.every((v, i) => v === y[i]);

  const own = b.rows.filter((x) => x.day === day);
  // (the one-day answer's row only where the long answer's is no whole one)
  const all = [0, 1, 2].every((k) => own.some((x) => x.v[k] !== null)) ? own : [...own, ...(o?.rows.filter((x) => x.day === day) ?? [])];
  const of = (k: number) => all.map((x) => x.v[k]).filter((v): v is number => v !== null);
  const [open, highs, lows, closes, volumes] = [of(0), of(1), of(2), of(3), of(4)];
  const close = behind && b.dayOf(nowMs / 1000) === day ? price : closes[closes.length - 1] ?? (fits(price, lows, highs) ? price : null);
  let rows = b.rows;
  if (!open.length || !highs.length || !lows.length || close === null) lacking = true;
  else {
    const whole = [open[0], Math.max(...highs), Math.min(...lows), close, volumes.length ? Math.max(...volumes) : null];
    const v = behind || !closes.length ? closing(whole, close) : whole;
    if (own.length !== 1 || !same(own[0].v, v)) {
      const rest = rows.filter((x) => x.day !== day);
      const place = rest.filter((x) => (x.day ?? "") < day).length;
      rows = [...rest.slice(0, place), { s: own.length ? own[0].s : b.meta.regularMarketTime, day, v }, ...rest.slice(place)];
    }
  }
  if (rows === b.rows) return { body, lacking };
  const quote = { ...b.q, ...Object.fromEntries(PRICES.map((k, i) => [k, rows.map((x) => x.v[i])])) };
  const result = { ...b.r, timestamp: rows.map((x) => x.s), indicators: { ...rec(b.r.indicators), quote: [quote] } };
  return { body: { ...rec(body), chart: { ...b.chart, result: [result] } }, lacking };
};

// {chart: {result: [{meta, timestamp: [s], indicators: {quote: [{open, high,
// low, close, volume}]}}]}} -> its rows as they came (a missing price null),
// each on the exchange's own date, and its last price with that price's time.
// Null when the answer is not of days: Yahoo makes a long read coarser at times
// and says so in meta.dataGranularity.
export const yahooDays = (body: unknown): { rows: Dev25Row[]; priced: Priced } | null => {
  const r = first(rec(rec(body)?.chart)?.result);
  const meta = rec(r?.meta);
  const q = first(rec(r?.indicators)?.quote);
  const ts = r?.timestamp;
  if (!q || !Array.isArray(ts) || (meta?.dataGranularity !== undefined && meta.dataGranularity !== "1d")) return null;
  const offsetMs = (num(meta?.gmtoffset) ?? 0) * 1000;
  const at = (name: string, i: number): number | null => num((q[name] as unknown[] | undefined)?.[i]);
  const rows = ts.flatMap((t, i): Dev25Row[] => {
    const day = dayAt(t, offsetMs);
    if (day === null) return [];
    return [{ day, open: at("open", i), high: at("high", i), low: at("low", i), close: at("close", i), volume: at("volume", i) }];
  });
  const priced = dayAt(meta?.regularMarketTime, offsetMs) === null ? null : (meta?.regularMarketTime as number) * 1000;
  return { rows, priced: { price: num(meta?.regularMarketPrice), at: priced } };
};
