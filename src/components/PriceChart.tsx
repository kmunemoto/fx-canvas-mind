import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Eye, EyeOff, Info, Lock, Maximize2, Moon, Pencil, RotateCcw, Settings2, SlidersHorizontal, Sun, X, ZoomIn, ZoomOut } from "lucide-react";
import type { ChartSignalMark, ChartTrendLine, NumericCandle } from "@/lib/types";
import { useT } from "@/lib/i18n";
import { LONG_BAR_MS, formatCandleLabel, formatDistance, formatJst, isGoldPair, medianGapMs, parseUtcCandleTime, pipSize, priceDecimals } from "@/lib/candleTime";
import { MIN_VISIBLE_BARS, WHEEL_STEP, ZOOM_STEP, aheadOf, panView, visibleRange, zoomView, type ChartView } from "@/lib/chartView";
import {
  MAX_DRAWINGS_PER_PAIR,
  POINTS_OF,
  TAPS_OF,
  distanceTo,
  drawingAt,
  handleAt,
  indexAtTime,
  movePoint,
  newDrawingId,
  positionPoints,
  shapeOf,
  shiftDrawing,
  snapPrice,
  timeAtIndex,
  timeAxisOf,
  type Drawing,
  type DrawingPoint,
  type DrawingTool,
  type Frame,
  type MagnetMode,
  type Shape,
  type Words,
} from "@/lib/drawings";
import { setPairDrawings, usePairDrawings } from "@/lib/drawingsStore";
import DrawingLayer from "@/components/DrawingLayer";
import { DrawingBar, SelectedBar } from "@/components/DrawingToolbar";
import { setChartPrefs, useChartPrefs, type ChartOverlays } from "@/lib/chartPrefs";
import { KST_DEFAULTS, kalmanSupertrend } from "@/lib/kalmanSupertrend";
import { ST_DEFAULTS, supertrend } from "@/lib/supertrend";
import { UT_DEFAULTS, utBot } from "@/lib/utBot";
import { ZLT_DEFAULTS, ZLT_ROUGH_BARS, ZLT_SETTLE_BARS, zlTemaCrosses } from "@/lib/zlTema";
import { fvgCrossfire, starText } from "@/lib/fvgCrossfire";
import { AMD_PO3, amdMintick, amdPo3, amdPo3Theme, pineCss, tvPeriodOf, type AmdLabel } from "@/lib/amdPo3";
import { WVP_DEFAULTS, weightedVolumeProfile } from "@/lib/weightedVolumeProfile";
import { ZS_DEFAULTS, zoneShift } from "@/lib/zoneShift";
import { MA_DEEP_FROM, MA_DEFAULTS, MA_MAX, MA_PRESETS, MA_SLOTS, MA_TYPES, type MaLine, crossPair, maLabel, maShortfall, maValues, measuredMa } from "@/lib/emaLines";
import { QT_DEFAULTS, anchoredStart, barStepMs, qTrend, qTrendTrades } from "@/lib/qTrend";
import { apart, beaksCross, clearest, covered, placeEdgeLabels, type Beak, type LabelBox } from "@/lib/edgeLabels";
import { blsh as blshOf, tripleConfirm } from "@/lib/blsh";
import { ULTRA_COLORS, pctOf, ultra as ultraOf, ultraParamsFor } from "@/lib/ultra";
import { SWEEPX_MIN_WINDOW, sweepCrossMarks, sweepPip } from "@/lib/sweepCross";
import { EMA_RETURN_MIN_WINDOW, emaReturnMarks, emaReturnNow, type ErBar } from "@/lib/emaReturn";
import { ANALOG, analogForecast } from "@/lib/analogForecast";
import { SR_ZONES, srZones as srZonesOf } from "@/lib/srZones";
import { SPIKE, SPIKE_HOUR_MS, spikeChartMarks } from "@/lib/spike";
import { dev25Draw, gapOf, longDay, shortDay, underOf, yen, yenLine, yenMean, type Dev25Mark, type Dev25Read } from "@/lib/dev25";
import { TREND_GUIDE, guideAt, trendGuide as trendGuideOf, type GuideLine } from "@/lib/trendGuide";
import {
  ADX_COLORS,
  ADX_DEFAULTS,
  ADX_TREND_LEVEL,
  ICHIMOKU_COLORS,
  ICHIMOKU_DEFAULTS,
  MACD_COLORS,
  MACD_DEFAULTS,
  cloudSide,
  crosses as crossesOf,
  dmi as dmiOf,
  histColors,
  ichimoku as ichimokuOf,
  lineAt,
  macd as macdOf,
  trendLines as trendLinesOf,
  type TrendLine,
} from "@/lib/trendTools";
import { GP_DEFAULTS, gainzPro } from "@/lib/gainzPro";
import { STOCH_DEFAULTS, STOCH_LEVELS, STOCH_MAX, stochastic, type StochParams } from "@/lib/stochastic";
import { RSI_SAR_LEVELS } from "@/lib/rsiSar";
import { PCTB_DEFAULTS, PCTB_LEVELS, percentB } from "@/lib/percentB";
import { RCI_DEFAULTS, RCI_LEVELS, rci as rciOf } from "@/lib/rci";
import { CCI_DEFAULTS, CCI_LEVELS, cci as cciOf } from "@/lib/cci";
import { WILLR_DEFAULTS, WILLR_LEVELS, williamsR } from "@/lib/williamsR";
import { MADEV_DEFAULTS, maDeviation } from "@/lib/maDeviation";
import { compactCount, groupedCount, volumePaneTop, volumePaneUp, volumePaneValues } from "@/lib/volumePane";
import { isStock } from "@/lib/stocks";
import type { DowTf } from "@/lib/liveChart";

interface Level {
  label: string;
  value: number;
  kind: "entry" | "sl" | "tp";
}

// #118: a button in full screen's bottom bar and the sheet it opens
export interface FullscreenMenu {
  label: string;
  title: string;
  render: (close: () => void) => ReactNode;
}

// A moment on the chart worth pointing at: when the plan was made, when the
// entry filled, when it was settled
export interface ChartMarker {
  time: string; // ISO
  kind: "signal" | "fill" | "win" | "loss" | "end";
  label: string;
}

// A level the judgement rests on, drawn so it can be checked against the
// picture. Two registers, and the difference is the point:
//
//   "computed" — the server measured it from the candles on screen (a
//   confirmed swing, a level a close settled through, the cloud). Solid-ish,
//   labelled with its own number.
//
//   "cited" — the model named it. It may be right; nothing measured it. Drawn
//   dotted and dimmer, so "price is below the cloud" and "a sweep is coming"
//   cannot look alike on the same chart.
export interface ChartOverlay {
  label: string;
  value: number;
  register: "computed" | "cited";
}

export interface ChartBand {
  top: number;
  bottom: number;
  label: string;
}

interface Props {
  candles: NumericCandle[];
  entry?: string;
  stopLoss?: string;
  takeProfits?: (string | undefined)[];
  pair: string;
  markers?: ChartMarker[];
  heading?: string;
  subtitle?: string;
  overlays?: ChartOverlay[];
  band?: ChartBand | null;
  // #99: the bounce conditions the server counted on these candles, drawn
  // as a flag on the bar they fired on with the stop and target they were
  // settled against, and the lines through the last two swings. A mark
  // whose bar is not among `candles` is not drawn.
  marks?: ChartSignalMark[];
  lines?: ChartTrendLine[];
  // #104: RSI and the Parabolic SAR, one value per candle. The SAR is
  // drawn as dots on the price chart (green under price, red over it), RSI
  // in its own strip under it with the rule's two levels.
  rsi?: Array<number | null>;
  sar?: Array<number | null>;
  sarBelow?: Array<boolean | null>;
  // #114: how the GA-style rule's flags are drawn — outlined beside RSI/SAR
  // (the default), or as the chart's own filled BUY/SELL labels when it is
  // the only rule on it; and the legend to say instead of RSI/SAR's
  gaStyle?: "outline" | "filled";
  signalLegend?: string;
  // #115: the scalping indicator's drawing, for the live chart. `positions`:
  // each signal's position as a box — green from entry to target, red from
  // entry to stop — running to the bar that settled it, a dashed line from
  // the entry to where it settled (to the price now while open) with an ×
  // there, and a faint vertical line on the bar it fired on. `sarStyle`: the
  // SAR as dots, as a band reaching away from price by part of the ATR
  // (green under price, red over it), or both.
  positions?: boolean;
  sarStyle?: "dots" | "cloud" | "both";
  // #116: zoom and pan — the ＋/− buttons, a pinch, a drag, the wheel (with
  // Ctrl, or plain in full screen: on the page it scrolls), a double click
  // back to every bar — and full screen. The price scale fits the bars on
  // screen. On unless turned off.
  interactive?: boolean;
  // #118: in full screen, the pair and timeframe buttons at the bottom (as
  // TradingView's app has them) and what their sheets hold — the live chart's
  // pairs and timeframes, so they can be changed without leaving it — and a
  // line under the price (its bid, ask and spread; a new signal)
  fullscreenMenus?: {
    symbol: FullscreenMenu;
    interval: FullscreenMenu;
  };
  fullscreenStatus?: ReactNode;
  // #119: the newest candle is still forming (the live chart): the
  // SPECTRA-style line marks no turn on it
  formingLast?: boolean;
  // #149: how many of the newest candles no indicator judges on — the one
  // forming and, on the live chart, those the prices made after its last
  // read, until the next read brings them from the feed (at least 1 with
  // formingLast)
  unjudged?: number;
  // #119: what the signal labels are called in the chart's indicator list
  signalName?: string;
  // #116: when this changes (another pair or timeframe) the view goes back
  // to the newest bars, at the same zoom
  seriesKey?: string;
  // #116: said in full screen while there are no bars (the next pair
  // loading): full screen stays open through it
  emptyText?: string;
  // #124: the closed candles before `candles`, for Zone Shift's 200-bar
  // average (the live chart reads them while it is on). Given, Zone Shift is
  // listed; without it, only on a chart with 200 candles of its own. #131:
  // the Pro-style score and #143: the EMA lines read them too.
  // (#148: with their times, when known, for where Q-Trend starts)
  zoneShiftHistory?: { bars: ReadonlyArray<{ datetime?: string; open: number; high: number; low: number; close: number }> | null; status: "loading" | "ready" | "error" };
  // #176: the closed bars before the chart's first candle for the Zero-lag
  // TEMA, read deep (the live chart reads them while it is on). Not given,
  // it computes over the candles alone and says the slow line and the marks
  // may be far from TradingView's.
  deepHistory?: { bars: ReadonlyArray<{ datetime?: string; open: number; high: number; low: number; close: number }> | null; status: "loading" | "ready" | "error" };
  // #200: whether that deep history is being read for the moving averages
  // (LiveChart decides: a line longer than MA_DEEP_FROM, or too few bars)
  deepForMa?: boolean;
  // #201: the moving averages and nothing else — the three lines (their
  // numbers, kinds and switches shared with every chart), no other
  // indicator, strip or crosses whatever is saved on, and only the three in
  // the settings list
  maOnly?: boolean;
  // #129: Dow theory as the live-chart function reads it on 4h, 1h, 15min
  // and 5min — `current` the chart's own timeframe (null when it is not one
  // of them), `higher` those above it. Given, it is listed; drawn: the
  // current one's swings (HH/HL/LH/LL), its 押し安値 or 戻り高値 from its
  // swing to the right edge, ① on a first break and 確定 on the second, and
  // the higher ones' key levels and last high and low as dashed lines.
  dow?: { current: DowTf | null; higher: DowTf[]; status: "loading" | "ready" | "error" };
  // docs §8.172: the owner's 25-day-average method on a Tokyo share's daily
  // chart, as the live-chart function counts it (src/lib/dev25.ts). Given, it
  // is listed; drawn: its buy line, its marks, and while a position is held
  // in the count the mean and the price paid. "elsewhere": a Tokyo share on
  // another timeframe, null: its daily chart without an answer (both listed,
  // and say so). Not given (a pair, gold, a US share): not listed.
  dev25?: Dev25Read | "elsewhere" | null;
  // #140: the indicators are a paid feature — locked, they are listed with a
  // lock instead of an eye, never drawn whatever was saved, and a tap on one
  // calls `onLockedIndicator` (the pricing page). The signals and what they
  // are made of (the rule's RSI and SAR, the position boxes) stay free.
  indicatorsLocked?: boolean;
  onLockedIndicator?: () => void;
  // #144: a phone turned on its side opens the chart in full screen (as
  // iSPEED FX's chart turns with the phone), and back upright closes it
  // again if that is how it opened
  landscapeFullscreen?: boolean;
  // #160: lines and shapes drawn by hand (the drawing tools), kept per pair
  drawable?: boolean;
}

// #140: what the lock covers — every indicator added to the chart (#117 on)
const LOCKED_OVERLAYS = ["kalman", "supertrend", "utBot", "fvgProfile", "zoneShift", "dow", "gainzPro", "ema50", "ema200", "ma3", "qTrend", "qtBlsh", "autoTrend", "maCross", "ichimoku", "ultra", "zlTema", "sweepx", "amdPo3", "emaReturn", "analog", "srZones", "trendGuide", "spike", "dev25"] as const;
// (2026-12-17: the volume pane too, an indicator added to the chart as #396's
// strips were)
const LOCKED_KEYS = new Set<string>([...LOCKED_OVERLAYS, "stoch", "pctB", "rci", "cci", "willR", "maDev", "blsh", "macd", "adx", "volume"]);
// #201: the three moving averages' switches
const MA_KEYS = new Set<string>(MA_SLOTS.map((m) => m.key));
// #291: and the owner's video's way, on the moving averages' own chart only
// #393 and #394: ③ and ① ② ④ on every chart, the moving averages' own too
// (locked with the other indicators on a plan without them)
const MA_CHART_KEYS = new Set<string>([...MA_KEYS, "sweepx", "srZones", "trendGuide"]);
// #291: how many bars to the right of its bar a mark's boxes reach (the video's
// TradingView position tool was drawn some twenty bars wide)
const SWEEP_BOX_BARS = 20;
// #387: the video's EMA 20 / 200 way's boxes, as wide
const ER_BOX_BARS = 20;

// #104: up to this many signals carry a TP/SL box beside their label, the
// way the reference indicator shows them — the newest first, skipping any
// box that would land on one already drawn. The rest keep the label and say
// their levels on hover. More boxes than this on a phone is a wall.
const LEVEL_BOXES = 3;
// #131: the bars the Pro-style score needs before its first signal
const GP_MIN_BARS = 2 * GP_DEFAULTS.window + GP_DEFAULTS.emaLength + GP_DEFAULTS.slopeBars;
// #144: how long a finger is held still for the crosshair, and how far the
// price scale stretches or spreads
const LONG_PRESS_MS = 350;
const TOUCH_MOUSE_MS = 800;
const LANDSCAPE_PHONE = "(orientation: landscape) and (pointer: coarse) and (max-height: 540px)";
// #201: the full screens open on the page (the live chart and the moving
// averages' own can both be), so the page's scroll is stopped while any is
// open and given back as it was when the last closes, in whatever order
let openFulls = 0;
let overflowBefore = "";
const PRICE_ZOOM_MIN = 0.25;
const PRICE_ZOOM_MAX = 4;
// #124: no history (one array, so the memo that reads it holds)
const NO_BARS: ReadonlyArray<{ datetime?: string; open: number; high: number; low: number; close: number }> = [];

// How far past the flagged bar the stop and target segments reach: to the
// bar that settled the signal, or a few bars when nothing has yet.
const OPEN_SEGMENT_BARS = 6;

// #115: how many signals, newest first, get a position box. Each can run
// for 48 bars, so more than this on 120 bars is one wash of colour.
const POSITION_BOXES = 8;
// Bars a signal is followed for before it is called expired — both rules'
// (analyze/rsisar.ts HORIZON_BARS, which the GA-style rule shares)
const SIGNAL_HORIZON_BARS = 48;
// #115: the SAR band's width, in ATR(14) of the candles on screen
const CLOUD_ATR = 1;

// The SVG is drawn at one unit per CSS pixel, measured from its own
// container. Drawing at a fixed 660 and letting the browser scale it down
// shrank every label with it: on a 390px phone the price axis rendered at
// about 4.8px, which is not readable. Falling back to 660 keeps server-side
// and jsdom rendering (no ResizeObserver) exactly as it was.
const FALLBACK_W = 660;
const PAD_TOP = 12;
const PAD_BOTTOM = 22;
// #385: the height of AMD Po3's table folded under its one line (full screen)
const AMD_FOLD_H = 22;
const PAD_LEFT = 8;
// Two separate right-hand lanes: the price axis, then the level pills. They
// used to share one lane, so a level near a gridline covered its label.
// Narrow screens get narrower lanes so the candles keep some room.
const AXIS_W = 44;
const PILL_W = 84;
const NARROW_AXIS_W = 38;
const NARROW_PILL_W = 70;
const NARROW = 480;
// #117: the gap above each strip
const STRIP_GAP = 4;

// #176: the Zero-lag TEMA's own colours (its greencolor and redcolor, and
// TradingView's color.yellow and color.fuchsia for L and S)
const ZLT_COLORS = { up: "#2DD204", down: "#D2042D", long: "#FFEB3B", short: "#E040FB" };
// #392: the similar-past forecast's centre, grey as in the video
const ANALOG_MID = "#9ca3af";
// #394: the owner's ① ② ④ (falling lines red, rising lines green)
const GUIDE_DOWN = "#B91C1C";
const GUIDE_UP = "#047857";
// #395: the sharp rise's green and the fall's red
const SPIKE_UP = "#15803D";
const SPIKE_DOWN = "#DC2626";
// docs §8.172: the 25-day method's ochre, one for each background — as far
// from the lines and labels drawn by default as a colour can be there, and
// readable as print (6:1)
const DEV25_COLORS = { dark: "#A0943C", light: "#7D5E07" };
// its line is in the scale while the candles are at least this part of the
// height they and the line take together
const DEV25_SHARE = 0.5;
// #393: the horizontal zones' blue
const SR_BLUE = "#2563EB";

const COLORS = {
  up: "hsl(var(--success))",
  down: "hsl(var(--destructive))",
  entry: "hsl(var(--primary))",
  sl: "hsl(var(--destructive))",
  tp: "hsl(var(--success))",
  grid: "hsl(var(--border))",
  text: "hsl(var(--muted-foreground))",
  // #121: FVG Crossfire's own colours
  fvgBull: "#0ecb81",
  fvgBear: "#f6465d",
  // #122: the Weighted Volume Profile's Point Of Control, yellow as in the
  // original (a deeper yellow on the white background, where that one
  // barely shows)
  poc: "#FFEB3B",
  pocLight: "#F2A900",
  // #124: Zone Shift's own colours (Pine's color.lime and color.blue), and
  // its lines in the chart's foreground colour (chart.fg_color)
  zsUp: "#00E676",
  zsDown: "#2962FF",
  zsLine: "hsl(var(--foreground))",
  // #117: TradingView's own colours for the stochastic's two lines and band
  stochK: "#2962FF",
  stochD: "#FF6D00",
  stochBand: "#2196F3",
  // #135: TradingView's colours for Bollinger %b and RCI (its line blue, its
  // average yellow)
  pctB: "#2962FF",
  rci: "#2962FF",
  rciMa: "#FDD835",
  // #396: TradingView's colours for CCI (blue) and Williams %R (purple); the
  // deviation rate orange
  cci: "#2962FF",
  willR: "#7E57C2",
  maDev: "#FF6D00",
  // #145: BLSH as the video colours it — the area green and red, the line
  // yellow and blue
  blshUp: "#16A34A",
  blshDown: "#DC2626",
  blshLineUp: "#FFD600",
  blshLineDown: "#2962FF",
  // the yellow deeper on the white background, as the POC's
  blshLineUpLight: "#F2A900",
};

const MARKER_COLORS: Record<ChartMarker["kind"], string> = {
  signal: "hsl(var(--primary))",
  fill: "hsl(var(--warning))",
  win: "hsl(var(--success))",
  loss: "hsl(var(--destructive))",
  end: "hsl(var(--muted-foreground))",
};

// #160: dark print on a light colour (a yellow or white line's price tag), white on the rest
const inkOn = (hex: string): string => {
  const v = /^#[0-9a-fA-F]{6}$/.test(hex) ? parseInt(hex.slice(1), 16) : 0;
  const lum = (0.299 * ((v >> 16) & 255) + 0.587 * ((v >> 8) & 255) + 0.114 * (v & 255)) / 255;
  return lum > 0.6 ? "#131722" : "#fff";
};

const parseLevel = (v: string | undefined): number | null => {
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

// Wilder's ATR(14) of the candles given; the first bars, before there are
// 14 ranges, take the mean of those there are
const atrOf = (candles: NumericCandle[], n = 14): number[] => {
  const out: number[] = [];
  let atr = 0;
  candles.forEach((c, i) => {
    const prev = i > 0 ? candles[i - 1].close : c.close;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - prev), Math.abs(c.low - prev));
    atr = i < n ? (atr * i + tr) / (i + 1) : (atr * (n - 1) + tr) / n;
    out.push(atr);
  });
  return out;
};

