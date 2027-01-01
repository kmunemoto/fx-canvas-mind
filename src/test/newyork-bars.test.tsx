// docs §8.179: a New York share's bars on the live chart. Yahoo gives a bar its own row only some time after the bar
// began; till then a point at the last price stands for it, by that price's own time, and a chart left open kept that one
// beside the row. Made-up prices only.
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, render } from "@testing-library/react";
import { LocaleProvider } from "@/lib/i18n";
import { resetChartPrefsCache, setChartPrefs } from "@/lib/chartPrefs";
import type { NumericCandle } from "@/lib/types";

// what the chart is given to draw
type Lists = { candles: NumericCandle[]; rsi?: (number | null)[]; sar?: (number | null)[]; sarBelow?: (boolean | null)[]; unjudged?: number };
const drawn: { now: Lists; all: Lists[] } = { now: { candles: [] }, all: [] };
vi.mock("@/components/PriceChart", () => ({
  default: (p: Lists) => {
    drawn.now = p;
    drawn.all.push(p);
    return null;
  },
}));
vi.mock("@/lib/supabase", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } } }));

import LiveChart from "@/components/LiveChart";
import { beforeClosing, dayOf, newYorkBars, newYorkRead, upTo, type Day } from "../../supabase/functions/live-chart/newyork";
import type { StockCandle } from "../../supabase/functions/live-chart/stocks";

const [SEC, MIN] = [1_000, 60_000];
const [PREV, DAY] = ["2026-12-15", "2026-12-16"];
// (24:05: five past midnight, the next day)
const ny = (h: string, day = DAY) => h.split(":").reduce((t, x, i) => t + Number(x) * [60 * MIN, MIN, SEC][i], Date.parse(`${day}T00:00:00-05:00`));
const clock = (ms: number) => new Date(ms - 300 * MIN).toISOString().slice(11, 19);
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const openOf = (c: { datetime: string }) => Date.parse(`${c.datetime.slice(0, 10)}T${c.datetime.slice(11) || "00:00:00"}Z`);

const OPEN: Day = [ny("09:30"), ny("16:00")];
const bar = (open: number, o: Partial<StockCandle> = {}): StockCandle => ({ datetime: stamp(open), open: 99, high: 101, low: 98, close: 100, volume: 100, ...o });
const point = (t: number, p = 100.5): StockCandle => ({ datetime: stamp(t), open: p, high: p, low: p, close: p, volume: 0 });

