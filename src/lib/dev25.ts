// The owner's 25-day-average method on a Tokyo share's daily chart (docs
// §8.172). The rule itself is shared with the live-chart function, which counts
// it on the share's days since 2000 and answers the facts with the bars. Here:
// that answer read with care, and everything that says 「いま」 — the line, the
// distance to it, what a held trade stands at, the totals — worked out at the one
// price the chart shows, so that no two places on the screen disagree.
import { DEV25, SPARE, atOrOver, atOrUnder, isJump, tokyoDay, type Dev25Close, type Dev25Order, type Dev25Read, type Dev25Trade } from "../../supabase/functions/_shared/dev25";

export * from "../../supabase/functions/_shared/dev25";

// ---- the answer ---------------------------------------------------------------------------

const rec = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const day = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const time = (v: unknown): string | null => (typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null);

// Thrown inside, caught in normalizeDev25: a part that is not as it should be
class Unreadable extends Error {}
const must = <T>(v: T | null | undefined): T => {
  if (v === null || v === undefined) throw new Unreadable();
  return v;
};
const orNone = <T>(v: unknown, read: (v: unknown) => T): T | null => (v === null ? null : read(v));
const dayMust = (v: unknown): string => must(day(v));
const list = <T>(v: unknown, read: (v: unknown) => T): T[] => must(Array.isArray(v) ? v : null).map(read);
const bool = (v: unknown): boolean => must(typeof v === "boolean" ? v : null);

const closeOf = (v: unknown): Dev25Close => {
  const c = must(rec(v));
  return { day: dayMust(c.day), close: must(num(c.close)), mean: must(num(c.mean)) };
};
const tradeOf = (v: unknown): Dev25Trade => {
  const t = must(rec(v));
  const out: Dev25Trade = {
    signal: closeOf(t.signal),
    bought: dayMust(t.bought),
    paid: must(num(t.paid)),
    low: must(num(t.low)),
    days: must(num(t.days)),
    back: orNone(t.back, closeOf),
    passed: list(t.passed, closeOf),
    refused: list(t.refused, (x) => {
      const r = must(rec(x));
      return { signal: closeOf(r.signal), day: dayMust(r.day), open: must(num(r.open)) };
    }),
    sale: orNone(t.sale, closeOf),
    sold: orNone(t.sold, dayMust),
    price: orNone(t.price, (x) => must(num(x))),
    odd: orNone(t.odd, dayMust),
    thin: bool(t.thin),
  };
  // sold: a day and a price; held: neither
  if (out.paid <= 0 || (out.sold === null) !== (out.price === null)) throw new Unreadable();
  return out;
};
const orderOf = (v: unknown): Dev25Order => {
  const o = must(rec(v));
  return { side: must(o.side === "buy" || o.side === "sell" ? o.side : null), signal: closeOf(o.signal), move: must(num(o.move)) };
};

// All of it or nothing: a list with a trade missing could be a list with a loss
// missing. Null from an older function, which does not answer it.
export const normalizeDev25 = (value: unknown): Dev25Read | null => {
  const r = rec(value);
  if (!r) return null;
  try {
    return {
      from: dayMust(r.from),
      to: orNone(r.to, dayMust),
      days: must(num(r.days)),
      sure: bool(r.sure),
      cut: bool(r.cut),
      list_from: dayMust(r.list_from),
      today: orNone(r.today, dayMust),
      missing: orNone(r.missing, dayMust),
      ask_at: orNone(r.ask_at, (x) => must(time(x))),
      price: must(num(r.price)),
      priced_at: orNone(r.priced_at, (x) => must(time(x))),
      next: orNone(r.next, (x) => {
        const n = must(rec(x));
        return { sum: must(num(n.sum)), last: must(num(n.last)), odd: orNone(n.odd, dayMust) };
      }),
      means: list(r.means, (x) => {
        const m = must(rec(x));
        return { day: dayMust(m.day), mean: orNone(m.mean, (y) => must(num(y))) };
      }),
      trades: list(r.trades, tradeOf),
      order: orNone(r.order, orderOf),
      order_odd: orNone(r.order_odd, dayMust),
      armed: bool(r.armed),
    };
  } catch (err) {
    if (err instanceof Unreadable) return null;
    throw err;
  }
};

