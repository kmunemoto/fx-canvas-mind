// 2026-12-29 (docs §8.176): a Tokyo share's bars on the live chart while its prices are still on the way. Yahoo has them
// some fifteen minutes late, so a bar called over by the clock stood at a price from before its last quarter of an hour
// until the next bar was over too. Made-up prices only.
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, render } from "@testing-library/react";
import { LocaleProvider } from "@/lib/i18n";
import { resetChartPrefsCache, setChartPrefs } from "@/lib/chartPrefs";
import type { NumericCandle } from "@/lib/types";

// what the chart is given to draw
const drawn: { candles: NumericCandle[]; unjudged: number } = { candles: [], unjudged: 0 };
vi.mock("@/components/PriceChart", () => ({
  default: (p: { candles: NumericCandle[]; unjudged?: number }) => {
    drawn.candles = p.candles;
    drawn.unjudged = p.unjudged ?? 0;
    return null;
  },
}));
vi.mock("@/lib/supabase", () => ({ supabase: { auth: { getSession: async () => ({ data: { session: { access_token: "t" } } }) } } }));

import LiveChart from "@/components/LiveChart";
import { TOKYO_IN_MS, TOKYO_LATE_MS, tokyoFrom, tokyoLast, tokyoNext, tokyoOver, tokyoPriceMs, tokyoShut } from "../../supabase/functions/_shared/tokyo";
import { joinClosing, pricedOf } from "../../supabase/functions/live-chart/closing";
import { isTokyo, tokyoBars } from "../../supabase/functions/live-chart/tokyo";
import type { StockCandle } from "../../supabase/functions/live-chart/stocks";

const MIN = 60_000;
const [PREV, DAY] = ["2026-12-25", "2026-12-28"];
const at = (h: string, day = DAY) => Date.parse(`${day}T${h.length < 8 ? `${h}:00` : h}+09:00`);
const jst = (ms: number | null) => (ms === null ? null : new Date(ms + 540 * MIN).toISOString().slice(0, 19).replace("T", " "));
const stamp = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

describe("Tokyo's hours (_shared/tokyo.ts)", () => {
  it("the last moment of trading in a bar's time: 11:30 across the lunch break, 15:30 from the closing auction's orders on and overnight", () => {
    const last = (h: string) => jst(tokyoLast(at(h)))!.replace(`${DAY} `, "");
    expect(["09:00:01", "10:00", "11:30", "11:31", "12:00", "12:30", "12:30:01", "13:00", "15:24", "15:25", "15:30", "15:31", "16:00", "23:59"].map(last)).toEqual([
      "09:00:01", "10:00:00", "11:30:00", "11:30:00", "11:30:00", "11:30:00", "12:30:01", "13:00:00", "15:24:00", "15:30:00", "15:30:00", "15:30:00", "15:30:00", "15:30:00",
    ]);
    // (the day before's, though it was a Sunday: the days are not told apart)
    expect([last("00:00"), last("09:00")]).toEqual(["2026-12-27 15:30:00", "2026-12-27 15:30:00"]);
  });

  it("when trading stopped, where it is shut: 11:30 in the lunch break, 15:30 from the close till nine the next morning", () => {
    expect(["08:59:59", "09:00", "11:29:59", "11:30", "12:29:59", "12:30", "15:29:59", "15:30", "23:59"].map((h) => jst(tokyoShut(at(h))))).toEqual([
      "2026-12-27 15:30:00", null, null, `${DAY} 11:30:00`, `${DAY} 11:30:00`, null, null, `${DAY} 15:30:00`, `${DAY} 15:30:00`,
    ]);
  });

  it("from when trading goes on, when a bar is over on the chart, and which bar the closing price is of", () => {
    expect(["08:59:59", "09:00", "11:29", "11:30", "12:29", "15:29", "15:30"].map((h) => jst(tokyoFrom(at(h)))?.slice(11, 16) ?? null)).toEqual([null, "09:00", "09:00", "12:30", "12:30", "12:30", null]);
    expect(["00:00", "08:59:59", "09:00", "23:59"].map((h) => jst(tokyoNext(at(h))))).toEqual([`${DAY} 09:00:00`, `${DAY} 09:00:00`, "2026-12-29 09:00:00", "2026-12-29 09:00:00"]);
    expect(["09:15", "10:00", "12:00", "13:00", "15:25", "15:30", "16:00"].map((h) => jst(tokyoOver(at(h)))!.slice(11, 16))).toEqual(["09:31", "10:16", "12:00", "13:16", "15:46", "15:46", "16:00"]);
    const counted = (h: string, open: number, end: number) => jst(tokyoPriceMs(at(h), open, end))!.slice(11);
    expect(counted("15:30", at("15:15"), at("15:30"))).toBe("15:29:59");
    expect(counted("15:30", at("15:20"), at("15:25"))).toBe("15:24:59");
    expect(counted("15:24:58", at("15:15"), at("15:30"))).toBe("15:24:58");
    expect(counted("11:30", at("11:15"), at("11:30"))).toBe("11:30:00");
    expect(counted("15:30", at("15:00"), at("16:00"))).toBe("15:30:00");
    // of another day, or of a bar as long as the day: its own time
    expect(counted("15:30", at("15:15", PREV), at("15:30", PREV))).toBe("15:30:00");
    expect(counted("15:30", at("09:00"), at("09:00", "2026-12-29"))).toBe("15:30:00");
  });
});

const bar = (open: number, close = 1000, o: Partial<StockCandle> = {}): StockCandle => ({ datetime: stamp(open), open: 990, high: 1010, low: 980, close, volume: 100, ...o });
const one = (open: number, price: number, o: Partial<StockCandle> = {}): StockCandle => bar(open, price, { open: price, high: price, low: price, volume: 0, ...o });