describe("which of a New York share's bars are over (live-chart/newyork.ts)", () => {
  // (`priced`: the time of the last price in Yahoo's answer; `answered`: when it gave that answer)
  const read = (bars: StockCandle[], interval: string, now: string, priced: string | null, answered = now, day: Day | null = OPEN) => {
    const r = newYorkBars(bars, interval, ny(now), ny(answered), priced === null ? null : ny(priced), day);
    const name = (c: StockCandle) => clock(openOf(c));
    return { over: r.closed.map(name), forming: r.forming ? name(r.forming) : null, ask: r.askAt === null ? null : clock(r.askAt) };
  };
  const bars = (...hs: string[]) => hs.map((h) => bar(ny(h)));

  it("the trading day is the one the answer names", () => {
    const named = (regular: unknown) => dayOf({ chart: { result: [{ meta: { currentTradingPeriod: { regular } } }] } });
    expect(named({ start: OPEN[0] / 1000, end: OPEN[1] / 1000 })).toEqual(OPEN);
    for (const none of [undefined, { start: 1 }, { start: 2, end: 2 }, { start: "1", end: 2 }]) expect(named(none)).toBeNull();
    for (const none of [null, {}, { chart: { result: [] } }, { chart: { result: [{}] } }]) expect(dayOf(none)).toBeNull();
  });

  it("in a bar's first seconds the point stands for it, by the bar's own time and without a volume", () => {
    const r = newYorkBars([...bars("10:00"), point(ny("10:05:03"))], "5min", ny("10:05:04"), ny("10:05:04"), ny("10:05:03"), OPEN);
    expect(r.forming).toEqual({ datetime: stamp(ny("10:05")), open: 100.5, high: 100.5, low: 100.5, close: 100.5 });
    expect(read([...bars("10:00"), point(ny("10:05:03"))], "5min", "10:05:04", "10:05:03")).toEqual({ over: ["10:00:00"], forming: "10:05:00", ask: "10:06:00" });
    // (an hour begins at half past)
    expect(read([...bars("09:30"), point(ny("10:30:02"))], "1h", "10:30:04", "10:30:02")).toEqual({ over: ["09:30:00"], forming: "10:30:00", ask: "10:31:00" });
    // the day's first bar: the one before is of another day
    expect(read([bar(ny("15:55", PREV)), point(ny("09:30:02"))], "5min", "09:30:04", "09:30:02")).toEqual({ over: ["15:55:00"], forming: "09:30:00", ask: "09:31:00" });
  });

  it("later it is left out, as neither its open nor its high and low are known, and asked for each minute; but alone for three minutes it is all there is", () => {
    const five = [...bars("10:00"), point(ny("10:05:21"))];
    expect(read(five, "5min", "10:05:25", "10:05:21")).toEqual({ over: ["10:00:00"], forming: null, ask: "10:06:00" });
    // (from fifteen seconds after the bar began)
    expect(["10:05:14", "10:05:15"].map((now) => read([...bars("10:00"), point(ny("10:05:03"))], "5min", now, "10:05:03").forming)).toEqual(["10:05:00", null]);
    // (nor a price of its first second for a row)
    expect(read([...bars("10:00"), point(ny("10:05"))], "5min", "10:05:25", "10:05:00").forming).toBeNull();
    expect(read(five, "5min", "10:08:20", "10:05:21").forming).toBeNull();
    expect(read(five, "5min", "10:08:21", "10:05:21")).toEqual({ over: ["10:00:00"], forming: "10:05:00", ask: "10:09:00" });
    // (on one minute: a minute after its bar's end)
    const one = [...bars("10:00"), point(ny("10:01:30"))];
    expect(read(one, "1min", "10:02:59", "10:01:30")).toEqual({ over: ["10:00:00"], forming: null, ask: "10:03:00" });
    expect(read(one, "1min", "10:03:00", "10:01:30")).toEqual({ over: ["10:00:00", "10:01:00"], forming: null, ask: "10:03:21" });
    // the only bar there is stands from the first: a chart with none is no chart
    expect(read([point(ny("09:30:20"))], "5min", "09:31:10", "09:30:20")).toEqual({ over: [], forming: "09:30:00", ask: "09:32:00" });
  });

  it("a row of the bar's own is no point, though all of its trades were at one price", () => {
    for (const own of [{ open: 100, high: 100, low: 100, close: 100 }, { volume: 0 }]) {
      expect(read([...bars("10:00"), bar(ny("10:05"), own)], "5min", "10:07", "10:05:30")).toEqual({ over: ["10:00:00"], forming: "10:05:00", ask: null });
    }
  });

  it("nor does it stand for a bar while the one before it has no row: that would be a hole in the chart", () => {
    expect(read([...bars("10:00"), point(ny("10:10:03"))], "5min", "10:10:04", "10:10:03")).toEqual({ over: ["10:00:00"], forming: null, ask: "10:10:21" });
    expect(read([...bars("10:00"), point(ny("10:10:03"))], "5min", "10:10:25", "10:10:03").ask).toBe("10:11:00");
  });

  it("beside its bar's own row it is that bar's last price", () => {
    for (const [interval, open, at, p, whole] of [["5min", "10:05", "10:07:03", 103, { high: 103, low: 98 }], ["1h", "09:30", "10:07:03", 97, { high: 101, low: 97 }]] as const) {
      const r = newYorkBars([bar(ny("15:30", PREV)), bar(ny(open)), point(ny(at), p)], interval, ny("10:07:10"), ny("10:07:10"), ny(at), OPEN);
      expect([interval, r.closed.length, r.forming]).toEqual([interval, 1, { ...bar(ny(open)), ...whole, close: p }]);
    }
    // (also where it was made in the very second the bar opened in)
    expect(read([...bars("13:11", "13:12"), point(ny("13:12"), 100)], "1min", "13:14:36", "13:12").over).toEqual(["13:11:00", "13:12:00"]);
  });

  it("an older bar off its timeframe's times (13:00 on the hours of a short day) stays as Yahoo has it", () => {
    expect(read([bar(ny("12:30", PREV)), bar(ny("13:00", PREV)), ...bars("09:30")], "1h", "10:00", "09:59:58")).toEqual({ over: ["12:30:00", "13:00:00"], forming: "09:30:00", ask: null });
  });

  it("in the first minute after the close the closing price's row is left out while the day's last bar has none: the one before it keeps its own prices", () => {
    const body = (rows: [string, number | null][], end = "16:00") => ({ chart: { result: [{ meta: { currentTradingPeriod: { regular: { start: ny("09:30") / 1000, end: ny(end) / 1000 } } }, timestamp: rows.map(([h]) => ny(h) / 1000), indicators: { quote: [{ close: rows.map(([, p]) => p) }] } }] } });
    const kept = (rows: [string, number | null][], interval: string, now: string, end?: string) => (beforeClosing(body(rows, end), interval, ny(now)) as ReturnType<typeof body>).chart.result[0].timestamp.map((x) => clock(x * 1000));
    const one: [string, number | null][] = [["15:57", 100], ["15:58", 101], ["16:00:01", 102]];
    for (const now of ["16:00:04", "16:00:25", "16:00:59"]) expect(kept(one, "1min", now)).toEqual(["15:57:00", "15:58:00"]);
    expect(kept([...one.slice(0, 2), ["16:00", 102]], "1min", "16:00:25")).toHaveLength(2);
    expect(kept([["15:40", 100], ["15:52", 101], one[2]], "1min", "16:00:25")).toHaveLength(2);
    expect(kept([["15:58", 101], ["15:59", null], ["16:00:01", 102]], "1min", "16:00:25")).toEqual(["15:58:00", "15:59:00"]);
    // (all of its rows: there may be two, or one without prices after it)
    expect(kept([...one.slice(0, 2), ["16:00", 102], ["16:00:01", 103]], "1min", "16:00:25")).toEqual(["15:57:00", "15:58:00"]);
    expect(kept([...one, ["16:00:02", null]], "1min", "16:00:25")).toEqual(["15:57:00", "15:58:00"]);
    expect(kept([...one.slice(0, 2), ["15:59", 101], ["16:00", 102], ["16:00:01", 103]], "1min", "16:00:25")).toHaveLength(5);
    expect(kept(one, "1min", "16:01:00")).toHaveLength(3);
    expect(kept([...one.slice(0, 2), ["15:59", 101], one[2]], "1min", "16:00:25")).toHaveLength(4);
    expect(kept(one.slice(0, 2), "1min", "16:00:25")).toHaveLength(2);
    expect(kept([["15:50", 100], ["15:55", 101], ["16:00:01", 102]], "5min", "16:00:25")).toHaveLength(3);
    expect(kept([["15:45", 100], ["15:50", 101], ["16:00:01", 102]], "5min", "16:00:25")).toHaveLength(2);
    expect(kept([["15:30", 101], ["16:00:01", 102]], "1h", "16:00:25")).toHaveLength(2);
    expect(kept([["14:30", 101], ["16:00:01", 102]], "1h", "16:00:25")).toEqual(["14:30:00"]);
    expect(kept([["12:50", 101], ["13:00:01", 102]], "5min", "13:00:25", "13:00")).toHaveLength(1);
    expect(kept([["16:00:01", 102]], "5min", "16:00:25")).toHaveLength(1);
    expect(kept(one, "1day", "16:00:25")).toHaveLength(3);
    for (const none of [null, {}, { chart: { result: null } }]) expect(beforeClosing(none, "1min", ny("16:00:25"))).toBe(none);
  });

  it("an answer's last price is in only once its newest bar closes at it", () => {
    for (const [price, held] of [[100, true], [100.005, true], [99.995, true], [100.01, false], [99.99, false], [undefined, true]] as const) expect([price, upTo(bars("15:55"), price)]).toEqual([price, held]);
    expect(upTo([], 100)).toBe(true);
    // (Yahoo's rows are in single precision: a share of 754,000 dollars)
    for (const [price, held] of [[754_123.45, true], [754_123.95, false]] as const) expect([price, upTo([{ ...bar(ny("15:55")), close: Math.fround(754_123.45) }], price)]).toEqual([price, held]);
  });

  it("its time up, a bar is over once a price from after it is in, or a newer bar; else a minute later, and asked for again meanwhile", () => {
    expect(read(bars("10:00", "10:05"), "5min", "10:05:50", null)).toEqual({ over: ["10:00:00"], forming: "10:05:00", ask: null });
    expect(read(bars("10:00"), "5min", "10:05:04", "10:05:00")).toEqual({ over: ["10:00:00"], forming: null, ask: "10:06:00" });
    for (const priced of ["10:04:59", null]) {
      expect(read(bars("10:00"), "5min", "10:05:04", priced)).toEqual({ over: [], forming: "10:00:00", ask: "10:05:21" });
      expect(read(bars("10:00"), "5min", "10:05:25", priced)).toEqual({ over: [], forming: "10:00:00", ask: "10:06:00" });
      expect(read(bars("10:00"), "5min", "10:06:00", priced)).toEqual({ over: ["10:00:00"], forming: null, ask: "10:07:00" });
    }
    // before its end: at its end, as ever
    expect(read(bars("10:00"), "5min", "10:04:59", "10:04:58")).toEqual({ over: [], forming: "10:00:00", ask: null });
    // an answer kept while Yahoo gives none: a bar that was forming in it is no closed bar, nor forming still (#146)
    for (const [now, ask] of [["10:05:30", "10:06:00"], ["10:06:10", "10:07:00"]]) {
      expect(read(bars("09:55", "10:00"), "5min", now, "10:04:48", "10:04:50")).toEqual({ over: ["09:55:00"], forming: null, ask });
    }
    // (one from after its end, but from before it was to be over, has all but its last prices, if any: it waits on)
    for (const [now, ask] of [["10:06:04", "10:07:00"], ["10:12:04", "10:13:00"]]) {
      expect(read(bars("09:55", "10:00"), "5min", now, "10:04:48", "10:05:30")).toEqual({ over: ["09:55:00"], forming: "10:00:00", ask });
    }
    expect(read(bars("09:55", "10:00"), "5min", "10:12:04", "10:04:48", "10:05:00").forming).toBe("10:00:00");
  });

  it("the day's last bar waits for the closing price, twenty-one minutes at most, and a minute though a price from the close on is in; that of an hour goes on to half past four", () => {
    const looks = [["16:00:04", "16:00:21"], ["16:00:25", "16:01:00"], ["16:00:59", "16:01:00"], ["16:01", "16:02:00"], ["16:05:04", "16:06:00"], ["16:20:59", "16:21:00"], ["16:21", null]] as const;
    for (const [now, ask] of looks) {
      expect(read(bars("15:55"), "5min", now, "15:59:58")).toEqual(ask ? { over: [], forming: "15:55:00", ask } : { over: ["15:55:00"], forming: null, ask });
      // (another one than the auction's it may be in the first minute; over at it, it is asked for all the same)
      for (const priced of ["16:00", "16:00:01"]) expect(read(bars("15:55"), "5min", now, priced)).toEqual(ny(now) < ny("16:01") ? { over: [], forming: "15:55:00", ask } : { over: ["15:55:00"], forming: null, ask });
      // (seldom traded: none of its last bar's time)
      expect(read(bars("15:10"), "5min", now, "15:12")).toEqual({ over: ["15:10:00"], forming: null, ask });
    }
    expect(read(bars("15:10"), "5min", "18:00", "15:12").ask).toBeNull();
    // (it is the answer's time that counts: one of the first minute still waits, though the minute is up)
    expect(read(bars("15:55"), "5min", "16:01:10", "16:00:01", "16:00:59")).toEqual({ over: [], forming: "15:55:00", ask: "16:02:00" });
    for (const [now, ask] of [["15:59:50", "16:01:00"], ["16:00:04", "16:01:00"], ["16:01:04", "16:05:00"], ["16:05:04", "16:16:00"], ["16:16:04", "16:21:00"], ["16:21:04", null]]) {
      expect(read(bars("15:30"), "1h", now!, "15:59:58")).toEqual({ over: [], forming: "15:30:00", ask });
    }
    for (const priced of ["15:59:58", "16:00:01"]) expect(read(bars("15:30"), "1h", "16:30", priced)).toEqual({ over: ["15:30:00"], forming: null, ask: null });
    // while Yahoo gives no newer answer it waits on, past those minutes too, and is asked for each minute
    for (const [interval, last] of [["1min", "15:59"], ["5min", "15:55"], ["30min", "15:30"]]) for (const [priced, answered] of [["15:59:58", "16:10:04"], ["15:59:58", "16:00:04"], ["16:00:01", "16:00:50"]]) {
      for (const [now, ask] of [["16:21:04", "16:22:00"], ["16:40:04", "16:41:00"]]) expect(read(bars(last), interval, now, priced, answered)).toEqual({ over: [], forming: `${last}:00`, ask });
      expect(read(bars(last), interval, "16:21:04", priced, "16:21:04").over).toEqual([`${last}:00`]);
    }
    // (and so is one that was over by then, which may have been at another price than the auction's)
    expect(read(bars("15:30"), "30min", "16:21:04", "16:00:01", "16:20:04")).toEqual({ over: ["15:30:00"], forming: null, ask: "16:22:00" });
    for (const [now, ask] of [["16:16", "16:21:00"], ["16:16:04", "16:17:00"], ["16:21:04", "16:22:00"], ["16:28:59", "16:29:00"], ["16:29", null], ["16:31:04", "16:32:00"]]) {
      expect([now, read(bars("15:30"), "1h", now!, "15:59:58", now === "16:16" ? now : "16:10:04")]).toEqual([now, { over: [], forming: "15:30:00", ask }]);
    }
    // the last minute has no row yet when the market shuts: asked for till it is there
    expect(read(bars("15:57", "15:58"), "1min", "16:00:04", "15:59:58")).toEqual({ over: ["15:57:00", "15:58:00"], forming: null, ask: "16:00:21" });
    expect(read(bars("15:58"), "1min", "16:01:04", "15:59:58").ask).toBe("16:02:00");
    // (also where the closing price is there before that row: beforeClosing)
    expect(read(bars("15:57", "15:58"), "1min", "16:00:25", "16:00:01")).toEqual({ over: ["15:57:00", "15:58:00"], forming: null, ask: "16:01:00" });
    // (and a bar of which there is but the point waits those minutes for its row, the closing price in it or not)
    for (const [now, over] of [["16:02", false], ["16:20:59", false], ["16:21", true]] as const) {
      expect(read([...bars("15:50"), { ...point(ny("15:59:58")), high: 101 }], "5min", now, "16:00:01").over).toEqual(["15:50:00", ...(over ? ["15:55:00"] : [])]);
    }
    // a day that ends at one
    const short: Day = [ny("09:30"), ny("13:00")];
    expect(read(bars("12:30"), "1h", "13:00:04", "12:59:58", undefined, short)).toEqual({ over: [], forming: "12:30:00", ask: "13:01:00" });
    expect(read(bars("12:55"), "5min", "13:00:04", "12:59:58", undefined, short)).toEqual({ over: [], forming: "12:55:00", ask: "13:00:21" });
    expect(read(bars("12:55"), "5min", "13:05:04", "12:59:58", undefined, short)).toEqual({ over: [], forming: "12:55:00", ask: "13:06:00" });
    expect(read(bars("12:55"), "5min", "13:21", "12:59:58", undefined, short).over).toEqual(["12:55:00"]);
  });

  it("while nothing trades no time is told, nor where the answer names no day", () => {
    const last = [bar(ny("15:50", PREV)), bar(ny("15:55", PREV))];
    for (const [now, day] of [["08:00", OPEN], ["09:29:59", OPEN], ["09:31", null]] as const) {
      expect(read(last, "5min", now, null, undefined, day)).toEqual({ over: ["15:50:00", "15:55:00"], forming: null, ask: null });
    }
    // from the open on: the day's first bar is asked for each minute
    expect(read(last, "5min", "09:30:04", null)).toMatchObject({ forming: null, ask: "09:30:21" });
    expect(read(last, "5min", "09:30:25", null).ask).toBe("09:31:00");
  });

  it("the days, weeks and months are read by the clock as before, and asked for again for the closing price", () => {
    const from = { source: "yahoo", feed: "AAPL", fetchedAt: null } as never;
    const days = ["2026-12-14", PREV, DAY].map((d) => ({ ...bar(0), datetime: d }));
    const told = (now: string, day: Day | null = OPEN, interval = "1day", of = days, answered = now) => {
      const r = newYorkRead("AAPL", interval, of, ny(now), ny(answered), null, day, from) as { ask_at?: string; forming_open: string | null };
      return [r.forming_open?.slice(0, 10) ?? null, "ask_at" in r ? clock(Date.parse(r.ask_at!)) : null];
    };
    const looks = [["10:00", "16:01:00"], ["16:00:30", "16:01:00"], ["16:01:04", "16:05:00"], ["16:05:04", "16:16:00"], ["16:16:04", "16:21:00"], ["16:21:04", null]] as const;
    expect(looks.map(([h]) => told(h))).toEqual(looks.map(([, ask]) => [DAY, ask]));
    expect(told("10:00", null)).toEqual([DAY, null]);
    for (const [interval, open] of [["1week", "2026-12-14"], ["1month", "2026-12-01"]]) {
      expect(looks.map(([h]) => told(h, OPEN, interval, [{ ...bar(0), datetime: open }]))).toEqual(looks.map(([, ask]) => [open, ask]));
    }
    // (a look that Yahoo gave no answer to, by the time of the one before: each minute till it does)
    for (const [now, answered, ask] of [["16:01:04", "15:59:30", "16:02:00"], ["16:04:04", "15:59:30", "16:05:00"], ["16:04:04", "16:01:04", "16:05:00"], ["16:05:04", "16:01:04", "16:06:00"], ["16:21:04", "16:16:04", "16:22:00"], ["17:10:04", "16:20:59", "17:11:00"], ["17:10:04", "16:21", null]] as const) {
      expect([now, answered, ...told(now, OPEN, "1day", days, answered)]).toEqual([now, answered, DAY, ask]);
    }
  });
});

