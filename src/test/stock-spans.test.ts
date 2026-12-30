// 2026-12-29 (docs §8.177): a share's weekly and monthly charts. Asked for "1wk" over all it has, Yahoo answered months, and
// quarters for a share listed long ago; and the newest day came in a row of its own, which was drawn as the whole week. So
// both are made of the share's days. Made-up prices only; ZZZZ and 9999.T are no real shares.
import { describe, it, expect, vi, afterEach } from "vitest";
import { isSpan, spansOf } from "../../supabase/functions/live-chart/spans";
import type { StockCandle } from "../../supabase/functions/live-chart/stocks";

const DAY = 86_400_000;
const date = (n: number) => new Date(n * DAY).toISOString().slice(0, 10);
const nr = (d: string) => Date.parse(`${d}T00:00:00Z`) / DAY;

describe("weeks and months made of days (live-chart/spans.ts)", () => {
  const day = (datetime: string, open: number, high: number, low: number, close: number, volume?: number): StockCandle => ({ datetime, open, high, low, close, ...(volume === undefined ? {} : { volume }) });

  it("a week is named by its Monday, though that was a holiday, and goes on over the end of the year", () => {
    const days = [
      day("2026-12-25", 100, 104, 99, 103, 10), // a Friday
      day("2026-12-28", 105, 106, 101, 102, 20),
      day("2026-12-29", 102, 109, 102, 108, 30),
      day("2026-12-30", 107, 108, 98, 99, 40),
      day("2027-01-05", 97, 99, 96, 98, 50), // a Tuesday: that Monday was a holiday
      day("2027-01-10", 98, 111, 98, 110, 60), // (a Sunday is of the week before)
    ];
    expect(spansOf(days, "1week")).toEqual([
      day("2026-12-21", 100, 104, 99, 103, 10),
      day("2026-12-28", 105, 109, 98, 99, 90),
      day("2027-01-04", 97, 111, 96, 110, 110),
    ]);
  });

  it("a month is named by its 1st, though nothing was traded on it", () => {
    const days = [day("2026-11-30", 90, 95, 89, 94, 1), day("2026-12-02", 95, 96, 80, 81, 2), day("2026-12-30", 82, 97, 82, 83, 3), day("2027-01-04", 84, 85, 83, 84, 4)];
    expect(spansOf(days, "1month")).toEqual([day("2026-11-01", 90, 95, 89, 94, 1), day("2026-12-01", 95, 97, 80, 83, 5), day("2027-01-01", 84, 85, 83, 84, 4)]);
  });

  it("the shares traded in it are known only when every day's are", () => {
    const [w] = spansOf([day("2026-12-28", 1, 1, 1, 1, 5), day("2026-12-29", 1, 1, 1, 1), day("2026-12-30", 1, 1, 1, 1, 7)], "1week");
    expect("volume" in w).toBe(false);
    expect(spansOf([], "1week")).toEqual([]);
    expect(["1week", "1month", "1day", "1h", "15min"].map(isSpan)).toEqual([true, true, false, false, false]);
  });

  it("whatever the days, the bars are the days' own: counted another way", () => {
    let a = 11;
    const rnd = () => (a = (a * 48_271) % 2_147_483_647) / 2_147_483_647;
    const days: StockCandle[] = [];
    for (let n = nr("2001-02-20"); n < nr("2008-03-11"); n++) {
      // no weekends, and a holiday now and then, some of them days on end
      if ([2, 3].includes(n % 7) || rnd() < 0.05 || (n % 365) < 4) continue;
      const [o, c] = [100 + 50 * rnd(), 100 + 50 * rnd()];
      days.push(day(date(n), o, Math.max(o, c) + rnd(), Math.min(o, c) - rnd(), c, Math.floor(1000 * rnd())));
    }
    for (const [interval, of] of [["1week", (d: string) => Math.floor((nr(d) + 3) / 7)], ["1month", (d: string) => d.slice(0, 7)]] as const) {
      const groups = [...new Set(days.map((d) => of(d.datetime)))].map((k) => days.filter((d) => of(d.datetime) === k));
      const bars = spansOf(days, interval);
      expect(bars.map((b) => [b.open, b.high, b.low, b.close, b.volume])).toEqual(groups.map((g) => [
        g[0].open, Math.max(...g.map((d) => d.high)), Math.min(...g.map((d) => d.low)), g[g.length - 1].close, g.reduce((s, d) => s + d.volume!, 0),
      ]));
      expect(bars.map((b) => of(b.datetime))).toEqual(groups.map((g) => of(g[0].datetime)));
      expect(new Set(bars.map((b) => (interval === "1week" ? new Date(`${b.datetime}T00:00:00Z`).getUTCDay() : b.datetime.slice(8))))).toEqual(new Set([interval === "1week" ? 1 : "01"]));
    }
  });
});

