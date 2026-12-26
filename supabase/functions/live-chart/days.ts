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

// ---- the newest days, made whole ----------------------------------------------------------
//
// On the night looked at, Yahoo had left the close of the Tokyo day just over
// out of every answer longer than one day (2026-12-26 at 1:57, 1:59 and 2:01 in
// Japan: 434 shares of 434, 59 of 60, 60 of 61; the one row that was whole
// closed at Yahoo's last price), though the row had its open, high and low (428
// of the 434, counted at 3:15; five on which nothing was traded that day had no
// price at all). By 7:00 the close was there, in each of the 61 shares asked at
// that hour. A row without a close is no bar, so all night the day just finished
// would be missing from the chart and from the method — the very hours in which
// its signal has to be seen. But the close stands in the same answer: the last
// price (meta.regularMarketPrice), which is of that day. So of the day of the
// last price the rows are made one, and the last price is its close: always
// while it is that day in Japan (the row may lag behind the price), and later
// where the row has none. `oneDay`: Yahoo's answer of that day alone (the
// ticker's request), which had the whole row at the same hours, for a day the
// long answer lacks altogether; and it names the close before that day, for a
// day before that still has none the next morning. `lacking`: one of the two is
// not there.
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
export const newestWhole = (body: unknown, nowMs: number, oneDay: unknown = null): { body: unknown; lacking: boolean } => {
  const b = parts(body);
  const last = num(b?.meta.regularMarketPrice);
  if (!b || b.day === null || last === null || last <= 0) return { body, lacking: false };
  const price = Math.fround(last);
  const day = b.day;
  const o = parts(oneDay);
  let lacking = false;
  const fits = (p: number, lows: number[], highs: number[]) => p >= 0.99 * Math.min(...lows) && p <= 1.01 * Math.max(...highs);
  // (high and low hold the close it is given)
  const closing = (v: (number | null)[], close: number) => [v[0], Math.max(v[1] ?? close, close), Math.min(v[2] ?? close, close), close, v[4]];
  const same = (x: (number | null)[], y: (number | null)[]) => x.every((v, i) => v === y[i]);

  const own = b.rows.filter((x) => x.day === day);
  // (the one-day answer's row only where the long answer's is no whole one)
  const all = [0, 1, 2].every((k) => own.some((x) => x.v[k] !== null)) ? own : [...own, ...(o?.rows.filter((x) => x.day === day) ?? [])];
  const of = (k: number) => all.map((x) => x.v[k]).filter((v): v is number => v !== null);
  const [open, highs, lows, closes, volumes] = [of(0), of(1), of(2), of(3), of(4)];
  const close = b.dayOf(nowMs / 1000) === day ? price : closes[closes.length - 1] ?? (fits(price, lows, highs) ? price : null);
  let rows = b.rows;
  if (!open.length || !highs.length || !lows.length || close === null) lacking = true;
  else {
    const v = closing([open[0], Math.max(...highs), Math.min(...lows), null, volumes.length ? Math.max(...volumes) : null], close);
    if (own.length !== 1 || !same(own[0].v, v)) {
      const rest = rows.filter((x) => x.day !== day);
      const place = rest.filter((x) => (x.day ?? "") < day).length;
      rows = [...rest.slice(0, place), { s: own.length ? own[0].s : b.meta.regularMarketTime, day, v }, ...rest.slice(place)];
    }
  }
  // the trading day before it. (The close named for it was right for 60 shares
  // of 60, but at an hour when the close of the day before THAT was the last one
  // there was: whether Yahoo names the right day's while this one's is out has
  // not been seen. So the same number as the close before it is not taken: a
  // share that did not move waits too.)
  const past = rows.filter((x) => x.day !== null && x.day < day && x.v.some((y) => y !== null));
  const before = past[past.length - 1];
  if (before && before.v[0] !== null && before.v[3] === null) {
    const named = o && o.day === day ? num(o.meta.chartPreviousClose) : null;
    const said = named === null ? null : Math.fround(named);
    const seen = before.v.slice(0, 3).filter((v): v is number => v !== null);
    const older = past.map((x) => x.v[3]).filter((v): v is number => v !== null);
    if (said === null || !fits(said, seen, seen) || said === older[older.length - 1]) lacking = true;
    else rows = rows.map((x) => (x === before ? { ...x, v: closing(x.v, said) } : x));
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
