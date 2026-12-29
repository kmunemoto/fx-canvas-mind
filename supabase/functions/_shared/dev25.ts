// The owner's 25-day-average method on a Tokyo share's daily chart
// (2026-12-25, a picture: 「1. 25日平均から20%以上下がったら→買う／2. 平均まで
// 戻ったら→売る」; the owner's yes to 「買いの線・買いと売りの印・過去の合図の一覧」
// the same day). The rule is "wait" of research/ma25dev.py, trade for trade —
// the owner does not sell at a loss — as counted in docs §8.171:
//
//   mean      the mean of the last 25 closes, the day's own included
//   buy       after a close at 0.8 x the mean or under it, the close before it
//             over 0.8 x its own mean: at the next trading day's open
//   sale      after a close at the mean or over it AND at the price paid or
//             over it: at the next trading day's open, if that open is at the
//             price paid or over it too; else it is held on
//   one position at a time: a signal while it is held buys nothing
//
// So no sale is at a loss, by construction, on any prices: how often it "wins"
// says nothing. What it cost to wait — how deep, how long, what is still held —
// is said beside every trade. The picture's third rule (「すぐ売る」) is not in it.
//
// It is counted from the first day Yahoo has (2000 at the earliest, as in the
// study) and the trades held at some time in the last ten years are answered:
// counted from ten years ago with nothing held, a share still held from before
// would look like one with nothing to say, and the list would change its own
// past as the ten years move on.
//
// A day still trading is never judged: its open carries out the order of the
// day before and its low counts for the deepest loss, its close is only the
// price now. Nothing here looks at a later day (a test cuts the days off).
// Prices are taken as they come, in Yahoo's single precision; "at" is taken with
// SPARE, so that this rounding decides nothing.
//
// Deno-free: the live-chart function answers with it, the chart and the tests
// import it. Facts only: every number of 「いま」 is worked out in the browser
// (src/lib/dev25.ts), at the price the chart shows.

export const DEV25 = { days: 25, line: 0.8 } as const;
// A close and a mean that are the same number can lie up to 1.2e-7 of it apart
// in single precision. Every real difference is larger: a tick of a Tokyo price
// is a 10,000th of it or more, and a close that is not at its mean stands at
// least a 25th of a tick from it, one not at the line a 125th (8e-7). The study
// took a billionth, less than the rounding: docs §8.172 says what that changed.
export const SPARE = 2e-7;
const UP = 1 + SPARE;
const DN = 1 - SPARE;
const N = DEV25.days;

// At the mean's 20% line or under it; at `level` or over it
export const atOrUnder = (price: number, line: number): boolean => price <= line * UP;
export const atOrOver = (price: number, level: number): boolean => price >= level * DN;
// A close more than 45% under or 80% over the close before it: a split Yahoo has
// not adjusted the older days for, or a real crash. The study left the trades
// that touch one out of its numbers (docs §8.171)
export const isJump = (close: number, before: number): boolean => !(close / before >= 0.55 && close / before <= 1.8);

// Yahoo's row of a day as it came (stocks.ts yahooDays); null where it left one
export interface Dev25Row {
  day: string;
  open: number | null;
  high: number | null;
  low: number | null;
  close: number | null;
  volume: number | null;
}
export interface Dev25Day {
  day: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number | null;
}

// A close that decided something: its day, the close, and the mean it is part of
export interface Dev25Close {
  day: string;
  close: number;
  mean: number;
}
export interface Dev25Trade {
  // the close that gave the signal, and the day at whose open it was bought
  signal: Dev25Close;
  bought: string;
  paid: number;
  // the lowest price on the way: the lows of the days it was held, and the price
  // it was sold at (not that day's low)
  low: number;
  // trading days from the day bought to the day sold (while held: to the newest)
  days: number;
  // the first close back at the mean but under the price paid (「まだ損」)
  back: Dev25Close | null;
  // the signals that came while it was held (they buy nothing)
  passed: Dev25Close[];
  // the sales the next open refused: the close that gave the signal, and the day
  // whose open was under the price paid
  refused: { signal: Dev25Close; day: string; open: number }[];
  // the close that gave the sale that was carried out, the day at whose open it
  // was sold, and that price (null while it is held)
  sale: Dev25Close | null;
  sold: string | null;
  price: number | null;
  // the first day with a jump (isJump) from 25 days before the buy to the end
  odd: string | null;
  // bought or sold on a day without volume, or bought (sold) on one of a single
  // price over (under) the close before it, locked at the limit perhaps: it may
  // not have been possible (not said of the day still trading). As the study
  // marked them.
  thin: boolean;
}
export interface Dev25Order {
  side: "buy" | "sell";
  // the close that gave it
  signal: Dev25Close;
  // that close against the close before it (−0.2: a fall of 20% in one day)
  move: number;
}
export interface Dev25Walk {
  trades: Dev25Trade[];
  // what is due at the next open, by the newest day judged
  order: Dev25Order | null;
  // the newest day judged closed over the buy line (only then is a close at it
  // or under it a new signal)
  armed: boolean;
}

