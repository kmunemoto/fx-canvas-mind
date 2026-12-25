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

// ---- the newest day, made whole -----------------------------------------------------------
//
// Once a Tokyo day is over Yahoo leaves its close out: in every answer longer
// than one day the row has its open, high, low and volume and no close, for
// hours (2026-12-26 at 1:57, 1:59 and 2:01 in Japan: 434 shares of 434, 59 of
// 60, 60 of 61; the one row that was whole closed at Yahoo's last price). A row
// without a close is no bar, so all night the day just finished would be
// missing from the chart and from the method — the very hours in which its
// signal has to be seen. Its close stands in the same answer: the last price
// (meta.regularMarketPrice), which is of that day. So of the day of the last
// price: the rows made one, the last price its close where they have none.
// `oneDay`: Yahoo's answer of that day alone (the ticker's request), which had
// the whole row at the same hours; for a day the long answer lacks altogether.
// `lacking`: the day of the last price is still not there.
const parts = (body: unknown) => {
  const chart = rec(rec(body)?.chart);
  const r = first(chart?.result);
  const meta = rec(r?.meta);
  const q = first(rec(r?.indicators)?.quote);
  const ts = r?.timestamp;
  if (!chart || !r || !meta || !q || !Array.isArray(ts)) return null;
  const offsetMs = (num(meta.gmtoffset) ?? 0) * 1000;
  const dayOf = (s: unknown): string | null => (num(s) === null ? null : new Date((s as number) * 1000 + offsetMs).toISOString().slice(0, 10));
  return { chart, r, meta, q, ts, dayOf };
};
const PRICES = ["open", "high", "low", "close", "volume"] as const;
export const newestWhole = (body: unknown, oneDay: unknown = null): { body: unknown; lacking: boolean } => {
  const b = parts(body);
  const price = num(b?.meta.regularMarketPrice);
  const day = b?.dayOf(b.meta.regularMarketTime) ?? null;
  if (!b || day === null || price === null || price <= 0) return { body, lacking: false };
  const at = b.ts.flatMap((t, i) => (b.dayOf(t) === day ? [i] : []));
  const has = (q: Rec, i: number) => PRICES.slice(0, 4).every((k) => num((q[k] as unknown[] | undefined)?.[i]) !== null);
  if (at.length === 1 && has(b.q, at[0])) return { body, lacking: false };
  const newest = b.dayOf(b.ts[b.ts.length - 1]);
  // (a day before the newest row's that has no row: a gap of Yahoo's, not a day still to come)
  if (at.length === 0 && newest !== null && newest > day) return { body, lacking: false };
  const o = parts(oneDay);
  const rows = [
    ...at.map((i) => PRICES.map((k) => num((b.q[k] as unknown[] | undefined)?.[i]))),
    ...(o ? o.ts.flatMap((t, i) => (o.dayOf(t) === day ? [PRICES.map((k) => num((o.q[k] as unknown[] | undefined)?.[i]))] : [])) : []),
  ];
  const of = (k: number) => rows.map((x) => x[k]).filter((v): v is number => v !== null);
  const [open, highs, lows, closes, volumes] = [of(0), of(1), of(2), of(3), of(4)];
  if (!open.length || !highs.length || !lows.length) return { body, lacking: true };
  const close = closes[closes.length - 1] ?? price;
  const whole = [open[0], Math.max(...highs, close), Math.min(...lows, close), close, volumes.length ? Math.max(...volumes) : null];
  const kept = b.ts.map((_, i) => i).filter((i) => !at.includes(i));
  const place = at.length ? kept.filter((i) => i < at[0]).length : kept.length;
  const put = (a: unknown, v: unknown): unknown[] => {
    const out: unknown[] = kept.map((i) => (a as unknown[] | undefined)?.[i] ?? null);
    out.splice(place, 0, v);
    return out;
  };
  const quote = { ...b.q, ...Object.fromEntries(PRICES.map((k, i) => [k, put(b.q[k], whole[i])])) };
  const result = { ...b.r, timestamp: put(b.ts, at.length ? b.ts[at[0]] : b.meta.regularMarketTime), indicators: { ...rec(b.r.indicators), quote: [quote] } };
  return { body: { ...rec(body), chart: { ...b.chart, result: [result] } }, lacking: false };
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
    const s = num(t);
    if (s === null) return [];
    const day = new Date(s * 1000 + offsetMs).toISOString().slice(0, 10);
    return [{ day, open: at("open", i), high: at("high", i), low: at("low", i), close: at("close", i), volume: at("volume", i) }];
  });
  const priced = num(meta?.regularMarketTime);
  return { rows, priced: { price: num(meta?.regularMarketPrice), at: priced === null ? null : priced * 1000 } };
};
