// 2026-12-25: the owner's 25-day-average method (a picture: buy 20% under the 25-day mean, sell back at it) on a Tokyo
// share's daily chart, the owner's yes to 「買いの線・買いと売りの印・過去の合図の一覧」. The rule itself, on made-up
// prices only: cases worked by hand, a second way of counting written apart from it, no look at later days, when Tokyo's
// day is over, what the function answers, and what the browser works out of it at the price now. (Trade for trade against
// research/ma25dev.py: outside these tests, docs §8.172. The chart and the panel: dev25-chart.test.tsx.)
import { describe, it, expect, vi, afterEach } from "vitest";
import {
  dayBars, dev25Draw, dev25Late, dev25Marks, dev25Now, dev25Read, dev25Results, dev25Says, dev25Totals, dev25Walk, gapOf, isDev25Chart, normalizeDev25, signed, tokyoDayOver,
  tokyoJudgeAt, underOf, yen, yenLine, yenMean, type Dev25Day, type Dev25Read,
} from "../lib/dev25";
import { newestWhole, yahooDays } from "../../supabase/functions/live-chart/days";
import { answer, candles, dayName, dice, flat, made, walk, type Spec } from "./dev25-days";

const at = (day: string, h: string) => Date.parse(`${day}T${h}:00+09:00`);

// The same rule counted another way: from each signal the way out is looked for ahead, instead of day by day
interface Row { b: string; s: string | null; paid: number; price: number; low: number }
const meanTo = (d: Dev25Day[], t: number) => d.slice(t - 24, t + 1).reduce((s, x) => s + x.close, 0) / 25;
const ahead = (d: Dev25Day[]): Row[] => {
  const e = 2e-7;
  const mean = d.map((_, t) => (t < 24 ? NaN : meanTo(d, t)));
  const under = (t: number) => d[t].close <= 0.8 * mean[t] * (1 + e);
  const rows: Row[] = [];
  let t = 25;
  while (t < d.length) {
    if (under(t - 1) || !under(t) || t + 1 >= d.length) {
      t++;
      continue;
    }
    const b = t + 1;
    const paid = d[b].open;
    const least = paid * (1 - e);
    let s = -1;
    for (let u = b; u + 1 < d.length && s < 0; u++) if (d[u].close >= mean[u] * (1 - e) && d[u].close >= least && d[u + 1].open >= least) s = u + 1;
    const price = s < 0 ? d[d.length - 1].close : d[s].open;
    const lows = d.slice(b, s < 0 ? d.length : s).map((x) => x.low);
    rows.push({ b: d[b].day, s: s < 0 ? null : d[s].day, paid, price, low: Math.min(paid, price, ...lows) });
    // the day sold may give the next signal, at its close
    t = s < 0 ? d.length : s;
  }
  return rows;
};

describe("the 25-day-average method, by hand (supabase/functions/_shared/dev25.ts)", () => {
  it("buys at the open after a close 20% under the mean, and sells at the open after a close back at it", () => {
    // 30 days at 100, then 75: the mean is (24×100+75)/25 = 99, 20% under it 79.2 → a signal; bought at the next open
    const days = made([...flat(30), 75, { o: 74, c: 76, l: 70 }, 80, 90, 98.5, { o: 98, c: 99, l: 60 }, 99]);
    const w = dev25Walk(days);
    expect(w.trades).toHaveLength(1);
    const [t] = w.trades;
    expect(t.signal).toEqual({ day: dayName(30), close: 75, mean: 99 });
    expect(t).toMatchObject({ bought: dayName(31), paid: 74, back: null, passed: [], refused: [], odd: null, thin: false });
    // the closes 80, 90 stay under the mean (97.24, 96.84); 98.5 is over it (96.78) → sold at the next open, 98
    expect(t.sale).toEqual({ day: dayName(34), close: 98.5, mean: meanTo(days, 34) });
    expect(t).toMatchObject({ sold: dayName(35), price: 98, days: 4 });
    // the lowest on the way is 70; the low of the day it was sold (60) came after the sale and does not count
    expect(t.low).toBe(70);
    expect(w.order).toBeNull();
  });

  it("a close exactly 20% under its own mean is a signal, a hair over it is none", () => {
    // 24 closes summing to 3,025: with a close of 100 the mean is (3,025+100)/25 = 125, and 0.8 × 125 = 100
    const before = [...flat(28, 126), 127];
    expect(dev25Walk(made([...before, 100])).order).toMatchObject({ side: "buy", signal: { day: dayName(29), close: 100, mean: 125 } });
    expect(dev25Walk(made([...before, 100.01])).order).toBeNull();
  });

  it("a close that is its mean, or its line, to the last tick is at it, and the least step off it is not: Yahoo's single precision decides nothing", () => {
    const rnd = dice(7);
    const yahoo = (tenths: number) => Math.fround(tenths / 10);
    // whole tenths of a yen around their mean, with the sum given
    const some = (n: number, sum: number): number[] => {
      const v = Array.from({ length: n }, (_, i) => Math.floor(sum / n) + (i < sum % n ? 1 : 0));
      for (let i = 0; i + 1 < n; i += 2) {
        const by = Math.floor(rnd() * v[i] * 0.005);
        v[i] += by;
        v[i + 1] -= by;
      }
      return v;
    };
    // the function on the judged day, and the sentence while that day still trades, at the ticker's price
    const said = (tenths: Spec[], last: number) => {
      const days = made([...tenths, yahoo(last)]);
      const open = answer(days, "11:00", "10:45");
      return [dev25Walk(days).order?.side ?? null, dev25Says(open, dev25Now(open, candles([...days.slice(0, -1), { day: days[days.length - 1].day, close: last / 10 }])))];
    };
    for (let k = 40; k < 2500; k += 11) {
      // the line: 24 closes with the sum 121 k, then 4 k: 125 x 4 k = 4 x (121 k + 4 k). One tick less among the 24, and
      // the line is 4/125 of a tick lower
      const fall = (less: number) => said([6 * k, ...some(24, 121 * k - less)].map(yahoo), 4 * k);
      expect(fall(0)).toEqual(["buy", ["maybeBuy"]]);
      expect(fall(1)).toEqual([null, ["none", "today"]]);
      // the mean: bought 2 under a close c, held for 23 closes with the sum 23 c; the day of the signal closed at c too.
      // One tick more among them, and the mean is 1/25 of a tick higher
      const c = 3 * k;
      const back = (more: number) => said([...some(30, 120 * k).map(yahoo), yahoo(c), { o: yahoo(c - 2), c: yahoo(c) }, ...some(22, 22 * c + more).map(yahoo)], c);
      expect(back(0)).toEqual(["sell", ["held", "maybeSell"]]);
      expect(back(1)).toEqual([null, ["held", "heldGain", "today"]]);
    }
  });

  it("the first day that can be a signal is the 26th (the day before needs its own mean)", () => {
    expect(dev25Walk(made([...flat(25, 1000), 790])).order).toMatchObject({ side: "buy", signal: { day: dayName(25) } });
    // the 25th close is far under already: no signal, nor on the 26th, which was not over its line the day before
    const w = dev25Walk(made([...flat(24, 1000), 790, 780]));
    expect(w).toMatchObject({ order: null, trades: [], armed: false });
    expect(dev25Walk(made(flat(24)))).toMatchObject({ order: null, trades: [], armed: false });
  });

  it("only the first close under the line is a signal, and a new one needs a close over it between", () => {
    const w = dev25Walk(made([...flat(30), 75, 74, 73]));
    expect(w.trades.map((t) => t.signal.day)).toEqual([dayName(30)]);
    expect(w.trades[0].passed).toEqual([]);
    expect(w.armed).toBe(false);
  });

  it("back at the mean under the price paid is not sold (「まだ損」): it is held until the price paid is there too", () => {
    // bought at 950; the price stays at 700 until the mean has come down to it: back at the mean, 26% under the price paid
    const days = made([...flat(30, 1000), 790, { o: 950, c: 700 }, ...flat(24, 700), { c: 760 }]);
    const [t] = dev25Walk(days).trades;
    expect(t).toMatchObject({ paid: 950, sold: null, price: null, sale: null, low: 700, days: 25 });
    expect(t.back).toEqual({ day: dayName(55), close: 700, mean: 700 });
    // sold once a close is at the price paid as well, at the next open: exactly the price paid is no loss
    const on = dev25Walk(made([...flat(30, 1000), 790, { o: 950, c: 700 }, ...flat(24, 700), 760, 949.9, 950, { o: 950, c: 900 }])).trades[0];
    expect(on.back!.day).toBe(dayName(55));
    expect(on).toMatchObject({ sale: { day: dayName(58), close: 950 }, sold: dayName(59), price: 950 });
  });

  it("a sale whose next open is under the price paid is not done; the next close at both sells again", () => {
    // bought at 770, the close of its first day (1,005) is over the mean: a sale is due; the next open is 765
    const w = dev25Walk(made([...flat(30, 1000), 790, { o: 770, c: 1005, h: 1010, l: 760 }, { o: 765, c: 1008, h: 1010, l: 750 }, { o: 770, c: 790, h: 800, l: 700 }]));
    const [t] = w.trades;
    expect(t.refused).toEqual([{ signal: { day: dayName(31), close: 1005, mean: expect.any(Number) }, day: dayName(32), open: 765 }]);
    expect(t).toMatchObject({ sale: { day: dayName(32), close: 1008 }, sold: dayName(33), price: 770, days: 2, low: 750 });
  });

  it("a signal while a position is held buys nothing and is kept with it as passed over", () => {
    const w = dev25Walk(made([...flat(30, 1000), 790, { o: 950, c: 950 }, ...flat(24, 900), { o: 800, c: 650, l: 600 }]));
    expect(w.trades).toHaveLength(1);
    expect(w.trades[0].passed).toEqual([{ day: dayName(56), close: 650, mean: expect.any(Number) }]);
    expect(w).toMatchObject({ order: null });
    expect(w.trades[0].low).toBe(600);
  });

  it("sold at the open, and a new signal at the same day's close", () => {
    const w = dev25Walk(made([...flat(30, 1000), 790, { o: 770, c: 1005 }, { o: 1000, c: 730, l: 700 }]));
    expect(w.trades).toHaveLength(1);
    expect(w.trades[0]).toMatchObject({ sold: dayName(32), price: 1000 });
    expect(w.order).toMatchObject({ side: "buy", signal: { day: dayName(32), close: 730 } });
  });

  it("a trade that touches a jump of the kind an unadjusted split leaves is marked with its day", () => {
    const split = dev25Walk(made([...flat(30), 50, { o: 50, c: 50 }, 50]));
    expect(split.trades[0].odd).toBe(dayName(30));
    expect(dev25Walk(made([...flat(30), 75, 76, 77])).trades[0].odd).toBeNull();
    // a jump up to 1.9 times (no signal in itself) 25 days before the buy counts, one day earlier it does not
    const buyAt = (gap: number) => dev25Walk(made([...flat(40, 100), ...flat(gap, 190), 130, { o: 130, c: 131 }])).trades[0];
    expect(buyAt(24)).toMatchObject({ bought: dayName(65), odd: dayName(40) });
    expect(buyAt(25).odd).toBeNull();
  });

  it("a buy on a day without volume, or at one price over the close before all day, may not have been possible", () => {
    const at = (day: Partial<Dev25Day>) => {
      const d = made([...flat(30), 75, { o: 76, c: 76 }, 77]);
      Object.assign(d[31], day);
      return dev25Walk(d).trades[0].thin;
    };
    expect(at({ high: 77 })).toBe(false);
    expect(at({ high: 77, volume: 0 })).toBe(true);
    expect(at({ high: 77, volume: null })).toBe(false); // not known is not said
    expect(at({})).toBe(true); // 76 all day after a close of 75
    expect(at({ open: 74, high: 74, low: 74, close: 74 })).toBe(false); // under it: someone sold
  });
});