// The days, oldest first, each once, as the study read them: a row without all
// four prices is no day, the high and the low hold the open and the close, and a
// later row of a day takes the place of the earlier one — but of the newest day
// they are joined (Yahoo may end its answer with a second row of one price).
export const dayBars = (rows: ReadonlyArray<Dev25Row>): Dev25Day[] => {
  const by = new Map<string, Dev25Day>();
  const whole = rows.filter((r) => [r.open, r.high, r.low, r.close].every((v) => typeof v === "number" && Number.isFinite(v) && v > 0));
  let newest = "";
  for (const r of whole) if (r.day > newest) newest = r.day;
  for (const r of whole) {
    const four = [r.open, r.high, r.low, r.close] as number[];
    const d: Dev25Day = { day: r.day, open: four[0], high: Math.max(...four), low: Math.min(...four), close: four[3], volume: r.volume };
    const had = r.day === newest ? by.get(r.day) : undefined;
    const volume = had && had.volume !== null && (d.volume === null || had.volume > d.volume) ? had.volume : d.volume;
    by.set(r.day, had ? { ...d, open: had.open, high: Math.max(had.high, d.high), low: Math.min(had.low, d.low), volume } : d);
  }
  return [...by.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
};

// The closes of the 24 days before day `t` (which may be the day after the last)
const before = (days: ReadonlyArray<Dev25Day>, t: number): number => {
  let s = 0;
  for (let i = t - N + 1; i < t; i++) s += days[i].close;
  return s;
};
const meanAt = (days: ReadonlyArray<Dev25Day>, t: number): number => (before(days, t) + days[t].close) / N;
// the first day of `from`..`to` that jumped
const jumpIn = (days: ReadonlyArray<Dev25Day>, from: number, to: number): string | null => {
  for (let i = Math.max(1, from); i <= Math.min(to, days.length - 1); i++) if (isJump(days[i].close, days[i - 1].close)) return days[i].day;
  return null;
};

// The trades of the days given. `judged`: how many of them are over; the rest
// (the day still trading) has an open and a low, but gives no signal.
export const dev25Walk = (days: ReadonlyArray<Dev25Day>, judged: number = days.length): Dev25Walk => {
  const n = days.length;
  const closeOf = (t: number): Dev25Close => ({ day: days[t].day, close: days[t].close, mean: meanAt(days, t) });
  // `side`: 1 bought, −1 sold: one price all day and over (under) the close before
  const thinAt = (t: number, side: 1 | -1) =>
    t < judged && (days[t].volume === 0 || (days[t].high === days[t].low && side * (days[t].open - days[t - 1].close) > 0));
  const trades: Dev25Trade[] = [];
  let pos: { b: number; trade: Dev25Trade } | null = null;
  let order: Dev25Order | null = null;
  // held up to day `s`: at its open if sold there, else through it
  const end = (s: number) => {
    if (!pos) return;
    const { b, trade } = pos;
    trade.days = s - b;
    trade.odd = jumpIn(days, b - N, s);
    trade.thin = thinAt(b, 1) || (trade.sold !== null && thinAt(s, -1));
  };
  for (let t = N; t < n; t++) {
    const d = days[t];
    // the order of the day before, at this day's open
    if (order?.side === "buy") {
      pos = {
        b: t,
        trade: { signal: order.signal, bought: d.day, paid: d.open, low: d.open, days: 0, back: null, passed: [], refused: [], sale: null, sold: null, price: null, odd: null, thin: false },
      };
      trades.push(pos.trade);
    } else if (order && pos) {
      const { trade } = pos;
      if (atOrOver(d.open, trade.paid)) {
        Object.assign(trade, { sale: order.signal, sold: d.day, price: d.open, low: Math.min(trade.low, d.open) });
        end(t);
        pos = null;
      } else trade.refused.push({ signal: order.signal, day: d.day, open: d.open });
    }
    order = null;
    if (pos) pos.trade.low = Math.min(pos.trade.low, d.low);
    if (t >= judged) break;
    // the day's close
    const now = closeOf(t);
    const move = d.close / days[t - 1].close - 1;
    if (pos && atOrOver(d.close, now.mean)) {
      if (atOrOver(d.close, pos.trade.paid)) order = { side: "sell", signal: now, move };
      else pos.trade.back ??= now;
    }
    if (!atOrUnder(days[t - 1].close, DEV25.line * meanAt(days, t - 1)) && atOrUnder(d.close, DEV25.line * now.mean)) {
      if (pos) pos.trade.passed.push(now);
      else order = { side: "buy", signal: now, move };
    }
  }
  end(n - 1);
  const last = Math.min(judged, n) - 1;
  return { trades, order, armed: last >= N - 1 && !atOrUnder(days[last].close, DEV25.line * meanAt(days, last)) };
};

// ---- Tokyo's day ------------------------------------------------------------------------
//
// Yahoo's row of a day changes until the closing auction (15:30 in Japan) is in
// it, and its Tokyo prices come some 15 minutes late (docs §8.141, on its shorter
// bars; docs §8.172, on the daily row: on 2026-12-28 the price of 15:30 came
// between the looks at 15:44 and 15:46, and was the close of each of 40 shares).
// From midnight until the morning the row of the day just finished has no close:
// the live-chart function gives it the last price (days.ts newestWhole).
// So a day is over once Yahoo's last price is of 15:30 or later AND the row's
// close is that price; else once the bars were read at 16:30 or later (a share
// without a trade at the close), which is `sure: false`; and on any later day in
// Japan. `readMs`: when the bars were read (not now: bars kept from before the
// close stay unfinished).
const HOUR = 3_600_000;
const MINUTE = 60_000;
const midnightJst = (day: string): number => Date.parse(`${day}T00:00:00Z`) - 9 * HOUR;
const closeJst = (day: string): number => midnightJst(day) + 15.5 * HOUR;
const latestJst = (day: string): number => midnightJst(day) + 16.5 * HOUR;
export const tokyoDay = (ms: number): string => new Date(ms + 9 * HOUR).toISOString().slice(0, 10);
// when an unfinished day is looked at again: Yahoo's delay and a little after
// the close, then every five minutes until 16:30
const AFTER_CLOSE = 16 * MINUTE;
const AGAIN = 5 * MINUTE;

export interface Priced {
  // Yahoo's last price in the same answer, and when it is from (null: not said)
  price: number | null;
  at: number | null;
}
export const tokyoDayOver = (day: string, close: number, readMs: number, priced: Priced): { over: boolean; sure: boolean } => {
  if (tokyoDay(readMs) > day) return { over: true, sure: true };
  const closed = priced.at !== null && priced.at >= closeJst(day) && (priced.price === null || Math.abs(close / priced.price - 1) < 1e-5);
  return closed ? { over: true, sure: true } : { over: readMs >= latestJst(day), sure: false };
};
export const tokyoJudgeAt = (day: string, readMs: number): number => Math.max(closeJst(day) + AFTER_CLOSE, Math.min(readMs + AGAIN, latestJst(day)));

// ---- what the live-chart function answers -------------------------------------------------

// The charts that have it: a Tokyo share's (Yahoo's ".T") daily one, no other
export const isDev25Share = (pair: string): boolean => /^[0-9][0-9A-Z]{3}\.T$/.test(pair);
export const isDev25Chart = (pair: string, interval: string): boolean => interval === "1day" && isDev25Share(pair);
export const LIST_YEARS = 10;

export interface Dev25Read {
  // the first day counted, the newest day judged, and how many days were judged
  from: string;
  to: string | null;
  days: number;
  // false: `to` was judged by the clock on the day itself; its close may change
  sure: boolean;
  // Yahoo answered the last ten years only: what was bought before is not known
  cut: boolean;
  // the trades held on or after this day are in `trades`
  list_from: string;
  // the day still trading
  today: string | null;
  // a day whose row is not whole yet: that of Yahoo's last price, or one before
  // it. Nothing after it is judged
  missing: string | null;
  // when to ask again: whether `today` is over, or for the missing day
  ask_at: string | null;
  // the newest close, and the time of that price (null: it is a day's close, and
  // Yahoo's last price is of another day)
  price: number;
  priced_at: string | null;
  // for the next close to be judged: the sum of the 24 closes before it (with
  // the price now, 25 of them), the last of those, and the first day with a jump
  // among them (the mean and its line say nothing then)
  next: { sum: number; last: number; odd: string | null } | null;
  // the mean of each judged day the chart draws (null: too few days, or a jump
  // among its 25 closes); the buy line is 0.8 x it
  means: { day: string; mean: number | null }[];
  // oldest first; the last may still be held
  trades: Dev25Trade[];
  order: Dev25Order | null;
  // the order's signal has a jump among its closes: a missed split, or a crash
  order_odd: string | null;
  armed: boolean;
}

// (from a 29 February: the 1 March of a year without one)
const tenYearsBefore = (day: string): string => new Date(Date.UTC(Number(day.slice(0, 4)) - LIST_YEARS, Number(day.slice(5, 7)) - 1, Number(day.slice(8)))).toISOString().slice(0, 10);

// `rows`: Yahoo's daily rows, `readMs`: when they were read, `priced`: its last
// price in the same answer, `cut`: whether only ten years were read, `chartDays`:
// how many of the newest days the chart draws
export const dev25Read = (rows: ReadonlyArray<Dev25Row>, readMs: number, priced: Priced, cut: boolean, chartDays: number): Dev25Read | null => {
  const pricedDay = priced.at === null ? null : tokyoDay(priced.at);
  const readDay = tokyoDay(readMs);
  let days = dayBars(rows);
  // today's row while Yahoo's last price is of an earlier day (before the day's
  // first price) is no day yet: its open would carry out an order nobody could.
  // (A row of a day gone by, on which nothing was traded, is one, as in the
  // study. Without a time of the last price: a row nothing was traded on yet.)
  const end = days[days.length - 1];
  if (end && end.day >= readDay && (pricedDay !== null ? pricedDay < end.day : end.day > readDay || !end.volume)) days = days.slice(0, -1);
  // a day gone by, right before the newest one or the newest itself, that has an
  // open and still no close (days.ts newestWhole gives one only to the day of the
  // last price, and not always): it will have one. Counted without it, the 25
  // closes would be others, and a signal given today could be taken back tomorrow
  // — so the count waits at the day before it, and says which day is not there.
  // (An older row without a close is no day, as in the study: one that never gets
  // it would stop the count for 25 days.)
  const prior = days[days.length - 2]?.day ?? "";
  const half = rows.filter((r) => r.open !== null && r.close === null && r.day > prior && r.day < readDay).map((r) => r.day);
  const hole = half.length === 0 ? null : half.reduce((a, b) => (b < a ? b : a));
  if (hole !== null) days = days.filter((d) => d.day < hole);
  const n = days.length;
  if (n === 0) return null;
  const newest = days[n - 1];
  const { over, sure } = tokyoDayOver(newest.day, newest.close, readMs, priced);
  const judged = over ? n : n - 1;
  const w = dev25Walk(days, judged);
  const listFrom = tenYearsBefore(newest.day);
  const means: Dev25Read["means"] = [];
  for (let t = Math.max(0, n - chartDays); t < judged; t++) {
    means.push({ day: days[t].day, mean: t < N - 1 || jumpIn(days, t - N + 2, t) !== null ? null : meanAt(days, t) });
  }
  const sig = w.order ? days.findIndex((d) => d.day === w.order!.signal.day) : -1;
  const missing = hole ?? (pricedDay !== null && pricedDay > newest.day ? pricedDay : null);
  // (a missing day is asked for until an hour after its close; after that the
  // chart's own reading, once an hour, brings it)
  const askAt = !over ? tokyoJudgeAt(newest.day, readMs) : missing !== null && readMs < latestJst(missing) ? readMs + AGAIN : null;
  return {
    from: days[0].day,
    to: judged > 0 ? days[judged - 1].day : null,
    days: judged,
    sure: !over || sure,
    cut,
    list_from: listFrom,
    today: over ? null : newest.day,
    missing,
    ask_at: askAt === null ? null : new Date(askAt).toISOString(),
    price: newest.close,
    priced_at: priced.at === null || pricedDay !== newest.day ? null : new Date(priced.at).toISOString(),
    next: judged < N - 1 ? null : { sum: before(days, judged), last: days[judged - 1].close, odd: jumpIn(days, judged - N + 2, judged - 1) },
    means,
    trades: w.trades.filter((t) => t.sold === null || t.sold >= listFrom),
    order: w.order,
    order_odd: sig < 0 ? null : jumpIn(days, sig - N + 1, sig),
    armed: w.armed,
  };
};
