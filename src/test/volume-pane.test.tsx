// 2026-12-17: the chart's volume pane. The owner: 「出来高表示するやつ…ちょっとそれ追加してほしい。チャートに。」; told
// that the pairs and gold have no volume, 「FX・金は代わりを出す」. So a share's pane is Yahoo's volume (carried by
// live-chart v21), and a pair's or gold's is each bar's range (high − low), named as the range, not volume.
// Every number here is made up (the symbols ZZZZ and 9999.T are not real shares).
import { describe, it, expect, vi, afterEach } from "vitest";
import { render as rtlRender, screen, fireEvent, within, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import PriceChart from "../components/PriceChart";
import { CHART_PREFS_DEFAULTS, CHART_PREFS_KEY, chartPrefsFrom, getChartPrefs, resetChartPrefsCache, storedChartPrefs } from "../lib/chartPrefs";
import { compactCount, groupedCount, volumePaneTop, volumePaneUp, volumePaneValues } from "../lib/volumePane";
import { normalizeLiveRead } from "../lib/liveChart";
import type { NumericCandle } from "../lib/types";
import { parseYahooChart } from "../../supabase/functions/live-chart/stocks";
import { fallbackRead, historyOfBars } from "../../supabase/functions/live-chart/logic";

const render = (ui: ReactElement, locale: "ja" | "en" = "ja"): RenderResult => rtlRender(<LocaleProvider initial={locale}>{ui}</LocaleProvider>);

afterEach(() => {
  localStorage.clear();
  resetChartPrefsCache();
});

const sec = (iso: string) => Date.parse(iso) / 1000;
// a made-up Yahoo chart answer for ZZZZ: its session 14:30–21:00 UTC on 2026-12-01
const yahoo = (iso: string[], q: { open: number[]; high: number[]; low: number[]; close: number[]; volume: unknown[] }, meta: Record<string, unknown> = {}) => ({
  chart: {
    result: [{
      meta: { symbol: "ZZZZ", gmtoffset: -18000, currentTradingPeriod: { regular: { start: sec("2026-12-01T14:30:00Z"), end: sec("2026-12-01T21:00:00Z") } }, ...meta },
      timestamp: iso.map(sec),
      indicators: { quote: [q] },
    }],
    error: null,
  },
});
const at = (hhmm: string[]) => hhmm.map((h) => `2026-12-01T${h}:00Z`);
const flat = (n: number, p = 10) => ({ open: Array(n).fill(p), high: Array(n).fill(p + 1), low: Array(n).fill(p - 1), close: Array(n).fill(p) });
const AFTER = Date.parse("2026-12-02T12:00:00Z");

describe("the parse keeps each share bar's volume (live-chart/stocks.ts parseYahooChart)", () => {
  it("keeps Yahoo's volume on each bar, none where it is null, and adds the closing point's to the bar it joins", () => {
    // 14:30, 15:30, 16:30 (no volume), 17:30, and the session's closing point at 21:00, joined to the 17:30 bar
    const body = yahoo(at(["14:30", "15:30", "16:30", "17:30", "21:00"]), { ...flat(5), volume: [100, 250, null, 40, 60] });
    const bars = parseYahooChart("ZZZZ", body, "1h", AFTER)!.bars;
    expect(bars.map((b) => b.datetime)).toEqual(["14:30", "15:30", "16:30", "17:30"].map((h) => `2026-12-01 ${h}:00`));
    expect(bars.map((b) => b.volume)).toEqual([100, 250, undefined, 100]);
    // absent, not 0
    expect("volume" in bars[2]).toBe(false);
  });

  it("a joined bar has no volume when either part has none (a sum with an unknown part is not known)", () => {
    const noBefore = parseYahooChart("ZZZZ", yahoo(at(["14:30", "15:30", "21:00"]), { ...flat(3), volume: [5, null, 7] }), "1h", AFTER)!.bars;
    expect(noBefore.map((b) => b.volume)).toEqual([5, undefined]);
    expect("volume" in noBefore[1]).toBe(false);
    const noPoint = parseYahooChart("ZZZZ", yahoo(at(["14:30", "15:30", "21:00"]), { ...flat(3), volume: [5, 9] }), "1h", AFTER)!.bars;
    expect(noPoint.map((b) => b.volume)).toEqual([5, undefined]);
    expect("volume" in noPoint[1]).toBe(false);
  });

  it("the price now inside the forming bar (volume 0) is joined with its 0; what is not a count of 0 or more is no volume", () => {
    const now = Date.parse("2026-12-01T16:21:00Z");
    const live = yahoo(["2026-12-01T14:30:00Z", "2026-12-01T15:30:00Z", "2026-12-01T16:20:39Z"], {
      open: [10, 11, 12], high: [11, 12.5, 12], low: [9.5, 10.5, 12], close: [11, 12.2, 12], volume: [30, 20, 0],
    });
    const bars = parseYahooChart("ZZZZ", live, "1h", now)!.bars;
    expect(bars).toEqual([
      { datetime: "2026-12-01 14:30:00", open: 10, high: 11, low: 9.5, close: 11, volume: 30 },
      { datetime: "2026-12-01 15:30:00", open: 11, high: 12.5, low: 10.5, close: 12, volume: 20 },
    ]);
    const odd = parseYahooChart("ZZZZ", yahoo(at(["14:30", "15:30", "16:30", "17:30"]), { ...flat(4), volume: [-5, "12", 0, 3.5] }), "1h", AFTER)!.bars;
    expect(odd.map((b) => b.volume)).toEqual([undefined, undefined, 0, 3.5]);
    // a day's bars keep theirs, one each (no point is joined on them)
    const days = parseYahooChart("ZZZZ", yahoo(["2026-11-30T14:30:00Z", "2026-12-01T14:30:00Z"], { ...flat(2), volume: [7000, 8000] }), "1day", AFTER)!.bars;
    expect(days.map((b) => [b.datetime, b.volume])).toEqual([["2026-11-30", 7000], ["2026-12-01", 8000]]);
  });

  it("the bars read carries it to the chart; a pair's read and every history carry none", () => {
    const body = yahoo(at(["14:30", "15:30", "16:30", "17:30", "21:00"]), { ...flat(5), volume: [100, 250, null, 40, 60] });
    const bars = parseYahooChart("ZZZZ", body, "1h", AFTER)!.bars;
    const read = fallbackRead("ZZZZ", "1h", bars, AFTER, { source: "yahoo", feed: "stock", fetchedAt: new Date(AFTER).toISOString() });
    expect(read.candles.map((c) => c.volume)).toEqual([100, 250, undefined, 100]);
    expect("volume" in read.candles[2]).toBe(false);
    // the same bars as another source's read (they never have a volume; were one there, it is not sent)
    const other = fallbackRead("USD/JPY", "1h", bars, AFTER, { source: "twelvedata", feed: "unavailable", fetchedAt: null });
    expect(other.candles.every((c) => !("volume" in c))).toBe(true);
    expect(JSON.stringify(other)).not.toContain("volume");
    // the history the client joins before the chart's candles carries none (the pane draws the chart's candles only)
    expect(JSON.stringify(historyOfBars("ZZZZ", "1h", bars, AFTER))).not.toContain("volume");
    // and the client keeps it as it came: a count of 0 or more, else none
    const client = normalizeLiveRead({
      ...read,
      candles: [
        { ...read.candles[0], volume: 10 },
        { ...read.candles[1], volume: 0 },
        { ...read.candles[2], volume: null },
        { ...read.candles[3], volume: -1 },
      ],
    })!;
    expect(client.candles.map((c) => c.volume)).toEqual([10, 0, undefined, undefined]);
    expect(client.candles.filter((c) => "volume" in c)).toHaveLength(2);
  });
});

describe("the pane's numbers (src/lib/volumePane.ts)", () => {
  const c = (o: number, h: number, l: number, cl: number, volume?: number): NumericCandle => ({ datetime: "2026-12-01 00:00:00", open: o, high: h, low: l, close: cl, ...(volume === undefined ? {} : { volume }) });
  it("a share's volume, a pair's or gold's high − low; the candle's own direction; the top of the bars on screen", () => {
    const cs = [c(10, 12, 9, 11, 500), c(11, 11.5, 10, 10.2), c(10.2, 10.2, 10.2, 10.2, 0)];
    expect(volumePaneValues(cs, true)).toEqual([500, null, 0]);
    // a pair's is the range even were a volume there
    expect(volumePaneValues(cs, false).map((v) => Number(v!.toFixed(6)))).toEqual([3, 1.5, 0]);
    expect(volumePaneUp(cs)).toEqual([true, false, true]);
    expect(volumePaneTop([5, null, 20, 3], 0, 4)).toBeCloseTo(20 * 1.08, 12);
    expect(volumePaneTop([5, null, 20, 3], 3, 4)).toBeCloseTo(3 * 1.08, 12);
    expect(volumePaneTop([null, 0], 0, 2)).toBe(1);
  });
  it("a count in full, and short for the axis", () => {
    expect([0, 999, 1234567, 12_345_678].map(groupedCount)).toEqual(["0", "999", "1,234,567", "12,345,678"]);
    expect([0, 950, 999.6, 12_345, 999_960, 4_500_000, 1_200_000_000].map(compactCount)).toEqual(["0", "950", "1.0K", "12.3K", "1.0M", "4.5M", "1.2B"]);
  });
});

const H = 3_600_000;
const T0 = Date.parse("2026-12-01T00:00:00Z");
const stamp = (i: number) => new Date(T0 + i * H).toISOString().slice(0, 19).replace("T", " ");
// made-up bars: every third falls, the others rise; a share's volume, none on `missing`
const bars = (n: number, base: number, step: number, opts: { volume?: (i: number) => number; missing?: number[] } = {}): NumericCandle[] =>
  Array.from({ length: n }, (_, i) => {
    const open = base + (i % 5) * step;
    const close = i % 3 === 0 ? open - step * 0.7 : open + step * 0.9;
    const high = Math.max(open, close) + step * (0.2 + (i % 4) * 0.1);
    const low = Math.min(open, close) - step * (0.3 + (i % 2) * 0.2);
    const c: NumericCandle = { datetime: stamp(i), open, high, low, close };
    if (opts.volume && !opts.missing?.includes(i)) c.volume = opts.volume(i);
    return c;
  });
const VOL = (i: number) => ((i * 37) % 11 + 1) * 1000 + i;
const on = () => {
  localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ volume: true }));
  resetChartPrefsCache();
};
const plotOf = (strip: Element) => {
  const h = Number(strip.getAttribute("viewBox")!.split(" ")[3]);
  return { top: 8, bottom: h - 6 };
};
const rects = () => [...screen.getByTestId("chart-volume-histogram").querySelectorAll("rect")];
const UP = "hsl(var(--success))";
const DOWN = "hsl(var(--destructive))";