// ---- a made-up share, and Yahoo's answers of it at a time ------------------------------------
//
// Traded every five seconds from 9:30:02 on, and at 16:00:01 the closing auction's price
// (`thin`: the day's only trades instead, of a share seldom traded)
let thin: number[] | null = null;
// (from when till when Yahoo gives no answer, or only no last price; and how long its answers take to come)
let silent: [string, string, "price"?] | null = null;
let slow = 0;
const price = (t: number) => Math.round((100 + 1.2 * Math.sin(t / 2_900_000) + 0.5 * Math.sin(t / 700_000) + 0.2 * Math.sin(t / 97_000)) * 100) / 100;
const AUCTION = (day = DAY) => ny("16:00:01", day);
const tradesOf = (() => {
  const made = new Map<string, number[]>();
  return (day: string): number[] => {
    if (day === DAY && thin) return thin;
    if (!made.has(day)) made.set(day, [...Array.from({ length: 4_679 }, (_, i) => ny("09:30:02", day) + i * 5 * SEC), AUCTION(day)]);
    return made.get(day)!;
  };
})();
const OLD = ((): string[] => {
  const out: string[] = [];
  for (let d = Date.parse(`${PREV}T00:00:00Z`); out.length < 25; d -= 1440 * MIN) if (![0, 6].includes(new Date(d).getUTCDay())) out.unshift(new Date(d).toISOString().slice(0, 10));
  return out;
})();
// A bar of the trades that have come by `upTo`; the closing price goes into the day's last bar (in Yahoo's own rows, `row`, it is nowhere)
const barOf = (day: string, open: number, ms: number, upTo = Infinity, row = false): (StockCandle & { first: number }) | null => {
  const own = tradesOf(day).filter((t) => t >= open && t < open + ms && t < ny("16:00", day) && t <= upTo);
  if (own.length === 0) return null;
  const last = !row && open + ms >= ny("16:00", day) && AUCTION(day) <= upTo ? [...own, AUCTION(day)] : own;
  const ps = last.map(price);
  return { datetime: stamp(open), open: ps[0], high: Math.max(...ps), low: Math.min(...ps), close: ps[ps.length - 1], volume: own.length * 100, first: own[0] };
};
const STEP: Record<string, number> = { "1m": 1, "2m": 2, "5m": 5, "15m": 15, "30m": 30, "60m": 60 };
// `row`: a bar's own row is there so many seconds after its first price; `close`: the closing price so many after the close,
// and in the answer's meta (`ahead`) so many before its rows have it
interface Shape { row: number; close: number; ahead?: number }
const USUAL: Shape = { row: 40, close: 40 };
const cameBy = (now: number, shape: Shape) => (now >= ny("16:00") && now < ny("16:00") + shape.close * SEC ? ny("16:00") - 1 : now);
const yahooAt = (now: number, iv: string, shape: Shape, one: boolean) => {
  const told = cameBy(now, { ...shape, close: shape.close - (shape.ahead ?? 0) });
  const come = cameBy(now, shape);
  const [last, named] = [come, told].map((to) => tradesOf(DAY).filter((t) => t <= to).pop() ?? AUCTION(PREV));
  type Row = [number, number, number, number, number, number];
  const rows: Row[] = [];
  const add = (t: number, b: StockCandle | null) => void (b && rows.push([t / 1000, b.open, b.high, b.low, b.close, b.volume!]));
  if (iv === "1d") {
    for (const d of one ? [PREV] : OLD) add(ny("09:30", d), barOf(d, ny("09:30", d), 390 * MIN));
    add(ny("09:30"), barOf(DAY, ny("09:30"), 390 * MIN, come));
  } else {
    const ms = STEP[iv] * MIN;
    for (const d of OLD.slice(iv === "60m" ? 0 : iv === "30m" ? -12 : -6)) for (let t = ny("09:30", d); t < ny("16:00", d); t += ms) add(t, barOf(d, t, ms, Infinity, true));
    for (let t = ny("09:30"); t < ny("16:00") && t <= come; t += ms) {
      const b = barOf(DAY, t, ms, come, true);
      if (b && now >= b.first + shape.row * SEC) add(t, b);
    }
    rows.push([last / 1000, ...(Array(4).fill(price(last)) as [number, number, number, number]), 0]);
  }
  const [q0, q1, q2, q3, q4] = [1, 2, 3, 4, 5].map((i) => rows.map((r) => r[i]));
  return {
    chart: {
      result: [{
        meta: {
          symbol: "AAPL", gmtoffset: -18_000, regularMarketPrice: price(named), regularMarketTime: named / 1000, dataGranularity: iv, chartPreviousClose: price(AUCTION(PREV)),
          currentTradingPeriod: { regular: { start: OPEN[0] / 1000, end: OPEN[1] / 1000 } },
        },
        timestamp: rows.map((r) => r[0]),
        indicators: { quote: [{ open: q0, high: q1, low: q2, close: q3, volume: q4 }] },
      }],
      error: null,
    },
  };
};