describe("which of a Tokyo share's bars are over (live-chart/tokyo.ts)", () => {
  // (`priced`: the time of the last price in Yahoo's answer)
  const read = (bars: StockCandle[], interval: string, now: string, priced: string | null, answered = now) => {
    const r = tokyoBars(bars, interval, at(now), at(answered), priced === null ? null : at(priced));
    const open = (c: StockCandle) => (interval === "1day" ? c.datetime : jst(Date.parse(`${c.datetime.replace(" ", "T")}Z`))!.slice(11, 16));
    return { over: r.closed.map(open), forming: r.forming ? open(r.forming) : null, ask: jst(r.askAt)!.replace(`${DAY} `, "") };
  };
  const hours = (...hs: string[]) => hs.map((h) => bar(at(h)));

  it("its time up, a bar goes on forming till its last price is in the answer, and is asked for again when that should be there", () => {
    for (const [now, priced] of [["09:20", "09:04:55"], ["09:59:59", "09:44:55"], ["10:00:04", "09:44:59"], ["10:15:10", "09:59:50"]]) {
      expect(read(hours("09:00"), "1h", now, priced)).toEqual({ over: [], forming: "09:00", ask: "10:16:00" });
    }
    // a price made at its end or after, or a newer bar: nothing more of it is to come
    expect(read(hours("09:00"), "1h", "10:15:10", "10:00:00").over).toEqual(["09:00"]);
    for (const priced of ["10:00:03", "09:59:50", null]) {
      expect(read(hours("09:00", "10:00"), "1h", "10:15:10", priced)).toEqual({ over: ["09:00"], forming: "10:00", ask: "11:16:00" });
    }
    // none from ten o'clock on when one should be there: asked for each minute, as Yahoo may be later still; over thirty-five
    // minutes after the bar's end, as nothing was traded
    for (const [now, ask] of [["10:15:59", "10:16:00"], ["10:16:00", "10:17:00"], ["10:16:04", "10:17:00"], ["10:34:59", "10:35:00"]]) {
      expect(read(hours("09:00"), "1h", now, "09:59:59")).toEqual({ over: [], forming: "09:00", ask });
    }
    expect(read(hours("09:00"), "1h", "10:34:59", null).forming).toBe("09:00");
    for (const priced of ["09:41", null]) expect(read(hours("09:00"), "1h", "10:35:00", priced)).toMatchObject({ over: ["09:00"], forming: null });
  });

  it("the bar the lunch break cuts, and the last one: their last prices are 11:30's and 15:30's", () => {
    expect(read(hours("11:00"), "30min", "11:30:04", "11:14:59")).toEqual({ over: [], forming: "11:00", ask: "11:46:00" });
    expect(read(hours("11:00"), "30min", "11:45:20", "11:30").over).toEqual(["11:00"]);
    // (no price of 11:30 yet, or none at all)
    expect(read(hours("11:00"), "30min", "11:46:04", "11:29:59")).toEqual({ over: [], forming: "11:00", ask: "11:47:00" });
    expect(read(hours("11:00"), "30min", "12:04:59", "11:29:59")).toEqual({ over: [], forming: "11:00", ask: "12:05:00" });
    expect(read(hours("11:00"), "30min", "12:05", "11:29:59").over).toEqual(["11:00"]);
    // the 1-hour one's time goes on to noon, though nothing more comes
    expect(read(hours("11:00"), "1h", "11:50", "11:30")).toEqual({ over: [], forming: "11:00", ask: "12:00:00" });
    for (const [now, priced] of [["12:00", "11:30"], ["12:05", "11:22"]]) expect(read(hours("11:00"), "1h", now, priced).over).toEqual(["11:00"]);
    expect(read(hours("11:00"), "1h", "12:00", "11:22")).toEqual({ over: [], forming: "11:00", ask: "12:01:00" });
    expect(read(hours("15:15"), "15min", "15:30:04", "15:15")).toEqual({ over: [], forming: "15:15", ask: "15:46:00" });
    expect(read(hours("15:15"), "15min", "15:45:40", "15:30")).toMatchObject({ over: ["15:15"], forming: null });
    expect(read(hours("15:00"), "1h", "15:59:59", "15:30").forming).toBe("15:00");
    for (const [now, priced] of [["16:00", "15:30"], ["16:05", "15:24:58"]]) expect(read(hours("15:00"), "1h", now, priced).over).toEqual(["15:00"]);
    // from 15:25 on nothing is traded till the closing auction, whose price is the last bar's
    expect(read(hours("15:20"), "5min", "15:41:04", "15:24:58")).toEqual({ over: [], forming: "15:20", ask: "15:46:00" });
    expect(read(hours("15:20"), "5min", "15:45:20", "15:30").over).toEqual(["15:20"]);
    expect(read(hours("15:20"), "5min", "15:46:04", "15:24:58")).toEqual({ over: [], forming: "15:20", ask: "15:47:00" });
    expect(read(hours("15:15"), "5min", "15:36", "15:20").over).toEqual(["15:15"]);
    // the day's, on the daily chart: at nine the next morning, as before
    const day = { ...bar(0), datetime: DAY };
    expect(read([day], "1day", "23:00", "15:30")).toEqual({ over: [], forming: DAY, ask: "2026-12-29 09:00:00" });
    expect(tokyoBars([day], "1day", at("09:00", "2026-12-29"), at("09:00", "2026-12-29"), at("15:30")).closed).toHaveLength(1);
  });

  it("no wait runs out while the price of 11:30 or of 15:30 is on its way: the bar is over once that is in, or at 11:50 or 15:50", () => {
    // the first minute at which a 1-minute bar with no later price is over, by when it ended: a row of its own, or a price alone
    const till = (alone: boolean) => (end: string) => {
      const c = alone ? one(at(end) - 20_000, 1003) : bar(at(end) - MIN);
      for (let t = at(end); t < at(end) + 180 * MIN; t += MIN) if (tokyoBars([c], "1min", t, t, at(end) - 20_000).closed.length === 1) return jst(t)!.slice(11, 16);
      return "never";
    };
    expect(["10:00", "10:54", "10:55", "11:00", "11:15", "11:16", "11:30"].map(till(false))).toEqual(["10:35", "11:29", "11:50", "11:50", "11:50", "11:51", "12:05"]);
    expect(["13:00", "14:54", "14:55", "15:00", "15:15", "15:16", "15:30"].map(till(false))).toEqual(["13:35", "15:29", "15:50", "15:50", "15:50", "15:51", "16:05"]);
    expect(["10:29", "10:30", "10:50", "10:51", "11:30"].map(till(true))).toEqual(["11:29", "11:50", "11:50", "11:51", "12:30"]);
    expect(["14:29", "14:30", "14:50", "14:51", "15:30"].map(till(true))).toEqual(["15:29", "15:50", "15:50", "15:51", "16:30"]);
    // asked for each minute meanwhile; and with that price it is over at once
    for (const [now, ask] of [["15:35", "15:36:00"], ["15:45:04", "15:46:00"], ["15:49:59", "15:50:00"]]) {
      expect(read(hours("14:00"), "1h", now, "14:51")).toEqual({ over: [], forming: "14:00", ask });
    }
    expect(read(hours("14:00"), "1h", "15:45:10", "15:30").over).toEqual(["14:00"]);
    expect(read(hours("10:00"), "1h", "11:46:04", "11:30").over).toEqual(["10:00"]);
  });

  it("a point at the last price is not a bar: left out till Yahoo has the bar's own row, asked for each minute", () => {
    for (const volume of [0, undefined, 100]) {
      expect(read([...hours("09:00"), one(at("10:00:35"), 1003, { volume })], "1h", "10:15:40", "10:00:35")).toEqual({ over: ["09:00"], forming: null, ask: "10:16:00" });
    }
    // nor as soon as its bar is over: its row may be late. An hour later nothing else has come: a share seldom traded, whose
    // bar it is. How much was traded in it Yahoo does not say: 0
    const alone = [...hours("09:30"), one(at("09:47:20"), 1003)];
    for (const [now, ask] of [["10:15:59", "10:16:00"], ["10:16:04", "10:17:00"], ["10:30", "10:31:00"], ["10:59:59", "11:00:00"]]) {
      expect(read(alone, "15min", now, "09:47:20")).toEqual({ over: ["09:30"], forming: null, ask });
    }
    expect(read(alone, "15min", "11:00", "09:47:20")).toEqual({ over: ["09:30", "09:45"], forming: null, ask: "11:01:00" });
    expect(tokyoBars(alone, "15min", at("11:00"), at("11:00"), at("09:47:20")).closed[1]).toEqual({ datetime: stamp(at("09:45")), open: 1003, high: 1003, low: 1003, close: 1003 });
    // (by the answer's age, not the clock's: one kept from before may have been followed by others)
    expect(read(alone, "15min", "11:20", "09:47:20", "10:59:30")).toEqual({ over: ["09:30"], forming: null, ask: "11:21:00" });
    // the day's last on an hour, where the break or the evening comes before its time is up
    expect(read([...hours("10:00"), one(at("11:02:10"), 1003)], "1h", "12:29:59", "11:02:10").over).toEqual(["10:00"]);
    expect(read([...hours("10:00"), one(at("11:02:10"), 1003)], "1h", "12:30", "11:02:10").over).toEqual(["10:00", "11:00"]);
    // the morning's closing price, a bar of its own on 30 minutes and less: its row came between noon and 12:16
    const noon = (volume: number) => [...hours("11:15"), one(at("11:30"), 1003, { volume })];
    expect(read(noon(0), "15min", "11:46:04", "11:30")).toEqual({ over: ["11:15"], forming: "11:30", ask: "11:47:00" });
    expect(read(noon(0), "15min", "12:29:59", "11:30")).toMatchObject({ over: ["11:15"], forming: "11:30" });
    expect(read(noon(100), "15min", "11:46:04", "11:30")).toMatchObject({ over: ["11:15", "11:30"], forming: null });
    expect(read(noon(0), "15min", "12:30", "11:30")).toMatchObject({ over: ["11:15", "11:30"], forming: null });
    // made at the bar's very first second it is the bar's first price, but no row of its own yet: by its volume, 0
    expect(read([...hours("09:00"), one(at("10:00"), 1003)], "1h", "10:15:10", "10:00")).toEqual({ over: ["09:00"], forming: "10:00", ask: "10:16:00" });
    // the row of a bar of one trade has a volume; and no other row is taken for a point
    expect(read([...hours("09:00"), one(at("10:00"), 1003, { volume: 100 })], "1h", "10:15:10", "10:00")).toMatchObject({ forming: "10:00", ask: "11:16:00" });
    expect(read([...hours("09:00"), one(at("10:00"), 1003, { high: 1004 })], "1h", "10:15:10", "10:00")).toMatchObject({ forming: "10:00", ask: "11:16:00" });
    expect(read([{ ...one(0, 1003), datetime: DAY }], "1day", "09:16", "09:00")).toMatchObject({ forming: DAY, ask: "2026-12-29 09:00:00" });
    // (only the answer's last row can be one: another off the grid is left as it is)
    expect(tokyoBars([one(at("09:47:20"), 1003), bar(at("10:00"))], "15min", at("10:10"), at("10:10"), at("10:00:35")).closed).toEqual([one(at("09:47:20"), 1003)]);
  });

  it("but the answer's only bar it is, on a share's first day of trading: a chart with none is no chart", () => {
    const first = (now: string) => tokyoBars([one(at("09:02:42"), 1003)], "15min", at(now), at(now), at("09:02:42"));
    expect(first("09:17:50")).toEqual({ closed: [], forming: { datetime: stamp(at("09:00")), open: 1003, high: 1003, low: 1003, close: 1003 }, askAt: at("09:18:00") });
    expect(first("10:14:59").forming?.datetime).toBe(stamp(at("09:00")));
    expect(first("10:15")).toMatchObject({ closed: [{ datetime: stamp(at("09:00")) }], forming: null });
  });

  it("an answer kept while Yahoo gives none: a bar that was forming in it is no closed bar (#146)", () => {
    for (const [now, answered] of [["10:20", "09:45"], ["10:20", "10:15:59"], ["10:35", "10:34:58"]]) {
      expect(read(hours("08:00", "09:00"), "1h", now, "09:30", answered)).toMatchObject({ over: ["08:00"], forming: null });
    }
    // (asked for when its last price should have been there, it was not: still so till the wait is over)
    expect(read(hours("08:00", "09:00"), "1h", "10:20", "09:30", "10:16:04")).toMatchObject({ over: ["08:00"], forming: "09:00" });
    // the answer had all of it
    expect(read(hours("09:00"), "1h", "10:40", "10:00:20", "10:15:30").over).toEqual(["09:00"]);
  });

  it("none forming: asked for when the first price is in, then each minute, into the breaks as far as rows still come; else the next day", () => {
    const none = (interval: string, hs: string[]) => hs.map((h) => read([interval === "1day" ? { ...bar(0), datetime: PREV } : bar(at("15:00", PREV))], interval, h, "15:30").ask);
    expect(none("1h", ["00:00", "08:59:59", "09:00", "09:14:30", "09:15:29", "09:15:30", "09:16", "11:29", "11:46:04", "12:29:59"])).toEqual([
      "09:15:30", "09:15:30", "09:15:30", "09:15:30", "09:16:00", "09:16:00", "09:17:00", "11:30:00", "11:47:00", "12:30:00",
    ]);
    // (some minutes past the hour too: the bar over in its last one may be asked for in vain)
    expect(none("1h", ["12:30", "12:34:59", "16:30", "16:34:59"])).toEqual(["12:31:00", "12:35:00", "16:31:00", "16:35:00"]);
    // the break over, when the afternoon's first is
    expect(none("1h", ["12:35", "12:45", "12:45:40", "15:46:04", "16:29:59", "16:35", "23:00"])).toEqual(["12:45:30", "12:46:00", "12:46:00", "15:47:00", "16:30:00", "2026-12-29 09:15:30", "2026-12-29 09:15:30"]);
    // a day's, a week's and a month's: all the share's days each time, so every ten minutes after the first ten
    expect(none("1day", ["08:00", "09:15:10", "09:16:04", "09:25:29", "09:25:30", "12:10", "12:35", "13:00", "16:35"])).toEqual([
      "09:15:30", "09:16:00", "09:17:00", "09:26:00", "09:35:00", "12:20:00", "12:45:30", "13:10:00", "2026-12-29 09:15:30",
    ]);
  });

  it("a share of New York is read as ever", () => {
    expect([isTokyo("7203.T"), isTokyo("AAPL")]).toEqual([true, false]);
    expect(TOKYO_IN_MS).toBeGreaterThan(TOKYO_LATE_MS);
  });
});