// ---- the mean of a day, and what stands now -------------------------------------------------

// A day after one the answer still waits for: its 25 closes are not all known
const beyond = (r: Dev25Read, d: string): boolean => r.missing !== null && d > r.missing;

// The 25-day mean at a candle of the chart: a judged day's as the function
// answered it; the next day's, still trading, with its price now in it (the one
// day after the last judged: of a later one the close before it is not known).
// Null where there is none, or where a jump among the closes makes it nothing.
export const meanOf = (r: Dev25Read, d: string, close: number, dayBefore: string | null): { mean: number | null; odd: string | null } => {
  if (r.to !== null && d <= r.to) return { mean: r.means.find((m) => m.day === d)?.mean ?? null, odd: null };
  if (!r.next || beyond(r, d) || (r.today !== null && d !== r.today) || (dayBefore !== null && r.to !== null && dayBefore > r.to)) return { mean: null, odd: null };
  const odd = r.next.odd ?? (isJump(close, r.next.last) ? d : null);
  return { mean: odd === null ? (r.next.sum + close) / DEV25.days : null, odd };
};

export interface Dev25Now {
  // the price every number here is worked out at, its day, and the lowest price
  // of that day the chart has seen
  price: number;
  day: string;
  low: number;
  // the day is over: its close gave what it gave
  judged: boolean;
  mean: number | null;
  // 20% under it, and how far the price stands over the line, as a part of the
  // price (null at the line or under it)
  line: number | null;
  gap: number | null;
  under: boolean;
  // a jump among the closes the mean would be of
  odd: string | null;
  // a later day is there which the count cannot take in yet (`missing`, or on the
  // chart only): all of this is of `day`, and none of it is said to be of now
  behind: boolean;
}

export interface Dev25Candle {
  datetime: string;
  low: number;
  close: number;
}
// The candles' days, and the day before each on the chart (two candles of one
// day have the same one before them)
const daysOf = (candles: ReadonlyArray<{ datetime: string }>): { days: string[]; before: (string | null)[] } => {
  const days = candles.map((c) => c.datetime.slice(0, 10));
  const before: (string | null)[] = [];
  days.forEach((d, i) => before.push(i === 0 ? null : days[i - 1] === d ? before[i - 1] : days[i - 1]));
  return { days, before };
};

// At the chart's newest candle; where that one is of a day the answer cannot
// speak of yet, at the answer's own newest price. (An order that is due is
// carried out at the next day's open: at a price of that day the count would no
// longer stand as the answer says)
export const dev25Now = (r: Dev25Read, candles: ReadonlyArray<Dev25Candle>): Dev25Now => {
  const { days, before } = daysOf(candles.slice(-5));
  const last = candles[candles.length - 1];
  const lastDay = days[days.length - 1] ?? "";
  const dayBefore = before[before.length - 1] ?? null;
  const own = { day: r.today ?? r.to ?? r.from, price: r.price, low: r.price };
  const known = lastDay >= own.day && !beyond(r, lastDay) && (r.today === null || lastDay === r.today) && (r.to === null || lastDay <= r.to || (r.order === null && (dayBefore === null || dayBefore <= r.to)));
  const at = known && last ? { day: lastDay, price: last.close, low: last.low } : own;
  const judged = r.to !== null && at.day <= r.to;
  const { mean, odd } = meanOf(r, at.day, at.price, null);
  const line = mean === null ? null : DEV25.line * mean;
  const under = line !== null && atOrUnder(at.price, line);
  const behind = at.day < lastDay || (r.missing !== null && at.day < r.missing);
  return { ...at, judged, mean, line, gap: line === null || under ? null : (at.price - line) / at.price, under, odd: odd ?? (judged ? r.next?.odd ?? null : null), behind };
};