// (by a variable: the app's own type check has no Deno)
const INDEX = "../../supabase/functions/live-chart/index.ts";
type Handler = (req: Request) => Promise<Response>;
// the function itself, Yahoo played by the clock
const functionWith = async (shape: Shape) => {
  let handler: Handler | null = null;
  vi.stubGlobal("Deno", { env: { get: (k: string) => `test-${k}` }, serve: (h: Handler) => { handler = h; } });
  // (absent in the test DOM, always there in Deno)
  const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
  if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
  const reads: number[] = [];
  const answers: Lists[] = [];
  const post = (body: Record<string, unknown>) => handler!(new Request("https://example.test/live-chart", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify(body) }));
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith("/functions/v1/live-chart")) {
      const body = JSON.parse(String(init!.body));
      const r = await post(body);
      if (body.action === "bars") {
        reads.push(Date.now());
        answers.push((await r.clone().json()).read);
      }
      return r;
    }
    if (u.includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "a-user" }));
    const [iv, one] = [/finance\/chart\/.*interval=(\w+)/.exec(u)?.[1], u.endsWith("range=1d")];
    if (iv && slow > 0) await new Promise((done) => setTimeout(done, slow));
    if (iv && silent && (one || !silent[2]) && Date.now() >= ny(silent[0]) && Date.now() < ny(silent[1])) return new Response("", { status: 429 });
    // (the currency pairs' prices come all the while: while Yahoo gives none the answer is one without the share)
    if (u.endsWith("/ticker")) return new Response(JSON.stringify({ status: 0, data: [{ symbol: "USD_JPY", bid: "150", ask: "150.01", timestamp: new Date().toISOString(), status: "OPEN" }] }));
    return new Response(JSON.stringify(iv ? yahooAt(Date.now(), iv, shape, one) : []));
  });
  vi.resetModules();
  await import(/* @vite-ignore */ INDEX);
  return { post, reads, answers };
};
beforeEach(() => {
  localStorage.clear();
  resetChartPrefsCache();
  vi.useFakeTimers();
});
afterEach(() => {
  thin = null;
  silent = null;
  slow = 0;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the function's answers for a New York share (live-chart)", () => {
  it("one from before the minute a bar is over in, from its first four seconds, or from before the second ask is not given again after it", async () => {
    for (const interval of ["5min", "1day"]) {
      vi.setSystemTime(ny("10:04:55"));
      const { post } = await functionWith(USUAL);
      const seen: string[] = [];
      for (const h of ["10:04:55", "10:04:59", "10:05:01", "10:05:03", "10:05:05", "10:05:20", "10:05:23", "10:05:40"]) {
        vi.setSystemTime(ny(h));
        seen.push(clock(Date.parse((await (await post({ action: "bars", pair: "AAPL", interval })).json()).read.at)));
      }
      expect([interval, ...seen]).toEqual([interval, "10:04:55", "10:04:55", "10:05:01", "10:05:01", "10:05:05", "10:05:05", "10:05:23", "10:05:23"]);
    }
  });

  it("the chart, its history and the trend of its timeframes all leave the bar just gone out of the closed ones till its last price is in", async () => {
    thin = ["09:30:10", "10:01:00", "10:04:10", "10:06:30"].map((h) => ny(h));
    const newest = async (now: string) => {
      vi.setSystemTime(ny(now));
      const { post } = await functionWith(USUAL);
      const [{ read }, { history }, { dow }] = await Promise.all(["bars", "history", "dow"].map(async (action) => (await post({ action, pair: "AAPL", interval: "5min" })).json()));
      return [read.now.datetime, history.candles[history.candles.length - 1].datetime, dow.find((x: { tf: string }) => x.tf === "5min").as_of].map((d) => clock(openOf({ datetime: d })));
    };
    expect(await newest("10:05:30")).toEqual(["09:30:00", "09:30:00", "09:30:00"]);
    expect(await newest("10:06:30")).toEqual(["10:00:00", "10:00:00", "10:00:00"]);
  });

  it("kept for twenty seconds it says the same to whoever asks next: the day's last bar is over, the closing price being in", async () => {
    vi.setSystemTime(ny("16:01:04"));
    const { post } = await functionWith(USUAL);
    const seen: unknown[] = [];
    for (const [h, action] of [["16:01:04", "dow"], ["16:01:09", "bars"], ["16:01:14", "history"]]) {
      vi.setSystemTime(ny(h));
      const { read, history, dow } = await (await post({ action, pair: "AAPL", interval: "5min" })).json();
      const newest = read?.now.datetime ?? history?.candles[history.candles.length - 1].datetime ?? dow.find((x: { tf: string }) => x.tf === "5min").as_of;
      seen.push([action, clock(openOf({ datetime: newest })), ...(read ? [clock(Date.parse(read.fetched_at)), clock(Date.parse(read.ask_at)), read.forming_open] : [])]);
    }
    expect(seen).toEqual([["dow", "15:55:00"], ["bars", "15:55:00", "16:01:04", "16:02:00", null], ["history", "15:55:00"]]);
  });

  it("while Yahoo gives none the one before is given again: the day's last bar is on the chart all the while, not over till the closing price is in, and asked for each minute", async () => {
    // (the closing price a quarter of an hour after the close, and no answer from half a minute before it was in)
    silent = ["16:14:30", "16:22:30"];
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [interval, last] of [["1min", "15:59:00"], ["5min", "15:55:00"], ["30min", "15:30:00"]]) {
      vi.setSystemTime(ny("16:14:04"));
      const { post } = await functionWith({ row: 40, close: 905 });
      for (const [h, over, ask] of [["16:14:04", false, "16:15:00"], ["16:20:59", false, "16:21:00"], ["16:21:04", false, "16:22:00"], ["16:22:04", false, "16:23:00"], ["16:23:04", true, null]] as const) {
        vi.setSystemTime(ny(h));
        const { read } = await (await post({ action: "bars", pair: "AAPL", interval })).json();
        const newest = read.candles[read.candles.length - 1];
        expect([interval, h, clock(openOf(newest)), read.forming_open === null, read.ask_at ? clock(Date.parse(read.ask_at)) : null]).toEqual([interval, h, last, over, ask]);
        if (over) expect(newest.close).toBe(price(AUCTION()));
      }
    }
  });

  it("a price asked for just before the close is of a market that is shut once it is the closing one, alone or with the bars; one of before it is not", async () => {
    slow = 2_000;
    for (const action of ["ticker", "bars", "history"]) for (const [asked, time, open] of [["15:59:55", "15:59:52", true], ["15:59:59", "16:00:01", false]] as const) {
      vi.setSystemTime(ny(asked));
      const { post } = await functionWith({ row: 40, close: 1 });
      const first = post({ action, pair: "AAPL", interval: "5min" });
      await vi.advanceTimersByTimeAsync(2_500);
      await first;
      // (kept for four seconds, for whoever asks next)
      const next = post({ action: "ticker", pair: "AAPL" });
      await vi.advanceTimersByTimeAsync(0);
      const { AAPL } = (await (await next).json()).ticks;
      expect([action, asked, clock(Date.parse(AAPL.time)), AAPL.open, AAPL.mid]).toEqual([action, asked, time, open, price(ny(time))]);
    }
  });

  it("the days of its history are over by the clock, as before: today's is not while it trades", async () => {
    vi.setSystemTime(ny("10:05:30"));
    const { post } = await functionWith(USUAL);
    const { history } = await (await post({ action: "history", pair: "AAPL", interval: "1day" })).json();
    expect(history.candles.slice(-2).map((c: { datetime: string }) => c.datetime)).toEqual(["2026-12-14", PREV]);
  });
}, 30_000);

