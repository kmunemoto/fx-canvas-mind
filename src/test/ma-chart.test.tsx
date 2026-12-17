import { describe, it, expect, vi, afterEach } from "vitest";
import { render as rtlRender, screen, fireEvent, waitFor, within, act, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import PriceChart from "../components/PriceChart";
import LiveChart from "../components/LiveChart";
import { CHART_PREFS_KEY, OVERLAY_DEFAULTS, chartPrefsFrom, getChartPrefs, resetChartPrefsCache, setChartPrefs } from "../lib/chartPrefs";
import { MA_DEEP_FROM, MA_DEFAULTS, maValues } from "../lib/emaLines";
import { normalizeLiveRead, type LiveRead } from "../lib/liveChart";
import { liveRead } from "../../supabase/functions/live-chart/logic";
import type { QuoteCandle } from "../../supabase/functions/track-outcomes/quotes";
import type { NumericCandle } from "../lib/types";

// #201: the owner's 「チャートに移動平均線を載せただけのシンプルなチャートも別で欲しい」 —
// under the live chart, its own pair and timeframe, the same three lines,
// locked without a plan (Light and up)

const render = (ui: ReactElement): RenderResult => rtlRender(<LocaleProvider initial="ja">{ui}</LocaleProvider>);

const M15 = 15 * 60_000;
const T0 = Date.parse("2026-09-01T00:00:00Z");
const stamp = (i: number) => new Date(T0 + i * M15).toISOString().slice(0, 19).replace("T", " ");
const walk = (n: number, seed = 11) => {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  let p = 150;
  return Array.from({ length: n }, (_, k) => {
    const open = p;
    p += (rnd() - 0.5) * 0.2;
    return { datetime: stamp(k), open, close: p, high: Math.max(open, p) + rnd() * 0.05, low: Math.min(open, p) - rnd() * 0.05 };
  });
};
const quotes = (n: number): QuoteCandle[] =>
  walk(n).map((c) => {
    const iso = new Date(Date.parse(c.datetime.replace(" ", "T") + "Z")).toISOString();
    const side = (d: number) => ({ datetime: iso, open: c.open + d, high: c.high + d, low: c.low + d, close: c.close + d });
    return { datetime: iso, bid: side(-0.002), ask: side(0.002) };
  });
const NOW = T0 + 259 * M15 + 60_000;
const read = normalizeLiveRead(liveRead("USD/JPY", "15min", quotes(260), NOW))!;
const readFor = (pair: string, interval: string): LiveRead => ({ ...read, pair, interval, nextClose: new Date(Date.now() + 600_000).toISOString() });
// and with a signal of each rule on it
const marked = (): LiveRead => {
  const n = read.candles.length;
  const at = (i: number, rule: string, side: "BUY" | "SELL") => {
    const e = read.candles[i].close;
    return { datetime: read.candles[i].datetime, barsAgo: n - 1 - i, side, rule, level: null, entry: e, stop: e - 0.1, target: e + 0.2, stop_atr: null, outcome: "open" as const, bars: null, mfe_r: null };
  };
  const ga = at(n - 4, "gainz", "BUY");
  const rs = at(n - 20, "rsi_sar", "SELL");
  return { ...readFor("USD/JPY", "15min"), marks: [rs, ga], latest: { rsiSar: rs, gainz: ga } };
};
// the bars before the chart's, joined to them (the history every chart reads)
const firstAt = (Date.parse(read.candles[0].datetime.replace(" ", "T") + "Z") - T0) / M15;
const before = (n: number): NumericCandle[] => [...walk(n, 31).map((c, k) => ({ ...c, datetime: stamp(firstAt - n + k) })), ...read.candles.slice(0, -1)];
// the switches listed (not the list, its fold or legend)
const LISTED = /^chart-overlay-(?!list$|fold$|legend$)[a-zA-Z0-9]+$/;
// what the moving averages' chart lists: the three lines (#291: and the
// owner's video's way, among the signals, listed first)
// #393 and #394: the horizontal zones ③ and the trend lines ① ② ④ are on every chart, this one too
const MA_LISTED = ["chart-overlay-sweepx", "chart-overlay-ema50", "chart-overlay-ema200", "chart-overlay-ma3", "chart-overlay-srZones", "chart-overlay-trendGuide"];

// every indicator, strip and drawing saved on
const ALL_ON = {
  rsi: true,
  stoch: true,
  pctB: true,
  rci: true,
  // #396
  cci: true,
  willR: true,
  maDev: true,
  blsh: true,
  macd: true,
  adx: true,
  // 2026-12-17: the volume pane (on a pair, the range)
  volume: true,
  overlays: Object.fromEntries(Object.keys(OVERLAY_DEFAULTS).map((k) => [k, true])),
};
// what is drawn for each of the others
const OTHERS = [
  "chart-kalman",
  "chart-supertrend",
  "chart-utbot",
  "chart-zoneshift",
  "chart-qtrend",
  "chart-ichimoku",
  "chart-macross",
  "chart-ultra",
  "chart-zltema",
  "chart-trendlines",
  "chart-stoch-form",
  "chart-stoch-reading",
  "chart-pctb-legend",
  "chart-rci-legend",
  // #396
  "chart-cci",
  "chart-willr",
  "chart-madev",
  "chart-cci-legend",
  "chart-willr-legend",
  "chart-madev-legend",
  // 2026-12-17
  "chart-volume",
  "chart-volume-legend",
  "chart-blsh-legend",
  "chart-macd-legend",
  "chart-adx-legend",
  "chart-kalman-legend",
  "chart-qtrend-legend",
  "chart-ultra-legend",
  "chart-macross-legend",
];

afterEach(() => {
  localStorage.clear();
  resetChartPrefsCache();
});

describe("#201 the chart with the moving averages alone", () => {
  it("draws the three lines and nothing else of what is saved on, and lists the three only (the saved choices kept)", () => {
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify(ALL_ON));
    resetChartPrefsCache();
    const candles = walk(400);
    // the full chart draws the others (so their absence below is the switch's doing)
    const full = render(<PriceChart candles={candles} pair="USD/JPY" />);
    const drawnOnFull = OTHERS.filter((id) => screen.queryByTestId(id));
    expect(drawnOnFull.length).toBeGreaterThanOrEqual(10);
    full.unmount();

    render(<PriceChart candles={candles} pair="USD/JPY" maOnly />);
    for (const k of ["ema50", "ema200", "ma3"]) expect(screen.getByTestId(`chart-${k}-line`)).toBeTruthy();
    for (const id of drawnOnFull) expect(screen.queryByTestId(id)).toBeNull();
    const listed = within(screen.getByTestId("chart-overlay-list"))
      .queryAllByTestId(LISTED)
      .map((el) => el.getAttribute("data-testid"));
    expect(listed).toEqual(MA_LISTED);
    // the saved choices are as they were, for the full chart
    const kept = chartPrefsFrom(JSON.parse(localStorage.getItem(CHART_PREFS_KEY)!));
    expect(kept.stoch && kept.macd && kept.overlays.qTrend && kept.overlays.ultra && kept.overlays.zoneShift).toBe(true);
    // #396: the three new strips were drawn on the full chart, and are kept on for it
    for (const id of ["chart-cci", "chart-willr", "chart-madev"]) expect(drawnOnFull).toContain(id);
    expect(kept.cci && kept.willR && kept.maDev).toBe(true);
    // 2026-12-17: and the volume pane (the range, on this pair)
    for (const id of ["chart-volume", "chart-volume-legend"]) expect(drawnOnFull).toContain(id);
    expect(kept.volume).toBe(true);
  });

  it("a line switched off here is off on every chart; the others saved on stay on", () => {
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify(ALL_ON));
    resetChartPrefsCache();
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly />);
    fireEvent.click(screen.getByTestId("chart-toggle-ema200"));
    expect(screen.queryByTestId("chart-ema200-line")).toBeNull();
    const kept = getChartPrefs();
    expect(kept.overlays.ema200).toBe(false);
    expect(kept.overlays.qTrend && kept.overlays.kalman && kept.overlays.ema50 && kept.overlays.ma3 && kept.stoch && kept.blsh).toBe(true);
  });

  it("the lines' numbers from their gear are the ones every chart draws", () => {
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly />);
    fireEvent.click(screen.getByTestId("chart-settings-ma3"));
    fireEvent.click(screen.getByTestId("chart-ma-3-type-SMA"));
    fireEvent.change(screen.getByTestId("chart-ma-3-period"), { target: { value: "30" } });
    expect(getChartPrefs().maLines[2]).toEqual({ period: 30, type: "SMA" });
    expect(screen.getByTestId("chart-overlay-name-ma3").textContent).toBe("SMA 30");
  });

  it("in full screen, the settings sheet has the three lines and their numbers, not the stochastic's", () => {
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly />);
    fireEvent.click(screen.getByTestId("chart-fullscreen"));
    fireEvent.click(screen.getByTestId("chart-sheet-settings-open"));
    const sheet = screen.getByTestId("chart-settings");
    const listed = within(sheet)
      .queryAllByTestId(LISTED)
      .map((el) => el.getAttribute("data-testid"));
    expect(listed).toEqual(MA_LISTED);
    expect(within(sheet).getByTestId("chart-ma-form")).toBeTruthy();
    expect(within(sheet).queryByTestId("chart-stoch-form")).toBeNull();
  });

  it("its notes say nothing of what it does not draw: no GC / DC lines read deep, no free signals, RSI or SAR", () => {
    const deep = { bars: null, status: "loading" as const };
    const full = render(<PriceChart candles={walk(300)} pair="USD/JPY" deepHistory={deep} />);
    fireEvent.click(screen.getByTestId("chart-info-ema50"));
    expect(screen.getByTestId("chart-info-text-ema50").textContent).toContain("（GC・DC に使う線を含む）");
    full.unmount();
    const ma = render(<PriceChart candles={walk(300)} pair="USD/JPY" deepHistory={deep} maOnly />);
    fireEvent.click(screen.getByTestId("chart-info-ema50"));
    const note = screen.getByTestId("chart-info-text-ema50").textContent!;
    expect(note).toContain("ふだん読む足では足りない線がオンの間は、画面より前の足を深く読みます");
    expect(note).not.toContain("GC・DC");
    ma.unmount();
    // locked
    const lockedFull = render(<PriceChart candles={walk(300)} pair="USD/JPY" indicatorsLocked />);
    expect(screen.getByTestId("chart-sheet-locked-note").textContent).toContain("売買サインと RSI・パラボリックSAR は無料で表示できます");
    lockedFull.unmount();
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly indicatorsLocked />);
    expect(screen.getByTestId("chart-sheet-locked-note").textContent).toBe("🔒 の移動平均線・流動性狩り＋EMAクロスの印・水平の帯③・トレンドライン①②④は Light プラン（月額2,980円）で使えます。");
  });

  it("with the three lines off, says nothing is being read for them", () => {
    setChartPrefs({ overlays: { ...getChartPrefs().overlays, ema50: false, ema200: false, ma3: false } });
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly zoneShiftHistory={{ bars: null, status: "loading" }} />);
    fireEvent.click(screen.getByTestId("chart-info-ema50"));
    expect(screen.getByTestId("chart-info-text-ema50").textContent).not.toContain("読み込み中");
  });

  it("two full screens open at once give the page its scroll back however they close, each leaving the browser's full screen of its own only", () => {
    const proto = HTMLElement.prototype as unknown as { requestFullscreen?: () => Promise<void> };
    const had = { request: proto.requestFullscreen, exit: document.exitFullscreen };
    const native: { el: Element | null } = { el: null };
    Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => native.el });
    proto.requestFullscreen = function (this: HTMLElement) {
      native.el = this;
      return Promise.resolve();
    };
    const exit = vi.fn(() => {
      native.el = null;
      return Promise.resolve();
    });
    document.exitFullscreen = exit;
    try {
      document.body.style.overflow = "auto";
      render(
        <>
          <div data-testid="a"><PriceChart candles={walk(120)} pair="USD/JPY" /></div>
          <div data-testid="b"><PriceChart candles={walk(120)} pair="EUR/JPY" maOnly /></div>
        </>,
      );
      fireEvent.click(within(screen.getByTestId("a")).getByTestId("chart-fullscreen"));
      const first = screen.getByTestId("chart-fullscreen-overlay");
      expect(native.el).toBe(first);
      fireEvent.click(within(screen.getByTestId("b")).getByTestId("chart-fullscreen"));
      expect(screen.getAllByTestId("chart-fullscreen-overlay")).toHaveLength(2);
      expect(document.body.style.overflow).toBe("hidden");
      // the second closed first: the first's browser full screen stays
      fireEvent.click(screen.getAllByTestId("chart-fullscreen-close")[1]);
      expect(exit).not.toHaveBeenCalled();
      expect(native.el).toBe(first);
      expect(document.body.style.overflow).toBe("hidden");
      fireEvent.click(screen.getByTestId("chart-fullscreen-close"));
      expect(exit).toHaveBeenCalledTimes(1);
      expect(document.body.style.overflow).toBe("auto");
      // and in the other order
      fireEvent.click(within(screen.getByTestId("a")).getByTestId("chart-fullscreen"));
      fireEvent.click(within(screen.getByTestId("b")).getByTestId("chart-fullscreen"));
      fireEvent.click(screen.getAllByTestId("chart-fullscreen-close")[0]);
      expect(document.body.style.overflow).toBe("hidden");
      fireEvent.click(screen.getByTestId("chart-fullscreen-close"));
      expect(document.body.style.overflow).toBe("auto");
    } finally {
      proto.requestFullscreen = had.request;
      document.exitFullscreen = had.exit;
      delete (document as unknown as { fullscreenElement?: Element }).fullscreenElement;
      document.body.style.overflow = "";
    }
  });

  it("locked: the three (and ③, ① ② ④) listed with 🔒 and none drawn, nothing else listed", () => {
    const onLocked = vi.fn();
    render(<PriceChart candles={walk(300)} pair="USD/JPY" maOnly indicatorsLocked onLockedIndicator={onLocked} />);
    expect(screen.queryByTestId("chart-ema")).toBeNull();
    expect(screen.queryByTestId("chart-sweepx")).toBeNull();
    expect(screen.getByTestId("chart-lock-sweepx")).toBeTruthy();
    const listed = within(screen.getByTestId("chart-overlay-list"))
      .queryAllByTestId(LISTED)
      .map((el) => el.getAttribute("data-testid"));
    expect(listed).toEqual(MA_LISTED);
    for (const k of ["ema50", "ema200", "ma3"]) expect(screen.queryByTestId(`chart-settings-${k}`)).toBeNull();
    fireEvent.click(screen.getByTestId("chart-lock-ma3"));
    expect(onLocked).toHaveBeenCalledTimes(1);
  });
});