// What the ticker's price already knows and the answer does not: that Tokyo
// opened a day the answer has not got, or closed the one it still had trading
// (or had to judge by the clock, at a price from before the close).
// A name for it, to ask again by; null when there is nothing new.
export const dev25Late = (r: Dev25Read, pricedMs: number): string | null => {
  const d = tokyoDay(pricedMs);
  const newest = r.today ?? r.to;
  if (newest === null || d > newest) return `${d} open`;
  return d === newest && (r.today !== null || !r.sure) && pricedMs >= Date.parse(`${d}T15:30:00+09:00`) ? `${d} close` : null;
};

// ---- every trade at that price ---------------------------------------------------------------

export interface Dev25Result {
  trade: Dev25Trade;
  // sold at; while held, the price now
  price: number;
  gain: number;
  // the deepest it has stood on the way, 0 or less
  deepest: number;
  held: boolean;
  // bought before the ten years listed
  older: boolean;
}
export const dev25Results = (r: Dev25Read, now: Dev25Now): Dev25Result[] =>
  r.trades.map((trade) => {
    const held = trade.price === null;
    const price = trade.price ?? now.price;
    // (held: what the chart has seen since the answer too, or it would grow
    // shallower again when the price turns)
    const low = Math.min(trade.low, price, held ? now.low : price);
    return { trade, price, gain: price / trade.paid - 1, deepest: low / trade.paid - 1, held, older: trade.signal.day < r.list_from };
  });

export interface Dev25Totals {
  // of the trades counted (without those that touch a jump): sold, still held
  sold: number;
  held: number;
  // the mean gain of all of them, those still held at the price now
  mean: number | null;
  deepest: number | null;
  longest: number | null;
  passed: number;
  thin: number;
  // those that touch a jump: said apart, never dropped unsaid
  odd: { sold: number; held: number; now: number | null };
}
export const dev25Totals = (results: ReadonlyArray<Dev25Result>): Dev25Totals => {
  const ok = results.filter((x) => x.trade.odd === null);
  const odd = results.filter((x) => x.trade.odd !== null);
  const oddHeld = odd.filter((x) => x.held);
  return {
    sold: ok.filter((x) => !x.held).length,
    held: ok.filter((x) => x.held).length,
    mean: ok.length === 0 ? null : ok.reduce((s, x) => s + x.gain, 0) / ok.length,
    deepest: ok.length === 0 ? null : Math.min(...ok.map((x) => x.deepest)),
    longest: ok.length === 0 ? null : Math.max(...ok.map((x) => x.trade.days)),
    passed: ok.reduce((s, x) => s + x.trade.passed.length, 0),
    thin: ok.filter((x) => x.trade.thin).length,
    odd: { sold: odd.length - oddHeld.length, held: oddHeld.length, now: oddHeld.length === 0 ? null : oddHeld.reduce((s, x) => s + x.gain, 0) / oddHeld.length },
  };
};

// ---- what to say of it now ---------------------------------------------------------------------

// In the order they are said; the words are in src/lib/i18n (t.chart.dev25)
export type Dev25Say =
  | "short" // too few days for a signal
  | "bought" // the buy signal is given: at the next open
  | "soldToday" // sold at the newest day's open
  | "keptToday" // the sale was refused by the newest day's open
  | "held" // held: at what price, since when, how it stands
  | "selling" // held, and the sale signal is given: at the next open
  | "heldLoss" | "heldGain" | "heldBack" // under the mean and the price paid; over the price paid only; over the mean only
  | "maybeSell" // the day still trading stands over both
  | "heldUnder" // held, and at the buy line or under it
  | "none" // no signal: the line and the way to it
  | "maybeBuy" // the day still trading stands at the line or under it
  | "waiting" // at the line or under it, but no new signal: it was so the day before
  | "odd" // no line: a jump among the closes
  | "today"; // the day still trading is judged after the close