describe("the pane on a share's chart", () => {
  it("draws one bar per candle with a volume, as high as its volume, in its candle's colour; none where there is no volume", () => {
    on();
    const missing = [5, 12, 39];
    const cs = bars(40, 50, 0.4, { volume: VOL, missing });
    render(<PriceChart candles={cs} pair="ZZZZ" />);
    const strip = screen.getByTestId("chart-volume");
    const rs = rects();
    const drawn = rs.map((r) => Number(r.getAttribute("data-i")));
    expect(drawn).toEqual(cs.map((_, i) => i).filter((i) => !missing.includes(i)));
    // each bar's height in proportion to its volume, the largest on screen 1/1.08 of the pane
    const p = plotOf(strip);
    const top = Math.max(...cs.map((c) => c.volume ?? 0)) * 1.08;
    for (const r of rs) {
      const i = Number(r.getAttribute("data-i"));
      expect(Number(r.getAttribute("height"))).toBeCloseTo((cs[i].volume! / top) * (p.bottom - p.top), 6);
      expect(Number(r.getAttribute("y")) + Number(r.getAttribute("height"))).toBeCloseTo(p.bottom, 6);
      expect(r.getAttribute("fill")).toBe(cs[i].close >= cs[i].open ? UP : DOWN);
    }
    // the taller bar is the larger volume, every pair of them
    const hs = rs.map((r) => [cs[Number(r.getAttribute("data-i"))].volume!, Number(r.getAttribute("height"))]);
    for (const [va, ha] of hs) for (const [vb, hb] of hs) if (va > vb) expect(ha).toBeGreaterThan(hb);
    // both colours are there
    expect(new Set(rs.map((r) => r.getAttribute("fill")))).toEqual(new Set([UP, DOWN]));
    // read at the last bar with a volume (the newest has none): in full, and short on the axis
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`出来高 ${groupedCount(cs[38].volume!)}`);
    expect(screen.getByTestId("chart-volume-tag").textContent).toBe(compactCount(cs[38].volume!));
    // the note says what it is, where it comes from, and the delay
    const note = screen.getByTestId("chart-volume-legend").textContent!;
    expect(note).toContain("出来高: 1本の足の間に売買された株数です。Yahoo Finance の公開データ");
    expect(note).toContain("Yahoo が出来高を出していない足には、棒を描きません。");
    expect(note).toContain("日本株の値段は、実際より約15分遅れています");
    expect(note).toContain("表示のみで、サインの判定には使っていません。");
  });

  it("is scaled to the bars on screen: a larger volume zoomed out of view does not shrink them", () => {
    on();
    const cs = bars(40, 50, 0.4, { volume: (i) => (i === 0 ? 1_000_000 : VOL(i)) });
    render(<PriceChart candles={cs} pair="9999.T" />);
    // all 40 on screen: the first bar is the largest
    const p = plotOf(screen.getByTestId("chart-volume"));
    const tallest = () => Math.max(...rects().map((r) => Number(r.getAttribute("height"))));
    expect(tallest()).toBeCloseTo((p.bottom - p.top) / 1.08, 6);
    expect(Number(rects().find((r) => r.getAttribute("data-i") === "1")!.getAttribute("height"))).toBeLessThan(1);
    fireEvent.click(screen.getByTestId("chart-zoom-in"));
    const shown = rects().map((r) => Number(r.getAttribute("data-i")));
    expect(shown).not.toContain(0);
    // the largest of those now on screen reaches as high
    const best = Math.max(...shown.map((i) => cs[i].volume!));
    expect(tallest()).toBeCloseTo((p.bottom - p.top) / 1.08, 6);
    const bestRect = rects().find((r) => cs[Number(r.getAttribute("data-i"))].volume === best)!;
    expect(Number(bestRect.getAttribute("height"))).toBeCloseTo((p.bottom - p.top) / 1.08, 6);
  });

  it("draws no bar for a share's forming bar, nor for those the prices started after the read; the reading is the last closed bar's", () => {
    on();
    const cs = bars(40, 50, 0.4, { volume: VOL });
    // the newest (forming) bar only
    const { unmount } = render(<PriceChart candles={cs} pair="ZZZZ" formingLast />);
    let drawn = rects().map((r) => Number(r.getAttribute("data-i")));
    expect(drawn).toEqual(cs.slice(0, 39).map((_, i) => i));
    expect(drawn).not.toContain(39);
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`出来高 ${groupedCount(cs[38].volume!)}`);
    expect(screen.getByTestId("chart-volume-tag").textContent).toBe(compactCount(cs[38].volume!));
    unmount();
    // the forming bar and two the prices started after the read: the last three have none
    render(<PriceChart candles={cs} pair="9999.T" formingLast unjudged={3} />);
    drawn = rects().map((r) => Number(r.getAttribute("data-i")));
    expect(drawn).toEqual(cs.slice(0, 37).map((_, i) => i));
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`出来高 ${groupedCount(cs[36].volume!)}`);
    const note = screen.getByTestId("chart-volume-legend").textContent!;
    expect(note).toContain("作られている途中の足（値段で始まった足も）には、出来高の棒を描きません。");
    expect(note).toContain("遅れた値段が届いて足が確定してから、その足の出来高の棒を描きます。");
    // (2026-12-30: of 535 one-hour bars of Tokyo's, 60 had another volume later on, their prices being the same)
    expect(note).toContain("出来高だけは、足が確定した後で変わることがあります（変わった分は、次に足を読み直した時に入ります）。");
  });

  it("a pair's forming bar keeps its range (it grows with the price)", () => {
    on();
    const cs = bars(40, 150, 0.05);
    render(<PriceChart candles={cs} pair="USD/JPY" formingLast unjudged={2} />);
    expect(rects().map((r) => Number(r.getAttribute("data-i")))).toContain(39);
    expect(rects()).toHaveLength(40);
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`値幅（高値−安値） ${(cs[39].high - cs[39].low).toFixed(3)}`);
  });

  it("a share with no volume on any bar draws no pane, and says so in its note", () => {
    on();
    render(<PriceChart candles={bars(30, 50, 0.4)} pair="ZZZZ" />);
    expect(screen.queryByTestId("chart-volume")).toBeNull();
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("Yahoo が出来高を出していない足には、棒を描きません。");
  });
});

