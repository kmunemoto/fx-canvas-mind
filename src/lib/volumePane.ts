// The chart's volume pane (2026-12-17). The owner: 「出来高表示するやつ、なんて
// いうテクニカル指標かちょっとわからんねんけど、ちょっとそれ追加してほしい。
// チャートに。」; told that the pairs and gold have no volume, the owner chose
// 「FX・金は代わりを出す」.
//
// So the pane holds one bar per candle:
//   * a share's volume, as Yahoo gives it (live-chart/stocks.ts StockCandle,
//     carried by the bars read since live-chart v21) — a bar without one has
//     nothing drawn, never 0 by guess;
//   * a pair's or gold's range, high − low, in its place: GMO's and Twelve
//     Data's bars as this app reads them carry no volume (nor do gold's
//     1-minute bars, made from the Swissquote prices the server records), and
//     the pane says it is the range, not volume.
// Each bar is coloured by its own candle's direction (close at or above open:
// up), whatever an indicator paints the candles.
import type { NumericCandle } from "@/lib/types";

// one value per candle: the volume (a share) or the range (a pair, gold);
// null where there is none
export const volumePaneValues = (candles: ReadonlyArray<NumericCandle>, stock: boolean): Array<number | null> =>
  candles.map((c) => {
    if (stock) return typeof c.volume === "number" && Number.isFinite(c.volume) && c.volume >= 0 ? c.volume : null;
    const r = c.high - c.low;
    return Number.isFinite(r) && r >= 0 ? r : null;
  });

// each candle's own direction: true when it closed at or above its open
export const volumePaneUp = (candles: ReadonlyArray<NumericCandle>): boolean[] => candles.map((c) => c.close >= c.open);

// the pane's top: the largest value among the bars on screen [from, to), with
// a little room above it (1 when there is none, so the scale is never 0 high)
export const volumePaneTop = (values: ReadonlyArray<number | null>, from: number, to: number): number => {
  let top = 0;
  for (let i = Math.max(0, from); i < Math.min(values.length, to); i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v) && v > top) top = v;
  }
  return top > 0 ? top * 1.08 : 1;
};

// a count in full, its thousands grouped ("12,345,678")
export const groupedCount = (v: number): string => {
  const n = Math.round(v);
  return `${n < 0 ? "-" : ""}${String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
};

// a count short enough for the axis tag ("950", "12.3K", "4.5M", "1.2B")
const MARKS = [[1e3, "K"], [1e6, "M"], [1e9, "B"]] as const;
export const compactCount = (v: number): string => {
  const a = Math.abs(v);
  if (Math.round(a) < 1000) return String(Math.round(v));
  let k = a >= 1e9 ? 2 : a >= 1e6 ? 1 : 0;
  // 999,960 is 1.0M, not 1000.0K
  if (k < 2 && Math.abs(Number((v / MARKS[k][0]).toFixed(1))) >= 1000) k++;
  return `${(v / MARKS[k][0]).toFixed(1)}${MARKS[k][1]}`;
};