export const dev25Says = (r: Dev25Read, now: Dev25Now): Dev25Say[] => {
  const newest = r.today ?? r.to;
  const last = r.trades[r.trades.length - 1];
  const held = last && last.price === null ? last : null;
  const late: Dev25Say[] = r.today !== now.day || r.days < DEV25.days ? [] : ["today"];
  if (r.order?.side === "buy") return last && last.sold === newest ? ["soldToday", "bought"] : ["bought"];
  if (held) {
    const kept: Dev25Say[] = held.refused.some((x) => x.day === newest) ? ["keptToday"] : [];
    if (r.order) return [...kept, "held", "selling"];
    if (now.mean === null) return [...kept, "held", "odd", ...late];
    // (paid 150.10000610, as Yahoo's bars have 150.1; the ticker's price is 150.1)
    const paidBack = atOrOver(now.price, held.paid);
    const meanBack = atOrOver(now.price, now.mean);
    const how: Dev25Say = paidBack && meanBack ? "maybeSell" : paidBack ? "heldGain" : meanBack ? "heldBack" : "heldLoss";
    return [...kept, "held", how, ...(now.under ? ["heldUnder" as const] : []), ...(how === "maybeSell" ? [] : late)];
  }
  if (r.days < DEV25.days) return ["short"];
  const sold: Dev25Say[] = last && last.sold === newest ? ["soldToday"] : [];
  if (now.line === null) return [...sold, "odd", ...late];
  if (!now.under) return [...sold, "none", ...late];
  return [...sold, now.judged || !r.armed ? "waiting" : "maybeBuy"];
};

// ---- the marks on the chart ----------------------------------------------------------------------

export interface Dev25Mark {
  key: string;
  day: string;
  // the buy signal; the same with a jump among its closes; back at the mean
  // under the price paid; the sale signal; the sale refused by the open; a
  // signal while held
  kind: "buy" | "odd" | "back" | "sell" | "kept" | "passed";
  // the close that gave it (of a refused sale: the close before)
  at: Dev25Close;
  paid: number | null;
  open: number | null;
}
export const dev25Marks = (r: Dev25Read): Dev25Mark[] => {
  const out: Dev25Mark[] = [];
  const add = (kind: Dev25Mark["kind"], at: Dev25Close, paid: number | null, on = at.day, open: number | null = null) =>
    out.push({ key: `${on}-${kind}`, day: on, kind, at, paid, open });
  for (const t of r.trades) {
    add(t.odd !== null && t.odd <= t.signal.day ? "odd" : "buy", t.signal, t.paid);
    if (t.back) add("back", t.back, t.paid);
    for (const p of t.passed) add("passed", p, t.paid);
    for (const x of t.refused) {
      add("sell", x.signal, t.paid);
      add("kept", x.signal, t.paid, x.day, x.open);
    }
    if (t.sale) add("sell", t.sale, t.paid);
  }
  if (r.order?.side === "buy") add(r.order_odd !== null ? "odd" : "buy", r.order.signal, null);
  if (r.order?.side === "sell") add("sell", r.order.signal, r.trades[r.trades.length - 1]?.paid ?? null);
  return out.sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : 0));
};

// ---- on the chart's candles ------------------------------------------------------------------------