describe("the pane on a pair's and gold's chart: the range, named as the range, not volume", () => {
  it("USD/JPY: each bar's high − low, read to the pair's decimals; listed and drawn as 値幅（高値−安値）", () => {
    on();
    // were a volume on a pair's bar (none comes), the pane is still the range
    const cs = bars(40, 150, 0.05, { volume: () => 999 });
    render(<PriceChart candles={cs} pair="USD/JPY" />);
    expect(screen.getByTestId("chart-overlay-name-volume").textContent).toBe("値幅（高値−安値）");
    const rs = rects();
    expect(rs).toHaveLength(40);
    const p = plotOf(screen.getByTestId("chart-volume"));
    const ranges = cs.map((c) => c.high - c.low);
    const top = Math.max(...ranges) * 1.08;
    rs.forEach((r, k) => {
      expect(Number(r.getAttribute("data-i"))).toBe(k);
      expect(Number(r.getAttribute("height"))).toBeCloseTo(Math.max(0.5, (ranges[k] / top) * (p.bottom - p.top)), 6);
      expect(r.getAttribute("fill")).toBe(cs[k].close >= cs[k].open ? UP : DOWN);
    });
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`値幅（高値−安値） ${ranges[39].toFixed(3)}`);
    expect(screen.getByTestId("chart-volume-tag").textContent).toBe(ranges[39].toFixed(3));
    const note = screen.getByTestId("chart-volume-legend").textContent!;
    expect(note).toContain("値幅（高値−安値）: 1本の足の高値から安値を引いた幅です。出来高ではありません。");
    expect(note).toContain("GMO コインと Twelve Data からは出来高が来ないため");
    expect(note).not.toContain("出来高: 1本の足の間に売買された株数");
  });

  it("gold: the range in dollars, to 2 decimals", () => {
    on();
    const cs = bars(30, 2000, 1.3);
    render(<PriceChart candles={cs} pair="XAU/USD" />);
    expect(screen.getByTestId("chart-overlay-name-volume").textContent).toBe("値幅（高値−安値）");
    expect(screen.getByTestId("chart-volume-reading").textContent).toBe(`値幅（高値−安値） ${(cs[29].high - cs[29].low).toFixed(2)}`);
    expect(rects()).toHaveLength(30);
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("金ならドル");
  });

  it("speaks English: Volume on a share, Range (high − low) on a pair, and says the range is not volume", () => {
    on();
    const { unmount } = render(<PriceChart candles={bars(30, 50, 0.4, { volume: VOL })} pair="ZZZZ" />, "en");
    expect(screen.getByTestId("chart-overlay-name-volume").textContent).toBe("Volume");
    expect(screen.getByTestId("chart-volume-reading").textContent).toMatch(/^Volume \d{1,3}(,\d{3})*$/);
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("Japanese prices lag the market by about 15 minutes");
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("No volume bar is drawn for the forming bar (nor for a bar the price started)");
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("a Japanese bar's volume bar is drawn once those late prices are in and the bar has closed");
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("The volume alone can still change after that; the change comes in when the bars are next read.");
    unmount();
    render(<PriceChart candles={bars(30, 1.1, 0.001)} pair="EUR/USD" />, "en");
    expect(screen.getByTestId("chart-overlay-name-volume").textContent).toBe("Range (high − low)");
    expect(screen.getByTestId("chart-volume-reading").textContent).toMatch(/^Range \(high − low\) \d\.\d{5}$/);
    expect(screen.getByTestId("chart-volume-legend").textContent).toContain("each bar's high minus its low. It is not volume.");
  });
});