describe("the rule against another way of counting it, and against itself with the later days cut off", () => {
  const seeds = Array.from({ length: 60 }, (_, i) => i + 1);

  it("gives the trades of the count that looks ahead from each signal, on 60 made-up shares", () => {
    let trades = 0;
    let held = 0;
    for (const seed of seeds) {
      const days = walk(seed, 700);
      const mine = dev25Walk(days).trades.map((t) => ({ b: t.bought, s: t.sold, paid: t.paid, price: t.price ?? days[days.length - 1].close, low: t.low }));
      expect(mine).toEqual(ahead(days));
      trades += mine.length;
      held += mine.filter((t) => t.s === null).length;
    }
    // the walks do have signals, sales and positions still held
    expect(trades).toBeGreaterThan(100);
    expect(held).toBeGreaterThan(10);
  });

  it("no sale is at a loss, and every one is after a close at the mean and at the price paid", () => {
    for (const seed of seeds) {
      const days = walk(seed, 700);
      const at = new Map(days.map((d, i) => [d.day, i]));
      for (const t of dev25Walk(days).trades) {
        const b = at.get(t.signal.day)!;
        expect(t.signal.mean).toBeCloseTo(meanTo(days, b), 9);
        if (t.sold === null) continue;
        expect(t.price!).toBeGreaterThanOrEqual(t.paid * (1 - 2e-7));
        const s = at.get(t.sale!.day)!;
        expect(days[s].close).toBeGreaterThanOrEqual(meanTo(days, s) * (1 - 2e-7));
        expect(at.get(t.sold)).toBe(s + 1);
      }
    }
  });

  it("does not look at a later day: what was said on each day stays as it was said", () => {
    for (const seed of seeds.slice(0, 12)) {
      const days = walk(seed, 400);
      const whole = dev25Walk(days);
      for (let n = 26; n < days.length; n += 1) {
        const then = dev25Walk(days.slice(0, n));
        const last = days[n - 1].day;
        // the trades sold by then, unchanged to the last digit
        expect(then.trades.filter((t) => t.sold !== null)).toEqual(whole.trades.filter((t) => t.sold !== null && t.sold <= last));
        // a position held then is the same one later, with what was already known of it, and a buy due then is bought at the next open
        const open = then.trades.find((t) => t.sold === null);
        if (open) {
          const later = whole.trades.find((t) => t.bought === open.bought)!;
          expect(later).toMatchObject({ signal: open.signal, paid: open.paid, ...(open.back ? { back: open.back } : {}) });
          expect(later.passed.slice(0, open.passed.length)).toEqual(open.passed);
        }
        if (then.order?.side === "buy") expect(whole.trades.find((t) => t.bought === days[n].day)).toMatchObject({ signal: then.order.signal, paid: days[n].open });
      }
    }
  });
});

describe("the day still trading, and when Tokyo's day is over", () => {
  it("the newest day's close is not judged until it is over; its open and its low count", () => {
    const upTo = made([...flat(30), 75, { o: 74, c: 60, l: 55 }]);
    // day 31 trades: bought at its open, its low so far is the lowest, nothing is judged on its close
    expect(dev25Walk(upTo, 31).trades).toMatchObject([{ bought: dayName(31), paid: 74, low: 55, days: 0, sold: null }]);
    // a close under the line on the day still trading is no signal yet
    expect(dev25Walk(made([...flat(30), 75]), 30)).toMatchObject({ trades: [], order: null, armed: true });
    // a sale ordered the day before is done at its open
    const sale = made([...flat(30), 75, { o: 74, c: 99.5 }, { o: 98, c: 60 }]);
    expect(dev25Walk(sale, 32).trades[0]).toMatchObject({ sold: dayName(32), price: 98 });
  });

  const day = "2026-12-25";
  const jst = (h: string, d = day) => Date.parse(`${d}T${h}:00+09:00`);
  it("over: Yahoo's last price is from 15:30 or later and the row closes at it; or the read is from 16:30 or later", () => {
    const at = (read: string, priced: string | null, price: number | null = 100, close = 100) =>
      tokyoDayOver(day, close, jst(read), { price, at: priced === null ? null : jst(priced) });
    expect(at("15:29", "15:29")).toEqual({ over: false, sure: false });
    // 15:45: Yahoo comes some 15 minutes late — its last price is still from before the close
    expect(at("15:45", "15:24").over).toBe(false);
    expect(at("15:45", "15:30")).toEqual({ over: true, sure: true });
    // the price is the closing one, the row not yet: not over
    expect(at("15:46", "15:30", 101).over).toBe(false);
    expect(at("15:46", "15:30", 100.0004).over).toBe(true); // Yahoo's own rounding
    expect(at("15:46", "15:30", null).over).toBe(true);
    // a share without a trade at the close, and one whose time Yahoo does not say: by the clock, and said so
    expect(at("16:29", "15:12").over).toBe(false);
    expect(at("16:30", "15:12")).toEqual({ over: true, sure: false });
    expect(at("16:29", null).over).toBe(false);
    expect(at("16:30", null)).toEqual({ over: true, sure: false });
    // the next day it is over whatever the time says
    expect(tokyoDayOver(day, 100, jst("08:00", "2026-12-26"), { price: null, at: null })).toEqual({ over: true, sure: true });
  });

  it("asks again at 15:46, then every five minutes, at 16:30 at the latest", () => {
    expect(tokyoJudgeAt(day, jst("10:00"))).toBe(jst("15:46"));
    expect(tokyoJudgeAt(day, jst("15:44"))).toBe(jst("15:49"));
    expect(tokyoJudgeAt(day, jst("15:50"))).toBe(jst("15:55"));
    expect(tokyoJudgeAt(day, jst("16:28"))).toBe(jst("16:30"));
  });
});