describe("#201 the moving averages' chart beside the live chart", () => {
  const chart = (mode: "full" | "ma", over: Partial<Parameters<typeof LiveChart>[0]> = {}) => (
    <LiveChart
      mode={mode}
      loadBars={async (pair: string, interval: string) => readFor(pair, interval)}
      loadTicks={async () => ({})}
      loadHistory={async () => before(580)}
      loadDow={async () => []}
      indicatorsAllowed
      {...over}
    />
  );

  it("is titled as its own, with no signals, views, notices of the signals or drawing tools", async () => {
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify(ALL_ON));
    resetChartPrefsCache();
    // the live chart draws the signals and says them (so their absence below is the mode's doing)
    const full = render(chart("full", { loadBars: async () => marked() }));
    await waitFor(() => expect(screen.getByTestId("live-signals")).toBeTruthy());
    expect(document.querySelectorAll("[data-rule]").length).toBeGreaterThan(0);
    for (const id of ["live-views", "live-latest", "live-note", "chart-draw-open", "chart-signal-legend"]) expect(screen.getByTestId(id)).toBeTruthy();
    full.unmount();
    render(chart("ma", { loadBars: async () => marked() }));
    const card = screen.getByTestId("ma-chart");
    expect(within(card).getByRole("heading").textContent).toBe("移動平均線チャート");
    await waitFor(() => expect(within(card).getByTestId("ma-chart-note")).toBeTruthy());
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("上のリアルタイムチャートと共通");
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("水平の帯③・トレンドライン①②④の表示のオンオフは、上のリアルタイムチャートと共通です");
    for (const id of ["live-views", "live-signals", "live-latest", "live-note", "live-dow", "live-recommended-fold", "chart-draw-open", "chart-signal-legend", "chart-position-legend", "chart-sar"]) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(document.querySelectorAll("[data-rule]").length).toBe(0);
    // nor any other indicator saved on, and only the three listed
    for (const id of OTHERS) expect(screen.queryByTestId(id)).toBeNull();
    const listed = within(screen.getByTestId("chart-overlay-list"))
      .queryAllByTestId(LISTED)
      .map((el) => el.getAttribute("data-testid"));
    expect(listed).toEqual(MA_LISTED);
    expect(screen.queryAllByTestId(/^chart-(signal|position|marker|exit)-/)).toEqual([]);
    expect(screen.getByTestId("chart-ema50-line")).toBeTruthy();
    expect(screen.getByTestId("live-pairs")).toBeTruthy();
    expect(screen.getByTestId("live-intervals")).toBeTruthy();
  });

  it("keeps its own pair and timeframe: chosen on either chart, the other stays where it is", async () => {
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ live: { pair: "EUR/JPY", interval: "1h", view: "both" }, maLive: { pair: "GBP/JPY", interval: "4h", view: null } }));
    resetChartPrefsCache();
    const loads: string[] = [];
    const loadBars = (who: string) => async (pair: string, interval: string) => {
      loads.push(`${who} ${pair} ${interval}`);
      return readFor(pair, interval);
    };
    render(
      <>
        {chart("full", { loadBars: loadBars("full") })}
        {chart("ma", { loadBars: loadBars("ma") })}
      </>,
    );
    const full = screen.getByTestId("live-chart");
    const ma = screen.getByTestId("ma-chart");
    await waitFor(() => expect(loads).toEqual(expect.arrayContaining(["full EUR/JPY 1h", "ma GBP/JPY 4h"])));
    expect(within(full).getByTestId("live-pair-EUR/JPY").getAttribute("aria-selected")).toBe("true");
    expect(within(ma).getByTestId("live-pair-GBP/JPY").getAttribute("aria-selected")).toBe("true");

    fireEvent.click(within(ma).getByTestId("live-pair-AUD/JPY"));
    fireEvent.click(within(ma).getByTestId("live-interval-5min"));
    await waitFor(() => expect(loads).toContain("ma AUD/JPY 5min"));
    expect(getChartPrefs().maLive).toEqual({ pair: "AUD/JPY", interval: "5min", view: null });
    expect(getChartPrefs().live).toEqual({ pair: "EUR/JPY", interval: "1h", view: "both" });
    expect(within(full).getByTestId("live-pair-EUR/JPY").getAttribute("aria-selected")).toBe("true");
    expect(within(full).getByTestId("live-interval-1h").getAttribute("aria-selected")).toBe("true");
    expect(loads.filter((x) => x.startsWith("full ") && !x.startsWith("full EUR/JPY 1h"))).toEqual([]);

    fireEvent.click(within(full).getByTestId("live-pair-USD/JPY"));
    await waitFor(() => expect(loads).toContain("full USD/JPY 1h"));
    expect(getChartPrefs().maLive).toEqual({ pair: "AUD/JPY", interval: "5min", view: null });
    expect(within(ma).getByTestId("live-pair-AUD/JPY").getAttribute("aria-selected")).toBe("true");
    expect(within(ma).getByTestId("live-interval-5min").getAttribute("aria-selected")).toBe("true");
  });

  it("opens on the first pair and the base timeframe when nothing of its own is kept, whatever the live chart's", async () => {
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ live: { pair: "EUR/JPY", interval: "1h", view: "both" } }));
    resetChartPrefsCache();
    const loadBars = vi.fn(async (pair: string, interval: string) => readFor(pair, interval));
    render(chart("ma", { loadBars }));
    await waitFor(() => expect(loadBars).toHaveBeenCalled());
    // (#138: the base timeframe, 4h)
    expect(loadBars.mock.calls[0]).toEqual(["USD/JPY", "4h"]);
  });

  it("an account's pair and timeframe for it, arriving after it opened, are shown on it alone", async () => {
    const loads: string[] = [];
    const loadBars = (who: string) => async (pair: string, interval: string) => {
      loads.push(`${who} ${pair} ${interval}`);
      return readFor(pair, interval);
    };
    render(
      <>
        {chart("full", { loadBars: loadBars("full") })}
        {chart("ma", { loadBars: loadBars("ma") })}
      </>,
    );
    await waitFor(() => expect(loads).toEqual(expect.arrayContaining(["full USD/JPY 4h", "ma USD/JPY 4h"])));
    setChartPrefs({ maLive: { pair: "CHF/JPY", interval: "1day", view: null } });
    await waitFor(() => expect(loads).toContain("ma CHF/JPY 1day"));
    expect(loads.filter((x) => x.startsWith("full "))).toEqual(["full USD/JPY 4h"]);
  });

  it("shares the three lines with the live chart: a number changed on one is drawn on both", async () => {
    render(
      <>
        {chart("full", { defaultInterval: "15min" })}
        {chart("ma", { defaultInterval: "15min" })}
      </>,
    );
    const full = screen.getByTestId("live-chart");
    const ma = screen.getByTestId("ma-chart");
    await waitFor(() => expect(within(ma).getByTestId("chart-ma3-line")).toBeTruthy());
    await waitFor(() => expect(within(full).getByTestId("chart-ma3-line")).toBeTruthy());
    fireEvent.click(within(ma).getByTestId("chart-overlay-fold"));
    fireEvent.click(within(ma).getByTestId("chart-settings-ma3"));
    fireEvent.change(within(ma).getByTestId("chart-ma-3-period"), { target: { value: "30" } });
    const all = [...before(580).slice(0, -(read.candles.length - 1)), ...read.candles];
    const want = `EMA 30 ${(maValues(all.map((c) => c.close), { period: 30, type: "EMA" }).at(-1) as number).toFixed(3)}`;
    await waitFor(() => expect(within(ma).getByTestId("chart-legend-ma3").textContent).toBe(want));
    expect(within(full).getByTestId("chart-legend-ma3").textContent).toBe(want);
    // and switched off on the live chart, off on this one
    fireEvent.click(within(full).getByTestId("chart-overlay-fold"));
    fireEvent.click(within(full).getByTestId("chart-toggle-ma3"));
    await waitFor(() => expect(within(ma).queryByTestId("chart-ma3-line")).toBeNull());
  });

  it("reads the bars before its own for its lines alone (#291: or the video's way's marks): not for the others saved on, nor Dow theory", async () => {
    const off = { ema50: false, ema200: false, ma3: false, sweepx: false };
    const cases: Array<[string, Record<string, boolean>, boolean]> = [
      ["all on", {}, true],
      ["the lines and the marks off", off, false],
      ["the marks alone on", { ...off, sweepx: true }, true],
    ];
    for (const [, over, linesOn] of cases) {
      localStorage.clear();
      localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ ...ALL_ON, overlays: { ...ALL_ON.overlays, ...over } }));
      resetChartPrefsCache();
      const loadBars = vi.fn(async (pair: string, interval: string) => readFor(pair, interval));
      const loadHistory = vi.fn(async (): Promise<NumericCandle[]> => []);
      const loadDeepHistory = vi.fn(async () => ({ bars: [] as NumericCandle[], complete: true }));
      const loadDow = vi.fn(async () => []);
      const { unmount } = render(chart("ma", { defaultInterval: "15min", loadBars, loadHistory, loadDeepHistory, loadDow }));
      await waitFor(() => expect(loadBars).toHaveBeenCalled());
      if (linesOn) await waitFor(() => expect(loadHistory).toHaveBeenCalledWith("USD/JPY", "15min"));
      await new Promise((r) => setTimeout(r, 50));
      if (!linesOn) expect(loadHistory).not.toHaveBeenCalled();
      // (Zero-lag TEMA is saved on; its deep read is the full chart's)
      expect(loadDow).not.toHaveBeenCalled();
      if (!linesOn) expect(loadDeepHistory).not.toHaveBeenCalled();
      unmount();
    }
  });

  it("reads the deep history for a line longer than MA_DEEP_FROM, not for Zero-lag TEMA saved on", async () => {
    for (const period of [MA_DEEP_FROM, MA_DEEP_FROM + 100]) {
      localStorage.clear();
      localStorage.setItem(
        CHART_PREFS_KEY,
        // (#291: the video's way's marks off; they read deep of their own, below)
        JSON.stringify({ overlays: { zlTema: true, sweepx: false }, maLines: [MA_DEFAULTS[0], MA_DEFAULTS[1], { period, type: "SMA" }] }),
      );
      resetChartPrefsCache();
      // enough bars before the chart's for the defaults' EMA 200
      const common = before(580);
      const loadBars = vi.fn(async (pair: string, interval: string) => readFor(pair, interval));
      const loadDeepHistory = vi.fn(async () => ({ bars: [] as NumericCandle[], complete: true }));
      const { unmount } = render(chart("ma", { defaultInterval: "15min", loadBars, loadHistory: async () => common, loadDeepHistory }));
      await waitFor(() => expect(screen.getByTestId("chart-ema200-line")).toBeTruthy());
      if (period > MA_DEEP_FROM) await waitFor(() => expect(loadDeepHistory).toHaveBeenCalledWith("USD/JPY", "15min"));
      else {
        await new Promise((r) => setTimeout(r, 50));
        expect(loadDeepHistory).not.toHaveBeenCalled();
      }
      unmount();
    }
  });

  it("not for the golden and dead crosses' lines (the live chart's): a long line 1 switched off is not read deep for here", async () => {
    for (const mode of ["full", "ma"] as const) {
      localStorage.clear();
      localStorage.setItem(
        CHART_PREFS_KEY,
        JSON.stringify({ overlays: { maCross: true, ema50: false, sweepx: false }, maLines: [{ period: MA_DEEP_FROM + 100, type: "EMA" }, MA_DEFAULTS[1], MA_DEFAULTS[2]] }),
      );
      resetChartPrefsCache();
      const loadDeepHistory = vi.fn(async () => ({ bars: [] as NumericCandle[], complete: true }));
      const { unmount } = render(chart(mode, { defaultInterval: "15min", loadDeepHistory }));
      await waitFor(() => expect(screen.getByTestId("chart-ema200-line")).toBeTruthy());
      if (mode === "full") await waitFor(() => expect(loadDeepHistory).toHaveBeenCalledWith("USD/JPY", "15min"));
      else {
        await new Promise((r) => setTimeout(r, 50));
        expect(loadDeepHistory).not.toHaveBeenCalled();
      }
      unmount();
    }
  });

  it("#291: reads the deep history for the video's way's marks while fewer than 599 bars are before the chart's first (the email judges on 600), whatever the lines", async () => {
    for (const [sweepx, n, deep] of [
      [true, 580, true],
      [true, 700, false],
      [false, 580, false],
    ] as const) {
      localStorage.clear();
      localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ overlays: { sweepx } }));
      resetChartPrefsCache();
      const common = before(n);
      const loadDeepHistory = vi.fn(async () => ({ bars: [] as NumericCandle[], complete: true }));
      const { unmount } = render(chart("ma", { defaultInterval: "15min", loadHistory: async () => common, loadDeepHistory }));
      await waitFor(() => expect(screen.getByTestId("chart-ema200-line")).toBeTruthy());
      if (deep) await waitFor(() => expect(loadDeepHistory).toHaveBeenCalledWith("USD/JPY", "15min"));
      else {
        await new Promise((r) => setTimeout(r, 50));
        expect(loadDeepHistory, `${sweepx} ${n}`).not.toHaveBeenCalled();
      }
      unmount();
    }
  });

  it("#387: reads the deep history for the video's EMA 20 / 200 way on the full chart while fewer than 599 bars are before the chart's first, not on the moving averages' chart", async () => {
    for (const [mode, emaReturn, n, deep] of [
      ["full", true, 580, true],
      ["full", true, 700, false],
      ["full", false, 580, false],
      ["ma", true, 580, false],
    ] as const) {
      localStorage.clear();
      localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ overlays: { emaReturn, sweepx: false } }));
      resetChartPrefsCache();
      const common = before(n);
      const loadDeepHistory = vi.fn(async () => ({ bars: [] as NumericCandle[], complete: true }));
      const { unmount } = render(chart(mode, { defaultInterval: "15min", loadHistory: async () => common, loadDeepHistory }));
      await waitFor(() => expect(screen.getByTestId("chart-ema200-line")).toBeTruthy());
      if (deep) await waitFor(() => expect(loadDeepHistory).toHaveBeenCalledWith("USD/JPY", "15min"));
      else {
        await new Promise((r) => setTimeout(r, 50));
        expect(loadDeepHistory, `${mode} ${emaReturn} ${n}`).not.toHaveBeenCalled();
      }
      unmount();
    }
  });

  it("a phone turned on its side opens the live chart alone in full screen; upright again, the page scrolls", async () => {
    const original = window.matchMedia;
    const side = { on: false };
    const listeners = new Set<() => void>();
    window.matchMedia = ((query: string) => ({
      get matches() {
        return query.includes("landscape") && side.on;
      },
      media: query,
      onchange: null,
      addEventListener: (_: string, f: () => void) => listeners.add(f),
      removeEventListener: (_: string, f: () => void) => listeners.delete(f),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => true,
    })) as unknown as typeof window.matchMedia;
    try {
      render(
        <>
          {chart("full", { defaultInterval: "15min" })}
          {chart("ma", { defaultInterval: "15min" })}
        </>,
      );
      await waitFor(() => expect(within(screen.getByTestId("ma-chart")).getByTestId("chart-ema50-line")).toBeTruthy());
      // the sideways sentence on the live chart's note only
      expect(within(screen.getByTestId("live-chart")).getByTestId("chart-gesture-note").textContent).toContain("スマホを横にすると全画面で開きます");
      expect(within(screen.getByTestId("ma-chart")).getByTestId("chart-gesture-note").textContent).not.toContain("横にすると");
      side.on = true;
      act(() => listeners.forEach((f) => f()));
      const overlays = screen.getAllByTestId("chart-fullscreen-overlay");
      expect(overlays).toHaveLength(1);
      // the live chart's (it has the drawing tools; the moving averages' chart has none)
      expect(within(overlays[0]).queryByTestId("chart-draw-open")).toBeTruthy();
      expect(document.body.style.overflow).toBe("hidden");
      side.on = false;
      act(() => listeners.forEach((f) => f()));
      expect(screen.queryByTestId("chart-fullscreen-overlay")).toBeNull();
      expect(document.body.style.overflow).toBe("");

      // the moving averages' chart opened by hand, then the phone turned:
      // the live chart does not open over it, and the page scrolls after
      fireEvent.click(within(screen.getByTestId("ma-chart")).getByTestId("chart-fullscreen"));
      expect(screen.getAllByTestId("chart-fullscreen-overlay")).toHaveLength(1);
      side.on = true;
      act(() => listeners.forEach((f) => f()));
      const open = screen.getAllByTestId("chart-fullscreen-overlay");
      expect(open).toHaveLength(1);
      expect(within(open[0]).queryByTestId("chart-draw-open")).toBeNull();
      fireEvent.click(screen.getByTestId("chart-fullscreen-close"));
      expect(screen.queryByTestId("chart-fullscreen-overlay")).toBeNull();
      expect(document.body.style.overflow).toBe("");
      side.on = false;
      act(() => listeners.forEach((f) => f()));
      expect(screen.queryByTestId("chart-fullscreen-overlay")).toBeNull();
      expect(document.body.style.overflow).toBe("");
    } finally {
      window.matchMedia = original;
      document.body.style.overflow = "";
    }
  });

  it("says no new signal when a bar closes and the read has one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const base = marked();
      const sig = { ...base.marks[1], datetime: base.candles[base.candles.length - 1].datetime, barsAgo: 0, rule: "gainz", side: "SELL" as const };
      let calls = 0;
      const loadBars = vi.fn(async () =>
        ++calls === 1
          ? { ...base, latest: { rsiSar: null, gainz: null }, nextClose: new Date(Date.now() + 10_000).toISOString() }
          : { ...base, latest: { rsiSar: null, gainz: sig }, nextClose: new Date(Date.now() + 900_000).toISOString() },
      );
      // the live chart says it (so its absence below is the mode's doing)
      const full = render(chart("full", { defaultInterval: "15min", loadBars }));
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.getByTestId("live-fresh")).toBeTruthy());
      full.unmount();
      calls = 0;
      loadBars.mockClear();
      render(chart("ma", { defaultInterval: "15min", loadBars }));
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(100);
      });
      expect(screen.queryByTestId("live-fresh")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("says when the bar closes, and its full screen's timeframe sheet has no choice of signals", async () => {
    // (the read's own close 10 minutes away, no forming bar of days ago)
    render(chart("ma", { defaultInterval: "15min", loadBars: async (p: string, i: string) => ({ ...readFor(p, i), formingOpen: null }) }));
    await waitFor(() => expect(within(screen.getByTestId("ma-chart-info")).getByTestId("live-next-close")).toBeTruthy());
    expect(screen.getByTestId("live-next-close").textContent).toContain("次の足の確定");
    fireEvent.click(screen.getByTestId("chart-fullscreen"));
    fireEvent.click(screen.getByTestId("chart-sheet-interval-open"));
    expect(screen.getByTestId("live-sheet-interval-15min")).toBeTruthy();
    for (const v of ["gainz", "rsi_sar", "both"]) expect(screen.queryByTestId(`live-sheet-view-${v}`)).toBeNull();
    // and its settings sheet does not say a phone on its side opens it (it does not)
    fireEvent.click(screen.getByTestId("chart-sheet-close"));
    fireEvent.click(screen.getByTestId("chart-sheet-settings-open"));
    expect(screen.getByTestId("chart-gesture-hint").textContent).toContain("長押しで十字カーソル");
    expect(screen.getByTestId("chart-gesture-hint").textContent).not.toContain("横にすると");
  });

  it("locked: the candles, the three lines with 🔒, no bars read before its own, and the note says the plan", async () => {
    const loadHistory = vi.fn(async (): Promise<NumericCandle[]> => []);
    const onLocked = vi.fn();
    render(chart("ma", { indicatorsAllowed: false, loadHistory, onLockedIndicator: onLocked }));
    await waitFor(() => expect(screen.getByTestId("ma-chart-note")).toBeTruthy());
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("Light 以上");
    // #393・#394: ③ and ① ② ④ are locked too, and the note says so
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("移動平均線・印・水平の帯③・トレンドライン①②④は、インジケーターを使えるプラン（Light 以上）で表示されます。");
    expect(screen.getByTestId("ma-chart-note").textContent).not.toContain("全てのチャート");
    expect(screen.queryByTestId("chart-srzones")).toBeNull();
    expect(screen.queryByTestId("chart-trendguide")).toBeNull();
    expect(screen.getByTestId("chart-candles")).toBeTruthy();
    expect(screen.queryByTestId("chart-ema")).toBeNull();
    fireEvent.click(screen.getByTestId("chart-overlay-fold"));
    fireEvent.click(screen.getByTestId("chart-lock-ema50"));
    expect(onLocked).toHaveBeenCalledTimes(1);
    await new Promise((r) => setTimeout(r, 50));
    expect(loadHistory).not.toHaveBeenCalled();
  });

  it("#291: on the other feed's bars while GMO is down, the video's way's note says the bars before the chart were not read, not that they are loading", async () => {
    localStorage.clear();
    localStorage.setItem(CHART_PREFS_KEY, JSON.stringify({ overlays: { sweepx: true } }));
    resetChartPrefsCache();
    const loadHistory = vi.fn(async () => before(580));
    const down = render(
      chart("ma", {
        defaultInterval: "15min",
        loadBars: async (p: string, i: string) => ({ ...readFor(p, i), source: "twelvedata", feed: "maintenance", fetchedAt: "2026-09-26T01:00:00.000Z" }),
        loadHistory,
      }),
    );
    await waitFor(() => expect(screen.getByTestId("live-fallback")).toBeTruthy());
    fireEvent.click(screen.getByTestId("chart-info-sweepx"));
    const note = screen.getByTestId("chart-info-text-sweepx").textContent!;
    expect(note).toContain("チャートより前の足を読めなかったため、いまは印を出していません。");
    expect(note).not.toContain("読み込み中");
    expect(loadHistory).not.toHaveBeenCalled();
    down.unmount();
    // on GMO's own bars the history is read, and the note says nothing of it
    render(chart("ma", { defaultInterval: "15min", loadHistory }));
    await waitFor(() => expect(loadHistory).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId("chart-info-sweepx")).toBeTruthy());
    fireEvent.click(screen.getByTestId("chart-info-sweepx"));
    await waitFor(() => expect(screen.getByTestId("chart-info-text-sweepx").textContent).not.toContain("読めなかった"));
    expect(screen.getByTestId("chart-info-text-sweepx").textContent).not.toContain("読み込み中");
  });

  it("#291: says when its bars are the minutes recorded from Swissquote's prices (gold's 1-minute), and not otherwise", async () => {
    const shown = render(chart("ma", { loadBars: async (p: string, i: string) => ({ ...readFor(p, i), recorded: true }) }));
    await waitFor(() => expect(screen.getByTestId("live-recorded")).toBeTruthy());
    expect(screen.getByTestId("live-recorded").textContent).toContain("Swissquote の金の価格をサーバーが約3秒ごとに記録して作った足");
    shown.unmount();
    const full = render(chart("full", { loadBars: async (p: string, i: string) => ({ ...readFor(p, i), recorded: true }) }));
    await waitFor(() => expect(screen.getByTestId("live-recorded")).toBeTruthy());
    full.unmount();
    render(chart("ma"));
    await waitFor(() => expect(screen.getByTestId("chart-candles")).toBeTruthy());
    expect(screen.queryByTestId("live-recorded")).toBeNull();
    // (a read from an older function says nothing of it)
    expect(normalizeLiveRead({ ...JSON.parse(JSON.stringify(liveRead("USD/JPY", "15min", quotes(260), NOW))) })!.recorded).toBe(false);
    expect(normalizeLiveRead({ ...JSON.parse(JSON.stringify(liveRead("USD/JPY", "15min", quotes(260), NOW))), recorded: true })!.recorded).toBe(true);
  });

  it("says the same in English", async () => {
    const locked = rtlRender(
      <LocaleProvider initial="en">
        {chart("ma", { indicatorsAllowed: false })}
      </LocaleProvider>,
    );
    expect(within(screen.getByTestId("ma-chart")).getByRole("heading").textContent).toBe("Moving averages chart");
    await waitFor(() => expect(screen.getByTestId("ma-chart-note")).toBeTruthy());
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("Light and up");
    // #393・#394: ③ and ① ② ④ are locked too, and the notes say so
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("The moving averages, the marks, ③ and ① ② ④ are drawn with a plan that has the indicators (Light and up).");
    expect(screen.getByTestId("ma-chart-note").textContent).not.toContain("every chart");
    locked.unmount();
    rtlRender(
      <LocaleProvider initial="en">
        {chart("ma")}
      </LocaleProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("ma-chart-note")).toBeTruthy());
    expect(screen.getByTestId("ma-chart-note").textContent).toContain("the switches of the moving averages, the horizontal zones ③ and the trend lines ① ② ④, are the live chart's above");
  });

  it("the ③ and ① ② ④ switches are the live chart's: switched off on this chart, they are off on the live chart too", async () => {
    const full = render(chart("full"));
    await waitFor(() => expect(screen.getByTestId("chart-trendguide")).toBeTruthy());
    expect(screen.getByTestId("chart-srzones")).toBeTruthy();
    full.unmount();
    const ma = render(chart("ma"));
    await waitFor(() => expect(screen.getByTestId("chart-trendguide")).toBeTruthy());
    fireEvent.click(screen.getByTestId("chart-toggle-srZones"));
    fireEvent.click(screen.getByTestId("chart-toggle-trendGuide"));
    expect(screen.queryByTestId("chart-srzones")).toBeNull();
    expect(screen.queryByTestId("chart-trendguide")).toBeNull();
    ma.unmount();
    render(chart("full"));
    await waitFor(() => expect(screen.getByTestId("chart-candles")).toBeTruthy());
    expect(getChartPrefs().overlays.srZones).toBe(false);
    expect(getChartPrefs().overlays.trendGuide).toBe(false);
    expect(screen.queryByTestId("chart-srzones")).toBeNull();
    expect(screen.queryByTestId("chart-trendguide")).toBeNull();
  });
});