describe("the switch", () => {
  it("is listed first under the price, off until switched on, and saved (in this browser and with the account)", () => {
    expect(CHART_PREFS_DEFAULTS.volume).toBe(false);
    expect(chartPrefsFrom({ volume: true }).volume).toBe(true);
    expect(chartPrefsFrom({ volume: "yes" }).volume).toBe(false);
    expect(chartPrefsFrom({}).volume).toBe(false);
    render(<PriceChart candles={bars(40, 150, 0.05)} rsi={Array(40).fill(50)} pair="USD/JPY" />);
    const group = screen.getByTestId("chart-group-oscillator");
    const keys = [...group.querySelectorAll("li")].map((li) => li.getAttribute("data-testid"));
    expect(keys[0]).toBe("chart-overlay-volume");
    expect(keys[1]).toBe("chart-overlay-rsi");
    expect(within(group).getByTestId("chart-toggle-volume").getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByTestId("chart-volume")).toBeNull();
    fireEvent.click(screen.getByTestId("chart-toggle-volume"));
    expect(getChartPrefs().volume).toBe(true);
    expect(JSON.parse(localStorage.getItem(CHART_PREFS_KEY)!).volume).toBe(true);
    // what the account's row (user_chart_prefs) is written from
    expect(storedChartPrefs(getChartPrefs()).volume).toBe(true);
    expect(screen.getByTestId("chart-volume")).toBeTruthy();
    // right under the price: before the RSI strip
    const volume = screen.getByTestId("chart-volume");
    expect(volume.compareDocumentPosition(screen.getByTestId("chart-rsi")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(screen.getByTestId("chart-toggle-volume"));
    expect(getChartPrefs().volume).toBe(false);
    expect(screen.queryByTestId("chart-volume")).toBeNull();
  });

  it("is locked with the other indicators on a plan without them, and not on the moving averages' chart", () => {
    on();
    const { unmount } = render(<PriceChart candles={bars(40, 50, 0.4, { volume: VOL })} pair="ZZZZ" indicatorsLocked />);
    expect(screen.getByTestId("chart-lock-volume")).toBeTruthy();
    expect(screen.queryByTestId("chart-toggle-volume")).toBeNull();
    expect(screen.queryByTestId("chart-volume")).toBeNull();
    expect(screen.queryByTestId("chart-volume-legend")).toBeNull();
    unmount();
    render(<PriceChart candles={bars(40, 50, 0.4, { volume: VOL })} pair="ZZZZ" maOnly />);
    expect(screen.queryByTestId("chart-overlay-name-volume")).toBeNull();
    expect(screen.queryByTestId("chart-volume")).toBeNull();
    // the saved choice is kept for the full chart
    expect(getChartPrefs().volume).toBe(true);
  });
});