describe("what the function answers with the bars (dev25Read)", () => {
  it("while the day trades: nothing on its close, and when to ask again; after the close: the signal", () => {
    const days = made([...flat(30), 75]);
    const during = answer(days, "14:00", "13:45");
    expect(during).toMatchObject({ to: dayName(29), today: dayName(30), days: 30, order: null, armed: true, trades: [], sure: true, price: 75 });
    expect(during.ask_at).toBe(new Date(Date.parse(`${dayName(30)}T15:46:00+09:00`)).toISOString());
    expect(during.next).toEqual({ sum: 2400, last: 100, odd: null });
    // the day still trading has no mean yet: it is the browser's, at the price now
    expect(during.means[during.means.length - 1]).toEqual({ day: dayName(29), mean: 100 });
    const after = answer(days, "15:47", "15:30");
    expect(after).toMatchObject({ to: dayName(30), today: null, ask_at: null, armed: false, order: { side: "buy", signal: { day: dayName(30), close: 75, mean: 99 }, move: -0.25 }, order_odd: null });
    expect(after.next).toEqual({ sum: 2375, last: 75, odd: null });
    // judged by the clock on the day itself: said so
    expect(answer(days, "16:30", "14:10")).toMatchObject({ to: dayName(30), sure: false });
  });

  it("the means of the days the chart draws, and no others; none where a jump is among the 25 closes", () => {
    const days = made([...flat(30), 75, { o: 74, c: 76 }, 80, 90]);
    const r = answer(days, "20:00", "15:30", { chart: 8 });
    expect(r.means.map((m) => m.day)).toEqual(days.slice(-8).map((d) => d.day));
    r.means.forEach((m, k) => expect(m.mean).toBeCloseTo(meanTo(days, days.length - 8 + k), 9));
    // the first 24 days have none
    expect(answer(days).means.filter((m) => m.mean === null).map((m) => m.day)).toEqual(days.slice(0, 24).map((d) => d.day));
    // halved on day 30: none from there until the 25 closes are all of after
    const split = made([...flat(30, 1000), ...flat(30, 500)]);
    const holes = answer(split).means.map((m, i) => (m.mean === null ? i : -1)).filter((i) => i >= 24);
    expect([holes[0], holes[holes.length - 1]]).toEqual([30, 53]);
    const then = answer(split.slice(0, 32));
    expect(then.order_odd).toBeNull(); // bought at the open of day 31 already
    expect(then.trades[0].odd).toBe(dayName(30));
    expect(then.next!.odd).toBe(dayName(30));
    expect(answer(split.slice(0, 31))).toMatchObject({ order: { side: "buy", move: -0.5 }, order_odd: dayName(30) });
  });

  it("a row of today before today's first price is no day: it carries out no order", () => {
    const days = made([...flat(30), 75, 75]);
    const [d30, d31] = [days[30].day, days[31].day];
    // 09:05: Yahoo's last price is of the day before; the row of today is not a day yet
    expect(answer(days, "09:05", "15:30", { pricedOn: d30 })).toMatchObject({ to: d30, today: null, order: { side: "buy" }, trades: [], price: 75 });
    const open = answer(days, "09:20", "09:03");
    expect(open.trades).toHaveLength(1);
    expect(open).toMatchObject({ to: d30, today: d31, order: null });
    // Yahoo has a price of a day it gave no row of: that day is named
    expect(answer(days.slice(0, 31), "09:20", "09:03", { on: d31, pricedOn: d31 })).toMatchObject({
      to: d30, missing: d31, order: { side: "buy" }, ask_at: new Date(Date.parse(`${d31}T09:25:00+09:00`)).toISOString(),
    });
    // ... and asked for every five minutes until an hour after its close, not all night
    expect(answer(days.slice(0, 31), "16:29", "15:30", { on: d31, pricedOn: d31 }).ask_at).toBe(new Date(Date.parse(`${d31}T16:34:00+09:00`)).toISOString());
    for (const h of ["16:30", "23:00"]) expect(answer(days.slice(0, 31), h, "15:30", { on: d31, pricedOn: d31 })).toMatchObject({ missing: d31, ask_at: null });
  });

  it("without a time of Yahoo's last price, a row nothing was traded on yet is no day either, nor one of a day to come", () => {
    const days = made([...flat(30), 75, 75]);
    const [d30, d31] = [days[30].day, days[31].day];
    const rows = (volume: number | null) => days.map((d) => (d.day === d31 ? { ...d, volume } : d));
    for (const v of [0, null]) expect(answer(rows(v), "09:05", null)).toMatchObject({ to: d30, today: null, order: { side: "buy" }, trades: [] });
    expect(answer(rows(300), "09:20", null)).toMatchObject({ to: d30, today: d31, trades: [{ bought: d31 }] });
    expect(answer(days, "20:00", null, { on: d30 })).toMatchObject({ to: d30, today: null, order: { side: "buy" }, trades: [] });
  });

  it("the day before the newest one, with an open and no close, is waited for: nothing after it is judged, and it is named", () => {
    // the 31st day gives the buy signal; Yahoo's row of it has no close yet when the 32nd trades (nor after its close)
    const days = made([...flat(30), 75, { o: 78, c: 74 }, 73]);
    const [d29, d30, d31] = [dayName(29), dayName(30), dayName(31)];
    const rows = (without: string[], n = 32) => days.slice(0, n).map((d) => (without.includes(d.day) ? { ...d, close: null } : d));
    const read = (r: ReturnType<typeof rows>, h: string, on = d31, pricedAt = h) => dev25Read(r, at(on, h), { price: 74, at: at(on, pricedAt) }, false, 121)!;
    for (const [h, p] of [["09:20", "09:05"], ["11:00", "10:45"], ["15:50", "15:30"], ["20:00", "15:30"]]) {
      expect(read(rows([d30]), h, d31, p)).toMatchObject({ to: d29, days: 30, missing: d30, today: null, order: null, trades: [], price: 100, priced_at: null, ask_at: null });
    }
    // once it is there: its signal, bought at the open of the 32nd day
    expect(read(rows([]), "11:00", d31, "10:45")).toMatchObject({ to: d30, missing: null, today: d31, trades: [{ signal: { day: d30 }, bought: d31, paid: 78 }] });
    // of two such days, the first
    expect(read(rows([d30, d31], 33), "10:00", dayName(32), "09:45")).toMatchObject({ to: d29, missing: d30 });
    // an older one is no day, as in the study: a row that never gets its close must not stop the count
    expect(read(rows([d30], 33), "10:00", dayName(32), "09:45")).toMatchObject({ to: d31, days: 31, missing: null, today: dayName(32) });
    expect(read(rows([d30], 33), "20:00", dayName(32), "15:30")).toMatchObject({ to: dayName(32), days: 32, missing: null });
    const old = made([...flat(60), 75]).map((d, i) => (i === 50 ? { ...d, close: null } : d));
    expect(dev25Read(old, at(dayName(60), "20:00"), { price: 75, at: at(dayName(60), "15:30") }, false, 121)).toMatchObject({ to: dayName(60), days: 60, missing: null, order: { side: "buy" } });
    // today's own row before today's first price has no close either, and is not waited for: the day before stands
    expect(dev25Read(rows([d31]), at(d31, "09:05"), { price: 75, at: at(d30, "15:30") }, false, 121)).toMatchObject({ to: d30, today: null, missing: null, order: { side: "buy" } });
  });

  it("the time of the price is said only of that price", () => {
    const days = made([...flat(30), 75]);
    const [d29, d30] = [dayName(29), dayName(30)];
    expect(answer(days, "20:00", "15:30")).toMatchObject({ price: 75, priced_at: new Date(at(d30, "15:30")).toISOString() });
    // the newest day's row is not there: the price is the close of the day before, not the one of 15:30 today
    expect(answer(days.slice(0, 30), "20:00", "15:30", { on: d30, pricedOn: d30 })).toMatchObject({ to: d29, missing: d30, price: 100, priced_at: null });
  });

  it("the newest day's two rows stay one when an empty row of the next day follows", () => {
    const [d0, d1] = made([100, { o: 70, l: 69, c: 76 }]);
    const live = { ...d1, open: 76, high: 76, low: 76, volume: 0 };
    const none = { day: dayName(2), open: null, high: null, low: null, close: null, volume: null };
    expect(dayBars([d0, d1, live, none])).toEqual(dayBars([d0, d1, live]));
    expect(dayBars([d0, d1, live])[1]).toMatchObject({ open: 70, low: 69, close: 76, volume: 1000 });
  });

  it("the ten years of the list start on a day that exists", () => {
    const row = (day: string): Dev25Day => ({ day, open: 100, high: 100, low: 100, close: 100, volume: 1 });
    expect(dev25Read([row("2028-02-29")], Date.parse("2028-02-29T20:00:00+09:00"), { price: null, at: null }, false, 121)!.list_from).toBe("2018-03-01");
    expect(dev25Read([row("2026-12-25")], Date.parse("2026-12-25T20:00:00+09:00"), { price: null, at: null }, false, 121)!.list_from).toBe("2016-12-25");
  });

  it("a day gone by on which nothing was traded is a day like the others, though Yahoo's last price is of the day before it", () => {
    const days = made([...flat(30), 75, 75]);
    const [d30, d31, d32] = [dayName(30), dayName(31), dayName(32)];
    expect(answer(days, "10:00", "15:30", { pricedOn: d30 })).toMatchObject({ to: d30, trades: [] });
    expect(answer(days, "02:00", "15:30", { on: d32, pricedOn: d30 })).toMatchObject({ to: d31, sure: true, missing: null, trades: [{ bought: d31, days: 0 }] });
  });

  it("the days as the study read them: a row without four prices is none, the high and the low hold the rest", () => {
    const d = made(flat(3)).map((x) => ({ ...x }));
    const hole = { day: dayName(3), open: null, high: 1, low: 1, close: 1, volume: 0 };
    const zero = { day: dayName(4), open: 0, high: 101, low: 99, close: 100, volume: 5 };
    const odd = { day: dayName(5), open: 100, high: 99, low: 101, close: 98, volume: 5 };
    const again = { ...d[1], close: 90, low: 90 };
    const later = { day: dayName(6), open: 100, high: 110, low: 95, close: 105, volume: 9 };
    const live = { day: dayName(6), open: 106, high: 106, low: 106, close: 106, volume: 0 };
    expect(dayBars([...d, again, hole, zero, odd, later, live])).toEqual([
      d[0],
      again, // of an older day the later row stands
      d[2],
      { ...odd, high: 101, low: 98 },
      // of the newest day the two are one: its open, its extremes, the last price, the volume
      { day: dayName(6), open: 100, high: 110, low: 95, close: 106, volume: 9 },
    ]);
    expect(dev25Read([], 0, { price: null, at: null }, false, 121)).toBeNull();
  });

  it("counts from the first day and lists what was held in the last ten years: nothing still held is left out", () => {
    // 2,800 weekdays (about 10.7 years): bought in the first months and never back at the price paid, though later
    // signals came; sold ones of before the ten years are not listed
    const early = [...flat(30, 1000), 700, { o: 720, c: 1000 }, 1000];
    const stuck = [...flat(40, 1000), 790, { o: 800, c: 780 }, ...flat(2700, 500)];
    const r = answer(made([...early, ...stuck]));
    expect(r.trades).toHaveLength(1);
    expect(r.trades[0]).toMatchObject({ paid: 800, sold: null });
    expect(r.trades[0].signal.day < r.list_from).toBe(true);
    expect(r.list_from).toBe(`${Number(r.to!.slice(0, 4)) - 10}${r.to!.slice(4)}`);
    expect(answer(made([...early, ...flat(2700, 1000)])).trades).toEqual([]);
    expect(answer(made([...early, ...flat(40, 1000)])).trades).toHaveLength(1);
  });

  it("from one day to the next the list only grows at its end or loses what is ten years old", () => {
    const all = walk(7, 3400);
    let before: Dev25Read | null = null;
    for (let n = 2900; n < 3000; n++) {
      const r = answer(all.slice(0, n));
      const known = new Set(before?.trades.map((t) => t.bought));
      for (const t of r.trades) if (before && !known.has(t.bought)) expect(t.bought).toBe(all[n - 1].day);
      const now = new Set(r.trades.map((t) => t.bought));
      for (const t of before?.trades ?? []) if (!now.has(t.bought)) expect(t.sold! < r.list_from).toBe(true);
      before = r;
    }
  });
});