describe("the closing price's own row (live-chart/closing.ts)", () => {
  const last = bar(at("15:15", PREV), 1003, { high: 1005 });

  it("is the day's last bar's, once Yahoo names the next day's session", () => {
    expect(joinClosing([bar(at("15:00", PREV)), last, one(at("15:30", PREV), 1008)], true)).toEqual([bar(at("15:00", PREV)), { ...last, high: 1008, close: 1008 }]);
    expect(joinClosing([last, one(at("15:30", PREV), 970)], true)).toEqual([{ ...last, low: 970, close: 970 }]);
    // on five minutes the row before it is that of 15:20
    expect(joinClosing([bar(at("15:20", PREV)), one(at("15:30", PREV), 1005)], true)).toEqual([bar(at("15:20", PREV), 1005)]);
    // New York's, a second after its close, by its own clock: in summer it is another hour in Japan
    const ny = (h: string, day = "2026-12-28T") => Date.parse(`${day}${h}${day > "2026-11" ? "-05:00" : "-04:00"}`);
    for (const day of ["2026-12-28T", "2026-10-30T"]) {
      expect(joinClosing([bar(ny("15:45:00", day)), one(ny("16:00:01", day), 1008)], false)).toEqual([bar(ny("15:45:00", day), 1008)]);
      // a share traded for the last time a minute before it: that price is of a bar of its own
      const early = [bar(ny("15:30:00", day)), one(ny("15:59:00", day), 1008)];
      expect(joinClosing(early, false)).toEqual(early);
    }
  });

  it("nothing else is joined: a price from while a day trades, a bar with a volume or a range, one without a bar of its own day before it", () => {
    for (const given of [
      [bar(at("11:15")), one(at("11:30"), 1008)],
      [bar(at("13:45", PREV)), one(at("14:02:10", PREV), 1008)],
      [last, one(at("15:30", PREV), 1008, { volume: 100 })],
      [last, one(at("15:30", PREV), 1008, { volume: undefined })],
      [last, one(at("15:30", PREV), 1008, { high: 1009 })],
      [bar(at("15:15", "2026-12-24")), one(at("15:30", PREV), 1008)],
      [one(at("15:30", PREV), 1008)],
      [],
    ]) expect(joinClosing(given, true)).toEqual(given);
  });

  it("when its last price was made is the answer's own word", () => {
    expect(pricedOf({ chart: { result: [{ meta: { regularMarketTime: at("10:00:35") / 1000 } }] } })).toBe(at("10:00:35"));
    for (const body of [null, {}, { chart: { result: null } }, { chart: { result: [{}] } }, { chart: { result: [{ meta: { regularMarketTime: "x" } }] } }]) expect(pricedOf(body)).toBeNull();
  });
});