describe("the live chart of a New York share, the function and the screen together", () => {
  const WAITS = "次の足の確定: 値段がそろうのを待っています";
  const STEPS: Record<string, number> = { "1min": 1, "2min": 2, "5min": 5, "15min": 15, "30min": 30, "1h": 60, "1day": 1440, "1week": 10_080 };
  // The chart from one time to another, looked at every five seconds: what is wrong with it, and when each bar was judged
  // (`before`: when another one had asked for its bars last)
  const watch = async (interval: string, from: string, to: string, shape: Shape = USUAL, before = from) => {
    vi.setSystemTime(ny(before));
    setChartPrefs({ live: { pair: "AAPL", interval, view: "both" } } as never);
    const { post, reads, answers } = await functionWith(shape);
    if (before !== from) {
      await post({ action: "bars", pair: "AAPL", interval });
      vi.setSystemTime(ny(from));
    }
    drawn.now = { candles: [] };
    // (each bar with the RSI of its own time, in the read it is from: that of now, or while it comes the one before)
    const beside = (p: Lists) => p.candles.length > 0 && !answers.slice(-2).some((r) => {
      const own = new Map(r.candles.map((c, i) => [c.datetime, r.rsi![i]] as const));
      return p.candles.every((c, i) => (p.rsi?.[i] ?? null) === (own.get(c.datetime) ?? null));
    });
    const ui = render(
      <LocaleProvider initial="ja">
        <LiveChart loadHistory={async () => []} loadDeepHistory={async () => ({ bars: [], complete: true })} loadDow={async () => []} />
      </LocaleProvider>,
    );
    const wrong = new Set<string>();
    const over = new Map<string, string>();
    const ms = STEPS[interval] * MIN;
    let began = 0;
    let said: string | null = null;
    // (`waits`: from when till when it is said that a bar waits, each time anew)
    const [amiss, waits]: string[][] = [[], []];
    while (Date.now() < ny(to)) {
      // (drawn each half second: drawn but once in the five, a price would be gone again before the chart took it)
      for (let t = 0; t < 5_000; t += 500) await act(async () => {
        await vi.advanceTimersByTimeAsync(500);
      });
      const [{ candles, unjudged = 0, rsi, sar, sarBelow }, now] = [drawn.now, clock(Date.now())];
      const before = said;
      said = document.querySelector('[data-testid="live-next-close"]')?.textContent ?? null;
      if (said === WAITS) waits.splice(before === WAITS ? waits.length - 1 : waits.length, 1, ...(before === WAITS ? [now] : [now, now]));
      // (the time said, at every look: the end of the bar of now from its 15th second on, and none once it is shut)
      const [gone, told] = [Date.now() - ny("09:30"), /\d\d:\d\d/.exec(said ?? "")?.[0] ?? null];
      const shut = Date.now() >= ny("16:00");
      if (shut || (gone % ms >= 15 * SEC && Date.now() >= ny(from) + 15 * SEC)) {
        if (told !== (shut ? null : clock(ny("23:30") + (Math.floor(gone / ms) + 1) * ms).slice(0, 5))) amiss.push(`${now} ${told}`);
      }
      if (candles.length === 0) wrong.add("no chart");
      if (new Set(candles.map((c) => Math.floor((openOf(c) - ny("09:30")) / ms))).size !== candles.length) wrong.add("two bars of one time");
      // (each bar that has traded is there, from the chart's first one on; that of now after ten seconds)
      const [there, first, upTo] = [new Set(candles.map(openOf)), candles.length > 0 ? openOf(candles[0]) : Infinity, Date.now() - 10 * SEC];
      for (let t = ny("09:30"); t < upTo; t += ms) if (t > first && !there.has(t) && barOf(DAY, t, ms, upTo)) wrong.add(`${clock(t)} is missing`);
      if ([rsi, sar, sarBelow].some((v) => v?.length !== candles.length)) wrong.add("no RSI or SAR drawn");
      if (drawn.all.splice(0).some(beside)) wrong.add("an RSI beside its bar");
      // (a bar that the last read did not have, but the prices: no SAR for it yet)
      if (sar?.[sar.length - 1] === null) began += 1;
      candles.forEach((c, i) => {
        const open = openOf(c);
        const name = clock(open);
        if (open < ny("09:30")) return;
        const whole = barOf(DAY, open, ms);
        if ((open - ny("09:30")) % ms !== 0 || open >= ny("16:00") || !whole) return wrong.add(`${name} is no bar`);
        if (i >= candles.length - unjudged) return;
        if (!over.has(name)) over.set(name, now);
        if (c.open !== whole.open || c.high !== whole.high || c.low !== whole.low || c.close !== whole.close) wrong.add(`${name} is judged at other prices than its own`);
      });
      // (over once, a bar stays so)
      for (const c of candles.slice(candles.length - unjudged)) if (over.has(clock(openOf(c)))) wrong.add(`${clock(openOf(c))} is not over any more`);
    }
    ui.unmount();
    return { wrong: [...wrong], over: Object.fromEntries([...over].filter(([, t]) => t > clock(ny(from) + 5 * SEC))), began, said, amiss, waits, reads: reads.map(clock), last: drawn.now.candles[drawn.now.candles.length - 1] };
  };

  it("left open over the close: one bar of each time, the last one at the closing price, and none of that price alone", async () => {
    for (const [interval, last] of [["1min", "15:59:00"], ["5min", "15:55:00"], ["15min", "15:45:00"], ["1h", "15:30:00"]]) {
      const r = await watch(interval, "15:57", "16:08");
      expect([interval, ...r.wrong, clock(openOf(r.last)), r.last.close]).toEqual([interval, last, price(AUCTION())]);
      if (interval !== "1h") expect([interval, r.over[last]]).toEqual([interval, "16:01:05"]);
    }
  });

  it("the closing price named before the bars have it, or there before the last minute's own row: each bar is judged at its own prices", async () => {
    for (const [close, over] of [[6, "16:01:05"], [27, "16:01:05"], [66, "16:02:05"]] as const) for (const [interval, last] of [["2min", "15:58:00"], ["5min", "15:55:00"], ["15min", "15:45:00"]]) {
      const r = await watch(interval, "15:57", "16:04", { row: 40, close, ahead: 4 });
      expect([interval, close, ...r.wrong, r.last.close, r.over[last]]).toEqual([interval, close, price(AUCTION()), over]);
    }
    const r = await watch("1min", "15:57:45", "16:04", { row: 100, close: 10 });
    expect([...r.wrong, r.last.close, r.over["15:59:00"]]).toEqual([price(AUCTION()), "16:01:05"]);
  });

  // (as of thirteen shares of thirty-nine on 2026-12-31)
  it("a closing price that comes a quarter of an hour late: the last bar is not over till it is in, within a minute; an hour's and a day's have it at their next look", async () => {
    for (const [interval, last, close, over] of [["1min", "15:59:00", 905, "16:16:05"], ["5min", "15:55:00", 1190, "16:20:05"], ["30min", "15:30:00", 905, "16:16:05"]] as const) {
      const r = await watch(interval, "15:58:30", `${over.slice(0, 5)}:30`, { row: 40, close });
      expect([interval, ...r.wrong, ...r.amiss, r.last.close, r.over[last]]).toEqual([interval, price(AUCTION()), over]);
      expect(r.reads.filter((t) => t >= "16:00")).toEqual(["16:00:04", "16:00:25", ...Array.from({ length: Number(over.slice(3, 5)) }, (_, i) => `16:${String(i + 1).padStart(2, "0")}:04`)]);
      // (and it is said that it waits, till then)
      expect([interval, ...r.waits, r.said]).toEqual([interval, "16:00:05", clock(ny(over) - 5 * SEC), null]);
    }
    for (const [interval, close, right] of [["1h", 905, "16:16:04"], ["1day", 905, "16:16:04"], ["1day", 1190, "16:21:04"], ["1week", 905, "16:16:04"]] as const) {
      const r = await watch(interval, "15:58:30", `${right.slice(0, 5)}:30`, { row: 40, close });
      expect([interval, r.last.close, ...r.reads.filter((t) => t >= "16:00")]).toEqual([interval, price(AUCTION()), ...["16:01:04", "16:05:04", "16:16:04", "16:21:04"].filter((t) => t <= right)]);
      // (an hour's goes on, and says till when)
      if (interval === "1h") expect([...r.wrong, r.waits[0], r.said]).toEqual([undefined, "次の足の確定 06:30（あと 13:30）"]);
    }
  });

  it("while Yahoo gives no answer: a chart opened then has the day's last bar, as one that waits; and a look for the closing price that was refused comes again a minute later", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    silent = ["16:14:30", "16:22:30"];
    const r = await watch("5min", "16:21:30", "16:24", { row: 40, close: 905 }, "16:14:04");
    expect([...r.wrong, r.waits, r.over["15:55:00"], r.last.close, r.reads]).toEqual([["16:21:35", "16:23:00"], "16:23:05", price(AUCTION()), ["16:21:30", "16:22:04", "16:23:04"]]);
    silent = ["16:20:50", "16:21:30"];
    for (const interval of ["1h", "1day", "1week"]) {
      const day = await watch(interval, "15:58:30", "16:22:30", { row: 40, close: 1_100 });
      expect([interval, day.last.close, ...day.reads.filter((t) => t >= "16:00")]).toEqual([interval, price(AUCTION()), "16:01:04", "16:05:04", "16:16:04", "16:21:04", "16:22:04"]);
    }
  });

  it("left open while Yahoo gives no answer, or no last price: it is said all the while that the last bar waits, and never the end of a bar that will not come", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [interval, last] of [["1min", "15:59:00"], ["5min", "15:55:00"], ["30min", "15:30:00"]] as const) {
      // (none at all from half a minute after the close; no last price, the closing one not in the bars till 16:05:10;
      // and none once the last bar is over)
      for (const [from, till, only, close, over] of [["16:00:30", "16:05:30", undefined, 40, "16:06:05"], ["16:00:30", "16:08:30", "price", 310, "16:06:05"], ["16:02", "16:08:30", "price", 40, "16:01:05"]] as const) {
        silent = [from, till, only];
        const r = await watch(interval, "15:58:30", "16:09", { row: 40, close });
        expect([interval, from, only, ...r.wrong, ...r.amiss, r.waits, r.over[last], r.said]).toEqual([interval, from, only, ["16:00:05", clock(ny(over) - 5 * SEC)], over, null]);
      }
    }
    // (and while it trades: a bar over by its time, its last price not in when the answers stop)
    thin = ["09:30:10", "10:01:00", "10:04:10", "10:12:50"].map((h) => ny(h));
    silent = ["10:05:10", "10:08:30"];
    const r = await watch("5min", "10:03:30", "10:09:30");
    expect([...r.wrong, r.over["10:00:00"], r.waits, r.said]).toEqual(["10:09:05", ["10:05:10", "10:08:25"], "次の足の確定 00:10（あと 0:30）"]);
  });

  it("a last price asked for just before the close that comes after it, the closing one: it begins no bar of its own, and none is waited for", async () => {
    slow = 2_000;
    for (const [interval, last] of [["1min", "15:59:00"], ["5min", "15:55:00"], ["30min", "15:30:00"]] as const) {
      // (asked for each five seconds, so at half a second before it)
      const r = await watch(interval, "15:58:29.5", "16:04", { row: 40, close: 1 });
      expect([interval, ...r.wrong, ...r.amiss, clock(openOf(r.last)), r.last.close, r.waits, r.said]).toEqual([interval, last, price(AUCTION()), ["16:00:09", "16:01:04"], null]);
    }
  });

  it("left open while it trades: each bar judged at its own prices, at its end, and the RSI and SAR drawn all the while", async () => {
    // (a bar's own row there forty seconds after its first price, or more than a minute after: `made`, the bar the prices
    // have made is the chart's meanwhile)
    for (const [interval, from, to, row, over, made] of [
      ["5min", "10:03", "10:17", 40, { "10:00:00": "10:05:05", "10:05:00": "10:10:05", "10:10:00": "10:15:05" }, false],
      ["5min", "10:03", "10:12", 75, { "10:00:00": "10:05:05", "10:05:00": "10:10:05" }, true],
      ["15min", "10:13", "10:32", 40, { "10:00:00": "10:15:05", "10:15:00": "10:30:05" }, false],
      ["1h", "10:28", "10:33", 75, { "09:30:00": "10:30:05" }, true],
      ["2min", "10:03", "10:09", 40, { "10:02:00": "10:04:05", "10:04:00": "10:06:05", "10:06:00": "10:08:05" }, false],
      ["1min", "10:03:45", "10:07", 100, { "10:03:00": "10:05:05", "10:04:00": "10:06:05" }, true],
    ] as const) {
      const r = await watch(interval, from, to, { ...USUAL, row });
      expect([interval, row, ...r.wrong, r.over, r.began > 0]).toEqual([interval, row, over, made]);
    }
  });

  it("the next close is said while it trades, also where nothing was traded in the bar of now, and once it is shut only on the days and for the hour that goes on", async () => {
    expect((await watch("5min", "10:11", "10:12")).said).toBe("次の足の確定 00:15（あと 3:00）");
    for (const interval of ["5min", "15min"]) expect((await watch(interval, "16:02", "16:03")).said).toBeNull();
    // (an hour's last bar goes on to half past four; a day's to nine in Japan, and the next one's is said the night through)
    expect((await watch("1h", "16:02", "16:03")).said).toBe("次の足の確定 06:30（あと 27:00）");
    expect((await watch("1h", "16:31", "16:32")).said).toBeNull();
    expect((await watch("1day", "19:01", "19:02")).said).toBe("次の足の確定 09:00（あと 23:58:00）");
    thin = ["09:30:10", "10:01:00", "10:06:30"].map((h) => ny(h));
    expect((await watch("5min", "10:11:30", "10:12:30")).said).toBe("次の足の確定 00:15（あと 2:30）");
    // (and in the minute the bar before waits for its last price; none on a day nothing is traded on, a holiday)
    expect((await watch("5min", "10:09:30", "10:10:30")).said).toBe("次の足の確定 00:15（あと 4:30）");
    for (const interval of ["5min", "15min"]) expect((await watch(interval, "16:02", "16:03")).said).toBeNull();
    thin = [];
    for (const interval of ["5min", "1h"]) expect((await watch(interval, "10:11:30", "10:12:30")).said).toBeNull();
    // (nor is a day's said to wait for its prices once the holiday is over)
    expect((await watch("1day", "24:05", "24:06")).said).toBeNull();
    // (at every look over some bars' ends and over the close, of a share seldom traded as well)
    thin = null;
    for (const [interval, from, to] of [["1min", "10:11", "10:14"], ["5min", "10:14", "10:16"], ["1min", "15:58:30", "16:01:30"], ["5min", "15:59", "16:01:30"]] as const) expect([interval, from, ...(await watch(interval, from, to)).amiss]).toEqual([interval, from]);
    thin = ["09:30:10", "10:12:50", "15:57:50"].map((h) => ny(h));
    for (const [interval, from, to] of [["1min", "10:12:30", "10:16"], ["5min", "10:14", "10:18"], ["1min", "15:57:30", "16:01:30"], ["5min", "15:58", "16:01:30"]] as const) expect([interval, from, ...(await watch(interval, from, to)).amiss]).toEqual([interval, from]);
  });
}, 120_000);