describe("what the browser works out of it, at the price the chart shows", () => {
  it("the line is 20% under the 25-day mean with the price now in it; under it exactly when a close there is a signal", () => {
    // at the mean itself: 100, the line 80, 20.0% to go — the owner's own sum
    const flatNow = dev25Now(answer(made(flat(30))), candles(made(flat(30))));
    expect(flatNow).toMatchObject({ mean: 100, line: 80, judged: true, under: false, odd: null });
    expect(gapOf(flatNow.gap!)).toBe("20.0");
    let under = 0;
    let over = 0;
    let due = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const all = walk(seed, 500);
      for (let n = 40; n < all.length; n += 7) {
        const days = all.slice(0, n);
        const d = all[n];
        const r = answer(days);
        const now = dev25Now(r, candles([...days, d]));
        if (r.order) {
          // (that day's open carries the order out: until the answer says so, the numbers are of the close that gave it)
          expect(now).toMatchObject({ day: days[n - 1].day, price: days[n - 1].close, judged: true, behind: true });
          due++;
          continue;
        }
        expect(now).toMatchObject({ day: d.day, price: d.close, judged: false });
        if (now.odd) continue;
        // the day trading at that price, against the same day judged at it
        const w = dev25Walk([...days, d]);
        expect(now.mean).toBeCloseTo(meanTo(all, n), 9);
        expect(now.under).toBe(!w.armed);
        if (now.under) under++;
        else over++;
        if (!now.under) expect(now.gap).toBeCloseTo((d.close - 0.8 * now.mean!) / d.close, 12);
        else expect(now.gap).toBeNull();
      }
    }
    expect(under).toBeGreaterThan(100);
    expect(over).toBeGreaterThan(1000);
    expect(due).toBeGreaterThan(20);
  });

  it("speaks of the chart's newest candle, and of its own newest price where that candle is of a day it cannot know", () => {
    const days = made([...flat(30), 95]);
    const r = answer(days, "14:00", "13:45"); // the last day still trades
    const at = (extra: { day: string; close: number }[]) => dev25Now(r, candles([...days.slice(0, 30), ...extra]));
    expect(at([{ day: dayName(30), close: 90 }])).toMatchObject({ day: dayName(30), price: 90, mean: (2400 + 90) / 25, judged: false, behind: false });
    // two days on: the close between is not known here, and what is said is not of now
    expect(at([{ day: dayName(30), close: 90 }, { day: dayName(31), close: 60 }])).toMatchObject({ day: dayName(30), price: 95, behind: true });
    const over = answer(days);
    expect(dev25Now(over, candles([...days, { day: dayName(31), close: 60 }]))).toMatchObject({ day: dayName(31), price: 60, judged: false, behind: false });
    expect(dev25Now(over, candles([...days, { day: dayName(31), close: 60 }, { day: dayName(32), close: 61 }]))).toMatchObject({ day: dayName(30), price: 95, judged: true, behind: true });
    // a price at half the close before: no line of it
    expect(dev25Now(over, candles([...days, { day: dayName(31), close: 40 }]))).toMatchObject({ mean: null, line: null, gap: null, odd: dayName(31) });
    expect(dev25Now(r, [])).toMatchObject({ day: dayName(30), price: 95 });
  });

  it("says nothing of a day after one the answer still waits for: a close between is not known, though the chart cannot tell", () => {
    // the 31st day has no close yet; the 32nd trades, and the chart draws it beside the 30th
    const days = made([...flat(30), 75, 76]);
    const rows = days.map((d, i) => (i === 30 ? { ...d, close: null } : d));
    const r = dev25Read(rows, at(dayName(31), "11:00"), { price: 76, at: at(dayName(31), "10:45") }, false, 121)!;
    expect(r).toMatchObject({ to: dayName(29), missing: dayName(30) });
    const cs = candles([...days.slice(0, 30), days[31]]);
    expect(dev25Now(r, cs)).toMatchObject({ day: dayName(29), price: 100, judged: true, mean: 100, behind: true });
    expect(dev25Says(r, dev25Now(r, cs))).toEqual(["none"]);
    expect(dev25Draw(r, cs).line.slice(-2)).toEqual([80, null]);
    // the missing day itself is spoken of at the ticker's price
    const m = answer(days.slice(0, 30), "10:00", "09:30", { on: dayName(30), pricedOn: dayName(30) });
    expect(dev25Now(m, candles([...days.slice(0, 30), days[30]]))).toMatchObject({ day: dayName(30), price: 75, judged: false, under: true });
  });

  it("the deepest loss of a trade still held keeps the lowest price the chart has seen since the answer", () => {
    const days = made([...flat(30, 1000), 790, { o: 800, c: 806, l: 790 }]);
    const r = answer(days, "10:15", "10:00");
    const at = (low: number, close: number) => dev25Results(r, dev25Now(r, candles([...days.slice(0, -1), { day: days[31].day, low, close }])))[0];
    // the answer's own low; the chart's lower one, though the price is back over the price paid; never a shallower one
    expect(at(795, 806).deepest).toBeCloseTo(790 / 800 - 1, 12);
    expect(at(776, 806).deepest).toBeCloseTo(776 / 800 - 1, 12);
    expect(at(776, 806).gain).toBeCloseTo(806 / 800 - 1, 12);
    // sold: what came after the sale is no part of it
    const sold = made([...flat(30, 1000), 790, { o: 770, c: 1005, l: 760 }, { o: 990, c: 980 }]);
    const s = answer(sold, "11:00", "10:45");
    const [x] = dev25Results(s, dev25Now(s, candles([...sold.slice(0, -1), { day: sold[32].day, low: 500, close: 980 }])));
    expect(x.deepest).toBeCloseTo(760 / 770 - 1, 12);
  });

  it("a price now that is the price paid is at it, though Yahoo's bars are in single precision", () => {
    // 150.1 is 150.10000610351562 in the bars, 150.1 with the ticker; bought there, and the mean is under it
    for (let k = 1500; k <= 1600; k++) {
      const paid = Math.fround(k / 10);
      const days = made([...flat(30, 180), { o: 170, c: 140 }, { o: paid, c: 140 }, ...flat(26, 140)]);
      const r = answer(days, "11:00", "10:45");
      const now = dev25Now(r, candles([...days.slice(0, -1), { day: days[days.length - 1].day, close: k / 10 }]));
      expect(dev25Says(r, now)).toEqual(["held", "maybeSell"]);
      const under = dev25Now(r, candles([...days.slice(0, -1), { day: days[days.length - 1].day, close: (k - 1) / 10 }]));
      expect(dev25Says(r, under)).toEqual(["held", "heldBack", "today"]);
    }
  });

  it("every trade at one price; the totals hold those still held, and name those with a jump apart", () => {
    const days = made([...flat(30, 1000), 790, { o: 770, c: 1005, l: 760 }, { o: 990, c: 1000 }, ...flat(30, 1000), 790, { o: 800, c: 700, l: 640 }, 650]);
    const r = answer(days, "14:00", "13:45");
    const now = dev25Now(r, candles([...days.slice(0, -1), { day: days[days.length - 1].day, close: 600 }]));
    const [a, b] = dev25Results(r, now);
    expect(a).toMatchObject({ price: 990, held: false, older: false });
    expect(a.gain).toBeCloseTo(990 / 770 - 1, 12);
    expect(a.deepest).toBeCloseTo(760 / 770 - 1, 12);
    // held: at the price now, which is the deepest too
    expect(b).toMatchObject({ price: 600, held: true });
    expect(b.gain).toBeCloseTo(-0.25, 12);
    expect(b.deepest).toBeCloseTo(-0.25, 12);
    expect(dev25Totals([a, b])).toMatchObject({ sold: 1, held: 1, mean: (990 / 770 - 1 - 0.25) / 2, longest: 1, odd: { sold: 0, held: 0, now: null } });
    const strange = { ...b, trade: { ...b.trade, odd: dayName(63) } };
    expect(dev25Totals([a, strange])).toMatchObject({ sold: 1, held: 0, mean: a.gain, odd: { sold: 0, held: 1, now: b.gain } });
    // the signals passed over are those of the trades counted
    const passed = (x: typeof b) => ({ ...x, trade: { ...x.trade, passed: [x.trade.signal] } });
    expect(dev25Totals([a, passed(b)]).passed).toBe(1);
    expect(dev25Totals([a, passed(strange)]).passed).toBe(0);
    expect(dev25Totals([])).toMatchObject({ sold: 0, held: 0, mean: null, deepest: null, longest: null });
  });

  it("what is said, state by state", () => {
    const says = (specs: Spec[], h = "20:00", priced = "15:30", live?: number) => {
      const days = made(specs);
      const r = answer(days, h, priced);
      const cs = candles(days);
      return dev25Says(r, dev25Now(r, live === undefined ? cs : [...cs.slice(0, -1), { ...cs[cs.length - 1], close: live }]));
    };
    const sig = [...flat(30, 1000), 790];
    const trading = ["10:15", "10:00"] as const;
    expect(says(flat(20))).toEqual(["short"]);
    expect(says(flat(30))).toEqual(["none"]);
    expect(says([...flat(30), 95], ...trading)).toEqual(["none", "today"]);
    // under the line while the day trades: only its close decides
    expect(says([...flat(30), 75], ...trading)).toEqual(["maybeBuy"]);
    expect(says([...flat(30), 95], ...trading, 75)).toEqual(["maybeBuy"]);
    expect(says(sig)).toEqual(["bought"]);
    // the signal came the day before the first day that can be one: at the line, but nothing new
    expect(says([...flat(24, 1000), 790, 780])).toEqual(["waiting"]);
    // held
    expect(says([...sig, { o: 770, c: 760 }], ...trading)).toEqual(["held", "heldLoss", "heldUnder", "today"]);
    expect(says([...sig, { o: 770, c: 900 }])).toEqual(["held", "heldGain"]);
    expect(says([...sig, { o: 770, c: 1005 }], ...trading)).toEqual(["held", "maybeSell"]);
    expect(says([...sig, { o: 770, c: 1005 }])).toEqual(["held", "selling"]);
    expect(says([...sig, { o: 950, c: 700 }, ...flat(24, 700), 760])).toEqual(["held", "heldBack"]);
    // the sale refused by the open, and by the same day's close given again
    expect(says([...sig, { o: 770, c: 1005 }, { o: 765, c: 760 }], ...trading)).toEqual(["keptToday", "held", "heldLoss", "heldUnder", "today"]);
    expect(says([...sig, { o: 770, c: 1005 }, { o: 765, c: 1008 }])).toEqual(["keptToday", "held", "selling"]);
    // sold at this day's open
    expect(says([...sig, { o: 770, c: 1005 }, { o: 1000, c: 1000 }], ...trading)).toEqual(["soldToday", "none", "today"]);
    expect(says([...sig, { o: 770, c: 1005 }, { o: 1000, c: 730 }])).toEqual(["soldToday", "bought"]);
    // a day the answer has no row of (or, before its first price, does not take for one): it is not said to be judged at 15:50
    const over = answer(made(flat(30)));
    expect(dev25Says(over, dev25Now(over, candles([...made(flat(30)), { day: dayName(30), close: 101 }])))).toEqual(["none"]);
    // a jump among the closes: no line is said
    expect(says([...flat(30, 1000), ...flat(3, 500)])).toEqual(["held", "odd"]);
    expect(says([...flat(30, 100), ...flat(3, 190)])).toEqual(["odd"]);
  });

  it("a mark for each close that decided something, on its own day, and for the open that refused a sale", () => {
    const days = made([...flat(30, 1000), 790, { o: 950, c: 700 }, ...flat(24, 700), 760, { c: 500 }, { c: 760 }, 951, { o: 940, c: 955 }, { o: 960, c: 960 }, ...flat(3, 960), 560]);
    const r = answer(days);
    const at = (i: number) => dayName(i);
    expect(dev25Marks(r).map((m) => [m.day, m.kind])).toEqual([
      [at(30), "buy"], [at(55), "back"], [at(57), "passed"], [at(59), "sell"], [at(60), "kept"], [at(60), "sell"], [at(65), "buy"],
    ]);
    const kept = dev25Marks(r).find((m) => m.kind === "kept")!;
    expect(kept).toMatchObject({ paid: 950, open: 940, at: { day: at(59) } });
    // no two marks of one name
    expect(new Set(dev25Marks(r).map((m) => m.key)).size).toBe(7);
    // a signal with a jump among its closes is no plain one
    expect(dev25Marks(answer(made([...flat(30, 1000), 500])))).toMatchObject([{ day: at(30), kind: "odd" }]);
    expect(dev25Marks(answer(made([...flat(30, 1000), 500, 500])))).toMatchObject([{ day: at(30), kind: "odd" }]);
  });

  it("is laid on the chart's candles by their days: the line at each, the mean from a buy signal to its sale, the price paid while held", () => {
    // a signal (30), bought (31), back over both (32), sold (33); a signal (64) and held since (65)
    const days = made([...flat(30, 1000), 790, { o: 770, c: 780 }, 1005, { o: 990, c: 1000 }, ...flat(30, 1000), 790, { o: 800, c: 780 }, 785]);
    const r = answer(days, "14:00", "13:45");
    const d = dev25Draw(r, candles(days));
    days.forEach((_, i) => {
      if (i < 24) return expect([d.line[i], d.mean[i]]).toEqual([null, null]);
      expect(d.line[i]).toBeCloseTo(0.8 * meanTo(days, i), 9);
      const held = (i >= 30 && i <= 32) || i >= 64;
      if (held) expect(d.mean[i]).toBeCloseTo(meanTo(days, i), 9);
      else expect(d.mean[i]).toBeNull();
    });
    expect(d.paid).toEqual([{ from: 31, to: 33, price: 770, open: false }, { from: 65, to: 66, price: 800, open: true }]);
    expect(d.marks.map((m) => [m.i, m.kind])).toEqual([[30, "buy"], [32, "sell"], [64, "buy"]]);
    // the newest day trades: its line is at the price of its candle, whatever the answer's own price was
    const moved = dev25Draw(r, [...candles(days.slice(0, -1)), { datetime: `${days[66].day} 00:00:00`, low: 700, close: 700 }]);
    expect(moved.now).toMatchObject({ day: days[66].day, price: 700 });
    expect(moved.line[66]).toBeCloseTo((0.8 * (meanTo(days, 66) * 25 - 785 + 700)) / 25, 9);
    expect(moved.line.slice(0, 66)).toEqual(d.line.slice(0, 66));
    // fewer candles: what was before them is not drawn, what reaches into them is, from the first one on
    const late = dev25Draw(r, candles(days.slice(32)));
    expect(late.paid).toEqual([{ from: 0, to: 1, price: 770, open: false }, { from: 33, to: 34, price: 800, open: true }]);
    expect(late.marks.map((m) => [m.i, m.kind])).toEqual([[0, "sell"], [32, "buy"]]);
    expect(dev25Draw(r, candles(days.slice(40))).paid).toEqual([{ from: 25, to: 26, price: 800, open: true }]);
    expect(dev25Draw(r, [])).toMatchObject({ line: [], mean: [], marks: [] });
  });

  it("two candles of one day (the one read, and one the prices made since) both stand after the day before", () => {
    const days = made([...flat(30), 95]);
    const over = answer(days);
    const next = dayName(31);
    const two = [...candles(days), { datetime: next, low: 90, close: 90 }, { datetime: `${next} 00:00:00`, low: 88, close: 88 }];
    expect(dev25Now(over, two)).toMatchObject({ day: next, price: 88, mean: (2300 + 95 + 88) / 25 });
    const [was, is] = dev25Draw(over, two).line.slice(-2);
    expect(was).toBeCloseTo((0.8 * (2300 + 95 + 90)) / 25, 9);
    expect(is).toBeCloseTo((0.8 * (2300 + 95 + 88)) / 25, 9);
  });

  it("knows from the ticker's price that a day opened, or closed, which the answer has not got", () => {
    const day = dayName(30);
    const at = (h: string, d = day) => Date.parse(`${d}T${h}:00+09:00`);
    const trading = answer(made(flat(31)), "14:00", "13:45");
    expect(dev25Late(trading, at("15:29"))).toBeNull();
    expect(dev25Late(trading, at("15:30"))).toBe(`${day} close`);
    expect(dev25Late(trading, at("09:00", dayName(31)))).toBe(`${dayName(31)} open`);
    const over = answer(made(flat(31)));
    expect(dev25Late(over, at("15:30"))).toBeNull();
    // judged by the clock at 16:30, at a price of 15:10: the closing price has come after all
    const clock = answer(made(flat(31)), "16:31", "15:10");
    expect(clock).toMatchObject({ to: day, today: null, sure: false });
    expect([dev25Late(clock, at("15:10")), dev25Late(clock, at("15:30"))]).toEqual([null, `${day} close`]);
    expect(dev25Late(over, at("09:00", dayName(31)))).toBe(`${dayName(31)} open`);
    // a price of a day before (Yahoo's own is late before the open): nothing new
    expect(dev25Late(over, at("15:30", dayName(29)))).toBeNull();
  });

  it("numbers as they are said", () => {
    expect([yen(1000), yen(Math.fround(150.1)), yen(Math.fround(2999.9))]).toEqual(["1000.0", "150.1", "2999.9"]);
    // off the tenths, as Yahoo's older prices are after a split: with more places
    expect([yen(17.16), yen(17.2), yen(333.33334), yen(0.05), yen(1.6667)]).toEqual(["17.16", "17.2", "333.33", "0.05", "1.667"]);
    // a mean beside such a close: up, but never over a close said to be at it or over it; under it, over it still
    expect([yenMean(231.91, 231.94), yenMean(231.944, 231.9449), yenMean(231.96, 231.94), yenMean(231.91, 232)]).toEqual(["231.91", "231.94", "231.96", "232.0"]);
    // the line down, the mean up: 793.38 is not said to be 793.4, which would be over it
    expect([yenLine(793.388), yenLine(800), yenMean(991.25), yenMean(1000)]).toEqual(["793.3", "800.0", "991.3", "1000.0"]);
    expect([yenLine(0.8 * 1000.1), yenMean((2400.3 + 100) / 25)]).toEqual(["800.0", "100.1"]);
    // Yahoo's single precision: a mean of 16.9 worked out a hair over it is 16.9, a line a hair under it too
    expect([yenMean(16.90000008), yenMean(16.90000008, 17), yenMean(16.90000008, Math.fround(16.9)), yenLine(16.89999992)]).toEqual(["16.9", "16.9", "16.9", "16.9"]);
    // (a real hundredth is no noise; and of a million yen a fifth is)
    expect([yenMean(16.901), yenLine(16.899), yenMean(1000004.02), yenLine(800003.18)]).toEqual(["17.0", "16.8", "1000004.0", "800003.2"]);
    // (a loss is never said to be 0.0 — but the price paid in single precision is no loss)
    expect([signed(0.0521), signed(-0.0826), signed(0.0002), signed(0)]).toEqual(["+5.2", "−8.3", "0.0", "0.0"]);
    expect([signed(-0.0002), signed(-0.0012), signed(150.1 / Math.fround(150.1) - 1)]).toEqual(["−0.1", "−0.1", "0.0"]);
    expect([gapOf(0.2), gapOf(0.0001)]).toEqual(["20.0", "0.1"]);
    expect(underOf({ day: "2026-12-25", close: 75, mean: 99 })).toBe("24.2");
  });
});