// ---- a made-up share, and Yahoo's answers of it at a time ------------------------------------
//
// Traded every five seconds, but for the five minutes before the close, when Tokyo takes orders for its closing auction
// only; the prices of 11:30:00 and 15:30:00 are the auctions'.
// (`thin`: the day's only trades instead, of a share seldom traded)
let thin: number[] | null = null;
const price = (t: number) => Math.round((1000 + 12 * Math.sin(t / 2_900_000) + 5 * Math.sin(t / 700_000) + 2 * Math.sin(t / 97_000)) * 10) / 10;
const tradesOf = (() => {
  const made = new Map<string, number[]>();
  return (day: string): number[] => {
    if (day === DAY && thin) return thin;
    if (!made.has(day)) {
      const out: number[] = [];
      for (let t = at("09:00", day); t < at("15:25", day); t += 5_000) if (t < at("11:30", day) || t >= at("12:30", day)) out.push(t);
      made.set(day, [...out, at("11:30", day), at("15:30", day)].sort((a, b) => a - b));
    }
    return made.get(day)!;
  };
})();
const barOf = (day: string, from: number, end: number, upTo = Infinity, ofYahoo = false): (StockCandle & { last: number }) | null => {
  const ts = tradesOf(day).filter((t) => !ofYahoo || t !== at("15:30", day));
  const close = at("15:30", day);
  let bar: (StockCandle & { last: number }) | null = null;
  // (the closing price goes into the last bar that has another, and makes none; in Yahoo's own rows, `ofYahoo`, it is nowhere)
  for (let i = ts.findIndex((t) => t >= from); i >= 0 && i < ts.length && ts[i] <= upTo && (bar === null ? ts[i] < end && ts[i] !== close : ts[i] < end || ts[i] === close); i++) {
    const p = price(ts[i]);
    bar = bar
      ? { ...bar, high: Math.max(bar.high, p), low: Math.min(bar.low, p), close: p, volume: bar.volume! + 100, last: ts[i] }
      : { datetime: stamp(from), open: p, high: p, low: p, close: p, volume: 100, last: ts[i] };
  }
  return bar;
};
const dayOf = (day: string, upTo?: number) => barOf(day, at("09:00", day), at("15:30", day) + 1, upTo);
const YAHOO_MIN: Record<string, number> = { "60m": 60, "30m": 30, "15m": 15, "5m": 5 };
const OLD = ((): string[] => {
  const out: string[] = [];
  for (let d = Date.parse(`${PREV}T00:00:00Z`); out.length < 40; d -= 1440 * MIN) if (![0, 6].includes(new Date(d).getUTCDay())) out.unshift(new Date(d).toISOString().slice(0, 10));
  return out;
})();
// How Yahoo answers: `late` seconds behind; a bar's own row there `rowAfter` minutes after its first price has come. Till
// then, and while a day trades, its answer ends with one point at its last price, stamped with that price's time
// (`refused`: it answers nothing now; `quoted`: until a day's first price, the price it names is so many times its rows', as
// on the morning of a share split; `lazy`: no row either for a bar's first price till another has come after it; `held`: from
// the first of these times to the second no new price comes, then all of them; `later`: the share's day is so much later;
// `mute`: the function gives the chart no price between its reads; `lost`: nor any bars; `first`: it is the share's first day
// of trading; `cut`: from the first of these times to the second it answers with that last point alone)
interface Shape { late: number; rowAfter: number; refused?: boolean; quoted?: number; lazy?: boolean; held?: [string, string]; later?: number; mute?: boolean; lost?: boolean; first?: boolean; cut?: [string, string] }
const USUAL: Shape = { late: 905, rowAfter: 1.5 };
// The prices of up to when have come by `now`
const cameBy = (now: number, { late, held }: Shape) => (held && now >= at(held[0]) && now < at(held[1]) ? at(held[0]) : now) - late * 1000;
type Row = [number, (number | null)[]];
const yahooAt = (clock: number, iv: string, shape: Shape, one = false) => {
  const { rowAfter, quoted = 1, lazy, later = 0, first } = shape;
  const now = clock - later;
  const upTo = cameBy(now, shape);
  const came = tradesOf(DAY).filter((t) => t <= upTo);
  const last = came[came.length - 1] ?? at("15:30", PREV);
  const p = price(last);
  const row = (t: number, b: StockCandle | null): Row => [t / 1000, b ? [b.open, b.high, b.low, b.close, b.volume!] : [null, null, null, null, null]];
  const rows: Row[] = [];
  if (iv === "1d") {
    for (const d of first || (one && came.length > 0) ? [] : one ? [PREV] : OLD) rows.push(row(at("09:00", d), dayOf(d)));
    if (came.length > 0 && (one || last - at("09:00") >= rowAfter * MIN)) rows.push(row(at("09:00"), dayOf(DAY, upTo)));
  } else {
    const ms = YAHOO_MIN[iv] * MIN;
    for (const d of first ? [] : OLD.slice(iv === "60m" ? 0 : -6)) for (let t = at("09:00", d); t < at("15:30", d); t += ms) {
      const b = barOf(d, t, t + ms, Infinity, true);
      if (b) rows.push(row(t, b));
    }
    if (came.length > 0) {
      for (let t = at("09:00"); t <= upTo && t < at("15:30"); t += ms) {
        const b = barOf(DAY, t, t + ms, upTo, true);
        // (the lunch break's: the first price of all of it, 11:30's, then nothing)
        if (!b) rows.push(row(t, null));
        else if (lazy && last === came.find((x) => x >= t)) continue;
        else if (last - t >= Math.min(rowAfter * MIN, ms) || upTo - t >= ms) rows.push(row(t, b));
      }
    }
    // (before the day's first price it is the closing price of the day before, at 15:30; and none from 15:30 on till that day's
    // closing price is in: so on 2026-12-29 at 15:31 to 15:42)
    if (now < at("15:30") || last === at("15:30")) rows.push([last / 1000, [p, p, p, p, 0]]);
  }
  if (shape.cut && now >= at(shape.cut[0]) && now < at(shape.cut[1])) rows.splice(0, rows.length - 1);
  const [q0, q1, q2, q3, q4] = [0, 1, 2, 3, 4].map((i) => rows.map((r) => r[1][i]));
  return {
    chart: {
      result: [{
        meta: {
          symbol: "9999.T", gmtoffset: 32_400, regularMarketPrice: came.length > 0 ? p : p * quoted, regularMarketTime: (last + later) / 1000, dataGranularity: iv, chartPreviousClose: price(at("15:30", PREV)),
          currentTradingPeriod: { regular: { start: (at("09:00") + later) / 1000, end: (at("15:30") + later) / 1000 } },
        },
        timestamp: rows.map((r) => r[0] + later / 1000),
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
const functionWith = async (shape: Shape): Promise<{ post: (body: Record<string, unknown>) => Promise<Response>; reads: number[] }> => {
  let handler: Handler | null = null;
  vi.stubGlobal("Deno", { env: { get: (k: string) => `test-${k}` }, serve: (h: Handler) => { handler = h; } });
  // (absent in the test DOM, always there in Deno)
  const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
  if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
  const reads: number[] = [];
  const post = (body: Record<string, unknown>) => handler!(new Request("https://example.test/live-chart", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify(body) }));
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const u = String(url);
    if (u.endsWith("/functions/v1/live-chart")) {
      const body = JSON.parse(String(init!.body));
      if (body.action === "bars") reads.push(Date.now());
      return (shape.mute && body.action === "ticker") || (shape.lost && body.action === "bars") ? new Response("no", { status: 503 }) : post(body);
    }
    if (u.includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "a-user" }));
    const iv = /finance\/chart\/.*interval=(\w+)/.exec(u)?.[1];
    if (iv && shape.refused) return new Response("no", { status: 500 });
    return new Response(JSON.stringify(iv ? yahooAt(Date.now(), iv, shape, u.endsWith("range=1d")) : []));
  });
  vi.resetModules();
  await import(/* @vite-ignore */ INDEX);
  return { post, reads };
};
beforeEach(() => {
  localStorage.clear();
  resetChartPrefsCache();
  vi.useFakeTimers();
});
afterEach(() => {
  thin = null;
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the function's answers (live-chart)", () => {
  const ask = async (now: string, bodies: Record<string, unknown>[], shape = USUAL) => {
    vi.setSystemTime(at(now));
    const { post } = await functionWith(shape);
    const out = [];
    for (const b of bodies) out.push(await (await post(b)).json());
    return out;
  };
  const hour = (h: string) => stamp(at(h));

  it("the chart, its history and the trend of its timeframes all leave the hour just gone out of the closed bars till it is whole", async () => {
    const asked = [{ action: "bars", pair: "9999.T", interval: "1h" }, { action: "history", pair: "9999.T", interval: "1h" }, { action: "dow", pair: "9999.T" }];
    const newest = ([bars, history, dow]: { read?: { now: { datetime: string }; forming_open: string | null; next_close: string; ask_at: string | null }; history?: { candles: { datetime: string }[] }; dow?: { tf: string; as_of: string }[] }[]) => ({
      judged: bars.read!.now.datetime, forming: bars.read!.forming_open && stamp(Date.parse(bars.read!.forming_open)), ask: jst(bars.read!.ask_at === null ? null : Date.parse(bars.read!.ask_at))?.slice(11) ?? null,
      history: history.history!.candles[history.history!.candles.length - 1].datetime, dow: dow.dow!.find((x) => x.tf === "1h")!.as_of,
    });
    const before = stamp(at("15:00", PREV));
    expect(newest(await ask("10:05", asked))).toEqual({ judged: before, forming: hour("09:00"), ask: "10:16:00", history: before, dow: before });
    expect(newest(await ask("10:17", asked))).toEqual({ judged: hour("09:00"), forming: hour("10:00"), ask: "11:16:00", history: hour("09:00"), dow: hour("09:00") });
  });

  it("an answer kept while Yahoo gives none is as old as it is: the bar that was forming in it is not called over", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    // (New York's day is fourteen and a half hours after Tokyo's)
    for (const [pair, later] of [["9999.T", 0], ["AAPL", 870 * MIN]] as const) {
      vi.setSystemTime(at("09:59") + later);
      const shape: Shape = { ...USUAL, later };
      const { post } = await functionWith(shape);
      const all = async () => {
        const [{ read }, { history }, { dow }] = await Promise.all(["bars", "history", "dow"].map(async (action) => (await post({ action, pair, interval: "1h" })).json()));
        return { read, closed: [read.now.datetime, history.candles.at(-1).datetime, dow.find((x: { tf: string }) => x.tf === "1h").as_of] };
      };
      const before = stamp(at("15:00", PREV) + later);
      expect(await all()).toMatchObject({ read: { forming_open: new Date(at("09:00") + later).toISOString() }, closed: [before, before, before] });
      shape.refused = true;
      vi.setSystemTime(at("10:20") + later);
      const { read, closed } = await all();
      expect([pair, ...closed, read.candles.at(-1).datetime, read.forming_open]).toEqual([pair, before, before, before, before, null]);
      if (pair === "9999.T") expect(jst(Date.parse(read.ask_at))).toBe(`${DAY} 10:21:00`);
    }
  });

  it("a share of another market, whose prices come at once: its bars are over at their end, and it says no such time", async () => {
    // (New York's day is fourteen and a half hours after Tokyo's; its bars: newyork-bars.test.tsx)
    const later = 870 * MIN;
    vi.setSystemTime(at("10:05") + later);
    const { post } = await functionWith({ ...USUAL, late: 2, later });
    const { read } = await (await post({ action: "bars", pair: "AAPL", interval: "1h" })).json();
    expect(read).toMatchObject({ now: { datetime: stamp(at("09:00") + later) }, forming_open: new Date(at("10:00") + later).toISOString(), next_close: new Date(at("11:00") + later).toISOString() });
    expect("ask_at" in read).toBe(false);
  });

  it("the closing price of the day before is its last bar's in every market, and no bar of its own, till the day's first price", async () => {
    const close = price(at("15:30", PREV));
    // (New York's day is fourteen and a half hours after Tokyo's)
    for (const [pair, now, later] of [["9999.T", "09:05", 0], ["AAPL", "23:35", 870 * MIN]] as const) {
      for (const interval of ["5min", "15min", "30min", "1h"]) {
        const [{ read }] = await ask(now, [{ action: "bars", pair, interval }], { ...USUAL, later });
        const last = { "5min": "15:20", "15min": "15:15", "30min": "15:00", "1h": "15:00" }[interval]!;
        expect([pair, interval, read.now.datetime, read.candles.at(-1).close, read.forming_open]).toEqual([pair, interval, stamp(at(last, PREV) + later), close, null]);
      }
    }
  });

  it("an answer from before the minute a bar is over in is not given again after it", async () => {
    // (the last price of the hour is from 9:58:10: only the clock says that no more comes)
    thin = ["09:00:20", "09:58:10"].map((h) => at(h));
    vi.setSystemTime(at("10:34:50"));
    const { post } = await functionWith(USUAL);
    const read = async (interval = "1h") => (await (await post({ action: "bars", pair: "9999.T", interval })).json()).read;
    expect((await read()).forming_open).toBe(new Date(at("09:00")).toISOString());
    vi.setSystemTime(at("10:34:58"));
    expect((await read()).at).toBe(new Date(at("10:34:50")).toISOString());
    vi.setSystemTime(at("10:35:02"));
    expect(await read()).toMatchObject({ at: new Date(at("10:35:02")).toISOString(), now: { datetime: hour("09:00") }, forming_open: null });
    // a day is not over at such a minute: the share's days, thousands of them, are not asked for again
    const asked = vi.fn(fetch);
    vi.stubGlobal("fetch", asked);
    vi.setSystemTime(at("10:36:50"));
    await read("1week");
    vi.setSystemTime(at("10:37:02"));
    await read("1month");
    expect(asked.mock.calls.filter(([u]) => String(u).includes("finance/chart/"))).toHaveLength(1);
  });
}, 30_000);

