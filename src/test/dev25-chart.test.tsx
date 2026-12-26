// 2026-12-25 (docs §8.172): the owner's 25-day-average method on the screen — its line, its marks and the reading on the
// chart, the panel under it (what it stands at now, the past signals), and when the live chart asks for it again. Made-up
// prices only. (The rule and its numbers: dev25.test.ts.)
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { act, render as rtlRender, screen, fireEvent, waitFor, within, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import PriceChart from "../components/PriceChart";
import LiveChart from "../components/LiveChart";
import Dev25Panel from "../components/Dev25Panel";
import { getChartPrefs, resetChartPrefsCache, setChartPrefs } from "../lib/chartPrefs";
import { dev25Draw, dev25Now, dev25Read, yenLine, type Dev25Day, type Dev25Read } from "../lib/dev25";
import { apart, beaksCross, clearest, covered, type Beak } from "../lib/edgeLabels";
import { LiveChartError, keepSeen, lastSpan, normalizeLiveRead, tickLive, tickSpan, type LiveBars, type LiveRead, type Span, type Tick } from "../lib/liveChart";
import { fallbackRead } from "../../supabase/functions/live-chart/logic";
import { answer, dayName, flat, made, walk, type Spec } from "./dev25-days";

const render = (ui: ReactElement, locale: "ja" | "en" = "ja"): RenderResult => rtlRender(<LocaleProvider initial={locale}>{ui}</LocaleProvider>);

beforeEach(() => {
  localStorage.clear();
  resetChartPrefsCache();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

// the chart's candles of these days
const bars = (days: Dev25Day[]) => days.map(({ day, ...b }) => ({ datetime: day, ...b, volume: 1000 }));
// `n` days going up and down around 1000 by `by`
const wave = (n: number, by: number): Spec[] => Array.from({ length: n }, (_, i) => Math.round((1000 + by * Math.sin(i / 4)) * 2) / 2);
// the chart of these days with the method as the function answers it for them; "without": a chart that is not given it
const chartOf = (days: Dev25Day[], r: Dev25Read | "elsewhere" | "without" | null = answer(days), shown = 120) => (
  <PriceChart candles={bars(days.slice(-shown))} pair="9999.T" {...(r === "without" ? {} : { dev25: r })} />
);
// the days of the owner's own trouble: bought, back at the mean under the price paid, still held
const STUCK: Spec[] = [...flat(60, 1000), 790, { o: 800, c: 700 }, ...wave(30, 5).map((v) => (v as number) - 300), 740];
// bought and sold again, with a refused sale and a signal passed over on the way
const SOLD: Spec[] = [
  ...flat(60, 1000), 790, { o: 950, c: 700 }, ...flat(24, 700), 760, { c: 500 }, { c: 760 }, 951, { o: 940, c: 955 }, { o: 960, c: 960 }, ...flat(9, 960),
];
const text = (id: string) => screen.getByTestId(id).textContent ?? "";
const pathYs = (id: string) => screen.getByTestId(id).getAttribute("d")!.trim().split(/\s+/).map((p) => Number(p.slice(1).split(",")[1]));
// the price scale as the chart prints it (the numbers of its own grid lines), from its bottom up
const scale = () =>
  [...screen.getByTestId("chart-price").querySelectorAll("g > line + text")]
    .filter((t) => t.parentElement!.children.length === 2 && !t.parentElement!.hasAttribute("data-testid"))
    .map((t) => Number(t.textContent));

// where a word of the chart starts: one anchored at its end is written back from there
const startOf = (t: Element, w: number) => Number(t.getAttribute("x")) - (({ middle: w / 2, end: w } as Record<string, number>)[t.getAttribute("text-anchor") ?? ""] ?? 0);
const widthOf = (t: Element, latin: number) => [...t.textContent!].reduce((a, c) => a + (c > "\u2e7f" ? 1 : latin), 0) * Number(t.getAttribute("font-size"));

describe("the 25-day-average method on the chart (PriceChart)", () => {
  it("is listed only where it is given; on another timeframe, or without an answer, it says why it is not drawn", () => {
    const days = made(wave(90, 100));
    const first = render(chartOf(days, "without"));
    expect(screen.queryByTestId("chart-overlay-name-dev25")).toBeNull();
    expect(screen.queryByTestId("chart-dev25-legend")).toBeNull();
    expect(screen.queryByTestId("chart-legend-dev25")).toBeNull();
    first.unmount();

    const other = render(chartOf(days, "elsewhere"));
    expect(text("chart-overlay-name-dev25")).toBe("25日平均−20%の線と合図");
    expect(screen.queryByTestId("chart-dev25")).toBeNull();
    expect(screen.queryByTestId("chart-legend-dev25")).toBeNull();
    expect(text("chart-dev25-legend")).toBe("25日平均−20%の線と合図は、日足のチャートで出します（この時間足には出しません）。");
    other.unmount();

    const none = render(chartOf(days, null));
    expect(screen.queryByTestId("chart-dev25")).toBeNull();
    expect(text("chart-dev25-legend")).toContain("受け取れていない");
    none.unmount();

    render(chartOf(days));
    expect(screen.getByTestId("chart-dev25")).toBeTruthy();
    expect(text("chart-dev25-legend")).toContain("「買いの線」は、25日平均（その日も入れた終値25本の平均）の20%下です。");
  });

  it("switched off, all of it is gone and the choice is kept; locked, none of it is drawn", () => {
    const days = made(STUCK);
    const ui = render(chartOf(days));
    expect(getChartPrefs().overlays.dev25).toBe(true);
    fireEvent.click(screen.getByTestId("chart-toggle-dev25"));
    expect(getChartPrefs().overlays.dev25).toBe(false);
    for (const id of ["chart-dev25", "chart-legend-dev25", "chart-dev25-legend"]) expect(screen.queryByTestId(id)).toBeNull();
    fireEvent.click(screen.getByTestId("chart-toggle-dev25"));
    expect(screen.getByTestId("chart-dev25")).toBeTruthy();
    ui.unmount();
    const locked = render(<PriceChart candles={bars(days)} pair="9999.T" dev25={answer(days)} indicatorsLocked onLockedIndicator={() => undefined} />);
    expect(screen.getByTestId("chart-lock-dev25")).toBeTruthy();
    for (const id of ["chart-dev25", "chart-legend-dev25", "chart-dev25-legend"]) expect(screen.queryByTestId(id)).toBeNull();
    locked.unmount();
    // the chart of the moving averages alone has the moving averages alone
    render(<PriceChart candles={bars(days)} pair="9999.T" dev25={answer(days)} maOnly />);
    for (const id of ["chart-dev25", "chart-legend-dev25", "chart-dev25-legend", "chart-overlay-name-dev25"]) expect(screen.queryByTestId(id)).toBeNull();
  });

  it("the reading at the top left: the line and how far the price is from it, or why that is not said", () => {
    const read = (specs: Spec[], h = "20:00", priced = "15:30") => {
      const days = made(specs);
      const ui = render(chartOf(days, answer(days, h, priced)));
      const out = [text("chart-legend-dev25"), screen.queryByTestId("chart-legend-dev25-mean")?.textContent ?? null];
      ui.unmount();
      return out;
    };
    // at the mean itself the line is 20% away
    expect(read(flat(60, 1000))).toEqual(["買いの線 800.0（あと20.0%）", null]);
    // the owner's signal, given by the close; the same price while the day trades is not one yet
    expect(read([...flat(60, 1000), 790])).toEqual(["買いの線 793.2（買いの合図）", null]);
    expect(read([...flat(60, 1000), 790], "11:00", "10:45")).toEqual(["買いの線 793.2（いま線の下）", null]);
    // held: the line and how far it is, as ever, and the mean it is waited for
    const [line, mean] = read(STUCK);
    expect(line).toMatch(/^買いの線 \d+\.\d（あと\d+\.\d%）$/);
    expect(mean).toMatch(/^25日平均 \d+\.\d$/);
    expect(read([...flat(60, 1000), 790, { o: 800, c: 700 }])[0]).toMatch(/^買いの線 \d+\.\d（いま線の下）$/);
    // a price at half the closes before it: no line can be said
    expect(read([...flat(60, 1000), ...flat(3, 480)])[0]).toBe("買いの線 —");
    // too few days
    expect(read(flat(20, 1000))[0]).toBe("買いの線 —");
  });

  it("and the price paid, on each candle the count holds the share at — said there though its line is off the scale", () => {
    // bought at 950 on the 62nd day, sold at 960 on the 92nd
    const sold = made(SOLD);
    const ui = render(chartOf(sold, answer(sold), 60));
    expect(screen.queryByTestId("chart-legend-dev25-paid")).toBeNull();
    const svg = screen.getByTestId("chart-price");
    const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const paidAt = (at: number) => {
      fireEvent.mouseMove(svg, { clientX: W * at, clientY: H / 2 });
      return screen.queryByTestId("chart-legend-dev25-paid")?.textContent ?? null;
    };
    expect([0.1, 0.5, 0.7].map(paidAt)).toEqual([null, "買った値段（計算）950.0", "買った値段（計算）950.0"]);
    ui.unmount();
    // bought at 800, at 100 for months: the chart has no 800 on its scale
    const long = made([...flat(60, 1000), 790, { o: 800, c: 700 }, 400, 200, ...wave(200, 5).map((v) => (v as number) - 900)]);
    render(chartOf(long));
    expect(Math.max(...scale())).toBeLessThan(200);
    expect(screen.queryByTestId(/chart-dev25-name-paid/)).toBeNull();
    expect(text("chart-legend-dev25-paid")).toBe("買った値段（計算）800.0");
    // (underlined as its line is drawn: dashed)
    expect(screen.getByTestId("chart-legend-dev25-paid").className).toMatch(/\bunderline decoration-dashed\b/);
  });

  it("at the crosshair on a past candle: that day's line, and nothing of now", () => {
    const days = made(wave(90, 100));
    render(chartOf(days, answer(days), 60));
    const svg = screen.getByTestId("chart-price");
    const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const seen = new Set<string>();
    for (const at of [0.2, 0.4, 0.6]) {
      fireEvent.mouseMove(svg, { clientX: W * at, clientY: H / 2 });
      const e = new MouseEvent("pointermove", { bubbles: true, clientX: W * at, clientY: H / 2 });
      Object.defineProperty(e, "pointerType", { value: "mouse" });
      act(() => {
        svg.dispatchEvent(e);
      });
      const t = text("chart-legend-dev25");
      expect(t).toMatch(/^買いの線 \d+\.\d$/);
      seen.add(t);
    }
    const all = dev25Draw(answer(days), bars(days.slice(-60))).line.map((v) => `買いの線 ${yenLine(v!)}`);
    for (const t of seen) expect(all).toContain(t);
    expect(seen.size).toBeGreaterThan(1);
  });

  it("draws the line over the whole chart, and the mean and the price paid only from a buy signal on", () => {
    const quiet = made(wave(90, 100));
    const first = render(chartOf(quiet, answer(quiet), 60));
    expect(pathYs("chart-dev25-line")).toHaveLength(60);
    expect(screen.queryByTestId("chart-dev25-mean")).toBeNull();
    expect(screen.queryByTestId("chart-dev25-paid")).toBeNull();
    expect(screen.queryByTestId(/chart-dev25-mark/)).toBeNull();
    first.unmount();
    const days = made(STUCK);
    render(chartOf(days, answer(days), 60));
    // from the signal (the 61st day) to the newest: 33 days
    expect(pathYs("chart-dev25-mean")).toHaveLength(33);
    expect(screen.getAllByTestId("chart-dev25-paid")).toHaveLength(1);
    // (bought on the 62nd day, the 29th of the 60 shown)
    // (whole or in a word: where it has room by its own line)
    expect(text("chart-dev25-name-paid-28")).toMatch(/^(買った値段（計算）|買値 )800\.0$/);
    expect(text("chart-dev25-name-mean")).toBe("25日平均");
    expect(text("chart-dev25-name-line")).toMatch(/^([↓↑] )?買いの線$/);
  });

  it("each mark under or over its own candle, in words, with the numbers that gave it", () => {
    const days = made(SOLD);
    render(chartOf(days, answer(days), 60));
    const words = (kind: string) => screen.queryAllByTestId(`chart-dev25-mark-${kind}`).map((g) => g.querySelector("text")!.textContent);
    expect(words("buy")).toEqual(["買いの合図"]);
    expect(words("back")).toEqual(["まだ損"]);
    expect(words("passed")).toEqual(["合図・買わず"]);
    expect(words("sell")).toEqual(["売りの合図", "売りの合図"]);
    expect(words("kept")).toEqual(["売らず"]);
    const title = (kind: string) => screen.getAllByTestId(`chart-dev25-mark-${kind}`)[0].querySelector("title")!.textContent;
    const d = (i: number) => dayName(i).replace(/-/g, "/");
    expect(title("buy")).toBe(`買いの合図（${d(60)}）: 終値 790.0円は、25日平均 991.6円の20.3%下です。この計算では、次の営業日の始値で買います。`);
    expect(title("kept")).toBe(`売らず（${d(90)}）: 前の営業日に売りの合図が出ましたが、始値 940.0円が買った値段（計算）950.0円より下だったので、売らずに持ち続けます。`);
    expect(title("back")).toContain("買った値段（計算）950.0円より下なので、売りません。");
    // a signal beside a jump is no plain signal
    const split = made([...flat(60, 1000), 500]);
    const ui = render(chartOf(split));
    expect(ui.container.querySelector('[data-testid="chart-dev25-mark-buy"]')).toBeNull();
    expect(ui.container.querySelector('[data-testid="chart-dev25-mark-odd"] text')!.textContent).toBe("データの乱れ？");
  });

  describe("at a phone's width", () => {
    const size = { w: 390, h: 0 };
    // (each observer at work, to be told again of a new size. One disconnected
    // is let go: a hundred charts kept by their observers are gigabytes)
    const again = new Set<() => void>();
    // where the legend at the top left lies: the test's page lays nothing out
    const PLACE = ["offsetLeft", "offsetTop", "offsetWidth", "offsetHeight"] as const;
    const real = PLACE.map((k) => [k, Object.getOwnPropertyDescriptor(HTMLElement.prototype, k)!] as const);
    const legendAt = (...box: [left: number, top: number, w: number, h: number]) =>
      PLACE.forEach((k, i) => Object.defineProperty(HTMLElement.prototype, k, { configurable: true, get(this: HTMLElement) { return this.dataset.testid === "chart-overlay-legend" ? box[i] : 0; } }));
    beforeEach(() => {
      again.clear();
      (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
        private tell: () => void;
        constructor(cb: (e: Array<{ contentRect: { width: number; height: number } }>) => void) {
          this.tell = () => cb([{ contentRect: { width: size.w, height: size.h } }]);
        }
        observe() {
          again.add(this.tell);
          this.tell();
        }
        unobserve() {}
        disconnect() {
          again.delete(this.tell);
        }
      };
    });
    afterEach(async () => {
      delete (globalThis as unknown as { ResizeObserver?: unknown }).ResizeObserver;
      for (const [k, d] of real) Object.defineProperty(HTMLElement.prototype, k, d);
      // (a minute of drawing in all, without a pause: the runner would take the worker for lost)
      await new Promise((done) => setTimeout(done));
    });

    it("keeps every mark and every name inside the plot, whatever the prices (30 made-up shares, both languages)", () => {
      let marks = 0;
      for (let seed = 1; seed <= 30; seed++) {
        const days = walk(seed, 400);
        const r = answer(days);
        const ui = render(chartOf(days, r, 120), seed % 2 ? "ja" : "en");
        const [, , W] = screen.getByTestId("chart-price").getAttribute("viewBox")!.split(" ").map(Number);
        expect(W).toBe(390);
        const plot = ui.container.querySelector("clipPath rect")!;
        const [x0, y0, w, h] = ["x", "y", "width", "height"].map((k) => Number(plot.getAttribute(k)));
        for (const g of ui.container.querySelectorAll('[data-testid^="chart-dev25-mark-"]')) {
          marks++;
          const box = g.querySelector("rect")!;
          const [bx, by, bw, bh] = ["x", "y", "width", "height"].map((k) => Number(box.getAttribute(k)));
          expect(bx).toBeGreaterThanOrEqual(x0 - 0.01);
          expect(bx + bw).toBeLessThanOrEqual(x0 + w + 0.01);
          expect(by).toBeGreaterThanOrEqual(y0 - 0.01);
          expect(by + bh).toBeLessThanOrEqual(y0 + h + 0.01);
        }
        for (const t of ui.container.querySelectorAll('[data-testid^="chart-dev25-name-"]')) {
          const left = startOf(t, widthOf(t, 0.6));
          expect(left).toBeGreaterThanOrEqual(x0);
          expect(left + widthOf(t, 0.6)).toBeLessThanOrEqual(x0 + w);
          expect(Number(t.getAttribute("y"))).toBeLessThanOrEqual(y0 + h);
          expect(Number(t.getAttribute("y"))).toBeGreaterThan(y0);
        }
        ui.unmount();
      }
      expect(marks).toBeGreaterThan(40);
    }, 60_000);

    it("keeps the marks and the names out from under the legend at the top left, and the names off the marks' beaks", () => {
      type Box = { x: number; y: number; w: number; h: number };
      const over = (a: Box, b: Box, by = 0) => a.x + by < b.x + b.w && b.x + by < a.x + a.w && a.y + by < b.y + b.h && b.y + by < a.y + a.h;
      const count = () => {
        let [marks, names, beaks, all] = [0, 0, 0, 0];
        const box = { x: 4, y: 4, w: 260, h: 60 };
        for (let seed = 1; seed <= 30; seed++) {
          const days = walk(seed, 400);
          const ui = render(chartOf(days, answer(days), 120));
          const g = screen.getByTestId("chart-dev25");
          const rects = [...g.querySelectorAll("rect")].map((r) => ({ x: +r.getAttribute("x")!, y: +r.getAttribute("y")!, w: +r.getAttribute("width")!, h: +r.getAttribute("height")! }));
          const texts = [...g.querySelectorAll('[data-testid^="chart-dev25-name-"]')].map((t) => {
            const size = Number(t.getAttribute("font-size"));
            const w = widthOf(t, 0.55);
            return { x: startOf(t, w), y: +t.getAttribute("y")! - size * 0.8, w, h: size * 0.9 };
          });
          const tips = [...g.querySelectorAll("polygon")].map((p) => {
            const at = p.getAttribute("points")!.split(" ").map((q) => q.split(",").map(Number));
            const [xs, ys] = [at.map((q) => q[0]), at.map((q) => q[1])];
            return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
          });
          all += rects.length;
          marks += rects.filter((r) => over(r, box)).length;
          names += texts.filter((r) => over(r, box)).length;
          // (by more than a pixel: a word before its line may end at the corner of its signal's beak)
          beaks += texts.filter((r) => tips.some((b) => over(r, b, 1))).length;
          ui.unmount();
        }
        return { marks, names, beaks, all };
      };
      legendAt(0, 0, 0, 0);
      const before = count();
      expect(before.marks + before.names).toBeGreaterThan(0);
      legendAt(4, 4, 260, 60);
      expect(count()).toEqual({ marks: 0, names: 0, beaks: 0, all: before.all });
    }, 60_000);

    it("without a clear place the mean's name and the price paid are left out — a price with a figure hidden reads as another", () => {
      // (held far over the price: nothing but the legend comes near the dashed line)
      const days = made([...flat(40, 1000), 790, { o: 800, c: 700 }, ...flat(45, 600)]);
      const names = () => screen.queryAllByTestId(/chart-dev25-name/).map((t) => t.textContent);
      const over = (w: number, h: number) => {
        legendAt(4, 4, w, h);
        const ui = render(chartOf(days, answer(days), 60));
        const said = names();
        ui.unmount();
        return said;
      };
      expect(over(200, 60)).toEqual(["買いの線", "25日平均", "買った値段（計算）800.0"]);
      // (room for a word, not for the whole of it)
      expect(over(265, 400)).toEqual(["買いの線", "25日平均", "買値 800.0"]);
      expect(over(390, 400)).toEqual(["買いの線"]);
    });

    it("a name stands by its own line, never nearer to another of the method's: all have one colour", () => {
      type Box = [left: number, top: number, right: number, bottom: number];
      const num = (el: Element, k: string) => Number(el.getAttribute(k));
      const css = (id: string) => `[data-testid="${id}"]`;
      // how far a word is from a line: the nearest of its points to the word
      const far = ([x0, y0, x1, y1]: Box, line: Array<[number, number][]>) =>
        Math.min(...line.flatMap((run) => run.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k) => {
          const [x, y] = [run[i][0] + ((b[0] - run[i][0]) * k) / 20, run[i][1] + ((b[1] - run[i][1]) * k) / 20];
          return Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
        }))));
      const seen = { mean: 0, paid: 0 };
      const wrong: string[] = [];
      for (const calm of [false, true]) {
        setChartPrefs({ overlays: { ...getChartPrefs().overlays, ...(calm ? Object.fromEntries(Object.keys(getChartPrefs().overlays).map((k) => [k, k === "dev25"])) : {}) } });
        legendAt(4, 4, 239, calm ? 45 : 73);
        for (let seed = 1; seed <= 60; seed++) {
          const days = walk(seed, 400);
          const ui = render(chartOf(days, answer(days), 120));
          const runs = (id: string) => (ui.container.querySelector(css(id))?.getAttribute("d") ?? "").split("M").filter(Boolean).map((m) => m.split("L").map((q) => q.trim().split(",").map(Number) as [number, number]));
          const dashed = [...ui.container.querySelectorAll(css("chart-dev25-paid"))].map((l) => [[[num(l, "x1"), num(l, "y1")], [num(l, "x2"), num(l, "y2")]]] as Array<[number, number][]>);
          const [line, mean] = [runs("chart-dev25-line"), runs("chart-dev25-mean")];
          for (const t of ui.container.querySelectorAll('[data-testid^="chart-dev25-name-"]')) {
            const kind = t.getAttribute("data-testid")!.split("-")[3] as "line" | "mean" | "paid";
            if (kind === "line") continue;
            seen[kind]++;
            const size = num(t, "font-size");
            const w = widthOf(t, 0.6);
            const box: Box = [startOf(t, w), num(t, "y") - size * 0.8, startOf(t, w) + w, num(t, "y") + size * 0.1];
            const paid = dashed.map((l) => far(box, l));
            const own = kind === "mean" ? far(box, mean) : Math.min(...paid);
            const rest = [far(box, line), ...(kind === "mean" ? paid : [far(box, mean), ...paid.filter((d) => d !== own)])];
            if (Math.min(...rest) < own - 0.5) wrong.push(`${seed} ${t.textContent}: ${own.toFixed(1)} from its own, ${Math.min(...rest).toFixed(1)} from another`);
          }
          ui.unmount();
        }
      }
      expect(wrong).toEqual([]);
      expect(seen.mean).toBeGreaterThan(40);
      expect(seen.paid).toBeGreaterThan(30);
    }, 120_000);

    // a made-up share a day to nine after its last signal (or `whole`), with the method alone on the chart: its price paid
    // beside the line. The dashed lines drawn, and the names with how far each is from a height. (On the page of a phone
    // 390 wide the chart itself is 306 wide: `wide`)
    const fresh = (seed: number, shown: number, locale: "ja" | "en" = "ja", whole: Dev25Day[] | null = null, wide = 390, then = () => {}) => {
      setChartPrefs({ overlays: { ...getChartPrefs().overlays, ...Object.fromEntries(Object.keys(getChartPrefs().overlays).map((k) => [k, k === "dev25"])) } });
      legendAt(4, 4, 239, 45);
      const all = walk(seed, 400);
      const { trades } = answer(all);
      const days = whole ?? all.slice(0, all.findIndex((d) => d.day === trades[trades.length - 1].signal.day) + 2 + (seed % 9));
      size.w = wide;
      const ui = render(chartOf(days, answer(days), shown), locale);
      size.w = 390;
      then();
      const num = (el: Element, k: string) => Number(el.getAttribute(k));
      const dashed = [...document.querySelectorAll('[data-testid="chart-dev25-paid"]')].map((l) => ({ from: num(l, "x1"), to: num(l, "x2"), y: num(l, "y1") }));
      const names = [...document.querySelectorAll('[data-testid^="chart-dev25-name-"]')].map((t) => {
        const [size, w] = [num(t, "font-size"), widthOf(t, 0.6)];
        const [left, top, bottom] = [startOf(t, w), num(t, "y") - size * 0.8, num(t, "y") + size * 0.1];
        return { kind: t.getAttribute("data-testid")!.split("-")[3], text: t.textContent!, left, right: left + w, end: t.getAttribute("text-anchor") === "end" ? num(t, "x") : null, off: (y: number) => Math.max(top - y, 0, y - bottom) };
      });
      const runs = (id: string) => (document.querySelector(`[data-testid="${id}"]`)?.getAttribute("d") ?? "").split("M").filter(Boolean).map((m) => m.split("L").map((q) => q.trim().split(",").map(Number)));
      // (the height of a drawn line at `x`, where it has one)
      const at = (id: string, x: number) => runs(id).flatMap((run) => run.slice(1).flatMap((b, i) => (run[i][0] <= x && x <= b[0] ? [run[i][1] + ((b[1] - run[i][1]) * (x - run[i][0])) / (b[0] - run[i][0])] : [])));
      // (the last candle a line is drawn to; and where each stretch of it begins)
      const last = (id: string) => Math.max(...runs(id).flat().map(([x]) => x));
      const begins = (id: string) => runs(id).map(([a]) => a);
      return { ui, dashed, names, at, last, begins };
    };

    it("no name of the line or the mean stands along the dashed line of the price paid while its own runs elsewhere: it would be read as that one's", () => {
      const wrong: string[] = [];
      for (const [seed, shown] of [[6, 60], [6, 30], [16, 30], [39, 30], [50, 60], [51, 30], [66, 30], [77, 60]]) {
        const { ui, dashed, names, at } = fresh(seed, shown);
        expect(dashed.length).toBeGreaterThan(0);
        expect(names.map((q) => q.kind)).toContain("line");
        for (const q of names.filter((o) => o.kind !== "paid")) {
          const xs = Array.from({ length: 21 }, (_, i) => q.left + ((q.right - q.left) * i) / 20);
          const along = (near: (x: number) => boolean) => xs.filter(near).length / xs.length;
          const own = along((x) => at(q.kind === "line" ? "chart-dev25-line" : "chart-dev25-mean", x).some((y) => q.off(y) <= 10));
          if (own < 0.5 && dashed.some((l) => along((x) => l.from <= x && x <= l.to && q.off(l.y) <= 10) >= 0.8)) wrong.push(`${seed}/${shown} ${q.text}`);
        }
        ui.unmount();
      }
      expect(wrong).toEqual([]);
    }, 60_000);

    it("nor right before or after a dashed line at its height, where there is another place for it: it would be read as that one's too", () => {
      const beside: string[] = [];
      const at = ({ names, dashed }: Pick<ReturnType<typeof fresh>, "names" | "dashed">) => names.filter((q) => q.kind !== "paid" && dashed.some((l) => {
        const gap = Math.max(l.from - q.right, q.left - l.to);
        return gap > -3 && gap <= 14 && q.off(l.y) <= 3.3;
      })).map((q) => q.text);
      // (each has a clear place there, by its own line too, and another by it elsewhere)
      for (const [seed, shown, wide] of [
        [76, 120, 390], [167, 60, 390], [194, 120, 390], [273, 60, 390], [325, 30, 390], [334, 30, 390], [392, 120, 390], [399, 120, 390], [460, 30, 390],
        [553, 120, 390], [588, 120, 390], [614, 60, 390], [51, 120, 306], [96, 120, 306], [142, 120, 306],
      ]) {
        const drawn = fresh(seed, shown, "ja", null, wide);
        beside.push(...at(drawn).map((text) => `${seed}/${shown} ${text}`));
        const q = drawn.names.find((o) => o.kind === "line")!;
        const own = Math.min(...Array.from({ length: 21 }, (_, i) => q.left + ((q.right - q.left) * i) / 20).flatMap((x) => drawn.at("chart-dev25-line", x).map(q.off)));
        expect(own, `${seed}/${shown}`).toBeLessThan(12);
        drawn.ui.unmount();
      }
      expect(beside).toEqual([]);
      // the mean of a share held, a few days long, right after the dashed line of the one sold before: the only place by it
      const days = made([...flat(100, 780), 720, 680, 650, 620, 588, ...flat(33, 600), 580, 560, 525, 486, 463, 434, 424, 390, 425, 447, 477, 488]);
      expect(at(fresh(1, 120, "ja", days, 306))).toEqual(["25日平均"]);
    }, 60_000);

    it("nor the name of the buy line right before the beginning of the mean, a thin line that starts in the middle of the chart", () => {
      const before: string[] = [];
      for (const [seed, shown] of [[23, 120], [76, 120], [94, 120], [139, 120], [202, 120], [283, 120], [347, 120], [379, 60], [417, 120], [437, 120], [483, 120], [519, 120]]) {
        const { ui, names, at, begins } = fresh(seed, shown, "ja", null, 306);
        const q = names.find((o) => o.kind === "line")!;
        if (begins("chart-dev25-mean").some(([x, y]) => x - q.right > -3 && x - q.right <= 14 && q.off(y) <= 3.3)) before.push(`${seed}/${shown}`);
        // (and still by its own line)
        const own = Math.min(...Array.from({ length: 21 }, (_, i) => q.left + ((q.right - q.left) * i) / 20).flatMap((x) => at("chart-dev25-line", x).map(q.off)));
        expect(own, `${seed}/${shown}`).toBeLessThan(12);
        ui.unmount();
      }
      expect(before).toEqual([]);
    }, 60_000);

    it("the name of the line, and the mean's, stand by the newest end of their line, though another line is not far from there", () => {
      const away: string[] = [];
      const by = (kind: "line" | "mean", { names, at, last }: Pick<ReturnType<typeof fresh>, "names" | "at" | "last">, what: string) => {
        const [id, q] = [`chart-dev25-${kind}`, names.find((o) => o.kind === kind)!];
        const xs = Array.from({ length: 21 }, (_, i) => q.left + ((q.right - q.left) * i) / 20);
        const own = Math.min(...xs.flatMap((x) => at(id, x).map(q.off)));
        if (!(own <= 8) || last(id) - q.right > 50) away.push(`${what} ${q.text}: ${own.toFixed(1)} off its line, ${(last(id) - q.right).toFixed(0)} back`);
      };
      // (each has a clear place under or over the newest candles, and another of the method's lines within three rows of it)
      for (const [seed, shown] of [[4, 30], [12, 30], [14, 30], [23, 60], [26, 30], [26, 60], [32, 30], [39, 30], [43, 30], [44, 30], [50, 30], [53, 30], [70, 30]]) {
        const drawn = fresh(seed, shown);
        by("line", drawn, `${seed}/${shown}`);
        drawn.ui.unmount();
      }
      // (and here a dashed line begins two rows after it)
      const drawn = fresh(13, 60, "ja", null, 306);
      by("line", drawn, "13/60");
      drawn.ui.unmount();
      for (const seed of [2, 68, 76]) {
        const drawn = fresh(seed, 120, "ja", walk(seed, 400));
        by("mean", drawn, `${seed}`);
        drawn.ui.unmount();
      }
      expect(away).toEqual([]);
    }, 60_000);

    it("the price paid is named at its line, never past the line's end and a row or more off it", () => {
      const past: string[] = [];
      let named = 0;
      for (const [seed, shown] of [[1, 120], [6, 30], [7, 120], [8, 30], [12, 30], [14, 120], [14, 30], [17, 60], [17, 30], [18, 30], [19, 120], [28, 120]]) {
        const { ui, dashed, names } = fresh(seed, shown);
        for (const q of names.filter((o) => o.kind === "paid")) {
          named++;
          if (dashed.every((l) => (q.right <= l.from + 1 || q.left >= l.to - 1) && q.off(l.y) >= 9)) past.push(`${seed}/${shown} ${q.text}`);
        }
        ui.unmount();
      }
      expect(past).toEqual([]);
      expect(named).toBeGreaterThan(9);
      // (right over it, where nothing is in the way)
      for (const [seed, shown] of [[11, 30], [16, 30], [43, 60]]) {
        const { ui, dashed, names } = fresh(seed, shown);
        const q = names.find((o) => o.kind === "paid")!;
        expect(Math.min(...dashed.map((l) => q.off(l.y))), `${seed}/${shown}`).toBeLessThan(4);
        ui.unmount();
      }
    }, 60_000);

    it("the price paid is named clear of the line and of the mean, not just beside one of them, though its own line is as near", () => {
      const close: string[] = [];
      let named = 0;
      // (each has a place nine pixels clear of both, and one before it that is four to six from one of them)
      for (const [seed, shown] of [[65, 60], [105, 120], [132, 60], [142, 120]]) {
        const { ui, names, at } = fresh(seed, shown);
        for (const q of names.filter((o) => o.kind === "paid")) {
          named++;
          const xs = Array.from({ length: 41 }, (_, i) => q.left + ((q.right - q.left) * i) / 40);
          const off = Math.min(...xs.flatMap((x) => [...at("chart-dev25-line", x), ...at("chart-dev25-mean", x)]).map(q.off));
          if (off < 8) close.push(`${seed}/${shown} ${q.text}: ${off.toFixed(1)}`);
        }
        ui.unmount();
      }
      expect(close).toEqual([]);
      expect(named).toBeGreaterThan(3);
    }, 60_000);

    it("a price paid named before its line ends at it, in English too, whose words are shorter than their room", () => {
      let before = 0;
      for (const seed of [2, 17, 22, 28, 38, 46, 52]) {
        const { ui, dashed, names } = fresh(seed, 120, "en");
        for (const q of names.filter((o) => o.kind === "paid")) {
          const l = dashed.find((d) => q.off(d.y) < 1 && q.right <= d.from + 1);
          if (!l) continue;
          before++;
          expect([q.end === null ? null : l.from - q.end <= 6, seed]).toEqual([true, seed]);
        }
        ui.unmount();
      }
      expect(before).toBe(7);
    }, 60_000);

    it("the line off the scale is named at the last candle, clear of the marks: the mean, and the line where it still was on the scale, do not push it back along the edge", () => {
      setChartPrefs({ overlays: { ...getChartPrefs().overlays, ...Object.fromEntries(Object.keys(getChartPrefs().overlays).map((k) => [k, k === "dev25"])) } });
      legendAt(4, 4, 239, 45);
      for (const [seed, end] of [[66, 154], [99, 179]]) {
        const days = walk(seed, 400).slice(0, end);
        const ui = render(chartOf(days, answer(days), 30));
        const name = screen.getByTestId("chart-dev25-name-line");
        expect(name.textContent).toBe("↓ 買いの線");
        const plot = ui.container.querySelector("clipPath rect")!;
        const right = Number(plot.getAttribute("x")) + Number(plot.getAttribute("width"));
        expect(right - startOf(name, widthOf(name, 0.6)) - widthOf(name, 0.6)).toBeLessThan(6);
        ui.unmount();
      }
    });

    it("the line off the scale is named at the edge, though the mean on it is nearer than the line can be", () => {
      legendAt(4, 4, 330, 130);
      for (const seed of [38, 52, 148]) {
        const days = walk(seed, 400);
        const ui = render(chartOf(days, answer(days), 30));
        expect(pathYs("chart-dev25-mean").length).toBeGreaterThan(0);
        expect(text("chart-dev25-name-line")).toBe("↓ 買いの線");
        ui.unmount();
      }
    });

    it("the newest candle is under no mark: a signal some days ago, and the price falling on", () => {
      setChartPrefs({ overlays: Object.fromEntries(Object.keys(getChartPrefs().overlays).map((k) => [k, k === "dev25"])) as never });
      legendAt(4, 4, 239, 45);
      const hidden: string[] = [];
      let marks = 0;
      for (let since = 2; since <= 14; since++) {
        for (const by of [6, 10, 15, 20, 25, 30]) {
          const days = made([...flat(60, 1000), 790, ...Array.from({ length: since }, (_, i) => 790 - by * (i + 1))]);
          const ui = render(chartOf(days, answer(days), 60));
          const candle = ui.container.querySelector('[data-testid="chart-candles"] > g:last-child line')!;
          const [cx, high, low] = ["x1", "y1", "y2"].map((k) => Number(candle.getAttribute(k)));
          for (const r of ui.container.querySelectorAll('[data-testid^="chart-dev25-mark-"] rect')) {
            const [x, y, w, h] = ["x", "y", "width", "height"].map((k) => Number(r.getAttribute(k)));
            marks++;
            if (x < cx && cx < x + w && y < low && high < y + h) hidden.push(`${since} days, ${by} a day`);
          }
          ui.unmount();
        }
      }
      expect(hidden).toEqual([]);
      expect(marks).toBeGreaterThan(70);
    }, 60_000);

    // a word's box as the chart reckons it, and how much two boxes share
    type XYWH = [x: number, y: number, w: number, h: number];
    const boxOf = (r: Element) => ["x", "y", "width", "height"].map((k) => Number(r.getAttribute(k))) as XYWH;
    const wordOf = (t: Element): XYWH => {
      const size = Number(t.getAttribute("font-size"));
      return [startOf(t, widthOf(t, 0.6)), Number(t.getAttribute("y")) - size * 0.8, widthOf(t, 0.6), size * 0.9];
    };
    const share = ([x, y, w, h]: XYWH, [p, q, c, d]: XYWH) => Math.max(0, Math.min(x + w, p + c) - Math.max(x, p)) * Math.max(0, Math.min(y + h, q + d) - Math.max(y, q));
    it("no mark is over another one's word, though the legend takes most of the plot; no name over another name", () => {
      const over: string[] = [];
      const seen = { mark: 0, name: 0 };
      // (65: the line's name and the price paid's would meet)
      for (const [w, h, seeds] of [[330, 130, [...Array.from({ length: 20 }, (_, i) => i + 1), 65]], [239, 73, [119, 127, 131]]] as const) {
        legendAt(4, 4, w, h);
        for (const seed of seeds) {
          const days = walk(seed, 400);
          const ui = render(chartOf(days, answer(days), 120));
          const of = { mark: [...ui.container.querySelectorAll('[data-testid^="chart-dev25-mark-"] rect')].map(boxOf), name: [...ui.container.querySelectorAll('[data-testid^="chart-dev25-name-"]')].map(wordOf) };
          for (const kind of ["mark", "name"] as const) {
            seen[kind] += of[kind].length;
            of[kind].forEach((a, i) => of[kind].slice(i + 1).forEach((b) => share(a, b) > 0 && over.push(`${kind} ${seed}`)));
          }
          ui.unmount();
        }
      }
      expect(over).toEqual([]);
      expect(seen.mark).toBeGreaterThan(20);
      expect(seen.name).toBeGreaterThan(25);
    }, 60_000);

    it("no two marks' beaks cross: each is read to its own candle", () => {
      const crossed: string[] = [];
      let beaks = 0;
      for (const w of [120, 239]) {
        legendAt(4, 4, w, 73);
        for (const seed of [...Array.from({ length: 60 }, (_, i) => i + 1), 110]) {
          const days = walk(seed, 400);
          const ui = render(chartOf(days, answer(days), 120));
          const all = [...ui.container.querySelectorAll('[data-testid="chart-dev25"] polygon')].map((p): Beak => {
            const [tip, a, b] = p.getAttribute("points")!.split(" ").map((q) => q.split(",").map(Number));
            return { tip: [tip[0], tip[1]], foot: [(a[0] + b[0]) / 2, a[1]] };
          });
          beaks += all.length;
          all.forEach((a, i) => all.slice(i + 1).forEach((b) => beaksCross(a, b) && crossed.push(`${w} ${seed}`)));
          ui.unmount();
        }
      }
      expect(beaks).toBeGreaterThan(150);
      expect(crossed).toEqual([]);
    }, 120_000);

    it("a buy signal's mark is under its candle and a sale's over it, but for the few that would hide much there", () => {
      legendAt(4, 4, 239, 73);
      let [own, other] = [0, 0];
      for (let seed = 1; seed <= 30; seed++) {
        const days = walk(seed, 400);
        const ui = render(chartOf(days, answer(days), 120));
        const g = screen.getByTestId("chart-dev25");
        const tips = [...g.querySelectorAll("polygon")].map((p) => p.getAttribute("points")!.split(" ").map((q) => q.split(",").map(Number)));
        [...g.querySelectorAll('[data-testid^="chart-dev25-mark-"]')].forEach((m, k) => {
          const buySide = /-(buy|odd|passed)$/.test(m.getAttribute("data-testid")!);
          const [tip, foot] = tips[k];
          if (foot[1] > tip[1] === buySide) own++;
          else other++;
          // (its beak starts at its candle and ends at its box)
          const box = m.querySelector("rect")!;
          const [x, y, w, h] = ["x", "y", "width", "height"].map((a) => Number(box.getAttribute(a)));
          expect(tips[k][1][0]).toBeGreaterThanOrEqual(x - 0.01);
          expect(tips[k][2][0]).toBeLessThanOrEqual(x + w + 0.01);
          expect([y, y + h].some((edge) => Math.abs(edge - foot[1]) < 0.01)).toBe(true);
        });
        ui.unmount();
      }
      expect(own + other).toBeGreaterThan(40);
      // (four, were the other side as good a place as its own)
      expect(other).toBeLessThanOrEqual(2);
    }, 60_000);

    it("where something stands straight under its candle a mark goes a little aside, beside it", () => {
      const days = made([...flat(60, 1000), 790, { o: 950, c: 960 }, ...flat(20, 1000)]);
      const place = () => {
        const ui = render(chartOf(days, answer(days), 60));
        const [cx, tip] = ui.container.querySelector('[data-testid="chart-dev25"] > polygon')!.getAttribute("points")!.split(" ")[0].split(",").map(Number);
        const box = ui.container.querySelector('[data-testid="chart-dev25-mark-buy"] rect')!;
        const [x, y, w] = ["x", "y", "width"].map((a) => Number(box.getAttribute(a)));
        ui.unmount();
        return { cx, tip, aside: Math.abs(x + w / 2 - cx) / w, y };
      };
      legendAt(4, 4, 90, 14);
      const free = place();
      expect(free.aside).toBeLessThan(0.01);
      legendAt(free.cx - 3, free.tip, 6, 200);
      const moved = place();
      expect(moved.aside).toBeCloseTo(0.6, 2);
      expect(moved.y).toBe(free.y);
    });

    it("sales refused three days running: every mark can be read", () => {
      legendAt(4, 4, 239, 73);
      const days = made([...STUCK.slice(0, -1), 805, { o: 790, c: 805 }, { o: 790, c: 805 }, { o: 790, c: 780 }, ...flat(38, 780)]);
      const ui = render(chartOf(days, answer(days), 120));
      const marks = [...ui.container.querySelectorAll('[data-testid^="chart-dev25-mark-"]')];
      expect(marks.map((m) => m.textContent!.replace(/^.*。/, ""))).toEqual(["買いの合図", "まだ損", "売りの合図", "売らず", "売りの合図", "売らず", "売りの合図", "売らず"]);
      const box = marks.map((m) => ["x", "y", "width", "height"].map((a) => Number(m.querySelector("rect")!.getAttribute(a))));
      const on = box.flatMap(([x, y, w, h], i) => box.slice(i + 1).filter(([a, b, c, d]) => x < a + c && a < x + w && y < b + d && b < y + h));
      expect(on).toEqual([]);
    });

    it("keeps the marks and the names clear of the trend lines' words, of GC and DC, and of one another", () => {
      type Box = [left: number, top: number, right: number, bottom: number];
      const num = (el: Element, k: string) => Number(el.getAttribute(k));
      // (a word's letters: from its line up most of its size)
      const word = (el: Element): Box => {
        const size = num(el, "font-size");
        const w = widthOf(el, 0.55);
        const left = startOf(el, w);
        return [left, num(el, "y") - size * 0.75, left + w, num(el, "y")];
      };
      const over = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      legendAt(4, 4, 239, 73);
      const count = (shown: number) => {
        const hits = { guide: 0, cross: 0, own: 0 };
        const seen = { guide: 0, cross: 0, own: 0 };
        for (let seed = 1; seed <= 30; seed++) {
          const days = walk(seed, shown + 100);
          const ui = render(chartOf(days, answer(days), shown));
          const all = (css: string) => [...ui.container.querySelectorAll(css)];
          const mine = [
            ...all('[data-testid^="chart-dev25-mark-"] rect').map((r): Box => [num(r, "x"), num(r, "y"), num(r, "x") + num(r, "width"), num(r, "y") + num(r, "height")]),
            ...all('[data-testid^="chart-dev25-name-"]').map(word),
          ];
          const others = { guide: all('[data-testid="chart-trendguide"] text, [data-testid="chart-srzone-labels"] text').map(word), cross: all('[data-testid="chart-macross"] text').map(word) };
          for (const k of ["guide", "cross"] as const) {
            seen[k] += others[k].length;
            hits[k] += others[k].filter((o) => mine.some((m) => over(m, o))).length;
          }
          seen.own += mine.length;
          hits.own += mine.filter((m, i) => mine.some((o, k) => k > i && over(m, o))).length;
          ui.unmount();
        }
        return { hits, seen };
      };
      const short = count(120);
      expect(short.seen.guide).toBeGreaterThan(100);
      expect(short.seen.own).toBeGreaterThan(80);
      expect([short.hits.guide, short.hits.own]).toEqual([0, 0]);
      // (the averages of 50 and 200 days need more of them; many more labels then: not all can be clear)
      const long = count(330);
      expect(long.seen.cross).toBeGreaterThan(15);
      expect(long.hits.cross).toBe(0);
    }, 60_000);

    it("moves nothing else on the chart — no word of the trend lines or of the other overlays — with its marks on it", () => {
      legendAt(4, 4, 239, 73);
      // (a signal of the app's own that is off the screen: the chart keeps room for labels with the method and without it)
      const away = { datetime: "2019-01-01", barsAgo: 900, side: "BUY" as const, rule: "level_reject", level: 1, entry: 1, stop: 1, target: 1, stop_atr: 1, outcome: "open" as const, bars: null, mfe_r: null };
      let [marks, words] = [0, 0];
      for (let seed = 1; seed <= 30; seed++) {
        const days = walk(seed, 400);
        const draw = (r: Dev25Read) => {
          const ui = render(<PriceChart candles={bars(days.slice(-120))} pair="9999.T" marks={[away]} dev25={r} />);
          const [mine, guide] = [screen.queryAllByTestId(/^chart-dev25-mark/).length, screen.queryByTestId("chart-trendguide")?.querySelectorAll("text").length ?? 0];
          screen.getByTestId("chart-dev25").remove();
          const html = screen.getByTestId("chart-price").innerHTML.replace(/:r[0-9a-z]+:/g, "");
          ui.unmount();
          return { mine, guide, html };
        };
        const r = answer(days);
        // (the same line, and so the same scale, with nothing bought)
        const [bare, full] = [draw({ ...r, trades: [], order: null }), draw(r)];
        expect(bare.mine).toBe(0);
        expect(full.html).toBe(bare.html);
        marks += full.mine;
        words += full.guide;
      }
      expect(marks).toBeGreaterThan(40);
      expect(words).toBeGreaterThan(40);
    }, 60_000);

    it("while a candle is read, the legend's longer text moves no mark", () => {
      const days = made([...flat(60, 1000), 790, { o: 950, c: 960 }, ...flat(20, 1000)]);
      legendAt(4, 4, 90, 14);
      render(chartOf(days, answer(days), 60));
      const svg = screen.getByTestId("chart-price");
      const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
      svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
      const places = () => [...screen.getByTestId("chart-dev25").querySelectorAll("rect")].map((r) => `${r.getAttribute("x")},${r.getAttribute("y")}`).join(" ");
      const tell = () => act(() => [...again].forEach((f) => f()));
      const before = places();
      expect(before).not.toBe("");
      fireEvent.mouseMove(svg, { clientX: W * 0.3, clientY: H / 2 });
      expect(text("chart-legend-dev25")).toMatch(/^買いの線 \d+\.\d$/);
      // the reading takes more room, over where a mark stands
      const [bx, by] = before.split(" ")[0].split(",").map(Number);
      legendAt(bx, by, 12, 8);
      tell();
      expect(places()).toBe(before);
      // (the same box without the crosshair does move them)
      fireEvent.mouseLeave(svg);
      expect(text("chart-legend-dev25")).toContain("（あと");
      tell();
      expect(places()).not.toBe(before);
    });

    // a chart with a mark, and the crosshair put on it; where its marks stand, and which of them are under the legend
    const pointed = () => {
      const days = made([...flat(60, 1000), 790, { o: 950, c: 960 }, ...flat(20, 1000)]);
      legendAt(4, 4, 90, 14);
      const ui = render(chartOf(days, answer(days), 60));
      const svg = screen.getByTestId("chart-price");
      const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
      svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
      const places = () => [...screen.getByTestId("chart-dev25").querySelectorAll("rect")].map((r) => ["x", "y", "width", "height"].map((k) => Number(r.getAttribute(k))));
      const first = places()[0];
      const under = () => places().filter(([x, y, w, h]) => x < first[0] + first[2] && first[0] < x + w && y < first[1] + first[3] && first[1] < y + h);
      return { ui, svg, places, under, legendOver: () => legendAt(...(first as [number, number, number, number])), point: () => fireEvent.mouseMove(svg, { clientX: W * 0.3, clientY: H / 2 }) };
    };
    const reading = () => /^買いの線 \d+\.\d$/.test(text("chart-legend-dev25"));

    it("full screen with the crosshair on: the new legend is measured, no mark is under it", () => {
      const c = pointed();
      c.point();
      expect(reading()).toBe(true);
      c.legendOver();
      fireEvent.click(screen.getByTestId("chart-fullscreen"));
      expect(reading()).toBe(true);
      expect(c.places().length).toBeGreaterThan(0);
      expect(c.under()).toEqual([]);
    });
    const resize = (w: number, h: number) => act(() => {
      [size.w, size.h] = [w, h];
      [...again].forEach((f) => f());
    });
    it("on a phone on its side the newest end of the buy line is not under its name: where it stands now is to be seen. The name stays by it, down to the floor of the chart", () => {
      const down = (n: number, by: number) => Array.from({ length: n }, (_, i) => 1000 - by * i);
      // a made-up share up to `k` days after a signal of its (its last one, or that of the trade named)
      const upTo = (seed: number, k: number, trade = -1) => {
        const all = walk(seed, 400);
        const signal = answer(all).trades.slice(trade)[0].signal.day;
        return all.slice(0, all.findIndex((d) => d.day === signal) + k);
      };
      // the line the lowest thing on the chart, with little room under its end: nothing bought yet, just bought, held for weeks;
      // and one the mean runs down beside. (`back`: how far from the newest end the name is at most. A step of its places is 30)
      const scenes: Array<[what: string, days: Dev25Day[], shown: number, back: number]> = [
        ["down", made(down(260, 1.25)), 120, 2],
        ["down, faster", made(down(260, 1.5)), 120, 2],
        ["down, then still", made([...down(200, 2), ...flat(30, 602)]), 120, 2],
        ["down, then up", made([...down(220, 1.5), ...Array.from({ length: 12 }, (_, i) => 671.5 + 3 * (i + 1))]), 120, 2],
        ["a wave", made(Array.from({ length: 260 }, (_, i) => 900 + 90 * Math.cos((i - 259) / 19 + Math.PI))), 120, 2],
        ["12", upTo(12, 37), 120, 2],
        ["20", upTo(20, 4), 120, 31],
        ["93", upTo(93, 38), 60, 2],
        ["127", upTo(127, 61, 1), 60, 31],
        ["18", upTo(18, 2), 120, 31],
        ["2", upTo(2, 4), 120, 31],
      ];
      const said: string[] = [];
      try {
        for (const [what, days, shown, back] of scenes) for (const [w, h] of [[750, 262], [844, 310]]) {
          [size.w, size.h] = [390, 0];
          const { ui, names, at, last } = fresh(1, shown, "ja", days, 390, () => {
            fireEvent.click(screen.getByTestId("chart-fullscreen"));
            resize(w, h);
          });
          const q = names.find((o) => o.kind === "line")!;
          const end = last("chart-dev25-line");
          if (q.right > end - 2 && q.off(at("chart-dev25-line", end)[0]) < 1) said.push(`${what}, ${w} wide: the end is under the name`);
          if (end - q.right > back) said.push(`${what}, ${w} wide: ${Math.round(end - q.right)} back`);
          ui.unmount();
        }
      } finally {
        [size.w, size.h] = [390, 0];
      }
      expect(said).toEqual([]);
    }, 60_000);
    it("the phone turned in full screen while a candle is read: the legend, laid out anew, is measured again", () => {
      const turn = () => resize(844, 390);
      try {
        // (where the marks stand once turned, with nothing over them)
        const calm = pointed();
        fireEvent.click(screen.getByTestId("chart-fullscreen"));
        turn();
        const spot = calm.places()[0] as [number, number, number, number];
        calm.ui.unmount();
        [size.w, size.h] = [390, 0];
        const c = pointed();
        c.point();
        fireEvent.click(screen.getByTestId("chart-fullscreen"));
        expect(reading()).toBe(true);
        legendAt(...spot);
        turn();
        expect(reading()).toBe(true);
        expect(c.places().length).toBeGreaterThan(0);
        expect(c.places().filter(([x, y, w, h]) => x < spot[0] + spot[2] && spot[0] < x + w && y < spot[1] + spot[3] && spot[1] < y + h)).toEqual([]);
      } finally {
        [size.w, size.h] = [390, 0];
      }
    });
    it("a chart that is only a little higher while a candle is read keeps the legend it had: no mark moves for the reading's longer text", () => {
      try {
        const calm = pointed();
        fireEvent.click(screen.getByTestId("chart-fullscreen"));
        resize(390, 600);
        resize(390, 604);
        const there = calm.places();
        calm.ui.unmount();
        [size.w, size.h] = [390, 0];
        const c = pointed();
        c.point();
        fireEvent.click(screen.getByTestId("chart-fullscreen"));
        resize(390, 600);
        expect(reading()).toBe(true);
        legendAt(...(there[0] as [number, number, number, number]));
        resize(390, 604);
        expect(c.places()).toEqual(there);
      } finally {
        [size.w, size.h] = [390, 0];
      }
    });
    it("in full screen the four prices of a candle take a line as high as the price they stand in for: a mere tap makes the drawing no higher", () => {
      const c = pointed();
      fireEvent.click(screen.getByTestId("chart-fullscreen"));
      expect(screen.getByTestId("chart-fullscreen-price").querySelector("span > span")!.className).toContain("text-lg");
      c.ui.unmount();
      const d = pointed();
      d.point();
      fireEvent.click(screen.getByTestId("chart-fullscreen"));
      expect(text("chart-fullscreen-price")).toMatch(/^始 /);
      // (text-lg stands in a line of 1.75rem, as leading-7 is; four prices of five figures are 300 px long, and 288 with
      // the tight letters: a phone of 320 px has 296 for them)
      expect(screen.getByTestId("chart-fullscreen-price").querySelector("span")!.className).toBe("text-xs text-muted-foreground leading-7 tracking-tight");
      d.ui.unmount();
      // a chart that is not given the method is as it was
      const days = made([...flat(60, 1000), 790, { o: 950, c: 960 }, ...flat(20, 1000)]);
      render(chartOf(days, "without", 60));
      const svg = screen.getByTestId("chart-price");
      const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
      svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
      fireEvent.mouseMove(svg, { clientX: W * 0.3, clientY: H / 2 });
      fireEvent.click(screen.getByTestId("chart-fullscreen"));
      expect(text("chart-fullscreen-price")).toMatch(/^始 /);
      expect(screen.getByTestId("chart-fullscreen-price").querySelector("span")!.className).toBe("text-xs text-muted-foreground");
    });
    it("no mark moves when the crosshair comes, though the legend is larger then; once it is gone the legend is measured again", () => {
      const c = pointed();
      const before = c.places();
      c.legendOver();
      c.point();
      expect(reading()).toBe(true);
      expect(c.places()).toEqual(before);
      fireEvent.mouseLeave(c.svg);
      expect(reading()).toBe(false);
      expect(c.places()).toHaveLength(before.length);
      expect(c.under()).toEqual([]);
    });
  });

  it("names the price paid only where some of its line is on screen: not of a share sold at the first candle there, or bought at the last", () => {
    // held for forty days at 800, sold at an open
    const days = made([...flat(60, 1000), 790, { o: 800, c: 780 }, ...flat(40, 780), 805, { o: 810, c: 1000 }, ...flat(20, 1000)]);
    const [bought, sold] = [61, 103];
    const r = answer(days);
    expect(r.trades.map((t) => [t.paid, t.bought, t.sold])).toEqual([[800, dayName(bought), dayName(sold)]]);
    const named = (from: number, to?: number) => {
      const ui = render(<PriceChart candles={bars(days.slice(from, to))} pair="9999.T" dev25={r} />);
      const said = [screen.queryAllByTestId(/chart-dev25-name-paid/).length, screen.queryAllByTestId("chart-dev25-paid").length];
      ui.unmount();
      return said;
    };
    expect(named(sold - 30)).toEqual([1, 1]);
    expect(named(sold)[0]).toBe(0);
    expect(named(sold + 1)).toEqual([0, 0]);
    // (the screen moved back to the day it was bought)
    expect(named(0, bought + 1)[0]).toBe(0);
    expect(named(0, bought + 9)).toEqual([1, 1]);
    // bought this morning and held: its line runs on to the right
    const today = days.slice(0, bought + 1);
    render(chartOf(today, answer(today), 60));
    expect(screen.getAllByTestId("chart-dev25-paid")).toHaveLength(1);
    expect(screen.getAllByTestId(/chart-dev25-name-paid/)).toHaveLength(1);
  });

  it("moves nothing else on the chart while its line is off the scale; then its name points to it", () => {
    // candles between 995 and 1005: the line, 200 lower, would leave them a line of dots
    const days = made(wave(200, 5));
    const plain = render(chartOf(days, "without"));
    const before = screen.getByTestId("chart-price").innerHTML;
    const range = scale();
    expect(range.length).toBeGreaterThan(3);
    plain.unmount();
    render(chartOf(days));
    expect(text("chart-dev25-name-line")).toBe("↓ 買いの線");
    expect(scale()).toEqual(range);
    screen.getByTestId("chart-dev25").remove();
    expect(screen.getByTestId("chart-price").innerHTML.replace(/:r[0-9a-z]+:/g, "")).toBe(before.replace(/:r[0-9a-z]+:/g, ""));
  });

  it("takes the line into the scale while the candles keep half the height — by the closed ones, so a moving price never switches it", () => {
    // candles 900–1100 against a line at 800: two thirds of the height
    const days = made(wave(200, 100));
    const plain = render(chartOf(days, "without"));
    const own = scale();
    plain.unmount();
    const withLine = render(chartOf(days));
    expect(text("chart-dev25-name-line")).toBe("買いの線");
    expect(own[0]).toBeGreaterThan(880);
    expect(scale()[0]).toBeLessThan(800);
    // a finger's small drag to the left opens room beside the newest candle, every candle still there: the scale stays
    const svg = screen.getByTestId("chart-price");
    const whole = scale();
    const finger = (type: string, clientX: number) => {
      const e = new MouseEvent(type, { bubbles: true, clientX, clientY: 60, button: 0 });
      Object.defineProperties(e, { pointerType: { value: "touch" }, pointerId: { value: 1 } });
      act(() => void svg.dispatchEvent(e));
    };
    const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const wide = () => Number(svg.querySelector('[data-testid="chart-candles"] rect')!.getAttribute("width"));
    const slot = wide();
    finger("pointerdown", 300);
    finger("pointermove", 200);
    finger("pointerup", 200);
    expect(wide()).toBeLessThan(slot);
    expect(scale()).toEqual(whole);
    expect(text("chart-dev25-name-line")).toBe("買いの線");
    // zoomed in, the scale is the candles' own
    fireEvent.click(screen.getByTestId("chart-zoom-in"));
    const zoomed = scale();
    withLine.unmount();
    const plainToo = render(chartOf(days, "without"));
    fireEvent.click(screen.getByTestId("chart-zoom-in"));
    expect(zoomed).toEqual(scale());
    plainToo.unmount();
    // the newest day still trades: at each price within the others' range the scale is the same
    const r = answer(days, "11:00", "10:45");
    const scales = [960, 1000, 1050].map((close) => {
      const cs = bars(days.slice(-120));
      cs[cs.length - 1] = { ...cs[cs.length - 1], close, high: 1060, low: 950 };
      const ui = render(<PriceChart candles={cs} pair="9999.T" dev25={r} formingLast />);
      const out = scale();
      ui.unmount();
      return out.join(" ");
    });
    // (the line's own newest point moves a little with the price, far from the bottom it sets)
    expect(new Set(scales).size).toBe(1);
    expect(Number(scales[0].split(" ")[0])).toBeLessThan(800);
    // closed candles between 940 and 1060 keep under half of the height with the line in: it stays out, and a day that
    // runs up to 1100 (with which they would keep more than half) does not bring it in
    const small = made(wave(200, 60));
    const s = answer(small, "11:00", "10:45");
    for (const close of [1000, 1100]) {
      const cs = bars(small.slice(-120));
      cs[cs.length - 1] = { ...cs[cs.length - 1], open: 1000, close, high: close, low: 1000 };
      const ui = render(<PriceChart candles={cs} pair="9999.T" dev25={s} formingLast />);
      expect(text("chart-dev25-name-line")).toBe("↓ 買いの線");
      ui.unmount();
    }
  });

  it("has a colour of its own on each background", () => {
    const days = made(STUCK);
    const colour = () => screen.getByTestId("chart-dev25-line").getAttribute("stroke");
    const ui = render(chartOf(days));
    expect(colour()).toBe("#A0943C");
    act(() => setChartPrefs({ theme: "light" }));
    expect(colour()).toBe("#7D5E07");
    ui.unmount();
  });

  it("in English no Japanese is left", () => {
    const days = made(SOLD);
    render(chartOf(days, answer(days)), "en");
    const said = ["chart-dev25", "chart-legend-dev25", "chart-dev25-legend", "chart-overlay-name-dev25"].map(text).join(" ");
    expect(said).toContain("Buy signal");
    expect(said).not.toMatch(/[\u3000-\u9fff]/);
  });

  it("a line that ends at a jump in the prices, and a mean of a day or two, have their names too", () => {
    // halved 10 days ago: no line since, as the closes before the jump are in every mean
    const split = made([...wave(90, 100), ...flat(10, 480)]);
    const ui = render(chartOf(split, answer(split), 60));
    expect(text("chart-legend-dev25")).toBe("買いの線 —");
    const name = screen.getByTestId("chart-dev25-name-line");
    expect(name.textContent).toBe("買いの線");
    const xs = screen.getByTestId("chart-dev25-line").getAttribute("d")!.trim().split(/\s+/).map((p) => Number(p.slice(1).split(",")[0]));
    expect(Number(name.getAttribute("x"))).toBeLessThan(Math.max(...xs));
    ui.unmount();
    // the signal came yesterday: the mean is two candles long
    const fresh = made([...flat(60, 1000), 790, { o: 800, c: 800 }]);
    render(chartOf(fresh, answer(fresh), 60));
    expect(pathYs("chart-dev25-mean")).toHaveLength(2);
    expect(text("chart-dev25-name-mean")).toBe("25日平均");
  });

  it("scrolled back, a line off the scale is pointed to as well", () => {
    const days = made(wave(200, 5));
    render(chartOf(days));
    fireEvent.click(screen.getByTestId("chart-zoom-in"));
    fireEvent.click(screen.getByTestId("chart-zoom-in"));
    expect(text("chart-legend-dev25")).toMatch(/^買いの線 \d+\.\d（あと\d+\.\d%）$/);
    const svg = screen.getByTestId("chart-price");
    const [, , W, H] = svg.getAttribute("viewBox")!.split(" ").map(Number);
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: W, height: H, right: W, bottom: H, x: 0, y: 0, toJSON() {} }) as DOMRect;
    const candles = () => screen.getByTestId("chart-candles").innerHTML;
    const before = candles();
    for (const [type, clientX] of [["pointerdown", 100], ["pointermove", 400], ["pointerup", 400]] as const) {
      const e = new MouseEvent(type, { bubbles: true, clientX, clientY: 60, button: 0 });
      Object.defineProperties(e, { pointerType: { value: "touch" }, pointerId: { value: 1 } });
      act(() => void svg.dispatchEvent(e));
    }
    expect(candles()).not.toBe(before);
    expect(text("chart-legend-dev25")).toMatch(/^買いの線 \d+\.\d$/);
    expect(text("chart-dev25-name-line")).toBe("↓ 買いの線");
  });

  it("a name goes to the first place clear of the boxes, else where it covers the least of them", () => {
    const at = (left: number, top: number) => ({ left, top, w: 10, h: 10 });
    const box = { left: 0, top: 0, w: 20, h: 20 };
    expect(clearest([at(0, 0), at(40, 0), at(80, 0)], [box])).toEqual(at(40, 0));
    expect(clearest([at(0, 0), at(15, 0), at(5, 5)], [box])).toEqual(at(15, 0));
    expect(clearest([at(3, 4)], [box])).toEqual(at(3, 4));
    // (a box ten times as bad to cover: rather the whole of another than a part of it)
    const heavy = { left: 100, top: 0, w: 20, h: 20, weight: 10 };
    expect(clearest([at(115, 0), at(0, 0)], [box, heavy])).toEqual(at(0, 0));
    expect(clearest([at(115, 0), at(0, 0)], [box, { ...heavy, weight: 1 }])).toEqual(at(115, 0));
    expect(covered(at(0, 0), [box])).toBe(121);
    expect(covered(at(40, 0), [box, heavy])).toBe(0);
    // only where it may go: the best of those, and nowhere if there are none
    expect(clearest([at(0, 0), at(40, 0), at(80, 0)], [box], (p) => p.left !== 40)).toEqual(at(80, 0));
    expect(clearest([at(0, 0), at(15, 0), at(40, 0)], [box], (p) => p.left < 40)).toEqual(at(15, 0));
    expect(clearest([at(0, 0), at(40, 0)], [box], () => false)).toBe(null);
    expect(clearest([], [box])).toBe(null);
    // (a place that counts as covering something of itself)
    expect(clearest([{ ...at(40, 0), extra: 5 }, at(80, 0)], [box])).toEqual(at(80, 0));
    expect(clearest([{ ...at(40, 0), extra: 5 }, at(0, 0)], [box])).toEqual({ ...at(40, 0), extra: 5 });
  });

  it("two boxes are as far apart as their nearest edges; two beaks cross only where each lies on both sides of the other", () => {
    const at = (left: number, top: number, w = 10, h = 10) => ({ left, top, w, h });
    expect([apart(at(0, 0), at(5, 5)), apart(at(0, 0), at(10, 0)), apart(at(0, 0, 100, 100), at(40, 40))]).toEqual([0, 0, 0]);
    expect([apart(at(0, 0), at(17, 5)), apart(at(17, 5), at(0, 0)), apart(at(0, 0), at(5, 32)), apart(at(5, 32), at(0, 0))]).toEqual([7, 7, 22, 22]);
    expect([apart(at(0, 0), at(13, 14)), apart(at(13, 14), at(0, 0)), apart(at(0, 20), at(13, 6))]).toEqual([5, 5, 5]);
    const beak = (x: number, y: number, a: number, b: number): Beak => ({ tip: [x, y], foot: [a, b] });
    const one = beak(0, 0, 10, 10);
    expect([beaksCross(one, beak(0, 10, 10, 0)), beaksCross(beak(0, 10, 10, 0), one)]).toEqual([true, true]);
    // side by side; one ending short of the other; both from one candle; one behind the other on one line
    expect([beak(2, 0, 12, 10), beak(0, 10, 4, 6), beak(0, 0, 10, -10), beak(12, 12, 20, 20), beak(4, 6, 0, 10)].map((b) => beaksCross(one, b) || beaksCross(b, one))).toEqual([false, false, false, false, false]);
  });
});