// ---- the function's answers, Yahoo answering as it did on 2026-12-29 --------------------------------

const NEWEST = "2026-12-29"; // a Tuesday
const HOLIDAYS = ["2026-12-25", "2026-11-23", "2026-10-12"];
const value = (n: number) => [100 + (n * 7) % 13, 115 + (n * 5) % 11, 90 - (n * 3) % 7, 100 + (n * 11) % 9, 1_000 + (n % 10)]; // o, h, l, c, v
const DAYS: string[] = [];
for (let n = nr("2016-01-04"); n <= nr(NEWEST); n++) if (![2, 3].includes(n % 7) && !HOLIDAYS.includes(date(n))) DAYS.push(date(n));
const inWeekOf = (d: string, monday: string) => nr(d) >= nr(monday) && nr(d) < nr(monday) + 7;
const over = (days: string[]) => {
  const v = days.map((d) => value(nr(d)));
  return { open: v[0][0], high: Math.max(...v.map((x) => x[1])), low: Math.min(...v.map((x) => x[2])), close: v[v.length - 1][3], volume: v.reduce((s, x) => s + x[4], 0) };
};
const OPENS: Record<string, string> = { ZZZZ: "09:30:00-05:00", "9999.T": "09:00:00+09:00" };

interface Shape {
  // when the last price was made
  priced: string;
  // the newest day's close left out of the long answer, as Yahoo does in the night after it
  noClose?: boolean;
  // ... or its whole row, as Yahoo may in a day's first minutes
  noRow?: boolean;
  // the last price, where it is another than the newest day's own close
  price?: number;
  // answers refused
  refused?: RegExp;
}
const yahoo = (url: string, { priced, noClose, noRow, price, refused }: Shape): Response => {
  if (refused?.test(url)) return new Response("no", { status: 500 });
  const symbol = /chart\/([^?]+)/.exec(url)![1];
  const iv = /interval=(\w+)/.exec(url)![1];
  const all = iv !== "1d";
  const s = (d: string) => Date.parse(`${d}T${OPENS[symbol]}`) / 1000;
  const last = Date.parse(priced) / 1000;
  let rows: [number, (number | null)[]][];
  let granularity = iv;
  if (all) {
    // whatever the length asked for: months, and the newest day apart from its own
    granularity = "1mo";
    const months = [...new Set(DAYS.map((d) => d.slice(0, 7)))];
    rows = months.map((m) => {
      const x = over(DAYS.filter((d) => d.startsWith(m) && d !== NEWEST));
      return [s(`${m}-01`), [x.open, x.high, x.low, x.close, x.volume]];
    });
    rows.push([last, value(nr(NEWEST))]);
  } else {
    const days = url.includes("range=1d") ? [NEWEST] : url.includes("range=10y") ? DAYS.slice(-1_500) : DAYS;
    rows = days.filter((d) => !noRow || d !== NEWEST || days.length === 1).map((d) => {
      const v: (number | null)[] = value(nr(d));
      if (noClose && d === NEWEST && days.length > 1) v[3] = null;
      return [s(d), v];
    });
  }
  const q = [0, 1, 2, 3, 4].map((i) => rows.map((r) => r[1][i]));
  const session = { start: s(NEWEST), end: s(NEWEST) + 6.5 * 3600 };
  const meta = { symbol, gmtoffset: symbol === "ZZZZ" ? -18_000 : 32_400, regularMarketPrice: price ?? value(nr(NEWEST))[3], regularMarketTime: last, dataGranularity: granularity, currentTradingPeriod: { regular: session } };
  return new Response(JSON.stringify({ chart: { result: [{ meta, timestamp: rows.map((r) => r[0]), indicators: { quote: [{ open: q[0], high: q[1], low: q[2], close: q[3], volume: q[4] }] } }], error: null } }));
};