// Entry/SL/TP drawn as labeled horizontal lines over the candles, the way a
// trader would mark up the chart (labels carry identity, color is secondary)
const PriceChart = ({
  candles, entry, stopLoss, takeProfits = [], pair, markers = [], heading, subtitle,
  overlays = [], band = null, marks = [], lines = [], rsi, sar, sarBelow, gaStyle = "outline", signalLegend,
  positions = false, sarStyle = "dots", interactive = true, fullscreenMenus, fullscreenStatus, seriesKey, emptyText,
  formingLast = false, unjudged = 0, signalName, zoneShiftHistory, deepHistory, deepForMa = false, maOnly = false, dow, dev25, indicatorsLocked = false, onLockedIndicator,
  landscapeFullscreen = false, drawable = false,
}: Props) => {
  // #149: the newest candles left out of every indicator's judging
  const tail = Math.max(unjudged, formingLast ? 1 : 0);
  const t = useT();
  const clipId = useId();
  const [hover, setHover] = useState<number | null>(null);
  // #118: where the crosshair's level line is, in the drawing's units
  const [hoverY, setHoverY] = useState<number | null>(null);
  // #116: the element measured — the card, or in full screen the area the
  // chart has — as state, so the observer follows it from one to the other
  const [boxEl, setBoxEl] = useState<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  // docs §8.172: the legend over the plot's top left, measured while the
  // 25-day method is drawn, whose marks and names keep clear of it
  const [legendEl, setLegendEl] = useState<HTMLDivElement | null>(null);
  const [legendBox, setLegendBox] = useState<LabelBox | null>(null);
  const reading = useRef(false);
  reading.current = hover !== null;
  const [view, setView] = useState<ChartView | null>(null);
  const [full, setFull] = useState(false);
  // #118: the bottom sheet open in full screen, if any
  const [sheet, setSheet] = useState<null | "symbol" | "interval" | "settings">(null);
  const sheetOpen = useRef(false);
  sheetOpen.current = sheet !== null;
  const [svgEl, setSvgEl] = useState<SVGSVGElement | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  // the pointers down on the chart, and the gesture they started
  const pointers = useRef(new Map<number, number>());
  // #144: besides a drag of the bars and a pinch, the crosshair (a long
  // press, then it follows the finger) and a drag on an axis, as iSPEED FX
  // has them
  const gesture = useRef<{
    // #160: "draw" puts a drawing's point down (it follows the finger until
    // let go), "point" moves one point of the selected drawing, "shape" all of it
    kind: "pan" | "pinch" | "cross" | "yzoom" | "xzoom" | "draw" | "point" | "shape";
    view: ChartView | null;
    x: number;
    y: number;
    dist: number;
    at: number;
    moved: boolean;
    zoom: number;
    // #160: the point where a "draw" or "shape" started, the handle a
    // "point" moves, and the drawing as it was before the move
    start?: DrawingPoint;
    k?: number;
    orig?: Drawing;
  } | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // #144: when a finger last touched the chart — the mouse moves a browser
  // sends after a tap are not a mouse, and must not bring the crosshair
  // back that the tap hid
  const touchedAt = useRef(-Infinity);
  // #144: the price scale stretched (over 1) or spread (under 1) by a drag
  // on it, about the middle of the bars on screen; 1 is fitted to them
  const [priceZoom, setPriceZoom] = useState(1);
  // #160: the drawing tools — whether their bar is open, the tool chosen,
  // the drawing being put down (its points so far, and the next one, which
  // follows the finger or the mouse), the drawing selected, one being moved
  // (drawn from here until let go, then kept), and whether a selected
  // text's field is open. The drawings are the pair's, kept in this browser
  // and with the account (drawingsStore, drawingsSync).
  const draw = drawable && interactive;
  const [drawOpen, setDrawOpen] = useState(false);
  const [tool, setTool] = useState<DrawingTool | null>(null);
  const [draft, setDraftState] = useState<{ tool: DrawingTool; fixed: DrawingPoint[]; float: DrawingPoint | null } | null>(null);
  const draftRef = useRef(draft);
  const setDraft = (v: typeof draft) => {
    draftRef.current = v;
    setDraftState(v);
  };
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moving, setMovingState] = useState<Drawing | null>(null);
  const movingRef = useRef(moving);
  const setMoving = (v: Drawing | null) => {
    movingRef.current = v;
    setMovingState(v);
  };
  const [editingText, setEditingText] = useState(false);
  // when a drawing's point was last put down (the click that ends a drawing
  // is also the second of a double click)
  const pointPutAt = useRef(0);
  const stored = usePairDrawings(pair);
  // undo and redo, for this pair while the chart is open
  const history = useRef<{ undo: Drawing[][]; redo: Drawing[][] }>({ undo: [], redo: [] });
  const [, setHistoryTick] = useState(0);
  // what Esc does first while drawing (the chart sets it on each render)
  const drawEsc = useRef<() => boolean>(() => false);
  const drawKeys = useRef<(e: KeyboardEvent) => void>(() => undefined);

  useEffect(() => {
    if (!boxEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      const w = Math.round(r?.width ?? 0);
      if (w > 0) setMeasured({ w, h: Math.round(r?.height ?? 0) });
    });
    observer.observe(boxEl);
    return () => observer.disconnect();
  }, [boxEl]);
  // (as it is without the crosshair: no mark moves while a candle is read. A
  // new legend's first size is taken all the same, and the one it has in a chart
  // of another width — a phone turned with the crosshair on — and its own once
  // the crosshair is gone)
  const calm = hover === null;
  const legendOf = useRef<{ el: HTMLDivElement; chartW: number } | null>(null);
  const measuredW = measured?.w ?? 0;
  useEffect(() => {
    if (!legendEl || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      if (reading.current && legendOf.current?.el === legendEl && legendOf.current.chartW === measuredW) return;
      legendOf.current = { el: legendEl, chartW: measuredW };
      const now = { left: legendEl.offsetLeft, top: legendEl.offsetTop, w: legendEl.offsetWidth, h: legendEl.offsetHeight };
      setLegendBox((was) => (was && was.left === now.left && was.top === now.top && was.w === now.w && was.h === now.h ? was : now));
    });
    observer.observe(legendEl);
    return () => observer.disconnect();
  }, [legendEl, calm, measuredW]);

  // #160: another pair has its own drawings, and its own undo
  const lastPair = useRef(pair);
  useEffect(() => {
    if (lastPair.current === pair) return;
    lastPair.current = pair;
    history.current = { undo: [], redo: [] };
    draftRef.current = null;
    setDraftState(null);
    setSelectedId(null);
    movingRef.current = null;
    setMovingState(null);
    setEditingText(false);
  }, [pair]);
  // #160: the keys while drawing (not while typing in a field): Delete
  // removes the selected drawing, Ctrl/Cmd+Z undoes, Ctrl+Y or
  // Ctrl/Cmd+Shift+Z redoes, Esc lets go of what is being drawn or selected
  // (in full screen, before full screen closes)
  useEffect(() => {
    if (!draw) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      drawKeys.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [draw]);

  // #116: another pair or timeframe starts at its newest bars
  const lastKey = useRef(seriesKey);
  useEffect(() => {
    if (lastKey.current === seriesKey) return;
    lastKey.current = seriesKey;
    setView((v) => (v ? { ...v, offset: 0 } : v));
    setHover(null);
    setPriceZoom(1);
  }, [seriesKey]);

  // #116: full screen stops the page behind it scrolling, closes on Esc, and
  // asks the browser for its own full screen where it has one (not on an
  // iPhone: there the layer is the full screen)
  useEffect(() => {
    if (!full) return;
    if (openFulls++ === 0) {
      overflowBefore = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    // Esc closes an open sheet first, then full screen
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (sheetOpen.current) setSheet(null);
      else if (drawEsc.current()) return;
      else setFull(false);
    };
    // the browser's full screen ended (Esc, the back gesture): so does ours
    let native = false;
    const onChange = () => {
      if (document.fullscreenElement) native = true;
      else if (native) setFull(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    const el = overlayRef.current;
    if (el && typeof el.requestFullscreen === "function" && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => undefined);
    }
    return () => {
      setSheet(null);
      if (--openFulls === 0) document.body.style.overflow = overflowBefore;
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
      // (the browser's full screen of this chart only, not another's)
      if (document.fullscreenElement && document.fullscreenElement === el && typeof document.exitFullscreen === "function") {
        document.exitFullscreen().catch(() => undefined);
      }
    };
  }, [full]);

  // #116: the wheel, listened for directly: React's own wheel listener
  // cannot stop the page scrolling. What it does is set on each render.
  const wheel = useRef<(e: WheelEvent) => void>(() => undefined);
  useEffect(() => {
    if (!svgEl) return;
    const onWheel = (e: WheelEvent) => wheel.current(e);
    svgEl.addEventListener("wheel", onWheel, { passive: false });
    return () => svgEl.removeEventListener("wheel", onWheel);
  }, [svgEl]);

  // #144: full screen on its side (a phone: a coarse pointer, and short)
  const fullNow = useRef(full);
  fullNow.current = full;
  const autoFull = useRef(false);
  useEffect(() => {
    if (!landscapeFullscreen || !interactive || typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(LANDSCAPE_PHONE);
    const apply = () => {
      if (mq.matches) {
        // (#201: not over another chart's full screen, opened by hand)
        if (!fullNow.current && openFulls === 0) {
          autoFull.current = true;
          setFull(true);
        }
      } else if (autoFull.current) {
        autoFull.current = false;
        setFull(false);
      }
    };
    apply();
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, [landscapeFullscreen, interactive]);

  // #144: while the crosshair follows a finger or the price scale is
  // dragged, the page does not scroll under it (on the card a drag up and
  // down otherwise scrolls the page); and no long press outlives the chart
  useEffect(() => {
    if (!svgEl) return;
    const onTouchMove = (e: TouchEvent) => {
      const k = gesture.current?.kind;
      if ((k === "cross" || k === "yzoom" || k === "draw" || k === "point" || k === "shape") && e.cancelable) e.preventDefault();
    };
    svgEl.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => svgEl.removeEventListener("touchmove", onTouchMove);
  }, [svgEl]);
  useEffect(
    () => () => {
      if (pressTimer.current) clearTimeout(pressTimer.current);
    },
    [],
  );

  const W = measured && measured.w > 0 ? measured.w : FALLBACK_W;
  const narrow = W < NARROW;
  const hasRsi = !!rsi && rsi.length === candles.length && rsi.some((v) => v !== null && Number.isFinite(v));
  // #117: the strips under the price — RSI when the chart has it, and the
  // stochastic, each as chosen (for every chart, kept in this browser)
  const saved = useChartPrefs();
  // #140: while the indicators are locked, every one of them is off here,
  // whatever this browser saved (the saved choice comes back with a plan).
  // #201: on the moving averages' own chart, all but the three lines are
  // off here too (and saved as they were)
  const prefs = useMemo(() => {
    let p = saved;
    if (maOnly) {
      const overlays = { ...saved.overlays };
      for (const k of Object.keys(overlays) as Array<keyof ChartOverlays>) if (!MA_CHART_KEYS.has(k)) overlays[k] = false;
      p = { ...saved, rsi: false, stoch: false, pctB: false, rci: false, cci: false, willR: false, maDev: false, blsh: false, macd: false, adx: false, volume: false, overlays };
    } else if (saved.overlays.sweepx) {
      // #291: the video's way is the moving averages' chart's own
      p = { ...saved, overlays: { ...saved.overlays, sweepx: false } };
    }
    if (!indicatorsLocked) return p;
    const overlays = { ...p.overlays };
    for (const k of LOCKED_OVERLAYS) overlays[k] = false;
    return { ...p, stoch: false, pctB: false, rci: false, cci: false, willR: false, maDev: false, blsh: false, macd: false, adx: false, volume: false, overlays };
  }, [saved, indicatorsLocked, maOnly]);
  const stoch = useMemo(() => stochastic(candles, prefs.stochParams), [candles, prefs.stochParams]);
  // #135: Bollinger %b and RCI, computed only while switched on
  const pctB = useMemo(() => (prefs.pctB ? percentB(candles) : null), [prefs.pctB, candles]);
  const rciRead = useMemo(() => (prefs.rci ? rciOf(candles) : null), [prefs.rci, candles]);
  // #396: CCI, Williams %R and the deviation rate, likewise
  const cciRead = useMemo(() => (prefs.cci ? cciOf(candles) : null), [prefs.cci, candles]);
  const willRRead = useMemo(() => (prefs.willR ? williamsR(candles) : null), [prefs.willR, candles]);
  const maDevRead = useMemo(() => (prefs.maDev ? maDeviation(candles) : null), [prefs.maDev, candles]);
  // 2026-12-17: the volume pane — a share's volume, a pair's or gold's range
  // (high − low) in its place (src/lib/volumePane.ts), each bar in its own
  // candle's direction's colour. A share's newest `tail` bars (the one
  // forming, and those the prices started after the last read) have no
  // volume bar: their volume is only what it was at the read and does not
  // grow with the price, so it would read as a collapse; the reading then
  // falls back to the last closed bar. A pair's and gold's range does grow
  // with the price, so theirs stay.
  const stockPair = isStock(pair);
  const volRead = useMemo(() => {
    if (!prefs.volume) return null;
    const values = volumePaneValues(candles, stockPair);
    return {
      values: stockPair ? values.map((v, i) => (i >= candles.length - tail ? null : v)) : values,
      up: volumePaneUp(candles),
    };
  }, [prefs.volume, candles, stockPair, tail]);
  // #119: what is drawn over the price, as switched in the chart's list
  const ov = prefs.overlays;
  const hasSar = !!sar && sar.length === candles.length;
  const showSarDots = hasSar && sarStyle !== "cloud" && ov.sarDots;
  const showSarCloud = hasSar && sarStyle !== "dots" && ov.sarCloud;
  const kst = useMemo(
    () => (ov.kalman ? kalmanSupertrend(candles, KST_DEFAULTS, candles.length - 1 - tail) : null),
    [ov.kalman, candles, tail],
  );
  // #136: SuperTrend, on the closed candles
  const st = useMemo(
    () => (ov.supertrend ? supertrend(candles, ST_DEFAULTS, candles.length - 1 - tail) : null),
    [ov.supertrend, candles, tail],
  );
  // #137: UT Bot Alerts, on the closed candles
  const ut = useMemo(
    () => (ov.utBot ? utBot(candles, UT_DEFAULTS, candles.length - 1 - tail) : null),
    [ov.utBot, candles, tail],
  );
  // #176: Zero-lag TEMA Crosses, over its deep history and the candles (the
  // lines on the forming one too, as TradingView draws them; the colours
  // and L/S on the closed ones). While that history is loading, nothing:
  // the slow line would move when it came. A chart not given one computes
  // over its candles alone. `before`: the bars before the first candle.
  const zltPast = deepHistory ? deepHistory.bars : NO_BARS;
  const zlt = useMemo(() => {
    if (!ov.zlTema || candles.length === 0 || zltPast === null) return null;
    const closes = [...zltPast.map((b) => b.close), ...candles.map((c) => c.close)];
    const off = zltPast.length;
    const r = zlTemaCrosses(closes, ZLT_DEFAULTS, closes.length - 1 - tail);
    return {
      fast: r.fast.slice(off),
      slow: r.slow.slice(off),
      side: r.side.slice(off),
      signals: r.signals.map((sg) => ({ ...sg, i: sg.i - off })).filter((sg) => sg.i >= 0),
      before: off,
    };
  }, [ov.zlTema, zltPast, candles, tail]);
  // #385: AMD Po3 over the same deep history and the candles (its cycles
  // need 220 bars to warm up; its table counts every cycle of the bars read).
  // While that history is loading, nothing. Judged on the closed candles; the
  // forming one only stretches the live boxes and lines, as on TradingView.
  // `off`: the bars before the first candle.
  // Listed on a chart given that history (the live chart), or with enough
  // candles of its own for a first cycle (not the analysis and outcome
  // charts' 120: there it would only ever warm up)
  const amdListed = deepHistory !== undefined || candles.length > AMD_PO3.statWindow + AMD_PO3.rangeWin;
  const amd = useMemo(() => {
    if (!ov.amdPo3 || !amdListed || candles.length === 0 || zltPast === null) return null;
    const all = [...zltPast, ...candles];
    const r = amdPo3(all.map((b) => ({ o: b.open, h: b.high, l: b.low, c: b.close })), {
      mintick: amdMintick(pair),
      theme: prefs.theme === "light" ? "light" : "dark",
      tf: tvPeriodOf(medianGapMs(candles.slice(-60).map((c) => c.datetime))),
      confirmed: all.length - tail,
    });
    return { ...r, off: zltPast.length, total: all.length };
  }, [ov.amdPo3, amdListed, zltPast, candles, tail, pair, prefs.theme]);
  // #121: FVG Crossfire, on the closed candles, and #122: the Weighted
  // Volume Profile of the newest candles — the forming one too, as the
  // original recomputes on the chart's last bar. #123: one indicator, on
  // one switch.
  const fvgcf = useMemo(
    () => (ov.fvgProfile ? fvgCrossfire(candles, candles.length - 1 - tail) : null),
    [ov.fvgProfile, candles, tail],
  );
  const vp = useMemo(() => (ov.fvgProfile ? weightedVolumeProfile(candles) : null), [ov.fvgProfile, candles]);
  // #124: Zone Shift, over the history before the chart's candles and the
  // candles themselves; `zsOff` is where the chart's first candle is in it.
  // While the history is not there, nothing is drawn (the candles alone
  // are too few for its 200-bar average, and every candle would be blue).
  const zsListed = zoneShiftHistory !== undefined || candles.length >= ZS_DEFAULTS.rangeLength;
  const zsPast = zoneShiftHistory ? zoneShiftHistory.bars : NO_BARS;
  const zs = useMemo(() => {
    if (!ov.zoneShift || !zsListed || candles.length === 0 || zsPast === null) return null;
    const all = zsPast.length > 0 ? [...zsPast, ...candles] : candles;
    return { ...zoneShift(all, all.length - 1 - tail), off: zsPast.length, total: all.length };
  }, [ov.zoneShift, zsListed, zsPast, candles, tail]);
  // #131: the Pro-style score's signals, over the same history as Zone Shift
  // (each part and the score are ranked against `window` bars each, so its first
  // signal needs about 2 windows and the EMA); listed where Zone Shift is
  const gpListed = zoneShiftHistory !== undefined || candles.length >= GP_MIN_BARS;
  const gp = useMemo(() => {
    if (!ov.gainzPro || !gpListed || candles.length === 0 || zsPast === null) return null;
    const all = zsPast.length > 0 ? [...zsPast, ...candles] : candles;
    const read = gainzPro(all, GP_DEFAULTS, all.length - 1 - tail);
    return { signals: read.signals.map((sg) => ({ ...sg, i: sg.i - zsPast.length })).filter((sg) => sg.i >= 0), total: all.length };
  }, [ov.gainzPro, gpListed, zsPast, candles, tail]);
  // #143: EMA 50 and EMA 200 over the same history and the candles, the
  // forming one too (as TradingView draws them). Given a history that is
  // still loading, nothing yet: the line would move when it came. #200:
  // three lines, each at the number and kind chosen (prefs.maLines), the
  // ones on as "key:EMA:50" (a string, so a change elsewhere in the
  // preferences does not compute them again)
  const maLines = prefs.maLines;
  // over the deep history where it has more bars than the one every chart
  // reads (read for these lines, or for the Zero-lag TEMA); else over that
  // one — while the deep one loads, if it fails, or if it stopped short.
  // The note says which only when it is read for these lines (`deepForMa`):
  // read for the Zero-lag TEMA alone, the lines have enough without it
  const deepBars = deepHistory ? deepHistory.bars : null;
  const maPast = deepBars && (zsPast === null || deepBars.length > zsPast.length) ? deepBars : zsPast;
  const emaOn = MA_SLOTS.map((s, i) => (ov[s.key] ? `${s.key}:${maLines[i].type}:${maLines[i].period}` : "")).filter(Boolean).join(" ");
  const emas = useMemo(() => {
    if (emaOn === "" || candles.length === 0 || maPast === null) return null;
    const closes = [...maPast.map((b) => b.close), ...candles.map((c) => c.close)];
    const lines = emaOn.split(" ").map((s) => {
      const [key, type, period] = s.split(":");
      const line: MaLine = { type: type as MaLine["type"], period: Number(period) };
      return { key, color: MA_SLOTS.find((m) => m.key === key)?.color ?? "#FF9800", line, label: maLabel(line), values: maValues(closes, line) };
    });
    return { off: maPast.length, total: closes.length, lines };
  }, [emaOn, maPast, candles]);
  // #145: Q-Trend and BLSH over the same history and the candles (Q-Trend's
  // line needs 200 closes before its first); the triple confirmation needs
  // both, whichever of them is drawn
  const qtNeeded = ov.qTrend || ov.qtBlsh;
  const blshNeeded = prefs.blsh || ov.qtBlsh;
  // #148: both computed from a fixed time (anchoredStart), not from the
  // first bar read, so the chart opened again draws the same labels; #155:
  // counted from the newest bar judged on, so a chart left open with an
  // older history starts where the chart opened now (and the email) does
  const qtFrom = useMemo(() => {
    if (!(qtNeeded || blshNeeded) || candles.length === 0 || zsPast === null) return 0;
    const times = (bars: ReadonlyArray<{ datetime?: string }>) => bars.map((c) => parseUtcCandleTime(c.datetime ?? ""));
    const all = [...times(zsPast), ...times(candles)];
    return anchoredStart(all, barStepMs(times(candles)), zsPast.length, QT_DEFAULTS.period, all.length - 1 - tail);
  }, [qtNeeded, blshNeeded, zsPast, candles, tail]);
  const qt = useMemo(() => {
    if (!qtNeeded || candles.length === 0 || zsPast === null) return null;
    const all = (zsPast.length > 0 ? [...zsPast, ...candles] : candles).slice(qtFrom);
    const last = all.length - 1 - tail;
    const r = qTrend(all, QT_DEFAULTS, last);
    const off = zsPast.length - qtFrom;
    const at = (v: number | null) => (v === null ? null : v - off);
    return {
      whole: r,
      off,
      line: r.line.slice(off),
      trend: r.trend.slice(off),
      signals: r.signals.map((sg) => ({ ...sg, i: sg.i - off })).filter((sg) => sg.i >= 0),
      // #156: each signal with ULTRA's stop and targets (pips; dollars on
      // gold), followed on the closed bars as ULTRA's are
      trades: qTrendTrades(all, r.signals, last, isGoldPair(pair) ? 1 : pipSize(pair), ultraParamsFor(isGoldPair(pair))).map((tr) => ({
        ...tr,
        i: tr.i - off,
        tpAt: tr.tpAt.map(at) as typeof tr.tpAt,
        slAt: at(tr.slAt),
        end: at(tr.end),
      })),
    };
  }, [qtNeeded, zsPast, candles, tail, qtFrom, pair]);
  const blshRead = useMemo(() => {
    if (!blshNeeded || candles.length === 0 || zsPast === null) return null;
    const all = (zsPast.length > 0 ? [...zsPast, ...candles] : candles).slice(qtFrom);
    const r = blshOf(all);
    const off = zsPast.length - qtFrom;
    return { whole: r, off, composite: r.composite.slice(off), line: r.line.slice(off), lineUp: r.lineUp.slice(off) };
  }, [blshNeeded, zsPast, candles, qtFrom]);
  const triple = useMemo(() => {
    if (!ov.qtBlsh || !qt || !blshRead) return null;
    const last = qt.whole.line.length - 1 - tail;
    return tripleConfirm(qt.whole.trend, blshRead.whole, last)
      .map((sg) => ({ ...sg, i: sg.i - qt.off }))
      .filter((sg) => sg.i >= 0);
  }, [ov.qtBlsh, qt, blshRead, tail]);
  // #150: the trend tools of the owner's note, over the same history and
  // the candles (their averages and ranges settle before the first candle)
  const histAll = useMemo(
    () => (candles.length === 0 || zsPast === null ? null : zsPast.length > 0 ? [...zsPast, ...candles] : candles),
    [zsPast, candles],
  );
  const histOff = zsPast ? zsPast.length : 0;
  const ichi = useMemo(() => {
    if (!ov.ichimoku || !histAll) return null;
    const r = ichimokuOf(histAll);
    const cut = (xs: Array<number | null>) => xs.slice(histOff);
    return { conversion: cut(r.conversion), base: cut(r.base), spanA: cut(r.spanA), spanB: cut(r.spanB), lagging: cut(r.lagging) };
  }, [ov.ichimoku, histAll, histOff]);
  const macdRead = useMemo(() => {
    if (!prefs.macd || !histAll) return null;
    const r = macdOf(histAll.map((b) => b.close));
    return { macd: r.macd.slice(histOff), signal: r.signal.slice(histOff), hist: r.hist.slice(histOff), colors: histColors(r.hist).slice(histOff) };
  }, [prefs.macd, histAll, histOff]);
  const dmiRead = useMemo(() => {
    if (!prefs.adx || !histAll) return null;
    const r = dmiOf(histAll);
    return { plus: r.plus.slice(histOff), minus: r.minus.slice(histOff), adx: r.adx.slice(histOff) };
  }, [prefs.adx, histAll, histOff]);
  // golden and dead crosses of EMA 50 and 200 (whether the lines are drawn
  // or not), on closed bars. #200: of lines 1 and 2 at their numbers (the
  // fast one as crossPair picks it; none when the two are the same line),
  // over the same bars as the lines
  const pair2 = crossPair(maLines);
  // as "EMA:50 EMA:200" (fast, slow), for the same reason
  const pairKey = pair2 ? `${pair2.fast.type}:${pair2.fast.period} ${pair2.slow.type}:${pair2.slow.period}` : "";
  const maCrosses = useMemo(() => {
    if (!ov.maCross || candles.length === 0 || maPast === null || pairKey === "") return null;
    const [fastLine, slowLine] = pairKey.split(" ").map((s): MaLine => {
      const [type, period] = s.split(":");
      return { type: type as MaLine["type"], period: Number(period) };
    });
    const closes = [...maPast.map((b) => b.close), ...candles.map((c) => c.close)];
    const off = maPast.length;
    const fast = maValues(closes, fastLine);
    return crossesOf(fast, maValues(closes, slowLine), closes.length - 1 - tail)
      .map((c) => ({ ...c, i: c.i - off, price: fast[c.i] as number }))
      .filter((c) => c.i >= 0);
  }, [ov.maCross, maPast, candles, tail, pairKey]);
  // #291: the owner's video's way (docs §8.112; src/lib/sweepCross.ts, the
  // code the gold 1-minute email decides with), over the same history as the
  // lines and the closed candles: each candle judged on the SWEEPX.window
  // closed bars ending at it (fewer where the chart holds fewer, and then
  // marked so: `full` false). Indices on the chart's candles, a level before
  // the first one off to the left
  const sweepMarks = useMemo(() => {
    if (!ov.sweepx || candles.length === 0 || maPast === null) return null;
    const all = [...maPast, ...candles];
    const closed = all.slice(0, all.length - tail);
    const off = maPast.length;
    return sweepCrossMarks(closed, sweepPip(pair), off).map((m) => ({
      ...m,
      at: m.at - off,
      levelAt: m.levelAt - off,
      extremeAt: m.extremeAt - off,
      legFrom: m.legFrom - off,
      waveFrom: m.waveFrom - off,
    }));
  }, [ov.sweepx, maPast, candles, tail, pair]);
  // #387: the owner's video's EMA 20 / 200 way (docs §8.130; src/lib/
  // emaReturn.ts, the code the 15-minute email decides with), over the same
  // history as the lines and the closed candles: each candle judged on the
  // EMA_RETURN.window closed bars ending at it (fewer where the chart holds
  // fewer: `full` false), and the setup alive at the newest closed candle
  // with the two EMAs, on the window ending there. Indices on the chart's
  // candles, a line's bar before the first one off to the left
  const er = useMemo(() => {
    if (!ov.emaReturn || candles.length === 0 || maPast === null) return null;
    const all = [...maPast, ...candles];
    const closed: ErBar[] = all.slice(0, all.length - tail).map((b) => ({ o: b.open, h: b.high, l: b.low, c: b.close }));
    const off = maPast.length;
    const marks = emaReturnMarks(closed, off).map((m) => ({
      ...m,
      at: m.at - off,
      x: m.x - off,
      t: m.t - off,
      aAt: m.aAt - off,
      b: m.b - off,
      k: m.k - off,
      dk: m.dk - off,
      r: m.r - off,
    }));
    const now = emaReturnNow(closed);
    const sh = (v: number | null) => (v === null ? null : v - off);
    const s = now?.setup ?? null;
    return {
      marks,
      setup: s ? { ...s, x: s.x - off, aAt: s.aAt - off, t: sh(s.t), b: sh(s.b), k: sh(s.k), r: sh(s.r) } : null,
      fast: now ? now.fast.slice(off) : [],
      slow: now ? now.slow.slice(off) : [],
      total: closed.length,
    };
  }, [ov.emaReturn, maPast, candles, tail]);
  // #392: the owner's video's similar-past forecast (docs §8.135; src/lib/
  // analogForecast.ts, the code the measurement computes with): at the newest
  // closed candle (the anchor; a forming one is not read), over the newest
  // ANALOG.window closed bars of the deep history (or, where there is none,
  // the history every chart reads) and the candles. While the deep history
  // loads, nothing (the lines would move when it came). `off`: the bars
  // before the first candle in the closes searched; `searched`: how many
  const analogPast = deepHistory ? (deepHistory.status === "loading" ? null : deepBars ?? zsPast) : zsPast;
  const af = useMemo(() => {
    if (!ov.analog || candles.length === 0 || analogPast === null) return null;
    const closedN = candles.length - tail;
    if (closedN <= 0) return null;
    const past = analogPast.slice(Math.max(0, analogPast.length - Math.max(0, ANALOG.window - closedN)));
    const closes = [...past.map((b) => b.close), ...candles.slice(0, closedN).map((c) => c.close)];
    const off = past.length;
    const f = analogForecast(closes);
    const at = (j: number): string | null => (j >= off ? candles[j - off].datetime : past[j].datetime ?? null);
    return {
      f,
      anchor: closedN - 1,
      searched: Math.min(ANALOG.window, closes.length),
      // the three nearest places' newest bars (the title's)
      near: f ? f.places.slice(0, 3).map((p) => at(p.j)).filter((d): d is string => d !== null) : [],
    };
  }, [ov.analog, analogPast, candles, tail]);
  // the trend lines, on closed bars; indices on the chart's candles (a
  // swing before the first is off to the left)
  const autoLines = useMemo(() => {
    if (!ov.autoTrend || !histAll) return null;
    const r = trendLinesOf(histAll, histAll.length - 1 - tail);
    const onChart = (l: TrendLine | null): TrendLine | null =>
      l ? { ...l, a: l.a - histOff, b: l.b - histOff, brokenAt: l.brokenAt === null ? null : l.brokenAt - histOff } : null;
    return { up: onChart(r.up), down: onChart(r.down) };
  }, [ov.autoTrend, histAll, histOff, tail]);
  // #151: the video's ULTRA over the same history and the candles, from a
  // fixed time as Q-Trend (#148), so the chart opened again draws the same
  // signals and counts them alike; indices on the chart's candles (a signal
  // before the first is in the table, not drawn). Gold's settings are
  // dollars, a currency pair's pips.
  const ultraFrom = useMemo(() => {
    if (!ov.ultra || !histAll) return 0;
    const times = histAll.map((c) => parseUtcCandleTime((c as { datetime?: string }).datetime ?? ""));
    return anchoredStart(times, barStepMs(times.slice(histOff)), histOff, QT_DEFAULTS.period, times.length - 1 - tail);
  }, [ov.ultra, histAll, histOff, tail]);
  const ul = useMemo(() => {
    if (!ov.ultra || !histAll) return null;
    const all = histAll.slice(ultraFrom);
    const r = ultraOf(all, all.length - 1 - tail, isGoldPair(pair) ? 1 : pipSize(pair), ultraParamsFor(isGoldPair(pair)));
    const off = histOff - ultraFrom;
    const at = (v: number | null) => (v === null ? null : v - off);
    return {
      stats: r.stats,
      trades: r.trades.map((tr) => ({ ...tr, i: tr.i - off, tpAt: tr.tpAt.map(at) as typeof tr.tpAt, slAt: at(tr.slAt), end: at(tr.end) })),
    };
  }, [ov.ultra, histAll, histOff, ultraFrom, tail, pair]);
  // #129: the Dow reading placed on the chart's candles (by their open
  // times; a swing or mark before the first candle is not drawn, the key
  // level from an older swing starts at the first candle)
  const dowDraw = useMemo(() => {
    if (!dow || !ov.dow || candles.length === 0) return null;
    const at = new Map<number, number>();
    candles.forEach((c, i) => {
      const ms = parseUtcCandleTime(c.datetime);
      if (Number.isFinite(ms)) at.set(ms, i);
    });
    const idx = (s: string | null) => (s === null ? undefined : at.get(parseUtcCandleTime(s)));
    const cur = dow.current;
    const swings = (cur?.swings ?? []).flatMap((s) => {
      const i = idx(s.at);
      return i === undefined ? [] : [{ ...s, i }];
    });
    const events = (cur?.events ?? []).filter((e) => e.kind !== "update").flatMap((e) => {
      const i = idx(e.at);
      return i === undefined ? [] : [{ ...e, i }];
    });
    const key = cur?.key ? { ...cur.key, i: idx(cur.key.at) ?? 0, broken: cur.state === "toDown" || cur.state === "toUp" } : null;
    // each higher timeframe's key level, and its last high and low where
    // they are not the same price
    const higher = dow.higher.flatMap((h) => {
      const rows: Array<{ tf: string; kind: "pushLow" | "pullHigh" | "high" | "low"; price: number }> = [];
      if (h.key) rows.push({ tf: h.tf, kind: h.key.kind, price: h.key.price });
      if (h.high && h.high.price !== h.key?.price) rows.push({ tf: h.tf, kind: "high", price: h.high.price });
      if (h.low && h.low.price !== h.key?.price) rows.push({ tf: h.tf, kind: "low", price: h.low.price });
      return rows;
    });
    return { swings, events, key, higher };
  }, [dow, ov.dow, candles]);
  const [stochSettings, setStochSettings] = useState(false);
  // #200: the moving averages' numbers, opened from a line's gear; the form
  // brought into view and its first number focused each time the gear opens
  // it (in full screen it is in the settings sheet, with the list the gear
  // is in); a number as typed until it is a whole number from 1 to MA_MAX
  // (so it can be cleared and typed again), back to the saved one on leaving
  const [maSettings, setMaSettings] = useState(false);
  const [maFocus, setMaFocus] = useState(0);
  const maFormRef = useRef<HTMLDivElement>(null);
  const [maDraft, setMaDraft] = useState<Partial<Record<number, string>>>({});
  useEffect(() => setMaDraft((d) => (Object.keys(d).length > 0 ? {} : d)), [full, sheet, maSettings]);
  useEffect(() => {
    const el = maFocus > 0 ? maFormRef.current : null;
    if (!el) return;
    el.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    el.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
  }, [maFocus]);
  // #144: the indicator whose ⓘ is open in the settings list
  const [infoOpen, setInfoOpen] = useState<string | null>(null);
  const showRsi = hasRsi && prefs.rsi;
  const showStoch = prefs.stoch && stoch.k.some((v) => v !== null);
  const showPctB = pctB !== null && pctB.some((v) => v !== null);
  const showRci = rciRead !== null && rciRead.rci.some((v) => v !== null);
  const showCci = cciRead !== null && cciRead.some((v) => v !== null);
  const showWillR = willRRead !== null && willRRead.some((v) => v !== null);
  const showMaDev = maDevRead !== null && maDevRead.some((v) => v !== null);
  const showBlsh = prefs.blsh && blshRead !== null && blshRead.composite.some((v) => v !== null);
  // #150
  const showMacd = prefs.macd && macdRead !== null && macdRead.macd.some((v) => v !== null);
  const showAdx = prefs.adx && dmiRead !== null && dmiRead.adx.some((v) => v !== null);
  const showVolume = volRead !== null && volRead.values.some((v) => v !== null);
  const strips = (showVolume ? 1 : 0) + (showRsi ? 1 : 0) + (showStoch ? 1 : 0) + (showPctB ? 1 : 0) + (showRci ? 1 : 0) + (showCci ? 1 : 0) + (showWillR ? 1 : 0) + (showMaDev ? 1 : 0) + (showBlsh ? 1 : 0) + (showMacd ? 1 : 0) + (showAdx ? 1 : 0);
  // In full screen the strips take a share of the height and the price the
  // rest (#118: the switches live in the settings sheet there); on a short
  // screen (a phone on its side) the strips give way first, so all of it fits
  const fitted = full && measured !== null && measured.h > 0;
  let RH = narrow ? 56 : 64;
  // Squarer on a phone, wider on a desktop, so neither wastes the space it
  // has: the ratio is what keeps the candles readable at both ends.
  let H = Math.round(Math.min(300, Math.max(200, W * (narrow ? 0.72 : 0.45))));
  if (fitted) {
    const avail = measured.h;
    RH = Math.min(160, Math.max(44, Math.round(measured.h * 0.22)));
    if (strips > 0) RH = Math.min(RH, Math.max(36, Math.floor((avail - 120) / strips) - STRIP_GAP));
    // (#385: less AMD Po3's table, folded under one line in full screen)
    H = Math.max(100, avail - strips * (RH + STRIP_GAP) - (amd && amd.dash.length > 0 ? AMD_FOLD_H : 0));
  }
  // #118: larger print in full screen, where it is read at arm's length
  const labelSize = full ? (narrow ? 10.5 : 11.5) : narrow ? 8 : 9;
  const pillSize = full ? (narrow ? 9.5 : 10.5) : narrow ? 7.5 : 8.5;
  const decimals = priceDecimals(pair);
  // #116: the bars on screen
  const n = candles.length;
  const { from, to } = visibleRange(n, interactive ? view : null);
  // #393: the owner's ③ — the bands where the swings stopped again and again —
  // and #394: ① ② ④, both from the closed candles on screen (redrawn as the
  // chart is moved, as a person draws on what they see)
  const srBands = useMemo(
    () =>
      ov.srZones && n > 0
        ? srZonesOf(candles, from, Math.min(to - 1, n - 1 - tail)).map((z) => ({
            ...z,
            highs: z.touches.filter((tc) => tc.kind === "high").length,
            // the year always (a daily or weekly chart's touches span years), the time only when the bar has one
            dates: z.touches.map((tc) => {
              const d = candles[tc.i].datetime;
              return formatJst(parseUtcCandleTime(d), t.intlLocale, { withTime: d.includes(":"), withYear: true });
            }),
          }))
        : null,
    [ov.srZones, candles, n, from, to, tail, t.intlLocale],
  );
  const guide = useMemo(
    () => (ov.trendGuide && n > 0 ? trendGuideOf(candles, from, Math.min(to - 1, n - 1 - tail)) : null),
    [ov.trendGuide, candles, n, from, to, tail],
  );
  // #395: a sharp rise or fall of the 1-hour bar (docs §8.138; src/lib/spike.ts,
  // the code the email decides with), on the 1-hour chart only: each candle
  // (the forming one too, by its high and low so far) against the SPIKE.bars
  // bars before it, from the history before the candles where they are too few
  const hourly = useMemo(() => n > 1 && medianGapMs(candles.slice(-60).map((c) => c.datetime)) === SPIKE_HOUR_MS, [candles, n]);
  const spikes = useMemo(
    () => (ov.spike && hourly ? spikeChartMarks(maPast ?? [], candles) : null),
    [ov.spike, hourly, maPast, candles],
  );
  // docs §8.172: the 25-day method, placed on the candles by their days
  const dev = useMemo(
    () => (ov.dev25 && dev25 && dev25 !== "elsewhere" && candles.length > 0 ? dev25Draw(dev25, candles) : null),
    [ov.dev25, dev25, candles],
  );
  const devColor = DEV25_COLORS[prefs.theme === "light" ? "light" : "dark"];
  // #160: room for bars past the newest one, dragged into view
  const ahead = interactive ? aheadOf(n, view) : 0;

  const levels = useMemo<Level[]>(() => {
    const out: Level[] = [];
    const e = parseLevel(entry);
    const s = parseLevel(stopLoss);
    if (e !== null) out.push({ label: "ENTRY", value: e, kind: "entry" });
    if (s !== null) out.push({ label: "SL", value: s, kind: "sl" });
    takeProfits.forEach((tp, i) => {
      const v = parseLevel(tp);
      if (v !== null) out.push({ label: `TP${i + 1}`, value: v, kind: "tp" });
    });
    return out;
  }, [entry, stopLoss, takeProfits]);

  // The price axis is as wide as its longest price in the print used; the
  // pill lane for the plan's levels only when there are levels (#118: an
  // empty lane was a strip of nothing beside every live chart)
  const priceChars = n > 0 ? Math.max(candles[n - 1].high.toFixed(decimals).length, 6) : 7;
  const axisW = Math.max(narrow ? NARROW_AXIS_W : AXIS_W, Math.ceil(priceChars * labelSize * 0.6 + 8));
  const pillW = levels.length > 0 ? (narrow ? NARROW_PILL_W : PILL_W) : 0;
  const PAD_RIGHT = axisW + pillW;
  const AXIS_X = W - PAD_RIGHT + 4;
  const PILL_X = W - pillW + 2;

  // #151: ULTRA's newest signal while it is open, its prices as their tags
  // say them, and — while the newest bar is on screen — room to the right of
  // it for those tags (the video draws them past the newest bar), so they do
  // not cover the newest candles
  const ulOpen = ul && ul.trades.length > 0 && ul.trades[ul.trades.length - 1].end === null ? ul.trades[ul.trades.length - 1] : null;
  // #156: Q-Trend's newest signal with ULTRA's stop and targets (the
  // owner's choice), its tags "Q"-marked and outlined beside ULTRA's
  const qtTrade = ov.qTrend && qt && qt.trades.length > 0 ? qt.trades[qt.trades.length - 1] : null;
  const qtOpen = qtTrade && qtTrade.end === null ? qtTrade : null;
  const ulTagFsz = (narrow ? 7 : 8) * (full ? 1.25 : 1);
  // #173: a level at or below zero (a sell's TP3 on HUF/JPY, about 0.49
  // yen, when TP3 was 60 pips: 0.60) is no price: neither drawn nor tagged.
  // #192's 16 pips (0.16) reach none on the pairs charted now; kept for a
  // level or a pair to come
  const planLevels = (tr: { entry: number; sl: number; tps: [number, number, number] }, dash: string) =>
    [
      { key: "tp3", text: "TP3", v: tr.tps[2], color: ULTRA_COLORS.tp, dash },
      { key: "tp2", text: "TP2", v: tr.tps[1], color: ULTRA_COLORS.tp, dash },
      { key: "tp1", text: "TP1", v: tr.tps[0], color: ULTRA_COLORS.tp, dash },
      { key: "entry", text: "Entry", v: tr.entry, color: ULTRA_COLORS.entry, dash: dash === "3 2" ? undefined : dash },
      { key: "sl", text: "SL", v: tr.sl, color: ULTRA_COLORS.sl, dash },
    ].filter((l) => l.v > 0);
  const priceOrNone = (v: number) => (v > 0 ? v.toFixed(decimals) : "—");
  const ulLevels = ulOpen ? planLevels(ulOpen, "3 2").map((l) => ({ ...l, owner: "ul" as const, label: `${l.text} ${l.v.toFixed(decimals)}` })) : [];
  const qtLevels = qtOpen ? planLevels(qtOpen, "1 2").map((l) => ({ ...l, owner: "qt" as const, label: `Q ${l.text} ${l.v.toFixed(decimals)}` })) : [];
  const ulTagW = (label: string) => label.length * ulTagFsz * 0.6 + 6;
  // (wide enough for the arrow a price off the chart is tagged with)
  const ulGap = (ulOpen || qtOpen) && to >= n ? Math.ceil(Math.max(...[...ulLevels, ...qtLevels].map((l) => ulTagW(`${l.label} ↑`))) + 4) : 0;
  // #385: AMD Po3's price labels — a live trade's entry, stop and target
  // lines run 5 bars past the newest bar and their labels start a bar
  // further, as the original draws them (a trade just ended leaves them a
  // few bars back) — so while one is near the newest bar and that bar is on
  // screen, the chart keeps the bars they reach and the labels' room to its
  // right, as TradingView's margin shows them
  const amdTags = amd && to >= n
    ? amd.labels.filter((l) => l.style === "label_left" && l.x - amd.off > n - 1 - AMD_PO3.lineUpdateBars - AMD_PO3.labelOffsetBars)
    : [];
  const amdAhead = Math.max(0, ...amdTags.map((l) => l.x - (amd ? amd.off : 0) - (n - 1)));
  // (at most a quarter of the plot: on a phone the labels are cut rather
  // than the candles squeezed to nothing)
  const amdGap = Math.min(
    Math.ceil(Math.max(0, ...amdTags.map((l) => [...l.text].length * labelSize * 0.62 + 12))),
    Math.floor((W - PAD_LEFT - PAD_RIGHT) / 4),
  );
  // #392: the similar-past forecast's H bars past the anchor: while the
  // newest bar is on screen, the chart keeps the bar slots they reach to its
  // right (the video draws them there). Shared with AMD Po3's: the larger
  const afAhead = af && af.f && to >= n ? Math.max(0, af.anchor + ANALOG.horizon - (n - 1)) : 0;
  const rightAhead = Math.max(amdAhead, afAhead);

  // Deliberately NOT part of the price domain below. A confirmed swing well
  // above the window would stretch the scale until every candle was a flat
  // line — the overlay would have made the chart worse at the one job it
  // already did. Levels outside the drawn range are counted, not drawn.
  const geometry = useMemo(() => {
    if (candles.length === 0) return null;

    // #116: the price scale fits the bars on screen
    let min = Infinity;
    let max = -Infinity;
    for (let i = from; i < to; i++) {
      min = Math.min(min, candles[i].low);
      max = Math.max(max, candles[i].high);
    }
    for (const l of levels) {
      min = Math.min(min, l.value);
      max = Math.max(max, l.value);
    }
    // #104: the SAR dots are part of the picture, so they are in the range
    // (#119: while the dots or the band are shown)
    if (sar && sar.length === candles.length && (showSarDots || showSarCloud)) {
      for (let i = from; i < to; i++) {
        const v = sar[i];
        if (v === null || !Number.isFinite(v)) continue;
        min = Math.min(min, v);
        max = Math.max(max, v);
      }
    }
    // #176: and the Zero-lag TEMA's two lines
    if (zlt) {
      for (const values of [zlt.fast, zlt.slow]) {
        for (let i = from; i < to; i++) {
          const v = values[i];
          if (v === undefined || !Number.isFinite(v)) continue;
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
      }
    }
    // #143: the EMA lines too — the price is read against them (as
    // TradingView fits its scale to the lines it draws)
    if (emas) {
      for (const l of emas.lines) {
        for (let i = from; i < to; i++) {
          const v = l.values[i + emas.off];
          if (v === null || !Number.isFinite(v)) continue;
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
      }
    }
    // #387: the video's EMA 20 / 200 way's two lines, as the EMA lines above
    // (its boxes and necklines not, as the video's way's below)
    if (er) {
      for (const xs of [er.fast, er.slow]) {
        for (let i = from; i < to; i++) {
          const v = xs[i];
          if (v === null || v === undefined || !Number.isFinite(v)) continue;
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
      }
    }
    // #392: the similar-past forecast's band, while the newest bar is on
    // screen (the video's chart shows the whole of it)
    if (af && af.f && to >= candles.length) {
      for (let h = 0; h <= ANALOG.horizon; h++) {
        min = Math.min(min, af.f.lo[h]);
        max = Math.max(max, af.f.up[h]);
      }
    }
    // docs §8.172: the 25-day method's buy line, while every candle is on
    // screen (zoomed in, the scale is the candles' own) and while they are at
    // least half as high as they and the line are together. By the closed
    // candles alone, so that the price moving never switches it in and out;
    // out, its name points to it
    if (dev && from === 0 && to === candles.length) {
      let [cLo, cHi, lLo, lHi] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = from; i < Math.min(to, candles.length - tail); i++) {
        cLo = Math.min(cLo, candles[i].low);
        cHi = Math.max(cHi, candles[i].high);
        lLo = Math.min(lLo, dev.line[i] ?? Infinity);
        lHi = Math.max(lHi, dev.line[i] ?? -Infinity);
      }
      if (cHi - cLo >= DEV25_SHARE * (Math.max(cHi, lHi) - Math.min(cLo, lLo))) {
        for (let i = from; i < to; i++) {
          min = Math.min(min, dev.line[i] ?? Infinity);
          max = Math.max(max, dev.line[i] ?? -Infinity);
        }
      }
    }
    // #291: the video's way's boxes are not in it either, as the levels
    // above: its 20 pips are half the price of a yen pair priced under a yen
    // (HUF/JPY), and every candle would be a flat line. A box reaching past
    // the plot is cut at its edge; its numbers are in its title.
    // #104: signal labels and their TP/SL boxes stand above the highs and
    // hang below the lows, so a chart that has any gets more room at both
    // ends — otherwise a signal at the window's extreme is pushed onto the
    // candles it points at (#291: the video's way's labels too, in view).
    const sweepInView = sweepMarks !== null && sweepMarks.some((m) => m.at >= from && m.at < to);
    const erInView = er !== null && er.marks.some((m) => m.at >= from && m.at < to);
    // #395: and the sharp rises' and falls' words, above the high (below the low)
    const spikeInView = spikes !== null && spikes.some((m) => m.i >= from && m.i < to);
    const devInView = dev !== null && dev.marks.some((m) => m.i >= from && m.i < to);
    let pad = (max - min) * (marks.length > 0 || sweepInView || erInView || spikeInView || devInView ? 0.16 : 0.06) || Math.abs(max) * 0.001 || 1;
    // #395: and at least what they take in pixels — the triangle 3 and 5 font
    // units off the bar, a gap of 2, the words, and 2 more below a fall's —
    // which a short plot (full screen with its strips) has less of
    if (spikeInView) {
      const sfs = full ? 1.25 : 1;
      const need = 12 * sfs + (narrow ? 7 : 8) * sfs + 2;
      const plotHh = H - PAD_TOP - PAD_BOTTOM;
      const range = max - min;
      if (range > 0 && plotHh > 3 * need) pad = Math.max(pad, (need * range) / (plotHh - 2 * need));
    }
    min -= pad;
    max += pad;
    // #144: as dragged on the price scale
    if (priceZoom !== 1) {
      const mid = (min + max) / 2;
      const half = ((max - min) / 2) * priceZoom;
      min = mid - half;
      max = mid + half;
    }

    const plotW = W - PAD_LEFT - PAD_RIGHT;
    const plotH = H - PAD_TOP - PAD_BOTTOM;
    // the bars' width: the plot, less ULTRA's room (#151); #160: the bars
    // past the newest one, dragged into view, share it
    const barsW = plotW - ulGap - amdGap;
    const slot = barsW / (to - from + ahead + rightAhead);
    // wider candles when zoomed in, up to a point
    const bodyW = Math.max(2, Math.min(interactive && view ? 18 : 9, slot * 0.62));
    const y = (price: number) => PAD_TOP + ((max - price) / (max - min)) * plotH;
    const x = (i: number) => PAD_LEFT + slot * (i - from) + slot / 2;

    return { min, max, y, x, slot, bodyW, plotW, barsW };
  }, [candles, levels, W, H, PAD_RIGHT, sar, marks.length, from, to, ahead, interactive, view, showSarDots, showSarCloud, emas, zlt, priceZoom, ulGap, sweepMarks, er, amdGap, rightAhead, af, spikes, dev, tail, full, narrow]);

  // #160: the drawings where they land now — the pair's, with the one being
  // moved as it is (none while hidden) — and the one being put down
  const drawAxis = useMemo(() => timeAxisOf(candles.map((c) => parseUtcCandleTime(c.datetime))), [candles]);
  const drawWords = useMemo<Words>(() => {
    const w = t.chart.draw;
    const span = (ms: number) => {
      const min = Math.round(Math.abs(ms) / 60_000);
      return w.span(Math.floor(min / 1440), Math.floor((min % 1440) / 60), min % 60);
    };
    return {
      price: (p) => p.toFixed(decimals),
      measure: (m) => w.measure(
        `${m.diff > 0 ? "+" : m.diff < 0 ? "−" : ""}${Math.abs(m.diff).toFixed(decimals)}`,
        formatDistance(pair, m.diff, { signed: true, digits: 1 }),
        m.pct === null ? "—" : `${m.pct > 0 ? "+" : m.pct < 0 ? "−" : ""}${Math.abs(m.pct).toFixed(2)}`,
        m.bars,
        span(m.ms),
      ),
      position: (p) => ({
        target: w.target(p.target.toFixed(decimals), formatDistance(pair, Math.abs(p.target - p.entry), { digits: 1 })),
        stop: w.stop(p.stop.toFixed(decimals), formatDistance(pair, Math.abs(p.stop - p.entry), { digits: 1 })),
        ratio: w.ratio(p.ratio === null ? "—" : p.ratio.toFixed(2)),
      }),
    };
  }, [t, decimals, pair]);
  const drawFrame = useMemo<Frame | null>(
    () => (geometry ? { x: geometry.x, y: geometry.y, left: PAD_LEFT, right: W - PAD_RIGHT, top: PAD_TOP, bottom: H - PAD_BOTTOM } : null),
    [geometry, W, H, PAD_RIGHT],
  );
  const drawHidden = prefs.drawing.hidden;
  const drawn = useMemo(() => {
    if (!draw || !drawFrame || drawHidden || candles.length === 0) return [] as Array<{ d: Drawing; shape: Shape }>;
    return stored.map((d0) => {
      const d = moving && moving.id === d0.id ? moving : d0;
      return { d, shape: shapeOf(d, drawAxis, drawFrame, drawWords) };
    });
  }, [draw, drawFrame, drawHidden, candles.length, stored, moving, drawAxis, drawWords]);
  // #160: kept, with a step to undo (the pair's drawings as they were); a
  // text typed is kept as it is typed, its step taken when its field opened
  const commitDrawings = (next: Drawing[], withHistory = true) => {
    if (withHistory) {
      history.current.undo.push(stored);
      if (history.current.undo.length > 100) history.current.undo.shift();
      history.current.redo = [];
    }
    setPairDrawings(pair, next);
    setHistoryTick((v) => v + 1);
  };
  const stepHistory = (which: "undo" | "redo") => {
    const h = history.current;
    const back = which === "undo" ? h.undo.pop() : h.redo.pop();
    if (!back) return;
    (which === "undo" ? h.redo : h.undo).push(stored);
    setPairDrawings(pair, back);
    setSelectedId(null);
    setEditingText(false);
    setHistoryTick((v) => v + 1);
  };
  const removeDrawing = (id: string) => {
    commitDrawings(stored.filter((x) => x.id !== id));
    if (selectedId === id) setSelectedId(null);
    setEditingText(false);
  };
  // the colour, width and line chosen on a drawing are the next one's too
  const setDrawPrefs = (patch: Partial<typeof saved.drawing>) => setChartPrefs({ drawing: { ...saved.drawing, ...patch } });
  drawEsc.current = () => {
    if (draftRef.current) {
      setDraft(null);
      setHover(null);
      setHoverY(null);
      return true;
    }
    if (tool) {
      setTool(null);
      return true;
    }
    if (selectedId) {
      setSelectedId(null);
      setEditingText(false);
      return true;
    }
    return false;
  };
  drawKeys.current = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      // in full screen, its own Esc asks first
      if (!fullNow.current && drawEsc.current()) e.preventDefault();
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
      e.preventDefault();
      removeDrawing(selectedId);
      return;
    }
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || !(drawOpen || selectedId)) return;
    const key = e.key.toLowerCase();
    if (key === "z") {
      e.preventDefault();
      stepHistory(e.shiftKey ? "redo" : "undo");
    } else if (key === "y") {
      e.preventDefault();
      stepHistory("redo");
    }
  };

  // Pills are anchored to their price, then pushed apart just enough that two
  // nearby levels stay readable instead of stacking on top of each other.
  const pillRows = useMemo(() => {
    if (!geometry) return [];
    const PILL_H = 15;
    const rows = levels
      .map((l) => ({ level: l, y: geometry.y(l.value) }))
      .sort((a, b) => a.y - b.y);

    for (let i = 1; i < rows.length; i++) {
      const minY = rows[i - 1].y + PILL_H;
      if (rows[i].y < minY) rows[i].y = minY;
    }
    const overflow = rows.length > 0 ? rows[rows.length - 1].y - (H - PAD_BOTTOM) : 0;
    if (overflow > 0) {
      for (const r of rows) r.y -= overflow;
    }
    return rows;
  }, [geometry, levels, H]);

  // Each marker sits on the last candle that opened at or before its time;
  // one dated before the first candle is not drawn rather than pinned to it
  const markerCols = useMemo(() => {
    if (markers.length === 0 || candles.length === 0) return [];
    const opens = candles.map((c) => parseUtcCandleTime(c.datetime));
    const firstOpen = opens.find((o) => Number.isFinite(o));
    return markers.flatMap((m, row) => {
      const ms = Date.parse(m.time);
      if (!Number.isFinite(ms) || firstOpen === undefined || ms < firstOpen) return [];
      let idx = 0;
      for (let i = 0; i < opens.length; i++) {
        if (Number.isFinite(opens[i]) && opens[i] <= ms) idx = i;
      }
      return [{ ...m, idx, row }];
    });
  }, [markers, candles]);

  // Overlays live on the LEFT edge, never in the right-hand pill lane. The
  // lane belongs to the plan — entry, stop, targets — and adding a dozen
  // market levels to it pushed those labels off-canvas on a phone, which is
  // the one thing a trader must be able to read.
  const drawnOverlays = useMemo(() => {
    if (!geometry) return { rows: [], hidden: 0 };
    const inside = overlays.filter((o) =>
      Number.isFinite(o.value) && o.value >= geometry.min && o.value <= geometry.max);
    return { rows: inside, hidden: overlays.length - inside.length };
  }, [overlays, geometry]);

  // One flag per bar and side. Two conditions firing on the same bar are one
  // flag (the panel lists them both); the flag reads as won if any of them
  // won, lost if any lost, and hollow otherwise.
  const flags = useMemo(() => {
    if (marks.length === 0 || candles.length === 0) return [];
    const at = new Map<number, number>();
    candles.forEach((c, i) => {
      const ms = parseUtcCandleTime(c.datetime);
      if (Number.isFinite(ms)) at.set(ms, i);
    });
    // #112: the GA-style rule's signals get flags of their own, beside the
    // RSI/SAR ones, so the two are never merged into one label
    const groups = new Map<string, { idx: number; side: "BUY" | "SELL"; ga: boolean; marks: ChartSignalMark[] }>();
    for (const m of marks) {
      const idx = at.get(parseUtcCandleTime(m.datetime));
      if (idx === undefined) continue;
      const ga = m.rule === "gainz";
      const k = `${idx}:${m.side}:${ga ? "ga" : "base"}`;
      const g = groups.get(k) ?? { idx, side: m.side, ga, marks: [] };
      g.marks.push(m);
      groups.set(k, g);
    }
    const rows: Record<"BUY" | "SELL", number> = { BUY: 0, SELL: 0 };
    return [...groups.values()]
      .sort((a, b) => a.idx - b.idx)
      .map((g) => {
        const outcome = g.marks.some((m) => m.outcome === "win")
          ? "win"
          : g.marks.some((m) => m.outcome === "loss")
            ? "loss"
            : g.marks[0].outcome;
        // Neighbouring flags on one side alternate rows so their labels do
        // not sit on top of each other
        const row = rows[g.side]++ % 2;
        return { ...g, outcome, row };
      });
  }, [marks, candles]);

  // #115: the SAR band, one piece per run of bars with the SAR on the same
  // side of price, with the ATR that sets its width
  const cloud = useMemo(() => {
    if (!showSarCloud || !sar || !sarBelow || sar.length !== candles.length || sarBelow.length !== candles.length) {
      return { runs: [], atr: [] };
    }
    const runs: Array<{ below: boolean; from: number; to: number }> = [];
    sar.forEach((v, i) => {
      const below = sarBelow[i];
      if (v === null || !Number.isFinite(v) || below === null) return;
      const last = runs[runs.length - 1];
      if (last && last.below === below && last.to === i - 1) last.to = i;
      else runs.push({ below, from: i, to: i });
    });
    return { runs, atr: atrOf(candles) };
  }, [showSarCloud, sar, sarBelow, candles]);

  const trendLines = useMemo(() => {
    if (lines.length === 0 || candles.length === 0) return [];
    const at = new Map<number, number>();
    candles.forEach((c, i) => {
      const ms = parseUtcCandleTime(c.datetime);
      if (Number.isFinite(ms)) at.set(ms, i);
    });
    return lines.flatMap((l) => {
      if (l.slope_per_bar === null) return [];
      // Anchor on the older swing when it is on screen, else the newer one;
      // a line whose both swings are off screen is not drawn
      const fromIdx = at.get(parseUtcCandleTime(l.from.datetime));
      const toIdx = at.get(parseUtcCandleTime(l.to.datetime));
      const anchor = fromIdx !== undefined && l.from.price !== null
        ? { idx: fromIdx, price: l.from.price }
        : toIdx !== undefined && l.to.price !== null
          ? { idx: toIdx, price: l.to.price }
          : null;
      if (anchor === null) return [];
      return [{ kind: l.kind, idx: anchor.idx, price: anchor.price, slope: l.slope_per_bar }];
    });
  }, [lines, candles]);

  // #116: whether bar i is on screen, and the bar hovered (or tapped)
  const onScreen = (i: number) => i >= from && i < to;
  const hovered = hover !== null && onScreen(hover) ? candles[hover] : null;
  const count = to - from;
  const zoomed = interactive && view !== null;
  // #118: the chart's background, as chosen
  const themeClass = prefs.theme === "light" ? "chart-light" : "";
  const iconBtn = "p-1.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted/40 disabled:opacity-30";
  const themeToggle = (
    <button
      type="button"
      onClick={() => setChartPrefs({ theme: prefs.theme === "light" ? "dark" : "light" })}
      aria-label={prefs.theme === "light" ? t.chart.themeDark : t.chart.themeLight}
      title={prefs.theme === "light" ? t.chart.themeDark : t.chart.themeLight}
      data-testid="chart-theme-toggle"
      className={iconBtn}
    >
      {prefs.theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  );
  const zoomButtons = interactive && (
    <>
      <button
        type="button"
        onClick={() => setView((v) => zoomView(n, v, 1 / ZOOM_STEP, 1))}
        disabled={!zoomed}
        aria-label={t.chart.zoomOut}
        title={t.chart.zoomOut}
        data-testid="chart-zoom-out"
        className={iconBtn}
      >
        <ZoomOut className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={() => setView((v) => zoomView(n, v, ZOOM_STEP, 1))}
        disabled={n === 0 || count <= Math.min(MIN_VISIBLE_BARS, n)}
        aria-label={t.chart.zoomIn}
        title={t.chart.zoomIn}
        data-testid="chart-zoom-in"
        className={iconBtn}
      >
        <ZoomIn className="h-4 w-4" />
      </button>
      {zoomed && (
        <button
          type="button"
          onClick={() => setView(null)}
          aria-label={t.chart.zoomReset}
          title={t.chart.zoomReset}
          data-testid="chart-zoom-reset"
          className={iconBtn}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      )}
    </>
  );

  // #119: everything the chart can draw besides the candles, each with its
  // switch. #144: grouped as iSPEED FX groups its indicators — the signals,
  // the trend ones drawn over the price, the oscillators under it — in the
  // settings list (the card's, and full screen's sheet), each with its note
  // behind an ⓘ. Only what this chart has is listed.
  // from the saved switches: while the indicators are locked, `ov` has them
  // off, and saving it would lose the ones saved on (#140: they come back
  // with a plan)
  const flip = (k: keyof ChartOverlays) => () => setChartPrefs({ overlays: { ...saved.overlays, [k]: !ov[k] } });
  const openStochSettings = () => (full ? setSheet("settings") : setStochSettings((v) => !v));
  const openMaSettings = () => {
    if (!full && maSettings) {
      setMaSettings(false);
      return;
    }
    if (full) setSheet("settings");
    else setMaSettings(true);
    setMaFocus((k) => k + 1);
  };
  // #200: the three lines as named in the notes ("EMA 50（オレンジ）"), and
  // the numbers among them #142 did not measure
  const maNamed = MA_SLOTS.map((_, i) => t.chart.ma.named(maLabel(maLines[i]), t.chart.ma.colorNames[i]));
  const maUnmeasured = [...new Set(maLines.filter((l) => !measuredMa(l)).map(maLabel))];
  // what the bars are, and each line on that cannot be drawn whole or as
  // TradingView's with them (maShortfall)
  // (#201: with no line on, nothing is read for them: not "loading")
  const maStatus = !emas
    ? (emaOn !== "" && zoneShiftHistory ? zoneShiftHistory.status : "ready")
    : deepForMa && deepHistory && maPast !== deepBars
      ? (deepHistory.status === "loading" ? "deepLoading" : "deepShort")
      : "ready";
  const maShort = emas
    ? emas.lines.flatMap((l) => {
        const sh = maShortfall(l.line, emas.off, emas.total);
        return sh ? [{ label: l.label, need: l.line.period, ...sh }] : [];
      })
    : [];
  // the deep history said of on the live chart only (it reads it)
  const emaNoteText = t.chart.emaNote(maNamed, maUnmeasured, emas ? emas.total : null, maStatus, maShort, !indicatorsLocked, deepHistory ? MA_DEEP_FROM : null, !maOnly);
  const crossNames = pair2 ? [maLabel(pair2.fast), maLabel(pair2.slow)] : [maLabel(maLines[0]), maLabel(maLines[1])];
  const noteOf: Partial<Record<string, ReactNode>> = {
    signals: signalLegend ?? t.chart.signalLegend,
    ema50: emaNoteText,
    ema200: emaNoteText,
    ma3: emaNoteText,
    kalman: t.chart.kalmanNote,
    supertrend: t.chart.supertrendNote,
    utBot: t.chart.utBotNote,
    zlTema: t.chart.zlTemaNote(zlt ? zlt.before : null, deepHistory ? (zlt ? "ready" : deepHistory.status) : "ready", ZLT_SETTLE_BARS, ZLT_ROUGH_BARS),
    fvgProfile: t.chart.fvgProfileNote(vp ? vp.to - vp.from + 1 : Math.min(WVP_DEFAULTS.analyzeBars, candles.length)),
    zoneShift: t.chart.zoneShiftNote(zs ? zs.total : null, zoneShiftHistory ? (zs ? "ready" : zoneShiftHistory.status) : "ready"),
    dow: dow ? t.chart.dowNote(dow.status, dow.current !== null, dow.higher.map((h) => t.chart.dowTfShort[h.tf] ?? h.tf)) : undefined,
    gainzPro: t.chart.gainzProNote(gp ? gp.total : null, zoneShiftHistory ? (gp ? "ready" : zoneShiftHistory.status) : "ready"),
    stoch: t.chart.stoch.note,
    pctB: t.chart.pctB.note,
    rci: t.chart.rci.note,
    cci: t.chart.cci.note,
    willR: t.chart.willR.note,
    maDev: t.chart.maDev.note,
    qTrend: t.chart.qTrendNote,
    blsh: t.chart.blsh.note,
    qtBlsh: t.chart.qtBlshNote,
    // #150
    autoTrend: t.chart.autoTrendNote,
    srZones: t.chart.srZonesNote(SR_ZONES.pivot, SR_ZONES.gap, SR_ZONES.maxWidth, SR_ZONES.minTouches, SR_ZONES.maxZones),
    trendGuide: t.chart.trendGuideNote(TREND_GUIDE.pivot, TREND_GUIDE.minBars),
    // (#395: and whether the bars before the chart's, which its 120 need, are there)
    spike: t.chart.spikeNote(
      SPIKE.k,
      SPIKE.bars,
      hourly,
      zoneShiftHistory === undefined && deepHistory === undefined ? null : maPast !== null && maPast.length > 0 ? "ready" : zoneShiftHistory?.status ?? deepHistory?.status ?? null,
    ),
    // docs §8.172
    dev25: dev25 === undefined ? undefined : `${dev25 === "elsewhere" ? t.chart.dev25.elsewhere : dev25 === null ? t.chart.dev25.unread : ""}${t.chart.dev25.note}`,
    maCross: t.chart.maCrossNote(crossNames[0], crossNames[1], !pair2, !!pair2?.samePeriod),
    ichimoku: t.chart.ichimokuNote,
    macd: t.chart.macd.note,
    adx: t.chart.adx.note,
    volume: t.chart.volume.note(stockPair),
    // #151
    ultra: t.chart.ultraNote,
    // #385
    amdPo3: t.chart.amdPo3Note(amd ? amd.total : null, deepHistory ? (amd ? "ready" : deepHistory.status) : "ready", AMD_PO3.statWindow + AMD_PO3.rangeWin),
    // #291 (and why no mark may be drawn: the bars before the chart still
    // read, or not read, or too few bars for a cross to count)
    sweepx: t.chart.sweepxNote(
      isGoldPair(pair),
      sweepMarks ? sweepMarks.some((m) => !m.full && m.at >= 0) : false,
      !ov.sweepx || candles.length === 0
        ? "ready"
        : maPast === null
          ? (zoneShiftHistory?.status === "error" ? "error" : "loading")
          : maPast.length + candles.length - tail < SWEEPX_MIN_WINDOW
            ? "few"
            : "ready",
      SWEEPX_MIN_WINDOW,
    ),
    // #392 (and why nothing may be drawn: the deep history still read, or
    // too few bars for the places)
    analog: t.chart.analogNote(
      !ov.analog || candles.length === 0 ? "ready" : analogPast === null ? "loading" : af && af.f ? "ready" : "few",
      af ? af.searched : 0,
      ANALOG.window,
      ANALOG.horizon,
    ),
    // #387 (and why no mark may be drawn, as the video's way's above)
    emaReturn: t.chart.emaReturnNote(
      er ? er.marks.some((m) => !m.full && m.at >= 0) : false,
      !ov.emaReturn || candles.length === 0
        ? "ready"
        : maPast === null
          ? (zoneShiftHistory?.status === "error" ? "error" : "loading")
          : maPast.length + candles.length - tail < EMA_RETURN_MIN_WINDOW
            ? "few"
            : "ready",
      EMA_RETURN_MIN_WINDOW,
    ),
  };
  type Group = "signals" | "trend" | "oscillator";
  const overlayItems: Array<{ key: string; group: Group; name: string; on: boolean; toggle: () => void; settings?: () => void; settingsOpen?: boolean; settingsLabel?: string; locked?: true; swatch?: string }> = [
    ...(flags.length > 0 ? [{ key: "signals", group: "signals" as const, name: signalName ?? t.chart.overlayNames.signals, on: ov.signals, toggle: flip("signals") }] : []),
    ...(positions && flags.length > 0 ? [{ key: "positions", group: "signals" as const, name: t.chart.overlayNames.positions, on: ov.positions, toggle: flip("positions") }] : []),
    ...(trendLines.length > 0 ? [{ key: "trendLines", group: "signals" as const, name: t.chart.overlayNames.trendLines, on: ov.trendLines, toggle: flip("trendLines") }] : []),
    // #145: the video's combination
    { key: "qtBlsh", group: "signals" as const, name: t.chart.overlayNames.qtBlsh, on: ov.qtBlsh, toggle: flip("qtBlsh") },
    // #151: the video's ULTRA
    { key: "ultra", group: "signals" as const, name: t.chart.overlayNames.ultra(isGoldPair(pair)), on: ov.ultra, toggle: flip("ultra") },
    // #385: WillyAlgoTrader's AMD Po3
    ...(amdListed ? [{ key: "amdPo3", group: "signals" as const, name: t.chart.overlayNames.amdPo3, on: ov.amdPo3, toggle: flip("amdPo3") }] : []),
    // #387: the owner's video's EMA 20 / 200 way
    { key: "emaReturn", group: "signals" as const, name: t.chart.overlayNames.emaReturn, on: ov.emaReturn, toggle: flip("emaReturn") },
    // #395: a sharp rise or fall of the 1-hour bar
    { key: "spike", group: "signals" as const, name: t.chart.overlayNames.spike, on: ov.spike, toggle: flip("spike") },
    // docs §8.172: the owner's 25-day-average method (Tokyo shares)
    ...(dev25 !== undefined ? [{ key: "dev25", group: "signals" as const, name: t.chart.overlayNames.dev25, on: ov.dev25, toggle: flip("dev25"), swatch: devColor }] : []),
    // #392: the owner's video's similar-past forecast
    { key: "analog", group: "signals" as const, name: t.chart.overlayNames.analog, on: ov.analog, toggle: flip("analog") },
    // #291: the owner's video's way (the moving averages' chart only, below)
    { key: "sweepx", group: "signals" as const, name: t.chart.overlayNames.sweepx, on: ov.sweepx, toggle: flip("sweepx") },
    ...(hasSar && sarStyle !== "dots" ? [{ key: "sarCloud", group: "trend" as const, name: t.chart.overlayNames.sarCloud, on: ov.sarCloud, toggle: flip("sarCloud") }] : []),
    ...(hasSar && sarStyle !== "cloud" ? [{ key: "sarDots", group: "trend" as const, name: t.chart.overlayNames.sarDots, on: ov.sarDots, toggle: flip("sarDots") }] : []),
    // #143: each with its line's colour; #200: three, each with its gear
    // (the numbers and kinds of all three)
    ...MA_SLOTS.map((s, i) => ({
      key: s.key,
      group: "trend" as const,
      name: t.chart.overlayNames.ma(maLines[i].type, maLines[i].period),
      on: ov[s.key],
      toggle: flip(s.key),
      swatch: s.color,
      settings: openMaSettings,
      // in full screen the form is always in the sheet the gear is in
      settingsOpen: full ? undefined : maSettings,
      settingsLabel: t.chart.ma.settings,
    })),
    // #150: the golden and dead crosses of those two lines (#200: lines 1 and 2)
    {
      key: "maCross",
      group: "trend" as const,
      // the second's kind left out when both are of one ("EMA 50×200")
      name: t.chart.overlayNames.maCross(crossNames[0], crossNames[1].split(" ")[0] === crossNames[0].split(" ")[0] ? crossNames[1].split(" ")[1] : crossNames[1]),
      on: ov.maCross,
      toggle: flip("maCross"),
    },
    { key: "autoTrend", group: "trend" as const, name: t.chart.overlayNames.autoTrend, on: ov.autoTrend, toggle: flip("autoTrend") },
    // #393: the owner's ③
    { key: "srZones", group: "trend" as const, name: t.chart.overlayNames.srZones, on: ov.srZones, toggle: flip("srZones") },
    // #394: the owner's ① ② ④
    { key: "trendGuide", group: "trend" as const, name: t.chart.overlayNames.trendGuide, on: ov.trendGuide, toggle: flip("trendGuide") },
    { key: "ichimoku", group: "trend" as const, name: t.chart.overlayNames.ichimoku(ICHIMOKU_DEFAULTS.conversion, ICHIMOKU_DEFAULTS.base, ICHIMOKU_DEFAULTS.span2), on: ov.ichimoku, toggle: flip("ichimoku") },
    { key: "qTrend", group: "trend" as const, name: t.chart.overlayNames.qTrend(QT_DEFAULTS.period, QT_DEFAULTS.atrPeriod, QT_DEFAULTS.mult), on: ov.qTrend, toggle: flip("qTrend") },
    { key: "kalman", group: "trend" as const, name: t.chart.overlayNames.kalman(KST_DEFAULTS.atrLength, KST_DEFAULTS.factor), on: ov.kalman, toggle: flip("kalman") },
    { key: "supertrend", group: "trend" as const, name: t.chart.overlayNames.supertrend(ST_DEFAULTS.period, ST_DEFAULTS.multiplier), on: ov.supertrend, toggle: flip("supertrend") },
    { key: "utBot", group: "trend" as const, name: t.chart.overlayNames.utBot(UT_DEFAULTS.keyValue, UT_DEFAULTS.atrPeriod), on: ov.utBot, toggle: flip("utBot") },
    // #176
    { key: "zlTema", group: "trend" as const, name: t.chart.overlayNames.zlTema(ZLT_DEFAULTS.fast, ZLT_DEFAULTS.slow), on: ov.zlTema, toggle: flip("zlTema") },
    { key: "fvgProfile", group: "trend" as const, name: t.chart.overlayNames.fvgProfile, on: ov.fvgProfile, toggle: flip("fvgProfile") },
    ...(zsListed ? [{ key: "zoneShift", group: "trend" as const, name: t.chart.overlayNames.zoneShift(ZS_DEFAULTS.length), on: ov.zoneShift, toggle: flip("zoneShift") }] : []),
    ...(dow ? [{ key: "dow", group: "trend" as const, name: t.chart.overlayNames.dow, on: ov.dow, toggle: flip("dow") }] : []),
    ...(gpListed ? [{ key: "gainzPro", group: "trend" as const, name: t.chart.overlayNames.gainzPro, on: ov.gainzPro, toggle: flip("gainzPro") }] : []),
    // 2026-12-17: the volume pane, off until switched on (first: it is drawn
    // right under the price)
    { key: "volume", group: "oscillator" as const, name: t.chart.volume.name(stockPair), on: prefs.volume, toggle: () => setChartPrefs({ volume: !prefs.volume }) },
    ...(hasRsi ? [{ key: "rsi", group: "oscillator" as const, name: t.chart.rsiLabel, on: prefs.rsi, toggle: () => setChartPrefs({ rsi: !prefs.rsi }) }] : []),
    {
      key: "stoch",
      group: "oscillator" as const,
      name: `${t.chart.stoch.name} ${prefs.stochParams.kLength} ${prefs.stochParams.kSmoothing} ${prefs.stochParams.dSmoothing}`,
      on: prefs.stoch,
      toggle: () => setChartPrefs({ stoch: !prefs.stoch }),
      settings: openStochSettings,
      settingsOpen: stochSettings,
      settingsLabel: t.chart.stoch.settings,
    },
    // #135: off until switched on
    { key: "pctB", group: "oscillator" as const, name: t.chart.pctB.name(PCTB_DEFAULTS.length, PCTB_DEFAULTS.mult), on: prefs.pctB, toggle: () => setChartPrefs({ pctB: !prefs.pctB }) },
    { key: "rci", group: "oscillator" as const, name: t.chart.rci.name(RCI_DEFAULTS.length), on: prefs.rci, toggle: () => setChartPrefs({ rci: !prefs.rci }) },
    // #396: off until switched on
    { key: "cci", group: "oscillator" as const, name: t.chart.cci.name(CCI_DEFAULTS.length), on: prefs.cci, toggle: () => setChartPrefs({ cci: !prefs.cci }) },
    { key: "willR", group: "oscillator" as const, name: t.chart.willR.name(WILLR_DEFAULTS.length), on: prefs.willR, toggle: () => setChartPrefs({ willR: !prefs.willR }) },
    { key: "maDev", group: "oscillator" as const, name: t.chart.maDev.name(MADEV_DEFAULTS.length), on: prefs.maDev, toggle: () => setChartPrefs({ maDev: !prefs.maDev }) },
    { key: "blsh", group: "oscillator" as const, name: t.chart.blsh.name, on: prefs.blsh, toggle: () => setChartPrefs({ blsh: !prefs.blsh }) },
    // #150: off until switched on
    { key: "macd", group: "oscillator" as const, name: t.chart.macd.name(MACD_DEFAULTS.fast, MACD_DEFAULTS.slow, MACD_DEFAULTS.signal), on: prefs.macd, toggle: () => setChartPrefs({ macd: !prefs.macd }) },
    { key: "adx", group: "oscillator" as const, name: t.chart.adx.name(ADX_DEFAULTS.di, ADX_DEFAULTS.adx), on: prefs.adx, toggle: () => setChartPrefs({ adx: !prefs.adx }) },
  ].map((item) => (indicatorsLocked && LOCKED_KEYS.has(item.key)
    // #140: listed, so what a plan adds is in sight, but off and locked
    ? { ...item, on: false, locked: true as const, settings: undefined, toggle: () => onLockedIndicator?.() }
    : item))
    // #201: the moving averages' own chart lists the three lines only (#291:
    // and the video's way, which the other chart does not list)
    .filter((item) => (maOnly ? MA_CHART_KEYS.has(item.key) : item.key !== "sweepx"));
  const onCount = overlayItems.filter((i) => i.on).length;
  // #144: the settings list, grouped — in the card (folded under its
  // button) and in full screen's settings sheet; `ids` names its switches
  const indicatorList = (ids: { toggle: string; lock: string }) => (
    <div className="space-y-3" data-testid="chart-overlay-list">
      {(["signals", "trend", "oscillator"] as const).map((g) => {
        const items = overlayItems.filter((i) => i.group === g);
        if (items.length === 0) return null;
        return (
          <section key={g} className="space-y-1" data-testid={`chart-group-${g}`}>
            <h4 className="text-[11px] font-semibold text-muted-foreground">{t.chart.groups[g]}</h4>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {items.map((item) => {
                const note = noteOf[item.key];
                const open = infoOpen === item.key;
                return (
                  <li key={item.key} className="px-2 py-1" data-testid={`chart-overlay-${item.key}`}>
                    <div className="flex items-center gap-1.5 text-xs">
                      {item.locked ? (
                        // #140: a paid indicator — the lock says so and leads to the plan
                        <button
                          type="button"
                          aria-label={`${item.name}: ${t.chart.lockedHint}`}
                          title={t.chart.lockedHint}
                          onClick={item.toggle}
                          data-testid={`${ids.lock}-${item.key}`}
                          className="p-1 rounded text-muted-foreground hover:text-foreground"
                        >
                          <Lock className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-pressed={item.on}
                          aria-label={`${item.name}: ${item.on ? t.chart.hide : t.chart.show}`}
                          title={item.on ? t.chart.hide : t.chart.show}
                          onClick={item.toggle}
                          data-testid={`${ids.toggle}-${item.key}`}
                          className={`p-1 rounded hover:text-foreground ${item.on ? "text-primary" : "text-muted-foreground"}`}
                        >
                          {item.on ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </button>
                      )}
                      {item.swatch && <span aria-hidden="true" className="inline-block h-0.5 w-3 shrink-0 rounded" style={{ background: item.swatch }} data-testid={`chart-swatch-${item.key}`} />}
                      <span
                        className={`min-w-0 flex-1 truncate ${item.on ? "text-foreground" : item.locked ? "text-muted-foreground opacity-60" : "text-muted-foreground line-through opacity-60"}`}
                        data-testid={`chart-overlay-name-${item.key}`}
                      >
                        {item.name}
                      </span>
                      {item.settings && (
                        <button
                          type="button"
                          aria-expanded={item.settingsOpen}
                          aria-label={`${item.name}: ${item.settingsLabel}`}
                          title={item.settingsLabel}
                          onClick={item.settings}
                          data-testid={item.key === "stoch" ? "chart-stoch-settings" : `chart-settings-${item.key}`}
                          className="p-1 rounded text-muted-foreground hover:text-foreground"
                        >
                          <Settings2 className="h-4 w-4" />
                        </button>
                      )}
                      {note && (
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-label={`${item.name}: ${t.chart.info}`}
                          title={t.chart.info}
                          onClick={() => setInfoOpen(open ? null : item.key)}
                          data-testid={`chart-info-${item.key}`}
                          className={`p-1 rounded hover:text-foreground ${open ? "text-primary" : "text-muted-foreground"}`}
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    {open && note && (
                      <p className="pb-1 pl-7 text-[11px] leading-relaxed text-muted-foreground" data-testid={`chart-info-text-${item.key}`}>{note}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      {indicatorsLocked && <p className="text-[11px] text-muted-foreground" data-testid="chart-sheet-locked-note">{maOnly ? t.chart.maLockedNote : t.chart.lockedNote}</p>}
    </div>
  );


  // #117: the stochastic's three lengths, and back to TradingView's
  const stochForm = (
    <div className="flex flex-wrap items-end gap-2 rounded border border-border p-2 text-[11px]" data-testid="chart-stoch-form">
      {([
        ["kLength", t.chart.stoch.kLength],
        ["kSmoothing", t.chart.stoch.kSmoothing],
        ["dSmoothing", t.chart.stoch.dSmoothing],
      ] as Array<[keyof StochParams, string]>).map(([key, label]) => (
        <label key={key} className="flex flex-col gap-0.5 text-muted-foreground">
          {label}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={STOCH_MAX}
            step={1}
            value={prefs.stochParams[key]}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v) && v >= 1) setChartPrefs({ stochParams: { ...prefs.stochParams, [key]: v } });
            }}
            data-testid={`chart-stoch-${key}`}
            className="w-16 rounded border border-border bg-background px-1 py-0.5 font-mono text-foreground"
          />
        </label>
      ))}
      <button
        type="button"
        onClick={() => setChartPrefs({ stochParams: STOCH_DEFAULTS })}
        data-testid="chart-stoch-reset"
        className="px-1.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground"
      >
        {t.chart.stoch.reset}
      </button>
      <p className="w-full text-muted-foreground">{t.chart.stoch.note}</p>
    </div>
  );
  // #200: the three moving averages — for each, a number from the buttons
  // (the common ones) or typed (1 to MA_MAX), and EMA or SMA; and back to
  // EMA 50, 200 and 20
  const chip = (on: boolean) =>
    `min-w-[2rem] px-1.5 py-0.5 rounded border font-mono ${on ? "border-primary/60 bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`;
  const maForm = (
    <div ref={maFormRef} className="space-y-2 rounded border border-border p-2 text-[11px]" data-testid="chart-ma-form">
      <p className="font-semibold text-foreground">{t.chart.ma.settings}</p>
      {MA_SLOTS.map((s, i) => {
        const line = maLines[i];
        const n = i + 1;
        const set = (patch: Partial<MaLine>) => setChartPrefs({ maLines: maLines.map((l, k) => (k === i ? { ...l, ...patch } : l)) });
        const draft = maDraft[i];
        const valid = (raw: string) => raw.trim() !== "" && Number.isInteger(Number(raw)) && Number(raw) >= 1 && Number(raw) <= MA_MAX;
        const dropDraft = () =>
          setMaDraft((d) => {
            const r = { ...d };
            delete r[i];
            return r;
          });
        return (
          <div key={s.key} className="space-y-1 border-t border-border pt-1.5 first-of-type:border-t-0" data-testid={`chart-ma-row-${n}`}>
            <div className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-0.5 w-3 shrink-0 rounded" style={{ background: s.color }} />
              <span className="font-semibold text-foreground">{t.chart.ma.line(n)}</span>
              <span className="font-mono text-foreground" data-testid={`chart-ma-${n}-label`}>{maLabel(line)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`${t.chart.ma.line(n)}: ${t.chart.ma.presets}`}>
              {MA_PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={line.period === p}
                  onClick={() => {
                    dropDraft();
                    set({ period: p });
                  }}
                  data-testid={`chart-ma-${n}-preset-${p}`}
                  className={chip(line.period === p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-0.5 text-muted-foreground">
                {t.chart.ma.period}
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MA_MAX}
                  step={1}
                  value={draft ?? String(line.period)}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setMaDraft((d) => ({ ...d, [i]: raw }));
                    if (valid(raw)) set({ period: Number(raw) });
                  }}
                  onBlur={dropDraft}
                  aria-invalid={draft !== undefined && !valid(draft)}
                  aria-label={`${t.chart.ma.line(n)}: ${t.chart.ma.period}`}
                  data-testid={`chart-ma-${n}-period`}
                  className={`w-16 rounded border bg-background px-1 py-0.5 font-mono text-foreground ${draft !== undefined && !valid(draft) ? "border-destructive" : "border-border"}`}
                />
              </label>
              <div className="flex gap-1" role="group" aria-label={`${t.chart.ma.line(n)}: ${t.chart.ma.type}`}>
                {MA_TYPES.map((ty) => (
                  <button key={ty} type="button" aria-pressed={line.type === ty} onClick={() => set({ type: ty })} data-testid={`chart-ma-${n}-type-${ty}`} className={chip(line.type === ty)}>
                    {t.chart.ma.typeNames[ty]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        );
      })}
      <p className="text-muted-foreground">{t.chart.ma.range(MA_MAX)}</p>
      <button
        type="button"
        onClick={() => {
          setMaDraft({});
          setChartPrefs({ maLines: [...MA_DEFAULTS] });
        }}
        data-testid="chart-ma-reset"
        className="px-1.5 py-0.5 rounded border border-border text-muted-foreground hover:text-foreground"
      >
        {t.chart.ma.reset}
      </button>
    </div>
  );
  const switchBtn = (on: boolean) =>
    `px-3 py-1.5 rounded-lg border text-sm ${on ? "border-primary/60 bg-primary/10 text-primary" : "border-border text-muted-foreground"}`;

  // #118: full screen as TradingView's app lays it out — the pair, its
  // price and move at the top, the chart and its strips filling the rest,
  // and the pair, timeframe and settings behind buttons at the bottom that
  // open sheets. The card's legends and switches stay in the card.
  const last = n > 0 ? candles[n - 1] : null;
  const prev = n > 1 ? candles[n - 2] : null;
  const move = last && prev ? last.close - prev.close : null;
  const moveColor = move === null || move === 0 ? "hsl(var(--foreground))" : move > 0 ? "hsl(var(--success))" : "hsl(var(--destructive))";
  const signed = (v: number, d: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(d)}`;
  const sheetTitle = sheet === "symbol" ? fullscreenMenus?.symbol.title : sheet === "interval" ? fullscreenMenus?.interval.title : t.chart.settingsTitle;
  const closeSheet = () => setSheet(null);
  const sheetBody = sheet === "symbol"
    ? fullscreenMenus?.symbol.render(closeSheet)
    : sheet === "interval"
      ? fullscreenMenus?.interval.render(closeSheet)
      : sheet === "settings"
        ? (
          <div className="space-y-4" data-testid="chart-settings">
            <section className="space-y-2">
              {indicatorList({ toggle: "chart-sheet", lock: "chart-sheet-lock" })}
              {!indicatorsLocked && !maOnly && stochForm}
              {!indicatorsLocked && maForm}
            </section>
            <section className="space-y-2">
              <h4 className="text-xs text-muted-foreground">{t.chart.background}</h4>
              <div className="flex gap-2">
                <button type="button" aria-pressed={prefs.theme === "dark"} onClick={() => setChartPrefs({ theme: "dark" })} data-testid="chart-sheet-theme-dark" className={switchBtn(prefs.theme === "dark")}>
                  {t.chart.themeNames.dark}
                </button>
                <button type="button" aria-pressed={prefs.theme === "light"} onClick={() => setChartPrefs({ theme: "light" })} data-testid="chart-sheet-theme-light" className={switchBtn(prefs.theme === "light")}>
                  {t.chart.themeNames.light}
                </button>
              </div>
            </section>
            {interactive && (
              <section className="space-y-2">
                <h4 className="text-xs text-muted-foreground">{t.chart.zoomTitle}</h4>
                <button type="button" onClick={() => { setView(null); closeSheet(); }} disabled={!zoomed} data-testid="chart-sheet-zoom-reset" className={`${switchBtn(false)} disabled:opacity-40`}>
                  {t.chart.zoomReset}
                </button>
                <p className="text-[11px] text-muted-foreground" data-testid="chart-zoom-hint">{t.chart.zoomHint}</p>
                <p className="text-[11px] text-muted-foreground" data-testid="chart-gesture-hint">{t.chart.gestureHint(landscapeFullscreen)}</p>
              </section>
            )}
          </div>
        )
        : null;

  // #160: the drawing tools' button (the card's top right, full screen's
  // bottom bar), their bar, and what it says to do next
  const dw = t.chart.draw;
  const drawHint = prefs.drawing.hidden
    ? dw.hintHidden
    : tool && stored.length >= MAX_DRAWINGS_PER_PAIR
      ? dw.hintFull(MAX_DRAWINGS_PER_PAIR)
      : tool
      ? dw.hintTool(dw.tools[tool], TAPS_OF[tool] - (draft?.fixed.length ?? 0), TAPS_OF[tool])
      : selectedId
        ? dw.hintSelected
        : dw.hintStart;
  const closeDrawing = () => {
    setDrawOpen(false);
    setTool(null);
    setDraft(null);
  };
  const drawToggle = draw ? (
    <button
      type="button"
      aria-pressed={drawOpen}
      aria-label={dw.open}
      title={dw.open}
      onClick={() => (drawOpen ? closeDrawing() : setDrawOpen(true))}
      data-testid="chart-draw-open"
      className={`${iconBtn} ${drawOpen ? "text-primary" : ""}`}
    >
      <Pencil className="h-4 w-4" />
    </button>
  ) : null;
  const drawBar = draw && drawOpen ? (
    <DrawingBar
      tool={tool}
      onTool={(k) => {
        setTool(k);
        setDraft(null);
        setSelectedId(null);
        setEditingText(false);
        if (k && prefs.drawing.hidden) setDrawPrefs({ hidden: false });
      }}
      magnet={prefs.drawing.magnet}
      onMagnet={() => setDrawPrefs({ magnet: prefs.drawing.magnet === "off" ? "weak" : prefs.drawing.magnet === "weak" ? "strong" : "off" })}
      keep={prefs.drawing.keep}
      onKeep={() => setDrawPrefs({ keep: !prefs.drawing.keep })}
      hidden={prefs.drawing.hidden}
      onHidden={() => {
        setDrawPrefs({ hidden: !prefs.drawing.hidden });
        setSelectedId(null);
        setEditingText(false);
      }}
      canUndo={history.current.undo.length > 0}
      canRedo={history.current.redo.length > 0}
      onUndo={() => stepHistory("undo")}
      onRedo={() => stepHistory("redo")}
      count={stored.length}
      onClear={() => {
        commitDrawings([]);
        setSelectedId(null);
        setEditingText(false);
      }}
      onClose={closeDrawing}
      hint={drawHint}
      dropUp={full}
    />
  ) : null;

  const fullscreenLayer = (body: ReactNode) => (
    <>
      <div className="glass rounded-xl border border-border p-3 flex items-center justify-between gap-2" data-testid="chart-fullscreen-placeholder">
        <span className="text-xs text-muted-foreground">{t.chart.fullscreenOn}</span>
        <button
          type="button"
          onClick={() => setFull(false)}
          className="px-2 py-0.5 rounded border border-border text-[11px] text-foreground"
        >
          {t.chart.exitFullscreen}
        </button>
      </div>
      {createPortal(
        <div
          ref={overlayRef}
          role="dialog"
          aria-modal="true"
          aria-label={heading ?? t.chart.title}
          data-testid="chart-fullscreen-overlay"
          data-theme={prefs.theme}
          className={`fixed inset-0 z-[100] flex flex-col bg-background text-foreground ${themeClass}`}
          style={{
            paddingTop: "max(0.25rem, env(safe-area-inset-top))",
            paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))",
            paddingLeft: "env(safe-area-inset-left)",
            paddingRight: "env(safe-area-inset-right)",
          }}
        >
          {/* one row where the screen is wide (a phone on its side), wrapping
              where it is not */}
          <div className="flex flex-wrap items-baseline gap-x-3 px-3 pt-1 pb-1" data-testid="chart-fullscreen-header">
            <span className="text-base font-semibold truncate">{heading ?? t.chart.title}</span>
            {zoomed && (
              <span className="text-[11px] text-muted-foreground font-mono" data-testid="chart-zoom-count">{t.chart.zoomShown(count, n)}</span>
            )}
            <div className="font-mono min-h-[1.5rem] basis-full [@media(min-width:640px)]:basis-auto" data-testid="chart-fullscreen-price">
              {/* (docs §8.172: with the 25-day method drawn, a line as high as
                  the price's, and five figures in one of them on the narrowest
                  phone: a header of another height makes the drawing higher or
                  lower, and a mere tap would then put the method's marks elsewhere) */}
              {hovered ? (
                <span className={`text-xs text-muted-foreground${dev ? " leading-7 tracking-tight" : ""}`}>
                  {t.chart.ohlc(hovered.open.toFixed(decimals), hovered.high.toFixed(decimals), hovered.low.toFixed(decimals), hovered.close.toFixed(decimals))}
                </span>
              ) : last ? (
                <span className="flex items-baseline gap-2" style={{ color: moveColor }}>
                  <span className="text-lg font-semibold">{last.close.toFixed(decimals)}</span>
                  {move !== null && prev && (
                    <span className="text-xs">
                      {signed(move, decimals)} ({signed((move / prev.close) * 100, 2)}%)
                    </span>
                  )}
                  {move !== null && <span className="text-[10px] text-muted-foreground">{t.chart.vsPrevBar}</span>}
                </span>
              ) : null}
            </div>
            {fullscreenStatus && <div className="text-[11px] space-y-0.5" data-testid="chart-fullscreen-status">{fullscreenStatus}</div>}
          </div>
          {/* scrolls only if something is taller than the screen */}
          <div ref={setBoxEl} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            {body}
          </div>
          {drawBar && <div className="px-2 pb-1">{drawBar}</div>}
          <div className="flex items-center gap-1 border-t border-border px-2 pt-1" data-testid="chart-fullscreen-toolbar">
            {fullscreenMenus && (
              <>
                <button
                  type="button"
                  onClick={() => setSheet("symbol")}
                  data-testid="chart-sheet-symbol-open"
                  className="flex items-center gap-0.5 px-2 py-1.5 rounded-lg text-base font-semibold hover:bg-muted/40"
                >
                  {fullscreenMenus.symbol.label}
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                <button
                  type="button"
                  onClick={() => setSheet("interval")}
                  data-testid="chart-sheet-interval-open"
                  className="flex items-center gap-0.5 px-2 py-1.5 rounded-lg text-base font-semibold hover:bg-muted/40"
                >
                  {fullscreenMenus.interval.label}
                  <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </>
            )}
            <div className="ml-auto flex items-center gap-0.5">
              {drawToggle}
              {zoomButtons}
              <button
                type="button"
                onClick={() => setSheet("settings")}
                aria-label={t.chart.settingsTitle}
                title={t.chart.settingsTitle}
                data-testid="chart-sheet-settings-open"
                className={iconBtn}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
              {themeToggle}
              <button
                type="button"
                onClick={() => setFull(false)}
                aria-label={t.chart.exitFullscreen}
                title={t.chart.exitFullscreen}
                data-testid="chart-fullscreen-close"
                className="ml-1 p-1.5 rounded-lg border border-border text-foreground hover:bg-muted/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          {sheet && sheetBody && (
            <div className="absolute inset-0 z-10 flex flex-col justify-end" data-testid="chart-sheet">
              <button
                type="button"
                aria-label={t.chart.closeSheet}
                onClick={closeSheet}
                data-testid="chart-sheet-backdrop"
                className="absolute inset-0 bg-black/40"
              />
              <div
                role="dialog"
                aria-label={sheetTitle}
                data-testid={`chart-sheet-${sheet}`}
                className="relative max-h-[80%] overflow-y-auto rounded-t-2xl border-t border-border bg-background px-4 pt-2 shadow-xl"
                style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
              >
                <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/30" />
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-lg font-semibold">{sheetTitle}</h3>
                  <button
                    type="button"
                    onClick={closeSheet}
                    aria-label={t.chart.closeSheet}
                    data-testid="chart-sheet-close"
                    className="p-1.5 rounded-full bg-muted text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {sheetBody}
              </div>
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );

  if (!geometry || candles.length === 0) {
    if (!full || typeof document === "undefined") return null;
    return fullscreenLayer(
      <p className="px-3 text-sm text-muted-foreground" data-testid="chart-fullscreen-empty">{emptyText ?? ""}</p>,
    );
  }

  const { y, x, slot, bodyW, plotW, barsW } = geometry;
  // #385: a Pine label — a bubble over its point (label_down), under it
  // (label_up) or to its right (label_left), pointing at it
  const amdLabel = (lb: AmdLabel, k: number) => {
    if (!amd) return null;
    const px = x(lb.x - amd.off);
    const py = y(lb.y);
    const fsz = labelSize;
    const w = [...lb.text].length * fsz * 0.62 + 8;
    const h = fsz + 6;
    const tip = 4;
    // drawn while any of it is over the plot (a bubble to the right of a bar
    // off the left edge can still reach in)
    const [l0, l1] = lb.style === "label_left" ? [px, px + tip + w] : [px - w / 2, px + w / 2];
    if (l1 < PAD_LEFT || l0 > W - PAD_RIGHT) return null;
    const box = lb.style === "label_down"
      ? { rx: px - w / 2, ry: py - tip - h, d: `M${px - tip},${py - tip} L${px},${py} L${px + tip},${py - tip} Z` }
      : lb.style === "label_up"
        ? { rx: px - w / 2, ry: py + tip, d: `M${px - tip},${py + tip} L${px},${py} L${px + tip},${py + tip} Z` }
        : { rx: px + tip, ry: py - h / 2, d: `M${px + tip},${py - tip} L${px},${py} L${px + tip},${py + tip} Z` };
    const fill = pineCss(lb.color);
    return (
      <g key={`at-${k}`} data-testid="chart-amdpo3-label" data-text={lb.text} data-bar={lb.x - amd.off}>
        {lb.tooltip && <title>{lb.tooltip}</title>}
        <path d={box.d} fill={fill} />
        <rect x={box.rx} y={box.ry} width={w} height={h} rx="2" fill={fill} />
        <text x={box.rx + w / 2} y={box.ry + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill={pineCss(lb.textColor)}>
          {lb.text}
        </text>
      </g>
    );
  };
  const inDomain = (v: number | null): v is number =>
    v !== null && Number.isFinite(v) && v >= geometry.min && v <= geometry.max;
  // #116: the flags on screen
  const shown = flags.filter((f) => onScreen(f.idx));

  // #104: where each signal's label goes, and which of them get a TP/SL box.
  // Boxes are handed out newest first, up to LEVEL_BOXES, and a box that
  // would sit on one already placed is not drawn — two signals a few bars
  // apart used to print their levels on top of each other. A flag without a
  // box still names its levels on hover.
  // #118: a quarter larger in full screen, with the rest of the print
  const fs = full ? 1.25 : 1;
  const labelH = (narrow ? 12 : 13) * fs;
  const labelW = (narrow ? 32 : 38) * fs;
  const boxW = (narrow ? 66 : 78) * fs;
  const boxH = (narrow ? 20 : 22) * fs;
  const plotTop = PAD_TOP + 1;
  const plotBottom = H - PAD_BOTTOM - 1;
  const gaLabelW = (narrow ? 44 : 54) * fs;
  // #145: Q-Trend's labels and the 3✓ badges (the badge a row beyond the
  // label), placed in bar order clear of one another and of the plot's edges
  const qtFsz = (narrow ? 7.5 : 8.5) * fs;
  const qtLabels = [
    ...(qt && ov.qTrend
      ? qt.signals.filter((sg) => onScreen(sg.i)).map((sg) => ({ key: `qt-${sg.i}`, i: sg.i, buy: sg.side === "BUY", text: sg.strong ? "STRONG" : sg.side, badge: false }))
      : []),
    ...(triple ? triple.filter((sg) => onScreen(sg.i)).map((sg) => ({ key: `tc-${sg.i}`, i: sg.i, buy: sg.side === "BUY", text: `3✓ ${sg.side}`, badge: true })) : []),
    // #151: ULTRA's Buy ☆ / Sell ☆, laid out with them
    ...(ul ? ul.trades.filter((tr) => onScreen(tr.i)).map((tr) => ({ key: `ul-${tr.i}`, i: tr.i, buy: tr.side === "BUY", text: tr.side === "BUY" ? "Buy ☆" : "Sell ☆", badge: false })) : []),
  ]
    .sort((a, b) => a.i - b.i || Number(a.badge) - Number(b.badge))
    .map((it) => ({
      key: it.key,
      x: x(it.i),
      highY: y(candles[it.i].high),
      lowY: y(candles[it.i].low),
      w: it.text.length * qtFsz * 0.62 + (it.badge ? 8 : 6),
      h: qtFsz + (it.badge ? 6 : 5),
      off: it.badge ? 6 + qtFsz + 12 : 6,
      buy: it.buy,
    }));
  const qtSpots = placeEdgeLabels(qtLabels, plotTop, plotBottom);
  const qtPlaced = new Map(qtLabels.map((l) => [l.key, { ...qtSpots.get(l.key)!, w: l.w, h: l.h }]));
  // #395: the sharp rises and falls on screen: a triangle a little past the
  // bar's high (low), and beyond it its words ("急騰 3.4倍"; "（途中）" on the
  // forming bar), kept inside the bars' part of the plot. The guide's and the
  // bands' labels avoid them (below)
  const spikeFsz = (narrow ? 7 : 8) * fs;
  const spikeW = (text: string, size = spikeFsz) =>
    [...text].reduce((a, ch) => {
      const c = ch.codePointAt(0) ?? 0;
      return a + ((c >= 0x3000 && c <= 0x9fff) || (c >= 0xff00 && c <= 0xffef) ? 1 : c === 0x20 ? 0.32 : 0.66);
    }, 0) * size;
  const spikeLabels = (spikes ?? []).filter((m) => onScreen(m.i)).flatMap((m) => {
    const c = candles[m.i];
    const forming = formingLast && m.i === n - 1;
    return [true, false].filter((up) => (up ? m.isUp : m.isDown)).map((up) => {
      const cx = x(m.i);
      const tri = 5 * fs;
      const tip = up ? Math.max(plotTop + tri, y(c.high) - 3 * fs) : Math.min(plotBottom - tri, y(c.low) + 3 * fs);
      const text = t.chart.spikeLabel(up, (up ? m.upX : m.downX).toFixed(1), forming);
      const w = spikeW(text);
      const ty = up ? Math.max(plotTop + spikeFsz, tip - tri - 2 * fs) : Math.min(plotBottom - 2 * fs, tip + tri + 2 * fs + spikeFsz * 0.8);
      const tx = Math.max(PAD_LEFT + 2 * fs, Math.min(PAD_LEFT + barsW - w - 2 * fs, cx - w / 2));
      return {
        key: `${m.i}-${up ? "u" : "d"}`,
        up,
        cx,
        tip,
        tri,
        text,
        tx,
        ty,
        w,
        color: up ? SPIKE_UP : SPIKE_DOWN,
        title: t.chart.spikeTitle(
          up,
          c.open.toFixed(decimals),
          (up ? c.high : c.low).toFixed(decimals),
          // as the email says them: pips, dollars on gold
          formatDistance(pair, up ? m.up : m.down, { digits: 1 }),
          formatDistance(pair, m.r, { digits: 1 }),
          (up ? m.upX : m.downX).toFixed(1),
          forming,
        ),
      };
    });
  });
  // #151: ULTRA's newest signal's box: while it is open, on to the plot's
  // right edge with its prices there (pushed apart where they would
  // overlap); once ended, to the bar it ended on, without them
  // #156: Q-Trend's newest signal the same way (its lines dotted, no bands)
  const tradeBox = <T extends { i: number; end: number | null; entry: number; sl: number; tps: [number, number, number] }>(tr: T | null, dash: string) => {
    if (!tr) return null;
    const open = tr.end === null;
    const plotRight = W - PAD_RIGHT - 1;
    if (tr.i >= to || (!open && (tr.end as number) < from)) return null;
    const x0 = Math.max(x(tr.i), PAD_LEFT);
    const x1 = open ? plotRight : Math.min(Math.max(x(tr.end as number), x(tr.i + 1)), plotRight);
    if (x1 <= x0) return null;
    return { tr, open, x0, x1, levels: planLevels(tr, dash) };
  };
  const ulBase = tradeBox(ul && ul.trades.length > 0 ? ul.trades[ul.trades.length - 1] : null, "3 2");
  const qtBase = tradeBox(qtTrade, "1 2");
  const tagH = ulTagFsz + 5;
  // each tag at its price, or — its price off the chart — at the edge it is
  // beyond, with an arrow that way; then pushed apart, and back inside from
  // the bottom. 2026-09-29: moved as one block, a sell whose stop was above
  // the chart and targets below (a quiet 5-minute EUR/GBP) showed its SL
  // alone; the Entry and TPs were pushed off the bottom. #156: ULTRA's and
  // Q-Trend's open trades in one column, so neither covers the other.
  const planTags = (() => {
    const lo = plotTop + tagH / 2;
    const hi = plotBottom - tagH / 2;
    const tags = [...(ulBase?.open ? ulLevels : []), ...(qtBase?.open ? qtLevels : [])]
      .map((l) => {
        const at = y(l.v);
        const off = at < plotTop ? " ↑" : at > plotBottom ? " ↓" : "";
        return { ...l, label: l.label + off, at, cy: Math.min(Math.max(at, lo), hi) };
      })
      .sort((a, b) => a.at - b.at);
    for (let k = 1; k < tags.length; k++) tags[k].cy = Math.max(tags[k].cy, tags[k - 1].cy + tagH + 1);
    for (let k = tags.length - 1; k >= 0; k--) tags[k].cy = Math.min(tags[k].cy, k === tags.length - 1 ? hi : tags[k + 1].cy - tagH - 1);
    return tags;
  })();
  const bandOf = (a: number, b: number) => ({ y: Math.min(y(a), y(b)), height: Math.abs(y(a) - y(b)) });
  const ulBox = ulBase ? { ...ulBase, fsz: ulTagFsz, tagH, tags: planTags.filter((g) => g.owner === "ul"), band: bandOf } : null;
  const qtBox = qtBase ? { ...qtBase, fsz: ulTagFsz, tagH, tags: planTags.filter((g) => g.owner === "qt") } : null;
  // #115: each label is kept inside the plot sideways as well (one on the
  // first or last bars was cut in half), and one that would land on a label
  // already placed is moved a row away from the price, or toward it when
  // the plot's edge is in the way — two signals near a high both pushed to
  // the top edge used to print one label over the other
  const flagLayout: Array<{ top: number; left: number; w: number }> = [];
  for (const f of shown) {
    const c = candles[f.idx];
    const buy = f.side === "BUY";
    const w = f.ga && gaStyle !== "filled" ? gaLabelW : labelW;
    const left = Math.min(Math.max(x(f.idx) - w / 2, PAD_LEFT), W - PAD_RIGHT - w);
    const away = 5 + f.row * (labelH + 2);
    const rawTop = buy ? y(c.low) + away + 4 : y(c.high) - away - 4 - labelH;
    const clampTop = (v: number) => Math.min(Math.max(v, plotTop), plotBottom - labelH);
    const free = (top: number) =>
      !flagLayout.some((o) => left < o.left + o.w + 1 && o.left < left + w + 1 && top < o.top + labelH + 1 && o.top < top + labelH + 1);
    const outward = buy ? 1 : -1;
    const tries = [0, 1, 2, -1, -2, 3, -3].map((k) => clampTop(rawTop + k * outward * (labelH + 2)));
    flagLayout.push({ top: tries.find(free) ?? tries[0], left, w });
  }
  const boxAt = new Map<number, { left: number; top: number }>();
  {
    // #115: the flags' own labels are in the way too — a box pushed against
    // the plot's edge used to cover its own label or a neighbour's
    const placed: Array<{ left: number; top: number; w: number; h: number }> = flagLayout.map((o) => ({ ...o, h: labelH }));
    const gap = 2;
    for (let n = shown.length - 1; n >= 0 && boxAt.size < LEVEL_BOXES; n--) {
      const f = shown[n];
      const first = f.marks[0];
      if (first.target === null || first.stop === null) continue;
      const label = flagLayout[n];
      const clampLeft = (v: number) => Math.min(Math.max(v, PAD_LEFT), W - PAD_RIGHT - boxW);
      const clampTop = (v: number) => Math.min(Math.max(v, plotTop), plotBottom - boxH);
      // beyond the label, away from price; failing that, beside it
      const beside = clampTop(label.top + labelH / 2 - boxH / 2);
      const spots = [
        { left: clampLeft(x(f.idx) - boxW / 2), top: clampTop(f.side === "BUY" ? label.top + labelH + 2 : label.top - 2 - boxH) },
        { left: clampLeft(label.left + label.w + 3), top: beside },
        { left: clampLeft(label.left - 3 - boxW), top: beside },
      ];
      const spot = spots.find(({ left, top }) => !placed.some((b) =>
        left < b.left + b.w + gap && b.left < left + boxW + gap && top < b.top + b.h + gap && b.top < top + boxH + gap));
      if (!spot) continue;
      placed.push({ ...spot, w: boxW, h: boxH });
      boxAt.set(n, spot);
    }
  }

  // #394: the owner's ① ② ④ and #393's band labels, over the candles. ①
  // solid and ② dashed from their first point to the bars' right edge (not
  // over the price tags' column), a ring on each point they run through and
  // on the close that broke them ("①を上抜け"), and ④ at the end of the move
  // with the line the other way once a higher low (lower high) holds it.
  // Every label sits inside the bars' part of the plot (a number inward
  // from its line's first point) and covers no other label, box or price
  // tag on the chart and no ring: each goes to the free place nearest its
  // own (a row or a few away from its point, the other side of it, or a
  // little along the row), ④'s price and its note as one block. With no
  // free place near its point, it may cover the other overlays' labels and
  // boxes (never the guide's own, a ring or a price tag); with none even
  // so, it is left out, its mark still drawn
  // docs §8.172: laid out before the 25-day method's marks, which keep clear of
  // all of it (`boxes`), so none of these words moves for them
  const guideLayer = guide || (srBands && srBands.length > 0) || dev ? (() => {
    const fsz = (narrow ? 7.5 : 8.5) * fs;
    const halo = { stroke: "hsl(var(--background))", strokeWidth: 2.5 * fs, strokeLinejoin: "round" as const, paintOrder: "stroke" as const };
    // soft: another overlay's label or box, covered only when nothing nearer is free
    // (under: one the 25-day method's names would be drawn over)
    type Box = { x0: number; x1: number; y0: number; y1: number; soft?: boolean; under?: boolean };
    // the room taken: the other overlays' labels and boxes, the price tags,
    // then the guide's rings and each label as it is placed (a text from its
    // top to just under its last baseline)
    const taken: Box[] = [];
    const gap = 5 * fs;
    const xMin = PAD_LEFT + 2 * fs;
    const xMax = PAD_LEFT + barsW - 2 * fs;
    const yMin = PAD_TOP + 2 * fs;
    const yMax = H - PAD_BOTTOM - 2 * fs;
    // a circled number about 1.5em (Inter's, at a small size), a full-width glyph
    // (CJK, full-width forms) 1em, a space 0.32em, the rest 0.66em: never less
    // than drawn (measured in Chromium with Inter, IPA Gothic and DejaVu Sans)
    const textW = (text: string, size: number) =>
      [...text].reduce((s, ch) => {
        const c = ch.codePointAt(0) ?? 0;
        return s + (c >= 0x2460 && c <= 0x24ff ? 1.5 : (c >= 0x3000 && c <= 0x9fff) || (c >= 0xff00 && c <= 0xffef) ? 1 : c === 0x20 ? 0.32 : 0.66);
      }, 0) * size;
    // the other overlays drawn on the plot (their own layouts, as they are drawn)
    for (const l of qtLabels) {
      const sp = qtPlaced.get(l.key);
      if (!sp) continue;
      taken.push({ x0: l.x - l.w / 2, x1: l.x + l.w / 2, y0: sp.top - 3, y1: sp.top + l.h + 3, soft: true, under: true });
      // and its pointer to the candle
      const [a, b] = sp.under ? [l.lowY + 2, sp.top] : [sp.top + l.h, l.highY - 2];
      if (b > a) taken.push({ x0: l.x - 3, x1: l.x + 3, y0: a, y1: b, soft: true, under: true });
    }
    for (const box of [ulBox, qtBox])
      for (const g of box?.tags ?? []) taken.push({ x0: box!.x1 - ulTagW(g.label), x1: box!.x1, y0: g.cy - tagH / 2, y1: g.cy + tagH / 2 });
    if (ul) {
      const hf = (narrow ? 6.5 : 7.5) * fs;
      for (const tr of ul.trades) {
        tr.tpAt.forEach((at, k) => {
          if (at === null || !onScreen(at)) return;
          const w = `★TP${k + 1}`.length * hf * 0.62 + 5;
          const hh = hf + 4;
          const cy = Math.min(Math.max(y(tr.tps[k]), plotTop + hh / 2), plotBottom - hh / 2);
          taken.push({ x0: x(at) - w / 2, x1: x(at) + w / 2, y0: cy - hh / 2, y1: cy + hh / 2, soft: true, under: true });
        });
        if (tr.result === "SL" && tr.slAt !== null && onScreen(tr.slAt)) {
          const r = 3 * fs;
          const cy = Math.min(Math.max(y(tr.sl), plotTop + r), plotBottom - r);
          taken.push({ x0: x(tr.slAt) - r, x1: x(tr.slAt) + r, y0: cy - r, y1: cy + r, soft: true, under: true });
        }
      }
    }
    shown.forEach((f, n) => {
      const o = flagLayout[n];
      taken.push({ x0: o.left, x1: o.left + o.w, y0: o.top, y1: o.top + labelH, soft: true });
      const b = boxAt.get(n);
      if (b) taken.push({ x0: b.left, x1: b.left + boxW, y0: b.top, y1: b.top + boxH, soft: true });
    });
    if (autoLines)
      for (const k of ["up", "down"] as const) {
        const l = autoLines[k];
        if (!l || l.brokenAt === null || !onScreen(l.brokenAt)) continue;
        const tf = (narrow ? 7 : 8) * fs;
        const w = textW(t.chart.trendBreak[k], tf);
        const yb = y(lineAt(l, l.brokenAt)) + (k === "up" ? tf + 4 : -4);
        taken.push({ x0: x(l.brokenAt) - w / 2, x1: x(l.brokenAt) + w / 2, y0: yb - tf * 0.8, y1: yb + tf * 0.25, soft: true });
      }
    if (zs)
      for (const r of zs.retests) {
        const i = r.i - zs.off;
        if (!onScreen(i)) continue;
        const sz = (narrow ? 3.5 : 4) * fs;
        const cy = r.up ? y(candles[i].low) + sz + 3 : y(candles[i].high) - sz - 3;
        taken.push({ x0: x(i) - sz, x1: x(i) + sz, y0: cy - sz, y1: cy + sz, soft: true, under: true });
      }
    // #395: the sharp rises' and falls' words and triangles
    for (const sp of spikeLabels) {
      taken.push({ x0: sp.tx, x1: sp.tx + sp.w, y0: sp.ty - spikeFsz * 0.8, y1: sp.ty + spikeFsz * 0.25, soft: true });
      const [t0, t1] = sp.up ? [sp.tip - sp.tri, sp.tip] : [sp.tip, sp.tip + sp.tri];
      taken.push({ x0: sp.cx - sp.tri, x1: sp.cx + sp.tri, y0: t0, y1: t1, soft: true });
    }
    if (amd)
      for (const lb of amd.labels) {
        const px = x(lb.x - amd.off);
        const py = y(lb.y);
        const w = [...lb.text].length * labelSize * 0.62 + 8;
        const h = labelSize + 6;
        const rx = lb.style === "label_left" ? px + 4 : px - w / 2;
        const ry = lb.style === "label_down" ? py - 4 - h : lb.style === "label_up" ? py + 4 : py - h / 2;
        taken.push({ x0: rx, x1: rx + w, y0: ry, y1: ry + h, soft: true, under: true });
      }
    // place a label of one line or more (each a row under the one before),
    // its first baseline wanted at ly (at flip on the other side of its point)
    // and its start (or end) at lx; `away` the way (+1 down, −1 up) from the
    // point. Tried: its own row and up to three rows farther, then the other
    // side and up to two rows farther, each at its own x or just past what is
    // in the way, along the row by up to `reach`; the nearest free place is
    // taken (a row costs as much as about 16 px along one); failing that, the
    // nearest place clear of all but the other overlays' labels and boxes.
    // Null when none is
    const place = (texts: string[], lx: number, ly: number, flip: number, anchor: "start" | "end", away: 1 | -1, size = fsz) => {
      const w = Math.max(...texts.map((s) => textW(s, size)));
      if (w > xMax - xMin) return null;
      const row = size + 2 * fs;
      const down = (texts.length - 1) * row;
      const boxOf = (x0: number, yb: number): Box => ({ x0, x1: x0 + w, y0: yb - size * 0.8, y1: yb + down + size * 0.25 });
      const want = anchor === "end" ? lx - w : lx;
      const here = Math.max(xMin, Math.min(xMax - w, want));
      const reach = Math.max(30 * fs, Math.min(w, 60 * fs));
      const rows: Array<[number, number]> = [];
      for (let k = 0; k <= 3; k++) rows.push([ly + away * k * row, k * row * 1.5]);
      for (let k = 0; k <= 2; k++) rows.push([flip - away * k * row, (k + 1.5) * row * 1.5]);
      let best: { x0: number; yb: number; cost: number } | null = null;
      for (const hardOnly of [false, true]) {
        for (const [yb, rowCost] of rows) {
          if (yb - size * 0.8 < yMin || yb + down + size * 0.25 > yMax) continue;
          // what is in this row (the rest cannot be in the way anywhere along it)
          const band = boxOf(here, yb);
          const near = taken.filter((p) => (!hardOnly || !p.soft) && p.y0 < band.y1 + fs && p.y1 + fs > band.y0);
          const xs = [here];
          for (const p of near) xs.push(p.x1 + gap + 0.01, p.x0 - gap - w - 0.01);
          for (const x0 of xs) {
            if (x0 < xMin || x0 + w > xMax || (x0 !== here && Math.abs(x0 - here) > reach)) continue;
            const cost = rowCost + Math.abs(x0 - here);
            if (best && cost >= best.cost) continue;
            if (!near.some((p) => x0 < p.x1 + gap && x0 + w + gap > p.x0)) best = { x0, yb, cost };
          }
        }
        if (best) break;
      }
      if (!best) return null;
      taken.push(boxOf(best.x0, best.yb));
      // drawn from the side it was asked for: the estimate is never narrower than the glyphs drawn
      return { x: anchor === "end" ? best.x0 + w : best.x0, y: best.yb, anchor, row };
    };
    const edge = from + (barsW - slot / 2) / slot;
    const g = guide;
    const down = g ? g.dir === "down" : true;
    const lineColor = down ? GUIDE_DOWN : GUIDE_UP;
    const otherColor = down ? GUIDE_UP : GUIDE_DOWN;
    const ink = "hsl(var(--foreground))";
    const ring = (i: number, price: number, color: string, key: string) => (
      <circle key={key} cx={x(i)} cy={y(price)} r={4 * fs} fill="none" stroke={color} strokeWidth={1.6 * fs} />
    );
    // fromHigh: the line starts at a high (its number goes under it) or at a low (over it)
    // dash: ② dashed, ④'s provisional line dotted (2026-12-02), the others solid
    const lines: Array<{ l: GuideLine; num: string; color: string; dash?: string; fromHigh: boolean; counter: boolean; provisional: boolean; id: string }> = [];
    if (g?.main) lines.push({ l: g.main, num: "①", color: lineColor, fromHigh: down, counter: false, provisional: false, id: "main" });
    if (g?.steep) lines.push({ l: g.steep, num: "②", color: lineColor, dash: "6 4", fromHigh: down, counter: false, provisional: false, id: "steep" });
    if (g?.counter) lines.push({ l: g.counter, num: "④", color: otherColor, fromHigh: !down, counter: true, provisional: false, id: "counter" });
    if (g?.provisional) lines.push({ l: g.provisional, num: "④", color: otherColor, dash: "2 3", fromHigh: !down, counter: true, provisional: true, id: "provisional" });
    // the rings first, so no label lands on one
    const ringAt = (i: number, price: number, r: number) => taken.push({ x0: x(i) - r, x1: x(i) + r, y0: y(price) - r, y1: y(price) + r });
    for (const ln of lines) {
      ringAt(ln.l.a, ln.l.pa, 4 * fs);
      ringAt(ln.l.b, ln.l.pb, 4 * fs);
      if (ln.l.brokenAt !== null) ringAt(ln.l.brokenAt, guideAt(ln.l, ln.l.brokenAt), 6 * fs);
    }
    if (g) ringAt(g.extreme.i, g.extreme.price, 4 * fs);
    // a line's number by its first point, inward (under a high, over a low)
    const numAt = lines.map((ln) => {
      const py = y(ln.l.pa);
      const [under, over] = [py + fsz + 6 * fs, py - 6 * fs];
      return ln.fromHigh
        ? place([ln.num], x(ln.l.a) + 6 * fs, under, over, "start", 1)
        : place([ln.num], x(ln.l.a) + 6 * fs, over, under, "start", -1);
    });
    // a line from a high breaks upward: its text under the ring; from a low, over it
    const brText = lines.map((ln) => t.chart.trendGuideBreak(ln.num, ln.fromHigh, ln.counter, ln.provisional));
    const brAt = lines.map((ln, k) => {
      if (ln.l.brokenAt === null) return null;
      const by = y(guideAt(ln.l, ln.l.brokenAt));
      const [under, over] = [by + fsz + 10 * fs, by - 10 * fs];
      return ln.fromHigh
        ? place([brText[k]], x(ln.l.brokenAt) - 8 * fs, under, over, "end", 1)
        : place([brText[k]], x(ln.l.brokenAt) - 8 * fs, over, under, "end", -1);
    });
    // ④'s price, and under it while the line from ④ waits a note (or, with only
    // the provisional line drawn, that it is dotted until the swing is
    // confirmed): one block, over the low of a down move (under the top of an
    // up move), on the ring's side; without room for both, the price alone
    const exText = g ? t.chart.trendGuideExtreme(down, g.extreme.price.toFixed(decimals)) : "";
    const waitText = g && g.counter === null ? (g.provisional ? t.chart.trendGuideProvisional(down) : t.chart.trendGuideWaiting(down)) : null;
    const exRight = g ? x(g.extreme.i) > PAD_LEFT + barsW / 2 : false;
    const exBlock = (() => {
      if (!g) return null;
      const lx = x(g.extreme.i) + (exRight ? -8 : 8) * fs;
      const py = y(g.extreme.price);
      const anchor = exRight ? "end" : "start";
      for (const texts of waitText ? [[exText, waitText], [exText]] : [[exText]]) {
        const more = (texts.length - 1) * (fsz + 2 * fs);
        const [over, under] = [py - 8 * fs - more, py + fsz + 8 * fs];
        const at = down ? place(texts, lx, over, under, anchor, -1) : place(texts, lx, under, over, anchor, 1);
        if (at) return { ...at, texts };
      }
      return null;
    })();
    const bandAt = (srBands ?? []).map((z) => {
      const first = z.touches[0].i;
      if (first >= to) return null;
      const lo = z.lo.toFixed(decimals);
      const hi = z.hi.toFixed(decimals);
      const text = t.chart.srZoneLabel(lo, hi, z.touches.length);
      const size = fsz * 0.94;
      const [over, under] = [Math.min(y(z.hi), y(z.lo) - 2 * fs) - 3 * fs, Math.max(y(z.lo), y(z.hi) + 2 * fs) + size + 3 * fs];
      const at = place([text], Math.max(PAD_LEFT, x(Math.max(first, from)) - slot / 2) + 3 * fs, over, under, "start", -1, size);
      return at ? { text, ...at } : null;
    });
    return {
      boxes: taken.map((b): LabelBox => ({ left: b.x0, top: b.y0, w: b.x1 - b.x0, h: b.y1 - b.y0, weight: b.under ? 1 : 10 })),
      node: (
        <>
          {bandAt.some((b) => b) && (
            <g data-testid="chart-srzone-labels" clipPath={`url(#${clipId})`}>
              {bandAt.map((b, k) =>
                b ? (
                  <text key={`srl-${k}`} x={b.x} y={b.y} textAnchor={b.anchor} fontSize={fsz * 0.94} fontWeight="700" fill={SR_BLUE} {...halo} data-testid="chart-srzone-label">
                    {b.text}
                  </text>
                ) : null,
              )}
            </g>
          )}
          {g && (
            <g data-testid="chart-trendguide" clipPath={`url(#${clipId})`}>
              {lines.map((ln, k) => (
                <g key={ln.id} data-testid={`chart-trendguide-${ln.id}`}>
                  <title>{t.chart.overlayNames.trendGuide}</title>
                  <line
                    x1={x(ln.l.a)} y1={y(ln.l.pa)} x2={x(edge)} y2={y(guideAt(ln.l, edge))}
                    stroke={ln.color} strokeWidth={1.6 * fs} strokeDasharray={ln.dash} opacity="0.9"
                  />
                  {ring(ln.l.a, ln.l.pa, ln.color, "a")}
                  {ring(ln.l.b, ln.l.pb, ln.color, "b")}
                  {numAt[k] && (
                    <text x={numAt[k]!.x} y={numAt[k]!.y} textAnchor={numAt[k]!.anchor} fontSize={fsz} fontWeight="800" fill={ln.color} {...halo} data-testid={`chart-trendguide-${ln.id}-num`}>
                      {ln.num}
                    </text>
                  )}
                  {ln.l.brokenAt !== null && (
                    <g data-testid={`chart-trendguide-${ln.id}-break`}>
                      <title>{brText[k]}</title>
                      <circle cx={x(ln.l.brokenAt)} cy={y(guideAt(ln.l, ln.l.brokenAt))} r={6 * fs} fill="none" stroke={ink} strokeWidth={1.6 * fs} />
                      {brAt[k] && (
                        <text x={brAt[k]!.x} y={brAt[k]!.y} textAnchor={brAt[k]!.anchor} fontSize={fsz} fontWeight="700" fill={ink} {...halo}>
                          {brText[k]}
                        </text>
                      )}
                    </g>
                  )}
                </g>
              ))}
              <g data-testid="chart-trendguide-extreme">
                <title>{waitText ? `${exText}${waitText}` : exText}</title>
                {ring(g.extreme.i, g.extreme.price, otherColor, "x")}
                {exBlock?.texts.map((s, k) => (
                  <text
                    key={k} x={exBlock.x} y={exBlock.y + k * exBlock.row} textAnchor={exBlock.anchor} fontSize={fsz} fontWeight="700" fill={otherColor} {...halo}
                    data-testid={k === 1 ? "chart-trendguide-waiting" : undefined}
                  >
                    {s}
                  </text>
                ))}
              </g>
            </g>
          )}
        </>
      ),
    };
  })() : null;

  // docs §8.172: the 25-day method's marks — under the candle for a buy signal,
  // over it for the rest — and its lines' names, kept inside the plot. They are
  // placed after every other label, which stay where they are without them
  const devFsz = (narrow ? 7.5 : 8.5) * fs;
  const devTitle = (m: Dev25Mark) => {
    const w = t.chart.dev25.markTitles;
    const [d, close, avg, paid] = [longDay(m.at.day), yen(m.at.close), yenMean(m.at.mean, m.at.close), m.paid === null ? "—" : yen(m.paid)];
    if (m.kind === "buy") return w.buy(d, close, avg, underOf(m.at));
    if (m.kind === "odd") return w.odd(d);
    if (m.kind === "back") return w.back(d, close, paid);
    if (m.kind === "sell") return w.sell(d, close, avg, paid);
    if (m.kind === "kept") return w.kept(longDay(m.day), m.open === null ? "—" : yen(m.open), paid);
    return w.passed(d);
  };
  const { devLabels, devSpots, devNames } = (() => {
    const labels = (dev?.marks ?? []).filter((m) => onScreen(m.i)).map((m) => {
      const text = t.chart.dev25.marks[m.kind];
      const w = spikeW(text, devFsz) + 8 * fs;
      return {
        key: m.key, kind: m.kind, text, title: devTitle(m), cx: x(m.i), w, h: devFsz + 6 * fs, off: 7 * fs,
        buy: m.kind === "buy" || m.kind === "odd" || m.kind === "passed",
        highY: y(candles[m.i].high),
        lowY: y(candles[m.i].low),
      };
    });
    type Anchor = "start" | "end";
    const names: Array<{ key: string; text: string; x: number; y: number; anchor: Anchor }> = [];
    // (each mark's place, and its beak from the candle to its near edge)
    const spots = new Map<string, { left: number; top: number; beak: string }>();
    if (!dev) return { devLabels: labels, devSpots: spots, devNames: names };
    // in their way: the legend (nothing is seen under it), the newest candle on
    // screen, the other overlays' labels and boxes with the guide's and the
    // bands' words, and each GC / DC with its dot (ten times: what is drawn over
    // the method's names, or has prices of its own)
    const newest = Math.min(to, n) - 1;
    const [xMin, xMax] = [PAD_LEFT + 2 * fs, PAD_LEFT + barsW - 2 * fs];
    const boxes: LabelBox[] = [
      ...(legendEl && legendBox ? [{ ...legendBox, weight: 100 }] : []),
      { left: x(newest) - bodyW / 2, top: y(candles[newest].high), w: bodyW, h: y(candles[newest].low) - y(candles[newest].high), weight: 10 },
      ...(guideLayer?.boxes ?? []),
      ...(maCrosses ?? []).filter((c) => onScreen(c.i)).map((c) => {
        const size = (narrow ? 7.5 : 8.5) * fs;
        const top = c.side === "GC" ? y(c.price) - 6 * fs - size * 0.8 : y(c.price) - 3 * fs;
        return { left: x(c.i) - size * 0.75, top, w: size * 1.5, h: size * 0.8 + 9 * fs, weight: 10 };
      }),
    ];
    // (a mark on its own side of its candle: up to four rows out, straight or a
    // little aside, then farther out and beside it. On the other side only where
    // that covers less by a quarter of the mark's size, and with its beak across
    // another's, where each would seem the other's, only by the whole of it.
    // Without a clear place, where it covers least: another mark, whose word
    // would be cut, rather last)
    const beaks: Beak[] = [];
    for (const l of labels) {
      const fits = l.buy ? l.lowY + l.off + l.h <= plotBottom : l.highY - l.off - l.h >= plotTop;
      const own = fits ? l.buy : !l.buy;
      const places = (under: boolean, aside: number[], first: number, rows: number) =>
        aside.flatMap((a) => Array.from({ length: rows }, (_, i) => (first + i) * (l.h + 2)).map((far) => {
          const left = Math.max(PAD_LEFT + 1, Math.min(PAD_LEFT + barsW - l.w - 1, l.cx + (a - 0.5) * l.w));
          const top = Math.min(Math.max(under ? l.lowY + l.off + far : l.highY - l.off - l.h - far, plotTop), plotBottom - l.h);
          const beak: Beak = {
            tip: [l.cx, under ? l.lowY + 2 * fs : l.highY - 2 * fs],
            foot: [Math.max(left + 4 * fs, Math.min(left + l.w - 4 * fs, l.cx)), under ? top : top + l.h],
          };
          const extra = (under === own ? 0 : 0.25) + (beaks.some((b) => beaksCross(b, beak)) ? 1 : 0);
          return { left, top, w: l.w, h: l.h, beak, extra: extra * l.w * l.h };
        }));
      const box = clearest(
        [...places(own, [0, -0.6, 0.6], 0, 4), ...places(own, [0], 4, 5), ...places(own, [-1.1, 1.1], 0, 9), ...places(!own, [0, -0.6, 0.6], 0, 7)],
        boxes,
      );
      const { tip: [cx, tip], foot: [foot, base] } = box.beak;
      const [x0, x1] = [Math.min(cx, foot - 3 * fs), Math.max(cx, foot + 3 * fs)];
      beaks.push(box.beak);
      boxes.push({ ...box, weight: 30 }, { left: x0, top: Math.min(tip, base), w: x1 - x0, h: Math.abs(base - tip) });
      spots.set(l.key, { left: box.left, top: box.top, beak: `${cx},${tip} ${foot - 3 * fs},${base} ${foot + 3 * fs},${base}` });
    }

    // the names, each beside its line or up to two rows farther from it: all of
    // the method's lines have one colour, and a name is read as the nearest
    // one's. First a place clear of the labels where its own is the nearest on
    // the whole of the word too (another that runs along under all of it is
    // nearer to the eye than its own at one corner), then one where none runs as
    // near as its own: the first clear one, else where it covers least — but the
    // mean's and the price paid are left out (the legend has both) where not most
    // of them would be clear: a price with a figure hidden reads as another
    const pieces = (values: ReadonlyArray<number | null>): LabelBox[] => values.flatMap((v, i) => {
      const was = values[i - 1] ?? null;
      return v === null || was === null || i <= from || i > newest || !inDomain(v) || !inDomain(was) ? []
        : [{ left: x(i - 1), top: Math.min(y(was), y(v)), w: x(i) - x(i - 1), h: Math.abs(y(was) - y(v)) }];
    });
    // (sold on the first candle on screen, or bought and since sold on the
    // last one: nothing of its line is there)
    const paid = dev.paid.filter((p) => p.from < to && inDomain(p.price) && (p.open || Math.min(p.to, to - 1) > Math.max(p.from, from)));
    const lines: Array<{ key: string; at: LabelBox[] }> = [
      { key: "line", at: pieces(dev.line) },
      { key: "mean", at: pieces(dev.mean) },
      ...paid.map((p) => {
        const left = x(Math.max(p.from, from));
        return { key: `paid-${p.from}`, at: [{ left, top: y(p.price), w: (p.open ? xMax : x(Math.min(p.to, newest))) - left, h: 0 }] };
      }),
    ];
    const rise = devFsz * 0.85;
    const row = devFsz * 1.1 + 2 * fs;
    // (`anchor`: a word may be shorter than the room kept for it, in English by a
    // third: one before its line, or moved in from the right edge, stands at the
    // end of it. `how`: "always" is drawn wherever it goes; one at the "edge" has
    // an arrow, no line of its own there)
    type NameAt = [left: number, base: number, anchor?: Anchor];
    const put = (key: string, text: string, at: NameAt[], how: "always" | "edge" | null = null): boolean => {
      const w = spikeW(text, devFsz);
      const all = at.map(([left, base, anchor = "start"]): LabelBox & { anchor: Anchor } => ({
        left: Math.max(xMin, Math.min(xMax - w, left)),
        // (the buy line's down to the floor of the plot: that line is often the lowest thing on it)
        top: Math.max(plotTop, Math.min(plotBottom - (key === "line" ? 0 : 2 * fs) - rise, base - rise)),
        w,
        h: devFsz * 1.1,
        anchor: left > xMax - w ? "end" : anchor,
      }));
      const near = (place: LabelBox, mine: boolean) => {
        let least = Infinity;
        for (const l of lines) if ((l.key === key) === mine) for (const piece of l.at) least = Math.min(least, apart(place, piece));
        return least;
      };
      // (its own line the nearest at the word's nearest corner; and on the whole
      // of the word, of which these are eight parts, by 4 px; and not right before or
      // after a dashed line at that one's height, nor the buy line's name by the
      // beginning of the mean, where a word is read as the name of that one. Nor is
      // the newest end of the buy line under its name: where it stands now is to be seen)
      const whole = (place: LabelBox, mine: boolean) =>
        [0, 1, 2, 3, 4, 5, 6, 7].reduce((sum, k) => sum + near({ ...place, left: place.left + (k * w) / 8, w: w / 8 }, mine), 0) / 8;
      const newestEnd = key === "line" ? lines[0].at.slice(-1) : [];
      const others = lines.filter((l) => l.key !== key).flatMap((l) =>
        l.key.startsWith("paid") ? l.at : key === "line" ? l.at.filter((d, i) => i === 0 || d.left > l.at[i - 1].left + l.at[i - 1].w + 0.01) : []);
      const beside = (place: LabelBox) => others.some((d) =>
        Math.max(d.left - place.left - w, place.left - d.left - d.w) < 1.5 * row && d.top > place.top - 3 * fs && d.top < place.top + place.h + 3 * fs);
      const nearest = (place: LabelBox) => near(place, false) >= Math.max(4 * fs, near(place, true));
      const plainly = (place: LabelBox) => nearest(place) && !beside(place) && newestEnd.every((d) => apart(place, d) > 0)
        && whole(place, false) >= whole(place, true) + 4 * fs;
      const best = (may: (place: (typeof all)[number]) => boolean) => (how === "edge" ? null : clearest(all, boxes, may));
      const first = best(plainly);
      const box = first && covered(first, boxes) === 0 ? first : best(nearest) ?? (how ? clearest(all, boxes) : null);
      if (!box || (!how && covered(box, boxes) > 0.3 * box.w * box.h)) return false;
      boxes.push({ left: box.left, top: box.top, w, h: box.h, weight: 10 });
      names.push({ key, text, x: box.anchor === "end" ? box.left + w : box.left, y: box.top + rise, anchor: box.anchor });
      return true;
    };
    // from the line's right end back along it, over it or under it where it
    // runs there (and only where it is on the scale); beside the end of a line
    // shorter than its name
    const along = (values: ReadonlyArray<number | null>, end: number, w: number, over: boolean) => {
      const runs: Array<{ left: number; ys: number[] }> = [];
      const step = x(1) - x(0);
      for (let right = x(end); right - w >= xMin; right -= w * 0.7) {
        const ys: number[] = [];
        for (let i = end; i >= from && x(i) > right - w - step; i--) {
          const v = values[i];
          if (x(i) >= right + step) continue;
          ys.push(v !== null && inDomain(v) ? y(v) : NaN);
        }
        if (ys.length > 0 && !ys.some(Number.isNaN)) runs.push({ left: right - w, ys });
      }
      if (runs.length === 0) {
        const ys: number[] = [];
        for (let i = end; i >= from; i--) {
          const v = values[i];
          if (v === null || !inDomain(v)) break;
          ys.push(y(v));
        }
        if (ys.length > 0) runs.push({ left: x(end) - w, ys });
      }
      return [0, row, 2 * row].flatMap((far) => runs.flatMap(({ left, ys }) => {
        const rows: Array<[number, number]> = [[left, Math.min(...ys) - 4 * fs - far], [left, Math.max(...ys) + devFsz + 3 * fs + far]];
        return over ? rows : rows.reverse();
      }));
    };
    // (the last candle on screen with a value: a jump in the prices ends a line)
    const lastOf = (values: ReadonlyArray<number | null>) => {
      let i = Math.min(to, n) - 1;
      while (i > from && values[i] === null) i--;
      return i;
    };
    const end = lastOf(dev.line);
    const line = dev.line[end] ?? null;
    if (line !== null && end === Math.min(to, n) - 1 && !inDomain(line)) {
      // the last candle's line off the scale: said at the edge it is beyond
      const up = line > geometry.max;
      const text = `${up ? "↑" : "↓"} ${t.chart.dev25.line}`;
      const w = spikeW(text, devFsz);
      put("line", text, [0, 1, 2, 3, 4, 5].map((k) => [xMax - w - k * w * 0.7, up ? plotTop + devFsz : plotBottom - 2 * fs]), "edge");
    } else if (line !== null) put("line", t.chart.dev25.line, along(dev.line, end, spikeW(t.chart.dev25.line, devFsz), candles[end].close < line), "always");
    const last = lastOf(dev.mean);
    const mean = dev.mean[last] ?? null;
    if (mean !== null) put("mean", t.chart.dev25.meanName, along(dev.mean, last, spikeW(t.chart.dev25.meanName, devFsz), candles[last].close <= mean));
    for (const p of paid) {
      const left = Math.max(xMin, x(Math.max(p.from, from)));
      const right = p.open ? xMax : x(Math.min(p.to, to - 1));
      const [over, under] = [y(p.price) - 4 * fs, y(p.price) + devFsz + 3 * fs];
      const placed = (text: string) => {
        const w = spikeW(text, devFsz);
        const at: NameAt[] = [];
        for (let k = left; k === left || k + w <= right; k += w * 0.35) at.push([k, over], [k, under]);
        // (else past its ends, at its own height; or farther from it, straight over or under it)
        const level = y(p.price) + devFsz * 0.35;
        const [before, after] = [left - w - 4 * fs, right + 4 * fs];
        if (before >= xMin) at.push([before, level, "end"]);
        if (!p.open && after + w <= xMax) at.push([after, level]);
        for (const far of [row, 2 * row]) at.push([left, over - far], [left, under + far]);
        return put(`paid-${p.from}`, text, at);
      };
      // (in a word where the whole of it has no place)
      if (!placed(t.chart.dev25.paid(yen(p.price)))) placed(t.chart.dev25.paidShort(yen(p.price)));
    }
    return { devLabels: labels, devSpots: spots, devNames: names };
  })();

  // #115: the position each of the newest few signals opened, from the bar
  // it fired on to the bar that settled it — the 48th bar when neither level
  // was reached, the newest bar while it is open — and where it ended: the
  // target, the stop (also when one bar reached both), the close it expired
  // at, or the price now. #116: of those reaching onto the screen.
  const lastIdx = candles.length - 1;
  const positionRows = (() => {
    if (!positions || !ov.positions) return [];
    const out: Array<{
      key: string; side: "BUY" | "SELL"; outcome: ChartSignalMark["outcome"];
      from: number; to: number; entry: number; stop: number; target: number; exit: number;
    }> = [];
    for (let k = flags.length - 1; k >= 0 && out.length < POSITION_BOXES; k--) {
      const f = flags[k];
      const m = f.marks[0];
      if (m.entry === null || m.stop === null || m.target === null) continue;
      const settled = m.outcome === "win" || m.outcome === "loss" || m.outcome === "ambiguous";
      const end = Math.min(lastIdx, m.outcome === "open"
        ? lastIdx
        : settled && m.bars !== null ? f.idx + m.bars : f.idx + SIGNAL_HORIZON_BARS);
      if (end < from || f.idx >= to) continue;
      const exit = m.outcome === "win" ? m.target : settled ? m.stop : candles[end].close;
      out.push({ key: `${f.side}-${f.idx}-${f.ga ? "ga" : "base"}`, side: f.side, outcome: m.outcome, from: f.idx, to: end, entry: m.entry, stop: m.stop, target: m.target, exit });
    }
    return out.reverse();
  })();
  // #119: the SPECTRA-style line in runs of one trend
  const kstRuns = (() => {
    if (!kst) return [];
    const runs: Array<{ up: boolean; from: number; to: number }> = [];
    kst.trend.forEach((tr, i) => {
      if (tr === null || kst.line[i] === null) return;
      const last = runs[runs.length - 1];
      if (last && last.up === (tr === 1) && last.to === i - 1) last.to = i;
      else runs.push({ up: tr === 1, from: i, to: i });
    });
    return runs;
  })();
  // #136: SuperTrend's line in runs of one trend (broken where it turns, as
  // the original's plot.style_linebr)
  const stRuns = (() => {
    if (!st) return [];
    const runs: Array<{ up: boolean; from: number; to: number }> = [];
    st.trend.forEach((tr, i) => {
      if (tr === null || st.line[i] === null) return;
      const last = runs[runs.length - 1];
      if (last && last.up === (tr === 1) && last.to === i - 1) last.to = i;
      else runs.push({ up: tr === 1, from: i, to: i });
    });
    return runs;
  })();
  const exitColor = (o: ChartSignalMark["outcome"]) => (o === "win" ? COLORS.tp : o === "loss" ? COLORS.sl : COLORS.text);
  // #129: Dow theory's levels — lows (押し安値) green, highs (戻り高値) red;
  // the higher timeframes' inside the price range only (they do not stretch
  // it, as the overlays do not), their labels pushed apart
  const dowColor = (k: "pushLow" | "pullHigh" | "high" | "low") => (k === "pushLow" || k === "low" ? COLORS.up : COLORS.down);
  const dowHigher = dowDraw
    ? dowDraw.higher
      .filter((r) => r.price >= geometry.min && r.price <= geometry.max)
      .map((r) => ({ ...r, key: r.kind === "pushLow" || r.kind === "pullHigh" }))
    : [];
  // every level's label at the right end of its line (the indicator list
  // covers the top left), the chart's own key level's among them, moved
  // apart where two would overlap
  const dowLabels = (() => {
    if (!dowDraw) return [];
    const rows: Array<{ id: string; text: string; color: string; bold: boolean; ly: number }> = dowHigher.map((r) => ({
      id: `chart-dow-higher-label-${r.tf}-${r.kind}`,
      text: `${t.chart.dowTfShort[r.tf] ?? r.tf} ${t.chart.dowLevel[r.kind]} ${r.price.toFixed(decimals)}`,
      color: dowColor(r.kind),
      bold: false,
      ly: y(r.price) - 2,
    }));
    const k = dowDraw.key;
    if (k && k.price >= geometry.min && k.price <= geometry.max) {
      rows.push({
        id: `chart-dow-key-label-${k.kind}`,
        text: `${t.chart.dowLevel[k.kind]}${k.broken ? t.chart.dowBroken[k.kind] : ""} ${k.price.toFixed(decimals)}`,
        color: dowColor(k.kind),
        bold: true,
        ly: y(k.price) - 3,
      });
    }
    rows.sort((a, b) => a.ly - b.ly);
    for (let n = 1; n < rows.length; n++) rows[n].ly = Math.max(rows[n].ly, rows[n - 1].ly + labelSize + 1);
    return rows;
  })();
  const dowZigzag = dowDraw && dowDraw.swings.length > 1
    ? dowDraw.swings.map((sw, k) => `${k === 0 ? "M" : "L"}${x(sw.i).toFixed(1)},${y(sw.price).toFixed(1)}`).join(" ")
    : "";

  // #116: a tall chart (full screen) gets a gridline every 70 or so
  const gridLines = Math.min(10, Math.max(4, Math.round((H - PAD_TOP - PAD_BOTTOM) / 70)));
  // #118: as many time labels as fit (at least first, middle and last), each
  // with a faint vertical line; the outer two are anchored to the plot's
  // edges rather than centred on their candle, which would hang half the
  // label off the canvas
  const timeLabelW = 11 * labelSize * 0.6 + 24;
  // (#385: less the room kept for AMD Po3's price labels, past the newest bar)
  const timeSlots = Math.min(8, Math.max(3, Math.floor((plotW - amdGap - slot * rightAhead) / timeLabelW)));
  const timeIdx = [...new Set(Array.from({ length: timeSlots }, (_, j) => from + Math.round((j * (count - 1)) / (timeSlots - 1))))];
  // #181: weeks or months: the labels give the year
  const longBars = medianGapMs(candles.slice(-60).map((c) => c.datetime)) >= LONG_BAR_MS;
  const gridPrices = Array.from({ length: gridLines + 1 }, (_, i) =>
    geometry.min + ((geometry.max - geometry.min) * i) / gridLines,
  );

  // A point on the chart, in the drawing's own units, from the screen
  const svgX = (clientX: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    return rect.width > 0 ? ((clientX - rect.left) / rect.width) * W : 0;
  };
  // how far across the bars a point is, 0 to 1 (#160: not counting the
  // room past the newest bar)
  const across = (px: number) => Math.min(1, Math.max(0, (px - PAD_LEFT) / (slot * (to - from))));
  const barAt = (px: number) => from + Math.floor((px - PAD_LEFT) / slot);

  const afterTouch = () => Date.now() - touchedAt.current < TOUCH_MOUSE_MS;
  const handleMove = (evt: React.MouseEvent<SVGSVGElement>) => {
    if (afterTouch()) return;
    const idx = barAt(svgX(evt.clientX, evt.currentTarget));
    setHover(onScreen(idx) ? idx : null);
    setHoverY(null);
  };
  // #118: over the price, the crosshair also has a level: the price there
  const plotH = H - PAD_TOP - PAD_BOTTOM;
  const levelAt = (clientY: number, el: Element): number | null => {
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0) return null;
    const py = ((clientY - rect.top) / rect.height) * H;
    return py >= PAD_TOP && py <= H - PAD_BOTTOM ? py : null;
  };
  const handlePriceMove = (evt: React.MouseEvent<SVGSVGElement>) => {
    if (afterTouch()) return;
    handleMove(evt);
    setHoverY(levelAt(evt.clientY, evt.currentTarget));
    // #160: the next point of a drawing being put down follows the mouse
    const dr = draftRef.current;
    if (draw && dr && !gesture.current) {
      setDraft({ ...dr, float: pointAt(svgX(evt.clientX, evt.currentTarget), svgY(evt.clientY, evt.currentTarget), magnetFor(evt)) });
    }
  };
  const clearHover = () => {
    setHover(null);
    setHoverY(null);
  };

  // #160: a point put down on the chart — on the bar under it (as TradingView
  // puts a drawing's points on bars, past the newest one too) at the price
  // there, or with the magnet on that bar's open, high, low or close. Ctrl
  // or Cmd held turns the magnet on (strong), or off while it is on, as on
  // TradingView.
  const magnetFor = (e: { ctrlKey?: boolean; metaKey?: boolean }): MagnetMode => {
    const m = prefs.drawing.magnet;
    return e.ctrlKey || e.metaKey ? (m === "off" ? "strong" : "off") : m;
  };
  const pointAt = (px: number, py: number, magnet: MagnetMode): DrawingPoint => {
    const f = Math.round((px - PAD_LEFT - slot / 2) / slot + from);
    const cy = Math.min(H - PAD_BOTTOM, Math.max(PAD_TOP, py));
    const span = geometry.max - geometry.min;
    const raw = geometry.max - ((cy - PAD_TOP) / plotH) * span;
    const p = snapPrice(f >= 0 && f < n ? candles[f] : undefined, raw, magnet, plotH / span);
    return { t: timeAtIndex(drawAxis, f), p };
  };
  const inPlot = (px: number, py: number) => px >= PAD_LEFT && px <= W - PAD_RIGHT && py >= PAD_TOP && py <= H - PAD_BOTTOM;
  // a finger is wider than the mouse
  const hitTol = (touch: boolean) => (touch ? 14 : 7);
  const handleTol = (touch: boolean) => (touch ? 22 : 10);
  const selectedItem = selectedId ? drawn.find((x) => x.d.id === selectedId) ?? null : null;
  // the crosshair where a point is being put, so a finger can see it
  const showCross = (px: number, py: number) => {
    const idx = barAt(px);
    setHover(onScreen(idx) ? idx : null);
    setHoverY(py >= PAD_TOP && py <= H - PAD_BOTTOM ? py : null);
  };
  // a position is put down with its target and stop 8% of the prices on
  // screen away, and its box running on a sixth of the bars on screen
  const positionAt = (side: "long" | "short", entry: DrawingPoint) =>
    positionPoints(side, entry, (geometry.max - geometry.min) * 0.08, timeAtIndex(drawAxis, indexAtTime(drawAxis, entry.t) + Math.max(8, Math.round(count / 6))));
  // the lines of the Fibonacci tools, shapes and measures start thin
  const startsThin = (k: DrawingTool) => k.startsWith("fib") || k === "rect" || k === "measure" || k === "long" || k === "short";
  const newDrawing = (k: DrawingTool, pts: DrawingPoint[], id: string): Drawing => ({
    id,
    tool: k,
    points: k === "long" || k === "short" ? positionAt(k, pts[0]) : pts,
    color: k === "arrowUp" ? "#089981" : k === "arrowDown" ? "#F23645" : prefs.drawing.color,
    width: startsThin(k) ? 1 : prefs.drawing.width,
    style: prefs.drawing.style,
    ...(k === "text" ? { text: t.chart.draw.defaultText } : {}),
  });
  const finishDrawing = (k: DrawingTool, pts: DrawingPoint[]) => {
    setDraft(null);
    clearHover();
    if (stored.length >= MAX_DRAWINGS_PER_PAIR) return;
    const d = newDrawing(k, pts, newDrawingId());
    commitDrawings([...stored, d]);
    // selected, as TradingView leaves a new drawing; a text with its field open
    setSelectedId(d.id);
    setEditingText(k === "text");
    if (prefs.drawing.hidden) setDrawPrefs({ hidden: false });
    if (!prefs.drawing.keep) setTool(null);
  };
  // a finger let go while putting a drawing down: a tap puts the next point
  // where it was; a drag from the first point puts the first where it began
  // and the second where it ended (any later point where it ended)
  const placeDraftPoint = (moved: boolean, start: DrawingPoint | undefined) => {
    const dr = draftRef.current;
    if (!dr || !dr.float) return;
    pointPutAt.current = Date.now();
    const taps = TAPS_OF[dr.tool];
    const fixed = moved && dr.fixed.length === 0 && taps >= 2 && start ? [start, dr.float] : [...dr.fixed, dr.float];
    if (fixed.length >= taps) finishDrawing(dr.tool, fixed.slice(0, taps));
    else setDraft({ tool: dr.tool, fixed, float: fixed[fixed.length - 1] });
  };
  // the drawing being put down, as it will be: the points so far and the
  // next where the finger or the mouse is (the rest on it too)
  const draftItem = (() => {
    if (!draw || !draft || !drawFrame) return null;
    const pts = draft.float ? [...draft.fixed, draft.float] : draft.fixed;
    if (pts.length === 0) return null;
    const d = newDrawing(draft.tool, Array.from({ length: POINTS_OF[draft.tool] }, (_, k) => pts[Math.min(k, pts.length - 1)]), "draft");
    return { d, shape: shapeOf(d, drawAxis, drawFrame, drawWords) };
  })();

  // #116: one finger (or the mouse) drags the bars sideways, two pinch them.
  // #144: as iSPEED FX: a finger held still brings up the crosshair, which
  // then follows it (and stays where it is let go); a tap hides it, or shows
  // it where there was none; one finger up and down the price scale
  // stretches it, sideways along the time scale zooms.
  const svgY = (clientY: number, el: Element) => {
    const rect = el.getBoundingClientRect();
    return rect.height > 0 ? ((clientY - rect.top) / rect.height) * H : 0;
  };
  const cancelPress = () => {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  };
  const startGesture = (clientY = 0) => {
    const xs = [...pointers.current.values()];
    if (xs.length >= 2) {
      const [a, b] = xs;
      gesture.current = { kind: "pinch", view, x: 0, y: clientY, dist: Math.max(1, Math.abs(a - b)), at: across((a + b) / 2), moved: true, zoom: priceZoom };
    } else if (xs.length === 1) {
      gesture.current = { kind: "pan", view, x: xs[0], y: clientY, dist: 0, at: 0, moved: false, zoom: priceZoom };
    } else {
      gesture.current = null;
    }
  };
  const onPointerDown = (evt: React.PointerEvent<SVGSVGElement>) => {
    if (evt.pointerType !== "mouse") touchedAt.current = Date.now();
    if (!interactive || (evt.pointerType === "mouse" && evt.button !== 0)) return;
    evt.currentTarget.setPointerCapture?.(evt.pointerId);
    const px = svgX(evt.clientX, evt.currentTarget);
    const py = svgY(evt.clientY, evt.currentTarget);
    pointers.current.set(evt.pointerId, px);
    cancelPress();
    // #160: on the plot, with a tool chosen, a finger puts the drawing's next
    // point down (it follows until let go); on the selected drawing, one of
    // its round handles moves that point and the drawing itself moves it all
    if (draw && pointers.current.size === 1 && inPlot(px, py)) {
      const touch = evt.pointerType !== "mouse";
      if (tool) {
        // no mouse events after the finger (they would take the focus from
        // a text's field as it opens)
        if (touch) evt.preventDefault();
        const pt = pointAt(px, py, magnetFor(evt));
        const dr = draftRef.current;
        setDraft(dr && dr.tool === tool ? { ...dr, float: pt } : { tool, fixed: [], float: pt });
        gesture.current = { kind: "draw", view, x: px, y: py, dist: 0, at: 0, moved: false, zoom: priceZoom, start: pt };
        showCross(px, py);
        return;
      }
      if (selectedItem && !selectedItem.d.locked) {
        const k = handleAt(selectedItem.shape, px, py, handleTol(touch));
        if (k !== null) {
          gesture.current = { kind: "point", view, x: px, y: py, dist: 0, at: 0, moved: false, zoom: priceZoom, k, orig: selectedItem.d };
          return;
        }
        if (distanceTo(selectedItem.shape, px, py) <= hitTol(touch)) {
          gesture.current = { kind: "shape", view, x: px, y: py, dist: 0, at: 0, moved: false, zoom: priceZoom, start: pointAt(px, py, "off"), orig: selectedItem.d };
          return;
        }
      }
    }
    if (pointers.current.size === 1) {
      if (px >= W - PAD_RIGHT && py <= H - PAD_BOTTOM) {
        gesture.current = { kind: "yzoom", view, x: px, y: evt.clientY, dist: 0, at: 0, moved: false, zoom: priceZoom };
        return;
      }
      if (py > H - PAD_BOTTOM && px < W - PAD_RIGHT) {
        gesture.current = { kind: "xzoom", view, x: px, y: evt.clientY, dist: 0, at: 1, moved: false, zoom: priceZoom };
        return;
      }
    }
    startGesture(evt.clientY);
    if (evt.pointerType !== "mouse" && pointers.current.size === 1) {
      const el = evt.currentTarget;
      const clientY = evt.clientY;
      pressTimer.current = setTimeout(() => {
        pressTimer.current = null;
        const g = gesture.current;
        if (!g || g.kind !== "pan" || g.moved) return;
        g.kind = "cross";
        const idx = barAt(px);
        setHover(onScreen(idx) ? idx : null);
        setHoverY(levelAt(clientY, el));
      }, LONG_PRESS_MS);
    }
  };
  const onPointerMove = (evt: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(evt.pointerId)) return;
    const px = svgX(evt.clientX, evt.currentTarget);
    pointers.current.set(evt.pointerId, px);
    const g = gesture.current;
    if (!g) return;
    // #160: a drawing's point being put down, a handle or a drawing moved
    if (g.kind === "draw" || g.kind === "point" || g.kind === "shape") {
      const py = svgY(evt.clientY, evt.currentTarget);
      // a finger's tap wobbles: it is a drag once it has gone this far
      if (!g.moved && Math.hypot(px - g.x, py - g.y) < (evt.pointerType === "mouse" ? 5 : 10)) return;
      g.moved = true;
      if (g.kind === "draw") {
        const dr = draftRef.current;
        if (dr) setDraft({ ...dr, float: pointAt(px, py, magnetFor(evt)) });
        showCross(px, py);
      } else if (g.kind === "point" && g.orig && g.k !== undefined) {
        setMoving(movePoint(g.orig, g.k, pointAt(px, py, magnetFor(evt))));
      } else if (g.kind === "shape" && g.orig && g.start) {
        const now = pointAt(px, py, "off");
        setMoving(shiftDrawing(g.orig, drawAxis, Math.round(indexAtTime(drawAxis, now.t) - indexAtTime(drawAxis, g.start.t)), now.p - g.start.p));
      }
      return;
    }
    if (g.kind === "cross") {
      const idx = barAt(px);
      setHover(onScreen(idx) ? idx : null);
      setHoverY(levelAt(evt.clientY, evt.currentTarget));
      return;
    }
    if (g.kind === "yzoom") {
      const dy = evt.clientY - g.y;
      if (!g.moved && Math.abs(dy) < 3) return;
      g.moved = true;
      // down squeezes the prices together, up spreads them apart
      setPriceZoom(Math.min(PRICE_ZOOM_MAX, Math.max(PRICE_ZOOM_MIN, g.zoom * Math.exp(dy / 150))));
      return;
    }
    if (g.kind === "xzoom") {
      const dx = px - g.x;
      if (!g.moved && Math.abs(dx) < 3) return;
      g.moved = true;
      // right: fewer, wider bars; left: more — the newest kept at the right
      setView(zoomView(n, g.view, Math.exp(dx / 120), 1));
      return;
    }
    if (g.kind === "pan") {
      const dx = px - g.x;
      // a finger that moves is not held still (up and down it scrolls the page)
      if (Math.abs(evt.clientY - g.y) > 8) cancelPress();
      if (!g.moved && Math.abs(dx) < 4) return;
      g.moved = true;
      cancelPress();
      // #160: past the newest bar too, on a chart showing every bar as well
      setView(panView(n, g.view, dx / slot));
    } else {
      const [a, b] = [...pointers.current.values()];
      if (b === undefined) return;
      setView(zoomView(n, g.view, Math.max(1, Math.abs(a - b)) / g.dist, g.at));
    }
  };
  const onPointerEnd = (evt: React.PointerEvent<SVGSVGElement>) => {
    if (evt.pointerType !== "mouse") touchedAt.current = Date.now();
    if (!pointers.current.has(evt.pointerId)) return;
    cancelPress();
    const g = gesture.current;
    const px = pointers.current.get(evt.pointerId) ?? 0;
    pointers.current.delete(evt.pointerId);
    // #160: a point put down; a point or a drawing moved, kept where let go
    if (g && g.kind === "draw") {
      gesture.current = null;
      if (evt.type === "pointerup") placeDraftPoint(g.moved, g.start);
      if (pointers.current.size > 0) startGesture();
      return;
    }
    if (g && (g.kind === "point" || g.kind === "shape")) {
      gesture.current = null;
      const moved = movingRef.current;
      if (moved && g.moved && evt.type === "pointerup") commitDrawings(stored.map((x) => (x.id === moved.id ? moved : x)));
      setMoving(null);
      if (pointers.current.size > 0) startGesture();
      return;
    }
    // #160: a tap (or click) on a drawing selects it; on nothing, lets the
    // selected one go (the crosshair stays as it was)
    if (draw && g?.kind === "pan" && !g.moved && evt.type === "pointerup") {
      const py = svgY(evt.clientY, evt.currentTarget);
      const hit = inPlot(px, py) ? drawingAt(drawn.map((x) => ({ id: x.d.id, shape: x.shape })), px, py, hitTol(evt.pointerType !== "mouse")) : null;
      if (hit || selectedId) {
        setSelectedId(hit);
        setEditingText(false);
        startGesture();
        return;
      }
    }
    if (g && (g.kind === "cross" || g.kind === "yzoom" || g.kind === "xzoom")) {
      // the crosshair stays where it was let go, an axis as it was dragged
      gesture.current = null;
      if (pointers.current.size > 0) startGesture();
      return;
    }
    if (g?.kind === "pan" && !g.moved && evt.type === "pointerup" && evt.pointerType !== "mouse") {
      if (hover !== null) {
        clearHover();
      } else {
        const idx = barAt(px);
        setHover(onScreen(idx) ? idx : null);
        setHoverY(levelAt(evt.clientY, evt.currentTarget));
      }
    }
    // the finger left on the glass after a pinch drags from where it is
    startGesture();
  };
  // #116: the wheel zooms about the pointer — in full screen, or with Ctrl
  // (a trackpad's pinch) on the page, where a plain wheel scrolls the page
  wheel.current = (e: WheelEvent) => {
    if (!interactive || !(full || e.ctrlKey) || !svgEl || e.deltaY === 0) return;
    e.preventDefault();
    const at = across(svgX(e.clientX, svgEl));
    setView((v) => zoomView(n, v, e.deltaY < 0 ? WHEEL_STEP : 1 / WHEEL_STEP, at));
  };

  // the card's buttons: zoom, the background, full screen
  const toolbar = (
    <div className="flex items-center gap-0.5 shrink-0" data-testid="chart-toolbar">
      {zoomed && (
        <span className="mr-1 text-[10px] text-muted-foreground font-mono" data-testid="chart-zoom-count">
          {t.chart.zoomShown(count, n)}
        </span>
      )}
      {drawToggle}
      {zoomButtons}
      {themeToggle}
      {interactive && (
        <button
          type="button"
          onClick={() => setFull(true)}
          aria-label={t.chart.fullscreen}
          title={t.chart.fullscreen}
          data-testid="chart-fullscreen"
          className={iconBtn}
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  const header = (
    <div className="flex items-center justify-between gap-2 px-1 pb-2">
      <span className="text-xs font-semibold text-foreground shrink-0">{heading ?? t.chart.title}</span>
      <span className="text-[10px] text-muted-foreground font-mono truncate text-right min-w-0 flex-1">
        {subtitle ?? t.chart.recentBars(pair, candles.length)}
      </span>
      {toolbar}
    </div>
  );

  const legends = (
    <>
      {/* #144: how the chart is worked, first */}
      {interactive && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-gesture-note">
          {t.chart.gestureHint(landscapeFullscreen)}
        </p>
      )}
      {/* Said once, under the chart, so the two registers can be told apart
          without hovering anything. Only shown when there is something drawn
          in them. */}
      {/* Shown whenever there is anything to say, INCLUDING when every level
          fell outside the visible range — dropping them silently would read
          as "there were none". */}
      {(drawnOverlays.rows.length > 0 || drawnOverlays.hidden > 0 || band) && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-legend">
          {t.chart.legend}
          {drawnOverlays.hidden > 0 ? ` · ${t.chart.hiddenLevels(drawnOverlays.hidden)}` : ""}
        </p>
      )}
      {(flags.length > 0 || trendLines.length > 0 || (sar !== undefined && sar.length === candles.length)) && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-signal-legend">
          {signalLegend ?? t.chart.signalLegend}
        </p>
      )}
      {(positionRows.length > 0 || cloud.runs.length > 0) && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-position-legend">
          {t.chart.positionLegend(positionRows.length > 0, cloud.runs.length > 0)}
        </p>
      )}
      {gaStyle !== "filled" && flags.some((f) => f.ga) && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-gainz-legend">
          {t.chart.gainzLegend}
        </p>
      )}
      {ov.kalman && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-kalman-legend">
          {t.chart.kalmanNote}
        </p>
      )}
      {ov.supertrend && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-supertrend-legend">
          {t.chart.supertrendNote}
        </p>
      )}
      {ov.utBot && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-utbot-legend">
          {t.chart.utBotNote}
        </p>
      )}
      {ov.zlTema && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-zltema-legend">
          {noteOf.zlTema}
        </p>
      )}
      {emaOn !== "" && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-ema-legend">
          {noteOf.ema50}
        </p>
      )}
      {ov.qtBlsh && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-qtblsh-legend">
          {noteOf.qtBlsh}
        </p>
      )}
      {ov.ultra && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-ultra-legend">
          {noteOf.ultra}
        </p>
      )}
      {ov.qTrend && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-qtrend-legend">
          {noteOf.qTrend}
        </p>
      )}
      {prefs.blsh && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-blsh-legend">
          {noteOf.blsh}
        </p>
      )}
      {ov.zoneShift && zsListed && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-zoneshift-legend">
          {noteOf.zoneShift}
        </p>
      )}
      {ov.gainzPro && gpListed && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-gainzpro-legend">
          {noteOf.gainzPro}
        </p>
      )}
      {showPctB && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-pctb-legend">
          {t.chart.pctB.note}
        </p>
      )}
      {showRci && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-rci-legend">
          {t.chart.rci.note}
        </p>
      )}
      {showCci && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-cci-legend">
          {t.chart.cci.note}
        </p>
      )}
      {showWillR && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-willr-legend">
          {t.chart.willR.note}
        </p>
      )}
      {showMaDev && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-madev-legend">
          {t.chart.maDev.note}
        </p>
      )}
      {dow && ov.dow && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-dow-legend">
          {noteOf.dow}
        </p>
      )}
      {ov.fvgProfile && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-fvgprofile-legend">
          {noteOf.fvgProfile}
        </p>
      )}
      {ov.amdPo3 && amdListed && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-amdpo3-legend">
          {noteOf.amdPo3}
        </p>
      )}
      {/* #387: the rule, and what the setup at the newest closed candle waits for */}
      {ov.emaReturn && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-emareturn-legend">
          {er?.setup && er.setup.phase !== "done" && (
            <span className="font-semibold text-foreground" data-testid="chart-emareturn-state">
              {t.chart.emaReturnState(
                er.setup.side,
                er.setup.phase,
                er.setup.a.toFixed(decimals),
                er.setup.neck === null ? null : er.setup.neck.toFixed(decimals),
              )}{" "}
            </span>
          )}
          {noteOf.emaReturn}
        </p>
      )}
      {/* #392: the rule, the lines and what was measured */}
      {ov.analog && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-analog-legend">
          {noteOf.analog}
        </p>
      )}
      {/* #395 */}
      {ov.spike && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-spike-legend">
          {noteOf.spike}
        </p>
      )}
      {/* docs §8.172 */}
      {ov.dev25 && dev25 !== undefined && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-dev25-legend">
          {dev25 === "elsewhere" ? t.chart.dev25.elsewhere : dev25 === null ? t.chart.dev25.unread : noteOf.dev25}
        </p>
      )}
      {/* #394 */}
      {ov.trendGuide && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-trendguide-legend">
          {noteOf.trendGuide}
        </p>
      )}
      {/* #393 */}
      {ov.srZones && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-srzones-legend">
          {noteOf.srZones}
        </p>
      )}
      {/* #150 */}
      {ov.autoTrend && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-autotrend-legend">
          {noteOf.autoTrend}
        </p>
      )}
      {ov.maCross && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-macross-legend">
          {noteOf.maCross}
        </p>
      )}
      {ov.ichimoku && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-ichimoku-legend">
          {noteOf.ichimoku}
        </p>
      )}
      {prefs.macd && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-macd-legend">
          {noteOf.macd}
        </p>
      )}
      {prefs.adx && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-adx-legend">
          {noteOf.adx}
        </p>
      )}
      {/* 2026-12-17 */}
      {prefs.volume && (
        <p className="px-1 pb-1 text-[9px] text-muted-foreground" data-testid="chart-volume-legend">
          {noteOf.volume}
        </p>
      )}
    </>
  );

  // An oscillator under the price, on the same x scale so a bar here is the
  // bar above it: its lines, its levels, and its reading at the bar hovered
  // or the last one on screen. RSI (#104) and the stochastic (#117), 0–100;
  // #135: Bollinger %b (its own range) and RCI (−100 to 100).
  const strip = (o: {
    testid: string;
    aria: string;
    label: string;
    // `tagText`: the value's colour on its axis tag (white unless given, dark
    // on a light line; #145: or chosen by the tag's colour)
    // #145: `colors` a colour for each bar's stretch (the line changes
    // colour), `colorAt` its tag's and reading's colour at the bar read,
    // `hidden` read and tagged but not drawn (an area draws it)
    lines: Array<{
      name: string;
      values: Array<number | null>;
      color: string;
      tagText?: string | ((fill: string) => string);
      colors?: Array<string | null>;
      colorAt?: (i: number) => string;
      hidden?: boolean;
    }>;
    levels: Array<{ v: number; color: string; dash: string; opacity: number }>;
    // #145: an area from `base` to the values, `up` above it and `down` below
    area?: { values: Array<number | null>; base: number; up: string; down: string; opacity: number };
    // #150: a bar from `base` to each value, in its own colour (MACD's histogram;
    // 2026-12-17: the volume pane's, a little see-through: `opacity`)
    histogram?: { values: Array<number | null>; colors: Array<string | null>; base: number; opacity?: number };
    band?: { from: number; to: number; color: string; opacity: number };
    bands?: Array<{ from: number; to: number; color: string; opacity: number; key: string }>;
    // the values at the strip's top and foot (0–100 unless given)
    range?: { min: number; max: number };
    // decimals of the reading, and how a level is written
    digits?: number;
    levelText?: (v: number) => string;
    // #396: written after the reading's value (the deviation rate's "%"),
    // and the decimals of the value's tag on the axis (2 unless given)
    unit?: string;
    tagDigits?: number;
    // 2026-12-17: how the reading's value and the tag's are written, in
    // place of the decimals above (the volume pane's counts: "12,345,678"
    // read, "12.3M" on the axis)
    format?: (v: number) => string;
    tagFormat?: (v: number) => string;
  }) => {
    const top = 8;
    const bottom = RH - 6;
    const lo = o.range?.min ?? 0;
    const hi = o.range?.max ?? 100;
    const ry = (v: number) => top + ((hi - Math.min(hi, Math.max(lo, v))) / (hi - lo)) * (bottom - top);
    const pathOf = (values: Array<number | null>) => {
      let path = "";
      let pen = false;
      // #116: the bars on screen
      for (let i = from; i < to; i++) {
        const v = values[i];
        if (v === null || v === undefined || !Number.isFinite(v)) {
          pen = false;
          continue;
        }
        path += `${pen ? "L" : "M"}${x(i).toFixed(1)},${ry(v).toFixed(1)} `;
        pen = true;
      }
      return path;
    };
    // the bar read: the crosshair's, or the last on screen with a value
    const readAt = (values: Array<number | null>): number | null => {
      if (hover !== null && hovered) {
        const v = values[hover];
        return v === null || v === undefined || !Number.isFinite(v) ? null : hover;
      }
      for (let i = to - 1; i >= from; i--) {
        const v = values[i];
        if (v !== null && v !== undefined && Number.isFinite(v)) return i;
      }
      return null;
    };
    return (
      <svg
        viewBox={`0 0 ${W} ${RH}`}
        className="w-full h-auto mt-1"
        role="img"
        aria-label={o.aria}
        data-testid={o.testid}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        {o.band && (
          <rect
            x={PAD_LEFT}
            y={ry(o.band.to)}
            width={Math.max(0, W - PAD_RIGHT - PAD_LEFT)}
            height={Math.max(0, ry(o.band.from) - ry(o.band.to))}
            fill={o.band.color}
            opacity={o.band.opacity}
            data-testid={`${o.testid}-band`}
          />
        )}
        {o.bands?.map((b) => (
          <rect
            key={b.key}
            x={PAD_LEFT}
            y={ry(b.to)}
            width={Math.max(0, W - PAD_RIGHT - PAD_LEFT)}
            height={Math.max(0, ry(b.from) - ry(b.to))}
            fill={b.color}
            opacity={b.opacity}
            data-testid={`${o.testid}-band-${b.key}`}
          />
        ))}
        {o.levels.map((lv) => (
          <g key={lv.v}>
            <line
              x1={PAD_LEFT} x2={W - PAD_RIGHT}
              y1={ry(lv.v)} y2={ry(lv.v)}
              stroke={lv.color}
              strokeWidth="0.6"
              strokeDasharray={lv.dash}
              opacity={lv.opacity}
            />
            <text x={AXIS_X} y={ry(lv.v) + 3} fontSize={labelSize} fill={COLORS.text} fontFamily="monospace">{o.levelText ? o.levelText(lv.v) : lv.v}</text>
          </g>
        ))}
        {hover !== null && hovered && (
          <line x1={x(hover)} x2={x(hover)} y1={top} y2={bottom} stroke={COLORS.text} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.7" />
        )}
        {/* #150: the histogram's bars */}
        {o.histogram && (
          <g data-testid={`${o.testid}-histogram`} opacity={o.histogram.opacity}>
            {Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k).map((i) => {
              const h = o.histogram!;
              const v = h.values[i];
              if (v === null || v === undefined || !Number.isFinite(v)) return null;
              const y0 = ry(h.base);
              const y1 = ry(v);
              const w = Math.max(1, bodyW * 0.8);
              return <rect key={i} data-i={i} x={x(i) - w / 2} y={Math.min(y0, y1)} width={w} height={Math.max(0.5, Math.abs(y1 - y0))} fill={h.colors[i] ?? COLORS.text} />;
            })}
          </g>
        )}
        {/* #145: the area, split at its base: one colour over, one under */}
        {o.area && (() => {
          const a = o.area;
          let d = "";
          let run: number[] = [];
          const close = () => {
            if (run.length > 0) {
              d += `M${x(run[0]).toFixed(1)},${ry(a.base).toFixed(1)} `;
              for (const i of run) d += `L${x(i).toFixed(1)},${ry(a.values[i] as number).toFixed(1)} `;
              d += `L${x(run[run.length - 1]).toFixed(1)},${ry(a.base).toFixed(1)} Z `;
            }
            run = [];
          };
          for (let i = from; i < to; i++) {
            const v = a.values[i];
            if (v === null || v === undefined || !Number.isFinite(v)) close();
            else run.push(i);
          }
          close();
          if (!d) return null;
          const baseY = ry(a.base);
          const idAbove = `${clipId}-${o.testid}-over`;
          const idBelow = `${clipId}-${o.testid}-under`;
          return (
            <g data-testid={`${o.testid}-area`}>
              <defs>
                <clipPath id={idAbove}><rect x={0} y={0} width={W} height={Math.max(0, baseY)} /></clipPath>
                <clipPath id={idBelow}><rect x={0} y={baseY} width={W} height={Math.max(0, RH - baseY)} /></clipPath>
              </defs>
              <path d={d} fill={a.up} stroke={a.up} strokeWidth={1} opacity={a.opacity} clipPath={`url(#${idAbove})`} data-testid={`${o.testid}-area-up`} />
              <path d={d} fill={a.down} stroke={a.down} strokeWidth={1} opacity={a.opacity} clipPath={`url(#${idBelow})`} data-testid={`${o.testid}-area-down`} />
            </g>
          );
        })()}
        {o.lines.map((ln) => {
          if (ln.hidden) return null;
          if (!ln.colors) {
            return <path key={ln.name || "line"} d={pathOf(ln.values)} fill="none" stroke={ln.color} strokeWidth={full ? 1.5 : 1.2} data-line={ln.name || undefined} />;
          }
          // #145: each stretch in the colour of the bar it ends on
          const runs: Array<{ color: string; d: string }> = [];
          for (let i = Math.max(from, 1); i < to; i++) {
            const a = ln.values[i - 1];
            const b = ln.values[i];
            if (a === null || b === null || a === undefined || b === undefined) continue;
            const color = ln.colors[i] ?? ln.color;
            const seg = `M${x(i - 1).toFixed(1)},${ry(a).toFixed(1)} L${x(i).toFixed(1)},${ry(b).toFixed(1)} `;
            const lastRun = runs[runs.length - 1];
            if (lastRun && lastRun.color === color) lastRun.d += seg;
            else runs.push({ color, d: seg });
          }
          return (
            <g key={ln.name || "line"} data-line={ln.name || undefined}>
              {runs.map((r, k) => <path key={k} d={r.d} fill="none" stroke={r.color} strokeWidth={full ? 1.5 : 1.2} />)}
            </g>
          );
        })}
        {/* #118: each line's value as a tag on the axis, in its colour, as
            TradingView shows them; two that would overlap are pushed apart */}
        {(() => {
          const tagH = labelSize + 6;
          const tags = o.lines
            .map((ln) => {
              const i = readAt(ln.values);
              return { ln, v: i === null ? null : (ln.values[i] as number), fill: i !== null && ln.colorAt ? ln.colorAt(i) : ln.color };
            })
            .filter((g): g is { ln: typeof g.ln; v: number; fill: string } => g.v !== null)
            .map((g) => ({ ...g, cy: ry(g.v) }))
            .sort((a, b) => a.cy - b.cy);
          for (let i = 1; i < tags.length; i++) {
            if (tags[i].cy - tags[i - 1].cy < tagH) tags[i].cy = tags[i - 1].cy + tagH;
          }
          // kept inside the strip; one pushed past its foot pushes the others up
          const foot = RH - tagH / 2;
          if (tags.length > 0 && tags[tags.length - 1].cy > foot) tags[tags.length - 1].cy = foot;
          for (let i = tags.length - 2; i >= 0; i--) {
            if (tags[i + 1].cy - tags[i].cy < tagH) tags[i].cy = tags[i + 1].cy - tagH;
          }
          for (const g of tags) g.cy = Math.max(g.cy, tagH / 2);
          return tags.map(({ ln, v, cy, fill }) => (
            <g key={`tag-${ln.name || "line"}`} data-testid={`${o.testid}-tag${ln.name ? `-${ln.name.replace("%", "")}` : ""}`}>
              <rect x={W - PAD_RIGHT + 1} y={cy - tagH / 2} width={axisW - 2} height={tagH} rx="2" fill={fill} />
              <text x={AXIS_X} y={cy + labelSize * 0.36} fontSize={labelSize} fontWeight="700" fill={typeof ln.tagText === "function" ? ln.tagText(fill) : ln.tagText ?? "#fff"} fontFamily="monospace">
                {o.tagFormat ? o.tagFormat(v) : v.toFixed(o.tagDigits ?? 2)}
              </text>
            </g>
          ));
        })()}
        <text x={PAD_LEFT + 2} y={top + 2} fontSize={labelSize} fill={COLORS.text} fontFamily="monospace" data-testid={`${o.testid}-reading`}>
          {o.label}
          {o.lines.map((ln) => {
            const i = readAt(ln.values);
            const v = i === null ? null : (ln.values[i] as number);
            return (
              <tspan key={ln.name || "line"} fill={ln.name ? (i !== null && ln.colorAt ? ln.colorAt(i) : ln.color) : COLORS.text}>
                {` ${ln.name ? `${ln.name} ` : ""}${v === null ? "—" : `${o.format ? o.format(v) : v.toFixed(o.digits ?? 1)}${o.unit ?? ""}`}`}
              </tspan>
            );
          })}
        </text>
      </svg>
    );
  };

  // #144: the chart's top left says what is drawn over the price and, for
  // the EMA lines, their values — at the crosshair's bar, or the last one on
  // screen — as iSPEED FX heads its chart. It takes no touches: the switches
  // are in the settings list.
  const legendAt = hover !== null && hovered ? hover : Math.min(to, candles.length) - 1;
  const legendNames = overlayItems.filter((i) => i.group === "trend" && i.on && !i.swatch).map((i) => i.name);
  // the crosshair's bar's prices first (始 高 安 終, as iSPEED FX heads its
  // chart; full screen has them in its header)
  const ohlcLine = hovered && !full
    ? t.chart.ohlc(hovered.open.toFixed(decimals), hovered.high.toFixed(decimals), hovered.low.toFixed(decimals), hovered.close.toFixed(decimals))
    : null;
  // #150: where the close stands against Ichimoku's cloud, at the same bar
  const ichiSide = ichi && candles[legendAt] ? cloudSide(candles[legendAt].close, ichi.spanA[legendAt] ?? null, ichi.spanB[legendAt] ?? null) : null;
  // docs §8.172: the 25-day method's buy line there — on the newest candle with
  // how far the price now is over it (also while the count holds the share) —
  // and the mean and the price paid while they are drawn (the price paid can be
  // off the scale, or under this legend, once the share is long held)
  const devRead = (() => {
    if (!dev || !dev25 || dev25 === "elsewhere") return null;
    const newest = legendAt === n - 1;
    const line = newest ? dev.now.line : dev.line[legendAt] ?? null;
    const mean = dev.mean[legendAt] ?? null;
    const held = dev.paid.find((p) => p.from <= legendAt && legendAt <= p.to);
    // (of an earlier day than the newest candle's, where that one's line cannot be known yet)
    const state = !newest ? null : dev.now.behind ? "then" as const : dev25.order_odd !== null ? null : dev25.order?.side === "buy" ? "signal" as const : dev.now.under ? "under" as const : "gap" as const;
    return {
      line: line === null ? `${t.chart.dev25.line} —` : t.chart.dev25.legend(yenLine(line), state, state === "then" ? shortDay(dev.now.day) : dev.now.gap === null ? "" : gapOf(dev.now.gap)),
      mean: mean === null ? null : t.chart.dev25.mean(yenMean(mean)),
      paid: held ? t.chart.dev25.paid(yen(held.price)) : null,
    };
  })();
  const overlayLegend = emas || legendNames.length > 0 || ohlcLine || ichiSide || devRead ? (
    <div
      ref={dev ? setLegendEl : undefined}
      className={`pointer-events-none absolute left-1 top-1 z-10 ${ohlcLine ? "max-w-[94%]" : "max-w-[78%]"} rounded bg-background/70 px-1.5 py-0.5 text-[10px] leading-snug`}
      data-testid="chart-overlay-legend"
    >
      {ohlcLine && <div className="whitespace-nowrap font-mono text-foreground" data-testid="chart-legend-ohlc">{ohlcLine}</div>}
      {emas && (
        <div className="flex flex-wrap gap-x-2 font-mono">
          {emas.lines.map((l) => {
            const v = l.values[legendAt + emas.off];
            return (
              <span key={l.key} style={{ color: l.color }} data-testid={`chart-legend-${l.key}`}>
                {`${l.label} ${v === null || v === undefined ? "—" : v.toFixed(decimals)}`}
              </span>
            );
          })}
        </div>
      )}
      {devRead && (
        <div className="flex flex-wrap gap-x-2 font-mono" style={{ color: devColor }}>
          <span data-testid="chart-legend-dev25">{devRead.line}</span>
          {devRead.mean && <span data-testid="chart-legend-dev25-mean">{devRead.mean}</span>}
          {/* (dashed, as its line on the chart is: that one's name often finds no place there) */}
          {devRead.paid && <span className="underline decoration-dashed underline-offset-2" data-testid="chart-legend-dev25-paid">{devRead.paid}</span>}
        </div>
      )}
      {ichiSide && (
        <div className="whitespace-nowrap" style={{ color: ichiSide === "above" ? ICHIMOKU_COLORS.cloudUp : ichiSide === "below" ? ICHIMOKU_COLORS.cloudDown : undefined }} data-testid="chart-legend-ichimoku">
          {`${t.chart.overlayNames.ichimoku(ICHIMOKU_DEFAULTS.conversion, ICHIMOKU_DEFAULTS.base, ICHIMOKU_DEFAULTS.span2).split(" ")[0]}: ${t.chart.ichimokuSide[ichiSide]}`}
        </div>
      )}
      {legendNames.length > 0 && <div className="truncate text-muted-foreground" data-testid="chart-legend-names">{legendNames.join(" · ")}</div>}
    </div>
  ) : null;

  // #144: the card's settings list, folded under a button above the chart
  // (how many of the listed are on); full screen has it in its sheet
  const indicatorPanel = (
    <details className="px-1 pb-2" data-testid="chart-indicator-panel">
      <summary
        className="flex w-fit cursor-pointer list-none items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden"
        data-testid="chart-overlay-fold"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" />
        {t.chart.indicators} {onCount}/{overlayItems.length}
        <ChevronDown className="h-3.5 w-3.5" />
      </summary>
      <div className="pt-2">{indicatorList({ toggle: "chart-toggle", lock: "chart-lock" })}</div>
    </details>
  );

  // #160: on the price axis, each horizontal line's price, and the
  // selected drawing's points' prices
  const priceAtY = (py: number) => geometry.max - ((py - PAD_TOP) / plotH) * (geometry.max - geometry.min);
  const drawTags: Array<{ key: string; y: number; price: number; color: string }> = [];
  if (draw) {
    for (const { d } of drawn) {
      if ((d.tool === "hline" || d.tool === "hray") && inDomain(d.points[0].p)) drawTags.push({ key: d.id, y: y(d.points[0].p), price: d.points[0].p, color: d.color });
    }
    if (selectedItem && selectedItem.d.tool !== "hline" && selectedItem.d.tool !== "hray") {
      for (const h of selectedItem.shape.handles) {
        if (h.y >= PAD_TOP && h.y <= H - PAD_BOTTOM) drawTags.push({ key: `sel-${h.k}`, y: h.y, price: priceAtY(h.y), color: selectedItem.d.color });
      }
    }
  }
  // the selected drawing's bar: its colour, width, line, text, lock, a copy, delete
  const selectedBar = draw && selectedItem ? (
    <div className="pointer-events-none absolute inset-x-0 bottom-7 z-20 flex justify-center px-1" data-testid="chart-draw-selected-wrap">
      <SelectedBar
        d={selectedItem.d}
        editing={editingText}
        onEditing={(v) => {
          // a text's words are kept as they are typed: its step to undo is taken here
          if (v && !editingText) {
            history.current.undo.push(stored);
            history.current.redo = [];
          }
          setEditingText(v);
        }}
        onChange={(patch) => {
          const id = selectedItem.d.id;
          commitDrawings(stored.map((x) => (x.id === id ? { ...x, ...patch } : x)), !("text" in patch));
          const look: Partial<typeof saved.drawing> = {};
          if (patch.color) look.color = patch.color;
          if (patch.width && !startsThin(selectedItem.d.tool)) look.width = patch.width;
          if (patch.style) look.style = patch.style;
          if (Object.keys(look).length > 0) setDrawPrefs(look);
        }}
        onCopy={() => {
          const { locked: _locked, ...base } = selectedItem.d;
          const copy = { ...shiftDrawing(base, drawAxis, 3, 0), id: newDrawingId() };
          commitDrawings([...stored, copy]);
          setSelectedId(copy.id);
          setEditingText(false);
        }}
        onDelete={() => removeDrawing(selectedItem.d.id)}
        onClose={() => {
          setSelectedId(null);
          setEditingText(false);
        }}
      />
    </div>
  ) : null;

  const charts = (
    <>
      {/* #151: ULTRA's tally (TOTAL is TP1 + the stop; each share is of
          TOTAL; the win rate is TP1's). #152: in a row above the chart — at
          its top right, as the video has it, it covered the newest candles
          and the open signal's prices */}
      {ul && (
        <div className="flex flex-wrap items-baseline gap-x-2 px-1 pb-0.5 font-mono text-[10px] leading-snug text-foreground" data-testid="chart-ultra-table">
          <span className="font-bold" style={{ color: "#C2185B" }}>ULTRA</span>
          {([
            ["tp1", t.chart.ultraTable.tp1, ul.stats.tp1, "#8E6FD8"],
            ["tp2", t.chart.ultraTable.tp2, ul.stats.tp2, "#0FA3B8"],
            ["tp3", t.chart.ultraTable.tp3, ul.stats.tp3, "#EF6C57"],
            ["sl", t.chart.ultraTable.sl, ul.stats.sl, "#E53935"],
          ] as const).map(([key, name, count, color]) => {
            const pct = pctOf(count, ul.stats.total);
            return (
              <span key={key} className="whitespace-nowrap" data-testid={`chart-ultra-row-${key}`}>
                <span style={{ color }}>{name}</span>
                {` ${count} `}
                <span className="text-muted-foreground">{pct === null ? "—" : `${pct}%`}</span>
              </span>
            );
          })}
          <span className="whitespace-nowrap" data-testid="chart-ultra-total">{`${t.chart.ultraTable.total} ${ul.stats.total}`}</span>
          <span className="whitespace-nowrap font-bold" data-testid="chart-ultra-winrate">
            {`${t.chart.ultraTable.winRate} ${(() => {
              const p = pctOf(ul.stats.tp1, ul.stats.total);
              return p === null ? "—" : `${p}%`;
            })()}`}
          </span>
        </div>
      )}
      <div className="relative">
      {overlayLegend}
      {selectedBar}
      {priceZoom !== 1 && (
        <button
          type="button"
          onClick={() => setPriceZoom(1)}
          aria-label={t.chart.priceAutoHint}
          title={t.chart.priceAutoHint}
          data-testid="chart-price-auto"
          className="absolute right-1 top-1 z-10 rounded border border-border bg-background/80 px-1.5 py-0.5 text-[10px] text-foreground"
        >
          {t.chart.priceAuto}
        </button>
      )}
      <svg
        ref={setSvgEl}
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label={t.chart.ariaLabel(pair)}
        onMouseMove={handlePriceMove}
        onMouseLeave={clearHover}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        // (#160: not while a drawing is being put down, where two clicks are two points)
        onDoubleClick={interactive ? () => { if (draw && (tool || draftRef.current || Date.now() - pointPutAt.current < 700)) return; setView(null); setPriceZoom(1); } : undefined}
        // a drag sideways moves the bars, up and down still scrolls the
        // page; in full screen every gesture is the chart's
        // #160: while drawing, or with a drawing selected, every touch is the
        // chart's (a finger drawing up or down does not scroll the page)
        style={interactive ? { touchAction: full || (draw && (tool || selectedId)) ? "none" : "pan-y", cursor: draw && tool ? "crosshair" : zoomed ? "grab" : undefined, WebkitTouchCallout: "none" } : undefined}
        data-testid="chart-price"
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={PAD_LEFT} y={PAD_TOP} width={Math.max(0, W - PAD_RIGHT - PAD_LEFT)} height={Math.max(0, H - PAD_TOP - PAD_BOTTOM)} />
          </clipPath>
        </defs>
        {/* The cloud price is actually inside, as a band rather than a line —
            a zone drawn as a rule reads as a level, which it is not. */}
        {band && Number.isFinite(band.top) && Number.isFinite(band.bottom) && (
          <rect
            x={PAD_LEFT}
            y={Math.min(y(band.top), y(band.bottom))}
            width={Math.max(0, W - PAD_RIGHT - PAD_LEFT)}
            height={Math.abs(y(band.top) - y(band.bottom))}
            fill={COLORS.text}
            opacity="0.09"
          />
        )}

        {/* recessive grid + price axis (#118: dotted, and a vertical line at
            each time label, as TradingView draws them) */}
        {timeIdx.map((i) => (
          <line
            key={`vgrid-${i}`}
            x1={x(i)} x2={x(i)}
            y1={PAD_TOP} y2={H - PAD_BOTTOM}
            stroke={COLORS.grid} strokeWidth="0.6" strokeDasharray="2 3" opacity="0.8"
          />
        ))}
        {gridPrices.map((p, i) => (
          <g key={i}>
            <line
              x1={PAD_LEFT} x2={W - PAD_RIGHT}
              y1={y(p)} y2={y(p)}
              stroke={COLORS.grid} strokeWidth="0.6" strokeDasharray="2 3" opacity="0.8"
            />
            <text
              x={AXIS_X} y={y(p) + 3}
              fontSize={labelSize} fill={COLORS.text} fontFamily="monospace"
            >
              {p.toFixed(decimals)}
            </text>
          </g>
        ))}

        {/* #122: the Weighted Volume Profile — a bar per price row from the
            first candle it reads, bullish then bearish, as long as the row
            is full (1 to 50 candles), and the Point Of Control's line from
            the end of the fullest row to the right edge. Under the candles
            and see-through, where the original's opaque boxes sit on top;
            #123: in FVG Crossfire's colours, the two being one indicator. */}
        {vp && (
          <g data-testid="chart-vp" clipPath={`url(#${clipId})`}>
            {vp.rows.map((r, k) => {
              if (r.total <= 0) return null;
              const yTop = y(r.top - vp.gap / 2);
              const h = Math.max(1, y(r.bottom + vp.gap / 2) - yTop);
              const xMid = x(r.start + r.bullSize);
              return (
                <g key={`vp-${k}`}>
                  {r.bullSize > 0 && (
                    <rect
                      x={x(r.start)} y={yTop} width={Math.max(0.5, xMid - x(r.start))} height={h}
                      fill={COLORS.fvgBull} opacity="0.3"
                      data-testid="chart-vp-row" data-side="bull"
                    />
                  )}
                  {r.bearSize > 0 && (
                    <rect
                      x={xMid} y={yTop} width={Math.max(0.5, x(r.end) - xMid)} height={h}
                      fill={COLORS.fvgBear} opacity="0.3"
                      data-testid="chart-vp-row" data-side="bear"
                    />
                  )}
                </g>
              );
            })}
            {vp.poc && (
              <line
                x1={x(vp.rows[vp.poc.row].end)} x2={W - PAD_RIGHT}
                y1={y(vp.poc.price)} y2={y(vp.poc.price)}
                stroke={prefs.theme === "light" ? COLORS.pocLight : COLORS.poc} strokeWidth={2 * fs}
                data-testid="chart-vp-poc" data-price={vp.poc.price}
              />
            )}
          </g>
        )}

        {/* #115: the SAR as a band — from the SAR outward, away from
            price — green while it is under price, red while over it */}
        {cloud.runs.length > 0 && sar && (
          <g data-testid="chart-cloud" clipPath={`url(#${clipId})`}>
            {cloud.runs.map((r) => {
              const away = r.below ? -1 : 1;
              // half a bar past each end, so a run of one bar still shows
              const cols: Array<[number, number]> = [[x(r.from) - slot / 2, r.from]];
              for (let i = r.from; i <= r.to; i++) cols.push([x(i), i]);
              cols.push([x(r.to) + slot / 2, r.to]);
              const inner = cols.map(([cx, i]) => `${cx.toFixed(1)},${y(sar[i] as number).toFixed(1)}`);
              const outer = cols.map(([cx, i]) => `${cx.toFixed(1)},${y((sar[i] as number) + away * CLOUD_ATR * cloud.atr[i]).toFixed(1)}`).reverse();
              const color = r.below ? COLORS.up : COLORS.down;
              return (
                <g key={`cloud-${r.from}`} data-side={r.below ? "below" : "above"}>
                  <polygon points={[...inner, ...outer].join(" ")} fill={color} opacity="0.16" />
                  <polyline points={inner.join(" ")} fill="none" stroke={color} strokeWidth="1.1" opacity="0.55" />
                </g>
              );
            })}
          </g>
        )}

        {/* #121: FVG Crossfire's zones — each state of a chain as a box from
            where it began to where it flipped (or to the newest candle while
            live), faded once a close went through it — and the funnel from
            the older gap each chain grew out of */}
        {fvgcf && fvgcf.segments.length > 0 && (
          <g data-testid="chart-fvgcf" clipPath={`url(#${clipId})`}>
            {fvgcf.segments.map((sg, k) => {
              const color = sg.dir === 1 ? COLORS.fvgBull : COLORS.fvgBear;
              const x0 = x(sg.from);
              const x1 = x(sg.to ?? lastIdx);
              const funnel = sg.funnel;
              return (
                <g key={`fz-${k}`}>
                  {funnel && (
                    <polygon
                      points={`${x(funnel.topBar).toFixed(1)},${y(funnel.top).toFixed(1)} ${x0.toFixed(1)},${y(sg.top).toFixed(1)} ${x0.toFixed(1)},${y(sg.bottom).toFixed(1)} ${x(funnel.bottomBar).toFixed(1)},${y(funnel.bottom).toFixed(1)}`}
                      fill={funnel.dir === 1 ? COLORS.fvgBull : COLORS.fvgBear}
                      opacity={sg.done ? 0.04 : 0.14}
                      data-testid="chart-fvgcf-funnel"
                    />
                  )}
                  {/* the prices are the original's; on a chart this small a
                      band a few pips wide is a line, so it is drawn at least
                      2 high, and a live one gets an edge to be seen by */}
                  <rect
                    x={x0}
                    y={Math.min(y(sg.top), (y(sg.top) + y(sg.bottom)) / 2 - 1)}
                    width={Math.max(1, x1 - x0)}
                    height={Math.max(2, y(sg.bottom) - y(sg.top))}
                    fill={color}
                    opacity={sg.done ? 0.1 : sg.active ? 0.28 : 0.2}
                    stroke={sg.active && !sg.done ? color : "none"}
                    strokeOpacity={0.7}
                    strokeWidth={0.8}
                    data-testid="chart-fvgcf-zone"
                    data-dir={sg.dir === 1 ? "bull" : "bear"}
                    data-live={sg.active && !sg.done ? "1" : "0"}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* #385: AMD Po3's boxes — accumulation (blue, dashed), the sweep
            (orange; solid once the price came back) and distribution (green),
            in the original's colours; older cycles outlined, as it does */}
        {amd && amd.boxes.length > 0 && (
          <g data-testid="chart-amdpo3-boxes" clipPath={`url(#${clipId})`}>
            {amd.boxes.map((b, k) => {
              const l = b.left - amd.off;
              const r = b.right - amd.off;
              if (r < from - 1 || l > to + ahead) return null;
              const x0 = x(l);
              const top = y(b.top);
              return (
                <rect
                  key={`ab-${k}`}
                  x={x0}
                  y={top}
                  width={Math.max(1, x(r) - x0)}
                  height={Math.max(1, y(b.bottom) - top)}
                  fill={pineCss(b.bg)}
                  stroke={pineCss(b.border)}
                  strokeWidth={b.borderWidth}
                  strokeDasharray={b.borderStyle === "dashed" ? "4 3" : b.borderStyle === "dotted" ? "1 2" : undefined}
                  data-testid="chart-amdpo3-box"
                />
              );
            })}
          </g>
        )}

        {/* #119: the SPECTRA-style trend cloud — between the smoothed price
            and its Supertrend line, green while up, red while down */}
        {kst && kstRuns.length > 0 && (
          <g data-testid="chart-kalman-cloud" clipPath={`url(#${clipId})`}>
            {kstRuns.map((r) => {
              const cols: number[] = [];
              for (let i = r.from; i <= r.to; i++) if (kst.mid[i] !== null && kst.line[i] !== null) cols.push(i);
              if (cols.length < 2) return null;
              const top = cols.map((i) => `${x(i).toFixed(1)},${y(kst.mid[i] as number).toFixed(1)}`);
              const bottom = cols.map((i) => `${x(i).toFixed(1)},${y(kst.line[i] as number).toFixed(1)}`).reverse();
              return (
                <polygon key={`kc-${r.from}`} points={[...top, ...bottom].join(" ")} fill={r.up ? COLORS.up : COLORS.down} opacity="0.1" />
              );
            })}
          </g>
        )}

        {/* #136: SuperTrend's highlight — between its line and ohlc4, green
            while up, red while down (the original's fills, 90% transparent) */}
        {st && stRuns.length > 0 && (
          <g data-testid="chart-supertrend-fill" clipPath={`url(#${clipId})`}>
            {stRuns.map((r) => {
              const cols: number[] = [];
              for (let i = Math.max(r.from, from); i <= Math.min(r.to, to - 1); i++) cols.push(i);
              if (cols.length < 2) return null;
              const mid = (i: number) => (candles[i].open + candles[i].high + candles[i].low + candles[i].close) / 4;
              const top = cols.map((i) => `${x(i).toFixed(1)},${y(mid(i)).toFixed(1)}`);
              const bottom = cols.map((i) => `${x(i).toFixed(1)},${y(st.line[i] as number).toFixed(1)}`).reverse();
              return <polygon key={`sf-${r.from}`} points={[...top, ...bottom].join(" ")} fill={r.up ? COLORS.up : COLORS.down} opacity="0.1" />;
            })}
          </g>
        )}

        {/* #115: each position, green from entry to target and red from
            entry to stop, with its entry line; and a faint line on the bar
            each signal fired on */}
        {positionRows.map((p) => {
          const x0 = x(p.from);
          const w = Math.max(1, x(p.to) - x0);
          const open = p.outcome === "open";
          return (
            <g key={`pos-${p.key}`} data-testid={`chart-position-${p.side}-${p.outcome}`} clipPath={`url(#${clipId})`}>
              <rect x={x0} y={Math.min(y(p.entry), y(p.target))} width={w} height={Math.abs(y(p.entry) - y(p.target))} fill={COLORS.tp} opacity={open ? 0.24 : 0.16} />
              <rect x={x0} y={Math.min(y(p.entry), y(p.stop))} width={w} height={Math.abs(y(p.entry) - y(p.stop))} fill={COLORS.sl} opacity={open ? 0.24 : 0.16} />
              <line x1={x0} x2={x0 + w} y1={y(p.target)} y2={y(p.target)} stroke={COLORS.tp} strokeWidth="0.8" opacity="0.6" />
              <line x1={x0} x2={x0 + w} y1={y(p.stop)} y2={y(p.stop)} stroke={COLORS.sl} strokeWidth="0.8" opacity="0.6" />
              <line x1={x0} x2={x0 + w} y1={y(p.entry)} y2={y(p.entry)} stroke={COLORS.text} strokeWidth="0.8" opacity="0.7" />
            </g>
          );
        })}
        {positions && ov.positions && shown.map((f) => (
          <line
            key={`sig-${f.side}-${f.idx}-${f.ga ? "ga" : "base"}`}
            data-testid="chart-signal-line"
            x1={x(f.idx)} x2={x(f.idx)}
            y1={PAD_TOP} y2={H - PAD_BOTTOM}
            stroke={f.side === "BUY" ? COLORS.up : COLORS.down}
            strokeWidth="1"
            opacity="0.22"
          />
        ))}

        {/* crosshair */}
        {hover !== null && hovered && (
          <line
            x1={x(hover)} x2={x(hover)}
            y1={PAD_TOP} y2={H - PAD_BOTTOM}
            stroke={COLORS.text} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.7"
          />
        )}

        {/* #124: Zone Shift's band — the top and bottom solid, the midline
            and the trend initiation level dashed (the original draws them
            on every other candle), in the chart's foreground colour */}
        {zs && (
          <g data-testid="chart-zoneshift" clipPath={`url(#${clipId})`}>
            {(["top", "bot"] as const).map((k) => {
              const vals = zs[k];
              let d = "";
              let pen = false;
              for (let i = Math.max(0, from - 1); i < Math.min(candles.length, to + 1); i++) {
                const v = vals[i + zs.off];
                if (v === null) {
                  pen = false;
                  continue;
                }
                d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
                pen = true;
              }
              return d ? <path key={k} d={d} fill="none" stroke={COLORS.zsLine} strokeWidth={fs} opacity="0.75" data-testid={`chart-zoneshift-${k}`} /> : null;
            })}
            {(["mid", "level"] as const).map((k) => {
              const vals = zs[k];
              let d = "";
              for (let i = Math.max(1, from - 1); i < Math.min(candles.length, to + 1); i++) {
                const g = i + zs.off;
                const a = vals[g - 1];
                const b = vals[g];
                // a segment is drawn in the colour of the candle it ends on:
                // every other one (Pine's `bar_index % 2 == 0`)
                if (a === null || b === null || g % 2 !== 0) continue;
                d += `M${x(i - 1).toFixed(1)},${y(a).toFixed(1)} L${x(i).toFixed(1)},${y(b).toFixed(1)} `;
              }
              return d ? <path key={k} d={d} fill="none" stroke={COLORS.zsLine} strokeWidth={fs} opacity="0.75" data-testid={`chart-zoneshift-${k}`} /> : null;
            })}
          </g>
        )}

        {/* #129: Dow theory — the higher timeframes' levels dashed (their
            key level bolder), the chart's own swings joined, and its key
            level from its swing to the right edge (dashed once broken) */}
        {dowDraw && (
          <g data-testid="chart-dow" clipPath={`url(#${clipId})`}>
            {dowHigher.map((r) => (
              <line
                key={`dh-${r.tf}-${r.kind}`}
                data-testid={`chart-dow-higher-${r.tf}-${r.kind}`}
                x1={PAD_LEFT} x2={W - PAD_RIGHT}
                y1={y(r.price)} y2={y(r.price)}
                stroke={dowColor(r.kind)}
                strokeWidth={(r.key ? 1.2 : 0.8) * fs}
                strokeDasharray={r.key ? "6 3" : "2 3"}
                opacity={r.key ? 0.85 : 0.55}
              />
            ))}
            {dowZigzag && (
              <path d={dowZigzag} fill="none" stroke={COLORS.zsLine} strokeWidth={fs} opacity="0.45" data-testid="chart-dow-zigzag" />
            )}
            {dowDraw.key && (
              <line
                data-testid={`chart-dow-key-${dowDraw.key.kind}`}
                x1={x(dowDraw.key.i)} x2={W - PAD_RIGHT}
                y1={y(dowDraw.key.price)} y2={y(dowDraw.key.price)}
                stroke={dowColor(dowDraw.key.kind)} strokeWidth={1.4 * fs}
                strokeDasharray={dowDraw.key.broken ? "4 2" : undefined}
                opacity="0.9"
              />
            )}
          </g>
        )}

        {/* candles — #116: those on screen (#124: in Zone Shift's trend
            colour while it is on, as the original paints them; #137: UT
            Bot's green or red first while it is on, as its barcolor) */}
        {/* #393: the owner's ③ under the candles — each band from its first
            touch to the right edge (its label over the candles, below) */}
        {srBands && srBands.length > 0 && (
          <g data-testid="chart-srzones" clipPath={`url(#${clipId})`}>
            {srBands.map((z, k) => {
              const first = z.touches[0].i;
              if (first >= to) return null;
              const left = Math.max(PAD_LEFT, x(Math.max(first, from)) - slot / 2);
              const right = PAD_LEFT + barsW;
              const yHi = y(z.hi);
              const yLo = y(z.lo);
              // a band thinner than 2fs grows around its middle, so it stays on its price
              const h = Math.max(2 * fs, yLo - yHi);
              const top = (yHi + yLo) / 2 - h / 2;
              return (
                <g key={`sr-${k}`} data-testid="chart-srzone">
                  <title>
                    {t.chart.srZoneTitle(z.lo.toFixed(decimals), z.hi.toFixed(decimals), z.highs, z.touches.length - z.highs, z.dates)}
                  </title>
                  <rect x={left} y={top} width={Math.max(0, right - left)} height={h} fill={SR_BLUE} fillOpacity="0.14" stroke={SR_BLUE} strokeOpacity="0.55" strokeWidth={1 * fs} strokeDasharray="4 3" />
                </g>
              );
            })}
          </g>
        )}
        {/* #150: Ichimoku under the candles — the cloud between the leading
            spans (green while span 1 is on top, red otherwise), then its lines */}
        {ichi && (() => {
          const lo = Math.max(1, from - 1);
          const hi = Math.min(candles.length, to + 1);
          let upD = "";
          let downD = "";
          for (let i = lo; i < hi; i++) {
            const [a0, b0, a1, b1] = [ichi.spanA[i - 1], ichi.spanB[i - 1], ichi.spanA[i], ichi.spanB[i]];
            if (a0 === null || b0 === null || a1 === null || b1 === null) continue;
            const seg = `M${x(i - 1).toFixed(1)},${y(a0).toFixed(1)} L${x(i).toFixed(1)},${y(a1).toFixed(1)} L${x(i).toFixed(1)},${y(b1).toFixed(1)} L${x(i - 1).toFixed(1)},${y(b0).toFixed(1)} Z `;
            if (a1 >= b1) upD += seg;
            else downD += seg;
          }
          const pathOf = (values: Array<number | null>) => {
            let d = "";
            let pen = false;
            for (let i = Math.max(0, from - 1); i < hi; i++) {
              const v = values[i];
              if (v === null || v === undefined || !Number.isFinite(v)) {
                pen = false;
                continue;
              }
              d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
              pen = true;
            }
            return d;
          };
          const lines: Array<[string, Array<number | null>, string]> = [
            ["spanA", ichi.spanA, ICHIMOKU_COLORS.spanA],
            ["spanB", ichi.spanB, ICHIMOKU_COLORS.spanB],
            ["lagging", ichi.lagging, ICHIMOKU_COLORS.lagging],
            ["base", ichi.base, ICHIMOKU_COLORS.base],
            ["conversion", ichi.conversion, ICHIMOKU_COLORS.conversion],
          ];
          return (
            <g data-testid="chart-ichimoku" clipPath={`url(#${clipId})`}>
              {upD && <path d={upD} fill={ICHIMOKU_COLORS.cloudUp} opacity="0.14" data-testid="chart-ichimoku-cloud-up" />}
              {downD && <path d={downD} fill={ICHIMOKU_COLORS.cloudDown} opacity="0.14" data-testid="chart-ichimoku-cloud-down" />}
              {lines.map(([k, values, color]) => {
                const d = pathOf(values);
                return d ? <path key={k} d={d} fill="none" stroke={color} strokeWidth={1.1 * fs} opacity="0.9" data-testid={`chart-ichimoku-${k}`} /> : null;
              })}
            </g>
          );
        })()}

        {/* #392: the owner's video's similar-past forecast — from the newest
            closed candle's close, one bar slot per bar ahead: the grey
            dotted centre (the median of the places' paths), the green top and
            the red bottom (their highest and lowest), green filled between
            the top and the centre, red between the centre and the bottom, as
            the video draws them; only while the newest bar is on screen */}
        {af && af.f && to >= n && (() => {
          const f = af.f;
          const pts = (vs: number[]) => vs.map((v, h) => `${x(af.anchor + h).toFixed(1)},${y(v).toFixed(1)}`);
          const line = (vs: number[]) => `M${pts(vs).join(" L")}`;
          return (
            <g data-testid="chart-analog" clipPath={`url(#${clipId})`}>
              <title>
                {t.chart.analogTitle(
                  f.mid[ANALOG.horizon].toFixed(decimals),
                  f.up[ANALOG.horizon].toFixed(decimals),
                  f.lo[ANALOG.horizon].toFixed(decimals),
                  ANALOG.horizon,
                  af.near.map((d) => formatJst(parseUtcCandleTime(d), t.intlLocale, { withTime: true, withYear: true })),
                  f.places.length,
                  af.searched,
                )}
              </title>
              <polygon points={[...pts(f.up), ...pts(f.mid).reverse()].join(" ")} fill={COLORS.up} opacity="0.14" data-testid="chart-analog-up-area" />
              <polygon points={[...pts(f.mid), ...pts(f.lo).reverse()].join(" ")} fill={COLORS.down} opacity="0.14" data-testid="chart-analog-down-area" />
              <path d={line(f.up)} fill="none" stroke={COLORS.up} strokeWidth={1.1 * fs} strokeDasharray="4 3" opacity="0.9" data-testid="chart-analog-up" />
              <path d={line(f.lo)} fill="none" stroke={COLORS.down} strokeWidth={1.1 * fs} strokeDasharray="4 3" opacity="0.9" data-testid="chart-analog-down" />
              <path d={line(f.mid)} fill="none" stroke={ANALOG_MID} strokeWidth={1.3 * fs} strokeDasharray="1.5 2.5" data-testid="chart-analog-mid" />
            </g>
          );
        })()}

        <g data-testid="chart-candles">
        {candles.map((c, i) => {
          if (!onScreen(i)) return null;
          const up = c.close >= c.open;
          const utSide = ut ? ut.side[i] : null;
          // #145: Q-Trend's colour (green after its buy, red otherwise, as
          // the original's barcolor), under UT Bot's and over Zone Shift's
          const qtSide = qt && ov.qTrend ? qt.trend[i] ?? null : null;
          // #176: the Zero-lag TEMA's (its barcolor) over them all
          const zltSide = zlt ? zlt.side[i] ?? null : null;
          const color = zltSide !== null
            ? (zltSide === 1 ? ZLT_COLORS.up : ZLT_COLORS.down)
            : utSide !== null
            ? (utSide === 1 ? COLORS.up : COLORS.down)
            : qtSide !== null
              ? (qtSide === 1 ? COLORS.up : COLORS.down)
              : zs ? (zs.up[i + zs.off] ? COLORS.zsUp : COLORS.zsDown) : up ? COLORS.up : COLORS.down;
          const bodyTop = y(Math.max(c.open, c.close));
          const bodyH = Math.max(1, Math.abs(y(c.open) - y(c.close)));
          return (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(c.high)} y2={y(c.low)} stroke={color} strokeWidth="1" />
              <rect
                x={x(i) - bodyW / 2} y={bodyTop}
                width={bodyW} height={bodyH}
                fill={color} rx="1"
              />
            </g>
          );
        })}
        </g>

        {/* #115: from the entry to where each position ended (the price
            now while it is open), and an × there: TP, SL, or neither */}
        {positionRows.map((p) => {
          const x0 = x(p.from);
          const x1 = x(p.to);
          const ex = y(p.exit);
          const color = exitColor(p.outcome);
          const s = (narrow ? 3 : 3.5) * fs;
          // the label on the far side of the × from the entry
          const ty = p.exit >= p.entry ? ex - s - 2 : ex + s + 7 * fs;
          return (
            <g key={`exit-${p.key}`} data-testid={`chart-exit-${p.outcome}`} clipPath={`url(#${clipId})`}>
              <line x1={x0} y1={y(p.entry)} x2={x1} y2={ex} stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.8" />
              {p.outcome !== "open" && (
                <>
                  <path d={`M${x1 - s},${ex - s} L${x1 + s},${ex + s} M${x1 - s},${ex + s} L${x1 + s},${ex - s}`} stroke={color} strokeWidth="1.6" />
                  <text x={x1} y={ty} fontSize={(narrow ? 6.5 : 7.5) * fs} fontWeight="700" fontFamily="monospace" textAnchor="middle" fill={color}>
                    {t.chart.exitMark[p.outcome]}
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* #121: FVG Crossfire's marks — the stars on each live zone's edge at
            the newest candle (under a bullish zone, over a bearish one) and
            an arrow on each retest (▲ under the candle for a bullish zone,
            ▼ over it for a bearish one) */}
        {fvgcf && (
          <g clipPath={`url(#${clipId})`}>
            {/* arrows stay with a frozen state of a chain until the chain is
                finished, as the original's labels do; stars only on the live one */}
            {fvgcf.segments.filter((sg) => !sg.done).map((sg, k) => {
              const color = sg.dir === 1 ? COLORS.fvgBull : COLORS.fvgBear;
              const size = labelSize + 1;
              return (
                <g key={`fs-${k}`}>
                  {sg.active && (
                    <text
                      x={x(lastIdx)}
                      y={sg.dir === 1 ? y(sg.bottom) + size + 1 : y(sg.top) - 3}
                      fontSize={size}
                      textAnchor="end"
                      fill={color}
                      data-testid="chart-fvgcf-stars"
                    >
                      {starText(sg.flips)}
                    </text>
                  )}
                  {sg.retests.filter(onScreen).map((i) => {
                    const c = candles[i];
                    const bull = sg.dir === 1;
                    return (
                      <text
                        key={`fr-${i}`}
                        x={x(i)}
                        y={bull ? y(c.low) + labelSize + 3 : y(c.high) - 3}
                        fontSize={labelSize - 1}
                        textAnchor="middle"
                        fill={color}
                        data-testid={`chart-fvgcf-retest-${bull ? "bull" : "bear"}`}
                      >
                        {bull ? "▲" : "▼"}
                      </text>
                    );
                  })}
                </g>
              );
            })}
          </g>
        )}

        {/* #385: AMD Po3's reference entry (dotted), stop (red) and target
            (green, dashed; solid teal once reached), each with its price to
            the right, and its labels — M at the sweep's tip, D ▲ / D ▼ where
            the trade opened (its numbers on hover), the outcome in R, and
            EXPIRED / BREAKOUT / NEWS BAR / 2-SIDE where a range ended */}
        {amd && (amd.lines.length > 0 || amd.labels.length > 0) && (
          <g data-testid="chart-amdpo3-marks" clipPath={`url(#${clipId})`}>
            {amd.lines.map((ln, k) => {
              const a = ln.x1 - amd.off;
              const b = ln.x2 - amd.off;
              if (b < from - 1 || a > to + ahead) return null;
              return (
                <line
                  key={`al-${k}`}
                  x1={x(a)}
                  x2={x(b)}
                  y1={y(ln.y1)}
                  y2={y(ln.y2)}
                  stroke={pineCss(ln.color)}
                  strokeWidth={ln.width}
                  strokeDasharray={ln.style === "dashed" ? "5 3" : ln.style === "dotted" ? "1.5 2" : undefined}
                  data-testid="chart-amdpo3-line"
                />
              );
            })}
            {amd.labels.map((lb, k) => amdLabel(lb, k))}
          </g>
        )}

        {/* #124: Zone Shift's retests — a diamond under the candle in an
            uptrend, over it in a downtrend, in the trend's colour */}
        {zs && (
          <g clipPath={`url(#${clipId})`}>
            {zs.retests.map((r) => {
              const i = r.i - zs.off;
              if (!onScreen(i)) return null;
              const c = candles[i];
              const sz = (narrow ? 3.5 : 4) * fs;
              const cx = x(i);
              const cy = r.up ? y(c.low) + sz + 3 : y(c.high) - sz - 3;
              return (
                <path
                  key={`zr-${r.i}`}
                  d={`M${cx},${cy - sz} L${cx + sz},${cy} L${cx},${cy + sz} L${cx - sz},${cy} Z`}
                  fill={r.up ? COLORS.zsUp : COLORS.zsDown}
                  data-testid={`chart-zoneshift-retest-${r.up ? "up" : "down"}`}
                />
              );
            })}
          </g>
        )}

        {/* #129: Dow theory's level labels (each at the right end of its
            line), its swing labels (HH/HL up-coloured, LH/LL
            down-coloured), and ① on a first break, 確定 on the second, 取消
            when the old trend resumed first — under the candle for a break
            down, over it for a break up */}
        {dowDraw && (
          <g clipPath={`url(#${clipId})`} stroke="hsl(var(--background))" strokeWidth={2.5} strokeLinejoin="round" paintOrder="stroke">
            {dowLabels.map((r) => (
              <text
                key={r.id}
                data-testid={r.id}
                x={W - PAD_RIGHT - 2} y={r.ly}
                textAnchor="end" fontSize={r.bold ? labelSize : labelSize - 0.5} fontWeight={r.bold ? 700 : 400} fontFamily="monospace"
                fill={r.color}
              >
                {r.text}
              </text>
            ))}
            {dowDraw.swings.filter((sw) => sw.label !== null && onScreen(sw.i)).map((sw) => (
              <text
                key={`ds-${sw.i}-${sw.kind}`}
                x={x(sw.i)}
                y={sw.kind === "H" ? y(sw.price) - 3 : y(sw.price) + labelSize + 1}
                textAnchor="middle" fontSize={labelSize - 1} fontWeight="700" fontFamily="monospace"
                fill={sw.label === "HH" || sw.label === "HL" ? COLORS.up : COLORS.down}
                data-testid={`chart-dow-swing-${sw.label}`}
              >
                {sw.label}
              </text>
            ))}
            {dowDraw.events.filter((e) => onScreen(e.i)).map((e) => {
              const c = candles[e.i];
              const below = e.dir === "down";
              const color = e.kind === "cancel" ? COLORS.text : e.dir === "up" ? COLORS.up : COLORS.down;
              const size = e.kind === "break1" ? labelSize + 2 : labelSize;
              return (
                <text
                  key={`de-${e.i}-${e.kind}`}
                  x={x(e.i)}
                  y={below ? y(c.low) + size + 3 + (labelSize + 1) : y(c.high) - 4 - (labelSize + 1)}
                  textAnchor="middle" fontSize={size} fontWeight="700" fill={color}
                  data-testid={`chart-dow-${e.kind}-${e.dir}`}
                >
                  <title>{t.chart.dowEventTitle(e.kind, e.dir, e.level.toFixed(decimals))}</title>
                  {e.kind === "break1" ? t.chart.dowBreak1 : e.kind === "confirm" ? t.chart.dowConfirm : t.chart.dowCancel}
                </text>
              );
            })}
          </g>
        )}

        {/* #131: the Pro-style score's signals — a ringed P under the candle
            for a buy, over it for a sell (a row further out where a GA label
            sits on the same bar) */}
        {gp && (
          <g clipPath={`url(#${clipId})`}>
            {gp.signals.filter((sg) => onScreen(sg.i)).map((sg) => {
              const c = candles[sg.i];
              const buy = sg.side === "BUY";
              const r = (narrow ? 5 : 5.5) * fs;
              const gaHere = ov.signals && flags.some((f) => f.idx === sg.i && f.side === sg.side);
              const away = r + 3 + (gaHere ? labelH + 4 : 0);
              const cx = x(sg.i);
              const cy = buy ? y(c.low) + away : y(c.high) - away;
              const color = buy ? COLORS.up : COLORS.down;
              return (
                <g key={`gp-${sg.i}`} data-testid={`chart-gainzpro-signal-${sg.side}`}>
                  <title>{t.chart.gainzProTitle(sg.side, Math.round(sg.score * 100), Math.round(sg.rank * 100))}</title>
                  <circle cx={cx} cy={cy} r={r} fill="hsl(var(--background))" stroke={color} strokeWidth={1.3} />
                  <text x={cx} y={cy + r * 0.45} textAnchor="middle" fontSize={r * 1.3} fontWeight="700" fill={color}>P</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #119: the SPECTRA-style Supertrend line, and a triangle on each
            closed bar where it turned and RSI agreed (▲ up under the low,
            ▼ down over the high) */}
        {kst && kstRuns.length > 0 && (
          <g data-testid="chart-kalman" clipPath={`url(#${clipId})`}>
            {kstRuns.map((r) => {
              // broken where the trend turns, as TradingView draws it
              let d = "";
              for (let i = r.from; i <= r.to; i++) {
                d += `${i === r.from ? "M" : "L"}${x(i).toFixed(1)},${y(kst.line[i] as number).toFixed(1)} `;
              }
              return (
                <path key={`kl-${r.from}`} d={d} fill="none" stroke={r.up ? COLORS.up : COLORS.down} strokeWidth={full ? 2 : 1.6} data-testid="chart-kalman-line" />
              );
            })}
            {kst.flips.filter((f) => f.passed && onScreen(f.i)).map((f) => {
              const c = candles[f.i];
              const buy = f.side === "BUY";
              const cx = x(f.i);
              const sz = (narrow ? 4 : 4.5) * fs;
              const cy = buy ? y(c.low) + sz + 3 : y(c.high) - sz - 3;
              const color = buy ? COLORS.up : COLORS.down;
              return (
                <g key={`kf-${f.i}`} data-testid={`chart-kalman-signal-${f.side}`}>
                  <title>{`SPECTRA ${f.side}${f.rsi !== null ? ` · RSI ${f.rsi.toFixed(1)}` : ""}`}</title>
                  <polygon
                    points={buy
                      ? `${cx},${cy - sz} ${cx - sz},${cy + sz * 0.8} ${cx + sz},${cy + sz * 0.8}`
                      : `${cx},${cy + sz} ${cx - sz},${cy - sz * 0.8} ${cx + sz},${cy - sz * 0.8}`}
                    fill={color}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* #136: SuperTrend's line (green under the price while up, red over
            it while down), and where it turned a dot on the line with a
            "Buy" label under it or a "Sell" label over it, as the original */}
        {st && stRuns.length > 0 && (
          <g data-testid="chart-supertrend" clipPath={`url(#${clipId})`}>
            {stRuns.map((r) => {
              let d = "";
              for (let i = Math.max(r.from, from); i <= Math.min(r.to, to - 1); i++) {
                d += `${d === "" ? "M" : "L"}${x(i).toFixed(1)},${y(st.line[i] as number).toFixed(1)} `;
              }
              return d === "" ? null : (
                <path key={`sl-${r.from}`} d={d} fill="none" stroke={r.up ? COLORS.up : COLORS.down} strokeWidth={full ? 2.2 : 1.8} data-testid="chart-supertrend-line" />
              );
            })}
            {st.signals.filter((s) => onScreen(s.i)).map((s) => {
              const buy = s.side === "BUY";
              const cx = x(s.i);
              const cy = y(s.price);
              const color = buy ? COLORS.up : COLORS.down;
              const text = buy ? "Buy" : "Sell";
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const w = text.length * fsz * 0.62 + 6;
              const h = fsz + 5;
              const ty = buy ? cy + 5 : cy - 5 - h;
              return (
                <g key={`ss-${s.i}`} data-testid={`chart-supertrend-signal-${s.side}`}>
                  <title>{`SuperTrend ${text}`}</title>
                  <circle cx={cx} cy={cy} r={2.4 * fs} fill={color} />
                  <polygon points={buy ? `${cx},${cy + 2} ${cx - 3},${ty} ${cx + 3},${ty}` : `${cx},${cy - 2} ${cx - 3},${ty + h} ${cx + 3},${ty + h}`} fill={color} />
                  <rect x={cx - w / 2} y={ty} width={w} height={h} rx="2" fill={color} />
                  <text x={cx} y={ty + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill="#fff" fontWeight="600">{text}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #145: Q-Trend's line (3 wide in the original), each stretch in the
            colour of the bar it ends on, and its BUY / SELL / STRONG labels
            (under the candle for a buy, over it for a sell) */}
        {qt && ov.qTrend && (
          <g data-testid="chart-qtrend" clipPath={`url(#${clipId})`}>
            {(() => {
              const runs: Array<{ up: boolean; d: string }> = [];
              for (let i = Math.max(1, from - 1); i < Math.min(candles.length, to + 1); i++) {
                const a = qt.line[i - 1];
                const b = qt.line[i];
                if (a === null || b === null || a === undefined || b === undefined) continue;
                const upSeg = qt.trend[i] === 1;
                const seg = `M${x(i - 1).toFixed(1)},${y(a).toFixed(1)} L${x(i).toFixed(1)},${y(b).toFixed(1)} `;
                const lastRun = runs[runs.length - 1];
                if (lastRun && lastRun.up === upSeg) lastRun.d += seg;
                else runs.push({ up: upSeg, d: seg });
              }
              return runs.map((r, k) => (
                <path key={`qt-${k}`} d={r.d} fill="none" stroke={r.up ? COLORS.up : COLORS.down} strokeWidth={2.2 * fs} strokeLinecap="round" data-testid="chart-qtrend-line" />
              ));
            })()}
          </g>
        )}
        {/* #156: Q-Trend's newest signal with ULTRA's stop and targets
            (the owner's choice) — dotted, without ULTRA's bands: to the
            plot's right edge while open (its "Q" tags at the edge, laid out
            with ULTRA's), faint to the bar it ended on */}
        {qtBox && (
          <g data-testid="chart-qtrend-plan" data-side={qtBox.tr.side} data-open={qtBox.open ? "true" : "false"} opacity={qtBox.open ? 1 : 0.55}>
            <title>{t.chart.qtPlanTitle(qtBox.tr.side, qtBox.tr.entry.toFixed(decimals), priceOrNone(qtBox.tr.sl), qtBox.tr.tps.map(priceOrNone))}</title>
            <g clipPath={`url(#${clipId})`}>
              {qtBox.levels.map((l) => (
                <line key={l.key} x1={qtBox.x0} x2={qtBox.x1} y1={y(l.v)} y2={y(l.v)} stroke={l.color} strokeWidth={l.key === "entry" ? 1.2 : 1} strokeDasharray={l.dash} opacity="0.9" data-testid={`chart-qtrend-plan-${l.key}`} />
              ))}
            </g>
          </g>
        )}
        {qt && ov.qTrend && (
          <g data-testid="chart-qtrend-signals">
            {qt.signals.filter((sg) => onScreen(sg.i)).map((sg) => {
              const c = candles[sg.i];
              const cx = x(sg.i);
              const color = sg.side === "BUY" ? COLORS.up : COLORS.down;
              const text = sg.strong ? "STRONG" : sg.side;
              const fsz = qtFsz;
              const { top: ty, under, w, h } = qtPlaced.get(`qt-${sg.i}`)!;
              const tip = under ? y(c.low) + 2 : y(c.high) - 2;
              return (
                <g key={`qt-${sg.i}`} data-testid={`chart-qtrend-signal-${sg.side}${sg.strong ? "-strong" : ""}`}>
                  <title>{`Q-Trend ${sg.strong ? `STRONG ${sg.side}` : sg.side}`}</title>
                  <polygon points={under ? `${cx},${tip} ${cx - 3},${ty} ${cx + 3},${ty}` : `${cx},${tip} ${cx - 3},${ty + h} ${cx + 3},${ty + h}`} fill={color} />
                  <rect x={cx - w / 2} y={ty} width={w} height={h} rx="2" fill={color} />
                  <text x={cx} y={ty + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill="#fff" fontWeight="600">{text}</text>
                </g>
              );
            })}
          </g>
        )}
        {/* #145: the video's triple confirmation — Q-Trend, the BLSH line
            and the BLSH area agreeing — an outlined badge beyond Q-Trend's
            label (under for a buy, over for a sell) */}
        {triple && (
          <g data-testid="chart-qtblsh">
            {triple.filter((sg) => onScreen(sg.i)).map((sg) => {
              const cx = x(sg.i);
              const color = sg.side === "BUY" ? COLORS.up : COLORS.down;
              const text = `3✓ ${sg.side}`;
              const fsz = qtFsz;
              const { top: ty, w, h } = qtPlaced.get(`tc-${sg.i}`)!;
              return (
                <g key={`tc-${sg.i}`} data-testid={`chart-qtblsh-signal-${sg.side}`}>
                  <title>{t.chart.qtBlshTitle(sg.side)}</title>
                  <rect x={cx - w / 2} y={ty} width={w} height={h} rx={h / 2} fill="hsl(var(--background))" stroke={color} strokeWidth={1.4} />
                  <text x={cx} y={ty + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill={color} fontWeight="700">{text}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #151: the video's ULTRA — the newest signal's box (the entry in
            green, red to the stop, blue to TP3 with TP1 and TP2 dashed): while
            it is open, on to the plot's right edge with its prices there, as
            the video draws it; once ended, faint and to the bar it ended on.
            ★TP1–★TP3 on the bars that reached them, a small × where the stop
            came first, and its Buy ☆ / Sell ☆ labels (under the candle for a
            buy, over it for a sell) */}
        {ul && (
          <g data-testid="chart-ultra">
            {ulBox && (
              <g data-testid="chart-ultra-box" data-side={ulBox.tr.side} data-open={ulBox.open ? "true" : "false"} opacity={ulBox.open ? 1 : 0.55}>
                <title>{t.chart.ultraTitle(ulBox.tr.side, ulBox.tr.entry.toFixed(decimals), priceOrNone(ulBox.tr.sl), ulBox.tr.tps.map(priceOrNone))}</title>
                <g clipPath={`url(#${clipId})`}>
                  <rect x={ulBox.x0} width={ulBox.x1 - ulBox.x0} {...ulBox.band(ulBox.tr.entry, ulBox.tr.sl)} fill={ULTRA_COLORS.sl} opacity="0.14" />
                  <rect x={ulBox.x0} width={ulBox.x1 - ulBox.x0} {...ulBox.band(ulBox.tr.entry, ulBox.tr.tps[2])} fill={ULTRA_COLORS.tp} opacity="0.12" />
                  {ulBox.levels.map((l) => (
                    <line key={l.key} x1={ulBox.x0} x2={ulBox.x1} y1={y(l.v)} y2={y(l.v)} stroke={l.color} strokeWidth={l.key === "entry" ? 1.4 : 1} strokeDasharray={l.dash} opacity="0.9" />
                  ))}
                </g>
              </g>
            )}
            {ul.trades.flatMap((tr) => {
              const fsz = (narrow ? 6.5 : 7.5) * fs;
              const hits: Array<{ what: string; at: number; v: number; color: string }> = [
                ...tr.tpAt.map((at, k) => (at === null ? null : { what: `TP${k + 1}`, at, v: tr.tps[k], color: ULTRA_COLORS.tp })).filter((h): h is { what: string; at: number; v: number; color: string } => h !== null),
                ...(tr.result === "SL" && tr.slAt !== null ? [{ what: "SL", at: tr.slAt, v: tr.sl, color: ULTRA_COLORS.sl }] : []),
              ];
              return hits.filter((h) => onScreen(h.at)).map((h) => {
                if (h.what === "SL") {
                  const r = 3 * fs;
                  const [hx, hy] = [x(h.at), Math.min(Math.max(y(h.v), plotTop + r), plotBottom - r)];
                  return (
                    <g key={`uh-${tr.i}-SL`} data-testid="chart-ultra-hit-SL">
                      <title>{t.chart.ultraHit("SL", h.v.toFixed(decimals))}</title>
                      <path d={`M${hx - r},${hy - r} L${hx + r},${hy + r} M${hx - r},${hy + r} L${hx + r},${hy - r}`} stroke={h.color} strokeWidth={1.8 * fs} strokeLinecap="round" />
                    </g>
                  );
                }
                const text = `★${h.what}`;
                const w = text.length * fsz * 0.62 + 5;
                const hh = fsz + 4;
                const cy = Math.min(Math.max(y(h.v), plotTop + hh / 2), plotBottom - hh / 2);
                return (
                  <g key={`uh-${tr.i}-${h.what}`} data-testid={`chart-ultra-hit-${h.what}`}>
                    <title>{t.chart.ultraHit(h.what, h.v.toFixed(decimals))}</title>
                    <rect x={x(h.at) - w / 2} y={cy - hh / 2} width={w} height={hh} rx="2" fill={h.color} />
                    <text x={x(h.at)} y={cy + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill="#fff" fontWeight="700">{text}</text>
                  </g>
                );
              });
            })}
            {ul.trades.filter((tr) => onScreen(tr.i)).map((tr) => {
              const c = candles[tr.i];
              const cx = x(tr.i);
              const color = tr.side === "BUY" ? ULTRA_COLORS.buy : ULTRA_COLORS.sell;
              const fsz = qtFsz;
              const { top: ty, under, w, h } = qtPlaced.get(`ul-${tr.i}`)!;
              const tip = under ? y(c.low) + 2 : y(c.high) - 2;
              return (
                <g key={`ul-${tr.i}`} data-testid={`chart-ultra-signal-${tr.side}`}>
                  <title>{t.chart.ultraTitle(tr.side, tr.entry.toFixed(decimals), tr.sl.toFixed(decimals), tr.tps.map((v) => v.toFixed(decimals)))}</title>
                  <polygon points={under ? `${cx},${tip} ${cx - 3},${ty} ${cx + 3},${ty}` : `${cx},${tip} ${cx - 3},${ty + h} ${cx + 3},${ty + h}`} fill={color} />
                  <rect x={cx - w / 2} y={ty} width={w} height={h} rx="2" fill={color} />
                  <text x={cx} y={ty + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill="#fff" fontWeight="600">{tr.side === "BUY" ? "Buy ☆" : "Sell ☆"}</text>
                </g>
              );
            })}
            {/* the open trade's prices, over the labels so they stay readable */}
            {ulBox && ulBox.tags.map((g) => {
              const w = ulTagW(g.label);
              return (
                <g key={g.key} data-testid={`chart-ultra-tag-${g.key}`}>
                  <rect x={ulBox.x1 - w} y={g.cy - ulBox.tagH / 2} width={w} height={ulBox.tagH} rx="2" fill={g.color} />
                  <text x={ulBox.x1 - w / 2} y={g.cy + ulBox.fsz * 0.36} fontSize={ulBox.fsz} textAnchor="middle" fill="#fff" fontWeight="600">{g.label}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #156: the open Q-Trend trade's prices, outlined and "Q"-marked, in
            the column the ULTRA tags are laid out in */}
        {qtBox && qtBox.tags.length > 0 && (
          <g data-testid="chart-qtrend-plan-tags">
            {qtBox.tags.map((g) => {
              const w = ulTagW(g.label);
              return (
                <g key={g.key} data-testid={`chart-qtrend-tag-${g.key}`}>
                  <rect x={qtBox.x1 - w} y={g.cy - qtBox.tagH / 2} width={w} height={qtBox.tagH} rx="2" fill="hsl(var(--background))" fillOpacity="0.92" stroke={g.color} strokeWidth="1" />
                  <text x={qtBox.x1 - w / 2} y={g.cy + qtBox.fsz * 0.36} fontSize={qtBox.fsz} textAnchor="middle" fill={g.color} fontWeight="700">{g.label}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #143: EMA 50 (orange) and EMA 200 (purple) over the candles;
            #200: three lines at the numbers chosen (the third cyan) */}
        {emas && (
          <g data-testid="chart-ema" clipPath={`url(#${clipId})`}>
            {emas.lines.map((l) => {
              let d = "";
              let pen = false;
              for (let i = Math.max(0, from - 1); i < Math.min(candles.length, to + 1); i++) {
                const v = l.values[i + emas.off];
                if (v === null || !Number.isFinite(v)) {
                  pen = false;
                  continue;
                }
                d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
                pen = true;
              }
              return d ? <path key={l.key} d={d} fill="none" stroke={l.color} strokeWidth={1.5 * fs} opacity="0.9" data-testid={`chart-${l.key}-line`} /> : null;
            })}
          </g>
        )}
        {/* #176: the Zero-lag TEMA — the slow line (white on the dark
            background, as the original; the text colour on a light one) and
            the fast one, each stretch green while it is above the slow one */}
        {zlt && (() => {
          const lo = Math.max(1, from - 1);
          const hi = Math.min(candles.length, to + 1);
          let slowD = "";
          let upD = "";
          let downD = "";
          for (let i = lo; i < hi; i++) {
            const [s0, s1, f0, f1] = [zlt.slow[i - 1], zlt.slow[i], zlt.fast[i - 1], zlt.fast[i]];
            if (![s0, s1, f0, f1].every((v) => v !== undefined && Number.isFinite(v))) continue;
            slowD += `M${x(i - 1).toFixed(1)},${y(s0).toFixed(1)} L${x(i).toFixed(1)},${y(s1).toFixed(1)} `;
            const seg = `M${x(i - 1).toFixed(1)},${y(f0).toFixed(1)} L${x(i).toFixed(1)},${y(f1).toFixed(1)} `;
            if (f1 > s1) upD += seg;
            else downD += seg;
          }
          return (
            <g data-testid="chart-zltema" clipPath={`url(#${clipId})`}>
              {slowD && <path d={slowD} fill="none" stroke="hsl(var(--foreground))" strokeWidth={1.1 * fs} opacity="0.85" data-testid="chart-zltema-slow" />}
              {upD && <path d={upD} fill="none" stroke={ZLT_COLORS.up} strokeWidth={2 * fs} strokeLinecap="round" data-testid="chart-zltema-fast-up" />}
              {downD && <path d={downD} fill="none" stroke={ZLT_COLORS.down} strokeWidth={2 * fs} strokeLinecap="round" data-testid="chart-zltema-fast-down" />}
            </g>
          );
        })()}

        {/* docs §8.172: the 25-day method — its buy line; from a buy signal to its
            sale the mean (thin) and, from the day it was bought, the price paid
            (dashed); the lines' names; and its marks, outlined, each with a
            pointer to its candle */}
        {dev && (
          <g data-testid="chart-dev25">
            <g clipPath={`url(#${clipId})`}>
              {([["line", dev.line, 1.8, 1], ["mean", dev.mean, 1, 0.75]] as const).map(([key, values, width, opacity]) => {
                let d = "";
                let pen = false;
                for (let i = Math.max(0, from - 1); i < Math.min(n, to + 1); i++) {
                  const v = values[i];
                  if (v !== null) d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
                  pen = v !== null;
                }
                return d ? <path key={key} d={d} fill="none" stroke={devColor} strokeWidth={width * fs} opacity={opacity} data-testid={`chart-dev25-${key}`} /> : null;
              })}
              {dev.paid.filter((p) => p.to >= from && p.from < to).map((p) => (
                <line
                  key={p.from}
                  x1={x(Math.max(p.from, from))} x2={p.open ? PAD_LEFT + barsW : x(Math.min(p.to, to - 1))} y1={y(p.price)} y2={y(p.price)}
                  stroke={devColor} strokeWidth={1.2 * fs} strokeDasharray={`${6 * fs} ${4 * fs}`} data-testid="chart-dev25-paid"
                />
              ))}
            </g>
            {/* the beaks before the names and the marks: none hides a digit, and
                with two marks on one candle the farther one's runs behind the nearer */}
            {devLabels.map((l) => <polygon key={`beak-${l.key}`} points={devSpots.get(l.key)!.beak} fill={devColor} />)}
            {devNames.map((d) => (
              <text
                key={d.key} x={d.x} y={d.y} textAnchor={d.anchor} fontSize={devFsz} fontWeight="700" fill={devColor}
                stroke="hsl(var(--background))" strokeWidth={2.5 * fs} strokeLinejoin="round" paintOrder="stroke" data-testid={`chart-dev25-name-${d.key}`}
              >
                {d.text}
              </text>
            ))}
            {devLabels.map((l) => {
              const { left, top } = devSpots.get(l.key)!;
              return (
                <g key={l.key} data-testid={`chart-dev25-mark-${l.kind}`}>
                  <title>{l.title}</title>
                  <rect x={left} y={top} width={l.w} height={l.h} rx={2 * fs} fill="hsl(var(--background))" stroke={devColor} strokeWidth={1.4 * fs} />
                  <text x={left + l.w / 2} y={top + l.h / 2 + devFsz * 0.36} fontSize={devFsz} textAnchor="middle" fill="hsl(var(--foreground))" fontWeight="700">{l.text}</text>
                </g>
              );
            })}
          </g>
        )}
        {/* #395: the sharp rises and falls of the 1-hour bar, over the candles */}
        {spikeLabels.length > 0 && (
          <g data-testid="chart-spike" clipPath={`url(#${clipId})`}>
            {spikeLabels.map((sp) => (
              <g key={sp.key} data-testid={`chart-spike-${sp.up ? "up" : "down"}`}>
                <title>{sp.title}</title>
                <polygon
                  points={sp.up
                    ? `${sp.cx},${sp.tip - sp.tri} ${sp.cx - sp.tri * 0.8},${sp.tip} ${sp.cx + sp.tri * 0.8},${sp.tip}`
                    : `${sp.cx},${sp.tip + sp.tri} ${sp.cx - sp.tri * 0.8},${sp.tip} ${sp.cx + sp.tri * 0.8},${sp.tip}`}
                  fill={sp.color}
                />
                <text
                  x={sp.tx} y={sp.ty} fontSize={spikeFsz} fontWeight="700" fill={sp.color}
                  stroke="hsl(var(--background))" strokeWidth={2.5 * fs} strokeLinejoin="round" paintOrder="stroke"
                  data-testid="chart-spike-label"
                >
                  {sp.text}
                </text>
              </g>
            ))}
          </g>
        )}
        {/* #394: the owner's ① ② ④ and #393's band labels (laid out above) */}
        {guideLayer?.node}
        {/* #150: the trend lines — through the latest two rising swing lows
            (green) and falling swing highs (red), to the close that broke
            them ("割れ" / "抜け") or on to the newest candle */}
        {autoLines && (
          <g data-testid="chart-trendlines">
            {(["up", "down"] as const).map((k) => {
              const l = autoLines[k];
              if (!l) return null;
              const end = l.brokenAt ?? candles.length - 1;
              if (end < from) return null;
              const color = k === "up" ? COLORS.up : COLORS.down;
              const fsz = (narrow ? 7 : 8) * fs;
              return (
                <g key={k} data-testid={`chart-trendline-${k}`}>
                  <title>{t.chart.overlayNames.autoTrend}</title>
                  <line
                    x1={x(l.a)} y1={y(lineAt(l, l.a))} x2={x(end)} y2={y(lineAt(l, end))}
                    stroke={color} strokeWidth={1.4 * fs} opacity="0.9" clipPath={`url(#${clipId})`}
                  />
                  {l.brokenAt !== null && onScreen(l.brokenAt) && (
                    <text
                      x={x(l.brokenAt)}
                      y={y(lineAt(l, l.brokenAt)) + (k === "up" ? fsz + 4 : -4)}
                      fontSize={fsz} fontWeight="700" textAnchor="middle" fill={color}
                      data-testid={`chart-trendline-${k}-break`}
                    >
                      {t.chart.trendBreak[k]}
                    </text>
                  )}
                </g>
              );
            })}
          </g>
        )}
        {/* #150: EMA 50 × 200 — GC over the crossing, DC under it (#200: the
            shorter of lines 1 and 2 × the longer) */}
        {maCrosses && (
          <g data-testid="chart-macross" clipPath={`url(#${clipId})`}>
            {maCrosses.filter((c) => onScreen(c.i)).map((c) => {
              const gc = c.side === "GC";
              const color = gc ? "#F9A825" : "#78909C";
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const cy = y(c.price);
              return (
                <g key={`mx-${c.i}`} data-testid={`chart-macross-${c.side}`}>
                  <title>{t.chart.maCrossTitle(c.side, crossNames[0], crossNames[1])}</title>
                  <circle cx={x(c.i)} cy={cy} r={3 * fs} fill={color} stroke="hsl(var(--background))" strokeWidth={1} />
                  <text x={x(c.i)} y={gc ? cy - 6 * fs : cy + fsz + 5 * fs} fontSize={fsz} fontWeight="800" textAnchor="middle" fill={color}>
                    {c.side}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* #291: the owner's video's way — BUY under the cross bar (SELL over
            it), the boxes from the entry to the second target (blue, the first
            dashed in it) and to the stop (gray), SWEEP_BOX_BARS wide, and the
            last wave's low (high) that was taken, dashed from where it was made
            to where the leg went past it. A bar judged on fewer bars than the
            email's window is drawn fainter. Each is drawn while any of it is in
            view, from the level's bar to the boxes' end (the cross bar itself
            may be past the right edge, its level and "taken" in view) */}
        {sweepMarks && (
          <g data-testid="chart-sweepx" clipPath={`url(#${clipId})`}>
            {sweepMarks.filter((m) => m.at >= 0 && m.at + SWEEP_BOX_BARS >= from && m.levelAt < to).map((m) => {
              const buy = m.side === "BUY";
              const c = candles[m.at];
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const x0 = x(m.at);
              const x1 = x(Math.min(m.at + SWEEP_BOX_BARS, candles.length - 1)) + slot / 2;
              const w = Math.max(1, x1 - x0);
              const yEntry = y(m.entry);
              const yTp2 = y(m.tps[1]);
              const yTp1 = y(m.tps[0]);
              const ySl = y(m.sl);
              const color = buy ? "#2962FF" : "#F23645";
              const fmt = (v: number) => v.toFixed(decimals);
              const labelW = 26 * fs;
              const labelH = fsz + 5 * fs;
              const labelY = buy ? y(c.low) + 5 * fs : y(c.high) - 5 * fs - labelH;
              return (
                <g key={`sx-${m.at}`} data-testid={`chart-sweepx-${m.side}`} opacity={m.full ? 1 : 0.55}>
                  <title>{t.chart.sweepxTitle(m.side, fmt(m.entry), fmt(m.sl), [fmt(m.tps[0]), fmt(m.tps[1])], fmt(m.level), m.full)}</title>
                  <rect
                    x={x0} y={Math.min(yEntry, yTp2)} width={w} height={Math.max(1, Math.abs(yTp2 - yEntry))}
                    fill="rgba(41,98,255,0.14)" stroke="rgba(41,98,255,0.55)" strokeWidth={0.8}
                    data-testid="chart-sweepx-tp-box"
                  />
                  <line x1={x0} x2={x0 + w} y1={yTp1} y2={yTp1} stroke="rgba(41,98,255,0.7)" strokeWidth={0.8} strokeDasharray="3 2" />
                  <rect
                    x={x0} y={Math.min(yEntry, ySl)} width={w} height={Math.max(1, Math.abs(ySl - yEntry))}
                    fill="rgba(120,144,156,0.2)" stroke="rgba(120,144,156,0.65)" strokeWidth={0.8}
                    data-testid="chart-sweepx-sl-box"
                  />
                  {m.levelAt < m.extremeAt && (
                    <line
                      x1={x(m.levelAt)} x2={x(m.extremeAt)} y1={y(m.level)} y2={y(m.level)}
                      stroke="#FFB300" strokeWidth={1.1} strokeDasharray="4 3"
                      data-testid="chart-sweepx-level"
                    />
                  )}
                  {m.extremeAt >= 0 && (
                    <text
                      x={x(m.extremeAt)} y={buy ? y(m.extreme) + fsz + 3 * fs : y(m.extreme) - 4 * fs}
                      fontSize={fsz} fontWeight="700" textAnchor="middle" fill="#FFB300"
                      stroke="hsl(var(--background))" strokeWidth={2} paintOrder="stroke"
                      data-testid="chart-sweepx-taken"
                    >
                      {t.chart.sweepxTaken(m.side)}
                    </text>
                  )}
                  <rect x={x0 - labelW / 2} y={labelY} width={labelW} height={labelH} rx={2 * fs} fill={color} />
                  <text x={x0} y={labelY + labelH - 3.5 * fs} fontSize={fsz} fontWeight="800" textAnchor="middle" fill="#FFFFFF">
                    {m.side}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* #387: the owner's video's EMA 20 / 200 way — the two EMAs of the
            window the newest closed candle is judged on (EMA 20 teal, EMA 200
            purple, dashed); each entry: BUY under its candle (SELL over it),
            the diagonal neckline from A to where it was broken (orange), the
            horizontal one from B to the entry (amber, dashed), the return
            move's candle (a dot on the horizontal), and the boxes to the first
            target (blue) and to the stop (gray), ER_BOX_BARS wide; and the
            setup still forming at the newest closed candle: A, its first
            target (blue, dotted), and its lines so far. A candle judged on
            fewer bars than the email's window is drawn fainter */}
        {er && (
          <g data-testid="chart-emareturn" clipPath={`url(#${clipId})`}>
            {([["fast", er.fast, "#26A69A", undefined], ["slow", er.slow, "#AB47BC", "6 3"]] as const).map(([key, xs, color, dash]) => {
              let d = "";
              let pen = false;
              for (let i = Math.max(0, from - 1); i < Math.min(xs.length, to + 1); i++) {
                const v = xs[i];
                if (v === null || !Number.isFinite(v)) {
                  pen = false;
                  continue;
                }
                d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)} `;
                pen = true;
              }
              return d ? <path key={key} d={d} fill="none" stroke={color} strokeWidth={1.2 * fs} strokeDasharray={dash} opacity="0.9" data-testid={`chart-emareturn-${key}`} /> : null;
            })}
            {er.marks.filter((m) => m.at >= 0 && m.at + ER_BOX_BARS >= from && m.aAt < to).map((m) => {
              const buy = m.side === "BUY";
              const c = candles[m.at];
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const x0 = x(m.at);
              const x1 = x(Math.min(m.at + ER_BOX_BARS, candles.length - 1)) + slot / 2;
              const w = Math.max(1, x1 - x0);
              const yEntry = y(m.entry);
              const yTp = y(m.tp1);
              const ySl = y(m.stop);
              const color = buy ? "#2962FF" : "#F23645";
              const fmt = (v: number) => v.toFixed(decimals);
              const labelW = 26 * fs;
              const labelH = fsz + 5 * fs;
              const labelY = buy ? y(c.low) + 5 * fs : y(c.high) - 5 * fs - labelH;
              const diag = (j: number) => m.a + ((m.neck - m.a) * (j - m.aAt)) / (m.b - m.aAt);
              return (
                <g key={`er-${m.at}`} data-testid={`chart-emareturn-${m.side}`} opacity={m.full ? 1 : 0.55}>
                  <title>{t.chart.emaReturnTitle(m.side, fmt(m.entry), fmt(m.stop), fmt(m.tp1), m.tp2 === null ? null : fmt(m.tp2), m.rr.toFixed(2), fmt(m.neck), m.full)}</title>
                  <rect
                    x={x0} y={Math.min(yEntry, yTp)} width={w} height={Math.max(1, Math.abs(yTp - yEntry))}
                    fill="rgba(41,98,255,0.14)" stroke="rgba(41,98,255,0.55)" strokeWidth={0.8}
                    data-testid="chart-emareturn-tp-box"
                  />
                  <rect
                    x={x0} y={Math.min(yEntry, ySl)} width={w} height={Math.max(1, Math.abs(ySl - yEntry))}
                    fill="rgba(120,144,156,0.2)" stroke="rgba(120,144,156,0.65)" strokeWidth={0.8}
                    data-testid="chart-emareturn-sl-box"
                  />
                  <line
                    x1={x(m.aAt)} x2={x(m.dk)} y1={y(m.a)} y2={y(diag(m.dk))}
                    stroke="#FF9800" strokeWidth={1.2 * fs}
                    data-testid="chart-emareturn-diagonal"
                  />
                  <line
                    x1={x(m.b)} x2={x0} y1={y(m.neck)} y2={y(m.neck)}
                    stroke="#FFB300" strokeWidth={1.2 * fs} strokeDasharray="4 3"
                    data-testid="chart-emareturn-horizontal"
                  />
                  <circle cx={x(m.r)} cy={y(m.neck)} r={2.5 * fs} fill="#FFB300" data-testid="chart-emareturn-retest" />
                  <rect x={x0 - labelW / 2} y={labelY} width={labelW} height={labelH} rx={2 * fs} fill={color} />
                  <text x={x0} y={labelY + labelH - 3.5 * fs} fontSize={fsz} fontWeight="800" textAnchor="middle" fill="#FFFFFF">
                    {m.side}
                  </text>
                </g>
              );
            })}
            {er.setup && er.setup.phase !== "done" && (() => {
              const st = er.setup;
              const last = candles.length - 1 - tail;
              const fmt = (v: number) => v.toFixed(decimals);
              // the diagonal to the break (RETEST) or to the newest closed candle (LINES)
              const end = st.phase === "retest" && st.k !== null ? st.k : last;
              const diag = (j: number) => (st.b === null || st.neck === null ? st.a : st.a + ((st.neck - st.a) * (j - st.aAt)) / (st.b - st.aAt));
              return (
                <g data-testid="chart-emareturn-setup" data-phase={st.phase}>
                  <title>{t.chart.emaReturnState(st.side, st.phase, fmt(st.a), st.neck === null ? null : fmt(st.neck))}</title>
                  <line
                    x1={x(st.aAt)} x2={x(last)} y1={y(st.a)} y2={y(st.a)}
                    stroke="rgba(41,98,255,0.7)" strokeWidth={0.9 * fs} strokeDasharray="1 3"
                    data-testid="chart-emareturn-setup-a"
                  />
                  {st.b !== null && st.neck !== null && (
                    <>
                      <line
                        x1={x(st.aAt)} x2={x(end)} y1={y(st.a)} y2={y(diag(end))}
                        stroke="#FF9800" strokeWidth={1.2 * fs} opacity={0.8}
                        data-testid="chart-emareturn-setup-diagonal"
                      />
                      <line
                        x1={x(st.b)} x2={x(last)} y1={y(st.neck)} y2={y(st.neck)}
                        stroke="#FFB300" strokeWidth={1.2 * fs} strokeDasharray="4 3" opacity={0.8}
                        data-testid="chart-emareturn-setup-horizontal"
                      />
                    </>
                  )}
                  {st.r !== null && st.neck !== null && (
                    <circle cx={x(st.r)} cy={y(st.neck)} r={2.5 * fs} fill="#FFB300" opacity={0.8} data-testid="chart-emareturn-setup-retest" />
                  )}
                </g>
              );
            })()}
          </g>
        )}

        {/* #176: the Zero-lag TEMA's L under the candle (a yellow ▲) and S
            over it (a fuchsia ▼), as the original's plotshape */}
        {zlt && (
          <g data-testid="chart-zltema-signals">
            {zlt.signals.filter((sg) => onScreen(sg.i)).map((sg) => {
              const c = candles[sg.i];
              const buy = sg.side === "BUY";
              const cx = x(sg.i);
              const color = buy ? ZLT_COLORS.long : ZLT_COLORS.short;
              const r = (narrow ? 3.5 : 4) * fs;
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const tip = buy ? y(c.low) + 3 : y(c.high) - 3;
              const base = buy ? tip + r * 1.6 : tip - r * 1.6;
              return (
                <g key={`zlt-${sg.i}`} data-testid={`chart-zltema-signal-${sg.side}`}>
                  <title>{t.chart.zlTemaTitle(sg.side)}</title>
                  {/* a dark edge, so the yellow L reads on the white background too */}
                  <polygon points={`${cx},${tip} ${cx - r},${base} ${cx + r},${base}`} fill={color} stroke="rgba(0,0,0,0.65)" strokeWidth={0.8} />
                  <text
                    x={cx} y={buy ? base + fsz : base - 3} fontSize={fsz} fontWeight="800" textAnchor="middle" fill={color}
                    stroke="rgba(0,0,0,0.75)" strokeWidth={1.6} paintOrder="stroke"
                  >
                    {buy ? "L" : "S"}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* #137: UT Bot's "Buy" under the candle and "Sell" over it, as the
            original's labels (belowbar / abovebar) */}
        {ut && (
          <g data-testid="chart-utbot">
            {ut.signals.filter((s) => onScreen(s.i)).map((s) => {
              const c = candles[s.i];
              const buy = s.side === "BUY";
              const cx = x(s.i);
              const color = buy ? COLORS.up : COLORS.down;
              const text = buy ? "Buy" : "Sell";
              const fsz = (narrow ? 7.5 : 8.5) * fs;
              const w = text.length * fsz * 0.62 + 6;
              const h = fsz + 5;
              const tip = buy ? y(c.low) + 2 : y(c.high) - 2;
              const ty = buy ? tip + 4 : tip - 4 - h;
              return (
                <g key={`ut-${s.i}`} data-testid={`chart-utbot-signal-${s.side}`}>
                  <title>{`UT Bot ${text}`}</title>
                  <polygon points={buy ? `${cx},${tip} ${cx - 3},${ty} ${cx + 3},${ty}` : `${cx},${tip} ${cx - 3},${ty + h} ${cx + 3},${ty + h}`} fill={color} />
                  <rect x={cx - w / 2} y={ty} width={w} height={h} rx="2" fill={color} />
                  <text x={cx} y={ty + h / 2 + fsz * 0.36} fontSize={fsz} textAnchor="middle" fill="#fff" fontWeight="600">{text}</text>
                </g>
              );
            })}
          </g>
        )}

        {/* #99: the lines through the last two swings, extended to the right
            edge and clipped to the plot. Labelled at the swing they start
            from, in the same register as the measured levels. */}
        {ov.trendLines && trendLines.map((l) => {
          const x1 = x(l.idx);
          const last = candles.length - 1;
          const x2 = x(last);
          const y1 = y(l.price);
          const y2 = y(l.price + l.slope * (last - l.idx));
          return (
            <g key={`trend-${l.kind}`} data-testid={`chart-trend-${l.kind}`} clipPath={`url(#${clipId})`} opacity="0.6">
              <line x1={x1} x2={x2} y1={y1} y2={y2} stroke={COLORS.text} strokeWidth="0.9" strokeDasharray="4 2" />
              <text x={x1 + 2} y={y1 + (l.kind === "lows" ? 8 : -3)} fontSize={labelSize - 1} fill={COLORS.text} fontFamily="monospace">
                {t.chart.trend[l.kind]}
              </text>
            </g>
          );
        })}

        {/* #104: the Parabolic SAR, one dot per bar — green under price
            (the buy side), red over it (the sell side). */}
        {showSarDots && sar && (
          <g data-testid="chart-sar" clipPath={`url(#${clipId})`}>
            {sar.map((v, i) =>
              v !== null && Number.isFinite(v) && onScreen(i)
                ? (
                  <circle
                    key={`sar-${i}`}
                    cx={x(i)}
                    cy={y(v)}
                    r={narrow ? 1.3 : 1.6}
                    fill={sarBelow?.[i] === false ? COLORS.down : COLORS.up}
                    opacity="0.9"
                  />
                )
                : null
            )}
          </g>
        )}

        {/* One flag per bar the rule fired on (#99 drew bounce conditions
            here; #104 draws the RSI/SAR rule). SELL stands over the high,
            BUY hangs under the low, as a filled label with a pointer; the
            newest few also carry a box with the TP and SL the signal was
            settled against, and the short dotted segments are those same two
            levels, reaching the bar that settled it. */}
        {ov.signals && shown.map((f, n) => {
          const c = candles[f.idx];
          const buy = f.side === "BUY";
          const color = buy ? COLORS.up : COLORS.down;
          const fx = x(f.idx);
          // the label's top edge, kept inside the plot
          const top = flagLayout[n].top;
          const pointerTip = buy ? Math.min(y(c.low) + 1, top) : Math.max(y(c.high) - 1, top + labelH);
          const lost = f.outcome === "loss";
          const first = f.marks[0];
          const reach = Math.min(candles.length - 1, f.idx + Math.max(1, first.bars ?? OPEN_SEGMENT_BARS));
          const segment = (v: number | null, stroke: string) =>
            inDomain(v) && reach > f.idx
              ? <line x1={fx} x2={x(reach)} y1={y(v)} y2={y(v)} stroke={stroke} strokeWidth="0.8" strokeDasharray="2 2" opacity="0.75" />
              : null;
          const tip = f.marks.map((m) => `${m.side} ${m.outcome}${m.entry !== null ? ` @ ${m.entry.toFixed(decimals)}` : ""}${m.target !== null ? ` TP ${m.target.toFixed(decimals)}` : ""}${m.stop !== null ? ` SL ${m.stop.toFixed(decimals)}` : ""}`).join(" / ");
          // the TP/SL box, where one was handed out above
          const box = boxAt.get(n) ?? null;
          const boxed = box !== null;
          const boxLeft = box?.left ?? 0;
          const boxTop = box?.top ?? 0;
          const textSize = (narrow ? 7 : 8) * fs;
          // #112: a GA-style flag is outlined, not filled, and says GA —
          // unless it is the chart's only rule (#114)
          const outlined = f.ga && gaStyle !== "filled";
          const { left, w } = flagLayout[n];
          return (
            <g key={`flag-${f.side}-${f.idx}-${f.ga ? "ga" : "base"}`} data-testid={`chart-signal-${f.side}-${f.outcome}`} data-rule={f.ga ? "gainz" : "rsi_sar"}>
              <title>{f.ga ? `GA ${tip}` : tip}</title>
              {/* the position box draws these levels when there is one */}
              {!positions && segment(first.target, COLORS.tp)}
              {!positions && segment(first.stop, COLORS.sl)}
              <polygon
                points={buy
                  ? `${fx},${pointerTip} ${fx - 3.5},${top} ${fx + 3.5},${top}`
                  : `${fx},${pointerTip} ${fx - 3.5},${top + labelH} ${fx + 3.5},${top + labelH}`}
                fill={color}
                opacity={lost ? 0.55 : 0.95}
              />
              <rect
                x={left}
                y={top}
                width={w}
                height={labelH}
                rx="2"
                fill={outlined ? "hsl(var(--background))" : color}
                stroke={outlined ? color : "none"}
                strokeWidth={outlined ? 1 : 0}
                opacity={lost ? 0.55 : 0.95}
              />
              <text
                x={left + w / 2}
                y={top + labelH - (narrow ? 3 : 3.5) * fs}
                fontSize={(narrow ? 7.5 : 8.5) * fs}
                fontWeight="800"
                fontFamily="monospace"
                textAnchor="middle"
                fill={outlined ? color : "hsl(var(--background))"}
              >
                {outlined ? "GA " : ""}{f.side}{t.chart.outcomeMark[f.outcome]}
              </text>
              {boxed && (
                <g data-testid="chart-signal-levels">
                  <rect
                    x={boxLeft}
                    y={boxTop}
                    width={boxW}
                    height={boxH}
                    rx="2"
                    fill="hsl(var(--background))"
                    stroke={COLORS.text}
                    strokeWidth="0.6"
                    opacity="0.92"
                  />
                  <text x={boxLeft + 3} y={boxTop + boxH / 2 - 1.5} fontSize={textSize} fontFamily="monospace" fill={COLORS.tp}>
                    {`TP: ${first.target!.toFixed(decimals)}`}
                  </text>
                  <text x={boxLeft + 3} y={boxTop + boxH - 3} fontSize={textSize} fontFamily="monospace" fill={COLORS.sl}>
                    {`SL: ${first.stop!.toFixed(decimals)}`}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* event markers: vertical rule + label, labels alternate rows */}
        {markerCols.map((m) => {
          if (!onScreen(m.idx)) return null;
          const color = MARKER_COLORS[m.kind];
          const mx = x(m.idx);
          const labelY = PAD_TOP + 9 + (m.row % 2) * 11;
          return (
            <g key={`${m.kind}-${m.time}`} data-testid={`chart-marker-${m.kind}`}>
              <line
                x1={mx} x2={mx}
                y1={PAD_TOP} y2={H - PAD_BOTTOM}
                stroke={color} strokeWidth="1" strokeDasharray="3 2" opacity="0.85"
              />
              <text
                x={mx + 3} y={labelY}
                fontSize={pillSize} fontWeight="700" fontFamily="monospace" fill={color}
              >
                {m.label}
              </text>
            </g>
          );
        })}

        {/* The levels the judgement rests on. Two registers, and the whole
            point is that they do not look alike: a measured swing is drawn
            as a dashed rule with its own number, a level the model merely
            named is dotted, dimmer, and marked. Labels sit on the LEFT so
            they never crowd the plan's lane on the right. */}
        {drawnOverlays.rows.map((o, i) => {
          const oy = y(o.value);
          const computed = o.register === "computed";
          return (
            <g key={`ov-${i}-${o.value}`} opacity={computed ? 0.55 : 0.34}>
              <line
                x1={PAD_LEFT} x2={W - PAD_RIGHT}
                y1={oy} y2={oy}
                stroke={COLORS.text}
                strokeWidth="0.8"
                strokeDasharray={computed ? "5 3" : "1.5 3"}
              />
              <text
                x={PAD_LEFT + 2} y={oy - 2}
                fontSize={labelSize - 0.5} fill={COLORS.text} fontFamily="monospace"
              >
                {computed ? o.label : `${o.label} ${t.chart.citedMark}`}
              </text>
            </g>
          );
        })}

        {/* trade levels: line at the true price, pill in its own lane */}
        {pillRows.map(({ level, y: pillY }) => {
          const trueY = y(level.value);
          const color = COLORS[level.kind];
          return (
            <g key={`${level.label}-${level.value}`}>
              <line
                x1={PAD_LEFT} x2={W - PAD_RIGHT}
                y1={trueY} y2={trueY}
                stroke={color} strokeWidth="1.2" strokeDasharray="5 3" opacity="0.9"
              />
              {/* connector when the pill had to be nudged off its price */}
              <line
                x1={W - PAD_RIGHT} x2={PILL_X}
                y1={trueY} y2={pillY}
                stroke={color} strokeWidth="0.75" opacity="0.55"
              />
              <rect
                x={PILL_X} y={pillY - 7.5}
                width={pillW - 4} height={15} rx="4"
                fill={color} opacity="0.92"
              />
              <text
                x={PILL_X + 4} y={pillY + 3}
                fontSize={pillSize} fontWeight="700" fontFamily="monospace"
                fill="hsl(var(--background))"
              >
                {level.label} {level.value.toFixed(decimals)}
              </text>
            </g>
          );
        })}

        {/* #160: the drawings over it all, and on the price axis the price
            of each horizontal line and of the selected drawing's points */}
        {draw && (
          <>
            <DrawingLayer items={drawn} selectedId={selectedId} draft={draftItem} clipId={clipId} fontSize={labelSize} handleR={narrow || full ? 6 : 4.5} left={PAD_LEFT} right={W - PAD_RIGHT} />
            {drawTags.map((tag) => {
              const tagH = labelSize + 7;
              return (
                <g key={tag.key} data-testid="chart-draw-axis-tag" pointerEvents="none">
                  <rect x={W - PAD_RIGHT + 1} y={tag.y - tagH / 2} width={axisW - 2} height={tagH} rx="2" fill={tag.color} />
                  <text x={AXIS_X} y={tag.y + labelSize * 0.36} fontSize={labelSize} fontWeight="700" fill={inkOn(tag.color)} fontFamily="monospace">
                    {tag.price.toFixed(decimals)}
                  </text>
                </g>
              );
            })}
          </>
        )}

        {/* #118: the price now — the newest bar's close — as a dotted line
            across the plot and a tag on the axis, green if that bar is up,
            red if down, as TradingView marks it */}
        {(() => {
          const now = candles[n - 1];
          if (!inDomain(now.close)) return null;
          const color = now.close >= now.open ? COLORS.up : COLORS.down;
          const py = y(now.close);
          const tagH = labelSize + 7;
          return (
            <g data-testid="chart-price-now">
              <line x1={PAD_LEFT} x2={W - PAD_RIGHT} y1={py} y2={py} stroke={color} strokeWidth="0.8" strokeDasharray="1.5 2.5" opacity="0.9" />
              <rect x={W - PAD_RIGHT + 1} y={py - tagH / 2} width={axisW - 2} height={tagH} rx="2" fill={color} />
              <text x={AXIS_X} y={py + labelSize * 0.36} fontSize={labelSize} fontWeight="700" fill="#fff" fontFamily="monospace">
                {now.close.toFixed(decimals)}
              </text>
            </g>
          );
        })()}

        {/* #118: the crosshair's level: a line and the price there */}
        {hoverY !== null && (() => {
          const price = geometry.max - ((hoverY - PAD_TOP) / plotH) * (geometry.max - geometry.min);
          const tagH = labelSize + 7;
          return (
            <g data-testid="chart-cross-price" pointerEvents="none">
              <line x1={PAD_LEFT} x2={W - PAD_RIGHT} y1={hoverY} y2={hoverY} stroke={COLORS.text} strokeWidth="0.5" strokeDasharray="2 3" opacity="0.8" />
              <rect x={W - PAD_RIGHT + 1} y={hoverY - tagH / 2} width={axisW - 2} height={tagH} rx="2" fill="hsl(var(--foreground))" />
              <text x={AXIS_X} y={hoverY + labelSize * 0.36} fontSize={labelSize} fill="hsl(var(--background))" fontFamily="monospace">
                {price.toFixed(decimals)}
              </text>
            </g>
          );
        })()}

        {/* time axis (JST) */}
        {timeIdx.map((i, k) => {
          // (#385: while AMD Po3 keeps room past the newest bar, the newest
          // label stays under its candle when it fits)
          const lastLabel = k === timeIdx.length - 1 &&
            !((amdGap > 0 || rightAhead > 0) && x(i) + (formatCandleLabel(candles[i].datetime, t.intlLocale, { long: longBars }).length * labelSize * 0.6) / 2 <= W - PAD_RIGHT);
          const anchor = k === 0 ? "start" : lastLabel ? "end" : "middle";
          const tx = k === 0 ? PAD_LEFT : lastLabel ? W - PAD_RIGHT : x(i);
          return (
            <text
              key={i}
              x={tx} y={H - 8}
              fontSize={labelSize} fill={COLORS.text} fontFamily="monospace" textAnchor={anchor}
              data-time-label=""
            >
              {formatCandleLabel(candles[i].datetime, t.intlLocale, { long: longBars })}
            </text>
          );
        })}
        {/* #385: AMD Po3's watermark, at the bottom centre as the original's */}
        {amd && (
          <text
            x={PAD_LEFT + plotW / 2}
            y={H - PAD_BOTTOM - 6}
            fontSize={labelSize + 2}
            textAnchor="middle"
            fill={pineCss(amdPo3Theme(prefs.theme !== "light").WM_COLOR)}
            pointerEvents="none"
            data-testid="chart-amdpo3-watermark"
          >
            WillyAlgoTrader
          </text>
        )}
        {/* #118: the crosshair's bar, on the time axis */}
        {hover !== null && hovered && (() => {
          const label = formatCandleLabel(hovered.datetime, t.intlLocale, { long: longBars });
          const w = label.length * labelSize * 0.6 + 10;
          const cx = Math.min(Math.max(x(hover), PAD_LEFT + w / 2), W - PAD_RIGHT - w / 2);
          return (
            <g data-testid="chart-cross-time" pointerEvents="none">
              <rect x={cx - w / 2} y={H - 8 - labelSize - 2} width={w} height={labelSize + 6} rx="2" fill="hsl(var(--foreground))" />
              <text x={cx} y={H - 8} fontSize={labelSize} fill="hsl(var(--background))" fontFamily="monospace" textAnchor="middle">
                {label}
              </text>
            </g>
          );
        })()}
      </svg>
      </div>
      {/* #385: AMD Po3's table, row for row as the original's (its phase,
          the live cycle's levels, the cycles counted on the bars read). The
          original puts it on the chart's top right; here it is under the
          chart, as ULTRA's tally left the chart (#152), not to cover the
          newest candles */}
      {amd && amd.dash.length > 0 && (() => {
        const table = (
        <table className="mx-1 mb-1 border-collapse font-mono text-[10px] leading-snug" data-testid="chart-amdpo3-dash" style={{ border: `1px solid ${pineCss(amdPo3Theme(prefs.theme !== "light").TABLE_BORDER)}` }}>
          <tbody>
            {amd.dash.map((row, k) => (
              <tr key={`ad-${k}`} style={{ background: pineCss(row.bg) }} data-testid="chart-amdpo3-dash-row">
                {row.r === null ? (
                  <td colSpan={2} className="px-1.5 text-center" style={{ color: pineCss(row.lc) }}>
                    {row.l}
                  </td>
                ) : (
                  <>
                    <td className="px-1.5" style={{ color: pineCss(row.lc) }}>
                      {row.l}
                    </td>
                    <td className="px-1.5" style={{ color: pineCss(row.rc) }}>
                      {row.r}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        );
        // in full screen, folded under its header line, not to push the
        // strips below off the screen (AMD_FOLD_H)
        return full ? (
          <details className="px-1" data-testid="chart-amdpo3-dash-fold">
            <summary className="cursor-pointer text-[10px] leading-[22px] text-muted-foreground">{amd.dash[0].l}</summary>
            {table}
          </details>
        ) : table;
      })()}
      {/* #117: the stochastic's lengths, opened from its gear in the list
          (#119; in full screen the gear opens the settings sheet) */}
      {!full && stochSettings && <div className="px-1 pt-1">{stochForm}</div>}
      {/* #200: the moving averages' numbers, opened from a line's gear */}
      {!full && maSettings && !indicatorsLocked && <div className="px-1 pt-1">{maForm}</div>}
      {/* 2026-12-17: the volume pane, right under the price — a share's
          volume, a pair's or gold's range (high − low) in its place; a bar
          for each candle, from 0 up, in that candle's own up or down colour,
          its scale the largest on screen; a share's bar without a volume has
          none */}
      {showVolume && volRead && (() => {
        const colors = volRead.up.map((u) => (u ? COLORS.up : COLORS.down));
        return strip({
          testid: "chart-volume",
          aria: t.chart.volume.name(stockPair),
          label: t.chart.volume.name(stockPair),
          lines: [{ name: "", values: volRead.values, color: COLORS.text, hidden: true, colorAt: (i) => colors[i] ?? COLORS.text }],
          levels: [],
          histogram: { values: volRead.values, colors, base: 0, opacity: 0.75 },
          range: { min: 0, max: volumePaneTop(volRead.values, from, to) },
          format: stockPair ? groupedCount : (v) => v.toFixed(decimals),
          tagFormat: stockPair ? compactCount : (v) => v.toFixed(decimals),
        });
      })()}
      {/* #104: RSI under the price, on the same x scale so a bar here is the
          bar above it. The two outer lines are the rule's levels (#132: 25/75) */}
      {showRsi && rsi && strip({
        testid: "chart-rsi",
        aria: t.chart.rsiLabel,
        label: t.chart.rsiLabel,
        lines: [{ name: "", values: rsi, color: COLORS.entry }],
        levels: [
          { v: RSI_SAR_LEVELS.sell, color: COLORS.down, dash: "4 3", opacity: 0.75 },
          { v: 50, color: COLORS.grid, dash: "2 3", opacity: 0.5 },
          { v: RSI_SAR_LEVELS.buy, color: COLORS.up, dash: "4 3", opacity: 0.75 },
        ],
      })}
      {/* #117: the stochastic, drawn as TradingView draws it — %K blue, %D
          orange, 80/50/20, the band between 20 and 80 shaded */}
      {showStoch && strip({
        testid: "chart-stoch",
        aria: t.chart.stoch.name,
        label: `Stoch ${prefs.stochParams.kLength} ${prefs.stochParams.kSmoothing} ${prefs.stochParams.dSmoothing}`,
        lines: [
          { name: "%K", values: stoch.k, color: COLORS.stochK },
          { name: "%D", values: stoch.d, color: COLORS.stochD },
        ],
        levels: [
          { v: STOCH_LEVELS.upper, color: COLORS.text, dash: "4 3", opacity: 0.8 },
          { v: STOCH_LEVELS.middle, color: COLORS.text, dash: "1.5 3", opacity: 0.45 },
          { v: STOCH_LEVELS.lower, color: COLORS.text, dash: "4 3", opacity: 0.8 },
        ],
        band: { from: STOCH_LEVELS.lower, to: STOCH_LEVELS.upper, color: COLORS.stochBand, opacity: 0.1 },
      })}
      {/* #135: Bollinger %b as TradingView draws it — a blue line, dashed
          lines at 1, 0.5 and 0, the space between the bands blue, above
          the upper one red and below the lower one green; its scale follows
          what is on screen, always showing 0 to 1 */}
      {showPctB && pctB && (() => {
        const seen = pctB.slice(from, to).filter((v): v is number => v !== null && Number.isFinite(v));
        const min = Math.min(PCTB_LEVELS.lower, ...seen) - 0.1;
        const max = Math.max(PCTB_LEVELS.upper, ...seen) + 0.1;
        return strip({
          testid: "chart-pctb",
          aria: t.chart.pctB.name(PCTB_DEFAULTS.length, PCTB_DEFAULTS.mult),
          label: t.chart.pctB.name(PCTB_DEFAULTS.length, PCTB_DEFAULTS.mult),
          lines: [{ name: "", values: pctB, color: COLORS.pctB }],
          levels: [
            { v: PCTB_LEVELS.upper, color: COLORS.down, dash: "4 3", opacity: 0.75 },
            { v: PCTB_LEVELS.middle, color: COLORS.pctB, dash: "4 3", opacity: 0.6 },
            { v: PCTB_LEVELS.lower, color: COLORS.up, dash: "4 3", opacity: 0.75 },
          ],
          bands: [
            { key: "over", from: PCTB_LEVELS.upper, to: max, color: COLORS.down, opacity: 0.08 },
            { key: "in", from: PCTB_LEVELS.lower, to: PCTB_LEVELS.upper, color: COLORS.stochBand, opacity: 0.1 },
            { key: "under", from: min, to: PCTB_LEVELS.lower, color: COLORS.up, opacity: 0.08 },
          ],
          range: { min, max },
          digits: 2,
          levelText: (v) => v.toFixed(2),
        });
      })()}
      {/* #135: RCI as TradingView draws it — a blue line, its 14-bar average
          yellow, dashed lines at +80, 0 and −80 and the band between them */}
      {showRci && rciRead && strip({
        testid: "chart-rci",
        aria: t.chart.rci.name(RCI_DEFAULTS.length),
        label: t.chart.rci.name(RCI_DEFAULTS.length),
        lines: [
          { name: "", values: rciRead.rci, color: COLORS.rci },
          { name: "MA", values: rciRead.ma, color: COLORS.rciMa, tagText: "#131722" },
        ],
        levels: [
          { v: RCI_LEVELS.upper, color: COLORS.text, dash: "4 3", opacity: 0.8 },
          { v: RCI_LEVELS.middle, color: COLORS.text, dash: "1.5 3", opacity: 0.45 },
          { v: RCI_LEVELS.lower, color: COLORS.text, dash: "4 3", opacity: 0.8 },
        ],
        band: { from: RCI_LEVELS.lower, to: RCI_LEVELS.upper, color: COLORS.stochBand, opacity: 0.1 },
        range: { min: -100, max: 100 },
      })}
      {/* #396: CCI as TradingView draws it — a blue line, dashed lines at
          +100 and −100, a faint one at 0 and the band between them; its
          scale follows what is on screen, always showing −100 to +100 */}
      {showCci && cciRead && (() => {
        const seen = cciRead.slice(from, to).filter((v): v is number => v !== null && Number.isFinite(v));
        const min = Math.min(CCI_LEVELS.lower, ...seen) - 10;
        const max = Math.max(CCI_LEVELS.upper, ...seen) + 10;
        return strip({
          testid: "chart-cci",
          aria: t.chart.cci.name(CCI_DEFAULTS.length),
          label: t.chart.cci.name(CCI_DEFAULTS.length),
          lines: [{ name: "", values: cciRead, color: COLORS.cci }],
          levels: [
            { v: CCI_LEVELS.upper, color: COLORS.text, dash: "4 3", opacity: 0.8 },
            { v: CCI_LEVELS.middle, color: COLORS.text, dash: "1.5 3", opacity: 0.45 },
            { v: CCI_LEVELS.lower, color: COLORS.text, dash: "4 3", opacity: 0.8 },
          ],
          band: { from: CCI_LEVELS.lower, to: CCI_LEVELS.upper, color: COLORS.stochBand, opacity: 0.1 },
          range: { min, max },
          digits: 1,
          levelText: (v) => v.toFixed(0),
        });
      })()}
      {/* #396: Williams %R as TradingView draws it — a purple line from −100
          to 0, dashed lines at −20 and −80, a faint one at −50 and the band
          between −20 and −80 */}
      {showWillR && willRRead && strip({
        testid: "chart-willr",
        aria: t.chart.willR.name(WILLR_DEFAULTS.length),
        label: t.chart.willR.name(WILLR_DEFAULTS.length),
        lines: [{ name: "", values: willRRead, color: COLORS.willR }],
        levels: [
          { v: WILLR_LEVELS.upper, color: COLORS.text, dash: "4 3", opacity: 0.8 },
          { v: WILLR_LEVELS.middle, color: COLORS.text, dash: "1.5 3", opacity: 0.45 },
          { v: WILLR_LEVELS.lower, color: COLORS.text, dash: "4 3", opacity: 0.8 },
        ],
        band: { from: WILLR_LEVELS.lower, to: WILLR_LEVELS.upper, color: COLORS.willR, opacity: 0.1 },
        range: { min: -100, max: 0 },
        digits: 1,
        levelText: (v) => v.toFixed(0),
      })}
      {/* #396: the deviation rate in percent — an orange line and a faint
          line at 0 (no fixed overbought or oversold lines: how far is too
          far differs by pair and timeframe); its scale is even about 0 and
          follows what is on screen */}
      {showMaDev && maDevRead && (() => {
        const seen = maDevRead.slice(from, to).filter((v): v is number => v !== null && Number.isFinite(v));
        const reach = Math.max(0.01, ...seen.map((v) => Math.abs(v))) * 1.1;
        return strip({
          testid: "chart-madev",
          aria: t.chart.maDev.name(MADEV_DEFAULTS.length),
          label: t.chart.maDev.name(MADEV_DEFAULTS.length),
          lines: [{ name: "", values: maDevRead, color: COLORS.maDev }],
          levels: [{ v: 0, color: COLORS.text, dash: "1.5 3", opacity: 0.6 }],
          range: { min: -reach, max: reach },
          digits: 3,
          levelText: (v) => `${v.toFixed(2)}%`,
          unit: "%",
          tagDigits: 3,
        });
      })()}
      {/* #145: BLSH as the video shows it — the composite as an area (green
          over 0, red at or under), the MACD signal line yellow while MACD is
          at or over it and blue while under, a dotted line at 0; its scale
          follows what is on screen, always showing −1 to +1 */}
      {showBlsh && blshRead && (() => {
        const seen = [...blshRead.composite.slice(from, to), ...blshRead.line.slice(from, to)].filter((v): v is number => v !== null && Number.isFinite(v));
        const min = Math.min(-1, ...seen) - 0.05;
        const max = Math.max(1, ...seen) + 0.05;
        const yellow = prefs.theme === "light" ? COLORS.blshLineUpLight : COLORS.blshLineUp;
        const lineColor = (u: boolean | null | undefined) => (u === null || u === undefined ? null : u ? yellow : COLORS.blshLineDown);
        return strip({
          testid: "chart-blsh",
          aria: t.chart.blsh.name,
          label: t.chart.blsh.name,
          lines: [
            {
              name: "",
              values: blshRead.composite,
              color: COLORS.blshUp,
              hidden: true,
              colorAt: (i) => ((blshRead.composite[i] ?? 0) > 0 ? COLORS.blshUp : COLORS.blshDown),
            },
            {
              name: "MACD",
              values: blshRead.line,
              color: yellow,
              colors: blshRead.lineUp.map(lineColor),
              colorAt: (i) => lineColor(blshRead.lineUp[i]) ?? yellow,
              // dark on the yellow, white on the blue
              tagText: (fill) => (fill === COLORS.blshLineDown ? "#fff" : "#131722"),
            },
          ],
          levels: [{ v: 0, color: COLORS.text, dash: "1.5 3", opacity: 0.6 }],
          area: { values: blshRead.composite, base: 0, up: COLORS.blshUp, down: COLORS.blshDown, opacity: 0.5 },
          range: { min, max },
          digits: 2,
        });
      })()}
      {/* #150: MACD as TradingView draws it — the MACD line blue, the signal
          orange, the histogram in its four colours; its scale follows what
          is on screen */}
      {showMacd && macdRead && (() => {
        const seen = [...macdRead.macd.slice(from, to), ...macdRead.signal.slice(from, to), ...macdRead.hist.slice(from, to)].filter((v): v is number => v !== null && Number.isFinite(v));
        const top = Math.max(0, ...seen);
        const foot = Math.min(0, ...seen);
        const pad = (top - foot) * 0.08 || 1e-6;
        const d = Math.min(Math.max(decimals, 2), 6);
        return strip({
          testid: "chart-macd",
          aria: t.chart.macd.name(MACD_DEFAULTS.fast, MACD_DEFAULTS.slow, MACD_DEFAULTS.signal),
          label: t.chart.macd.name(MACD_DEFAULTS.fast, MACD_DEFAULTS.slow, MACD_DEFAULTS.signal),
          lines: [
            { name: "Hist", values: macdRead.hist, color: MACD_COLORS.upGrow, hidden: true, colorAt: (i) => macdRead.colors[i] ?? MACD_COLORS.upGrow, tagText: "#131722" },
            { name: "MACD", values: macdRead.macd, color: MACD_COLORS.line },
            { name: "Signal", values: macdRead.signal, color: MACD_COLORS.signal },
          ],
          levels: [{ v: 0, color: COLORS.text, dash: "1.5 3", opacity: 0.6 }],
          histogram: { values: macdRead.hist, colors: macdRead.colors, base: 0 },
          range: { min: foot - pad, max: top + pad },
          digits: d,
          levelText: (v) => v.toFixed(0),
        });
      })()}
      {/* #150: ADX and DMI as TradingView draws them — ADX pink, +DI blue,
          −DI orange — and the trend level of 25 dotted */}
      {showAdx && dmiRead && (() => {
        const seen = [...dmiRead.adx.slice(from, to), ...dmiRead.plus.slice(from, to), ...dmiRead.minus.slice(from, to)].filter((v): v is number => v !== null && Number.isFinite(v));
        const max = Math.max(50, ...seen) + 5;
        return strip({
          testid: "chart-adx",
          aria: t.chart.adx.name(ADX_DEFAULTS.di, ADX_DEFAULTS.adx),
          label: t.chart.adx.name(ADX_DEFAULTS.di, ADX_DEFAULTS.adx),
          lines: [
            { name: "ADX", values: dmiRead.adx, color: ADX_COLORS.adx },
            { name: "+DI", values: dmiRead.plus, color: ADX_COLORS.plus },
            { name: "−DI", values: dmiRead.minus, color: ADX_COLORS.minus },
          ],
          levels: [{ v: ADX_TREND_LEVEL, color: COLORS.text, dash: "1.5 3", opacity: 0.7 }],
          range: { min: 0, max },
          digits: 1,
        });
      })()}
    </>
  );

  if (full && typeof document !== "undefined") return fullscreenLayer(charts);

  // #144: the chart first, and what it all means folded under it
  return (
    <div ref={setBoxEl} className={`glass rounded-xl border border-border p-3 ${themeClass}`} data-theme={prefs.theme}>
      {header}
      {indicatorPanel}
      {drawBar && <div className="px-1 pb-2">{drawBar}</div>}
      {charts}
      <details className="mt-2 px-1" data-testid="chart-notes">
        <summary className="cursor-pointer text-[11px] text-muted-foreground hover:text-foreground">{t.chart.notesTitle}</summary>
        <div className="pt-1">{legends}</div>
      </details>
    </div>
  );
};

export default PriceChart;