export interface Dev25Draw {
  now: Dev25Now;
  // one for each candle: the buy line; the mean, only from a buy signal to its sale
  line: (number | null)[];
  mean: (number | null)[];
  // the price paid, over the candles it was held at (to the newest while held)
  paid: { from: number; to: number; price: number; open: boolean }[];
  marks: (Dev25Mark & { i: number })[];
}
// By the candles' days, never by their places: the chart may hold a candle the
// prices made since the answer ("2026-12-29 00:00:00"), whose open is not the
// day's
export const dev25Draw = (r: Dev25Read, candles: ReadonlyArray<Dev25Candle>): Dev25Draw => {
  const now = dev25Now(r, candles);
  const { days, before } = daysOf(candles);
  const last = days.length - 1;
  const known = new Map(r.means.map((m) => [m.day, m.mean]));
  const mean = days.map((d, i) => {
    if (i === last) return d === now.day ? now.mean : null;
    return r.to !== null && d <= r.to ? known.get(d) ?? null : meanOf(r, d, candles[i].close, before[i]).mean;
  });
  const spans = r.trades.map((t) => [t.signal.day, t.sale?.day ?? "9999"]);
  const first = (d: string) => days.findIndex((x) => x >= d);
  return {
    now,
    line: mean.map((m) => (m === null ? null : DEV25.line * m)),
    mean: mean.map((m, i) => (spans.some(([a, b]) => days[i] >= a && days[i] <= b) ? m : null)),
    paid: r.trades.flatMap((t) => {
      const [a, b] = [first(t.bought), t.sold === null ? last : first(t.sold)];
      return a < 0 || (t.sold !== null && days[0] > t.sold) ? [] : [{ from: a, to: b < 0 ? last : b, price: t.paid, open: t.sold === null }];
    }),
    marks: dev25Marks(r).flatMap((m) => {
      const i = days.indexOf(m.day);
      return i < 0 ? [] : [{ ...m, i }];
    }),
  };
};

// ---- numbers as they are said ----------------------------------------------------------------------

// Tokyo's prices to a tenth of a yen; one that is no tenth (Yahoo divides the
// older prices by a later split) with more places, so that 17.16 is not said to
// be 17.2 beside a 17.2. The line is rounded down and the mean up, so that a
// price said to be over the one or under the other looks it too — but not for
// the noise of Yahoo's single precision (SPARE): a mean of 16.9 worked out as
// 16.90000008 is 16.9. Beside a close at or over it the mean is not said to be
// more than that close.
const placesOf = (v: number): number => (Math.abs(v - Number(v.toFixed(1))) < 0.004 ? 1 : v >= 10 ? 2 : v >= 1 ? 3 : 4);
// (at least one place, and no noughts after it: 17.16, 17.2, 0.05)
const shown = (v: number, places: number): string => v.toFixed(places).replace(/(\.\d+?)0+$/, "$1");
export const yen = (v: number): string => shown(v, placesOf(v));
const cut = (v: number, places: number, to: (x: number) => number): number => {
  const [x, whole] = [v * 10 ** places, Math.round(v * 10 ** places)];
  return (Math.abs(x - whole) <= x * SPARE ? whole : to(x)) / 10 ** places;
};
export const yenLine = (v: number): string => cut(v, 1, Math.floor).toFixed(1);
export const yenMean = (v: number, close: number | null = null): string => {
  const places = close === null ? 1 : placesOf(close);
  const up = shown(cut(v, places, Math.ceil), places);
  return close !== null && atOrOver(close, v) && Number(up) > Number(yen(close)) ? yen(close) : up;
};
const tenth = (part: number): number => Math.round(part * 1000) / 10;
// +5.2, −8.3, 0.0 — a loss is never said to be 0.0 (within SPARE of the price
// paid it is none)
export const signed = (part: number): string => {
  const v = part < -SPARE ? Math.min(-0.1, tenth(part)) : tenth(part);
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;
};
// how far to the line: never 0.0 while it is over it
export const gapOf = (gap: number): string => Math.max(0.1, tenth(gap)).toFixed(1);
// how far a signal's close stood under its mean
export const underOf = (c: Dev25Close): string => tenth(1 - c.close / c.mean).toFixed(1);
// 2026-12-25 → 12/25, and 2026/12/25 in the list
export const shortDay = (d: string): string => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
export const longDay = (d: string): string => d.replace(/-/g, "/");
