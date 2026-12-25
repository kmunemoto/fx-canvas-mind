// v22 (2026-12-25, docs §8.172): a Tokyo share's days as Yahoo answers them,
// for the owner's 25-day-average method (_shared/dev25.ts). Apart from
// stocks.ts, which signal-alerts bundles too: the emails' code stays as it is.

import { YAHOO_CHART } from "./stocks.ts";
import type { Dev25Row, Priced } from "../_shared/dev25.ts";

// Every day from 2000 on (or the share's listing), in the form the study read
// them (research/ma25dev-fetch.py): what was bought more than ten years ago and
// never came back is there too. The chart's own bars are the newest of the same
// answer.
const FROM_S = 946_684_800; // 2000-01-01T00:00:00Z
export const yahooDaysUrl = (symbol: string, nowMs: number): string =>
  `${YAHOO_CHART}/${encodeURIComponent(symbol)}?interval=1d&period1=${FROM_S}&period2=${Math.floor(nowMs / 1000) + 86_400}&includePrePost=false`;

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const first = (v: unknown): Record<string, unknown> | null => rec(Array.isArray(v) ? v[0] : null);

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
