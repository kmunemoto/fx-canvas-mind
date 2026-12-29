// v24 (docs §8.176): a Tokyo share's bars while its prices are still on the way.
// Yahoo has them some fifteen minutes late, so at 10:00 the 9:00 hour is in its
// answer only up to 9:45. Called closed by the clock, as every other feed's bars
// are, that bar stood on the 1-hour chart at the 9:45 price until the next was
// over too, an hour later: with its RSI and the signals judged on it. Here a bar goes on
// forming until its last price is in, and the chart is told when to ask again.
// Apart from logic.ts, which the emails read their bars with too.

import { barOpenMs } from "../analyze/state.ts";
import { TOKYO_IN_MS, TOKYO_LATE_MS, tokyoFrom, tokyoLast, tokyoNext, tokyoOver } from "../_shared/tokyo.ts";
import { barEndMs, LIVE_STEP_MS, readBars, type ReadSource } from "./logic.ts";
import { stockMarketOf, type StockCandle } from "./stocks.ts";

export const isTokyo = (symbol: string): boolean => stockMarketOf(symbol) === "jp";

const MIN = 60_000;
// A day's first price was in Yahoo's answer 10 seconds after it was due in 37 of 40
// shares (2026-12-29): asked for at once, the answer is the one before it
const FIRST_MS = 30_000;
// A price alone in its bar so long after the bar is over: Yahoo had given every other
// bar a row of its own by then (39 of 39 that morning, three minutes after)
const ALONE_MS = 5 * MIN;
// Trading over for the morning or for the day, its last bars are asked for so long: of
// 29 shares with a bar at 11:30 half had its own row at noon, all at 12:16 (that day)
const AFTER_MS = 60 * MIN;
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// The next whole minute after `ms` (the chart asks a few seconds after it)
const minute = (ms: number) => (Math.floor(ms / MIN) + 1) * MIN;

export interface TokyoBars {
  closed: StockCandle[];
  forming: StockCandle | null;
  // when the chart should ask for its bars again
  askAt: number;
}
// `readMs`: when Yahoo gave the answer; `priced`: the time of its last price
export const tokyoBars = (bars: StockCandle[], interval: string, nowMs: number, readMs: number, priced: number | null): TokyoBars => {
  const step = ["1day", "1week", "1month"].includes(interval) ? null : LIVE_STEP_MS[interval];
  // what was traded up to here is in the answer
  const upTo = Math.max(priced ?? -Infinity, readMs - TOKYO_IN_MS);
  const closed: StockCandle[] = [];
  let forming: StockCandle | null = null;
  // Till a bar has a row of its own Yahoo's answer has only a point at the last price
  // for it, stamped with that price's time (docs §8.168): no bar's open, high or low,
  // and none of the timeframe's times. The chart makes the bar from the prices
  // themselves meanwhile. A share seldom traded has none till its next price comes: its
  // point is the bar, once nothing else has come for it
  let point = false;
  bars.forEach((c, i) => {
    const at = barOpenMs(c.datetime);
    const off = step !== null && i === bars.length - 1 ? at % step : 0;
    const open = at - off;
    const end = barEndMs(interval, open);
    if (!Number.isFinite(end)) return;
    if (off > 0 && readMs < tokyoOver(end) + ALONE_MS) point = true;
    // (a newer bar has a price: nothing more of this one is to come)
    else if (end <= nowMs && (i < bars.length - 1 || tokyoLast(end) <= upTo)) closed.push(off > 0 ? { ...c, datetime: stamp(open) } : c);
    else if (open <= nowMs && nowMs < tokyoOver(end)) forming = c;
    // else it stopped forming while Yahoo gave no newer answer: left out till it does (#146)
  });
  const f = forming as StockCandle | null;
  // (one made at the bar's very first second is its first price: told by its volume)
  const first = f !== null && step !== null && f.volume === 0 && f.high === f.low;
  if (point || first) return { closed, forming: f, askAt: minute(nowMs) };
  if (f) return { closed, forming: f, askAt: tokyoOver(barEndMs(interval, barOpenMs(f.datetime))) };
  // None forming: each minute from when the first price is due, while it trades and for
  // an hour after, as the last ones and their rows still come; else not till the next
  // first one. (A day's, a week's and a month's answer is all the share's days: after
  // ten minutes, every ten)
  const due = (tokyoFrom(nowMs - AFTER_MS) ?? tokyoFrom(nowMs) ?? tokyoNext(nowMs)) + TOKYO_LATE_MS + FIRST_MS;
  const again = minute(step === null && nowMs >= due + 10 * MIN ? nowMs + 9 * MIN : nowMs);
  return { closed, forming: null, askAt: Math.max(due, again) };
};

export const tokyoRead = (pair: string, interval: string, b: TokyoBars, nowMs: number, from: ReadSource) => ({
  ...readBars(pair, interval, b.closed, b.forming, null, nowMs, from),
  ask_at: new Date(b.askAt).toISOString(),
});