describe("under the chart: what it stands at, and the past signals (Dev25Panel)", () => {
  const panel = (specs: Spec[], h = "20:00", priced = "15:30", o: Parameters<typeof answer>[3] = {}, locale: "ja" | "en" = "ja") => {
    const days = made(specs);
    const r = answer(days, h, priced, o);
    return { r, days, ui: render(<Dev25Panel dev25={r} candles={bars(days)} pricedAt={null} />, locale) };
  };
  const now = () => text("live-dev25-now");
  const short = (i: number) => `${Number(dayName(i).slice(5, 7))}/${Number(dayName(i).slice(8, 10))}`;

  it("says each state with its numbers", () => {
    const said = (...a: Parameters<typeof panel>) => {
      const { ui } = panel(...a);
      const out = now();
      ui.unmount();
      return out;
    };
    expect(said(flat(60, 1000))).toBe("いまは合図なし。買いの線は 800.0円（25日平均 1000.0円の20%下）で、いまの 1000.0円から、あと20.0%です。");
    expect(said(flat(20, 1000))).toBe("日足がまだ 20本しかないので、判定できません（26本目から判定します）。");
    const signal = [...flat(60, 1000), 790];
    expect(said(signal)).toBe(
      `${short(60)} の終値で、買いの合図が出ました。終値 790.0円は、25日平均 991.6円の20.3%下です。この計算では、次の営業日の始値で買います。買うことをすすめるものではありません。` +
        "この日は、前の日から −21.0% 動いています。株式分割の直し漏れのこともあるので、分割の知らせがないか確かめてください。",
    );
    expect(said(signal, "11:00", "10:45")).toContain(`いまの 790.0円は、買いの線 793.2円以下です。${short(60)} の終値も線以下なら、買いの合図になります。`);
    // held under the price paid: the loss and the deepest one, and no word that it comes back
    const lost = said([...signal, { o: 800, c: 700, l: 640 }, 720]);
    expect(lost).toContain(`持っている計算です（${short(61)} の始値 800.0円で買い、買ってから1営業日）。いま 720.0円で、含み損 −10.0%。途中のいちばん深い含み損 −20.0%。`);
    expect(lost).toContain("その日が来るとは限りません。");
    expect(said(STUCK)).toContain("買った値段より下なので「まだ損」です。");
    const sell = said([...signal, { o: 770, c: 1005 }]);
    expect(sell).toContain("終値 1005.0円は、25日平均 991.8円以上で、買った値段（計算）770.0円以上です。この計算では、次の営業日の始値で売ります。その始値が買った値段より下なら、売らずに持ち続けます。");
    const sold = said([...signal, { o: 770, c: 1005 }, { o: 1000, c: 1000 }], "11:00", "10:45");
    expect(sold).toContain(`${short(62)} の始値 1000.0円で売った計算です（+29.9%、1営業日）。`);
    expect(sold).toContain("今日の始値は仮の値です（あとで直ることがあります）。");
    expect(sold).toContain(`${short(62)} の分は、東証の終値（15:30）が届いてから判定します`);
    // a jump among the closes: no line, no mean, and no word that the price is under the mean
    const jumped = said([...flat(60, 1000), ...flat(3, 500)]);
    expect(jumped).toContain("いまは買いの線も25日平均も出していません。");
    expect(jumped).toContain("※ この計算には、値段が大きく飛んだ日");
    expect(jumped).not.toContain("—");
    // judged by the clock, for want of the closing price
    expect(said(flat(60, 1000), "16:35", "14:10")).toContain("15:30の値段を確かめられなかったので、16:30に時刻で区切って、最後に届いた値段で判定しました。");
    // Yahoo has a price of a day it gives no whole row for
    expect(said(flat(60, 1000), "10:00", "09:30", { on: dayName(60), pricedOn: dayName(60) })).toContain(`${short(60)} の日足が、まだそろっていません。`);
  });

  // the morning after a day that has no close yet: these days, that day, and the day trading now
  const waiting = (specs: Spec[]) => {
    const days = made([...specs, 640, { o: 650, c: 655 }]);
    const [gone, today] = [specs.length, specs.length + 1];
    const rows = days.map((d, i) => (i === gone ? { ...d, close: null } : d));
    const at = (h: string) => Date.parse(`${dayName(today)}T${h}:00+09:00`);
    const r = dev25Read(rows, at("10:00"), { price: 655, at: at("09:45") }, false, 121)!;
    return { r, candles: bars(days.filter((_, i) => i !== gone)), day: short(specs.length - 1), gone: short(gone) };
  };

  it("while the day before has no close yet, nothing is said to be of now: every number says its day, in the list and on the chart too", () => {
    const signal = [...flat(60, 1000), 790];
    const states: Array<[Spec[], (day: string, gone: string) => string]> = [
      [flat(60, 1000), (d) => `${d} の終値では、合図なし。買いの線は 800.0円（25日平均 1000.0円の20%下）で、${d} の終値の 1000.0円から、あと20.0%です。`],
      [signal, (d, gone) => `${d} の終値で、買いの合図が出ました。終値 790.0円は、25日平均 991.6円の20.3%下です。この計算では、${gone} の始値で買ったことになります。`],
      [[...signal, { o: 800, c: 700 }], (d) => `${d} の終値 700.0円で、含み損 −12.5%。途中のいちばん深い含み損 −12.5%。売りの合図は、終値が「25日平均（この時 979.6円）以上」`],
      [[...signal, { o: 1010, c: 1000 }], () => "25日平均（この時 991.6円）には戻りましたが、買った値段より下なので「まだ損」です。"],
      [[...signal, { o: 770, c: 800 }], () => "買った値段以上ですが、まだ25日平均（この時 983.6円）より下なので、売りの合図は出ていません。"],
      [[...signal, { o: 770, c: 1005 }], (_, gone) => `この計算では、${gone} の始値で売ったことになります。その始値が買った値段より下だった時は、売らずに持ち続けます。`],
      [[...signal, { o: 770, c: 1005 }, { o: 1000, c: 1000 }], (d) => `${d} の終値では、合図なし。`],
    ];
    for (const [specs, words] of states) {
      const { r, candles, day, gone } = waiting(specs);
      expect([r.to, r.missing, r.today]).toEqual([dayName(specs.length - 1), dayName(specs.length), null]);
      for (const locale of ["ja", "en"] as const) {
        const ui = render(<><Dev25Panel dev25={r} candles={candles} pricedAt={null} /><PriceChart candles={candles.slice(-120)} pair="9999.T" dev25={r} /></>, locale);
        // (first of all which day is waited for)
        expect(screen.getByTestId("live-dev25-now").children[0].textContent).toBe(
          locale === "ja"
            ? `${gone} の日足が、まだそろっていません。そろうまでは、${day} の終値までの計算です（いまの値段は、まだ入れていません）。`
            : `The daily bar of ${gone} is not complete yet. Until it is, this is the count up to the close of ${day} (the price now is not in it yet).`,
        );
        if (locale === "ja") expect(now()).toContain(words(day, gone));
        screen.getByTestId("live-dev25-missing").remove();
        const said = ["live-dev25-now", "live-dev25-totals", "live-dev25-list", "live-dev25-pending"].map((id) => screen.queryByTestId(id)?.textContent ?? "").join("");
        expect(said).not.toMatch(locale === "ja" ? /いま(?!す|した|せん)/ : /\bnow\b/i);
        expect(text("chart-legend-dev25")).toMatch(locale === "ja" ? new RegExp(`^買いの線 \\d+\\.\\d（${day} の時点）$`) : new RegExp(`^Buy line \\d+\\.\\d \\(as of ${day}\\)$`));
        ui.unmount();
      }
    }
    // what the list says of one still held, and of a signal not in it yet
    const held = waiting([...signal, { o: 800, c: 700 }]);
    const first = render(<Dev25Panel dev25={held.r} candles={held.candles} pricedAt={null} />);
    expect(text("live-dev25-totals")).toContain(`1回あたり −12.5%（まだ持っている分も、${held.day} の終値で入れた数字）`);
    expect(text("live-dev25-row")).toContain(`まだ持っている（${held.day} の終値 700.0円）${held.day} の終値で −12.5%・買ってから0営業日`);
    first.unmount();
    const bought = waiting(signal);
    render(<Dev25Panel dev25={bought.r} candles={bought.candles} pricedAt={null} />);
    expect(text("live-dev25-pending")).toBe(`${dayName(60).replace(/-/g, "/")} の分は、${dayName(61).replace(/-/g, "/")} の始値で買ったとして、その日の日足がそろってからこの一覧に入ります。`);
  });

  it("lists every trade with what it made, how deep it went and how long it took; those still held are in the sums", () => {
    const { r } = panel([...SOLD, 600, { o: 620, c: 550, l: 500 }, 545]);
    expect(r.trades).toHaveLength(2);
    const rows = screen.getAllByTestId("live-dev25-row");
    // the newest first
    expect(rows.map((x) => x.getAttribute("data-held"))).toEqual(["true", "false"]);
    const d = (i: number) => dayName(i).replace(/-/g, "/");
    expect(rows[0].textContent).toContain(`買いの合図 ${d(101)} → ${d(102)} の始値 620.0円`);
    expect(rows[0].textContent).toContain("まだ持っている（いま 545.0円）いま −12.1%・買ってから1営業日・途中のいちばん深い含み損 −19.4%");
    expect(rows[1].textContent).toContain(`買いの合図 ${d(60)} → ${d(61)} の始値 950.0円売りの合図 ${d(90)} → ${d(91)} の始値 960.0円+1.1%・30営業日・途中のいちばん深い含み損 −47.4%`);
    expect(rows[1].textContent).toContain(`${d(85)} に25日平均へ戻った時は、まだ損（終値 700.0円、−26.3%）`);
    expect(rows[1].textContent).toContain(`${d(89)} の売りの合図は、${d(90)} の始値 940.0円が買った値段より下だったので、売らず`);
    expect(rows[1].textContent).toContain(`持っている間の合図 1回（${d(87)}）は、買わず`);
    const totals = text("live-dev25-totals");
    expect(totals).toContain("合わせて 2回（売れた 1回・まだ持っている 1回）");
    // (+1.05% and −12.10%)
    expect(totals).toContain("1回あたり −5.5%（まだ持っている分も、いまの値段で入れた数字）");
    expect(totals).toContain("途中のいちばん深い含み損 −47.4%");
    // never a win rate
    expect(text("live-dev25-listnote")).toContain("勝率は出しません");
    expect(screen.getByTestId("live-dev25").textContent).not.toMatch(/必ず戻/);
  });

  it("a hair under the price paid is a loss, and never one of 0.0", () => {
    const days = made([...flat(60, 1000), 790, { o: 950, c: 949.9 }, ...flat(26, 949.9)]);
    render(<Dev25Panel dev25={answer(days)} candles={bars(days.slice(-120))} pricedAt={null} />);
    expect(text("live-dev25-now")).toContain("いま 949.9円で、含み損 −0.1%。途中のいちばん深い含み損 −0.1%。");
    expect(text("live-dev25-now")).toContain("買った値段より下なので「まだ損」です");
    expect(text("live-dev25-list")).toContain("（終値 949.9円、−0.1%）");
    expect(text("live-dev25-list")).not.toContain("途中の含み損なし");
  });

  it("a held trade's deepest loss follows the candle's low, though its price stands where it was", () => {
    const days = made([...flat(60, 1000), 790, { o: 800, c: 800 }, { o: 796, l: 792, c: 796 }]);
    const r = answer(days, "10:00", "09:45");
    const at = (low: number) => <Dev25Panel dev25={r} candles={[...bars(days.slice(0, -1)), { ...bars(days.slice(-1))[0], low }]} pricedAt={null} />;
    const ui = render(at(792));
    expect(text("live-dev25-now")).toContain("途中のいちばん深い含み損 −1.0%");
    ui.rerender(<LocaleProvider initial="ja">{at(776)}</LocaleProvider>);
    expect(text("live-dev25-now")).toContain("途中のいちばん深い含み損 −3.0%");
  });

  it("shows the newest three and the rest on a tap; a trade beside a jump is told apart, never dropped", () => {
    // four times down and back, then a missed split
    const once: Spec[] = [790, { o: 800, c: 900 }, 1010, { o: 1005, c: 1000 }, ...flat(30, 1000)];
    panel([...flat(60, 1000), ...once, ...once, ...once, ...once, 500, 500, 500]);
    expect(screen.getAllByTestId("live-dev25-row")).toHaveLength(3);
    expect(text("live-dev25-more")).toBe("ほかの2回も見る");
    fireEvent.click(screen.getByTestId("live-dev25-more"));
    const rows = screen.getAllByTestId("live-dev25-row");
    expect(rows).toHaveLength(5);
    expect(text("live-dev25-more")).toBe("新しい3回だけにする");
    expect(rows[0].textContent).toContain("※ 1日で値段が大きく飛んだ日");
    const totals = text("live-dev25-totals");
    expect(totals).toContain("合わせて 4回（売れた 4回・まだ持っている 0回）");
    expect(totals).toContain("ほかに、値段が大きく飛んだ日を含む 1回があります（売れた 0回・まだ持っている 1回、いま 0.0%）。上の数字には入れていません。");
  });

  it("with trades beside a jump alone there are no figures above them to speak of", () => {
    const { ui } = panel([...flat(60, 1000), 500, 500, 500]);
    expect(text("live-dev25-totals")).toBe("値段が大きく飛んだ日を含む 1回だけです（売れた 0回・まだ持っている 1回、いま 0.0%）。株式分割などの直し漏れかもしれないので、合計は出しません。");
    ui.unmount();
    panel([...flat(60, 1000), 500, 500, 500], "20:00", "15:30", {}, "en");
    expect(text("live-dev25-totals")).toBe("Only 1, and it contains a day on which the price jumped (0 sold · 1 still held, now 0.0%). It may be a share split not adjusted for, so no totals are given.");
  });

  it("on the evening of a signal the list says that it is not in it yet, and never that there was none", () => {
    const signal = [...flat(60, 1000), 790];
    const d = dayName(60).replace(/-/g, "/");
    const first = panel(signal);
    expect(text("live-dev25-pending")).toBe(`${d} の分は、次の営業日の始値で買ったとして、そのあとこの一覧に入ります。`);
    expect(text("live-dev25-none")).toContain("の間に、ほかの買いの合図は1回も出ていません。");
    first.ui.unmount();
    // the ticker's last price is of that day itself: its buy is still to come; one of the day after, and it has gone by
    for (const locale of ["ja", "en"] as const) {
      const days = made(signal);
      const at = (i: number) => Date.parse(`${dayName(i)}T09:05:00+09:00`);
      const own = render(<Dev25Panel dev25={answer(days)} candles={bars(days)} pricedAt={at(60)} />, locale);
      expect(text("live-dev25-now")).toContain(locale === "ja" ? "この計算では、次の営業日の始値で買います。" : "This count buys at the next trading day's open.");
      expect(text("live-dev25-pending")).toMatch(locale === "ja" ? /、次の営業日の始値で買ったとして、そのあとこの一覧に入ります。$/ : / is counted as bought at the next trading day's open, and is listed here after that\.$/);
      own.unmount();
      const after = render(<Dev25Panel dev25={answer(days)} candles={bars(made([...signal, 795]))} pricedAt={at(61)} />, locale);
      expect(text("live-dev25-now")).toContain(locale === "ja" ? "この計算では、次の営業日の始値で買ったことになります。" : "This count has it bought at the next trading day's open.");
      expect(text("live-dev25-pending")).toMatch(locale === "ja" ? /、次の営業日の始値で買ったとして、その日の日足がそろってからこの一覧に入ります。$/ : / is counted as bought at the next trading day's open, and is listed here once that day's bar is complete\.$/);
      after.unmount();
    }
    const en = panel(signal, "20:00", "15:30", {}, "en");
    expect(text("live-dev25-none")).toMatch(/^No other buy signal from /);
    en.ui.unmount();
    // with others before it
    const again = panel([...signal, { o: 770, c: 1005 }, { o: 1000, c: 1000 }, ...flat(30, 1000), 780]);
    expect(text("live-dev25-pending")).toContain(dayName(93).replace(/-/g, "/"));
    expect(screen.getAllByTestId("live-dev25-row")).toHaveLength(1);
    again.ui.unmount();
    // the sale's signal is said of the trade that is listed
    panel([...signal, { o: 770, c: 1005 }]);
    expect(screen.queryByTestId("live-dev25-pending")).toBeNull();
  });

  it("a day without a row between a signal and its buy: the list names the day it was bought on", () => {
    const days = made([...flat(60, 1000), 790, 800, { o: 820, c: 830 }]);
    const r = answer(days.filter((_, i) => i !== 61));
    render(<Dev25Panel dev25={r} candles={bars(days.filter((_, i) => i !== 61))} pricedAt={null} />);
    expect(text("live-dev25-row")).toContain(`買いの合図 ${dayName(60).replace(/-/g, "/")} → ${dayName(62).replace(/-/g, "/")} の始値 820.0円`);
  });

  it("says which was bought before the ten years listed, and which could perhaps not have been bought", () => {
    // held for more than ten years, bought on a day without volume
    const days = made([...flat(60, 1000), 790, { o: 800, c: 780 }, ...flat(2700, 500)]);
    days[61].volume = 0;
    const ui = render(<Dev25Panel dev25={answer(days)} candles={bars(days.slice(-120))} pricedAt={null} />);
    const row = text("live-dev25-row");
    expect(row).toContain("10年より前に買った分です。");
    expect(row).toContain("まだ持っている（いま 500.0円）いま −37.5%・買ってから2700営業日");
    expect(row).toContain("※ 買った日か売った日に、出来高が無いか、1日じゅう値段が1つでした。");
    expect(text("live-dev25-totals")).toContain("上の 1回のうち 1回は、本当は買えなかった（売れなかった）かもしれません（※の付いた分）。");
    ui.unmount();
    days[61].volume = 1000;
    render(<Dev25Panel dev25={answer(days.slice(0, 400))} candles={bars(days.slice(280, 400))} pricedAt={null} />);
    expect(text("live-dev25")).not.toContain("10年より前");
    expect(text("live-dev25")).not.toContain("出来高が無い");
  });

  it("without a signal in the days read, says so; without an answer, that this is not 「合図なし」", () => {
    const first = panel(flat(60, 1000));
    expect(text("live-dev25-none")).toContain("の間に、買いの合図は1回も出ていません。");
    expect(screen.queryByTestId("live-dev25-totals")).toBeNull();
    first.ui.unmount();
    // ten years only: what was bought before is not known, and that is said
    const cut = panel(flat(60, 1000), "20:00", "15:30", { cut: true });
    expect(text("live-dev25-cut")).toContain("それより前に買って、まだ売れていない分があるかは分かりません。");
    cut.ui.unmount();
    // too few days: no list at all
    const few = panel(flat(20, 1000));
    expect(few.ui.container.querySelector("h4")).toBeNull();
    expect(screen.queryByTestId("live-dev25-none")).toBeNull();
    few.ui.unmount();
    render(<Dev25Panel dev25={null} candles={bars(made(flat(60)))} pricedAt={null} />);
    expect(text("live-dev25-failed")).toContain("「合図なし」という意味ではありません。");
    expect(screen.queryByTestId("live-dev25-study")).toBeNull();
  });

  it("the numbers of the count on 420 shares are those of docs §8.171, both languages; the time is the price's own", () => {
    const days = made(flat(60, 1000));
    const last = days[59].day;
    const at = Date.parse(`${last}T10:41:00+09:00`);
    const ui = render(<Dev25Panel dev25={answer(days, "11:00", "10:45")} candles={bars(days)} pricedAt={at} />);
    const md = `${last.slice(5, 7)}/${last.slice(8, 10)}`;
    expect(text("live-dev25-asof")).toBe(`${md} 10:41 の値段で計算しています（日本株の値段は約15分遅れます）。判定が済んでいるのは、${short(58)} の終値までです。`);
    const ja = text("live-dev25-study");
    ui.unmount();
    // a price of another day is not the candle's: the answer's own time
    const other = render(<Dev25Panel dev25={answer(days, "11:00", "10:45")} candles={bars(days)} pricedAt={at - 86_400_000} />);
    expect(text("live-dev25-asof")).toContain(`${md} 10:45 の値段で`);
    other.unmount();
    // the day of Yahoo's last price has no row yet: the numbers are at the close before it, and no time is said of that
    const missing = answer(days.slice(0, 59), "18:00", "15:30", { on: last, pricedOn: last });
    const gone = render(<Dev25Panel dev25={missing} candles={bars(days.slice(0, 59))} pricedAt={null} />);
    expect(text("live-dev25-asof")).toBe(`${short(58)} の終値で計算しています（日本株の値段は約15分遅れます）。判定が済んでいるのは、${short(58)} の終値までです。`);
    gone.unmount();
    // a row of today on which nothing was traded yet: the last price is of the day before, and so is its time
    const quiet = answer(days, "11:00", "15:30", { pricedOn: dayName(58) });
    const still = render(<Dev25Panel dev25={quiet} candles={bars(days)} pricedAt={null} />);
    expect(text("live-dev25-asof")).toContain(`${dayName(58).slice(5, 7)}/${dayName(58).slice(8, 10)} 15:30 の値段で`);
    expect(text("live-dev25-now")).not.toContain("届いてから判定します");
    still.unmount();
    // no time at all with the prices
    const none = render(<Dev25Panel dev25={answer(days, "11:00", null)} candles={bars(days)} pricedAt={null} />);
    expect(text("live-dev25-asof")).toContain(`${short(59)} の日足の値段で計算しています`);
    none.unmount();
    render(<Dev25Panel dev25={answer(days)} candles={bars(days)} pricedAt={null} />, "en");
    const en = text("live-dev25-study");
    // docs/project-status-2026-07.md §8.171, *wait* on 420 shares, and its shuffled days
    for (const n of ["420", "2,192", "2,123", "2,072", "51", "69", "−54.7%", "−99.5%", "94.5%", "+11.3%", "94.6%", "+5.2%", "−38.6%", "−99.6%", "60.4%", "93.7%", "96.3%", "6,662", "1,705", "32", "−69%", "45", "−58.5%"]) {
      expect(ja, n).toContain(n);
      expect(en, n).toContain(n);
    }
    expect(screen.getByTestId("live-dev25").textContent).not.toMatch(/[\u3000-\u9fff]/);
  });

  it("in English every state is said without Japanese", () => {
    const signal = [...flat(60, 1000), 790];
    const cases: Parameters<typeof panel>[] = [
      [flat(60, 1000)], [flat(20, 1000)], [signal], [signal, "11:00", "10:45"], [STUCK], [SOLD], [[...signal, { o: 770, c: 1005 }]],
      [[...signal, { o: 770, c: 1005 }, { o: 1000, c: 1000 }], "11:00", "10:45"], [[...signal, { o: 770, c: 1005 }, { o: 765, c: 760 }], "11:00", "10:45"],
      [[...flat(60, 1000), ...flat(3, 500)]], [[...signal, { o: 770, c: 900 }]], [[...signal, { o: 950, c: 900 }, 700, 900, 690]], [flat(60, 1000), "16:35", "14:10"], [flat(60, 1000), "20:00", "15:30", { cut: true }],
    ];
    let twice = "";
    for (const [specs, h, priced, o] of cases) {
      const { ui } = panel(specs, h, priced, o, "en");
      const said = ui.container.textContent ?? "";
      expect(said).not.toMatch(/[\u3000-\u9fff]/);
      expect(said).not.toMatch(/undefined|null|NaN/);
      // a sentence after a sentence stands apart from it
      for (const p of ui.container.querySelectorAll("p, li, summary, h4")) if (!p.querySelector("p")) expect(p.textContent).not.toMatch(/[.%):;][A-Z*(]/);
      if (specs.length === 65) twice = said;
      ui.unmount();
    }
    // two signals while it was held
    expect(twice).toMatch(/2 signals while held \(\d{4}\/\d\d\/\d\d, \d{4}\/\d\d\/\d\d\), not bought/);
  });
});

describe("the live chart with it (LiveChart)", () => {
  const at = (day: string, h: string) => Date.parse(`${day}T${h}+09:00`);
  // what the function answers at `h` on the last of these days, Yahoo's price from `priced`
  const readOf = (days: Dev25Day[], h: string, priced: string, withIt = true): LiveRead => {
    const last = days[days.length - 1].day;
    const nowMs = at(last, `${h}:00`);
    const read = fallbackRead("9999.T", "1day", bars(days) as never, nowMs, { source: "yahoo", feed: "stock", fetchedAt: new Date(nowMs).toISOString() });
    return normalizeLiveRead(JSON.parse(JSON.stringify(withIt ? { ...read, dev25: answer(days, h, priced) } : read)))!;
  };
  const other = (pair: string, interval: string): LiveRead => {
    const H = 3_600_000;
    const start = Math.floor(Date.now() / H) * H - 199 * H;
    const cs = Array.from({ length: 200 }, (_, i) => ({ datetime: new Date(start + i * H).toISOString().slice(0, 19).replace("T", " "), open: 1000, high: 1005, low: 995, close: 1001 }));
    return normalizeLiveRead(fallbackRead(pair, interval, cs as never, Date.now(), { source: "yahoo", feed: "stock", fetchedAt: new Date().toISOString() }))!;
  };
  const tick = (day: string, h: string, mid: number, open: boolean): Record<string, Tick> => ({ "9999.T": { bid: mid, ask: mid, mid, time: new Date(at(day, h)).toISOString(), open } });
  const open = (pair: string, interval: string) => setChartPrefs({ live: { pair, interval, view: "gainz" } });

  it("shows the panel on a Tokyo share's daily chart only, while it is switched on and the indicators are allowed", async () => {
    const days = made(wave(200, 100));
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(days[199].day, "17:00:00") });
    const loadBars = async (pair: string, interval: string) => (pair === "9999.T" && interval === "1day" ? readOf(days, "17:00", "15:30") : other(pair, interval));
    const show = async (pair: string, interval: string, allowed = true) => {
      open(pair, interval);
      const ui = render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} indicatorsAllowed={allowed} />);
      await waitFor(() => expect(screen.getByTestId("live-signals")).toBeTruthy());
      return ui;
    };
    const a = await show("9999.T", "1day");
    expect(text("live-dev25-now")).toContain("いまは合図なし。");
    expect(screen.getByTestId("chart-dev25")).toBeTruthy();
    fireEvent.click(screen.getByTestId("chart-toggle-dev25"));
    expect(screen.queryByTestId("live-dev25")).toBeNull();
    fireEvent.click(screen.getByTestId("chart-toggle-dev25"));
    expect(screen.getByTestId("live-dev25")).toBeTruthy();
    a.unmount();
    const b = await show("9999.T", "1h");
    expect(screen.queryByTestId("live-dev25")).toBeNull();
    expect(text("chart-dev25-legend")).toContain("日足のチャートで出します");
    b.unmount();
    const c = await show("ZZZZ", "1day");
    expect(screen.queryByTestId("live-dev25")).toBeNull();
    expect(screen.queryByTestId("chart-overlay-name-dev25")).toBeNull();
    c.unmount();
    const d = await show("9999.T", "1day", false);
    expect(screen.queryByTestId("live-dev25")).toBeNull();
    expect(screen.queryByTestId("chart-dev25")).toBeNull();
    d.unmount();
  });

  it("an answer without it (an older function, or one that could not count) is said, and the chart is there", async () => {
    const days = made(wave(200, 100));
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(days[199].day, "17:00:00") });
    open("9999.T", "1day");
    render(<LiveChart loadBars={async () => readOf(days, "17:00", "15:30", false)} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-failed")).toContain("受け取れませんでした"));
    expect(screen.getByTestId("chart-price")).toBeTruthy();
  });

  it("while the day trades the line, the panel and the candle go with the ticker's price — to the close, though the market has shut", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "15:20:00") });
    open("9999.T", "1day");
    let t = tick(last, "15:05:00", 990, true);
    render(<LiveChart loadBars={async () => readOf(days, "15:20", "15:05")} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 990.0円から"));
    expect(text("live-dev25-asof")).toContain("15:05 の値段で");
    // 15:35: Tokyo is shut, its price of 15:20 is only coming now
    t = tick(last, "15:20:00", 970, false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 970.0円から"));
    expect(text("live-dev25-asof")).toContain("15:20 の値段で");
    const line = dev25Now(answer(days, "15:20", "15:05"), [...bars(days.slice(0, 200)), { datetime: last, low: 970, close: 970 }]).line!;
    expect(text("chart-legend-dev25")).toContain(`買いの線 ${yenLine(line)}`);
  });

  it("without the ticker's price for a while, the time said stays that of the price shown", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "14:09:00") });
    open("9999.T", "1day");
    let t = tick(last, "13:54:00", 928, true);
    render(<LiveChart loadBars={async () => readOf(days, "13:20", "13:05")} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 928.0円から"));
    t = {};
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(text("live-dev25-now")).toContain("いまの 928.0円から");
    expect(text("live-dev25-asof")).toContain("13:54 の値段で");
  });

  it("once the bars are read again, the price and its time are the answer's own", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "15:40:00") });
    open("9999.T", "1day");
    let t = tick(last, "15:25:00", 990, true);
    const loadBars = async () => (Date.now() < at(last, "15:46:00") ? readOf(days, "15:40", "15:24") : readOf(days, "15:50", "15:30"));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-asof")).toContain("15:25 の値段で"));
    t = {};
    await act(async () => {
      await vi.advanceTimersByTimeAsync(370_000);
    });
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 1000.0円から"));
    expect(text("live-dev25-asof")).toContain("15:30 の値段で");
  });

  it("a day judged by the clock is asked for again as soon as its closing price is there", async () => {
    // 780 at 15:10 is under the line, 810 at the close is over it
    const days = made([...flat(200, 1000), 780]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "16:32:00") });
    open("9999.T", "1day");
    let t = tick(last, "15:10:00", 780, false);
    const loadBars = vi.fn(async () => (Date.now() < at(last, "16:40:00") ? readOf(days, "16:32", "15:10") : readOf(made([...flat(200, 1000), { l: 780, c: 810 }]), "16:42", "15:30")));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("買いの合図が出ました"));
    expect(text("live-dev25-now")).toContain("16:30に時刻で区切って");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(480_000);
    });
    expect(loadBars).toHaveBeenCalledTimes(1);
    t = tick(last, "15:30:00", 810, false);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまは合図なし。"));
    expect(text("live-dev25-now")).not.toContain("16:30に時刻で区切って");
    expect(loadBars).toHaveBeenCalledTimes(2);
  });

  it("a day Yahoo has a price of and no row: the candle, the numbers and the time are the price's, the market shut or not", async () => {
    // flat at 1000, and 750 at the close of a day the answer lacks
    const days = made(flat(200, 1000));
    const last = days[199].day;
    const next = dayName(200);
    const nowMs = at(next, "18:00:00");
    vi.useFakeTimers({ shouldAdvanceTime: true, now: nowMs });
    open("9999.T", "1day");
    const read = fallbackRead("9999.T", "1day", bars(days) as never, nowMs, { source: "yahoo", feed: "stock", fetchedAt: new Date(nowMs).toISOString() });
    const dev25 = answer(days, "18:00", "15:30", { on: next, pricedOn: next });
    expect(dev25).toMatchObject({ to: last, today: null, missing: next });
    const loadBars = async () => normalizeLiveRead(JSON.parse(JSON.stringify({ ...read, dev25 })))!;
    render(<LiveChart loadBars={loadBars} loadTicks={async () => tick(next, "15:30:00", 750, false)} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 750.0円は、買いの線"));
    expect(text("live-dev25-now")).toContain("の日足が、まだそろっていません。");
    expect(text("live-dev25-asof")).toContain(`${next.slice(5, 7)}/${next.slice(8, 10)} 15:30 の値段で`);
  });

  it("a held trade's deepest loss stays with the lowest price seen since the read", async () => {
    const days = made([...flat(199, 1000), 790, { o: 800, c: 800 }]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "09:50:00") });
    open("9999.T", "1day");
    let t = tick(last, "09:35:00", 776, true);
    render(<LiveChart loadBars={async () => readOf(days, "09:20", "09:05")} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("含み損 −3.0%。途中のいちばん深い含み損 −3.0%"));
    t = tick(last, "09:45:00", 806, true);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000);
    });
    await waitFor(() => expect(text("live-dev25-now")).toContain("いま 806.0円で、含み益 +0.8%。途中のいちばん深い含み損 −3.0%"));
    expect(text("live-dev25-totals")).toContain("途中のいちばん深い含み損 −3.0%");
  });

  it("a day gone by that the function could not make whole is no candle: on a split's morning its prices are of another size", async () => {
    // the evening: every row whole, the day closed at 1010. The morning after: the rows divided by two, that day's without a
    // close, and the last price still 1010
    const whole = made([...flat(200, 1000), { o: 1000, c: 1010 }]);
    const [last, gone, next] = [whole[199].day, whole[200].day, dayName(201)];
    const half = whole.map((d) => ({ ...d, open: d.open / 2, high: d.high / 2, low: d.low / 2, close: d.close / 2 }));
    const split = (nowMs: number, trading: number | null): LiveRead => {
      const day = { ...half[199], day: next, open: 510, high: 512, low: 508, close: trading ?? 0 };
      const rows = [...half.slice(0, 200), { ...half[200], close: null }, ...(trading === null ? [] : [day])];
      const priced = trading === null ? { price: 1010, at: at(gone, "15:30:00") } : { price: trading, at: nowMs - 900_000 };
      const dev25 = dev25Read(rows, nowMs, priced, false, 121)!;
      expect(dev25).toMatchObject({ to: last, missing: gone });
      const read = fallbackRead("9999.T", "1day", bars([...half.slice(0, 200), ...(trading === null ? [] : [day])]) as never, nowMs, { source: "yahoo", feed: "stock", fetchedAt: new Date(nowMs).toISOString() });
      return normalizeLiveRead(JSON.parse(JSON.stringify({ ...read, dev25 })))!;
    };
    const d = `${Number(last.slice(5, 7))}/${Number(last.slice(8, 10))}`;
    const count = () => screen.getByTestId("chart-candles").children.length;
    const start = (nowMs: number) => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(nowMs);
      resetChartPrefsCache();
      localStorage.clear();
      open("9999.T", "1day");
    };
    // the page opened at 8:40, with the ticker's price of the day before
    start(at(next, "08:40:00"));
    let t = tick(gone, "15:30:00", 1010, false);
    const morning = render(<LiveChart loadBars={async () => split(Date.now(), null)} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    const said = `${d} の終値では、合図なし。買いの線は 400.0円（25日平均 500.0円の20%下）で、${d} の終値の 500.0円から、あと20.0%です。`;
    await waitFor(() => expect(text("live-dev25-now")).toContain(said));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });
    expect(text("live-dev25-now")).toContain(said);
    expect(text("chart-legend-dev25")).toBe(`買いの線 400.0（${d} の時点）`);
    // (nor is it said when that day's candle closes)
    expect(screen.queryByTestId("live-next-close")).toBeNull();
    const drawn = count();
    morning.unmount();
    // the page left open since the evening, whose newest candle is that day's
    start(at(gone, "20:00:00"));
    let trading: number | null = null;
    const loadBars = vi.fn(async () => (Date.now() < at(next, "00:00:00") ? readOf(whole, "20:00", "15:30") : split(Date.now(), trading)));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 1010.0円から"));
    expect(count()).toBe(drawn + 1);
    const again = async (h: string) => {
      const before = loadBars.mock.calls.length;
      vi.setSystemTime(at(next, h));
      act(() => void document.dispatchEvent(new Event("visibilitychange")));
      await waitFor(() => expect(loadBars.mock.calls.length).toBeGreaterThan(before));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(6_000);
      });
    };
    await again("09:01:00");
    await waitFor(() => expect(text("live-dev25-now")).toContain(said));
    expect(count()).toBe(drawn);
    // the day after trades: its own candle is there, and moves
    trading = 511;
    t = tick(next, "09:15:00", 509, true);
    await again("10:30:00");
    expect(count()).toBe(drawn + 1);
    expect(text("live-dev25-now")).toContain(said);
  });

  it("what was seen of a day is kept for that day alone: a new one begins with its own prices", () => {
    const bar = (datetime: string, low: number, high: number, close: number) => ({ datetime, open: 100, high, low, close });
    const [one, two] = ["2026-10-12", "2026-10-13"].map((d) => Date.parse(`${d}T00:00:00Z`));
    const seen = { open: one, high: 120, low: 80 };
    const read = [bar("2026-10-12", 85, 110, 100), bar("2026-10-13", 99, 101, 100)];
    const next = { candles: read, formingOpen: two };
    expect(keepSeen(next, seen, 90)).toBe(next);
    const same = { candles: read.slice(0, 1), formingOpen: one };
    expect(keepSeen(same, seen, 90)).toEqual({ candles: [bar("2026-10-12", 80, 120, 90)], formingOpen: one });
    expect(keepSeen(same, seen, null)).toEqual({ candles: [bar("2026-10-12", 80, 120, 100)], formingOpen: one });
    expect(keepSeen(same, null, 90)).toBe(same);
    expect(lastSpan(same)).toEqual({ open: one, high: 110, low: 85 });
    expect(lastSpan(null)).toBeNull();
    // what the ticker brought, one price after the other: each of its own day alone, and never what the read had
    const day = 86_400_000;
    let live: LiveBars = { candles: read.slice(0, 1), formingOpen: one };
    let span: Span | null = null;
    const steps: Array<[number, number, Span | null]> = [
      [one - 1, 70, null], // the last price of the day before
      [one + 1, 104, { open: one, high: 104, low: 104 }],
      [one + 2, 101, { open: one, high: 104, low: 101 }],
      [one + 3, 107, { open: one, high: 107, low: 101 }],
      [two + 1, 90, { open: two, high: 90, low: 90 }],
      [two - 1, 60, { open: two, high: 90, low: 90 }], // a late one of the day gone by
      [two + 2, 0, { open: two, high: 90, low: 90 }],
    ];
    for (const [ms, mid, want] of steps) {
      live = tickLive(live, mid, ms, day);
      span = tickSpan(span, live, mid, ms);
      expect(span).toEqual(want);
    }
    // (no bar is forming: a read taken just as it closed)
    expect(tickSpan(null, { ...same, formingOpen: null }, 100, one + 5)).toBeNull();
  });

  // the page on 9999.T's daily chart, read and priced by the clock
  const page = async (day: string, h: string, bars1: () => LiveRead, prices: () => Record<string, Tick>) => {
    let shown: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => shown);
    const see = (v: DocumentVisibilityState) => act(() => {
      shown = v;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(at(day, h));
    resetChartPrefsCache();
    localStorage.clear();
    open("9999.T", "1day");
    const loadBars = vi.fn(async () => bars1());
    const ui = render(<LiveChart loadBars={loadBars} loadTicks={async () => prices()} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(screen.getByTestId("live-dev25-now")).toBeTruthy());
    const wait = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    // the phone locked until `h`, then looked at again
    const back = async (h2: string, d = day) => {
      see("hidden");
      vi.setSystemTime(at(d, h2));
      see("visible");
      await wait(2_000);
    };
    return { ui, loadBars, wait, back };
  };
  const readAt = (days: Dev25Day[], nowMs: number, dev25: Dev25Read): LiveRead =>
    normalizeLiveRead(JSON.parse(JSON.stringify({ ...fallbackRead("9999.T", "1day", bars(days) as never, nowMs, { source: "yahoo", feed: "stock", fetchedAt: new Date(nowMs).toISOString() }), dev25 })))!;

  it("a row of the day from before its first price holds the day before's close: nothing of that stays in the day's low or high", async () => {
    // a buy signal at 790; the next day opens at 820 and goes no lower than 818, or opens at 760 and goes no higher than 762
    for (const [open1, low, high, says] of [[820, 818, 822, "途中のいちばん深い含み損 −0.2%"], [760, 757, 762, "途中のいちばん深い含み損 −0.4%"]] as const) {
      const [d, x] = [dayName(199), dayName(200)];
      const early = made([...flat(199, 1000), 790, 790]).map((b, i) => (i === 200 ? { ...b, volume: 0 } : b));
      const later = made([...flat(199, 1000), 790, { o: open1, l: low, h: high, c: open1 }]);
      const { ui, loadBars, wait, back } = await page(x, "09:05:00",
        () => (Date.now() < at(x, "09:20:00") ? readAt(early, Date.now(), answer(early, "09:05", "15:30", { pricedOn: d })) : readOf(later, "09:30", "09:15")),
        () => (Date.now() < at(x, "09:20:00") ? tick(d, "15:30:00", 790, true) : tick(x, "09:05:00", open1, true)));
      const drawn = () => {
        const c = screen.getByTestId("chart-candles").children;
        return c[c.length - 1].outerHTML;
      };
      expect(text("live-dev25-now")).toContain("買いの合図が出ました");
      await wait(16 * 60_000);
      expect(loadBars.mock.calls.length).toBeGreaterThan(1);
      expect(text("live-dev25-now")).toContain(`の始値 ${open1}.0円で買い`);
      expect(text("live-dev25-now")).toContain(says);
      expect(text("live-dev25-totals")).toContain(says);
      const candle = drawn();
      await back("14:20:00");
      expect(text("live-dev25-now")).toContain(says);
      expect(drawn()).toBe(candle);
      ui.unmount();
      // the same candle as on a page opened now
      const anew = await page(x, "14:20:00", () => readOf(later, "09:30", "09:15"), () => tick(x, "09:05:00", open1, true));
      expect(drawn()).toBe(candle);
      anew.ui.unmount();
    }
  });

  it("an answer older than the one before it takes back nothing that one said; a newer one's row is taken as it is", async () => {
    // held from 800. Read at 9:50 the row has the low of 776, which no price here has shown
    const upTo = (low: number, c: number) => made([...flat(199, 1000), 790, { o: 800, l: low, c }]);
    const last = dayName(200);
    const { back } = await page(last, "09:50:00", () => {
      const h = new Date(Date.now() + 9 * 3_600_000).toISOString().slice(11, 16);
      const [low, c, priced] = h < "10:00" ? [776, 806, "09:35"] : h < "10:10" ? [798, 798, "09:05"] : h < "11:00" ? [797, 801, "09:20"] : h < "12:00" ? [788, 806, "10:45"] : [797, 806, "10:40"];
      return readOf(upTo(low as number, c as number), h, priced as string);
    }, () => ({}));
    const deepest = () => text("live-dev25-now").match(/途中のいちばん深い含み損 (−[\d.]+)%/)?.[1];
    expect(deepest()).toBe("−3.0");
    // (Yahoo refuses: what the function had from 9:20, and what another copy of it had from 9:35)
    await back("10:04:00");
    expect(deepest()).toBe("−3.0");
    await back("10:14:00");
    expect(deepest()).toBe("−3.0");
    await back("11:04:00");
    expect(deepest()).toBe("−1.5");
    await back("12:04:00");
    expect(deepest()).toBe("−1.5");
  });

  it("nor does one from before the day's first trade, though it cannot say from when its price is, as nothing was traded the day before either", async () => {
    // held from 800, then a day without a trade. Read at 9:50 the row has the low of 776, which no price here has shown
    const x = dayName(202);
    const days = (last: Spec, ...still: number[]) => made([...flat(199, 1000), 790, { o: 800, c: 800 }, 800, last]).map((b, i) => (still.includes(i) ? { ...b, volume: 0 } : b));
    const [now, early] = [days({ o: 800, l: 776, h: 808, c: 806 }, 201), days(800, 201, 202)];
    const older = answer(early, "09:05", "15:30", { pricedOn: dayName(200) });
    expect(older).toMatchObject({ to: dayName(201), today: null, missing: null, priced_at: null });
    const { loadBars, wait, back } = await page(x, "09:50:00", () => (Date.now() < at(x, "10:00:00") ? readOf(now, "09:50", "09:35") : readAt(early, Date.now(), older)),
      () => tick(x, "09:36:00", 806.5, true));
    const says = () => {
      const c = screen.getByTestId("chart-candles").children;
      expect(text("live-dev25-now")).toContain("いま 806.5円で、含み益 +0.8%。途中のいちばん深い含み損 −3.0%。");
      expect(text("live-dev25-totals")).toContain("途中のいちばん深い含み損 −3.0%");
      return c[c.length - 1].outerHTML;
    };
    await wait(6_000);
    const [candle, asked] = [says(), loadBars.mock.calls.length];
    await back("10:04:00");
    await wait(6_000);
    expect(loadBars.mock.calls.length).toBeGreaterThan(asked);
    expect(says()).toBe(candle);
  });

  it("back on the screen while a day is not whole, asks again: its close, and a signal, may be there by now", async () => {
    // 790 at the close of a day whose close is not in Yahoo's rows until the next morning at 10:30
    const days = made([...flat(199, 1000), 790, { o: 800, c: 806 }]);
    const [before, d, x] = [198, 199, 200].map(dayName);
    const half = (): LiveRead => {
      const rows = days.map((b) => (b.day === d ? { ...b, close: null } : b));
      const dev25 = dev25Read(rows, Date.now(), { price: 806, at: Date.now() - 900_000 }, false, 121)!;
      expect(dev25).toMatchObject({ to: before, missing: d });
      return readAt(days.filter((b) => b.day !== d), Date.now(), dev25);
    };
    const { loadBars, back } = await page(x, "09:20:00", () => (Date.now() < at(x, "10:30:00") ? half() : readOf(days, "13:00", "12:45")), () => ({}));
    expect(text("live-dev25-now")).toContain("の日足が、まだそろっていません。");
    const asked = loadBars.mock.calls.length;
    // (within a minute of the read: nothing to ask for)
    await back("09:20:30");
    expect(loadBars).toHaveBeenCalledTimes(asked);
    await back("13:00:00");
    expect(loadBars.mock.calls.length).toBeGreaterThan(asked);
    expect(text("live-dev25-now")).not.toContain("まだそろっていません");
    expect(text("live-dev25-now")).toContain("の始値 800.0円で買い");
  });

  it("back on the screen while the answers are still behind the prices, asks again, though the five asks for the day are over", async () => {
    // a buy signal at Monday's close. On Tuesday there are prices from 9:15 on, and until 9:30 no answer with that day
    const days = made([...flat(200, 1000), 790]);
    const later = made([...flat(200, 1000), 790, { o: 820, c: 810 }]);
    const x = dayName(201);
    expect(new Date(`${x}T00:00:00Z`).getUTCDay()).toBe(2);
    const { loadBars, wait, back } = await page(x, "09:15:10",
      () => (Date.now() < at(x, "09:30:00") ? readAt(days, Date.now(), answer(days, "20:00", "15:30")) : readOf(later, "10:00", "09:45")),
      () => tick(x, "09:00:10", 812, true));
    await wait(4 * 60_000 + 15_000);
    // the first read, and five for the day
    expect(loadBars).toHaveBeenCalledTimes(6);
    expect(text("live-dev25-now")).toContain("の始値で買ったことになります");
    // (within a minute of the last read: nothing to ask for)
    await back("09:19:50");
    expect(loadBars).toHaveBeenCalledTimes(6);
    await back("10:00:00");
    expect(loadBars).toHaveBeenCalledTimes(7);
    expect(text("live-dev25-now")).toContain("の始値 820.0円で買い");
    expect(text("live-dev25-totals")).toContain("1回");
  });

  it("an open gone by stays gone by when an answer from before it comes, though that has a row of the day already", async () => {
    // a sale is due; the day's row holds the close before it, and the answers stay those of before its first price.
    // (Or nothing was traded on the day that gave the sale either: Yahoo's last price is of the day before that one)
    const early = (specs: Spec[], ...still: number[]) => made(specs).map((b, i) => (still.includes(i) ? { ...b, volume: 0 } : b));
    for (const [rows, d, x, priced, close] of [
      [early([...flat(199, 1000), 790, { o: 770, c: 1005 }, 1005], 201), 200, 201, 200, 1005],
      [early([...flat(199, 1000), 790, { o: 770, c: 991 }, 991, 991], 201, 202), 201, 202, 200, 991],
    ] as const) {
      const dev25 = answer(rows, "09:05", "15:30", { pricedOn: dayName(priced) });
      expect(dev25).toMatchObject({ to: dayName(d), today: null, missing: null, order: { side: "sell" } });
      expect(dev25.priced_at === null).toBe(priced !== d);
      const { ui, loadBars, wait } = await page(dayName(x), "09:14:40", () => readAt(rows, Date.now(), dev25),
        () => (Date.now() < at(dayName(x), "09:15:00") ? tick(dayName(priced), "15:30:00", close, true) : tick(dayName(x), "09:00:01", 995, true)));
      const says = () => (text("live-dev25-now").includes("の始値で売ったことになります") ? "gone" : text("live-dev25-now").includes("の始値で売ります") ? "to come" : "neither");
      const said = [says()];
      for (let i = 0; i < 700; i++) {
        await wait(500);
        if (said[said.length - 1] !== says()) said.push(says());
      }
      expect(loadBars.mock.calls.length).toBeGreaterThan(5);
      expect(said).toEqual(["to come", "gone"]);
      expect(text("live-dev25-now")).not.toContain("995.0");
      ui.unmount();
    }
  }, 60_000);

  it("where an answer cannot say from when its price is, today's candle is as it has it, not at the price seen here before", async () => {
    // (the day before is not whole; or Yahoo names no time for its last price while the day trades)
    const [gone, x] = [200, 201].map(dayName);
    const candle = () => {
      const c = screen.getByTestId("chart-candles").children;
      return c[c.length - 1].outerHTML;
    };
    for (const hole of [true, false]) {
      const read = (close: number): LiveRead => {
        const [rows, now] = [made([...flat(201, 1000), { o: 900, l: 870, h: 910, c: close }]), Date.now()];
        const dev25 = dev25Read(rows.map((d) => (hole && d.day === gone ? { ...d, close: null } : d)), now, { price: close, at: hole ? now - 900_000 : null }, false, 121)!;
        expect(dev25).toMatchObject({ missing: hole ? gone : null, today: hole ? null : x, priced_at: null });
        return readAt(rows.filter((d) => !hole || d.day !== gone), now, dev25);
      };
      const off = () => {
        throw new Error("no prices for a while");
      };
      const seen = await page(x, "09:20:00", () => read(Date.now() < at(x, "09:25:00") ? 890 : 880), () => (Date.now() < at(x, "09:25:00") ? tick(x, "09:06:00", 905, true) : off()));
      await seen.wait(6_000);
      const moved = candle();
      await seen.back("09:30:00");
      const now = candle();
      seen.ui.unmount();
      const fresh = await page(x, "09:30:00", () => read(880), off);
      expect([now === moved, now === candle()]).toEqual([false, true]);
      fresh.ui.unmount();
    }
  }, 60_000);

  it("a day judged by the clock stands at the close it was judged on, though a price seen here is newer", async () => {
    // the row's price is of 14:28, the ticker's of 15:10; at 16:30 the day is judged as the row has it
    const days = made([...wave(200, 100), 850]);
    const last = dayName(200);
    const { back } = await page(last, "15:20:00", () => readOf(days, Date.now() < at(last, "16:30:00") ? "15:20" : "16:31", "14:28"),
      () => tick(last, "15:10:00", 846, Date.now() < at(last, "15:45:00")));
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまの 846.0円から"));
    await back("16:31:00");
    await waitFor(() => expect(text("live-dev25-asof")).toContain(`${Number(last.slice(5, 7))}/${Number(last.slice(8))} の終値まで`));
    expect(text("live-dev25-now")).toContain("いまの 850.0円から");
    expect(text("live-dev25-now")).not.toContain("846.0");
  });

  it("an order due and only a price of the day that carries it out: the numbers are of the close that gave it, and say so", async () => {
    // a sale is due, or a buy; of the day after, the answer has a price and no row
    const sale = made([...flat(199, 1000), 790, { o: 770, c: 1005 }]);
    const buy = made([...flat(200, 1000), 790]);
    for (const [days, says, line, doing, done] of [
      [sale, "の終値 1005.0円で、含み益 +30.5%", /^買いの線 \d+\.\d（(\d+\/\d+) の時点）$/, "の始値で売ります。その始値が買った値段より下なら、", "の始値で売ったことになります。その始値が買った値段より下だった時は、"],
      [buy, "の終値で、買いの合図が出ました。終値 790.0円は、25日平均 991.6円の20.3%下です。", /^買いの線 793\.2（(\d+\/\d+) の時点）$/, "の始値で買います。", "の始値で買ったことになります。"],
    ] as const) {
      const [d, x] = [200, 201].map(dayName);
      const md = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`;
      const listed = (then: string) => {
        if (days === buy) expect(text("live-dev25-pending")).toBe(`${d.replace(/-/g, "/")} の分は、${then}この一覧に入ります。`);
        else expect(screen.queryByTestId("live-dev25-pending")).toBeNull();
      };
      for (const [h, missing] of [["18:00", x], ["09:21", null]] as const) {
        // (or the first price is there a moment before the answer with that day's row — or for as long as Yahoo refuses its bars)
        const dev25 = missing ? answer(days, h, "15:30", { on: x, pricedOn: x }) : answer(days, "20:00", "15:30");
        expect(dev25).toMatchObject({ to: d, today: null, missing, order: { side: days === sale ? "sell" : "buy" } });
        const { ui, wait } = await page(x, `${h}:00`, () => readAt(days, Date.now(), dev25), () => tick(x, missing ? "15:30:00" : "09:05:00", 995, !missing));
        await wait(6_000);
        expect(text("live-dev25-now")).toContain(`${md(d)} ${says}`);
        expect(text("live-dev25-now")).not.toContain("995.0");
        expect(text("live-dev25-now").replace("（いまの値段は、まだ入れていません）", "")).not.toMatch(/いま(?!す|した|せん)/);
        expect(text("chart-legend-dev25").match(line)?.[1]).toBe(md(d));
        // that open has gone by; which day's it was, the answer alone can say
        expect(text("live-dev25-now")).toContain(`この計算では、${missing ? `${md(x)} ` : "次の営業日"}${done}`);
        listed(`${missing ? `${x.replace(/-/g, "/")} ` : "次の営業日"}の始値で買ったとして、その日の日足がそろってから`);
        ui.unmount();
      }
      // before that day's first price it is still to come
      const { ui, wait } = await page(x, "08:30:00", () => readAt(days, Date.now(), answer(days, "20:00", "15:30")), () => tick(d, "15:30:00", days[200].close, false));
      await wait(6_000);
      expect(text("live-dev25-now")).toContain(`この計算では、次の営業日${doing}`);
      expect(text("live-dev25-now")).toContain(days === sale ? "いま 1005.0円で、含み益 +30.5%" : says);
      listed("次の営業日の始値で買ったとして、そのあと");
      ui.unmount();
    }
  });

  it("a read older than the prices seen here takes back neither the deepest loss nor the newest price", async () => {
    const days = made([...flat(199, 1000), 790, { o: 800, c: 797.5 }]);
    const last = days[200].day;
    let shown: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => shown);
    const see = (v: DocumentVisibilityState) => act(() => {
      shown = v;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    // read again at 10:04: Yahoo's row still that of 9:05, with a price of 9:05, or one of 9:49
    for (const [priced, price, says] of [["09:05", 797.5, "いま 806.0円で、含み益 +0.8%"], ["09:49", 804, "いま 804.0円で、含み益 +0.5%"]] as const) {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(at(last, "09:20:00"));
      resetChartPrefsCache();
      localStorage.clear();
      open("9999.T", "1day");
      let t: Record<string, Tick> = tick(last, "09:10:00", 776, true);
      const later = [...days.slice(0, 200), { ...days[200], high: Math.max(800, price), close: price }];
      const done = [...days.slice(0, 200), { ...days[200], high: 810, low: 784, close: 804 }];
      const loadBars = vi.fn(async () => (Date.now() < at(last, "10:00:00") ? readOf(days, "09:20", "09:05") : Date.now() < at(last, "15:46:00") ? readOf(later, "10:04", priced) : readOf(done, "15:50", "15:30")));
      const ui = render(<LiveChart loadBars={loadBars} loadTicks={async () => t} loadHistory={async () => []} loadDow={async () => []} />);
      await waitFor(() => expect(text("live-dev25-now")).toContain("含み損 −3.0%。途中のいちばん深い含み損 −3.0%"));
      t = tick(last, "09:20:00", 806, true);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(6_000);
      });
      await waitFor(() => expect(text("live-dev25-now")).toContain("いま 806.0円で"));
      t = {};
      see("hidden");
      vi.setSystemTime(at(last, "10:04:00"));
      see("visible");
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(text("live-dev25-now")).toContain(`${says}。途中のいちばん深い含み損 −3.0%`));
      expect(text("live-dev25-asof")).toContain(`${price === 804 ? "09:49" : "09:20"} の値段で`);
      // (and the read after that, the row still without it)
      see("hidden");
      vi.setSystemTime(at(last, "10:14:00"));
      see("visible");
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(3));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
      expect(text("live-dev25-now")).toContain(`${says}。途中のいちばん深い含み損 −3.0%`);
      // (the day over and judged: its bar is Yahoo's own, low and all)
      see("hidden");
      vi.setSystemTime(at(last, "15:50:00"));
      see("visible");
      await waitFor(() => expect(text("live-dev25-now")).toContain("いま 804.0円で、含み益 +0.5%。途中のいちばん深い含み損 −2.0%"));
      expect(text("live-dev25-asof")).toContain("15:30 の値段で");
      ui.unmount();
    }
  });

  it("asks no more than the released chart where the method is not shown, and another pair's bars once when it is chosen", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    const start = at(last, "15:44:00");
    const run = async (allowed: boolean, on: boolean, mode?: "ma") => {
      // (and set: the clock of the run before is still there)
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(start);
      resetChartPrefsCache();
      localStorage.clear();
      if (mode === "ma") setChartPrefs({ maLive: { pair: "9999.T", interval: "1day", view: null } });
      else open("9999.T", "1day");
      setChartPrefs({ overlays: { ...getChartPrefs().overlays, dev25: on } });
      const loadBars = vi.fn(async (pair: string, interval: string) =>
        pair === "9999.T" ? readOf(days, "15:44", "15:29") : pair === "7203.T" ? { ...readOf(days, "15:50", "15:30"), pair } : other(pair, interval));
      const shut = tick(last, "15:30:00", 1000, false);
      const loadTicks = async () => ({ ...shut, "7203.T": shut["9999.T"], "USD/JPY": { bid: 150, ask: 150, mid: 150, time: new Date().toISOString(), open: true } });
      const ui = render(
        <LiveChart mode={mode} loadBars={loadBars} loadTicks={loadTicks} loadHistory={async () => []} loadDow={async () => []} indicatorsAllowed={allowed} />,
      );
      await waitFor(() => expect(loadBars).toHaveBeenCalled());
      await act(async () => {
        await vi.advanceTimersByTimeAsync(600_000);
      });
      return { ui, loadBars };
    };
    const count = async (...a: Parameters<typeof run>) => {
      const { ui, loadBars } = await run(...a);
      ui.unmount();
      return loadBars.mock.calls.length;
    };
    expect(await count(true, true)).toBeGreaterThan(5);
    expect(await count(false, true)).toBe(1);
    expect(await count(true, false)).toBe(1);
    expect(await count(true, true, "ma")).toBe(1);
    // the close has come, the answer lacks it — and USD/JPY is chosen, whose price is of now, or a share whose answer has it
    for (const pair of ["USD/JPY", "7203.T"]) {
      const { ui, loadBars } = await run(true, true);
      fireEvent.click(screen.getByTestId("live-pair-grid-open"));
      fireEvent.click(within(screen.getByTestId("live-pair-grid")).getByTestId(`live-grid-pair-${pair}`));
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      expect(loadBars.mock.calls.filter(([p]) => p === pair)).toHaveLength(1);
      ui.unmount();
    }
  });

  it("once the close has come with the prices, asks at once for the day to be judged — then once a minute, five times", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "15:44:00") });
    open("9999.T", "1day");
    let judged = false;
    const loadBars = vi.fn(async () => (judged ? readOf(days, "15:50", "15:30") : readOf(days, "15:44", "15:29")));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => tick(last, "15:30:00", 1000, false)} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(loadBars.mock.calls.length).toBeGreaterThanOrEqual(2));
    const asked = loadBars.mock.calls.length;
    expect(asked).toBeLessThanOrEqual(3);
    expect(text("live-dev25-asof")).toContain(`${Number(days[199].day.slice(5, 7))}/${Number(days[199].day.slice(8))} の終値まで`);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
    });
    expect(loadBars.mock.calls.length).toBe(asked);
    judged = true;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(45_000);
    });
    await waitFor(() => expect(text("live-dev25-asof")).toContain(`${Number(last.slice(5, 7))}/${Number(last.slice(8))} の終値まで`));
    const done = loadBars.mock.calls.length;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300_000);
    });
    // judged: only the chart's own reads are left, none of these
    expect(loadBars.mock.calls.length).toBeLessThanOrEqual(done + 1);
  });

  it("without a price to say so, asks at the time the function gave", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "15:40:00") });
    open("9999.T", "1day");
    const loadBars = vi.fn(async () => readOf(days, Date.now() < at(last, "15:46:00") ? "15:40" : "15:50", Date.now() < at(last, "15:46:00") ? "15:25" : "15:30"));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(screen.getByTestId("live-dev25-asof")).toBeTruthy());
    expect(loadBars).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300_000);
    });
    expect(loadBars).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(65_000);
    });
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(text("live-dev25-asof")).toContain(`${Number(last.slice(5, 7))}/${Number(last.slice(8))} の終値まで`));
  });

  it("while Yahoo's answer stays the one before, asks again every five minutes, not every minute", async () => {
    const days = made([...wave(200, 100), 1000]);
    const last = days[200].day;
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(last, "15:40:00") });
    open("9999.T", "1day");
    // (the function keeps its answer of 15:40 while Yahoo refuses: the time to ask in it stays 15:46)
    const loadBars = vi.fn(async () => readOf(days, "15:40", "15:25"));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(365_000);
    });
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
    for (const more of [3, 4, 5]) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(290_000);
      });
      expect(loadBars).toHaveBeenCalledTimes(more - 1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
      });
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(more));
    }
  });

  it("back on the screen while the day trades, reads the day's candle again for the low made meanwhile", async () => {
    const days = made([...flat(199, 1000), 790, { o: 800, c: 797.5 }]);
    const later = [...days.slice(0, 200), { ...days[200], low: 776, close: 806 }];
    const last = days[200].day;
    let shown: DocumentVisibilityState = "visible";
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => shown);
    const see = (v: DocumentVisibilityState) => act(() => {
      shown = v;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const run = async (days2: typeof days, h: string, on = true) => {
      // (and set: the clock of the run before is still there)
      vi.useFakeTimers({ shouldAdvanceTime: true });
      vi.setSystemTime(at(last, `${h}:00`));
      resetChartPrefsCache();
      localStorage.clear();
      open("9999.T", "1day");
      setChartPrefs({ overlays: { ...getChartPrefs().overlays, dev25: on } });
      const from = Date.now();
      const loadBars = vi.fn(async () => (Date.now() < from + 600_000 ? readOf(days, h, h === "09:20" ? "09:05" : "15:30") : readOf(days2, h === "09:20" ? "10:04" : h, h === "09:20" ? "09:49" : "15:30")));
      const ui = render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(screen.getByTestId("chart-price")).toBeTruthy());
      return { ui, loadBars };
    };
    const { ui, loadBars } = await run(later, "09:20");
    await waitFor(() => expect(text("live-dev25-now")).toContain("途中のいちばん深い含み損 −0.3%"));
    // (within a minute of the read: nothing to ask for)
    see("hidden");
    see("visible");
    expect(loadBars).toHaveBeenCalledTimes(1);
    see("hidden");
    vi.setSystemTime(at(last, "10:04:00"));
    see("visible");
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(text("live-dev25-now")).toContain("途中のいちばん深い含み損 −3.0%"));
    ui.unmount();
    // the day judged, or the method switched off: as the released chart, only once a candle has closed
    for (const [h, on] of [["17:00", true], ["09:20", false]] as const) {
      const quiet = await run(days, h, on);
      see("hidden");
      vi.setSystemTime(Date.now() + 1_800_000);
      see("visible");
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000);
      });
      expect(quiet.loadBars).toHaveBeenCalledTimes(1);
      quiet.ui.unmount();
    }
  });

  it("goes on asking after two failures of the same name", async () => {
    const days = made(wave(200, 100));
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(days[199].day, "17:00:00") });
    open("9999.T", "1day");
    let calls = 0;
    const loadBars = vi.fn(async () => {
      if (++calls <= 3) throw new LiveChartError("feed_unavailable", null);
      return readOf(days, "17:00", "15:30");
    });
    render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
    for (let k = 2; k <= 4; k++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(61_000);
      });
      await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(k));
    }
    await waitFor(() => expect(screen.getByTestId("live-dev25-now")).toBeTruthy());
  });

  it("another share's answer never shows under this one", async () => {
    const mine = made(wave(200, 100));
    const signal = made([...flat(199, 1000), 790]);
    vi.useFakeTimers({ shouldAdvanceTime: true, now: at(mine[199].day, "17:00:00") });
    open("9999.T", "1day");
    let slow: ((r: LiveRead) => void) | null = null;
    const loadBars = vi.fn((pair: string): Promise<LiveRead> =>
      pair === "9999.T" ? new Promise((res) => (slow = res)) : Promise.resolve({ ...readOf(mine, "17:00", "15:30"), pair }));
    render(<LiveChart loadBars={loadBars} loadTicks={async () => ({})} loadHistory={async () => []} loadDow={async () => []} />);
    await waitFor(() => expect(loadBars).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByTestId("live-pair-grid-open"));
    fireEvent.click(within(screen.getByTestId("live-pair-grid")).getByTestId("live-grid-pair-7203.T"));
    await waitFor(() => expect(text("live-dev25-now")).toContain("いまは合図なし。"));
    // the first share's answer comes at last, with a buy signal
    await act(async () => slow!(readOf(signal, "17:00", "15:30")));
    expect(text("live-dev25-now")).toContain("いまは合図なし。");
  });
});
