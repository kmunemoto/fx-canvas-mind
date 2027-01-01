// v25 (docs §8.179): a New York share's bars on the charts of an hour and less, by the clock.
// Yahoo's answer has a bar's own row (15:30:00) only some time after the bar began; till then a
// point at the last price stands for it, stamped with that price's time (15:30:03; docs §8.168).
// Taken for the bar as it came, it was another one to an open chart than the row that followed:
// both stood there, after the close until the next day; and its end, and with it the next read,
// came those seconds late, more of them with every bar (up to a minute on a 1-minute chart).
// Here, as with a Tokyo share's (tokyo.ts), a bar has its timeframe's own time and is over once a
// price from after it is in, and the chart is told when to ask again where that is not its end.
// Apart from logic.ts, which the emails read their bars with too.

import { barOpenMs } from "../analyze/state.ts";
import { barEndMs, fallbackRead, LIVE_STEP_MS, readBars, type ReadSource } from "./logic.ts";
import type { StockCandle } from "./stocks.ts";

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : null);

const SEC = 1_000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
// New York's prices come at once: one from a bar's end or later, in the answer's bars, is taken for the
// sign that all of the bar's are in (what Yahoo corrects some fifteen minutes later: docs §8.176).
// Where nothing has been traded since there is none, and it is over so long after
const WAIT_MS = MIN;
// ... but the day's last bar ends with the closing auction's price, which comes later: a last price stamped
// at the close or after was in the answers of twenty-six shares of thirty-nine a minute after the close, and
// of the other thirteen between the tenth minute and the twentieth (2026-12-31; one's fifteen minutes after)
const CLOSING_MS = 21 * MIN;
// ... and is asked for so many minutes after the close by a bar that goes on till later (an hour's, a day's);
// by the others each minute
const LOOKS = [1, 5, 16, 21];
// A bar's own row was there a minute after the bar began for two bars of three, after two minutes for all
// but one of twenty-five (2026-12-31): a point that has stood alone for longer than this is taken for all there is
const ROW_MS = 3 * MIN;
// In its first seconds a bar is little more than its point. Later the point has neither its open nor its
// high and low, and the bar the chart has made of the prices is the better one: it is left out then
const BEGUN_MS = 15 * SEC;
// The bar just over is not whole yet: asked for again so long after its end (index.ts keeps an answer
// for twenty seconds, and the chart asks four after the time it is told), then each minute
export const LATE_MS = 21 * SEC;
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
// The next whole minute after `ms` (the chart asks a few seconds after it)
const minute = (ms: number) => (Math.floor(ms / MIN) + 1) * MIN;
// When the bar of `ms` began (a day there begins at half past, and with it its bars)
const slotOf = (ms: number, step: number) => ms - ((ms - HOUR / 2) % step);

// The trading day an answer names, from its opening to its close (ms): today's, from midnight there on
// the next one's; 16:00 there, 13:00 on a short day
export type Day = [number, number];
export const dayOf = (body: unknown): Day | null => {
  const result = rec(rec(body)?.chart)?.result;
  const r = rec(rec(rec(rec(Array.isArray(result) ? result[0] : null)?.meta)?.currentTradingPeriod)?.regular);
  const [start, end] = [r?.start, r?.end];
  return typeof start === "number" && typeof end === "number" && end > start ? [start * SEC, end * SEC] : null;
};
// Are an answer's bars up to its last price? While it traded they were in all but 7 of 840 answers; some
// ten seconds after the close in two shares of ten at most, after some forty-five in eight (2026-12-30)
// (Yahoo's rows are single precision, days.ts: over 131,072 dollars a cent or more off the last price)
export const upTo = (bars: StockCandle[], price: number | undefined): boolean =>
  price === undefined || bars.length === 0 || Math.abs(bars[bars.length - 1].close - Math.fround(price)) < 0.006;
// When to look for the closing price next, by an answer of `readMs` (one that was due since then, and Yahoo
// gave no answer: each minute)
const closingLook = (day: Day | null, nowMs: number, readMs: number): number | null => {
  const look = day === null ? undefined : LOOKS.map((m) => day[1] + m * MIN).find((x) => x > readMs);
  return look === undefined ? null : look > nowMs ? look : minute(nowMs);
};

// In the first minute after the close an answer may have the closing price's own row before the day's last
// bar has one: joined to the bar before that (stocks.ts) it would be that one's price. Left out of it then
export const beforeClosing = (body: unknown, interval: string, readMs: number): unknown => {
  const day = dayOf(body);
  const step = LIVE_STEP_MS[interval];
  if (day === null || readMs >= day[1] + WAIT_MS) return body;
  const chart = rec(rec(body)?.chart) as { result: Rec[] };
  const [ts, quote] = [chart.result[0].timestamp, rec(chart.result[0].indicators)?.quote];
  const close = rec(Array.isArray(quote) ? quote[0] : null)?.close;
  if (!Array.isArray(ts) || !Array.isArray(close)) return body;
  const n = ts.findIndex((t) => t * SEC >= day[1]); // (all rows from there on: there may be two, or one without prices)
  let i = n - 1;
  while (i >= 0 && typeof close[i] !== "number") i--;
  if (i < 0 || slotOf(ts[i] * SEC, step) >= slotOf(day[1] - 1, step)) return body;
  return { chart: { ...chart, result: [{ ...chart.result[0], timestamp: ts.slice(0, n) }] } };
};