describe("the answer read with care (normalizeDev25)", () => {
  const good = answer(made([...flat(30, 1000), 790, { o: 770, c: 1005 }, { o: 765, c: 760 }]));
  const copy = () => JSON.parse(JSON.stringify(good)) as Record<string, unknown> & { trades: Record<string, unknown>[] };
  it("passes what the function answers, unchanged", () => {
    expect(good.trades[0].refused).toHaveLength(1);
    expect(normalizeDev25(copy())).toEqual(good);
    for (const days of [made(flat(3)), made([...flat(30), 75]), walk(3, 700)]) {
      const r = answer(days);
      expect(normalizeDev25(JSON.parse(JSON.stringify(r)))).toEqual(r);
    }
  });
  it("is none from an older function, and none when any part is not as it should be: no trade is dropped unsaid", () => {
    expect(normalizeDev25(undefined)).toBeNull();
    expect(normalizeDev25([])).toBeNull();
    for (const k of Object.keys(good)) {
      const c = copy();
      delete c[k];
      expect(normalizeDev25(c)).toBeNull();
    }
    for (const k of Object.keys(good.trades[0])) {
      const c = copy();
      delete c.trades[0][k];
      expect(normalizeDev25(c)).toBeNull();
    }
    const c = copy();
    c.trades[0].paid = 0;
    expect(normalizeDev25(c)).toBeNull();
    const d = copy();
    d.trades[0].sold = "2020-02-20"; // sold, and no price
    expect(normalizeDev25(d)).toBeNull();
  });
});

