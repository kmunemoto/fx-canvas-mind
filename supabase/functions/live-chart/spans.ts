// v24 (docs §8.177): a share's weeks and months, made of its days. Asked for "1wk" and
// "1mo" over all it has, Yahoo answered months, and quarters for a share listed long
// ago (2026-12-29: the weekly chart had drawn those); and the newest day stands in a
// row of its own beside its month's or its week's, which the chart took for the whole
// of it. Its days come as days: made of them, the 12,071 weeks and months of 8 US
// shares were as Yahoo's own asked for by their dates, and of 14 Tokyo ones 21,117 of
// 23,047; of the 1,930 others 1,883 begin with a holiday, and Yahoo's had the close
// before it for their opening price in 1,795.

import type { StockCandle } from "./stocks.ts";

export const isSpan = (interval: string): boolean => interval === "1week" || interval === "1month";

const DAY = 86_400_000;
// The Monday of a day's week, or the first of its month: the date its bar is named by
const spanOf = (day: string, interval: string): string => {
  if (interval === "1month") return `${day.slice(0, 7)}-01`;
  const ms = Date.parse(`${day}T00:00:00Z`);
  return new Date(ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
};

// `days`: a share's daily bars, oldest first
export const spansOf = (days: StockCandle[], interval: string): StockCandle[] => {
  const out: StockCandle[] = [];
  for (const d of days) {
    const datetime = spanOf(d.datetime, interval);
    const last = out[out.length - 1];
    if (last?.datetime !== datetime) {
      out.push({ ...d, datetime });
      continue;
    }
    const { volume, ...bar } = last;
    out[out.length - 1] = {
      ...bar, high: Math.max(bar.high, d.high), low: Math.min(bar.low, d.low), close: d.close,
      // (a sum with an unknown part is not known, as in parseYahooChart)
      ...(volume !== undefined && d.volume !== undefined ? { volume: volume + d.volume } : {}),
    };
  }
  return out;
};
