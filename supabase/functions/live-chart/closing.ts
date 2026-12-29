// v24 (docs §8.176): the closing price's own row. Once a day's trading is over
// Yahoo's answer on a short timeframe ends with the price the closing auction made, a
// row of its own at the session's end: one price, no volume. While Yahoo still names
// that session as the current one, parseYahooChart joins it to the day's last bar. But
// from midnight there, it seems, Yahoo names the next (New York, 2026-12-28: that day's
// at 21:21, the next day's at 0:22; the change itself was not seen), and on 30 minutes
// and less the row stood as a bar of its own until the next day's first price: at 16:00
// for a share of New York, by that all the afternoon and evening in Japan; at 15:30 for a
// Tokyo one, till 9:15 (40 of 40 on 2026-12-29). Joined here all the same. Apart from
// stocks.ts, which the emails read their bars with too.

import { barOpenMs } from "../analyze/state.ts";
import { nyOffsetMs } from "../_shared/market-hours.ts";
import type { StockCandle } from "./stocks.ts";

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : null);

// When an answer's last price was made (ms)
export const pricedOf = (body: unknown): number | null => {
  const result = rec(rec(body)?.chart)?.result;
  const v = rec(rec(Array.isArray(result) ? result[0] : null)?.meta)?.regularMarketTime;
  return typeof v === "number" && Number.isFinite(v) ? v * 1000 : null;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
// An answer's bars: the last one, if it is one price without a volume, made when the
// market shuts or later by its own clock (15:30 in Tokyo, else 16:00 in New York), goes
// into the bar before it, when that is of the same day (a day trades less than twelve
// hours, and is shut for more). One made earlier in the day is of a bar of its own: a
// share seldom traded. (After a day that ended early the row stands, as before)
export const joinClosing = (bars: StockCandle[], tokyo: boolean): StockCandle[] => {
  const [prev, last] = bars.slice(-2);
  if (!last || last.volume !== 0 || last.high !== last.low) return bars;
  const at = barOpenMs(last.datetime);
  const clock = (at + (tokyo ? 9 * HOUR : nyOffsetMs(at))) % DAY;
  if (clock < (tokyo ? 15.5 : 16) * HOUR || at - barOpenMs(prev.datetime) >= DAY / 2) return bars;
  return [...bars.slice(0, -2), { ...prev, high: Math.max(prev.high, last.high), low: Math.min(prev.low, last.low), close: last.close }];
};