// Yahoo's answer in its own form, of made-up days; `left`: what it leaves out (null) of the newest day's row
type Left = ("open" | "high" | "low" | "close")[];
const yahoo = (symbol: string, days: Dev25Day[], pricedMs: number, o: { granularity?: string; left?: Left; price?: number } = {}) => {
  const of = (k: "open" | "high" | "low" | "close") => days.map((d, i) => (i === days.length - 1 && o.left?.includes(k) ? null : d[k]));
  return {
    chart: {
      result: [{
        meta: { symbol, gmtoffset: 32400, dataGranularity: o.granularity ?? "1d", regularMarketPrice: o.price ?? days[days.length - 1].close, regularMarketTime: pricedMs / 1000 },
        timestamp: days.map((d) => Date.parse(`${d.day}T00:00:00Z`) / 1000),
        indicators: { quote: [{ open: of("open"), high: of("high"), low: of("low"), close: of("close"), volume: days.map(() => 1000) as (number | null)[] }] },
      }],
      error: null,
    },
  };
};

describe("Yahoo's newest day, made whole (live-chart/days.ts newestWhole)", () => {
  const days = made([...flat(3), { o: 98, h: 103, l: 91, c: 95 }]);
  const last = days[3];
  const rowsOf = (body: unknown) => yahooDays(body)!.rows;
  // read at 2 the next morning, unless said otherwise
  const later = at(dayName(4), "02:00");
  const whole = (body: unknown, one: unknown = null, nowMs = later) => newestWhole(body, nowMs, one);

  it("a row left without its close, as all night after a Tokyo day, closes at the last price; the days before stay as they are", () => {
    const night = yahoo("X", days, at(last.day, "15:30"), { left: ["close"] });
    expect(dayBars(rowsOf(night)).map((d) => d.day)).toEqual(days.slice(0, 3).map((d) => d.day));
    const { body, lacking } = whole(night);
    expect(lacking).toBe(false);
    expect(dayBars(rowsOf(body))).toEqual(days);
    expect(yahooDays(body)!.priced).toEqual({ price: 95, at: at(last.day, "15:30") });
    // (a last price outside the row's high and low widens them)
    expect(rowsOf(whole(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 90.5 })).body)[3]).toMatchObject({ high: 103, low: 90.5, close: 90.5 });
    expect(rowsOf(whole(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 104 })).body)[3]).toMatchObject({ high: 104, low: 91, close: 104 });
    // in single precision, as Yahoo's rows are
    expect(rowsOf(whole(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 95.1 })).body)[3].close).toBe(Math.fround(95.1));
    // the days are the exchange's own, whatever hour a row is stamped with (here midnight in Japan, the day before in UTC)
    const early = yahoo("X", days, at(last.day, "15:30"), { left: ["close"] });
    early.chart.result[0].timestamp = days.map((d) => at(d.day, "00:00") / 1000);
    expect(dayBars(rowsOf(whole(early).body))).toEqual(days);
  });

  it("on the morning of a split the last price is of another size than the rows: it is no close of that day, nor is the one-day answer's row", () => {
    // the rows already halved (98 to 103), the last price not yet: 190, and the close before
    const body = yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 190 });
    const one = yahoo("X", [{ ...last, open: 196, high: 206, low: 182, close: 190 }], at(last.day, "15:30"));
    for (const got of [whole(body), whole(body, one)]) {
      expect(got).toEqual({ body, lacking: true });
      expect(rowsOf(got.body)[3]).toMatchObject({ open: 98, high: 103, low: 91, close: null });
    }
    // the method waits at the day before it, and says so
    expect(dev25Read(rowsOf(body), later, yahooDays(body)!.priced, false, 121)).toMatchObject({ to: days[2].day, missing: last.day, price: 100 });
    // a small split too: the rows divided by 1.1, the last price not (95 × 1.1), over the day's high by a hundredth and a half
    expect(whole(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 104.5 })).lacking).toBe(true);
    expect(whole(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 90 })).lacking).toBe(true);
    // while it is that day in Japan the row may lag far behind the price
    expect(rowsOf(whole(body, null, at(last.day, "11:00")).body)[3]).toMatchObject({ high: 190, close: 190 });
  });

  it("a whole row is left alone, and so is one of another day than the last price's", () => {
    const all = yahoo("X", days, at(last.day, "15:30"));
    expect(whole(all).body).toBe(all);
    // nothing was traded on the newest day: its last price is of the day before
    const other = yahoo("X", days, at(days[2].day, "15:30"), { left: ["close"], price: 100 });
    expect(whole(other)).toEqual({ body: other, lacking: false });
    expect(dayBars(rowsOf(whole(other).body))).toHaveLength(3);
  });

  it("on the day itself the last price is the close, even over a close the row has: the row may lag behind it", () => {
    const lag = () => yahoo("X", days, at(last.day, "15:30"), { price: 90 });
    for (const h of ["15:46", "23:59"]) expect(rowsOf(whole(lag(), null, at(last.day, h)).body)[3]).toMatchObject({ open: 98, high: 103, low: 90, close: 90 });
    // on a later day the row's own close stands
    const later = lag();
    expect(whole(later).body).toBe(later);
  });

  it("where the row's own close is to stand (New York's), it does so on the day itself too; the last price is put in only where there is none", () => {
    const own = (body: unknown, one: unknown = null, h = "22:00") => newestWhole(body, at(last.day, h), one, false);
    const other = yahoo("X", days, at(last.day, "15:30"), { price: 96 });
    expect(own(other)).toEqual({ body: other, lacking: false });
    expect(own(other).body).toBe(other);
    const night = own(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 96 }));
    expect(night.lacking).toBe(false);
    expect(rowsOf(night.body)[3]).toMatchObject({ open: 98, high: 103, low: 91, close: 96 });
    // (a last price put in widens the day's high and low; the row's own close beyond them does not: the row is left as it came)
    expect(rowsOf(own(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 104 })).body)[3]).toMatchObject({ high: 104, low: 91, close: 104 });
    for (const close of [104, 90]) {
      const beyond = yahoo("X", [...days.slice(0, 3), { ...last, close }], at(last.day, "15:30"), { price: 96 });
      expect(own(beyond).body).toBe(beyond);
    }
    // the evening before a split, the rows halved already: no close of that day
    expect(own(yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 190 })).lacking).toBe(true);
    // the whole day of the one-day answer, with the close that one has
    const none = yahoo("X", days.slice(0, 3), at(last.day, "15:30"), { price: 96 });
    expect(own(none).lacking).toBe(true);
    expect(rowsOf(own(none, yahoo("X", [last], at(last.day, "15:30"), { price: 96 })).body)[3]).toMatchObject({ open: 98, high: 103, low: 91, close: 95 });
  });

  it("two rows of that day are made one: the first open, the highest, the lowest, the last close", () => {
    const two = yahoo("X", [...days, { ...last, open: 96, high: 96, low: 90, close: 96 }], at(last.day, "15:30"), { price: 97 });
    two.chart.result[0].indicators.quote[0].close[3] = null;
    two.chart.result[0].indicators.quote[0].volume = [1, 1, 1, 7000, 0];
    const rows = rowsOf(whole(two).body);
    expect(rows).toHaveLength(4);
    expect(rows[3]).toEqual({ day: last.day, open: 98, high: 103, low: 90, close: 96, volume: 7000 });
    // (with a close in both)
    two.chart.result[0].indicators.quote[0].close[3] = 95;
    expect(rowsOf(whole(two).body)[3]).toEqual({ day: last.day, open: 98, high: 103, low: 90, close: 96, volume: 7000 });
  });

  it("a day without an open, a high or a low, or with no row at all, is lacking until Yahoo's answer of that day alone gives it", () => {
    const one = yahoo("X", [last], at(last.day, "15:30"));
    for (const body of [
      yahoo("X", days, at(last.day, "15:30"), { left: ["open", "high", "low", "close"] }),
      yahoo("X", days, at(last.day, "15:30"), { left: ["open"] }),
      yahoo("X", days, at(last.day, "15:30"), { left: ["high"] }),
      yahoo("X", days, at(last.day, "15:30"), { left: ["low"] }),
      yahoo("X", days.slice(0, 3), at(last.day, "15:30"), { price: 95 }),
    ]) {
      expect(whole(body)).toEqual({ body, lacking: true });
      for (const none of [null, {}, yahoo("X", [days[2]], at(last.day, "15:30"))]) expect(whole(body, none).lacking).toBe(true);
      const got = whole(body, one);
      expect(got.lacking).toBe(false);
      expect(dayBars(rowsOf(got.body))).toEqual(days);
    }
  });

  it("a day missing between others is put in its place", () => {
    const [d0, d1, d2, d3] = days;
    const hole = yahoo("X", [d0, d1, d3], at(d2.day, "15:30"), { left: ["open", "high", "low", "close"], price: 100 });
    expect(whole(hole).lacking).toBe(true);
    const { body, lacking } = whole(hole, yahoo("X", [d2], at(d2.day, "15:30")));
    expect(lacking).toBe(false);
    expect(rowsOf(body).map((r) => [r.day, r.close])).toEqual([[d0.day, 100], [d1.day, 100], [d2.day, 100], [d3.day, null]]);
  });

  it("a day before it still without its close the next morning stays so, whatever close Yahoo's one-day answer names as the one before", () => {
    // 9:20: the last price is of the fourth day, and the third day's row (high 101, low 99) has no close yet
    const morning = yahoo("X", [...days.slice(0, 2), { ...days[2], high: 101, low: 99 }, last], at(last.day, "09:05"));
    morning.chart.result[0].indicators.quote[0].close[2] = null;
    const nowMs = at(last.day, "09:20");
    const one = (before: number | undefined) => {
      const body = yahoo("X", [last], at(last.day, "09:06"));
      return { chart: { ...body.chart, result: [{ ...body.chart.result[0], meta: { ...body.chart.result[0].meta, chartPreviousClose: before } }] } };
    };
    // (none; that day's own, 100, less a dividend, or another number, as seen on 2026-12-29; the right one)
    for (const said of [null, one(undefined), one(98.5), one(100.5), one(100)]) expect(whole(morning, said, nowMs)).toEqual({ body: morning, lacking: false });
    // the method waits at the day before that one, and says which is not there
    expect(dev25Read(rowsOf(morning), nowMs, yahooDays(morning)!.priced, false, 121)).toMatchObject({ to: days[1].day, today: null, missing: days[2].day, price: 100 });
  });

  it("what cannot be read is passed on as it is", () => {
    const odd = yahoo("X", days, at(last.day, "15:30"), { left: ["close"] });
    odd.chart.result[0].meta.regularMarketTime = 1e15;
    for (const body of [null, "x", {}, { chart: { result: null } }, yahoo("X", days, Number.NaN), odd, yahoo("X", days, at(last.day, "15:30"), { left: ["close"], price: 0 })]) {
      expect(whole(body)).toEqual({ body, lacking: false });
    }
    // a stamp that is no time costs its own row, not the answer
    const stamp = yahoo("X", days, at(last.day, "15:30"));
    stamp.chart.result[0].timestamp[1] = 1e15;
    expect(rowsOf(whole(stamp).body).map((r) => r.day)).toEqual([days[0].day, days[2].day, days[3].day]);
  });
});

