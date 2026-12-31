// v24 (docs §8.176): a Tokyo share's bars while its prices are still on the way.
// Yahoo has them some fifteen minutes late, so at 10:00 the 9:00 hour is in its
// answer only up to 9:45. Called closed by the clock, as every other feed's bars
// are, that bar stood on the 1-hour chart at the 9:45 price until the next was
// over too, an hour later: with its RSI and the signals judged on it. Here a bar goes on
// forming until its last price is in, and the chart is told when to ask again.
// Apart from logic.ts, which the emails read their bars with too.

import { barOpenMs } from "../analyze/state.ts";
import { TOKYO_LATE_MS, tokyoFrom, tokyoLast, tokyoNext, tokyoOver, tokyoShut } from "../_shared/tokyo.ts";
import { barEndMs, LIVE_STEP_MS, readBars, type ReadSource } from "./logic.ts";
import { stockMarketOf, type StockCandle } from "./stocks.ts";

export const isTokyo = (symbol: string): boolean => stockMarketOf(symbol) === "jp";

const MIN = 60_000;
// A day's first price was in Yahoo's answer 10 seconds after it was due in 37 of 40
// shares (2026-12-29): asked for at once, the answer is the one before it
const FIRST_MS = 30_000;
// A bar's last price is in once the answer has one from its end or after: so it was in all
// of 5,056 looks (2026-12-29, forty shares). Where nothing has been traded since there is
// none, and the bar is over so long after its last moment of trading. The clock alone, at
// sixteen minutes, had called 20 of 33 shares' 15-minute bars over too soon at 11:31, and
// 6 of 34 at 15:31, when Yahoo's prices were later than ever; half an hour on all of 82
// were whole
const WAIT_MS = 35 * MIN;
// ... and a bar's own row may come later still: of 29 shares with one at 11:30, the
// morning's closing price, half had it at noon, all at 12:16 (that day). Trading over for
// the morning or for the day, its last bars are asked for so long too
const ROW_MS = 60 * MIN;
// But neither wait runs out while the auction's price of 11:30 or 15:30 is on its way: it
// tells of the bars before it, and may bring them what they lack. That day a share's last
// bar before the close, over at 15:10, had no row at 15:42 (its price was the answer's last
// one already) and had one with the closing price, at 15:45; and where nothing had been
// traded since 15:00 that price is the 14:00 bar's own
const SHUT_MS = 20 * MIN;
const waited = (last: number, wait: number): number => {
  const shut = tokyoShut(last + wait);
  return Math.max(last + wait, shut === null ? 0 : shut + SHUT_MS);
};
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
  const closed: StockCandle[] = [];
  let forming: StockCandle | null = null;
  let askAt: number | null = null;
  bars.forEach((c, i) => {
    const newest = i === bars.length - 1;
    const at = barOpenMs(c.datetime);
    const off = step === null ? 0 : at % step;
    const open = at - off;
    const end = barEndMs(interval, open);
    if (!Number.isFinite(end)) return;
    // Till a bar has a row of its own Yahoo's answer has only a point at the last price
    // for it, stamped with that price's time (docs §8.168): no bar's open, high or low,
    // no volume, and mostly none of the timeframe's times. The chart makes the bar from
    // the prices themselves meanwhile. A share seldom traded has none till its next price
    // comes: its point is the bar, once nothing else has come for it
    const point = newest && step !== null && (off > 0 || (c.volume === 0 && c.high === c.low));
    const bar = point ? { datetime: stamp(open), open: c.open, high: c.high, low: c.low, close: c.close } : c;
    const [last, due] = [tokyoLast(end), tokyoOver(end)];
    const none = waited(last, point ? ROW_MS : WAIT_MS);
    // (a newer bar has a price: nothing more of this one is to come)
    if (end <= nowMs && (!newest || none <= readMs || (!point && priced !== null && last <= priced))) closed.push(bar);
    // else it stopped forming while Yahoo gave no newer answer: left out till it does (#146)
    else if (open <= nowMs && (nowMs < due || (due <= readMs && nowMs < none))) {
      // (but on a share's first day of trading that point is all there is, and a chart
      // needs a bar to go on from: the answer's only one is given)
      if (off === 0 || bars.length === 1) forming = bar;
      // when its last price is due; not there by then, and for a row of its own, each minute
      askAt = point ? minute(nowMs) : Math.max(due, minute(nowMs));
    }
  });
  if (askAt !== null) return { closed, forming, askAt };
  // None forming: each minute from when the first price is due, while it trades and for
  // an hour after, as the last ones and their rows still come (and five minutes more, for
  // the bar over in that hour's last one, should Yahoo not answer just then); else not till
  // the next first one. (A day's, a week's and a month's answer is all the share's days:
  // after ten minutes, every ten)
  const due = (tokyoFrom(nowMs - ROW_MS - 5 * MIN) ?? tokyoFrom(nowMs) ?? tokyoNext(nowMs)) + TOKYO_LATE_MS + FIRST_MS;
  const again = minute(step === null && nowMs >= due + 10 * MIN ? nowMs + 9 * MIN : nowMs);
  return { closed, forming: null, askAt: Math.max(due, again) };
};

export const tokyoRead = (pair: string, interval: string, b: TokyoBars, nowMs: number, from: ReadSource) => ({
  ...readBars(pair, interval, b.closed, b.forming, null, nowMs, from),
  ask_at: new Date(b.askAt).toISOString(),
});
