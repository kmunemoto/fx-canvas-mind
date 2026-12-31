// Tokyo's hours by the clock, and how late its prices reach Yahoo (docs §8.141,
// §8.176). Deno-free: the live-chart function and the chart both read it. A
// trading day is not told from a holiday here.
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const JST = 9 * HOUR;
// (from 15:25 only orders are taken, for the closing auction at 15:30)
const [OPEN, LUNCH, AFTERNOON, ORDERS, CLOSE] = [9 * HOUR, 11.5 * HOUR, 12.5 * HOUR, 15 * HOUR + 25 * MIN, 15.5 * HOUR];

// Yahoo had a Tokyo price 891 to 933 seconds after it was made (2026-11-06, 1,418
// reads of 14 shares): it is due after LATE, and mostly there by IN (not always: about
// 11:30 and 15:30 on 2026-12-29 later, live-chart/tokyo.ts)
export const TOKYO_LATE_MS = 15 * MIN;
export const TOKYO_IN_MS = 16 * MIN;

const midnight = (ms: number) => Math.floor((ms + JST) / DAY) * DAY - JST;

// When the last price of a bar ending at `endMs` is made: at its end, if Tokyo
// trades then; else the last time it did, 11:30 for the hour the lunch break cuts,
// 15:30 for the last one and for a day's. (On 5 minutes and less the last one with
// trades ends at 15:25, or at 15:26 on 2 minutes, and has the auction's price as well:
// tokyoPriceMs)
export const tokyoLast = (endMs: number): number => {
  const day = midnight(endMs);
  const t = endMs - day;
  if (t <= OPEN) return day - DAY + CLOSE;
  if (t > LUNCH && t <= AFTERNOON) return day + LUNCH;
  return t >= ORDERS ? day + CLOSE : endMs;
};

// When the trading of `ms` began, or, in the lunch break, begins; null before the
// open and after the close
export const tokyoFrom = (ms: number): number | null => {
  const day = midnight(ms);
  const t = ms - day;
  return t < OPEN || t >= CLOSE ? null : day + (t < LUNCH ? OPEN : AFTERNOON);
};
// When trading stopped, where it is shut at `ms`: 11:30 in the lunch break, 15:30 from the
// close on and overnight; null while it goes on
export const tokyoShut = (ms: number): number | null => {
  const day = midnight(ms);
  const t = ms - day;
  if (t < OPEN) return day - DAY + CLOSE;
  return t >= CLOSE ? day + CLOSE : t >= LUNCH && t < AFTERNOON ? day + LUNCH : null;
};
// The next nine o'clock after `ms`
export const tokyoNext = (ms: number): number => {
  const open = midnight(ms) + OPEN;
  return open > ms ? open : open + DAY;
};

// When a bar ending at `endMs` is mostly over on a chart of these prices: at its end, or
// once the last of them should be in
export const tokyoOver = (endMs: number): number => Math.max(endMs, tokyoLast(endMs) + TOKYO_IN_MS);

// The time a price made at `ms` counts for where the newest bar is [openMs, endMs): the
// closing one (the auction's, stamped 15:30:00) is the day's last bar's, and begins none
export const tokyoPriceMs = (ms: number, openMs: number, endMs: number): number =>
  ms - midnight(ms) >= CLOSE && midnight(openMs) === midnight(ms) ? Math.min(ms, endMs - 1) : ms;