describe("live-chart answers it with a Tokyo share's daily bars, and with nothing else", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.resetModules();
  });

  // the function itself, its fetches answered by hand: `long` the days from 2000 on, `short` the last ten years, `one`
  // the newest day alone
  // (by a variable: the app's own type check has no Deno)
  const INDEX = "../../supabase/functions/live-chart/index.ts";
  const asked = async (nowMs: number, answers: { long?: () => Response; short?: () => Response; one?: () => Response }, bodies: Record<string, unknown>[]) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(nowMs);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let handler: ((req: Request) => Promise<Response>) | null = null;
    vi.stubGlobal("Deno", {
      env: { get: (k: string) => `test-${k}` },
      serve: (h: (req: Request) => Promise<Response>) => {
        handler = h;
      },
    });
    // (absent in the test DOM, always there in Deno)
    const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
    if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const u = String(url);
      if (u.includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "a-user" }));
      if (!u.includes("finance/chart/")) return new Response("[]");
      urls.push(u);
      const by = u.includes("period1=") ? answers.long : u.endsWith("range=1d") ? answers.one : answers.short;
      return by ? by() : new Response("no", { status: 500 });
    });
    vi.resetModules();
    await import(/* @vite-ignore */ INDEX);
    const out: { ok: boolean; history?: { candles: unknown[] }; read?: { candles: { close: number }[]; dev25?: Dev25Read } }[] = [];
    for (const b of bodies) {
      const res = await handler!(new Request("https://example.test/live-chart", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify(b) }));
      out.push(await res.json());
    }
    return { out, urls };
  };
  const daily = { action: "bars", pair: "9999.T", interval: "1day" };

  it("is there on 9999.T's daily chart, counted on every day read, and absent on every other chart", async () => {
    // 1,000 days: a signal long before the 800 days the chart's own reading keeps
    const days = made([...flat(30), 75, { o: 74, c: 100 }, ...flat(960), 101]);
    const last = days[days.length - 1].day;
    const ok = () => new Response(JSON.stringify(yahoo("X", days, at(last, "15:30"))));
    const { out: [jp, week, us, usDay], urls } = await asked(at(last, "17:00"), { long: ok, short: ok }, [
      daily,
      { action: "bars", pair: "9999.T", interval: "1week" },
      { action: "bars", pair: "ZZZZ", interval: "1h" },
      { action: "bars", pair: "ZZZZ", interval: "1day" },
    ]);
    expect(jp.read!.dev25!.trades).toMatchObject([{ signal: { day: dayName(30) }, bought: dayName(31), paid: 74 }]);
    expect(jp.read!.dev25).toMatchObject({ to: last, from: dayName(0), cut: false, days: days.length });
    // the means of the 121 newest days: all the chart draws
    expect(jp.read!.dev25!.means).toHaveLength(121);
    expect(jp.read!.candles.length).toBeLessThanOrEqual(121);
    for (const other of [week, us, usDay]) expect("dev25" in other.read!).toBe(false);
    // one read for the Tokyo share's days, from 2000 on, which its weeks are made of too (docs §8.177); the others as before
    expect(urls.map((u) => [u.includes("9999.T"), u.includes("period1=946684800&"), u.match(/interval=(\w+)/)![1]])).toEqual([
      [true, true, "1d"], [false, false, "60m"], [false, false, "1d"],
    ]);
    expect(normalizeDev25(jp.read!.dev25)).toEqual(jp.read!.dev25);
  });

  it("before the close is in Yahoo's price the day is not judged, and it says when to ask again", async () => {
    const days = made([...flat(30), 75]);
    const d = dayName(30);
    const by = (priced: string) => ({ long: () => new Response(JSON.stringify(yahoo("X", days, at(d, priced)))) });
    const { out: [r] } = await asked(at(d, "15:35"), by("15:20"), [daily]);
    expect(r.read!.dev25).toMatchObject({ order: null, today: d, ask_at: new Date(at(d, "15:46")).toISOString() });
    const { out: [s] } = await asked(at(d, "15:47"), by("15:30"), [daily]);
    expect(s.read!.dev25).toMatchObject({ order: { side: "buy", signal: { day: d } }, today: null, ask_at: null });
  });

  it("without the long answer, the ten years of before are read, and said to be only those; the chart is there either way", async () => {
    const days = made([...flat(40), 101]);
    const last = days[days.length - 1].day;
    const ten = () => new Response(JSON.stringify(yahoo("X", days, at(last, "15:30"))));
    const bad: [string, () => Response][] = [
      ["refused", () => new Response("no", { status: 429 })],
      ["not of days", () => new Response(JSON.stringify(yahoo("X", days, at(last, "15:30"), { granularity: "1mo" })))],
      ["not JSON", () => new Response("<html>")],
      ["empty", () => new Response(JSON.stringify({ chart: { result: null, error: { code: "Not Found" } } }))],
    ];
    for (const [, long] of bad) {
      const { out: [r], urls } = await asked(at(last, "17:00"), { long, short: ten }, [daily]);
      expect(urls).toHaveLength(2);
      expect(r.read!.dev25).toMatchObject({ cut: true, to: last });
      expect(r.read!.candles[r.read!.candles.length - 1].close).toBe(101);
    }
    // neither: no bars, as before
    const { out: [none] } = await asked(at(last, "17:00"), {}, [daily]);
    expect(none.ok).toBe(false);
  });

  it("all night the day just finished is there, candle and signal, though Yahoo's row has no close", async () => {
    const days = made([...flat(40), 75]);
    const [d, next] = [dayName(40), dayName(41)];
    const night = { long: () => new Response(JSON.stringify(yahoo("X", days, at(d, "15:30"), { left: ["close"] }))) };
    for (const when of [at(d, "15:50"), at(d, "23:00"), at(next, "02:00"), at(next, "08:50")]) {
      const { out: [r], urls } = await asked(when, night, [daily]);
      expect(urls).toHaveLength(1);
      expect(r.read!.candles[r.read!.candles.length - 1]).toMatchObject({ datetime: d, close: 75 });
      expect(r.read!.dev25).toMatchObject({ to: d, sure: true, missing: null, ask_at: null, order: { side: "buy", signal: { day: d, close: 75 } } });
    }
    // the ten years, when the long answer does not come: the same
    const { out: [ten] } = await asked(at(next, "02:00"), { short: night.long }, [daily]);
    expect(ten.read!.candles[ten.read!.candles.length - 1]).toMatchObject({ datetime: d, close: 75 });
    expect(ten.read!.dev25).toMatchObject({ to: d, cut: true, order: { side: "buy" } });
  });

  it("a share of another market has its newest day made whole too, on its daily chart and in its weeks and months; without the method", async () => {
    const days = made([...flat(40), 75]);
    const night = () => new Response(JSON.stringify(yahoo("X", days, at(dayName(40), "15:30"), { left: ["close"] })));
    for (const interval of ["1day", "1week", "1month"]) {
      const { out: [r], urls } = await asked(at(dayName(41), "02:00"), { long: night, short: night }, [{ action: "bars", pair: "ZZZZ", interval }]);
      expect(urls).toHaveLength(1);
      expect([interval, r.read!.candles[r.read!.candles.length - 1].close]).toEqual([interval, 75]);
      expect(r.read!.dev25).toBeUndefined();
    }
  });

  it("a day the long answer lacks is taken from Yahoo's answer of that day alone; without that it is said to be missing", async () => {
    const days = made([...flat(40), 75]);
    const d = dayName(40);
    const long = () => new Response(JSON.stringify(yahoo("X", days.slice(0, 40), at(d, "15:30"), { price: 75 })));
    const one = () => new Response(JSON.stringify(yahoo("X", days.slice(40), at(d, "15:30"))));
    const { out: [r], urls } = await asked(at(d, "15:50"), { long, one }, [daily]);
    expect(urls.map((u) => u.split("range=")[1] ?? "long")).toEqual(["long", "1d"]);
    expect(r.read!.candles[r.read!.candles.length - 1]).toMatchObject({ datetime: d, close: 75 });
    expect(r.read!.dev25).toMatchObject({ to: d, missing: null, order: { side: "buy" } });
    for (const none of [undefined, () => new Response("<html>")]) {
      const { out: [m] } = await asked(at(d, "15:50"), { long, one: none }, [daily]);
      expect(m.read!.candles[m.read!.candles.length - 1]).toMatchObject({ datetime: dayName(39) });
      expect(m.read!.dev25).toMatchObject({ to: dayName(39), missing: d, order: null, ask_at: new Date(at(d, "15:55")).toISOString() });
    }
  });

  it("the next morning, while the day before still has no close: it waits, and says so, until the row has it", async () => {
    const days = made([...flat(40), 75, { o: 78, c: 77 }]);
    const [d, next] = [dayName(40), dayName(41)];
    const long = (close: number | null, left?: Left) => () => {
      const body = yahoo("X", days, at(next, "09:05"), { left });
      body.chart.result[0].indicators.quote[0].close[40] = close;
      return new Response(JSON.stringify(body));
    };
    // (the one-day answer names a close before, 75 less a dividend of 0.5: it is not asked for while the day has its own row)
    const one = () => {
      const body = yahoo("X", days.slice(41), at(next, "09:05"));
      return new Response(JSON.stringify({ chart: { result: [{ ...body.chart.result[0], meta: { ...body.chart.result[0].meta, chartPreviousClose: 74.5 } }] } }));
    };
    const { out: [m], urls } = await asked(at(next, "09:20"), { long: long(null), one }, [daily]);
    expect(urls).toHaveLength(1);
    expect(m.read!.candles.slice(-2)).toMatchObject([{ datetime: dayName(39) }, { datetime: next }]);
    const waits = { to: dayName(39), today: null, missing: d, order: null, trades: [], price: 100, priced_at: null };
    expect(m.read!.dev25).toMatchObject(waits);
    // the first price before the row has it: the day is taken from that answer, the close before it is not
    const { out: [e], urls: both } = await asked(at(next, "09:16"), { long: long(null, ["open", "high", "low", "close"]), one }, [daily]);
    expect(both).toHaveLength(2);
    expect(e.read!.candles.slice(-2)).toMatchObject([{ datetime: dayName(39) }, { datetime: next, close: 77 }]);
    expect(e.read!.dev25).toMatchObject(waits);
    const { out: [r] } = await asked(at(next, "09:25"), { long: long(75), one }, [daily]);
    expect(r.read!.candles.slice(-2)).toMatchObject([{ datetime: d, close: 75 }, { datetime: next, close: 77 }]);
    expect(r.read!.dev25).toMatchObject({ to: d, today: next, missing: null, trades: [{ signal: { day: d, close: 75 }, bought: next, paid: 78 }] });
  });

  it("the morning as Yahoo answered it on 2026-12-28: no row of today, then an empty one; the first price before the row has it; then the row", async () => {
    // a buy signal at the close of the day before; today opens at 78 and stands at 77
    const days = made([...flat(40), 75, { o: 78, c: 77 }]);
    const [d, next] = [dayName(40), dayName(41)];
    const said = (body: ReturnType<typeof yahoo>) => () => new Response(JSON.stringify(body));
    const empty = (pricedMs: number, price: number) => {
      const body = yahoo("X", days, pricedMs, { left: ["open", "high", "low", "close"], price });
      (body.chart.result[0].indicators.quote[0].volume as (number | null)[])[41] = null;
      return body;
    };
    // (it names another close before than the day before's, as in 34 shares of 37 at 9:17: that is not read)
    const early = yahoo("X", days.slice(41), at(next, "09:01"));
    Object.assign(early.chart.result[0].meta, { chartPreviousClose: 100 });
    const one = said(early);
    // 8:50, and 9:01 to 9:14: judged to the day before, whose signal is the order for today; nothing more is asked for
    for (const [h, long] of [["08:50", yahoo("X", days.slice(0, 41), at(d, "15:30"))], ["09:01", empty(at(d, "15:30"), 75)], ["09:14", empty(at(d, "15:30"), 75)]] as const) {
      const { out: [r], urls } = await asked(at(next, h), { long: said(long), one }, [daily]);
      expect(urls).toHaveLength(1);
      expect(r.read!.candles[r.read!.candles.length - 1]).toMatchObject({ datetime: d, close: 75 });
      expect(r.read!.dev25).toMatchObject({ to: d, sure: true, today: null, missing: null, order: { side: "buy", signal: { day: d, close: 75 } }, trades: [] });
    }
    // 9:17, some fifteen minutes behind the market: where the row is still empty the one-day answer has the open; and as the row comes, the same
    for (const [h, long, asks] of [["09:17", empty(at(next, "09:01"), 77), 2], ["09:25", yahoo("X", days, at(next, "09:09")), 1]] as const) {
      const { out: [r], urls } = await asked(at(next, h), { long: said(long), one }, [daily]);
      expect(urls).toHaveLength(asks);
      expect(r.read!.candles.slice(-2)).toMatchObject([{ datetime: d, close: 75 }, { datetime: next, open: 78, close: 77 }]);
      expect(r.read!.dev25).toMatchObject({ to: d, today: next, missing: null, ask_at: new Date(at(next, "15:46")).toISOString(), trades: [{ signal: { day: d }, bought: next, paid: 78 }] });
    }
    // no answer of the day alone at that minute: the day before stands, and it says today is not whole yet
    const { out: [m] } = await asked(at(next, "09:17"), { long: said(empty(at(next, "09:01"), 77)) }, [daily]);
    expect(m.read!.candles[m.read!.candles.length - 1]).toMatchObject({ datetime: d, close: 75 });
    expect(m.read!.dev25).toMatchObject({ to: d, today: null, missing: next, ask_at: new Date(at(next, "09:22")).toISOString(), trades: [] });
  });

  it("a stamp that is no time does not cost the chart: an empty row's is passed over, and with prices on it the ten years are read", async () => {
    const days = made(flat(60));
    const last = dayName(59);
    const bad = (empty: boolean) => () => {
      const body = yahoo("X", days, at(last, "15:30"));
      const { timestamp, indicators: { quote: [q] } } = body.chart.result[0];
      timestamp[30] = 1e15;
      if (empty) for (const k of ["open", "high", "low", "close"] as const) q[k][30] = null;
      return new Response(JSON.stringify(body));
    };
    for (const answers of [{ long: bad(true) }, { short: bad(true) }]) {
      const { out: [r] } = await asked(at(last, "20:00"), answers, [daily]);
      expect(r.read!.dev25).toMatchObject({ to: last, days: 59 });
    }
    const { out: [r] } = await asked(at(last, "20:00"), { long: bad(false), short: () => new Response(JSON.stringify(yahoo("X", days, at(last, "15:30")))) }, [daily]);
    expect(r.read!.dev25).toMatchObject({ to: last, days: 60, cut: true });
  });

  it("the history before the chart is the newest of the same read", async () => {
    const days = walk(5, 1700);
    const last = days[days.length - 1].day;
    const { out: [h, deep], urls } = await asked(at(last, "17:00"), { long: () => new Response(JSON.stringify(yahoo("X", days, at(last, "15:30")))) }, [
      { action: "history", pair: "9999.T", interval: "1day" },
      { action: "history", pair: "9999.T", interval: "1day", deep: true },
    ]);
    expect(urls).toHaveLength(1);
    // (as many as before: 800 and 1,400 read, the closed ones answered; the newest is still forming until 9:00)
    expect(h.history!.candles).toHaveLength(799);
    expect(deep.history!.candles).toHaveLength(1399);
  });

  it("is a Tokyo share's daily chart only", () => {
    expect(isDev25Chart("7203.T", "1day")).toBe(true);
    expect(isDev25Chart("130A.T", "1day")).toBe(true);
    for (const [p, i] of [["7203.T", "1h"], ["7203.T", "1week"], ["AAPL", "1day"], ["USD/JPY", "1day"], ["XAU/USD", "1day"], ["T", "1day"]]) expect(isDev25Chart(p, i)).toBe(false);
  });
});