export interface NewYorkBars {
  closed: StockCandle[];
  forming: StockCandle | null;
  // when the chart should ask for its bars again (null: when the bar closes, as ever)
  askAt: number | null;
}
// `readMs`: when Yahoo gave the answer; `priced`: the time of its last price (null: its bars lack it)
export const newYorkBars = (bars: StockCandle[], interval: string, nowMs: number, readMs: number, priced: number | null, day: Day | null): NewYorkBars => {
  const step = LIVE_STEP_MS[interval];
  const slot = (ms: number) => slotOf(ms, step);
  // A point beside its bar's own row is that bar's last price (parseYahooChart joins it, but where the
  // answer ends with a row without prices)
  const [prev, tail] = [bars[bars.length - 2], bars[bars.length - 1]];
  if (prev && barOpenMs(prev.datetime) >= slot(barOpenMs(tail.datetime)) && barOpenMs(prev.datetime) <= barOpenMs(tail.datetime)) {
    const whole = { ...prev, high: Math.max(prev.high, tail.high), low: Math.min(prev.low, tail.low), close: tail.close };
    return newYorkBars([...bars.slice(0, -2), whole], interval, nowMs, readMs, priced, day);
  }
  const closed: StockCandle[] = [];
  let forming: StockCandle | null = null;
  let askAt: number | null = null;
  bars.forEach((c, i) => {
    const at = barOpenMs(c.datetime);
    const newest = i === bars.length - 1;
    const open = slot(at);
    const end = barEndMs(interval, open);
    if (!Number.isFinite(end)) return;
    const point = newest && (at > open || (c.volume === 0 && c.high === c.low));
    // (the day's last hour ends at half past four, and has its last price at four)
    const last = day !== null && open < day[1] && day[1] < end ? day[1] : end;
    const closing = last === day?.[1];
    const none = last + (closing ? CLOSING_MS : WAIT_MS);
    if (point && i > 0) {
      const begun = readMs < open + BEGUN_MS && (barOpenMs(prev.datetime) === open - step || open === day?.[0]);
      if (!begun && readMs < Math.min(at + ROW_MS, end + WAIT_MS)) return;
    }
    const bar = point ? { datetime: stamp(open), open: c.open, high: c.high, low: c.low, close: c.close } : c;
    // (a price from the close on may not be the auction's yet in the first seconds: it was another one in two
    // shares of nine four seconds after the close, in one of twenty-six from the first minute on)
    const came = !point && priced !== null && last <= priced && (!closing || last + WAIT_MS <= readMs);
    // (a newer bar has a price: nothing more of this one is to come)
    if (end <= nowMs && (!newest || none <= readMs || came)) closed.push(bar);
    // else it forms still, or waits for its last prices. But one that was forming in an answer Yahoo has not
    // followed by a newer one is neither: left out till it does (#146)
    else if (open <= nowMs && (nowMs < end || last <= readMs)) {
      forming = bar;
      const next = nowMs >= end && nowMs < end + LATE_MS ? end + LATE_MS : point || nowMs >= end ? minute(nowMs) : closingLook(day, nowMs, readMs);
      askAt = next !== null && (nowMs >= end || next < end) ? next : null;
    }
  });
  if (forming === null && day !== null && day[0] <= nowMs && readMs < day[1] + CLOSING_MS) {
    // None forming, while it trades and till an answer from after the closing price's minutes is in: the bar
    // just over has no row yet, or the one that trades now has none, or the day's last one may still change
    // (it was at a price from after the close, but not at the auction's)
    const over = nowMs < day[1] ? slot(nowMs) : day[1];
    const whole = closed.length > 0 && barEndMs(interval, barOpenMs(closed[closed.length - 1].datetime)) >= over;
    askAt = !whole && nowMs < over + LATE_MS ? over + LATE_MS : minute(nowMs);
  }
  return { closed, forming, askAt };
};

// A New York share's chart: the bars above, or its days, weeks and months, for which only the closing
// price is asked for besides
export const newYorkRead = (pair: string, interval: string, bars: StockCandle[], nowMs: number, readMs: number, priced: number | null, day: Day | null, from: ReadSource) => {
  if (!(LIVE_STEP_MS[interval] < DAY)) {
    const read = fallbackRead(pair, interval, bars, nowMs, from);
    const look = closingLook(day, nowMs, readMs);
    return look === null || (read.next_close !== null && Date.parse(read.next_close) <= look) ? read : { ...read, ask_at: new Date(look).toISOString() };
  }
  const { closed, forming, askAt } = newYorkBars(bars, interval, nowMs, readMs, priced, day);
  const read = readBars(pair, interval, closed, forming, null, nowMs, from);
  return askAt === null ? read : { ...read, ask_at: new Date(askAt).toISOString() };
};