describe("the weekly and the monthly chart of a share (live-chart)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.resetModules();
  });

  // (by a variable: the app's own type check has no Deno)
  const INDEX = "../../supabase/functions/live-chart/index.ts";
  type Bar = { datetime: string; open: number; high: number; low: number; close: number; volume?: number };
  interface Out {
    ok: boolean;
    error?: string;
    read?: { candles: Bar[]; forming_open: string | null; next_close: string; now: { datetime: string }; dev25?: unknown };
    history?: { candles: Bar[] };
  }
  // (`refusedAt`: asked at that later time, Yahoo giving nothing by then)
  const asked = async (now: string, shape: Shape, bodies: { pair: string; interval: string; action?: string; refusedAt?: string }[]) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.parse(now));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    let handler: ((req: Request) => Promise<Response>) | null = null;
    vi.stubGlobal("Deno", { env: { get: (k: string) => `test-${k}` }, serve: (h: (req: Request) => Promise<Response>) => { handler = h; } });
    // (absent in the test DOM, always there in Deno)
    const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
    if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const u = String(url);
      if (u.includes("/auth/v1/user")) return new Response(JSON.stringify({ id: "a-user" }));
      if (!u.includes("finance/chart/")) return new Response("[]");
      urls.push(u.replace(/.*chart\//, "").replace(/&period2=\d+|&includePrePost=false/g, ""));
      return yahoo(u, shape);
    });
    vi.resetModules();
    await import(/* @vite-ignore */ INDEX);
    const out: Out[] = [];
    for (const { refusedAt, ...b } of bodies) {
      if (refusedAt) {
        vi.setSystemTime(Date.parse(refusedAt));
        shape = { ...shape, refused: /./ };
      }
      const res = await handler!(new Request("https://example.test/live-chart", { method: "POST", headers: { Authorization: "Bearer t" }, body: JSON.stringify({ action: "bars", ...b }) }));
      out.push(await res.json());
    }
    return { out, urls };
  };
  const both = (pair: string) => [{ pair, interval: "1week" }, { pair, interval: "1month" }];
  const last = <T,>(a: T[]) => a[a.length - 1];
  const single = (b: Bar) => ({ ...b, ...Object.fromEntries((["open", "high", "low", "close"] as const).map((k) => [k, Math.fround(b[k])])) });

  const WHILE = { ZZZZ: { now: "2026-12-29T18:00:00Z", priced: "2026-12-29T17:59:58Z" }, "9999.T": { now: "2026-12-29T04:00:00Z", priced: "2026-12-29T03:44:58Z" } };
  for (const pair of ["ZZZZ", "9999.T"] as const) {
    it(`${pair}: each bar is a whole week or month, and the newest holds every day of it so far`, async () => {
      const { now, priced } = WHILE[pair];
      const { out: [week, month], urls } = await asked(now, { priced }, both(pair));
      const w = week.read!;
      expect(last(w.candles)).toEqual({ datetime: "2026-12-28", ...over(["2026-12-28", NEWEST]) });
      // the week of a holiday, five days or four; its name is the Monday's either way
      const mondays = w.candles.map((c) => c.datetime);
      expect(mondays.slice(-3)).toEqual(["2026-12-14", "2026-12-21", "2026-12-28"]);
      expect(new Set(mondays.slice(1).map((m, i) => nr(m) - nr(mondays[i])))).toEqual(new Set([7]));
      for (const c of w.candles) expect(c).toEqual({ datetime: c.datetime, ...over(DAYS.filter((d) => inWeekOf(d, c.datetime))) });
      expect([w.forming_open, w.next_close, w.now.datetime]).toEqual(["2026-12-28T00:00:00.000Z", "2027-01-04T00:00:00.000Z", "2026-12-21"]);
      const m = month.read!;
      expect(last(m.candles)).toEqual({ datetime: "2026-12-01", ...over(DAYS.filter((d) => d.startsWith("2026-12"))) });
      expect(m.candles.slice(-3).map((c) => c.datetime)).toEqual(["2026-10-01", "2026-11-01", "2026-12-01"]);
      for (const c of m.candles) expect(c).toEqual({ datetime: c.datetime, ...over(DAYS.filter((d) => d.startsWith(c.datetime.slice(0, 7)))) });
      expect([m.forming_open, m.next_close, m.now.datetime]).toEqual(["2026-12-01T00:00:00.000Z", "2027-01-01T00:00:00.000Z", "2026-11-01"]);
      // one answer of days for the two
      expect(urls).toEqual([`${pair}?interval=1d&period1=946684800`]);
    });
  }

  it("days kept while Yahoo gives none are as old as they are: the week and the month that were forming in them are not called over", async () => {
    for (const pair of ["ZZZZ", "9999.T"] as const) {
      const { now, priced } = WHILE[pair];
      const later = "2027-01-04T18:00:00Z";
      const { out } = await asked(now, { priced }, [...both(pair), ...both(pair).map((b) => ({ ...b, refusedAt: later })), { ...both(pair)[0], action: "history", refusedAt: later }]);
      const newest = out.slice(0, 4).map(({ read }) => [last(read!.candles).datetime, read!.now.datetime, read!.forming_open !== null]);
      expect([pair, ...newest]).toEqual([pair, ["2026-12-28", "2026-12-21", true], ["2026-12-01", "2026-11-01", true], ["2026-12-21", "2026-12-21", false], ["2026-11-01", "2026-11-01", false]]);
      expect([pair, last(out[4].history!.candles).datetime]).toEqual([pair, "2026-12-21"]);
    }
  });

  it("what was before, for the reader who goes back: the weeks and months that are over", async () => {
    const { now, priced } = WHILE.ZZZZ;
    const { out: [week, month] } = await asked(now, { priced }, both("ZZZZ").map((b) => ({ ...b, action: "history" })));
    expect(last(week.history!.candles)).toMatchObject({ datetime: "2026-12-21" });
    expect(last(month.history!.candles)).toMatchObject({ datetime: "2026-11-01" });
  });

  it("a Tokyo share's come of the answer its daily chart has, made whole in the night, and without the 25-day method", async () => {
    const night = { priced: "2026-12-29T06:30:00Z", noClose: true };
    const { out: [week, month, day], urls } = await asked("2026-12-29T17:00:00Z", night, [...both("9999.T"), { pair: "9999.T", interval: "1day" }]);
    expect(last(week.read!.candles)).toEqual(single({ datetime: "2026-12-28", ...over(["2026-12-28", NEWEST]) }));
    expect(last(month.read!.candles)).toEqual(single({ datetime: "2026-12-01", ...over(DAYS.filter((d) => d.startsWith("2026-12"))) }));
    expect(last(day.read!.candles)).toMatchObject({ datetime: NEWEST });
    expect([week, month, day].map((x) => "dev25" in x.read!)).toEqual([false, false, true]);
    expect(urls).toHaveLength(1);
  });

  // (2026-12-29: from about 20:00 to 21:30 in New York the day's row had no close; from 21:40 on it had one again, in one share
  // of 38 another number than the last price)
  it("a share of New York closes its day, and the week and the month of it, where its own row does, that evening too; at the last price only while the row has no close", async () => {
    const own = value(nr(NEWEST))[3];
    const charts = [{ pair: "ZZZZ", interval: "1day" }, ...both("ZZZZ")];
    for (const [now, shape, close] of [
      ["2026-12-29T18:00:00Z", { priced: "2026-12-29T17:59:58Z" }, own], // 13:00, while it trades
      ["2026-12-29T22:30:00Z", {}, own], // 17:30
      ["2026-12-30T00:30:00Z", {}, own], // 19:30, the bar over
      ["2026-12-30T01:30:00Z", { noClose: true }, own + 1], // 20:30
      ["2026-12-30T03:00:00Z", {}, own], // 22:00
      ["2026-12-30T05:10:00Z", {}, own], // 0:10
      ["2026-12-30T03:00:00Z", { noRow: true }, own], // the row from the answer of that day alone
    ] as const) {
      const { out } = await asked(now, { priced: "2026-12-29T21:00:01Z", price: own + 1, ...shape }, charts);
      expect([now, ...out.map((o) => last(o.read!.candles).close)]).toEqual([now, close, close, close]);
      expect(out.map((o) => last(o.read!.candles).datetime)).toEqual([NEWEST, "2026-12-28", "2026-12-01"]);
      expect(out[0].read!.forming_open === null).toBe(now > "2026-12-30");
      vi.unstubAllGlobals();
    }
    // (Tokyo's row may be behind the price while it is that day in Japan)
    const { out: [jp] } = await asked("2026-12-29T09:00:00Z", { priced: "2026-12-29T06:30:00Z", price: own + 1 }, [{ pair: "9999.T", interval: "1day" }]);
    expect(last(jp.read!.candles).close).toBe(own + 1);
  });

  it("a share of New York keeps its daily chart's own answer; and without the long one, its weeks are of ten years", async () => {
    const { now, priced } = WHILE.ZZZZ;
    const { out: [, day], urls } = await asked(now, { priced }, [{ pair: "ZZZZ", interval: "1week" }, { pair: "ZZZZ", interval: "1day" }]);
    expect(last(day.read!.candles)).toMatchObject({ datetime: NEWEST });
    expect(urls).toEqual(["ZZZZ?interval=1d&period1=946684800", "ZZZZ?interval=1d&range=10y"]);
    vi.unstubAllGlobals();
    const { out: [week], urls: ten } = await asked(now, { priced, refused: /period1=/ }, [{ pair: "ZZZZ", interval: "1week" }]);
    expect(last(week.read!.candles)).toEqual({ datetime: "2026-12-28", ...over(["2026-12-28", NEWEST]) });
    expect(ten).toEqual(["ZZZZ?interval=1d&period1=946684800", "ZZZZ?interval=1d&range=10y"]);
    vi.unstubAllGlobals();
    const { out: [none] } = await asked(now, { priced, refused: /./ }, [{ pair: "ZZZZ", interval: "1month" }]);
    expect(none).toMatchObject({ ok: false, error: "feed_unavailable" });
  });
});
