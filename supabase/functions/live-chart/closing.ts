// v24 (docs §8.176): the closing price's own row. Once a day's trading is over
// Yahoo's answer on a short timeframe ends with the price the closing auction made, a
// row of its own at the session's end: one price, no volume. While Yahoo still names
// that session as the current one, parseYahooChart joins it to the day's last bar. But
// from midnight there Yahoo names the next (2026-12-29, New York: the day before's at
// 21:21, the day's at 0:22), and on 30 minutes and less the row stood as a bar of its
// own until the next day's first price: at 16:00 for a share of New York, all the
// afternoon and evening in Japan; at 15:30 for a Tokyo one, till 9:15 (40 of 40 that
// morning). Joined here all the same. Apart from stocks.ts, which the emails read their
// bars with too.

import { barOpenMs } from "../analyze/state.ts";
import type { StockCandle } from "./stocks.ts";

type Rec = Record<string, unknown>;
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const rec = (v: unknown): Rec | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : null);

// An answer's own times (ms): its last price's, and when the session it names as the
// current one ends (today's; after the close, or on a holiday, maybe another day's)
export const answerTimes = (body: unknown): { priced: number | null; ends: number | null } => {
  const result = rec(rec(body)?.chart)?.result;
  const meta = rec(rec(Array.isArray(result) ? result[0] : null)?.meta);
  const [priced, ends] = [num(meta?.regularMarketTime), num(rec(rec(meta?.currentTradingPeriod)?.regular)?.end)];
  return { priced: priced === null ? null : priced * 1000, ends: ends === null ? null : ends * 1000 };
};

const DAY = 86_400_000;
// The bars of an answer whose session ends at `ends`: the last one, if it is one price
// without a volume, made when trading ends or later in its day, goes into the bar
// before it, when that is of the same day (a day trades less than twelve hours, and is
// shut for more). One made earlier in the day is of a bar of its own: a share seldom
// traded. (After a day that ended early the row stands, as before)
export const joinClosing = (bars: StockCandle[], ends: number | null): StockCandle[] => {
  const [prev, last] = bars.slice(-2);
  if (!last || ends === null || last.volume !== 0 || last.high !== last.low) return bars;
  const at = barOpenMs(last.datetime);
  const after = (((at - ends) % DAY) + DAY) % DAY;
  if (after >= DAY / 2 || at - barOpenMs(prev.datetime) >= DAY / 2) return bars;
  return [...bars.slice(0, -2), { ...prev, high: Math.max(prev.high, last.high), low: Math.min(prev.low, last.low), close: last.close }];
};