describe("the live chart of a Tokyo share, the function and the screen together", () => {
  // The chart from one time to another, looked at every five seconds: its candles, how many of them are judged, and up to
  // when the prices have come by then. The times it asked for its bars
  const play = async (interval: string, from: string, to: string, shape: Shape, look: (candles: NumericCandle[], judged: number, upTo: number) => void, pair = "9999.T") => {
    vi.setSystemTime(at(from));
    // (the daily chart without the 25-day-average method, which has times of its own)
    setChartPrefs({ live: { pair, interval, view: "gainz" }, overlays: { dev25: false } } as never);
    const { reads } = await functionWith(shape);
    drawn.candles = [];
    const ui = render(
      <LocaleProvider initial="ja">
        <LiveChart loadHistory={async () => []} loadDeepHistory={async () => ({ bars: [], complete: true })} loadDow={async () => []} />
      </LocaleProvider>,
    );
    while (Date.now() < at(to)) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000);
      });
      look(drawn.candles, drawn.candles.length - drawn.unjudged, cameBy(Date.now(), shape));
    }
    ui.unmount();
    return reads.map((r) => jst(r)!.slice(11));
  };
  // (the screen asks for the price every five seconds, and the function keeps an answer for four: it may be ten behind)
  const AGO = [0, 5_000, 10_000];
  // Each bar of the day against the prices that have come by then: what is wrong, by the bar and in what
  const watch = async (interval: string, from: string, to: string, shape: Shape = USUAL) => {
    const wrong = new Map<string, number>();
    const say = (what: string) => wrong.set(what, (wrong.get(what) ?? 0) + 5);
    const over = new Map<string, string>();
    const daily = interval === "1day";
    const ms = daily ? 1440 * MIN : { "5min": 5, "15min": 15, "30min": 30, "1h": 60 }[interval]! * MIN;
    const end = (open: number) => (daily ? at("15:30") + 1 : open + ms);
    const openOf = (c: NumericCandle) => Date.parse(`${c.datetime.slice(0, 10)}T${c.datetime.slice(11) || "00:00:00"}Z`);
    const reads = await play(interval, from, to, shape, (cs, judged, upTo) => {
      if (cs.length === 0) say("no chart");
      cs.forEach((c, i) => {
        const open = openOf(c);
        if (open < at("15:30", PREV)) return;
        const name = daily ? c.datetime.slice(0, 10) : jst(open)!.slice(11);
        const now = barOf(DAY, open, end(open), upTo);
        const all = barOf(DAY, open, end(open));
        if (open < at("09:00") || (open - at("09:00")) % ms !== 0 || !now) return say(`${name} is no bar`);
        if (c.open !== now.open) say(`${name} has another open`);
        const closes = AGO.map((ago) => barOf(DAY, open, end(open), upTo - ago)?.close);
        if (!closes.includes(c.close)) say(`${name} stands at another price than the last that came`);
        if (i >= judged) return;
        if (!over.has(name)) over.set(name, jst(Date.now())!.slice(11));
        if (!all || c.close !== all.close || c.high !== all.high || c.low !== all.low) say(`${name} is judged before its last price`);
      });
      for (let open = at("09:00"); open < at("15:30"); open += ms) {
        if (barOf(DAY, open, end(open), upTo - 10_000) && !cs.some((c) => openOf(c) === open)) say(`${daily ? DAY : jst(open)!.slice(11)} is not there`);
      }
    });
    return { wrong: [...wrong].map(([k, v]) => `${k} (${v}s)`), over: Object.fromEntries(over), reads };
  };

  it("1h: the hour just gone goes on to its last price, in after 10:15, and only then is judged", async () => {
    const r = await watch("1h", "09:55", "10:20");
    expect(r.wrong).toEqual([]);
    expect(r.over).toEqual({ "09:00:00": "10:16:05" });
    // (the last one for the new bar's own row)
    expect(r.reads).toEqual(["09:55:00", "10:16:04", "10:17:04"]);
  });

  it("15min from before the open: no bar at yesterday's close, none at a price's own time, each at its own prices", async () => {
    const r = await watch("15min", "08:58", "09:50");
    expect(r.wrong).toEqual([]);
    expect(r.over).toEqual({ "09:00:00": "09:31:05", "09:15:00": "09:46:05" });
  });

  it("the next close said on the screen is when the bar is judged, not when its time is up", async () => {
    const said = async (from: string, to: string, pair?: string, interval = "1h", shape = USUAL) => {
      const out: (string | null)[] = [];
      await play(interval, from, to, shape, () => void out.push(document.querySelector('[data-testid="live-next-close"]')?.textContent ?? null), pair);
      return out[out.length - 1];
    };
    expect(await said("10:04", "10:05")).toBe("次の足の確定 10:16（あと 11:00）");
    // the prices of the next one begin to come before the last one is judged: that one first, then the next
    expect(await said("10:15", "10:15:30")).toBe("次の足の確定 10:16（あと 0:30）");
    // (nothing for the four seconds till the bars are asked for)
    expect(await said("10:15", "10:16")).toBeNull();
    expect(await said("10:15", "10:16:10")).toBe("次の足の確定 11:16（あと 59:50）");
    expect(await said("10:05", "10:05:30", undefined, "5min")).toBe("次の足の確定 10:06（あと 0:30）");
    // its last price is later than usual: no time to say
    const waits = "次の足の確定: 値段がそろうのを待っています";
    const held: Shape = { ...USUAL, held: ["11:26", "11:40:02"] };
    expect(await said("11:28", "11:30:50", undefined, "15min", held)).toBe("次の足の確定 11:31（あと 0:10）");
    expect(await said("11:28", "11:31:10", undefined, "15min", held)).toBe(waits);
    expect(await said("11:28", "11:39:50", undefined, "15min", held)).toBe(waits);
    expect(await said("11:28", "11:40:10", undefined, "15min", held)).toBe("次の足の確定 11:46（あと 5:50）");
    expect(await said("15:40", "15:50")).toBe("次の足の確定 16:00（あと 10:00）");
    // in the lunch break none forms: the next one is that of 12:30 to 13:00, and on 15 minutes nothing closes at noon
    expect(await said("12:04", "12:05")).toBe("次の足の確定 13:16（あと 1:11:00）");
    expect(await said("12:09", "12:10", undefined, "15min")).toBeNull();
    // (till Yahoo has the row of the morning's closing price, a bar of its own there)
    expect(await said("11:49", "11:50", undefined, "15min")).toBe(waits);
    // and in the evening none, on 5 minutes from when the closing price is in
    expect(await said("16:04", "16:05")).toBeNull();
    for (const mute of [false, true]) expect(await said("15:45:20", "15:45:30", undefined, "5min", { ...USUAL, mute })).toBeNull();
    // nor where nothing but the closing price was traded in the day's last bar
    for (const [interval, last] of [["5min", "15:17:10"], ["15min", "15:12:10"], ["30min", "14:47:10"]]) {
      thin = ["09:00:20", last, "15:30"].map((h) => at(h));
      expect([interval, await said("15:45:12", "15:45:30", undefined, interval)]).toEqual([interval, null]);
    }
    // nor one that would end at 17:00, where the day had no closing price: the last one is from before it
    thin = ["09:00:20", "15:12:10"].map((h) => at(h));
    expect(await said("16:09", "16:10")).toBeNull();
    thin = null;
    // a share of another market: when its time is up
    expect(await said("23:34", "23:35", "AAPL", "1h", { ...USUAL, late: 2, later: 870 * MIN })).toBe("次の足の確定 00:30（あと 55:00）");
  });

  it("back on the screen before that time, the bars are not asked for", async () => {
    let shown = false;
    const reads = await play("1h", "09:55", "10:17", USUAL, () => {
      if (shown || Date.now() < at("10:05")) return;
      shown = true;
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
    });
    expect([shown, ...reads]).toEqual([true, "09:55:00", "10:16:04"]);
  });

  // The chart left open at `from`, and the machine asleep a minute later till `to`: its clock goes on, its timers do not. What
  // the chart's last bars are then, look by look, `lost` as long as they are not to be had
  const asleep = async (interval: string, from: string, to: string, until: string, lost: boolean) => {
    const shape: Shape = { ...USUAL };
    let woken = false;
    const seen: { at: string; last: string; close: number }[] = [];
    const reads = await play(interval, from, until, shape, (cs) => {
      const last = cs[cs.length - 1];
      if (woken) seen.push({ at: jst(Date.now())!.slice(11), last: jst(Date.parse(`${last.datetime.replace(" ", "T")}Z`))!.slice(5, 16), close: last.close });
      if (woken || Date.now() < at(from) + MIN) return;
      woken = true;
      seen.push({ at: "asleep", last: jst(Date.parse(`${last.datetime.replace(" ", "T")}Z`))!.slice(5, 16), close: last.close });
      shape.lost = lost;
      vi.setSystemTime(at(to));
    });
    return { seen, reads: reads.filter((r) => r >= to) };
  };

  it("a machine that slept past the time the bars were due asks for them within ten seconds of its waking", async () => {
    // (from before the open, when they are due at 9:15:34)
    const r = await asleep("1h", "08:50", "10:50", "10:50:30", false);
    expect(r.seen[0].last).toBe("12-25 15:00");
    expect(r.reads[0] <= "10:50:10").toBe(true);
    expect(r.seen.slice(1).filter((s) => s.at >= "10:50:15").map((s) => s.last)).toEqual(Array(4).fill("12-28 10:00"));
    // awake again before that time, they are asked for at it, not later by the hours asleep
    expect((await asleep("1h", "08:20", "09:14", "09:16", false)).reads).toEqual(["09:15:34"]);
  });

  it("the closing price goes into no bar left on the screen from hours before it, while the bars are not to be had", async () => {
    for (const interval of ["5min", "15min", "30min", "1h"]) {
      const { seen } = await asleep(interval, "14:28", "16:40", "16:40:30", true);
      expect([interval, ...new Set(seen.map((s) => `${s.last} ${s.close}`))]).toEqual([interval, `${seen[0].last} ${seen[0].close}`]);
    }
    // nor does it begin one, on a chart left the day before: beside the day's own bars it would stay till the morning
    const last: Record<string, string> = { "5min": "15:20", "15min": "15:15", "30min": "15:00", "1h": "15:00" };
    for (const interval of Object.keys(last)) {
      const [lost, had] = [await asleep(interval, "08:20", "16:40", "16:40:30", true), await asleep(interval, "08:20", "16:40", "16:41", false)];
      expect([interval, ...new Set(lost.seen.map((s) => s.last)), had.seen[had.seen.length - 1].last]).toEqual([interval, `12-25 ${last[interval]}`, `12-28 ${last[interval]}`]);
    }
    // (nor on one whose bars are read in time, where nothing else was traded that day: its own comes with the next read)
    thin = [at("15:30")];
    let newest = "";
    await play("15min", "15:44", "15:45:30", USUAL, (cs) => void (newest = cs[cs.length - 1].datetime));
    expect(newest).toBe(stamp(at("15:15", PREV)));
    // (the hour's does begin with it: the answer has that one an hour after its end)
    await play("1h", "15:44", "15:45:30", USUAL, (cs) => void (newest = cs[cs.length - 1].datetime));
    expect(newest).toBe(stamp(at("15:00")));
    // (and the day's own bar)
    await play("1day", "15:44", "15:45:30", USUAL, (cs) => void (newest = cs[cs.length - 1].datetime));
    expect(newest.slice(0, 10)).toBe(DAY);
    thin = null;
    // (into the day's last one it does go)
    const { seen } = await asleep("15min", "15:34", "16:40", "16:40:30", true);
    expect([seen[0].last, seen[seen.length - 1]]).toMatchObject(["12-28 15:15", { last: "12-28 15:15", close: price(at("15:30")) }]);
    expect(seen[0].close).not.toBe(price(at("15:30")));
  });

  it("from nine to the day's first price the one before moves no bar: on the morning of a share split it is of another size", async () => {
    for (const interval of ["1week", "1month", "1day", "1h", "15min"]) {
      const [closes, last] = [new Set<number>(), price(at("15:30", PREV))];
      await play(interval, "08:59", "09:14:30", { ...USUAL, quoted: 2 }, (cs) => void closes.add(cs[cs.length - 1].close));
      expect([interval, ...closes]).toEqual([interval, last]);
    }
  });

  it("the day's first bar stands while Yahoo has no row of it for its first eight minutes, and is asked for each minute", async () => {
    for (const [interval, over] of [["15min", { "09:00:00": "09:31:05" }], ["1h", {}]] as const) {
      const r = await watch(interval, "09:10", "09:35", { late: 905, rowAfter: 8 });
      expect([interval, ...r.wrong]).toEqual([interval]);
      expect(r.over).toEqual(over);
      // (till the row is there; then not till the bar is over)
      expect(r.reads.filter((t) => t > "09:15" && t < "09:31")).toEqual(["09:15:34", ...[16, 17, 18, 19, 20, 21, 22, 23, 24].map((m) => `09:${m}:04`)]);
    }
  });

  it("a share's first day of trading: a chart from its first price on, though no other bar is there", async () => {
    for (const interval of ["15min", "1h"]) {
      const r = await watch(interval, "09:16", "09:35", { late: 905, rowAfter: 8, first: true });
      // (what the bar opened at Yahoo does not say till it has the bar's row: that is the last price meanwhile)
      expect([interval, ...r.wrong]).toEqual([interval, "09:00:00 has another open (480s)"]);
    }
    // (opened before that price, with the closing price of the day before alone: asked for no oftener than on another day)
    const reads = await play("1h", "09:14", "09:40", { ...USUAL, late: 905, rowAfter: 8, first: true }, () => {});
    expect(reads.filter((t) => t > "09:25")).toEqual([]);
  });

  it("... and on any other day the bars there are stay, where Yahoo answers with its last price alone, and are asked for again in a minute", async () => {
    let fewest = Infinity;
    const reads = await play("1h", "10:12", "10:19", { ...USUAL, cut: ["10:15:50", "10:18"] }, (cs) => void (fewest = Math.min(fewest, cs.length)));
    expect([fewest, reads.length]).toEqual([121, 4]);
  });

  it("New York's opening bell: till the day's first price the one before moves no bar, and begins none at the last close", async () => {
    for (const interval of ["5min", "30min", "1h", "1day", "1week"]) {
      const seen = new Set<string>();
      let before = "";
      await play(interval, "23:29:30", "23:30:35", { ...USUAL, late: 40, later: 870 * MIN, quoted: 2 }, (cs, judged) => {
        const now = `${cs.length} bars, ${judged} judged, the last ${JSON.stringify(cs[cs.length - 1])}`;
        if (Date.now() < at("23:30")) before = now;
        else seen.add(now);
      }, "AAPL");
      expect([interval, ...seen]).toEqual([interval, before]);
      // and then that one does
      let last: NumericCandle | null = null;
      await play(interval, "23:29:30", "23:31", { ...USUAL, late: 40, later: 870 * MIN }, (cs) => void (last = cs[cs.length - 1]), "AAPL");
      if (interval !== "1day" && interval !== "1week") expect([interval, last!.datetime]).toEqual([interval, stamp(at("23:30"))]);
    }
  });

  it("nor does the closing price of a New York share begin one, once its market is shut", async () => {
    // (its day an hour after Tokyo's here: 10:00 to 16:30)
    for (const interval of ["5min", "30min"]) {
      const newest = new Set<string>();
      await play(interval, "16:29", "16:33", { ...USUAL, late: 2, later: 60 * MIN }, (cs) => void newest.add(cs[cs.length - 1].datetime), "AAPL");
      expect([interval, ...newest]).toEqual([interval, stamp(at(interval === "5min" ? "16:20" : "16:00"))]);
    }
  });

  it("into the lunch break the last quarter of an hour before it still comes", async () => {
    const noon = await watch("30min", "11:28", "12:02");
    expect(noon.wrong).toEqual([]);
    expect(noon.over).toMatchObject({ "11:00:00": "11:46:05" });
  });

  it("Yahoo's prices later than ever, as at 11:31 on 2026-12-29: no bar is judged before its last one, and it is asked for each minute", async () => {
    // (even that of 11:30, due at 11:45, a minute late)
    const r = await watch("15min", "11:20", "11:50", { ...USUAL, held: ["11:26", "11:46:02"] });
    expect(r.wrong).toEqual([]);
    expect(r.over).toMatchObject({ "11:00:00": "11:46:05", "11:15:00": "11:46:05" });
    expect(r.reads.filter((t) => t > "11:30" && t < "11:47")).toEqual(Array.from({ length: 16 }, (_, i) => `11:${31 + i}:04`));
    const close = await watch("15min", "15:20", "15:52", { ...USUAL, held: ["15:28", "15:36:02"] });
    expect(close.wrong).toEqual([]);
    expect(close.over).toMatchObject({ "15:00:00": "15:36:05", "15:15:00": "15:46:05" });
  });

  it("after the close too, and the closing price is the last bar's", async () => {
    const close = await watch("15min", "15:12", "15:52");
    expect(close.wrong).toEqual([]);
    expect(close.over).toMatchObject({ "14:45:00": "15:16:05", "15:00:00": "15:31:05", "15:15:00": "15:46:05" });
    // the last one with trades of its own ends at 15:25: it waits for the closing price too
    const five = await watch("5min", "15:38", "15:48");
    expect(five.wrong).toEqual([]);
    expect(five.over).toMatchObject({ "15:15:00": "15:38:05", "15:20:00": "15:46:05" });
  });

  it("a share seldom traded: each bar at its own time and at the prices made in it, whether Yahoo has its row yet or not", async () => {
    thin = ["09:00:20", "09:05", "09:12:30", "09:17:20", "09:45:10", "10:20", "10:31"].map((h) => at(h));
    const r = await watch("15min", "09:14", "10:50");
    expect(r.wrong).toEqual([]);
    // (a later price's row; that of 9:45 thirty-five minutes after its end, before the next price is in)
    expect(r.over).toEqual({ "09:00:00": "09:33:05", "09:15:00": "10:01:05", "09:45:00": "10:35:05", "10:15:00": "10:47:05" });
    // where no row comes for a price till the next one: that next one, or an hour
    const lazy = await watch("15min", "09:14", "10:50", { ...USUAL, lazy: true });
    expect(lazy.wrong).toEqual([]);
    expect(lazy.over).toEqual({ "09:00:00": "09:33:05", "09:15:00": "10:01:05", "09:45:00": "10:36:05", "10:15:00": "10:47:05" });
    // the quarter of an hour before the lunch break begins before a price of it is in
    thin = ["09:00:20", "11:14:40", "11:22:10", "11:29:30"].map((h) => at(h));
    const noon = await watch("15min", "11:28", "12:07");
    expect(noon.wrong).toEqual([]);
    expect(noon.over).toMatchObject({ "11:00:00": "11:38:05", "11:15:00": "12:05:05" });
  });

  it("nothing traded from 15:00 on but at the close: the 14:00 bar waits for that price, its own, and is judged once", async () => {
    thin = ["09:00:20", "13:20", "13:41", "14:20", "14:50:10", "15:30"].map((h) => at(h));
    const hour = await watch("1h", "14:58", "15:52");
    expect(hour.wrong).toEqual([]);
    expect(hour.over).toMatchObject({ "13:00:00": "14:58:05", "14:00:00": "15:46:05" });
  });

  it("the last trade before the close not there till the closing price is, just after the bar's thirty-five minutes are up", async () => {
    thin = ["09:00:20", "14:20", "15:05:05", "15:07", "15:09:40", "15:30"].map((h) => at(h));
    const five = await watch("5min", "15:19", "15:52", { ...USUAL, held: ["15:24", "15:45:06"] });
    expect(five.wrong).toEqual([]);
    expect(five.over).toEqual({ "09:00:00": "15:19:05", "14:20:00": "15:19:05", "15:05:00": "15:46:05" });
  });

  it("1day, without the 25-day-average method: the day opens at its first price", async () => {
    const r = await watch("1day", "08:58", "09:25");
    expect(r.wrong).toEqual([]);
    const close = await watch("1day", "15:25", "15:50");
    expect(close.wrong).toEqual([]);
  });

  it("1week and 1month: a Monday's prices go into the new week's bar and into the month's, and no bar is of the day alone", async () => {
    for (const [interval, name, before] of [["1week", DAY, []], ["1month", "2026-12-01", OLD.filter((d) => d >= "2026-12-01")]] as const) {
      const wrong = new Set<string>();
      const days = before.map((d) => dayOf(d)!);
      await play(interval, "08:58", "09:25", USUAL, (cs, _, upTo) => {
        const c = cs[cs.length - 1];
        const now = (ago: number) => [...days, dayOf(DAY, upTo - ago)].filter((b) => b !== null);
        // till its first price has come, the newest is the week before's
        const [is, was] = [now(0), now(10_000)];
        if (is.length === 0 || (was.length === 0 && c.datetime.slice(0, 10) !== name)) return void (c.datetime.slice(0, 10) !== "2026-12-21" && wrong.add(`${c.datetime} before the week's first price`));
        if (c.datetime.slice(0, 10) !== name) wrong.add(`${c.datetime} is the newest`);
        if (c.open !== is[0].open) wrong.add("another open");
        if (!AGO.some((ago) => c.close === now(ago).at(-1)?.close)) wrong.add("another price than the last that came");
        if (days.some((d) => c.high < d.high || c.low > d.low)) wrong.add("not all its days");
      });
      expect([interval, ...wrong]).toEqual([interval]);
    }
  });
}, 180_000);
