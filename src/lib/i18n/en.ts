import type { Dict } from "./ja";

// signal-alerts v43: the charts a share's stock MACD email is judged on, as their bar word
const STOCK_CHART_WORD_EN: Record<string, string> = { "5min": "5-minute", "15min": "15-minute", "30min": "30-minute", "1h": "1-hour" };
// at the start of a sentence
const upper = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

// Typed as Dict, so a key added to ja.ts fails the build here until it is
// translated. Add a new locale by copying this file and changing the values —
// the compiler lists everything that is missing.
export const en: Dict = {
  localeName: "English",
  intlLocale: "en-US",

  common: {
    appName: "Sextant",
    cancel: "Cancel",
    close: "Close",
    processing: "Processing…",
    error: "Error",
    language: "Language",
    dash: "—",
  },

  header: {
    upgrade: "Upgrade plan",
    changePlan: "Change plan",
    cancelPending: "(cancelling)",
    signOut: "Sign out",
    settings: "Settings",
  },

  control: {
    intervals: { "1min": "1m", "2min": "2m", "3min": "3m", "4min": "4m", "5min": "5m", "10min": "10m", "15min": "15m", "30min": "30m", "1h": "1H", "2h": "2H", "4h": "4H", "8h": "8H", "1day": "1D", "1week": "1W", "1month": "1M" },
    // #111: what the spread alone takes (measured, §8.21)
    cost: (tf: string, share: number | null) =>
      share === null
        ? tf === "1min"
          ? "On 1-minute charts the spread weighs most (share not measured)."
          : "On daily charts the spread weighs least (not measured)."
        : `On ${tf} charts the spread alone costs about ${Math.round(share * 100)}% of the stop every trade (measured).${share >= 0.1 ? " 4-hour and daily charts cost less." : ""}`,
    analyze: "Analyze",
    analyzing: "Analyzing…",
    stages: {
      idle: "",
      fetching: "Fetching data…",
      analyzing: "AI analysis…",
      generating_judgment: "Forming judgement…",
    },
    remainingToday: (n: number) => `Remaining today: ${n}`,
    includeFundamental: "Factor in economic news and data",
    subscribeToAnalyze: "Subscribe to analyze",
    paidFeature: "Analysis is a paid feature",
    fundamentalHelp: "Details",
    fundamentalOn: "ON — latest news and economic data are folded in (more accurate, slower)",
    fundamentalOff: "OFF — technical indicators only (fast and simple)",
    tooltipOn: "ON: latest news and economic data are folded in (more accurate, slower)",
    tooltipOff: "OFF: technical indicators only (fast and simple)",
  },

  stages: {
    banner: "SIGNAL ANALYSIS IN PROGRESS",
    caption: "Reading structure, levels and trend across timeframes…",
  },

  direction: {
    label: "DIRECTION",
    BUY: { word: "LONG", gloss: "Buy" },
    SELL: { word: "SHORT", gloss: "Sell" },
    WAIT: { word: "WAIT", gloss: "Stand aside" },
    confidence: "Confidence",
    // The ring is drawn on 0..100, a scale this system has never filled. The
    // observed range sits under the number so 66 is not read as "66 out of a
    // scale that could have said 90". Built from confidence_calibration()'s
    // span.traded, never written as a constant (#68).
    confidenceObserved: (lo: number, hi: number, n: number) =>
      `In your record this number has landed between ${lo} and ${hi} (${n} traded)`,
  },

  result: {
    tradePlan: "Trade plan",
    entry: "Entry",
    stopLoss: "Stop loss",
    riskReward: "R:R",
    tp1: "Take profit 1",
    tp2: "Take profit 2",
    tp3: "Take profit 3",
    // (#128: amount carries its unit — "62 pips", or "$12.34" for gold)
    distance: (amount: string, atr: number | null) =>
      atr === null ? amount : `${amount} · ${atr}× ATR`,
    // #111: sizing help without a balance: the loss per 10,000 units
    lossPer10k: (money: string) => `${money} lost per 10,000 units if stopped`,
    // #128: gold per ounce
    lossPerOz: (money: string) => `${money} lost per ounce if stopped`,
    evidenceNotGold: "This test was run on currency pairs. It has not been run on gold (XAU/USD).",
    // See the Japanese copy for why the period is declared in bars.
    horizon: {
      label: "Target period",
      bars: (tfLabel: string, bars: number, span: string) =>
        `${bars} bars of the ${tfLabel} chart (${span} of open market)`,
      span: {
        minutes: (n: number) => `about ${n} minutes`,
        hours: (n: number) => `about ${n} hours`,
        days: (n: number) => `about ${n} days`,
      },
      endsAt: (when: string) => `to about ${when}`,
      notACutoff: "The bar count is not a deadline — scoring continues until the plan settles.",
      tpRoles: "Take profit 1 is the level aimed at inside this period. Take profit 2 and 3 are extensions beyond it and are not expected to be reached within it.",
      absent: "No target period was recorded for this analysis.",
      // See the Japanese copy: 1min only (#98).
      staleness: (time: string, seconds: number) =>
        `Priced at ${time} (about ${seconds}s before this was shown). On a one-minute chart the market has moved since — check the gap between the entry and the live price before acting.`,
    },
    // See the Japanese copy: the reader's own same-direction losing run.
    streak: {
      warn: (word: string, n: number, from: string, to: string) =>
        `In your record the last ${n} ${word} calls all lost (${from} – ${to})`,
      note: "The analyst does not see this run; this plan was issued independently of it.",
    },
    evidence: "Evidence",
    showAll: (n: number) => `Show all (${n})`,
    showLess: "Show fewer",
    ratings: {
      label: "Model's self-ratings",
      technical: "Technical",
      fundamental: "Fundamental",
      risk: "Risk",
      volatility: "Volatility",
    },
    inferenceChip: "inferred",
    inferenceNote: "This app sees no order book, volume, open interest or executions. Anything marked inferred is a reading of price action, not something observed.",
    // The other side's case (#96): written by the model before it decides.
    counterCase: {
      title: "The other side",
      who: (word: string, gloss: string) => `${word} (${gloss}):`,
      trigger: "What would flip it",
      note: "The strongest case the model could make for the opposite direction (optional from v68, and not used to decide the signal).",
    },
    detail: "Full analysis",
    marketContext: "Market context and levels",
    warnings: "Warnings",
    waitReason: {
      label: "Why it is a WAIT",
      ownLowConfidence: "The model's own confidence was below the floor we publish at, so no entry, stop or targets were issued",
      refused: (word: string, gloss: string) => `The model's ${word} (${gloss}) was refused server-side and published as WAIT`,
      atrMultiple: (n: number) => `${n}× ATR`,
      confidence: (score: number, floor: number) => `confidence ${score}, floor ${floor}`,
      structure: (tf: string, up: boolean, level: string | null) =>
        level === null
          ? `${tf} points ${up ? "up" : "down"} (last two swings)`
          : `${tf} closed ${up ? "up" : "down"} through ${level} and stayed there`,
      // The turn count that refused the plan and the threshold it was measured
      // against. `up` means the entry timeframe was turning UP (a SELL refused).
      costly: (jstHour: number, inside: number | null, outside: number | null) =>
        inside === null || outside === null
          ? `${jstHour}:00 JST`
          : `${jstHour}:00 JST · won ${inside}% in these hours, ${outside}% otherwise`,
      turn: (up: boolean, score: number, block: number) =>
        `${score} facts that the entry timeframe is turning ${up ? "up" : "down"} (threshold ${block})`,
    },
    riskLevels: { LOW: "Low", MEDIUM: "Medium", HIGH: "High" },
    sentiments: { BULLISH: "Bullish", NEUTRAL: "Neutral", BEARISH: "Bearish" },
    volatilityLevels: { Low: "Low", Medium: "Medium", High: "High" },
  },

  context: {
    mode: "Market mode",
    structure: "Structure",
    smartMoney: "Smart money",
    strength: "Strength",
    session: "Session",
    direction: "Direction",
    continuity: "Continuity",
    summary: "Summary",
    levels: "Key technical levels",
    resistance: "Resistance",
    support: "Support",
    stopHunt: "Stop hunt zone",
  },

  disclosure: {
    open: "Show",
    close: "Hide",
  },

  chart: {
    title: "Price chart",
    recentBars: (pair: string, n: number) => `${pair} · last ${n} bars`,
    ariaLabel: (pair: string) => `${pair} candlestick chart with trade plan levels`,
    citedMark: "(AI)",
    legend: "dashed = measured by the server / dotted = named by the model / band = the cloud at price",
    hiddenLevels: (n: number) => `${n} outside the visible range`,
    // #99: the bounce marks and the trend lines
    signalLegend: "BUY · SELL = a closed bar where RSI(9) came back from 25/75 with the SAR on the same side (✓ won ✗ lost … open). Dotted = that signal's stop (red) and target (green). Dots = Parabolic SAR (green under price · red over price)",
    gainzLegend: "Outlined GA = the GA-style signal (engulfing, large body, RSI 40, against 5 bars ago; stop 1 ATR, target 2× the stop)",
    rsiLabel: "RSI(9)",
    trend: { lows: "lows", highs: "highs" },
    // The label on the flag: the side, then how it came out
    outcomeMark: { win: "✓", loss: "✗", ambiguous: "?", expired: "–", open: "…" },
    exitMark: { win: "TP", loss: "SL", ambiguous: "?", expired: "END", open: "" } as Record<string, string>,
    positionLegend: (boxes: boolean, cloud: boolean): string =>
      [
        boxes ? "Box = the signal's position (green: entry to target, red: entry to stop) up to the bar that settled it. Dashed = from the entry to where it ended (the price now while open), × = settled (TP target · SL stop · END neither within 48 bars). Vertical line = the signal's bar" : "",
        cloud ? "Band = from the Parabolic SAR away from price by 1 ATR (green under price · red over price)" : "",
      ].filter((x) => x !== "").join(". "),
    zoomIn: "Zoom in (fewer bars)",
    zoomOut: "Zoom out (more bars)",
    zoomReset: "Show all bars",
    fullscreen: "Full screen",
    exitFullscreen: "Close full screen",
    fullscreenOn: "The chart is open in full screen",
    zoomShown: (shown: number, total: number) => `${shown}/${total} bars`,
    zoomHint: "Pinch or wheel to zoom, drag sideways to go back in time, ↺ for all bars. The price scale fits the bars on screen",
    indicators: "Indicators",
    stoch: {
      name: "Stoch",
      settings: "Stochastic settings",
      kLength: "%K length",
      kSmoothing: "%K smoothing",
      dSmoothing: "%D smoothing",
      reset: "Back to the defaults (14, 1, 3)",
      note: "Calculated as TradingView's Stochastic (%K = where the close sits in the recent high–low range, %D = its moving average, 80/20). #132's first-period best (21, 5, 3; 70/30) did worse on the second period (28.7% won; this setting 29.1%), so these were put back. Shown only: no signal is judged on it.",
    },
    // #200: the three moving averages' numbers and kinds
    ma: {
      settings: "Moving average settings",
      line: (n: number) => `Line ${n}`,
      period: "Length",
      type: "Kind",
      typeNames: { EMA: "EMA (exponential)", SMA: "SMA (simple)" } as Record<string, string>,
      presets: "Common lengths",
      range: (max: number) => `a whole number from 1 to ${max}`,
      reset: "Back to the defaults (EMA 50, 200, 20)",
      colorNames: ["orange", "purple", "cyan"] as ReadonlyArray<string>,
      named: (label: string, color: string) => `${label} (${color})`,
    },
    // #140: the indicators, a paid feature
    lockedHint: "Available with the Pro plan",
    lockedNote: "The indicators marked 🔒 come with the Pro plan (¥12,800 a month). The signals, RSI and the Parabolic SAR are free.",
    // #201: on the moving averages' own chart (no signals, RSI or SAR on it)
    maLockedNote: "The moving averages, the liquidity sweep + EMA cross marks, the horizontal zones ③ and the trend lines ① ② ④ marked 🔒 come with the Pro plan (¥12,800 a month).",
    // #135: Bollinger %b and RCI, TradingView's built-ins
    pctB: {
      name: (length: number, mult: number) => `BB %b ${length} ${mult}`,
      note: "Bollinger Bands %b (TradingView's built-in, with its calculation and defaults): where the close sits in the band of the 20-bar average ± 2 standard deviations. 1 = the upper band, 0.5 = the average, 0 = the lower band; outside the band it goes above 1 or below 0. Like the stochastic, a gauge of whether the price is high or low in its recent range: above 1 is not a reversal signal (TradingView's help also says that in a strong trend the price \"walks the band\"). Shown only: no signal is judged on it.",
    },
    // #396: CCI, Williams %R and the moving-average deviation rate
    cci: {
      name: (length: number) => `CCI ${length}`,
      note: "CCI (Commodity Channel Index; TradingView's built-in, with its calculation and defaults): how far the typical price (the mean of high, low and close) is from its 20-bar average, divided by 0.015 times its usual distance from it (the mean absolute deviation). Above +100 is commonly read as overbought and below −100 as oversold, but in a strong trend it can stay out there. Shown only: no signal is judged on it. Not tested on past data.",
    },
    willR: {
      name: (length: number) => `Williams %R ${length}`,
      note: "Williams %R (TradingView's built-in \"Williams Percent Range\", with its calculation and defaults): where the close sits in the last 14 bars' high–low range, from −100 to 0. 0 = the 14 bars' highest high, −100 = their lowest low. Above −20 is commonly read as overbought and below −80 as oversold, but in a strong trend it can stay out there (the stochastic's %K on a −100 to 0 scale). Shown only: no signal is judged on it. Not tested on past data.",
    },
    maDev: {
      name: (length: number) => `MA deviation SMA ${length}`,
      note: "Moving-average deviation rate: how far the close is from its 25-bar simple moving average, in percent ((close − average) ÷ average × 100). 25 bars is a number Japanese charts often use. How far is too far changes with the pair and the timeframe (not measured for each pair and timeframe), so no fixed lines are drawn, only the line at 0. Shown only: no signal is judged on it. On past data only one use has been counted: on daily bars, buying far under the average and selling back at it (shares, six FX pairs and gold). The figures for Tokyo shares are under a Tokyo share's daily chart, in \"Does this method work?\". No other use or timeframe has been tested.",
    },
    rci: {
      name: (length: number) => `RCI ${length}`,
      note: "RCI (Rank Correlation Index; TradingView's built-in, with its calculation and defaults): the correlation between the last 10 closes' ranks and their order in time, × 100. +100 = each close higher than the one before, −100 = each lower, near 0 = no consistent direction. The yellow line is its 14-bar average. A gauge of how steadily the price has moved, not where it is: past ±80 is not a reversal signal. Shown only: no signal is judged on it.",
    },
    settingsTitle: "Chart settings",
    background: "Background",
    themeNames: { dark: "Dark", light: "White" },
    themeLight: "White background",
    themeDark: "Dark background",
    zoomTitle: "Range",
    closeSheet: "Close",
    vsPrevBar: "vs previous bar",
    priceNow: "Price now",
    overlayNames: {
      signals: "Signals",
      positions: "Position boxes",
      sarCloud: "SAR band",
      sarDots: "Parabolic SAR",
      trendLines: "Swing lines",
      kalman: (atr: number, factor: number) => `SPECTRA-style ${atr} ${factor}`,
      supertrend: (period: number, mult: number) => `SuperTrend ${period} ${mult}`,
      utBot: (key: number, atr: number) => `UT Bot ${key} ${atr}`,
      // #176
      zlTema: (fast: number, slow: number) => `Zero-lag TEMA ${fast} ${slow}`,
      fvgProfile: "FVG Crossfire + Volume Profile",
      zoneShift: (length: number) => `Zone Shift ${length}`,
      dow: "Dow theory",
      gainzPro: "Pro-style score",
      // #200: each moving average by its kind and number (EMA 50)
      ma: (type: string, period: number) => `${type} ${period}`,
      // #145
      qTrend: (period: number, atr: number, mult: number) => `Q-Trend ${period} ${atr} ${mult}`,
      qtBlsh: "Q-Trend × BLSH (triple confirmation)",
      // #150
      autoTrend: "Trend lines",
      maCross: (fast: string, slow: string) => `GC / DC (${fast} × ${slow})`,
      ichimoku: (conv: number, base: number, span2: number) => `Ichimoku ${conv} ${base} ${span2}`,
      // #151
      ultra: (gold: boolean): string => (gold ? "ULTRA (RSI 14, SL $13, TP $4/10/16)" : "ULTRA (RSI 14, SL 13, TP 4/10/16 pips)"),
      // #291
      sweepx: "Liquidity sweep + EMA cross (EMA 20×80)",
      // #385
      amdPo3: "AMD Po3 (WillyAlgoTrader)",
      // #387
      emaReturn: "EMA cross + return move (EMA 20×200)",
      // #392
      analog: "Similar-past forecast (20 bars ahead)",
      srZones: "Horizontal zones ③ (where price stopped again and again)",
      trendGuide: "Trend lines ① ② and ④ (automatic)",
      // #395
      spike: "Sharp rise / fall (1 hour)",
      // docs §8.172
      dev25: "25-day average −20%: line and signals",
    },
    // #131: the Pro-style score
    gainzProTitle: (side: "BUY" | "SELL", score: number, rank: number) =>
      `Pro-style ${side === "BUY" ? "buy" : "sell"} · score ${score}/100 (above ${rank}% of the last 50 scores)`,
    gainzProNote: (bars: number | null, status: "loading" | "ready" | "error") =>
      "Pro-style score: this app's own formulas for what GainzAlgo publishes about the Pro configuration of its Suite (pattern, volatility, momentum and trend turned into percentile-ranked scores, a signal above a threshold set by recent conditions). GainzAlgo's code is not public, so its signals will differ. " +
      "On a down candle then an up candle (a sell: the mirror), ① the candle's shape (where it closed × its body's share of the range), ② RSI(14)'s acceleration, ③ its range expansion (true range ÷ the ATR(14) before it) and ④ EMA(50)'s 10-bar slope (for a buy, the more upward the higher) are each ranked among their last 50 values and averaged; a P marks a bar whose score is in the top 5% of the last 50 (under the candle for a buy, over it for a sell). " +
      (status === "loading"
        ? "Loading the earlier candles it needs (about 160). "
        : status === "error"
          ? "Not drawn: the earlier candles could not be read (tried again on the next candle). "
          : `Computed over ${bars ?? 0} candles. `) +
      "The ranking window was searched in #132: 50 won most often on the first period (2024-01 to 2025-06; it was 100). On the second period (2025-07 on; 11 pairs, 15m/1h/4h, stop 1 ATR, target 2x, spread paid): 43,752 trades, 29.5% won (break-even 33.3%), −0.114R each (with 100: 43,665, 29.3%, −0.118R) — no different from entering at random. " +
      "Shown only: no signal or email uses it.",
    // #129: Dow theory — the timeframes' short names, its levels and marks
    dowTfShort: { "4h": "4H", "1h": "1H", "15min": "15M", "5min": "5M" } as Record<string, string>,
    dowLevel: { pushLow: "Pullback low", pullHigh: "Rally high", high: "High", low: "Low" },
    dowBroken: { pushLow: " (broken once)", pullHigh: " (broken once)" },
    dowBreak1: "①",
    dowConfirm: "Confirmed",
    dowCancel: "Off",
    dowEventTitle: (kind: "update" | "break1" | "confirm" | "cancel", dir: "up" | "down", level: string) =>
      kind === "break1"
        ? `First break: a close ${dir === "down" ? "below the pullback low" : "above the rally high"} ${level} (a sign of a turn, not confirmed)`
        : kind === "confirm"
          ? `Second break: the turn ${dir === "down" ? "down" : "up"} is confirmed (a close ${dir === "down" ? "below" : "above"} ${level})`
          : kind === "cancel"
            ? `Off: before it was confirmed, a close beyond the old ${dir === "up" ? "high" : "low"} ${level} (the ${dir === "up" ? "uptrend" : "downtrend"} goes on)`
            : `New ${dir === "up" ? "high" : "low"} ${level}`,
    dowNote: (status: "loading" | "ready" | "error", hasCurrent: boolean, higher: string[]) =>
      "Dow theory (built from what is said in an Instagram video by The5ers Japan presenting such an indicator; its author's code is not published and the full interview could not be read, so its readings may differ): " +
      "swing highs and lows = a high (low) above (below) the 4 candles either side (known 4 candles later, never redrawn). HH = higher high, HL = higher low, LH = lower high, LL = lower low; the swings are joined by a thin line. " +
      "A close above the last swing high = uptrend (making new highs), and the swing low before it is the pullback low (green line); a downtrend mirrors it with the rally high (red line). " +
      "A close below the pullback low = ① (the first break: a sign of a turn). A swing low after it, a lower swing high, then a close below that low = Confirmed (the second break confirms the turn down — the owner's chosen reading of the video's \"touch it once more and it is confirmed\"). A close above the old uptrend's high before that = Off. A turn up from a downtrend mirrors it. " +
      (higher.length > 0 ? `Dashed = the higher timeframes' (${higher.join(", ")}) pullback low or rally high (thicker) and their last swing high and low. ` : "") +
      (hasCurrent ? "" : "This timeframe is not read (4h, 1h, 15m and 5m only). ") +
      (status === "loading" ? "Loading. " : status === "error" ? "Could not be read (tried again in a minute). " : "") +
      "Judged on closed candles' closes only. " +
      "The swing width was searched in #132: 4 candles either side won most often on the first period (2024-01 to 2025-06; it was 5). On the second period (2025-07 on; 11 pairs, 15m/1h/4h, stop 1 ATR, target 2x, spread paid), entering at the confirmation (the second break): 2,460 trades, 29.4% won (break-even 33.3%), −0.117R each (with 5: 2,059, 28.6%, −0.139R) — no different from entering at random beyond noise. Measured with 5, entering at the first break or at each new high or low, or keeping to the higher timeframe's direction, did no better. " +
      "Entering while a reading is shown was measured too, in #179 (GMO's 12 pairs, 2024-01-01 to 2026-10-01, counted every 5 minutes; a hit = reaching one ATR in the read direction first): on every timeframe and every reading 45–51% hit, against 48–52% entering at random at the same times — no difference beyond noise (none of the 24 groups clearly beat random on both periods). 4h and 1h down with 15m and 5m the other way: 50.2% (random 49.0%), the same. Trading it with the spread paid (stop and target 1 ATR): 30–45% won, −0.11R to −0.70R each — every group lost. " +
      "Shown only: no signal or email uses it.",
    // #124
    zoneShiftNote: (bars: number | null, status: "loading" | "ready" | "error") =>
      "Zone Shift (a port of ChartPrime's open-source code, MPL 2.0): the midline = the average of EMA(100) and HMA(60) (dotted), the outer lines = the midline ± the 200-candle average of high − low. " +
      "An uptrend when a closed candle's low crosses above the top line (candles turn lime), a downtrend when its high crosses below the bottom line (blue). The low (high) of the candle the trend began on is drawn as a dotted level; ◆ = the close or wick crossing back over it in the trend's direction (a retest, at least 6 candles after the last ◆). " +
      (status === "loading"
        ? "Loading the earlier candles its 200-candle average needs. "
        : status === "error"
          ? "Not drawn: the earlier candles could not be read (tried again on the next candle). "
          : `Computed over ${bars ?? 0} candles (including those before the screen). `) +
      "On past data (11 pairs, 15m/1h/4h, stop 1 ATR, target 2x, spread paid, 2025-07 on): entering at its turns, 5,687 trades, 29.7% won (break-even 33.3%), −0.109R each; at its ◆, 9,028 trades, 30.4%, −0.085R. Neither differs from entering at random beyond noise (1h a little better, still about zero). #132's first-period best (Length 75, a retest gap of 10) did worse on the second period (29.2% won; this setting 29.9%), so these were put back. " +
      "Shown only: no signal or email uses it.",
    // #123: the two Flux Charts ports, shown as one indicator
    fvgProfileNote: (bars: number) =>
      "FVG Crossfire + Weighted Volume Profile (both ports of Flux Charts' open-source code, MPL 2.0, shown together as one). " +
      "[Boxes] only where a new fair value gap (at least 0.05% of price) printed over an unfilled opposite one. Green = bullish, red = bearish (the newer gap's side). Another opposite gap over it flips it and narrows it to the overlap. ★ = times formed or flipped, ▲▼ = a candle back in the zone after leaving it (a retest), the faint wedge = the gap it grew from, a faint box = finished by a close through its far side. Judged on closed candles. Only the candles on the chart are searched (the live chart's 120), not the original's 3,000, so there are fewer zones. " +
      `[Bars at the left] the price range of the newest ${bars} candles${bars < 200 ? " (all the chart has; the original reads 200)" : ""} in 30 rows, each as long as the number of candles that traded through it — green for up candles, red for down, longest = most. The yellow line = the fullest row (the point of control). The original weighs each candle by its volume; GMO's FX candles have none, so here every candle counts as 1: the bars show where price spent its time, not volume. Drawn under the candles and see-through (the original's boxes are opaque, on top). ` +
      "The smallest gap (0.05% of price) is from #132: every setting was tried and this one's retest arrows (▲▼) won most often on the first period (2024-01 to 2025-06; the original's default is 0, every gap; the 3-bar fill delay stayed, as 2 and 3 gave the same results). On the second period (2025-07 on; 11 pairs, 15m/1h/4h, stop 1 ATR, target 2x, spread paid): 5,287 trades, 31.4% won (break-even 33.3%), −0.057R each (the old setting: 22,085, 29.0%, −0.128R); +0.042R over entering at random, within noise (95%: −0.005 to +0.089R). " +
      "Shown only: no signal or email uses it.",
    // #145: the two indicators of the owner's video, and its combination
    qTrendNote:
      "Q-Trend (a port of the code tarasenko_ published on TradingView, MPL 2.0; the video's default settings: period 200, ATR 14, multiplier 1): a trend line that starts at the middle of the highest and lowest close of the last 200 bars. A close over line + ATR(14) lifts the line by one ATR and is a BUY; under line − ATR lowers it and is a SELL (only the first of a run). A buy whose bar, or one of the four before, opened in the bottom eighth of the 200-bar range is STRONG (a sell: the top eighth). The line and the candles take the last signal's colour (green after a buy, red otherwise; UT Bot's colours win when it is on). Judged on closed bars. The line is built step by step from the bar it starts at, so here it starts at a fixed time among the bars read before the chart (every 200 bars' time): opened again, the chart shows the same past labels, which change only when that time moves on (about once every 8 days on the 1-hour chart). TradingView starts elsewhere, so the line can sit a little apart. Stop and targets: Q-Trend has none of its own, so it takes ULTRA's numbers (#156: entered at the bar's close with a stop of 13 and TP1 4, TP2 10, TP3 16, in pips on a pair and in dollars on gold (#192)). The newest signal gets dotted lines (green entry, red stop, blue targets) and, while it is open, \"Q\"-marked price tags at the right edge (laid out with ULTRA's so they never cover each other). As ULTRA's, each is followed to its stop or TP3, and a bar reaching both counts the stop. Measured on GMO's FX pairs with the 13-pip stop and TP1 4 pips (January 2024–September 2026, spread paid; the signals the emails send, entered at their bar's close), TP1 came before the stop 70.3% of the time on 5-minute bars, 70.5% on 15-minute, 72.6% on 1-hour, 73.6% on 4-hour and 50.8% on daily (breaking even needs more than 76%, and more to pay the spread). Closing all of it at TP1 or the stop (or after five days, where neither was reached) lost 2.03, 1.90, 1.46, 1.07 and 8.88 pips a trade on average (the daily bars close at 21:00 UTC, when the spread is widest). Gold, measured on Dukascopy's prices cut into bars as Twelve Data's (spread paid) with TP1 $4 and a $13 stop, reached TP1 before the stop 74.3% of the time on 5-minute bars, 74.3% on 15-minute, 75.3% on 1-hour, 73.9% on 4-hour and 78.0% on daily (breaking even needs more than 76%, and more to pay the spread), losing $0.66, $0.65, $0.50, $0.68 and $0.19 a trade on average. The pairs read from Twelve Data other than gold were not measured. Nor were the 1, 2, 3, 4, 10 and 30-minute, 2 and 8-hour, weekly and monthly charts. The email alerts (the charts chosen in Settings) use it too and carry the same stop and targets.",
    qtBlshNote:
      "Q-Trend × BLSH (the video's \"triple confirmation\"): 3✓ BUY / 3✓ SELL on the first closed bar where ① Q-Trend's last signal (a buy, a sell), ② the BLSH line's colour (yellow for a buy, blue for a sell) and ③ the BLSH area's colour (green for a buy, red for a sell) agree. As the video does, it marks the bar where the last of the three comes in after the signal (\"as soon as the histogram turned red\"), and a signal that never gets all three before the next one is the video's \"fake entry\": no mark. Once per Q-Trend signal. The video's rule written as it is said, not measured on past data (the single signals this app has measured did no better than entering at random after the spread). Shown only: no signal or email uses it.",
    qtBlshTitle: (side: "BUY" | "SELL") => `Q-Trend × BLSH triple confirmation: ${side === "BUY" ? "buy" : "sell"}`,
    blsh: {
      name: "BLSH",
      note: "BLSH (Buy Low Sell High Composite, a port of the code zacmcc published on TradingView): RSI(14) (25–75), EMA(5) − EMA(35) and the MACD histogram (both within ±2 × ATR(9)) and MFI(14) (25–75), each scaled to −1…+1, summed and divided by 4: an area green above 0, red at or under it. The line is the MACD signal line scaled the same way, yellow while MACD is at or over it and blue while under (the video's colours; the original's lime and red). Its author: \"buy when it's very red, sell when it's very green\". GMO's FX bars have no volume, so MFI counts each bar as one (a guide to the share of the last 14 bars' typical prices on bars that rose). The original's crossover dots are not drawn (the video shows none). Not measured on past data. Shown only: no signal or email uses it.",
    },
    // #150: the trend tools of the owner's note
    autoTrendNote:
      "Trend lines: rising, the line through the lows; falling, through the highs. Of the swings Dow theory reads (a bar higher or lower than the 4 on each side, known 4 bars later), the line through the latest two rising swing lows (green) and through the latest two falling swing highs (red), drawn on to the right. When a close goes clearly through one (a close, not a wick) it stops there, marked 'break': a sign the flow is changing. Judged on closed bars. Not measured on past data. Shown only: no signal or email uses it.",
    maCrossNote: (fast: string, slow: string, none: boolean, samePeriod: boolean) =>
      none
        ? "GC / DC: lines 1 and 2 are the same moving average, so they never cross (change line 1's or line 2's length or kind to see the crosses)."
        : (samePeriod
          ? `GC / DC: lines 1 and 2 are of one length, so the EMA (${fast}), which turns first, is the fast one and ${slow} the slow one: GC (golden cross) on the closed bar where the fast one crosses above the slow one, DC (dead cross) where it crosses below. `
          : `GC / DC: GC (golden cross) on the closed bar where the shorter of lines 1 and 2 (${fast}) crosses above the longer (${slow}), DC (dead cross) where it crosses below. `) +
          "Lines 1 and 2 swapped give the same marks. Marked even when the lines are hidden. A crossing of averages, so it comes after the flow has turned. Not measured on past data. Shown only: no signal or email uses it.",
    ichimokuNote:
      "Ichimoku (as TradingView's built-in computes it, its defaults 9, 26, 52 and displacement 26): the conversion line (blue, the middle of the last 9 highs and lows), the base line (dark red, 26), the cloud of the leading spans (the average of the two lines, and the middle of 52) drawn 25 bars ahead (green while span 1 is on top, red otherwise), and the lagging span (green, the close drawn 25 bars back). The price over the cloud leans up, under it down, inside it neither; the chart's top left says which. This chart has no room to the right of its newest bar, so the cloud's part ahead of it is not drawn. Not measured on past data. Shown only: no signal or email uses it.",
    ichimokuSide: { above: "over the cloud (leaning up)", inside: "in the cloud", below: "under the cloud (leaning down)" } as Record<string, string>,
    trendBreak: { up: "break", down: "break" },
    // #393: the owner's ③
    srZonesNote: (pivot: number, gap: number, maxWidth: number, minTouches: number, maxZones: number) =>
      `Horizontal zones (blue) = ③: where the price stopped again and again. From the closed bars on screen, Dow theory's swing highs and lows (higher or lower than ${pivot} bars either side, known ${pivot} bars later), ` +
      `in price order, joined while the next is within ${gap} × the mean true range of the bars on screen (a group wider than ${maxWidth} × that is cut at its widest gap); a group of at least ${minTouches} is a zone (highs and lows counted together: a level that held the lows may hold the highs later). ` +
      `The busiest first, up to ${maxZones}, each drawn from its first touch to the right with "③ its price range (count)"; redrawn from the bars on screen when the chart is moved or moves on with a new closed bar. ` +
      "Judged on closed bars. Not measured on past data. Shown only: no signal or email uses it.",
    srZoneLabel: (lo: string, hi: string, touches: number) => `③ ${lo === hi ? lo : `${lo}–${hi}`} (${touches}×)`,
    // #394: the owner's ① ② ④
    // #395: a sharp rise or fall of the 1-hour bar
    spikeLabel: (up: boolean, x: string, forming: boolean) => `${up ? "Rise" : "Fall"} ${x}×${forming ? " (forming)" : ""}`,
    spikeTitle: (up: boolean, open: string, extreme: string, move: string, r: string, x: string, forming: boolean) =>
      `Sharp ${up ? "rise" : "fall"}${forming ? " (the bar is still forming; the price may come back before the close)" : ""}: open ${open} → ${up ? "high" : "low"} ${extreme} (${up ? "+" : "−"}${move}), ${x} times the usual hourly range ${r} (the mean high − low of the 120 closed bars before it)`,
    spikeNote: (k: number, bars: number, hourly: boolean, history: "loading" | "ready" | "error" | null = null) =>
      (hourly ? "" : "Drawn on the 1-hour chart (not on this timeframe). ") +
      (hourly && history === "loading" ? "Reading the bars before the chart's (no closed bar is marked yet). " : "") +
      (hourly && history === "error" ? "The bars before the chart's could not be read (read on the chart's own bars, so no closed bar is marked). " : "") +
      `Sharp rise / fall (1 hour): a 1-hour bar whose high went ${k} times the usual hourly range (the mean high − low of the ${bars} closed bars before it) or more above its open is marked "Rise", one whose low went as far below it "Fall". The forming bar is read the same way by its high and low so far ("forming"; the price may come back before the close). ` +
      "Not marked where there are too few bars before. Settings → Email alerts → \"Sharp rise / fall\" mails the five pairs' and gold's 1-hour bars in the minute it is seen. Not a signal to buy or sell. What the price did after them has not been measured.",
    // docs §8.172: the owner's 25-day-average method on a Tokyo share's daily
    // chart (src/lib/dev25.ts; every number comes ready to print)
    dev25: {
      line: "Buy line",
      legend: (line: string, state: "gap" | "under" | "signal" | "then" | null, what: string) =>
        `Buy line ${line}${state === "gap" ? ` (${what}% below)` : state === "under" ? " (price is under it)" : state === "signal" ? " (buy signal)" : state === "then" ? ` (as of ${what})` : ""}`,
      meanName: "25-day average",
      mean: (mean: string) => `25-day average ${mean}`,
      paid: (paid: string) => `Price paid (count) ${paid}`,
      paidShort: (paid: string) => `Paid ${paid}`,
      marks: { buy: "Buy signal", odd: "Data off?", back: "Still a loss", sell: "Sell signal", kept: "Not sold", passed: "Not bought" },
      markTitles: {
        buy: (d: string, close: string, avg: string, under: string) =>
          `Buy signal (${d}): the close, ¥${close}, is ${under}% under the 25-day average, ¥${avg}. This count buys at the next trading day's open.`,
        odd: (d: string) =>
          `Data off? (${d}): the close is at or under the buy line, but on one of the 25 days it is worked out from the price jumped. It may be a share split not adjusted for, so do not take it for a buy signal.`,
        back: (d: string, close: string, paid: string) =>
          `Still a loss (${d}): the first close back at the 25-day average, but ¥${close} is under the price paid in this count, ¥${paid}, so it is not sold.`,
        sell: (d: string, close: string, avg: string, paid: string) =>
          `Sell signal (${d}): the close, ¥${close}, is at or over both the 25-day average, ¥${avg}, and the price paid in this count, ¥${paid}. This count sells at the next trading day's open.`,
        kept: (d: string, open: string, paid: string) =>
          `Not sold (${d}): a sell signal came the trading day before, but the open, ¥${open}, was under the price paid in this count, ¥${paid}, so it is still held.`,
        passed: (d: string) => `Signal, not bought (${d}): the close went to the line or under it again, but this count already holds the share, so nothing is added.`,
      },
      elsewhere: "The 25-day average −20% line and signals are drawn on the daily chart (not on this timeframe). ",
      unread: "The 25-day average −20% line and signals are not drawn: the count could not be fetched just now. ",
      note:
        "25-day average −20%: line and signals (daily chart of Tokyo shares only). The \"buy line\" is 20% under the 25-day average (the mean of 25 closes, the day's own included). The percentage beside it is the distance from the price now to the line now. The price now is part of the average, so as it falls the line falls a little too (from 20% away, a fall of about 20.7% reaches it). " +
        "\"Buy signal\" marks a day whose close is at or under the line after a close over it the day before; the count buys at the next trading day's open. \"Sell signal\" marks a later day whose close is at or over both the 25-day average and the price paid; the count sells at the next trading day's open, or holds on (\"Not sold\") if that open is under the price paid. " +
        "Back at the average but under the price paid, the first such day is marked \"Still a loss\". When a close goes to the line or under it again while the share is held, it is marked \"Not bought\" (nothing is added). There is no stop. " +
        "Marks are decided by the close, so they appear after the day's session (about 15:50 JST, since prices come about 15 minutes late; about 16:30 for a share with no trade at the close). Only \"Not sold\" is decided by the open and appears in the morning. The thin line of the 25-day average is drawn only from a buy signal to its sell signal. " +
        "The dashed line is the \"price paid\" (\"Paid\" where there is little room, and no name on the chart where there is none; while the count holds the share it is at the top left too) of this count, not of your own trades. Shown only: no order is placed and no email is sent. The state now, the past signals and what a count on 420 Tokyo shares gave are under the daily chart.",

      // the panel under the chart
      title: "Trading by the 25-day average −20% signals: a count",
      whose: "A count of this rule on past daily bars, not your own trades. The \"price paid\" is the open of the trading day after the buy signal. No order is placed and no email is sent.",
      failed: "This count could not be fetched. That does not mean \"no signal\". It is asked for again the next time the chart is read.",
      priceAt: (at: string) => `the price of ${at} JST`,
      priceOf: (d: string, closed: boolean) => (closed ? `the close of ${d}` : `the price in the daily bar of ${d}`),
      asOf: (price: string, to: string | null) => `Worked out with ${price} (Tokyo prices come about 15 minutes late).${to === null ? "" : ` Judged up to the close of ${to}.`}`,
      heldFor: (days: number) => `${days} trading day${days === 1 ? "" : "s"} since`,
      deepest: (deep: string | null) => (deep === null ? "never under the price paid" : `deepest unrealised loss on the way ${deep}%`),
      says: {
        short: (n: number) => `Only ${n} daily bar${n === 1 ? "" : "s"} so far, too few to judge (judging starts at the 26th).`,
        none: (when: string | null, line: string, avg: string, now: string, gap: string) =>
          `No signal ${when === null ? "now" : `at ${when}`}. The buy line is ¥${line} (20% under the 25-day average, ¥${avg}), ${gap}% below ${when ?? "the price now"}, ¥${now}.`,
        today: (d: string) => `${d} is judged once Tokyo's closing price (15:30) has come (about 15:50 JST, or about 16:30 when there is no trade at the close; it does not wait for the "next bar close" above).`,
        maybeBuy: (when: string | null, now: string, line: string, d: string) =>
          `${when === null ? "The price now" : upper(when)}, ¥${now}, is at or under the buy line, ¥${line}. If the close of ${d} is too, it is a buy signal. It is judged after the session ends (about 15:50 JST, or about 16:30 when there is no trade at the close).`,
        waiting: (when: string | null, now: string, line: string) =>
          `${when === null ? "The price now" : upper(when)}, ¥${now}, is at or under the buy line, ¥${line}, but that is not a buy signal: one comes only on the day the close goes from over the line to at or under it.`,
        bought: (d: string, close: string, avg: string, under: string, gone: boolean, next: string | null) =>
          `A buy signal came at the close of ${d}: ¥${close}, ${under}% under the 25-day average, ¥${avg}. This count ${gone ? "has it bought" : "buys"} at ${next === null ? "the next trading day's open" : `the open of ${next}`}. It is not advice to buy.`,
        boughtOdd: (d: string, jump: string) =>
          `The close of ${d} is at or under the buy line, but on one of the 25 days it is worked out from (${jump}) the price jumped. It may be a share split not adjusted for, so do not take it for a buy signal.`,
        // (after the sentence before it, on its line)
        fell: (move: string) => ` The price moved ${move}% from the day before. It can be a share split not adjusted for: check for news of one.`,
        held: (when: string | null, d: string, paid: string, since: string, now: string, sign: "loss" | "gain" | "even", pl: string, deepest: string) =>
          `Held in this count (bought at the open of ${d}, ¥${paid}; ${since}). ${when === null ? "Now" : `At ${when},`} ¥${now}, ${sign === "loss" ? "an unrealised loss of" : sign === "gain" ? "an unrealised gain of" : "even at"} ${pl}%; ${deepest}.`,
        heldLoss: (when: string | null, avg: string) => `The sell signal comes on a day whose close is at or over both the 25-day average (${when === null ? "now" : "then"} ¥${avg}) and the price paid. That day may never come.`,
        heldGain: (when: string | null, avg: string) => `It is at or over the price paid but still under the 25-day average (${when === null ? "now" : "then"} ¥${avg}), so there is no sell signal.`,
        heldBack: (when: string | null, avg: string) =>
          `The price is back at the 25-day average (${when === null ? "now" : "then"} ¥${avg}) but under the price paid: still a loss. There is no sell signal until a close is at or over the price paid. That day may never come.`,
        maybeSell: (when: string | null, now: string, avg: string, d: string) =>
          `${when === null ? "The price now" : upper(when)}, ¥${now}, is at or over both the 25-day average (${when === null ? "now" : "then"} ¥${avg}) and the price paid. If the close of ${d} is too, it is a sell signal. It is judged after the session ends (about 15:50 JST, or about 16:30 when there is no trade at the close).`,
        heldUnder: (when: string | null, line: string) => `${when === null ? "The price" : upper(when)} is at or under the buy line (¥${line}), but this count already holds the share, so nothing is added.`,
        selling: (d: string, close: string, avg: string, paid: string, gone: boolean, next: string | null) =>
          `A sell signal came at the close of ${d}: ¥${close}, at or over both the 25-day average, ¥${avg}, and the price paid in this count, ¥${paid}. This count ${gone ? "has it sold" : "sells"} at ${next === null ? "the next trading day's open" : `the open of ${next}`}; if that open ${gone ? "was" : "is"} under the price paid, it holds on.`,
        soldToday: (d: string, price: string, pl: string, days: number) => `Sold in this count at the open of ${d}, ¥${price} (${pl}%, ${days} trading day${days === 1 ? "" : "s"}).`,
        keptToday: (sig: string, d: string, open: string) => `A sell signal came on ${sig}, but the open of ${d}, ¥${open}, was under the price paid, so it was not sold.`,
        odd: (jump: string | null) =>
          `On one of the 25 days the average is worked out from${jump === null ? "" : ` (${jump})`} the price jumped, so neither the buy line nor the average is shown now. Whether it is a share split not adjusted for or a real move cannot be told.`,
      },
      heldOdd: (jump: string) => ` * This trade contains a day on which the price jumped (${jump}). It may be a share split not adjusted for.`,
      opening: "Today's open is provisional (it can be corrected later).",
      missing: (d: string, when: string | null) =>
        `The daily bar of ${d} is not complete yet. ${when === null ? "It is counted once it is." : `Until it is, this is the count up to ${when} (the price now is not in it yet).`}`,
      unsure: (d: string) => `The 15:30 price of ${d} could not be confirmed, so the day was judged by the clock at 16:30, with the last price that had come. Its close may still change.`,

      listTitle: (from: string, to: string, whole: boolean) => `${whole ? "Signals of the last ten years" : "Past signals"} (daily bars, ${from} to ${to})`,
      listNote:
        "This count never sells at a loss, so every sale is a gain or 0% by construction. That does not mean the method works, so no win rate is shown. Prices are adjusted for later share splits and can differ from those seen on the day.",
      cut: (from: string) => `Only the daily bars from ${from} on could be read. Whether anything bought before that is still unsold is not known.`,
      buyRow: (sig: string, d: string, paid: string) => `Buy signal ${sig} → open of ${d} ¥${paid}`,
      sellRow: (sig: string, d: string, price: string) => `Sell signal ${sig} → open of ${d} ¥${price}`,
      heldRow: (when: string | null, now: string) => `Still held (${when ?? "now"} ¥${now})`,
      sum: (pl: string, days: number, deepest: string) => `${pl}% · ${days} trading day${days === 1 ? "" : "s"} · ${deepest}`,
      heldSum: (when: string | null, pl: string, since: string, deepest: string) => `${pl}% ${when === null ? "now" : `at ${when}`} · ${since} · ${deepest}`,
      older: "Bought more than ten years ago.",
      backRow: (d: string, close: string, pl: string) => `Back at the 25-day average on ${d}, still a loss (close ¥${close}, ${pl}%)`,
      passedRow: (days: string[]) => `${days.length} signal${days.length === 1 ? "" : "s"} while held (${days.join(", ")}), not bought`,
      refusedRow: (sig: string, d: string, open: string) => `The sell signal of ${sig} was not carried out: the open of ${d}, ¥${open}, was under the price paid`,
      oddRow: (jump: string) =>
        `* Contains a day on which the price jumped (${jump}: a fall of more than 45% or a rise of more than 80% from the day before). Whether it is a split not adjusted for or a real move cannot be told. The totals state it apart.`,
      thinRow: "* On the day it was bought or sold there was no volume, or one single price all day. It may not have been possible to buy (or sell) at that price.",
      more: (n: number) => `Show the other ${n}`,
      less: "Show the newest three only",
      totals: (when: string | null, n: number, sold: number, held: number, mean: string, deep: string, longest: number, passed: number): string[] => [
        `${n} in all (${sold} sold · ${held} still held)`,
        `${mean}% a trade${held > 0 ? ` (those still held at ${when ?? "the price now"})` : ""}`,
        `Deepest unrealised loss on the way ${deep}%`,
        `Longest held ${longest} trading day${longest === 1 ? "" : "s"}${held > 0 ? " (those still held included)" : ""}`,
        ...(passed > 0 ? [`${passed} signal${passed === 1 ? "" : "s"} while held, not bought`] : []),
      ],
      totalsNote: "No costs, tax or dividends. Too few trades to be a guide to what comes. ",
      thinTotals: (n: number, all: number) => `Of the ${all} above, ${n} may not have been possible to buy or sell (those marked *).`,
      // (`alone`: there are no others, so no figures above it)
      oddTotals: (when: string | null, n: number, sold: number, held: number, now: string | null, alone: boolean) => {
        const what = `contain${n === 1 ? "s" : ""} a day on which the price jumped (${sold} sold · ${held} still held${now === null ? "" : `, ${when === null ? "now" : `at ${when}`} ${now}%`})`;
        return alone
          ? `Only ${n}, and ${n === 1 ? "it" : "each"} ${n === 1 ? what : what.replace("contain", "contains")}. It may be a share split not adjusted for, so no totals are given.`
          : `${n} more ${what}. ${n === 1 ? "It is" : "They are"} not in the figures above.`;
      },
      // the day's own signal is no trade before the next open
      pending: (d: string, gone: boolean, next: string | null) =>
        `That of ${d} is counted as bought at ${next === null ? "the next trading day's open" : `the open of ${next}`}, and is listed here ${gone ? "once that day's bar is complete" : "after that"}.`,
      noneYet: (from: string, to: string, other: boolean) =>
        `No ${other ? "other " : ""}buy signal from ${from} to ${to}. On 420 Tokyo shares it came about once in three years a share.`,
      studyTitle: "Does this method work? (a count on 420 Tokyo shares)",
      study: [
        "420 Tokyo shares, drawn by lot from the exchange's codes, were counted on daily bars from 2000 to 24 December 2026 with the same rule as this chart (these are not this share's figures).",
        "Bought 2,192 times. 2,123 were sold (2,072 at a gain, 51 at exactly 0%); on 24 December 2026, 69 were still held (at that day's price −54.7% on average, the worst −99.5%).",
        "With those still held at that day's price, 94.5% are at a gain and a trade makes +11.3%.",
        "94.5% does not mean the method works. Counted on made-up series, the same shares' days in shuffled order, it was 94.6% (+5.2% a trade). The number is high because the rule never sells at a loss.",
        "The gain a trade is larger than on the shuffled series, but that does not prove the method has any power. Companies that no longer exist, through bankruptcy for example, are missing, so it looks better than it was.",
        "On the way, one trade in ten was deeper under water than −38.6%, the deepest −99.6% (by the days' lows).",
        "Sold within 20 trading days: 60.4%; within a year: 93.7%; within five years: 96.3%. One was still unsold that day after 6,662 trading days, about 27 years.",
        "Of the 1,705 bought by 2020, 32 (about 2%) were still unsold that day (about −69% on average).",
        "45 trades containing a day on which the price jumped (a fall of more than 45% or a rise of more than 80% from the day before) were left out; 5 of them were still held that day, −58.5% on average.",
        "No costs, tax or dividends. The future is not known.",
      ],
    },
    trendGuideNote: (pivot: number, minBars: number) =>
      "① ② ④ (automatic): drawn from the closed bars on screen. An up move when the highest high comes after the lowest low, a down move otherwise (one bar holding both is read as down; the later of two equal ones). " +
      `In a down move, ① runs from the highest high with the shallowest fall that keeps every swing high (higher than ${pivot} bars either side, confirmed ${pivot} bars later) down to the low under it — the line touching the swing that sticks up most. Bars that are not swings can stand above it. With no confirmed swing high between the top and the low (a straight fall), ① and ② are not drawn. ` +
      `② is drawn the same way from the highest swing after ①'s touch, when it falls more steeply (the last leg); not when that swing is within ${pivot} bars of the low. ` +
      "Counted from the lowest low's bar on (that bar too), the first bar whose close is above a line is marked \"① broken up\" / \"② broken up\". A later bar making a lower low takes the mark away and the count starts again from that low (a mark on the low's own bar often goes within a few bars). ④ is the lowest low (the end of the move); once the first higher swing low after it is confirmed, the rising line through ④ and that low is drawn, and a close below it is marked \"④'s line broken down\". " +
      "Until that low is confirmed, a provisional line is drawn dotted: from ④ through a dip after it (a bar whose low is under the bar before it, with a later bar's low rising from it; its confirmation is not awaited), the dip with the shallowest rise from ④, so no dip is under the line. A close below it is marked \"④'s provisional line broken down\"; when a later dip changes it, the line and its mark change too. No provisional line while the price has not dipped since ④. " +
      "An up move is the same with highs and lows swapped. " +
      `③ is the blue band of "Horizontal zones ③". Not drawn with fewer than ${minBars} bars on screen; redrawn from the bars on screen when the chart is moved or moves on with a new closed bar, so ① changes when its start leaves the screen. ` +
      "Judged on closed bars. Trading the breaks was counted once, on 1-hour bars (five pairs, gold and 12 stocks, December 2026): no form was shown to win. Shown only: no signal or email uses it.",
    trendGuideBreak: (n: string, up: boolean, counter = false, provisional = false) =>
      `${n}${counter ? (provisional ? "'s provisional line" : "'s line") : ""} broken ${up ? "up" : "down"}`,
    trendGuideExtreme: (low: boolean, price: string) => `④ ${low ? "low" : "high"} ${price}`,
    // the line from ④ not drawn yet (the second line of ④'s label)
    trendGuideWaiting: (low: boolean) => (low ? "(rising line once the next higher low forms)" : "(falling line once the next lower high forms)"),
    // only ④'s provisional line drawn (dotted) so far
    trendGuideProvisional: (low: boolean) => (low ? "(dotted until the higher low is confirmed)" : "(dotted until the lower high is confirmed)"),
    srZoneTitle: (lo: string, hi: string, highs: number, lows: number, dates: ReadonlyArray<string>) =>
      `Horizontal zone ${lo}–${hi}: ${highs} highs, ${lows} lows (${dates.join(", ")})`,
    // #151: the owner's video's ULTRA EN, rebuilt from what the video shows
    ultraNote:
      "ULTRA (the video's \"ULTRA EN\" by F-INVEST on TradingView, rebuilt from the settings and marks the video shows. It is invite-only and its author has no published script (it is handed out on Telegram), so its code cannot be read and its signals may differ): " +
      "Sell on the closed bar where RSI(14) crosses back under 70 from above, Buy where it crosses back over 30 from below (the video's settings: RSI 14, overbought 70, oversold 30, trade mode \"Trend-f...\". On the video's chart the Sell comes a little after a top and the Buy a little after a bottom, so this app reads it as entering once the stretch starts to turn). " +
      "Entered at that bar's close with a stop of 13 and targets of TP1 4, TP2 10, TP3 16 (#192: the distances of the lines on the chart of a second F-INVEST video, its premium \"F-INVEST PREMIUM\" on gold. That video's settings dialog reads a stop of 15 and TP3 15, but its chart's lines put the stop about 13 away and TP3 16; the chart's were taken. The signals are still this video's: the premium version's filters are not built). Dollars on gold; on a currency pair the same numbers are pips (the video is gold only, and $10 taken as a price would be ten yen on USD/JPY; this is this app's choice). The first video's numbers were a stop of 10 and TP1 5, TP2 10, TP3 15 (a sell at 4327.154 with its stop at 4337.154 and TP1 at 4322.154); this app then set a currency pair's stop at 30 pips (#166) and its targets at 20, 40 and 60 pips (#173), and gold's stop at $10 and its targets at $30, $60 and $90 (#168). " +
      "★TP1 to ★TP3 on the bars that reached them, a small × where the stop came before TP1. The newest signal's box (green entry, red to the stop, blue to the targets; its prices in room left to the right of the newest bar while it is open, faint once it has ended) and the row above the chart: how many signals reached TP1, TP2, TP3 and the stop among the bars read, each as a share of the total (TP1 + stop); the win rate is TP1's share, counted as the video's table counts. " +
      "A bar that reaches both the stop and a target counts the stop; a stop after TP1 ends the trade and is not counted as a stop. Each signal is followed on its own to its stop or TP3. The video's MACD (off) and Heikin Ashi MACD sections are not built. " +
      "Against the video's \"80% win rate\" (on gold; the premium video's table shows TP1 at 80–82%), measured here on GMO's FX pairs with the 13-pip stop and TP1 4 pips (January 2024–September 2026, spread paid; the signals the emails send, entered at their bar's close), TP1 came before the stop 71.9% of the time on 5-minute bars, 72.0% on 15-minute, 72.8% on 1-hour, 74.5% on 4-hour and 53.0% on daily. The 13-pip stop is 3.25 times TP1's distance, so with no drift in price about 76% of random entries would reach TP1 before the stop, and paying the spread takes that lower. Closing all of it at TP1 or the stop (or after five days, where neither was reached) lost 1.62, 1.51, 1.60, 0.94 and 8.79 pips a trade on average. Gold, measured on Dukascopy's prices cut into bars as Twelve Data's (spread paid) with TP1 $4 and a $13 stop, reached TP1 before the stop 73.0% of the time on 5-minute bars, 73.6% on 15-minute, 72.1% on 1-hour, 72.5% on 4-hour and 42.3% on daily (breaking even needs more than 76%, and more to pay the spread), losing $0.87, $0.78, $1.05, $1.02 and $6.41 a trade on average. The pairs read from Twelve Data other than gold were not measured. Nor were the 1, 2, 3, 4, 10 and 30-minute, 2 and 8-hour, weekly and monthly charts. Closed bars only. The email alerts (the charts chosen in Settings) use it too.",
    ultraTable: { tp1: "TP1", tp2: "TP2", tp3: "TP3", sl: "SL", total: "TOTAL", winRate: "WIN RATE" },
    ultraTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[]): string =>
      `ULTRA ${side === "BUY" ? "buy" : "sell"}: entry ${entry}, stop ${sl}, TP1 ${tps[0]}, TP2 ${tps[1]}, TP3 ${tps[2]}`,
    ultraHit: (what: string, price: string): string => `ULTRA: ${what === "SL" ? "stop" : what} ${price} reached`,
    // #156: Q-Trend's newest signal with ULTRA's numbers
    qtPlanTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[]): string =>
      `Q-Trend ${side === "BUY" ? "buy" : "sell"} (ULTRA's stop and targets): entry ${entry}, stop ${sl}, TP1 ${tps[0]}, TP2 ${tps[1]}, TP3 ${tps[2]}`,
    maCrossTitle: (side: "GC" | "DC", fast: string, slow: string): string =>
      side === "GC" ? `Golden cross (${fast} crossed above ${slow})` : `Dead cross (${fast} crossed below ${slow})`,
    // #291: the owner's video's way on the moving averages' chart (docs §8.112)
    // (`status`: why no mark may be drawn — the bars before the chart still
    // read or not read, or fewer bars on the chart than `minBars`)
    sweepxNote: (gold: boolean, partial: boolean, status: "ready" | "loading" | "error" | "few", minBars: number): string =>
      "Liquidity sweep + EMA cross (a gold trader's Instagram video's way, made into a rule by this app; docs §8.112): " +
      "BUY on the closed bar where EMA 20 crosses above EMA 80, when the lows since the last cross down went below the last wave's trough (the lowest low from the cross down before it to the bar before the last one): the cross after the last low was taken once, a \"liquidity sweep\". SELL the mirror (EMA 20 crossing below after the last high was taken). " +
      `Entered at the bar's close; the stop a pip beyond the lowest low of the last 5 bars (a SELL's, the highest high); the targets 15 and 20 pips (${gold ? "a pip being $0.10 on gold: $1.50 and $2.00" : "0.15 and 0.20 yen on a yen pair, 0.0015 and 0.0020 on another; $1.50 and $2.00 on gold"}). The blue box reaches the second target (the first dashed in it), the gray one the stop; the dotted yellow line is the low (high) that was taken. The break of structure is not waited for (the owner's choice). ` +
      "The lines are EMA 20 and EMA 80 whatever the moving averages above are set to. Each bar is judged on the 600 closed bars ending at it, as the email is (crosses counted from the 241st of them on)" +
      (partial ? "; where this chart holds fewer, on what it holds, drawn fainter (the email only where it has 600). " : ". ") +
      "On gold's 1-minute chart the same decision can be emailed (Settings → Email alerts → \"Liquidity sweep + EMA cross\"). This rule's win rate and its profit or loss a trade have not been measured." +
      (status === "loading"
        ? " The bars before the chart are being read; no mark is drawn until they are in."
        : status === "error"
          ? " The bars before the chart could not be read, so no mark is drawn for now."
          : status === "few"
            ? ` This chart has fewer than ${minBars} bars, so no mark is drawn (crosses count from the 241st bar judged on).`
            : ""),
    sweepxTitle: (side: "BUY" | "SELL", entry: string, sl: string, tps: string[], level: string, full: boolean): string =>
      `Liquidity sweep + EMA cross ${side}: entry ${entry}, stop ${sl}, TP1 ${tps[0]}, TP2 ${tps[1]} (the ${side === "BUY" ? "low" : "high"} taken ${level})` +
      (full ? "" : "; judged on fewer than 600 bars"),
    sweepxTaken: (side: "BUY" | "SELL"): string => (side === "BUY" ? "Low taken" : "High taken"),
    // #387
    emaReturnNote: (partial: boolean, status: "ready" | "loading" | "error" | "few", minBars: number): string =>
      "EMA cross + return move (an Instagram video's way — GBP/JPY scalping on the 15-minute chart — made into a rule by this app; docs §8.130): " +
      "EMA 20 crossing above EMA 200 (a golden cross) starts a buy, crossing below (a dead cross) a sell. After the cross, a candle reaching the 200 EMA is waited for (a buy: its low at or under it). Among the swing highs made after that touch (higher than the 3 bars on each side) and below A, the highest high since the cross, the highest is B: the horizontal line at B's high and the diagonal line through A and B. " +
      "Once a close is above both lines, the 1st and 2nd bars after it do not count; from the 3rd, a bar whose low comes back to the horizontal is the return move, and the bar that closes above its body (the higher of its open and close) is the entry (BUY). " +
      "The stop is the lowest low from the bar that broke the diagonal to the entry, target 1 is A (the latest high), target 2 is wave 1's height (from the touch to B) added to wave 3's start (the lowest low from B to the break; none when not above the entry). A reached before an entry: no trade; a close back under the horizontal: the break failed and the lines are drawn again. A sell is the mirror. " +
      "The video draws its lines by hand and gives no numbers, so the 3 bars on each side, where the stop goes and the like are this app's. " +
      "Green is EMA 20, the dashed purple line EMA 200 (on the 600 bars the newest closed bar is judged on; not the moving averages above), orange the diagonal, the dashed amber line the horizontal, the amber dot the return move, the blue box to target 1 and the gray one to the stop. While a setup is forming, its lines so far and A (dotted blue) are drawn. " +
      "Each bar is judged on the 600 closed bars ending at it (as the email; a cross counts from the 401st of them only, so a setup taking more than some 200 bars from the cross to the entry gets no mark)" +
      (partial ? ". Marks where this chart holds fewer than 600 bars are judged on what it has, and drawn fainter (the email judges on 600 only). " : ". ") +
      "On the 15-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, emails are sent on the same decision (Settings → Email alerts → \"EMA cross + return move\"). " +
      "Measured on the five currency pairs' 15-minute bars (not gold) over the last 52 weeks (2025-10-26 to 2026-10-29): 22 entries; with the stop and target 1, 11 won and 11 lost (50.0%), +18.2 pips a win and −16.7 pips a loss on average, +0.7 pips a trade (spread not paid; the video's 60% cannot be confirmed on so few). Held with no stop until target 1, 20 of the 22 reached it (+21.4 pips on average; 35 bars to it in the middle, 1,894 at most) and 2 have not yet (open at −786.1 and −607.2 pips, held 18,594 and 11,741 bars); counting those at the last close, −964.7 pips in all, −43.9 pips a trade. The price went against the entry 7.7 pips in the middle and 861.2 pips at most. Gold and the other instruments and timeframes are not measured. " +
      (status === "loading"
        ? "The bars before the chart are still being read; no mark is drawn until they are."
        : status === "error"
          ? "The bars before the chart could not be read, so no mark is drawn now."
          : status === "few"
            ? `This chart has fewer than ${minBars} bars, so no mark is drawn (a cross counts from the 401st bar judged on only).`
            : ""),
    emaReturnTitle: (side: "BUY" | "SELL", entry: string, stop: string, tp1: string, tp2: string | null, rr: string, neck: string, full: boolean): string =>
      `EMA cross + return move ${side}: entry ${entry} · stop ${stop} · TP1 ${tp1}${tp2 === null ? "" : ` · TP2 ${tp2}`} (TP1 to stop ${rr} : 1, horizontal ${neck})` +
      (full ? "" : ". Judged on fewer than 600 bars"),
    emaReturnState: (side: "BUY" | "SELL", phase: "touch" | "lines" | "retest" | "done", a: string, neck: string | null): string => {
      const buy = side === "BUY";
      const head = `Now: a ${buy ? "buy" : "sell"} (after a ${buy ? "golden" : "dead"} cross) — `;
      const target = ` (the latest ${buy ? "high" : "low"} A ${a})`;
      if (phase === "touch") return `${head}waiting for a candle to reach the 200 EMA${target}.`;
      if (phase === "lines")
        return neck === null
          ? `${head}the 200 EMA was reached; waiting for a swing ${buy ? "high" : "low"}${target}.`
          : `${head}waiting for a close ${buy ? "above" : "below"} the horizontal ${neck} and the diagonal${target}.`;
      if (phase === "retest") return `${head}the lines are broken; waiting for the return move to the horizontal ${neck ?? ""} and a close past that bar's body${target}.`;
      return "";
    },
    // #392: the owner's video's similar-past forecast (docs §8.135). `status`:
    // the deep history still read ("loading"), or too few bars for the places
    analogNote: (status: "ready" | "loading" | "few", searched: number, window: number, horizon: number): string =>
      "Similar-past forecast (the indicator of an Instagram video, @KFX024 on TradingView, that \"finds past markets like now and forecasts what comes next from how they went\", made into a fixed rule in this app; the video names neither the indicator nor its maths, so this is not the same one; docs §8.135): " +
      `the 10 past places in the newest ${window.toLocaleString("en-US")} bars whose last 20 closes moved most like the newest 20 (places at least 20 bars apart), each place's next ${horizon} bars laid on the newest close and drawn to the right. ` +
      "The grey dotted line is the middle of the 10 (the median), the green line the highest of them and the red line the lowest. The video's way: consider buying when the grey line points up, set the stop by the green and red lines and the target by the grey one. " +
      "This is a search for similar shapes, not AI; a similar shape need not be followed by a similar move. " +
      "Measured on five pairs (USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD; GMO's bars, January 2024 to October 2026, spread not paid), the grey line's direction 20 bars ahead was right 50.8% of the time on 15-minute bars, 51.5% on 1-hour and 50.7% on 4-hour bars: less often than always saying the more common direction (up: 52.4%, 53.0%, 54.7%), and its price 20 bars ahead was further off than \"no change\". No forecasting power was found. " +
      "The video's way (in at the bar after the grey line turns, the target at its end, the stop beyond the band) won about 93-94% of trades but made +0.02 pips a trade on 15-minute bars, +0.16 on 1-hour and −0.12 on 4-hour (a near target and a far stop make the win rate high by construction: on 15-minute bars the average win was +4.1 pips and the average loss −33.4). Gold and shares were not measured. " +
      (status === "loading"
        ? "The bars before the chart are still being read; nothing is drawn until they are."
        : status === "few"
          ? "Too few bars to find 10 places; nothing is drawn."
          : searched < window
            ? `${searched.toLocaleString("en-US")} bars were searched (fewer than the rule's ${window.toLocaleString("en-US")}).`
            : ""),
    analogTitle: (mid: string, up: string, lo: string, horizon: number, near: ReadonlyArray<string>, places: number, searched: number): string =>
      `Similar-past forecast (${horizon} bars ahead): grey (centre) ${mid}, green (top) ${up}, red (bottom) ${lo}. ${places} similar places` +
      (near.length > 0 ? ` (nearest first: ${near.join(", ")}, …)` : "") +
      `, ${searched.toLocaleString("en-US")} bars searched`,
    macd: {
      name: (fast: number, slow: number, signal: number) => `MACD ${fast} ${slow} ${signal}`,
      note: "MACD (as TradingView's built-in computes it, its defaults 12, 26, 9): the blue line is EMA 12 − EMA 26, the orange line its 9-bar EMA (the signal), the bars their difference (the histogram: over 0 and growing dark green, shrinking light green; under 0 and falling dark red, rising light red). The line over 0 leans up; crossing above the signal is the momentum turning up. No chart mark uses it; only the \"MACD fade\" and \"Stock MACD\" email alerts do.",
    },
    adx: {
      name: (di: number, adx: number) => `ADX ${di} ${adx}`,
      note: "ADX and DMI (as TradingView's built-in 'Directional Movement Index' computes it, its defaults 14, 14): the pink line is ADX (how strong the trend is, not its direction), blue +DI (the move up), orange −DI (the move down). ADX over 25 (dotted) is a trend being there: up while +DI is on top, down while −DI is. Under 25 is a sideways market. Shown only: no signal uses it.",
    },
    // 2026-12-17: the bars under the price — a share's volume (Yahoo's), a
    // pair's and gold's range (their feeds give no volume)
    volume: {
      name: (stock: boolean) => (stock ? "Volume" : "Range (high − low)"),
      note: (stock: boolean) =>
        stock
          ? "Volume: the shares traded during each bar, read from Yahoo Finance's public data (the same as the stock chart's bars). Each bar's colour is set by its own open and close (green when the close is at or above the open, red when below). The bars' height is scaled to the largest volume among the bars on screen. A bar Yahoo gives no volume for has no volume bar drawn. No volume bar is drawn for the forming bar (nor for a bar the price started): its volume is only what it was when the bars were read and does not grow with the price. Japanese prices lag the market by about 15 minutes (measured on 2026-11-06). As the volume is read from the same Yahoo bars, a Japanese bar's volume bar is drawn once those late prices are in and the bar has closed. The volume can still change after that; the change comes in when the bars are next read. Shown only: no signal is judged on it."
          : "Range (high − low): each bar's high minus its low. It is not volume. GMO Coin and Twelve Data, from which this app reads the currency pairs' and gold's bars, send no volume (gold's 1-minute bars are made from the Swissquote prices the server records, and have none either), so this range is drawn in its place, as bars of the same kind. Each bar's colour is set by its own open and close (green when the close is at or above the open, red when below). The bars' height is scaled to the largest range among the bars on screen. The number is in the price's own unit (yen for USD/JPY, dollars for gold). Shown only: no signal is judged on it.",
    },
    // #143
    emaNote: (
      lines: ReadonlyArray<string>,
      others: ReadonlyArray<string>,
      bars: number | null,
      status: "loading" | "ready" | "error" | "deepLoading" | "deepShort",
      short: ReadonlyArray<{ label: string; need: number } & ({ kind: "none" } | { kind: "short"; late: boolean; rough: "little" | "much" | null })>,
      canSet: boolean,
      deepFrom: number | null,
      // #201: whether the GC / DC are on this chart (not on the moving averages' own)
      crosses: boolean,
    ) =>
      `Moving averages ${lines.join(", ")}: averages of the close (EMA exponential, SMA simple; TradingView's arithmetic). ` +
      (canSet ? "Each line's length and kind are chosen at its ⚙. " : "With a plan that has the indicators, each line's length and kind are chosen at its ⚙. ") +
      "A close above the line is an upward flow, below it a downward one. " +
      "#142 compared 31 indicators on past charts (11 pairs, 15min/1h/4h, 2024-01 to 2026-09): the flow across the chart's 120 bars (about 3–4 weeks on 4h) was read best by the close above or below EMA 50 (71.6% on the later period; the stochastic 68.3%), and a larger flow (about 2–3 months on 4h) by the 200-bar averages. " +
      "They read where the flow has been: over the next 48 bars the price went the reading's way about half the time. On 4h alone, the later period could not tell EMA 50 from the stochastic. " +
      (others.length > 0 ? `#142 measured only SMA 25, 75, 200 and EMA 50, 200 of the moving averages; ${others.join(", ")} not. ` : "") +
      "An EMA keeps some of its first value (the average of its first n closes), so it is TradingView's only with some three times its length of bars. " +
      (deepFrom !== null
        ? `While a line longer than ${deepFrom}, or one the bars the chart always reads are too few for, is on${crosses ? " (the GC / DC's lines too)" : ""}, the chart reads deep into the bars before its own (on the hourly chart and the like, the first time takes a while). `
        : "") +
      (status === "loading"
        ? "Loading the bars before the chart's. "
        : status === "error"
          ? "Not shown: the bars before the chart's could not be read (tried again on the next bar). "
          : (status === "deepLoading"
            ? "Reading deep into the bars before the chart's (until then, drawn over the bars it always reads). "
            : status === "deepShort"
              ? "The deep bars could not all be read, so drawn over the bars it always reads (tried again on the next bar). "
              : "") +
            `Computed over ${bars ?? 0} bars (including those before the chart's). ` +
            short
              .map((x) => {
                if (x.kind === "none") return `${x.label} needs ${x.need} bars, and ${bars ?? 0} could be used, so it is not drawn. `;
                const off = x.rough ? `may differ ${x.rough === "much" ? "a lot" : "a little"} from TradingView's` : "";
                return x.late
                  ? `${x.label} starts within the chart: too few bars before its first${off ? `, and ${off}` : ""}. `
                  : `${x.label} ${off}: too few bars to compute it over. `;
              })
              .join("")) +
      "Shown only: no signal or email uses them.",
    // #136
    supertrendNote:
      "SuperTrend (a port of the code KivancOzbilgic published on TradingView): a line at the high–low midpoint ± 3 × ATR(10). While the trend is up the lower line shows (green), while down the upper one (red); the line only rises in an uptrend and only falls in a downtrend. When a close crosses the line on the other side the trend turns, marked with a dot and Buy / Sell on the line. The space between the line and the candles' average (open, high, low, close) is tinted. Judged on closed bars only, not drawn on the bar still forming. As its author says, it does not work in a sideways market. Not yet measured on past data (the SPECTRA style, the same mechanism smoothed by a Kalman filter, did no better than entering at random in #120). Shown only: no signal or email uses it.",
    // #385: WillyAlgoTrader's AMD Po3 with Live Edge Stats
    amdPo3Note: (total: number | null, status: "loading" | "ready" | "error", warm: number) =>
      "AMD Po3 with Live Edge Stats (a port of the code WillyAlgoTrader published on TradingView, Pine v6, v2.4.0, at its default settings): " +
      "where the range has narrowed (the 20-bar high–low width in the bottom 25% of its last 200 values, and at least 0.15% of the price) it draws an accumulation box (blue, dashed), bounded by the pivots (3 bars each side) inside it. " +
      "Once the box is 12 bars old, a break beyond its top or bottom by more than 10% of its width is a sweep (the orange box); a close back inside within 6 bars marks M (the sweep's tip) and D ▲ (buy) or D ▼ (sell), and a reference trade opens at that bar's close (the green box). " +
      "Its stop (red) is 0.4 × ATR 14 beyond the sweep's tip, its target (green, dashed) the 1.5 extension of the sweep (0 at the tip, 1 at the opposite edge), its entry dotted. It ends at the target, the stop or after 64 bars, written in R (the entry-to-stop distance as 1) as ✓, ✗ or ◌ (both on one bar counts as the stop, AMB ✗). " +
      "A sweep that does not come back, a break of both sides, or 96 bars without a sweep end the range: BREAKOUT, 2-SIDE, NEWS BAR, EXPIRED. Judged on closed bars. The table below is the original's, counted over the bars this chart could read (TradingView counts over a longer history). Its target rate and R are the original's counts, not measured by this app. " +
      "The original's higher-timeframe bias, killzone, liquidity and depth filters (off by default) are not offered. The original lays its table over the chart's top right; here it is under the chart, not to cover the newest candles. " +
      (status === "loading"
        ? "Loading the bars before the chart's (drawn after). "
        : status === "error"
          ? "Not shown: the bars before the chart's could not be read (tried again on the next bar). "
          : `Bars read: ${(total ?? 0).toLocaleString("en-US")} (the first ${warm} warm it up and are not judged). `),
    // #176
    zlTemaTitle: (side: "BUY" | "SELL"): string =>
      side === "BUY" ? "Zero-lag TEMA L (the fast line crossed over the slow one)" : "Zero-lag TEMA S (the fast line crossed under the slow one)",
    zlTemaNote: (before: number | null, status: "loading" | "ready" | "error", settle: number, rough: number) =>
      "Zero-lag TEMA Crosses (a port of the code loxx published on TradingView, Pine v5, MPL 2.0, with its defaults: the close, fast 22, slow 144): " +
      "two lines, each the TEMA (3 × (EMA1 − EMA2) + EMA3) of the TEMA of the close. While the fast line is above the slow one, it and the candles are green, otherwise red (the candles take its colours over the other indicators'). The slow line is white (dark on a light background). " +
      "L (a yellow ▲ under the candle) where the fast line crosses over the slow one, S (a fuchsia ▼ over it) where it crosses under. Judged on closed bars. " +
      `The slow line is TradingView's only with some ${settle.toLocaleString("en-US")} bars before it, so while this is on the chart reads deep into the bars before its own (on the hourly chart and the like, the first time takes a while). One thing differs from the original: each EMA starts from the first value (over the bars the chart can read, it comes to TradingView's line sooner). ` +
      (status === "loading"
        ? "Loading the bars before the chart's (the lines and marks come after). "
        : status === "error"
          ? "Not shown: the bars before the chart's could not be read (tried again on the next bar). "
          : before !== null && before < settle
            ? (before === 0 ? "No bars before the chart's could be read" : `Only ${before.toLocaleString("en-US")} bars before the chart's could be read`) +
              `, so the slow line and the L/S marks may differ ${before < rough ? "a lot" : "a little"} from TradingView's (some ${settle.toLocaleString("en-US")} make them the same). `
            : `Bars before the chart's: ${(before ?? 0).toLocaleString("en-US")}. `) +
      "Not tested on past charts. Shown only: no signal, email or record uses it.",
    // #137
    utBotNote:
      "UT Bot Alerts (a port of the code QuantNomad published on TradingView; UT Bot by Yo_adriiiiaan from an idea of HPotter): a trailing stop kept 1 × ATR(10) from the close; Buy (under the candle) where the close crosses over it, Sell (over the candle) where it crosses under. Candles are painted green while the close is above the stop and red while below (over Zone Shift's colours). As in the original, the stop itself is not drawn. Its Heikin Ashi option (off by default there) is not ported. Judged on closed bars only; the bar still forming is not painted. Not measured on past data. Shown only: no signal or email uses it.",
    kalmanNote:
      "SPECTRA-style = the processing order SentioEdge publishes for SPECTRA, rebuilt: the high–low midpoint and ATR(10) smoothed by a Kalman filter → Supertrend (3 ATR) → ▲▼ only when RSI(14) is above 50 (below for a sell). Green = up, red = down; the cloud is the gap to the smoothed price. Its Smart Trail (not published) and volume classification (GMO's bars have no volume) are not in it. Marked on closed bars only. On past data (11 pairs, 15m/1h/4h, stop 1 ATR, target 2x, spread paid, 2025-07 on): 7,164 trades, 29.4% won (break-even 33.3%), −0.116R each — no different from entering at random (1h: −0.031R, +0.05R over random, within noise). The RSI filter removed about 1 in 7,000. #132's first-period best (ATR 7, 1.5x) did worse on the second period (29.2% won; this setting 29.4%), so these were put back. No signal or email uses it.",
    hide: "Hide",
    show: "Show",
    foldList: "Fold the list",
    // #144: as iSPEED FX lays its chart out
    notesTitle: "How to read the chart, and the indicators",
    info: "About",
    groups: {
      signals: "Signals and positions",
      trend: "Trend (drawn over the price)",
      oscillator: "Oscillators (under the price)",
    },
    ohlc: (o: string, h: string, l: string, c: string) => `O ${o} H ${h} L ${l} C ${c}`,
    priceAuto: "Auto",
    priceAutoHint: "Fit the price scale again",
    // #201: the last sentence only on a chart that opens so
    gestureHint: (landscape: boolean) =>
      "Long-press for the crosshair (it follows the finger; tap again to hide it). Drag the price scale on the right up or down to stretch it (Auto puts it back), the time scale at the bottom sideways to zoom." +
      (landscape ? " Turn the phone on its side for full screen." : ""),
    tabsLabel: "Timeframe",
    // A timeframe the control bar does not offer (the higher rungs of a chain)
    tf: (tf: string) => tf,
    // #160: the drawing tools
    draw: {
      title: "Drawing tools",
      open: "Draw on the chart",
      openShort: "Draw",
      tools: {
        trend: "Trend line",
        ray: "Ray",
        extended: "Extended line",
        hline: "Horizontal line",
        hray: "Horizontal ray",
        vline: "Vertical line",
        channel: "Parallel channel",
        fib: "Fibonacci retracement",
        fibTime: "Fib time zone",
        fibFan: "Fib fan",
        fibArc: "Fib arcs",
        rect: "Rectangle",
        text: "Text",
        arrowUp: "Arrow up",
        arrowDown: "Arrow down",
        measure: "Price and time range",
        long: "Long position",
        short: "Short position",
      },
      short: {
        trend: "Trend",
        ray: "Ray",
        extended: "Extended",
        hline: "Horizontal",
        hray: "H. ray",
        vline: "Vertical",
        channel: "Channel",
        fib: "Fib",
        fibTime: "Fib time",
        fibFan: "Fib fan",
        fibArc: "Fib arc",
        rect: "Rectangle",
        text: "Text",
        arrowUp: "Up",
        arrowDown: "Down",
        measure: "Measure",
        long: "Long",
        short: "Short",
      },
      pick: "Pick a drawing tool",
      pickShort: "Tools",
      groups: { lines: "Lines", fib: "Fibonacci", marks: "Shapes, text and measures" },
      clearAsk: "Remove every drawing of this pair?",
      magnet: "Magnet (snap to open, high, low, close)",
      magnetModes: { off: "Off", weak: "Weak", strong: "Strong" },
      keep: "Keep drawing (stay on the tool after a drawing)",
      hideAll: "Hide all drawings",
      showAll: "Show the drawings",
      undo: "Undo",
      redo: "Redo",
      clearAll: "Remove this pair's drawings",
      clearYes: (n: number) => `Remove all ${n}`,
      clearNo: "Cancel",
      close: "Close the drawing tools",
      color: "Colour",
      width: "Width",
      style: "Line style",
      styles: { solid: "Solid", dashed: "Dashed", dotted: "Dotted" },
      text: "Edit the text",
      textPlaceholder: "Type here",
      defaultText: "Text",
      lock: "Lock (keep it in place)",
      unlock: "Unlock",
      copy: "Copy",
      remove: "Remove",
      deselect: "Deselect",
      hintStart: "Pick a tool under Tools, then tap (or drag) on the chart. Tap a drawing to select it: move it, change its colour or width, or remove it. Drawings are kept per pair and show on every timeframe.",
      hintTool: (name: string, left: number, total: number) =>
        total === 1
          ? `${name}: tap where it goes (or drag and let go)`
          : left === total
            ? `${name}: tap the first point (or drag and let go for the second)`
            : `${name}: ${left} more. Tap the next point (or drag and let go)`,
      hintSelected: "Drag the drawing to move it, a round handle to move that point. Tap an empty spot to deselect.",
      hintHidden: "The drawings are hidden (the eye shows them)",
      hintFull: (n: number) => `A pair takes up to ${n} drawings. Remove one to draw another.`,
      measure: (move: string, dist: string, pct: string, bars: number, span: string) => [`${move} (${dist}, ${pct}%)`, `${bars} bars, ${span}`],
      span: (d: number, h: number, m: number) => [d > 0 ? `${d}d` : "", h > 0 ? `${h}h` : "", m > 0 ? `${m}m` : ""].filter((x) => x !== "").join(" ") || "0m",
      target: (price: string, dist: string) => `Target ${price} (${dist})`,
      stop: (price: string, dist: string) => `Stop ${price} (${dist})`,
      ratio: (r: string) => `Risk/reward 1:${r}`,
    },
  },

  // #104: the RSI(14) × Parabolic SAR reading, the next-close prices at
  // which the rule fires, and the evidence the rule was adopted on
  rsiSar: {
    title: "RSI × Parabolic SAR",
    rule: "Buy: RSI(9) comes back above 25 from 25 or below, with the SAR under price. Sell: RSI comes back below 75 from 75 or above, with the SAR over price. Both are judged on closed bars (the RSI length and levels were searched in #132 and are the ones that won most often on past charts; they were RSI(14), 30/70).",
    nowTitle: "Now",
    rsi: (prev: string, now: string) => `RSI(9) ${prev} → ${now}`,
    sar: (level: string, below: boolean) => `Parabolic SAR ${level} (${below ? "under price, the buy side" : "over price, the sell side"})`,
    fired: (side: string) => `The newest closed bar gave a ${side} signal`,
    noSignal: "No signal on the newest closed bar",
    adviceTitle: "Where to act (judged on the next bar's close)",
    sides: { BUY: "Buy", SELL: "Sell" },
    ready: {
      BUY: (price: string, dist: string) => `If the next bar closes above ${price}, the buy conditions are met (${dist} from the current price).`,
      SELL: (price: string, dist: string) => `If the next bar closes below ${price}, the sell conditions are met (${dist} from the current price).`,
    },
    holdSar: {
      BUY: (level: string) => `That bar's low must also stay above the SAR at ${level}.`,
      SELL: (level: string) => `That bar's high must also stay below the SAR at ${level}.`,
    },
    notReady: {
      BUY: (price: string, dist: string, sar: string) =>
        `Not set up yet. First a close at or below ${price} has to take RSI under 25 (${dist} from the current price). After that, when RSI comes back above 25 with price above the SAR (now ${sar}), it is a buy.`,
      SELL: (price: string, dist: string, sar: string) =>
        `Not set up yet. First a close at or above ${price} has to take RSI over 75 (${dist} from the current price). After that, when RSI comes back below 75 with price below the SAR (now ${sar}), it is a sell.`,
    },
    plan: (entry: string, stop: string, target: string) => `The plan then: entry ${entry} · stop ${stop} · target ${target}`,
    costlyNext: (jstHour: number) => `The next bar closes in the ${jstHour}:00 JST hour, when the spread widens; the app stands aside then even if the conditions are met.`,
    adviceNote: "The rule is judged on the close. Touching the price during the bar does not meet it. The levels change every bar, so analyse again after the next bar closes.",
    windowTitle: (bars: number) => `Signals in these ${bars} bars`,
    tally: (side: string, n: number, wins: number, losses: number) => `${side} ${n} (${wins} won · ${losses} lost)`,
    method: (stopAtr: number, rr: number, horizon: number) =>
      `Stop ${stopAtr} ATR, target ${rr}× the stop, judged within ${horizon} bars on mid prices without the spread.`,
    evidenceTitle: "Tested on past charts",
    evidence: (period: string, pairs: number, win: number, n: number, breakeven: number) =>
      `${period}, ${pairs} pairs: won ${win}% (${n} trades). Breaking even needs ${breakeven}%.`,
    hit: (hit: number, n: number, blind: number) =>
      `Direction right (1 ATR either way, whichever came first): ${hit}% (${n}). Entering every bar: ${blind}%.`,
    notMeasured: (tf: string) => `Not tested on ${tf}. Below are the 15-minute, 1-hour and 4-hour results together.`,
    belowBreakeven: "In the test, this rule's win rate did not reach break-even.",
    unavailable: (reason: string) => `RSI and SAR could not be computed (${reason})`,
  },

  live: {
    // #201: the moving averages' own chart, under the live chart
    maTitle: "Moving averages chart",
    maNote: (allowed: boolean) =>
      "The candles, the moving averages, the marks of the video's way (liquidity sweep + EMA cross), and the horizontal zones ③ and trend lines ① ② ④ (#393, #394) only (no other signal marks, strips or indicators). Its pair and timeframe are chosen here, apart from the chart above. " +
      (allowed
        ? "The three lines' lengths and kinds, and the switches of the moving averages, the horizontal zones ③ and the trend lines ① ② ④, are the live chart's above: a change on either is made on both. "
        : "The moving averages, the marks, ③ and ① ② ④ are drawn with a plan that has the indicators (Pro). ") +
      "The prices come as on the chart above (GMO Coin's public rates for its pairs; for the other pairs and gold, Twelve Data's bars and Swissquote's prices; gold's 1-minute bars are made of Swissquote's prices recorded every 3 seconds or so). The moving averages are shown only. On gold's 1-minute chart the liquidity sweep + EMA cross marks are judged as the email alerts are (Settings → Email alerts).",
    title: "Live chart",
    connecting: "Connecting…",
    updated: (clock: string) => `Updated ${clock}`,
    pairsLabel: "Pairs",
    intervalsLabel: "Timeframe",
    // #127: gold's spread in dollars
    bidAskUsd: (bid: string, ask: string, spread: string) => `Bid ${bid}   Ask ${ask}   Spread $${spread}`,
    bidAsk: (bid: string, ask: string, spreadPips: string) => `Bid ${bid}   Ask ${ask}   Spread ${spreadPips} pips`,
    closed: "Market closed (last price)",
    loading: "Loading the chart…",
    error: "The chart could not be loaded. It tries again every minute.",
    maintenance: "GMO Coin's price feed is down for maintenance (it happens at weekends), so the chart cannot be shown now. It checks every minute and appears as soon as the feed is back.",
    maintenanceShort: "Feed maintenance",
    viewLabel: "Signals shown",
    pairNames: {
      "USD/JPY": "US Dollar / Japanese Yen",
      "EUR/USD": "Euro / US Dollar",
      "GBP/USD": "British Pound / US Dollar",
      "EUR/JPY": "Euro / Japanese Yen",
      "GBP/JPY": "British Pound / Japanese Yen",
      "XAU/USD": "Gold / US Dollar (per ounce)",
      // #153
      "AUD/JPY": "Australian Dollar / Japanese Yen",
      "AUD/USD": "Australian Dollar / US Dollar",
      "MXN/JPY": "Mexican Peso / Japanese Yen",
      "NZD/JPY": "New Zealand Dollar / Japanese Yen",
      "ZAR/JPY": "South African Rand / Japanese Yen",
      "CAD/JPY": "Canadian Dollar / Japanese Yen",
      "CHF/JPY": "Swiss Franc / Japanese Yen",
      "TRY/JPY": "Turkish Lira / Japanese Yen",
      "NZD/USD": "New Zealand Dollar / US Dollar",
      "EUR/GBP": "Euro / British Pound",
      "AUD/NZD": "Australian Dollar / New Zealand Dollar",
      "HUF/JPY": "Hungarian Forint / Japanese Yen",
      "SEK/JPY": "Swedish Krona / Japanese Yen",
      "NOK/SEK": "Norwegian Krone / Swedish Krona",
      "AUD/CAD": "Australian Dollar / Canadian Dollar",
      "NZD/CAD": "New Zealand Dollar / Canadian Dollar",
      // #154
      "USD/CAD": "US Dollar / Canadian Dollar",
      "USD/CHF": "US Dollar / Swiss Franc",
      "GBP/CHF": "British Pound / Swiss Franc",
      "EUR/CHF": "Euro / Swiss Franc",
      "AUD/CHF": "Australian Dollar / Swiss Franc",
      "NZD/CHF": "New Zealand Dollar / Swiss Franc",
      "HKD/JPY": "Hong Kong Dollar / Japanese Yen",
      "SGD/JPY": "Singapore Dollar / Japanese Yen",
      "NOK/JPY": "Norwegian Krone / Japanese Yen",
      "EUR/AUD": "Euro / Australian Dollar",
      "GBP/AUD": "British Pound / Australian Dollar",
      "PLN/JPY": "Polish Zloty / Japanese Yen",
      "CZK/JPY": "Czech Koruna / Japanese Yen",
      "CAD/CHF": "Canadian Dollar / Swiss Franc",
      "USD/HKD": "US Dollar / Hong Kong Dollar",
    } as Record<string, string>,
    // #153: the pair picker's groups and its button
    pairGroups: { fx: "FX", commodities: "Commodities (CFD)", usStocks: "US stocks", jpStocks: "Japanese stocks" } as Record<string, string>,
    // the grid's short names, in English
    pairShort: {
      "USD/JPY": "Dollar/Yen", "EUR/JPY": "Euro/Yen", "GBP/JPY": "Pound/Yen", "AUD/JPY": "Aussie/Yen",
      "EUR/USD": "Euro/Dollar", "GBP/USD": "Pound/Dollar", "AUD/USD": "Aussie/Dollar", "MXN/JPY": "Peso/Yen",
      "NZD/JPY": "Kiwi/Yen", "ZAR/JPY": "Rand/Yen", "CAD/JPY": "Loonie/Yen", "CHF/JPY": "Franc/Yen",
      "TRY/JPY": "Lira/Yen", "NZD/USD": "Kiwi/Dollar", "EUR/GBP": "Euro/Pound", "AUD/NZD": "Aussie/Kiwi",
      "HUF/JPY": "Forint/Yen", "SEK/JPY": "Krona/Yen", "NOK/SEK": "Krone/Krona", "AUD/CAD": "Aussie/Loonie",
      "NZD/CAD": "Kiwi/Loonie", "XAU/USD": "Gold",
      // #154
      "USD/CAD": "Dollar/Loonie", "USD/CHF": "Dollar/Franc", "GBP/CHF": "Pound/Franc", "EUR/CHF": "Euro/Franc",
      "AUD/CHF": "Aussie/Franc", "NZD/CHF": "Kiwi/Franc", "HKD/JPY": "HK Dollar/Yen", "SGD/JPY": "SG Dollar/Yen",
      "NOK/JPY": "Krone/Yen", "EUR/AUD": "Euro/Aussie", "GBP/AUD": "Pound/Aussie", "PLN/JPY": "Zloty/Yen",
      "CZK/JPY": "Koruna/Yen", "CAD/CHF": "Loonie/Franc", "USD/HKD": "Dollar/HK Dollar",
    } as Record<string, string>,
    pairGrid: "All symbols",
    // #154
    pairGridNote:
      "The prices listed for the 6 pairs GMO Coin does not carry (Dollar/Loonie, HK Dollar/Yen and so on) are Swissquote's, and those not on screen are one to three minutes old. CNH/JPY is not here yet: no free feed with its bars was found.",
    // #389: shares, from Yahoo
    stockGridNote: "Stocks are read from Yahoo Finance. The list shows a price for the stock on screen only. Stocks not listed can be found with the search below.",
    stockSearchLabel: "Find a stock",
    stockSearchPlaceholder: "e.g. AAPL, 7203, sony",
    stockSearching: "Searching…",
    stockNoHits:
      "Nothing found. Yahoo's search finds a ticker (AAPL), a four-digit Tokyo code (7203) or an English name (sony); Japanese names are looked for in the list above only.",
    stockSearchError: "Could not search (Yahoo did not answer). Please try again in a moment.",
    stockMarkets: { us: "US", jp: "Tokyo" } as Record<string, string>,
    stockPrice: (price: string, market: "us" | "jp") => `Price ${market === "jp" ? "¥" : "$"}${price} (last trade)`,
    intervalShort: { "1min": "1m", "2min": "2m", "3min": "3m", "4min": "4m", "5min": "5m", "10min": "10m", "15min": "15m", "30min": "30m", "1h": "1H", "2h": "2H", "4h": "4H", "8h": "8H", "1day": "1D", "1week": "1W", "1month": "1M" } as Record<string, string>,
    signalNames: { gainz: "GA-style signals", rsi_sar: "RSI + SAR signals", both: "GA-style and RSI + SAR signals" } as Record<string, string>,
    views: { gainz: "GA style (recommended)", rsi_sar: "RSI + SAR", both: "Both" } as Record<string, string>,
    // #144: folded under the chart
    recommendedTitle: "About the base timeframe (4 hours)",
    recommended:
      "The base timeframe is the 4-hour chart: there the spread takes the smallest share of the stop (about 6%, against about 14% on the 15-minute chart), and entering at random lost least of the three timeframes. The GA style (#132's settings) on 4 hours: first period 106 trades, 30.2% won, −0.094R each; second period 102 trades, 39.2%, +0.176R. Few trades and a wide swing between the periods: it is not a reason to expect to win.",
    gaLegend: "BUY · SELL = the GA-style signal (engulfing, large body, RSI 40, against 5 bars ago; judged on closed bars). TP/SL = stop 1 ATR, target twice the stop (✓ won ✗ lost … open). The SAR band is a guide to the trend; the GA-style rule does not use it",
    rsiSarLegend: "BUY · SELL = a closed bar where RSI(9) came back from 25/75 with the SAR on the same side (✓ won ✗ lost … open). Dots = Parabolic SAR (green under price · red over price)",
    latestTitle: (rule: string) => `Latest signal (${rule})`,
    latestPlan: (entry: string, tp: string, sl: string) => `Entry ${entry}  TP ${tp}  SL ${sl}`,
    outcome: { win: "Result: reached the target", loss: "Result: reached the stop", ambiguous: "Result: both in one bar (counted as a loss)", expired: "Result: not settled in 48 bars", open: "Result: open" } as Record<string, string>,
    fallback: (maintenance: boolean, fetched: string) =>
      `${maintenance ? "GMO Coin's price feed is down for maintenance" : "GMO Coin's price feed cannot be read"}, so these are the latest bars from another feed (Twelve Data, fetched ${fetched} JST). Prices do not move. It switches back to GMO automatically.`,
    reopens: (at: string) => `The market is due to reopen at ${at} JST.`,
    // #291
    recordedNote: "Gold's 1-minute bars are made of Swissquote's gold prices recorded by the server every 3 seconds or so (the bars gold's 1-minute email is judged on; the minutes before the recording began are Twelve Data's).",
    ruleRsiSar: "RSI + SAR",
    ruleGa: "GA style",
    sides: { BUY: "BUY", SELL: "SELL" },
    none: "No signal on the newest closed bar",
    fresh: (what: string) => `New signal: ${what}`,
    nextClose: (time: string, remain: string) => `Next bar closes ${time} JST (in ${remain})`,
    nextCloseWaits: "Next bar closes once all its prices are in",
    // #181: a week's and a month's bar close days away
    remainDays: (days: number, hms: string) => `${days}d ${hms}`,
    note: "Prices are GMO Coin's public rates (the mid of bid and ask), updated every 5 seconds. Signals are judged on closed bars only, so the forming bar moving does not change the marks. The chart reloads when a bar closes.",
    // #129: Dow theory on four timeframes
    dowTitle: (tfs: string) => `Dow theory (${tfs})`,
    dowTfNames: { "4h": "4h", "1h": "1h", "15min": "15m", "5min": "5m" } as Record<string, string>,
    dowStates: {
      up: "Up (making new highs)",
      down: "Down (making new lows)",
      toDown: "Up → a sign of down (pullback low broken once, not confirmed)",
      toUp: "Down → a sign of up (rally high broken once, not confirmed)",
      none: "No reading (not enough swings yet)",
    },
    dowShort: { up: "Up", down: "Down", toDown: "Sign of down", toUp: "Sign of up", none: "—" },
    dowKey: (kind: "pushLow" | "pullHigh", price: string, broken: boolean) =>
      kind === "pushLow" ? `${broken ? "Broken p" : "P"}ullback low ${price}` : `${broken ? "Broken r" : "R"}ally high ${price}`,
    dowSince: (time: string) => `since ${time}`,
    dowLoading: "Loading…",
    dowError: "Could not be read (tried again in a minute)",
    dowTfError: "Could not be read",
    dowHint: "First break = a sign, second = confirmed (more under the chart). Shown only: no signal uses it.",
    dowCompact: "Dow",
    // #127
    goldNote:
      "Gold (XAU/USD, spot gold in US dollars) is not on GMO Coin, so its bars are Twelve Data's (read again as each bar closes) and its moving price is Swissquote's public rate (the mid of bid and ask, every 5 seconds). Its 1-minute bars, though, are made of Swissquote's prices recorded by the server every 3 seconds or so (the same bars gold's 1-minute email is judged on; the minutes before the recording began are Twelve Data's; a bar's high and low are those of the prices recorded, so a wick's tip can be missed). It is a different source from TradingView's gold CFD, so the two can differ by a few dollars. The signal marks are drawn; Q-Trend's and ULTRA's can be emailed on the 15-minute, 1-hour, 4-hour and daily charts, and on the 1-minute chart the moving averages chart's \"Liquidity sweep + EMA cross\" marks (not the GA-style or RSI + SAR signals), and no outcome record is kept. To stay within Twelve Data's free allowance (800 reads a day), each timeframe has a cap on the day's reads, reached first by the 5-minute chart and the 1-minute bars the 2, 3 and 4-minute charts are made of. The 2, 3 and 4-minute bars are made of Twelve Data's 1-minute ones, the 10-minute of the 5-minute, the 30-minute of the 15-minute, the 2-hour of the hourly and the 8-hour of the 4-hour, and their reads and caps are those timeframes'. Past it, or while Twelve Data cannot be read, the bars go on from Swissquote's prices (the chart says so; the reads come back at 9:00 JST).",
    // #146, #147: gold's bars made from Swissquote's prices after Twelve Data's
    // last read; #154: a pair's GMO does not serve too
    fromTicks: (name: string, tf: string, limited: boolean, from: string | null, ownChart: boolean) =>
      `${name}'s ${tf} chart ${limited ? "has used today's Twelve Data reads (they come back at 9:00 JST)" : "could not be read again from Twelve Data"}, so its bars ${from ? `from ${from} JST` : "from now"} are made from Swissquote's prices (every few seconds). Prices are recorded only while ${ownChart ? "this pair's" : "a"} chart is open, so a time nobody had one open has no bars.`,
    // #389 (signal-alerts v53: the stock emails on every share's 1-hour chart)
    stockNote:
      "A stock's bars and price are read from Yahoo Finance's public data (not an official API, so it may stop or refuse). There is no bid or ask: the last trade's price, every 5 seconds. Trades outside the regular session (New York 9:30-16:00 for US stocks, Tokyo 9:00-11:30 and 12:30-15:30 for Japanese ones) are not read (no pre- or after-market). The timeframes are those Yahoo has (1, 2, 5, 15 and 30 minutes, 1 hour, daily) and weeks and months made of its days, the 1-minute bars five days back, the 2- and 5-minute a month, the 15- and 30-minute 60 days. Japanese prices lag the market by about 15 minutes (measured on 2026-11-06). So a Japanese stock's bar, up to the 1-hour one, closes here once its time is up and its last price is in (mostly about 16 minutes after its time is up, or 35 to 80 minutes where nothing is traded after it; and it goes on moving for about 15 minutes after 11:30 and 15:30). A US stock's last bar of the day, up to the 30-minute one, closes here once the day's closing price is in, and its signal marks come then (about 1 to 21 minutes after the close; while Yahoo does not answer, once it does). Signal marks and indicators are drawn, but none has been shown to win on stocks (counted on past prices: \"25-day average −20%: line and signals\" on Tokyo shares' daily charts, and the breaks of \"Trend lines ① ② and ④ (automatic)\" on 12 stocks' 1-hour charts). Stock emails can be chosen under Settings → Email alerts → Stock MACD (the 1-hour chart of a stock Yahoo's search finds, every stock judged on its 1-hour chart; up to 50 stocks for all users together).",
    // #154
    twelveNote:
      "This pair is not on GMO Coin, so its bars are Twelve Data's (read again as each bar closes) and its moving price is Swissquote's public rate (the mid of bid and ask, every 5 seconds). It is a different source from Rakuten FX's, so prices can differ a little. The signal marks are drawn; Q-Trend's and ULTRA's can be emailed on the 1-hour, 4-hour and daily charts (not the GA-style or RSI + SAR signals), and no outcome record is kept. Twelve Data's free allowance (800 reads a day) is shared with gold, and each timeframe has a cap on the day's reads, reached first by the 1- and 5-minute charts. The 2, 3 and 4-minute bars are made of the 1-minute ones read from Twelve Data, the 10-minute of the 5-minute, the 30-minute of the 15-minute, the 2-hour of the hourly and the 8-hour of the 4-hour, and their reads and caps are those timeframes'. Past it, or while Twelve Data cannot be read, the bars go on from Swissquote's prices (the chart says so; the reads come back at 9:00 JST). Opening several of these pairs or timeframes within a minute can hit the reads' per-minute limit (five), and a chart may then take about a minute to appear.",
  },

  gainz: {
    title: "GA-style signal (GainzAlgo V2 Alpha style)",
    rule: "Buy: the previous bar closed down and this one closes up, above that bar's open (engulfing); the body is more than 70% of the bar's range; RSI(14) is below 40; the close is below the close 5 bars ago. Sell is the mirror (RSI over 60). Judged on closed bars.",
    origin: "A reproduction matched to the settings on the GainzAlgo Suite screen (0.5 · 50 · 5 · 1:2), with its numbers then searched in #132 and set to the ones that won most often on the first period of past charts: 0.7 · 40 · 5 (the stop and target unchanged). GainzAlgo does not publish its logic, so the signals may differ. The app's signal (RSI × SAR) does not use it.",
    fired: (side: string) => `The newest closed bar gave a ${side} signal`,
    noSignal: "No signal on the newest closed bar",
    sides: { BUY: "Buy", SELL: "Sell" },
    plan: (entry: string, stop: string, target: string) => `The plan then: entry ${entry} · stop ${stop} · target ${target}`,
    windowTitle: (bars: number) => `Signals in these ${bars} bars`,
    tally: (side: string, n: number, wins: number, losses: number) => `${side} ${n} (${wins} won · ${losses} lost)`,
    method: (stopAtr: number, rr: number, horizon: number) =>
      `Stop ${stopAtr} ATR, target ${rr}× the stop, judged within ${horizon} bars on mid prices without the spread.`,
    evidenceTitle: "Tested on past charts (spread paid)",
    evidence: (period: string, pairs: number, win: number, n: number, breakeven: number, meanR: string) =>
      `${period}, ${pairs} pairs: won ${win}% (${n} trades), ${meanR}R per trade on average. Breaking even needs ${breakeven}%.`,
    notMeasured: (tf: string) => `Not tested on ${tf}. Below are the 15-minute, 1-hour and 4-hour results together.`,
    notMeasuredAll: "Not tested yet.",
    verdict: (meanR: number): string =>
      meanR < 0
        ? "In the test, each trade lost money on average once the spread was paid."
        : "In the test, each trade made money on average; whether that is more than luck is for the live record to show.",
    unavailable: (reason: string) => `The GA-style signal could not be computed (${reason})`,
  },

  technical: {
    title: "Market data summary",
    currentRate: "Current rate",
    overbought: " (overbought)",
    oversold: " (oversold)",
    // #104: the only readings the analysis uses
    sar: "Parabolic SAR",
    sarSide: (below: boolean) => (below ? "under price (buy side)" : "over price (sell side)"),
    atr: "ATR(14) · the unit for stop and target",
    closedNote: "RSI and SAR are closed-bar values",
    forming: "This bar is still forming",
  },

  history: {
    title: "Signal history",
    winRate: "Win rate",
    fillRate: "Fill rate",
    outcomes: {
      win: "WIN",
      loss: "LOSS",
      pending: "OPEN",
      expired: "EXPIRED",
      skipped: "—",
      untriggered: "NO FILL",
      ambiguous: "UNCLEAR",
      rejected: "REFUSED",
      // The other event REFUSED used to be printed for: the model's own WAIT.
      // Sixteen of those wore the refusal badge while one plan had actually
      // been refused.
      declined: "AI DECLINED",
      // #104 (v68+): a WAIT because the RSI/SAR rule did not fire
      ruleWait: "NO SIGNAL",
    },
    scope: (n: number) => `last ${n}`,
    statsScope: (n: number) => `Record: ${n} calls, all time`,
    statsScopeContract: (n: number, contract: string) => `Record: ${n} calls, all time (${contract})`,
    statsFallback: (n: number) => `Record: from the last ${n} rows only — the server totals could not be fetched`,
    otherContractRows: (n: number) => `${n} calls made under a different entry contract are not counted here`,
    autoNote: "Judged automatically every 15 minutes against actual prices (TP1 reached = WIN, SL reached = LOSS)",
    streak: (word: string, n: number, from: string, to: string) =>
      `Same-direction losing run: ${n} ${word} calls in a row lost (${from} – ${to}, your record)`,
    winRateNote: "Win rate counts WIN, LOSS and expired (no-fill and unclear are excluded). An expiry is what a target too far away looks like, so it is not an exit from the win rate. Fill rate is how often the market actually reached the entry",
    stats: {
      title: "Breakdown",
      byTimeframe: "Timeframe",
      byMode: "Mode",
      byConfidence: "Confidence",
      all: "All",
      record: "W–L",
      open: "Open",
      untriggered: "No fill",
      other: "Other",
      unknownBand: "—",
      noClosed: "No signal has been settled yet",
      confidenceBand: (lo: number, hi: number | null) => (hi === null ? `${lo}%+` : `${lo}–${hi}%`),
      measuring: (n: number, target: number) => `Measuring (${n} of ~${target} independent settled trades)`,
      ci: (lo: number, hi: number) => `95% interval ${lo}–${hi}%`,
      clusters: (n: number) => `${n} independent situation${n === 1 ? "" : "s"}`,
      expectancyLine: (expectancy: string, sum: string) => `Expectancy ${expectancy} (total ${sum})`,
      rColumn: "P&L (R)",
      byRulebook: "Rulebook",
      verdictRate: "Calls with a verdict",
      leakLine: (wait: number, untriggered: number, expired: number) =>
        `stood aside ${wait}%, never filled ${untriggered}%, expired ${expired}%`,
      incoherentLine: (n: number) => `${n} with contradictory levels`,
      legacyContract: (v: string) => `${v} (old contract)`,
      mixedContracts: "These plans span two entry contracts, so no rate is shown. Under the old one a plan could go unfilled and unscored; under the new one it cannot. Split them with the rulebook breakdown to compare.",
      rulebookNone: "Before rules",
      frictionNote: "R is profit or loss in multiples of the planned risk (WIN = TP1 reached, LOSS = −1R). Frictionless: no spread or slippage is charged",
    },
    modes: { full: "With news", technical_only: "Technical", technical_fallback: "Technical (no search)" },
    gate: {
      // "the server refused the analyst" and "the analyst declined" are
      // different events. The confidence floor stamps a rejection on a WAIT the
      // model itself answered, so while these were one count the screen
      // reported sixteen server overrides where one plan had been refused.
      note: (n: number) => `${n} of the model's plans were refused server-side as unfillable or not worth taking, and published as WAIT.`,
      // "nothing was refused server-side" would be printed in the same
      // paragraph as the sentence above saying something was, and an English
      // reader has no way to tell which to believe. The clause is scoped to
      // these calls, the way the Japanese parenthetical already scopes it.
      declinedNote: (n: number) =>
        `${n} call${n === 1 ? " was" : "s were"} a stand-aside by the model itself or a wait for the RSI/SAR conditions — these were not server refusals.`,
      shadowNote: (s: { untriggered: number; wins: number; losses: number; open: number }) =>
        `Refused plans tracked anyway: no fill ${s.untriggered} / WIN ${s.wins} / LOSS ${s.losses} / open ${s.open}`,
      rejectedTitle: "Plan refused server-side",
      rejectedSummary: "The model's plan was refused server-side and published as WAIT",
      declinedSummary: "The model declined to trade — this was not a server refusal",
      ruleWaitSummary: "The RSI/SAR conditions were not met, so this is a WAIT — not a server refusal",
      reasons: {
        too_far: "Entry too far from the market (would not fill)",
        should_be_market: "Waits for a pullback in a running trend (would not fill)",
        stop_too_tight: "Stop inside the noise (would be hit by it)",
        poor_rr: "Risk/reward does not pay",
        target_out_of_reach: "Target too far to be reached in time",
        // The stop floor's demand, made of the other side of the entry.
        target_too_close: "First target inside the noise (reaching it would prove nothing)",
        market_closed: "The market was shut, so there was no price to enter at",
        // Only reachable on a row where the model asked for a BUY or a SELL
        // and rated it below the floor. A model WAIT never reaches this block.
        low_confidence: "The model's own confidence was below the floor",
        // Written by two different paths in entry.ts — levels compared and
        // pointing the wrong way, or a level missing so nothing was compared —
        // and the reason alone does not say which. "Contradict" asserts the
        // outcome of a comparison that, on the second path, never happened.
        // (The missing level is visible: proposed_stop and proposed_tp1 are
        // rendered right beside this label.)
        incoherent: "Entry, stop and target could not be read as a coherent plan",
        // See the Japanese copy: added after nine consecutive same-direction
        // losses; takes effect on the bar AFTER the higher timeframe turns.
        structure_conflict: "Runs against the higher timeframe's direction (closing break)",
        // See the Japanese copy: the entry timeframe was turning (opposing
        // evidence at the threshold, no fresh break its own way) and the plan
        // rode the old direction — the 9/14–9/15 daily SELLs.
        turn_conflict: "The entry timeframe was turning, and the plan rode the old direction",
        costly_hours: "Priced in the hours around the daily roll, when the spread widens",
      },
      proposed: "Model's call",
      distance: "Distance from market",
      riskReward: "Risk/reward",
      shadowResult: "Refused plan, tracked",
      gateRight: "→ The refusal was right (the entry was never reached)",
      gateWrong: "→ The refusal was wrong (it filled and reached the target)",
      gateSaved: "→ It would have filled and been stopped out",
      gateOpen: "→ Still tracking",
      repaired: "The model's limit entry was moved to the market price because the trend was still running",
    },
    preview: { badge: "preview" },
    wait: {
      title: "Standing aside, reviewed",
      badge: "trade missed",
      summary: (judged: number, missed: number, rate: number) =>
        `Standing aside: of ${judged} judged calls, ${missed} (${rate}%) would have won on the smallest trade this app itself allows`,
      verdicts: {
        missed: "Standing aside was wrong — the trade named at the call would have won",
        correct: "Standing aside cost nothing — that trade was stopped out, or never paid in time",
        pending: "The review window has not closed yet",
        unknown: "The data needed to judge this call is missing",
        no_call: "Nothing at the moment of the call named a side, so this one is not scored",
      },
      direction: (dir: string, source: string) => `Direction fixed at the call: ${dir} (${source})`,
      directionSources: {
        proposed_signal: "the model asked for this trade and the server refused it",
        declared_direction: "the direction the model declared while declining to trade",
        regime: "the trend the indicators read",
        none: "none",
      },
      planNote: "This direction, stop and target were fixed and stored at the moment of the call — not chosen afterwards from what the market did",
      noCallNote: "Nothing at the time named a side, so this call counts on neither side of the miss rate",
      basis: "Trade tested",
      basisNote: (risk: string, reward: string) =>
        `Stop ${risk} / target ${reward} — the tightest stop the gate allows and the nearest target that still clears the risk/reward floor`,
      reachedAt: "Target reached",
      barsExamined: (n: number) => `${n} bars examined`,
      horizon: (hours: number) => `${hours}h window, measured in open-market time`,
      note: "A call that declines to trade is scored too: leave it unscored and standing aside becomes the answer that is never wrong",
    },
    postmortem: {
      title: "Why it missed (AI review)",
      titleWin: "Why it worked (AI review)",
      pending: "The review runs automatically a few hours after settlement",
      candidateArm: "This call was made by a candidate arm. The post-mortem feeds the shared rulebook, so it runs on the control arm only and this row is not diagnosed.",
      failed: "The review could not run; it will be retried on the next pass",
      causes: {
        direction_wrong: "Wrong direction",
        stop_too_tight: "Stop too tight",
        entry_too_far: "Entry never filled (old contract)",
        entry_too_early: "Chased at market, turned at once (old contract)",
        chased_move: "Entered an extended move",
        target_too_far: "Target too far",
        regime_misread: "Regime misread",
        news_shock: "Event shock",
        plan_incoherent: "Incoherent plan",
        good_call: "As planned",
        lucky_win: "Won, but unsafely",
        wait_missed_trade: "Stood aside from a trade that paid",
        good_wait: "Standing aside was right",
        sound_call_lost: "Lost with no lever to move",
        inconclusive: "Not enough evidence",
      },
      causeNote: {
        sound_call_lost:
          "A wider stop, a nearer target and a better fill were each simulated through to a verdict, and not one of them changed the outcome. This says no lever we can move would have changed it — not that the call was right: everything measured here happened after the decision was made",
      },
      lesson: "Lesson",
      avoidable: "Avoidable with what was known at the time",
      unavoidable: "Hard to avoid with what was known at the time",
      confidence: (c: number) => `Diagnosis confidence ${c}%`,
      counterfactual: "What if…",
      cfMarket: "Entered at the market",
      cfStop15: "Stop 1.5× wider",
      cfStop2: "Stop 2× wider",
      cfTpHalf: "Target at half the distance",
      cfMarketSameRisk: "At the market, same stop width",
      cfPullback: "A 0.5R better price was on offer",
      cfRr: (rr: number) => `RR ${rr}`,
      cfNotViable: "not publishable (below the gate's minimum)",
      cfResult: { win: "WIN", loss: "LOSS", untriggered: "No fill", expired: "Expired", ambiguous: "Unclear", open: "Open" },
      afterTp1: (bars: number) => `TP1 was reached ${bars} bars after the stop`,
      beyondSl: (r: number) => `Price ran a further ${r}R past the stop`,
      earlyAdverse: (r: number) => `Turned ${r}R against the entry right after the fill`,
      danger: {
        deep_mae: (closestR: number) => `Came within ${closestR}R of the stop`,
        mostly_underwater: (underwater: number, bars: number) => `Underwater for ${underwater} of ${bars} bars`,
        chop: (crossings: number) => `Crossed the entry ${crossings} times`,
        spike_target: (reversedR: number) => `Target hit by a wick, then gave back ${reversedR}R`,
        late_win: (percent: number) => `Reached the target with ${percent}% of its life used`,
      },
      thinNote: "Provisional: little price action has followed the settlement yet. It will be reviewed again automatically once the window fills",
      thinFinalNote: "Still provisional after the second look: little price action followed the settlement, and no further automatic review is scheduled",
      revisedNote: "Reviewed again after the full window",
      ruleBlamed: (id: string) => `Rule at fault: ${id}`,
      ruleCredited: (id: string) => `Rule that helped: ${id}`,
      eventBar: (country: string, title: string) => `The abnormal bar carried a ${country} release: ${title}`,
      causeBreakdown: "Why plans missed",
    },
    detail: {
      expand: "Plan vs. actual",
      collapse: "Close",
      plan: "AI plan",
      actual: "What happened",
      entry: "Entry",
      stopLoss: "Stop loss (SL)",
      takeProfit1: "Take profit (TP1)",
      priceAtSignal: "Price at analysis",
      orderTypeLabel: "Order type",
      orderType: {
        market: "At market",
        limit: "Limit (waits for a pullback)",
        stop: "Stop (waits for a breakout)",
        unknown: "—",
      },
      priceFeedLabel: "Priced from",
      priceFeed: {
        twelve_data: "Twelve Data mid",
        gmo: "GMO Coin mid (same book it is scored on)",
      },
      priceBasisLabel: "Scored on",
      priceBasis: {
        mid: "Mid (no bid/ask available)",
        quotes: "GMO Coin bid/ask",
      },
      filledAt: "Filled",
      notFilled: "Not filled",
      resolvedAt: "Settled",
      mfe: "Max. favourable move",
      mae: "Max. adverse move",
      tpsHit: "Targets reached",
      none: "none",
      pips: "pips",
      checkedAt: "Last check",
      evalInterval: "Judged on",
      refined: (interval: string | null) => (interval ? `refined with ${interval} bars` : "refined with finer bars"),
      noEvidence: "No judgement data yet. The next automatic check runs within 15 minutes.",
      refinePending: "The finer bars needed for a decision could not be fetched; the next automatic check will retry",
      possibleFill: "The bar around the signal reached the entry, but whether that was before or after the analysis cannot be told",
      reasons: {
        missed: "TP1 was reached before the entry filled (missed the move)",
        invalidated: "The stop level was reached before the entry filled (setup invalidated)",
        no_fill: "The entry price was not reached within the validity window",
        incoherent: "The plan's levels contradict each other and cannot be judged",
        no_data: "The price data needed for a judgement was not available",
      },
      summary: {
        win: (tp: string) => `Reached TP1 at ${tp}`,
        loss: (sl: string) => `Reached SL at ${sl}`,
        expired: (price: string) => `Expired (last price ${price})`,
        // Rows whose site is known render ambiguitySite instead. This generic
        // line asserts BOTH levels were touched, which under the current
        // contract is usually false: one level, often before the plan existed.
        ambiguous: "The order of events could not be determined",
        pending: "Awaiting settlement",
        skipped: "Not judged: a WAIT call carries no trade plan",
      },
      // Why it could not be judged. Names what happened, not a category.
      ambiguitySite: {
        incoherent: "The plan's stop and target contradict each other",
        window_short: "Price history reaching back to the signal could not be fetched",
        no_finer_data: "Finer bars could not be fetched after repeated tries, so the order is unknown",
        signal_bar: "The bar being analysed had already reached the stop or the target, and whether that happened before or after the plan was written cannot be established",
        pre_fill: "The entry window ran out while a fill was still possible",
        unfilled_touch: "The stop or the target was reached while it was still unknown whether the entry had filled",
        fill_bar: "The bar that filled the order also reached the stop or the target, so the order is unknown",
        in_trade: "One bar touched both the stop and the target while the position was open",
        feed_conflict: "The finer bars did not show the move the coarse bar did",
      },
      legacyNoEvidence: "Judged by an earlier version; no price path was recorded",
      chartHeading: "Actual price path",
      chartSubtitle: (interval: string, n: number) => `${interval} bars / ${n}`,
      chartSubtitleCompressed: (interval: string, n: number) => `${interval} bars, compressed to ${n} points`,
      markers: { signal: "Signal", fill: "Fill", win: "TP1", loss: "SL", end: "End" },
    },
  },

  rules: {
    title: "What the AI has learned",
    version: (v: number) => `v${v}`,
    updated: (d: string) => `updated ${d}`,
    empty: "Nothing learned yet. Rules are added automatically as signals settle and are reviewed.",
    support: (n: number) => `${n} case${n === 1 ? "" : "s"}`,
    verifying: "under review",
    verifyingSupport: (n: number) => `under review, ${n} case${n === 1 ? "" : "s"}`,
    kind: { constraint: "guard", heuristic: "playbook" },
    showAll: (n: number) => `Show all (${n})`,
    showLess: "Show fewer",
    note: "Generated automatically from reviews against actual prices. The signal is decided by the RSI and Parabolic SAR rule, so these rules are not used in the analysis (they are shown as a record)",
    supportNote: "Cases = independent situations behind the rule (plans in the same direction within a day count once — unless the earlier trade had already finished well before the next was made). Two or fewer is \"under review\"",
    cadence: "Revised only after 5 new lessons or 24 hours since the last revision, adding or dropping at most 2 rules at a time, so each version's results can be compared",
    sharedNote: "These rules are learned from every account's results pooled together, so a rule's evidence count includes plans you will not find in your own history",
    heldBack: (n: number) =>
      `${n} rule${n === 1 ? " is" : "s are"} held back: ${n === 1 ? "its cause or its wording names" : "their causes or wordings name"} a move the current entry contract does not have — the analyst no longer chooses where to enter. They keep their evidence and return if they are rewritten in terms of direction, stop, target, or waiting.`,
    priorEvidence: "incl. prior contract",
    priorEvidenceNote: "Some of the plans behind this rule were made under the previous entry contract, where the analyst chose the entry price.",
    noneInForce: "No rule is in force under the current contract yet. Rules return here as new plans settle and are reviewed.",
    editorNote: "Editor's note",
    editorNoteCaption: "The working note the rulebook editor keeps for itself. It may use internal terms and may no longer match the current state.",
  },

  loop: {
    title: "Automatic review status",
    tracker: "Outcome judging",
    postmortem: "Post-mortems",
    every15: "every 15 min",
    last: (d: string) => `last ${d}`,
    lastLine: (d: string, ago: string) => `last ${d} (${ago})`,
    ago: (m: number) => (m < 60 ? `${m} min ago` : `${Math.floor(m / 60)} h ${m % 60} min ago`),
    never: "not yet run",
    stalled: "no run for over 60 minutes (may have stopped)",
    inactive: "schedule is disabled",
    openPlans: (n: number) => `${n} open`,
    awaiting: (n: number) => `${n} awaiting review`,
    reviewed: (n: number) => `${n} reviewed`,
    rulebook: (v: number) => `Rulebook v${v}`,
    lessons: (n: number) => `${n} lesson${n === 1 ? "" : "s"}`,
    nextRevision: (n: number) => (n > 0 ? `${n} more lesson${n === 1 ? "" : "s"} until the next revision (or 24 h after the last)` : "revised on the next review"),
    candidateHeld: (decided: number, needed: number) =>
      `A revision is written and held. It goes live once the current version has been tried on ${decided}/${needed} independent situations to compare it against`,
    waits: "Post-mortems run automatically 1 h (15min plans), 2 h (1h), 4 h (4h) or 8 h (1day) after settlement, and are reviewed again later when little price action has followed",
  },

  // Direction, timing and placement scored apart instead of collapsed into
  // win/loss. Every number is public.separated_scores()' answer rendered as
  // it arrived; the screen computes none of it (two implementations of one
  // number is how one number with one name becomes two).
  scores: {
    title: "Three scores kept apart",
    definition: (v: number) => `scoring definition v${v}`,
    subtitle:
      "Collapsed into win/loss, \"right about the direction and wrong about where the stop went\" and \"wrong about the direction\" are the same word: loss. These three are kept apart.",
    none: "No scores came back from the server (this panel never computes them from the rows on screen)",
    empty: "No trades can be scored yet",
    noPair: "unknown",
    noRate: "no interval",
    span: (from: string, to: string) => `${from} - ${to}`,
    basis: (calls: number, pairs: string) => `Rests on: ${calls} calls, pair ${pairs}`,
    basisSignals: (mix: string) => `mix ${mix}`,
    basisTrades: (trades: number, diagnosed: number, undiagnosed: number) =>
      `${trades} trades (${diagnosed} diagnosed, ${undiagnosed} not yet)`,
    // How many trades the scores were actually taken over. This can differ from
    // "diagnosed" above: rows on a different entry contract are out of scope
    // for the scores, and the next line says how many.
    basisGraded: (graded: number) => `${graded} of them are what the scores below were taken over`,
    otherContract: (rows: number, list: string) =>
      `${rows} rows use a different entry contract (${list}) and are NOT in the scores below`,
    // Derived from the population, never asserted from a constant. A fixed
    // "one pair, about two weeks" outlives its data the day a second pair is
    // analysed, and then contradicts the line directly above it (#83).
    narrow: (pairs: number, days: number | null, topSignal: string | null, topShare: number | null) => {
      const parts = [`${pairs} pair${pairs === 1 ? "" : "s"}`];
      if (days !== null) parts.push(`${days} day${days === 1 ? "" : "s"} of record`);
      if (topSignal !== null && topShare !== null) parts.push(`${topSignal} is ${topShare}% of all calls`);
      return `What these scores rest on: ${parts.join(" / ")}. Change the market and the numbers change.`;
    },
    // The "not enough yet" judgement also comes from the intervals, not from a
    // sentence that stops being true without anyone noticing.
    undecided:
      "Every interval below still contains 50%. None of these scores says this is working, or that it is not - not yet.",
    contractNote: (contract: string) => `The live entry contract has no scoreable trades, so the ${contract} record is shown instead`,
    direction: {
      label: "Direction (was the call right about which way)",
      // The threshold goes on the screen. How weak a test "right about the
      // direction" actually is cannot be read off the label.
      hint: (deadR: number | null) =>
        `Which way price went, and nothing else. A row counts as right when price did not keep running a full 1R past the stop AND came at least ${deadR === null ? "some distance" : `${deadR}R`} the plan's way while the plan was alive - that is the whole test. It does not read whether the stop or the target was hit first. A direction can be right on a trade that LOST, and separating that is what this row is for.`,
    },
    timing: {
      label: "Timing (heat right after entry)",
      hint: (earlyR: number | null) =>
        `How often price did NOT go${earlyR === null ? "" : ` ${earlyR}R or more`} against the plan in the first bars after the fill. It does NOT say the entry was wrong: an entry that goes with a trend takes heat by construction.`,
    },
    placement: {
      label: "Placement (where the stop and target went)",
      // The stop leg is only ever simulated on a loss. Left unsaid, a run of
      // wins lifts this score and the screen reads as though a judge checked.
      hint: "Whether a wider stop, or a target half the distance away, would have changed the ending. But the stop half is only actually simulated on a LOSS: a trade that did not lose passes the stop test with its stop never examined (see the count beside the rate). The target half is checked every time. Placement is also partly a consequence of direction and timing.",
    },
    pace: {
      label: "Settled inside the declared period",
      notAScore: "This is not a score. Higher is not better and lower is not worse — a winner that runs long settles outside its period.",
      hint: "The denominator is only trades that settled AND declared a period. That is a different population from the three above, which need a finished post-mortem.",
      noHorizon: (n: number) => `${n} settled with no declared period`,
      openPast: (n: number) => `${n} still open past their period`,
    },
    deepMae: {
      // The one row whose polarity is inverted. It has to be in the label:
      // stacked under three higher-is-better rates it otherwise reads as a
      // fourth score of about the same quality.
      label: "Worst excursion reaching the stop's edge (higher is WORSE)",
      hint: (maeR: number | null) =>
        `How often the deepest drawdown got within ${maeR === null ? "most of the way" : `${Math.round(maeR * 100)}%`} of the stop. Unlike the three above, a HIGHER number here is worse. Different window and different denominator from the timing row - do not add them or compare them.`,
    },
    n: (hits: number, n: number) => `${hits}/${n}`,
    ci: (lo: number, hi: number) => `95% interval ${lo}-${hi}%`,
    unscored: (n: number) => `${n} could not be scored`,
    thin: "Few rows, and the interval spans most of the range",
    denominators: "The three are taken over three different populations. They are not one denominator split three ways.",
    notADecomposition:
      "The three are not independent. They do not add up to the win rate and they are not a breakdown of it - they are three views of the same trades.",
    causesLabel: "Causes on record (lessons table)",
    // A different population from the three scores. The count, and how much of
    // it is WAIT calls, go next to it - without them the block reads as a
    // fourth view of the same trades.
    causesTotal: (total: number, waits: number) =>
      `${total} rows, of which ${waits} are WAIT calls that appear in NONE of the three scores above`,
    causeSplit: (direction: number, timing: number, placement: number, neither: number) =>
      `direction ${direction} / timing ${timing} / placement ${placement} / neither ${neither}`,
    causeStraddle: "\"Stop too tight\" is counted under placement here, but it is also a statement about timing. This grouping does not partition cleanly.",
    ranPast: (n: number) => `${n} ran past the stop`,
    neverCame: (n: number) => `${n} never came our way`,
    wrongPartial: (n: number) => `${n} of these could only ever count as a miss (one measurement missing)`,
    stopBad: (n: number) => `${n} with the stop misplaced`,
    targetBad: (n: number) => `${n} with the target misplaced`,
    stopUntested: (n: number) => `${n} passed the stop test untested - the trade did not lose`,
  },

  // The instrument that runs BEFORE any correction is applied to confidence:
  // whether a correction could be defined at all. Every number is
  // public.confidence_calibration()'s answer rendered as it arrived, and this
  // panel applies no correction to anything.
  //
  // Two readings it must not permit. An AUC of 0.5 means "does not rank
  // outcomes"; a value below 0.5 is NOT evidence of an inverted confidence
  // while the interval still contains 0.5 - it establishes nothing either way.
  // And the gate's threshold was written AFTER the numbers were seen; it is
  // not a preregistration. Both sit next to the numbers, not in a doc.
  calibration: {
    title: "Can confidence be corrected at all",
    subtitle:
      "A correction is a mapping: \"when the model says 80 it actually wins 55% of the time\". Fitting one needs the stated number to MOVE. If it does not move, the correction is not weak - it is undefined. This panel applies no correction; it only measures whether one could be defined.",
    contract: (contract: string) => `entry contract ${contract}`,
    unknown: "-",

    rangeTitle: "1. The range confidence actually takes",
    // Built from the measurement, never from a fixed sentence. A constant
    // "62 to 70" outlives its data the day the model emits anything else, and
    // then contradicts the table directly under it (#83).
    tradedRange: (lo: number, hi: number, n: number) =>
      `Across the ${n} plans this system actually traded, it has only ever said ${lo} to ${hi}.`,
    tradedShape: (distinct: number, width: number) =>
      `That is ${distinct} distinct values and a width of ${width}, end to end.`,
    rangeUnknown: "The confidence range on traded plans could not be read.",
    allRange: (lo: number, hi: number, n: number, distinct: number) =>
      `All ${n} calls including waits: ${lo} to ${hi} (${distinct} distinct values)`,
    waitRange: (lo: number, hi: number, n: number, distinct: number) =>
      `The ${n} WAIT calls: ${lo} to ${hi} (${distinct} distinct values)`,
    gaugeNote:
      "The confidence gauge is drawn on a 0 to 100 scale. The range above is all of that scale this record has ever used.",
    // The width is a fact. "No mapping to fit" is a verdict, so it is rendered
    // only when a payload-derived test says so. A constant verdict contradicts
    // the table under it the moment the data moves (#83).
    roomFact: (width: number) =>
      `A correction maps the stated number onto the observed win rate. The stated number has actually moved ${width} wide.`,
    roomNarrow: (needSpan: number) =>
      `That is not wide enough to lay out the bands the gate asks for (5-wide, ${needSpan} points of span). There is no mapping to fit.`,

    valuesTitle: "2. What became of each value it stated",
    valuesNote:
      "The values themselves, not coarse bands. Banding hides the one thing this table is for: how little the number moves.",
    colConfidence: "confidence",
    colN: "settled",
    colRate: "win rate",
    ciPercent: (lo: number, hi: number) => `95% interval ${lo}-${hi}%`,
    valueN: (settled: number, wins: number, losses: number) => `${settled} (${wins}W / ${losses}L)`,
    valueRate: (rate: number, wins: number, settled: number) => `${rate}% (${wins}/${settled})`,
    // How thin a row is belongs ON the row. A percentage taken over one trade
    // printed at the same size as one taken over a hundred is the most
    // dangerous thing this table can do.
    valueThin: (settled: number) => `this row is ${settled} settled trade${settled === 1 ? "" : "s"}`,
    noValues: "No trade has settled yet, so there is no win rate per value to show.",

    bandsTitle: "5-wide bands (what the gate below is judged on)",
    bandLabel: (lo: number, hi: number) => `${lo}-${hi}`,
    bandThin: (minN: number) => `short of ${minN}`,

    discTitle: "3. Discrimination (does the number rank wins above losses)",
    discMeaning: (auc: number) =>
      `Take one winning trade and one losing trade at random: the winner carried the higher stated confidence ${auc} of the time (ties counted as half). 0.5 means the number does not rank outcomes at all.`,
    discPairs: (pairs: number, nWin: number, nLoss: number) =>
      `Counted over every pair: ${nWin} wins x ${nLoss} losses = ${pairs} pairs.`,
    discCi: (lo: number, hi: number) => `95% interval ${lo} to ${hi}`,
    discTies: (share: number) => `${share}% of the pairs are ties`,
    // The approximation goes wherever the interval goes. On a separate line it
    // gets quoted without the caveat.
    discApproximate:
      "This interval is a normal approximation (Hanley-McNeil), and it gets coarser the more ties there are.",
    discNothing:
      "The interval contains 0.5, so nothing is established. A value below 0.5 is NOT evidence that confidence works in reverse - the interval is simply too wide to tell it apart from chance.",
    // With no interval read, "the interval contains 0.5" would state a
    // property of a measurement that is not there.
    discNoInterval: "No interval was reported, so nothing is established either way.",
    discEstablished: "The interval does not contain 0.5.",
    discNone: "No win/loss pairs could be formed, so discrimination could not be measured.",

    gateTitle: "4. What is required before a correction is applied",
    gateNotApplied:
      "No correction is applied to confidence anywhere. This panel only measures whether one would be allowed.",
    gateApplied: "Warning: a correction is being applied.",
    gateNeed: (bands: number, minN: number, settled: number) =>
      `Required: at least ${bands} 5-wide bands with ${minN} or more settled trades each, and ${settled} settled trades in total.`,
    gateHave: (bands: number, settled: number) =>
      `Currently: ${bands} band${bands === 1 ? " qualifies" : "s qualify"}, ${settled} settled in total.`,
    gateUnmet: "Not met. Until it is, no correction is applied.",
    gateMet: "Met. Whether to apply a correction is a separate decision.",
    // When the threshold was chosen matters as much as what it is.
    gateAfterTheFact:
      "This threshold was written AFTER the numbers above were seen. It is not a preregistration. A threshold picked once the data is visible can be placed wherever it is convenient, so this must not be treated like docs/NOISE_FLOOR_PREREGISTRATION.md.",
    gatePreregistered: "This threshold was registered before the numbers were seen.",
  },

  // Who wrote the record. The statistics are keyed on the entry contract and
  // the rulebook version and on nothing else: which model answered was never
  // part of the key. Swap the model and two analysts' track records dissolve
  // into one win rate with nothing left to separate them by. This panel
  // watches that one thing, right beside the record itself.
  //
  // One reading it must never permit: a row with no model recorded means the
  // record is MISSING, not that the usual one was used. Those rows cannot be
  // filled in later, so their count must never be folded into a named model's.
  modelMix: {
    title: "Who wrote this record",
    contract: (contract: string) => `entry contract ${contract}`,
    unknown: "-",
    scope: (calls: number) => `over ${calls} call${calls === 1 ? "" : "s"}`,
    // The ordinary case. Information, not a warning, and one line of it.
    // "alone" is only true when nothing settled unattributed; one such trade
    // and the panel switches to singlePlusGap below.
    single: (model: string, settled: number) =>
      `This record was written by ${model} alone, over ${settled} settled trade${settled === 1 ? "" : "s"}.`,
    // One named model, but settled trades whose author was never recorded.
    // Saying "alone" here would hand one model a win rate taken over trades it
    // may not have written — the exact reading this panel exists to stop.
    singlePlusGap: (model: string, settled: number, gap: number) =>
      `${model} wrote ${settled} of the settled trades here. ` +
      `Another ${gap} settled with no model recorded and also count toward the win rate, ` +
      `so this rate cannot be read as ${model}'s.`,
    // What the panel exists for.
    pooled: (models: number) =>
      `This win rate is a blend of ${models} different models. It cannot be read as any one of their records.`,
    pooledNote: "More than one model has settled trades. The split is below.",
    // The blend is reported but the split is not. Never promise a table and
    // then draw nothing under it.
    pooledNoSplit: "More than one model has settled trades here; the per-model split was not reported.",
    row: (settled: number, calls: number) => `${settled} settled / ${calls} calls`,
    rowSettledOnly: (settled: number) => `${settled} settled`,
    none: "No trade has settled yet, so no model has written a win rate.",
    noCalls: "No analysis has been recorded under this entry contract yet.",
    // "nothing yet" and "could not be read" are different claims. Rendering an
    // unreadable payload as the former states a fact nobody measured.
    notReadable: "Who wrote this record could not be read.",
    unrecorded: (rows: number) =>
      rows === 1 ? "1 row has no model recorded." : `${rows} rows have no model recorded.`,
    unrecordedSettled: (settled: number) =>
      `${settled} of those have settled and count toward the win rate.`,
    // The row count was unreadable but the settled count was not. The settled
    // count is the one feeding the win rate, so a missing row count must not
    // take this whole warning off the screen with it.
    unrecordedSettledOnly: (settled: number) =>
      `${settled} settled trade${settled === 1 ? "" : "s"} count toward the win rate with no model recorded.`,
    unrecordedNote:
      "That means the record is missing, not that a default model was used. It cannot be filled in afterwards.",
  },

  ruleFit: {
    title: "Rules consulted",
    summary: (matched: number, total: number) =>
      `${total} shown, ${matched} of which fit today's market.`,
    heldBack: (n: number) => `${n} more were left out for length, furthest from today's market first.`,
    verdicts: {
      match: "fits",
      off: "different situation",
      unknown: "cannot compare",
    },
    axes: {
      adx: "ADX",
      rsi: "RSI",
      stretch: "distance from SMA20",
      bb_pos: "position in the band",
      htf_adx: "higher-timeframe ADX",
    },
    missed: (axes: string[]) => `Outside on: ${axes.join(", ")}`,
    evidence: (cases: number, cited: number) =>
      cases === cited
        ? `Compared against all ${cited} plans it was drawn from.`
        : `Only ${cases} of the ${cited} plans it cites still carry the reading of the day; compared against those.`,
    claimed: "AI says used",
    claimedNote:
      "\"AI says used\" marks the rules the analyst itself said it applied on this call, not anything the server measured (a run that said nothing carries no marks).",
    claimedNone:
      "The analyst itself reported using none of these rules on this call. The server's own verdicts above are separate and stand as they are.",
    ruleGone: (id: string) => `(${id}: text unavailable)`,
    note:
      "The \"fits\" verdict is a mechanical comparison the server made between today's readings and those measured on the past plans each rule was drawn from (ADX, RSI, distance from SMA20 in ATR, position in the Bollinger band, higher-timeframe ADX). It is not a claim made by the rule's own text. The rules are learned from every account's record, so the evidence counts include plans that are not in your own history.",
  },

  analysisMode: {
    label: "Mode:",
    full: "Full analysis (technical + fundamental)",
    technical_only: "Technical only",
    technical_fallback: "Technical only (news search was unavailable)",
  },

  reuse: {
    // Not "last time": the lookup takes the newest row with the same key,
    // which need not be the run immediately before this one.
    title: "This input matched a run you were already answered on, so that answer is shown again",
    body:
      "The market data, the learned rules and the settings were byte-for-byte what they were on that run " +
      "(this only happens on runs that did not use the news search — when one did, what it read cannot be shown to be the same, so nothing is reused). " +
      "Analysing the same input again only samples the model's noise: replayed on identical input, 10 of 48 runs flipped between SELL and WAIT.",
    analyzedAt: (at: string) => `This result is the analysis from ${at}.`,
    clockNote: "Only the clock differs. The session and the distance to the next event are read as of that time.",
    // The refund is best-effort, so only claim it when it landed.
    creditReturned: "No analysis credit was used.",
    creditNotReturned: "A credit was spent to start this run and could not be handed back — your remaining count is one lower.",
    forceButton: "Analyse again anyway (uses a credit)",
  },

  preview: {
    title: "Preview — the market is shut",
    body:
      "This is a reading up to the last close. There is no price to enter at, so no entry, stop or targets were issued. " +
      "The run is kept in your history and counts towards nothing: not the win rate, not the expectancy, not the rules.",
    opensAt: (at: Date) =>
      `Plans resume from ${at.toLocaleString("en-GB", {
        month: "short",
        day: "numeric",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      })}.`,
  },

  position: {
    registerButton: "Register entry (I entered at this price)",
    registerTitle: "Register entry",
    registerHint: "Record the price and time you actually entered on this plan, and the next analysis shows a separate held-position judgement. The original plan is never rewritten.",
    fillPrice: "Fill price",
    fillTime: "Fill time (optional)",
    fillTimeHint: "Left blank, the time of registration is recorded",
    timePreview: (at: string) => `Will be recorded as: ${at}`,
    registerSubmit: "Register",
    registering: "Registering…",
    registered: "Position registered",
    registeredChip: "Position registered",
    closedAlready: (price: string, at: string) => `Closed at ${price} (${at})`,
    alreadyOpen: (price: string) => `This position was already registered (recorded fill ${price})`,
    registerPrevious: "Holding the previous plan? Register it",
    registerErrors: {
      not_signed_in: "Sign in first",
      entry_price_must_be_positive: "The fill price must be greater than 0",
      analysis_not_found: "That plan was not found (only your own analyses can be registered)",
      plan_is_not_a_trade: "A WAIT has no position to register",
      plan_is_a_preview: "A preview (closed-market read) has no position to register",
      plan_is_a_shadow: "A refused plan's shadow row cannot be registered",
      plan_has_no_levels: "This plan has no recorded stop / TP1, so a held position cannot be evaluated",
      fill_outside_plan: "The fill price is not between the stop and TP1, so the plan's levels cannot evaluate it",
      opened_before_plan: "The fill time is before the plan was written",
      opened_in_future: "The fill time is in the future",
      time_unreadable: "That time could not be read",
      position_not_open: "That position is not open (already closed, or not yours)",
      close_price_must_be_positive: "The close price must be greater than 0",
      close_reason_invalid: "Invalid close reason",
      closed_before_open: "The close time is before the position was opened",
      closed_in_future: "The close time is in the future",
      pair_invalid: "Currency pair is not in the expected form (e.g. USD/JPY)",
      interval_invalid: "Unsupported timeframe (15min, 1h, 4h or 1day)",
      direction_invalid: "Choose buy or sell",
      stop_loss_must_be_positive: "Stop loss must be a number greater than 0",
      take_profit_1_must_be_positive: "Take profit 1 must be a number greater than 0",
      levels_incoherent: "The levels do not line up. For a buy: stop < fill < TP1. For a sell: TP1 < fill < stop.",
      targets_out_of_order: "The take-profits are out of order (TP3 without TP2 is not accepted either)",
      generic: "Could not register. Please try again later",
    },
    openTitle: "Open positions",
    own: {
      button: "Register a position you hold",
      title: "A position you already hold",
      hint: "Register a position even if it did not come from one of the app's plans. Enter the stop and take-profit YOU set. From the next analysis on, the held-position verdict uses those levels.",
      notCounted: "This position does not enter the app's record. It was not the app's call.",
      whyLevels: "The stop and take-profit are required because without them there is no open R and no stop-touch to measure, and the held-position verdict can say nothing.",
      pair: "Currency pair",
      interval: "Review timeframe",
      direction: "Direction",
      buy: "Buy",
      sell: "Sell",
      fillPrice: "Fill price",
      stopLoss: "Stop loss",
      tp1: "Take profit 1",
      tp2: "Take profit 2 (optional)",
      tp3: "Take profit 3 (optional)",
      fillTime: "Fill time (optional)",
      fillTimeHint: "Left blank, the time of registration is recorded. An old fill is fine",
      submit: "Register",
      cancel: "Cancel",
      registered: "Position registered",
    },
    openedAt: "Opened",
    openedAtRegistered: "time of registration",
    planTimeframe: "plan timeframe",
    ownTimeframe: "review timeframe",
    heldSubtitleOwn: "Your registered position, judged on the levels you registered. There is no plan behind it. Separate from the new-entry call.",
    closeButton: "I closed it",
    closedChip: (price: string, at: string) => `Closed at ${price} (${at})`,
    verdictBeforeClose: "Verdict before the close",
    closeTitle: "Record the close",
    closePrice: "Close price",
    closeTime: "Close time (optional)",
    closeTimeHint: "Left blank, the time it is recorded is used",
    closeReason: "Reason",
    closeReasons: { manual: "Manual", stop: "Stop hit", target: "Target hit", other: "Other" },
    closeSubmit: "Record",
    closing: "Recording…",
    closed: "Close recorded",
    cancel: "Cancel",
    latestVerdict: "Latest verdict",
    verdictAt: (at: string) => `as of ${at}`,
    noVerdictSinceRegistration: "No analysis since registration yet (analyse this pair to get one)",
    verdictNotCovered: "The latest analysis reviewed a different position (the newest one)",
    verdictLookupFailed: "The latest analysis could not read the positions",
    noVerdictInRecent: (n: number) => `no verdict in the last ${n} rows`,
    verdictStale: "not re-evaluated since",
    otherOpen: (n: number) => `${n} other open position(s); this verdict covers the newest only`,
    intervalDiffers: (registered: string, now: string) => `registered on the ${registered} plan; this analysis is ${now}`,
    heldTitle: "Held position",
    heldSubtitle: "Your registered position, judged on its original plan's thesis and levels. Separate from the new-entry call.",
    verdicts: {
      hold: "HOLD",
      caution: "CAUTION",
      exit_condition_met: "EXIT CONDITION MET",
      undecidable: "UNDECIDABLE",
    },
    verdictGloss: {
      hold: "The thesis is intact and no exit condition is met",
      caution: "The thesis has weakened or adverse facts have appeared; no exit condition is met",
      exit_condition_met: "The plan's own exit condition has been reached",
      undecidable: "Not enough material, or the original thesis cannot be evaluated",
    },
    verdictGlossOwn: {
      hold: "None of the exit conditions you registered is met",
      caution: "Adverse facts have appeared; none of the exit conditions you registered is met",
      exit_condition_met: "An exit condition you registered has been reached",
      undecidable: "Not enough material to judge",
    },
    decidedByAnalyst: "The model's verdict",
    decidedByServerTouch: (at: string, feed: string, forming: boolean) =>
      `Measured by the server: the stop level was touched (${feed}, bar ${at}${forming ? ", still forming" : ""})`,
    decidedByServerTracker: (outcome: string, basis: string, at: string) =>
      `Tracker verdict: ${outcome} (${basis}, ${at})`,
    decidedByIncoherent: (verdict: string, thesis: string) =>
      `The model contradicted itself, so no verdict is relayed (it answered ${verdict} with the thesis ${thesis})`,
    analystUnavailable: (reason: string) => `The model's verdict could not be obtained (${reason})`,
    failReasons: {
      time_budget: "out of time",
      api: "model call failed",
      parse: "answer unreadable",
      lookup: "reference lookup failed",
      no_model: "no model configured",
      finalise: "verdict assembly failed",
      unknown: "unknown",
    },
    suppressed: {
      settled_before_open: (at: string) =>
        `The tracker settled this plan as a loss, but that settlement (${at}) predates your fill, so it is not used as an exit condition`,
      settled_before_registration: (at: string) =>
        `The tracker settled this plan as a loss on a bar (${at}) before you registered the position. When you actually filled is not recorded, so it is not used as an exit condition`,
      registered_after_settlement: "This position was registered after the tracker had settled the plan, so the tracker's verdict is not used as an exit condition",
    },
    facts: {
      title: "Measured by the server",
      price: "Price now",
      priceAt: (price: string, at: string) => `${price} (${at})`,
      open: "Open P&L",
      hypothetical: "If filled at the plan's entry (hypothetical)",
      toStop: "To stop",
      toTp1: "To TP1",
      beyond: "already beyond",
      stopTouch: "Stop touched",
      tp1Touch: "TP1 reached",
      touched: (at: string, forming: boolean) => `yes (bar ${at}${forming ? ", still forming" : ""})`,
      notTouched: (asOf: string, n: number) => `no (through ${asOf}, ${n} bars)`,
      notMeasured: {
        no_anchor: "not measured (no anchor time)",
        series_starts_after_anchor: "not measured (the fetched bars do not reach back to the fill)",
        no_bars_since_anchor: "not measured (no bars since the fill yet)",
      },
      notMeasuredPriced: {
        no_anchor: "not measured (no anchor time)",
        series_starts_after_anchor: "not measured (the fetched bars do not reach back to the previous call's price time)",
        no_bars_since_anchor: "not measured (no bars since the previous call's price time yet)",
      },
      midOnly: "mid price only; not measured on the exit side's bid/ask",
      feed: { twelve_data: "mid, Twelve Data", gmo: "mid, GMO Coin" },
      feedDiffers: "Touches are measured on this run's bars. The original plan was priced on a different feed (they differ by up to 0.15 ATR)",
      tracker: "Tracker",
      trackerBasis: { quotes: "bid/ask", mid: "mid", none: "basis not recorded" },
      trackerPending: "not settled",
      trackerUnknown: "the plan row could not be read",
      trackerNoPlan: "no plan to settle",
      basisNote: "A stop touch on the mid counts as the exit condition. No touch on the mid, and TP1 reached on the mid, are facts on the mid only; the tracker's bid/ask verdict is shown beside them, not merged.",
    },
    thesis: {
      heldLabel: "Original plan's thesis",
      noPlan: "No plan behind this one. The direction, stop and TP1 you registered are the thesis; the review judges whether the market still supports that direction",
      previousLabel: "Previous call's thesis",
      byAnalyst: "model's reading",
      status: { intact: "intact", weakened: "weakened", broken: "broken", unknown: "unknown" },
      unavailable: "unavailable",
    },
    whatChanged: "What changed",
    reasons: "Reasons",
    watch: "Watch",
    notAnInstruction: (signal: string) =>
      `The new-entry call below (${signal}) answers "open a new position now?". It is not an instruction to close the position you hold.`,
    reversedNote: (held: string, fresh: string) =>
      `The new-entry call (${fresh}) is the opposite direction to your held ${held}. It is a separate call and does not change the held-position verdict above.`,
    stopReached: (basis: string) => `The previous plan's stop level has already been reached (${basis})`,
    changeTitle: "Since the previous call",
    changeHeader: (prev: string, cur: string) => `Previous ${prev} → now ${cur}`,
    withConfidence: (signal: string, confidence: number | null) =>
      confidence === null ? signal : `${signal} ${confidence}%`,
    kinds: {
      sameTrade: (dir: string) => `The model calls ${dir} again`,
      sameWait: "The model itself stood aside both times",
      reversed: (prev: string, cur: string) => `The model changed direction from ${prev} to ${cur}`,
      tradeToWait: "The model declined a NEW entry this time (its own call)",
      waitToTrade: (cur: string) => `Previously stood aside; now calls ${cur}`,
      unclear: "The previous run's proposed signal was not recorded, so the two cannot be compared",
    },
    refusedNow: (reason: string) => `but the server declined to publish it this time (${reason})`,
    refusedThen: (reason: string) => `the server had declined to publish the previous one (${reason})`,
    gateRr: (rr: number) => `Gate measurement this run: RR 1:${rr}`,
    gateNone: "No fresh plan was issued this run, so the gate measured nothing",
    previousLevelsRefused: "The previous levels were proposed by the model and the server declined to publish them",
    previousWasWait: "The previous call stood aside (no levels)",
    previousLevelsUnrecorded: "The previous levels were not fully recorded",
    noiseNote: "The same input can split the model's call. Trust the headline only where a named measured fact backs it.",
  },

  index: {
    emptyLine1: "Press “Analyze” to pull",
    emptyLine2: "multi-timeframe data and run the AI analysis",
    upgradeTitle: "Get signals by email",
    upgradeBody: "With the Pro plan (¥12,800 a month): the indicators, and an email when a GA-style or RSI + SAR signal fires",
    upgradeCta: "Upgrade",
    limitTitle: "You have hit today's analysis limit",
    limitBody: "Upgrade your plan to run more analyses",
    disclaimer:
      "The chart, the signals and the emails are information for reference, not investment advice. FX trading carries risk and losses can exceed your deposit. Every trading decision is your own responsibility.",
  },

  errors: {
    loginRequired: "Please sign in",
    limitReached: "You have hit today's analysis limit",
    limitReachedBody: "Please upgrade your plan",
    adminNotDeployed: "Admin mode not live",
    adminNotDeployedBody: "Redeploy the analyze edge function to enable the admin bypass",
    noResult: "No analysis came back. Please try again.",
    network: "Could not reach analyze. Check that the function is deployed and CORS is configured.",
    generic: "Something went wrong during analysis",
    wallClock: "The analysis took too long and was stopped. Turning off “Factor in economic news and data” makes it faster.",
    server: (status: number) => `Server error (${status})`,
    render: "Something went wrong rendering this page",
    renderBody: "Please reload the page and try again.",
    signIn: "That email address or password is not correct",
    signInOther: (m: string) => `Sign-in error: ${m}`,
  },

  password: {
    tooShort: (n: number) => `Password must be at least ${n} characters`,
    needsBoth: "Password must contain both letters and digits",
    alreadyRegistered: "That email address is already registered",
    leaked: "This password has appeared in a known breach. Please choose a different one.",
    weak: "Mix letters and digits (and symbols, depending on the settings) into your password",
    signUpOther: (m: string) => `Sign-up error: ${m}`,
  },

  login: {
    orContinueWith: "or",
    withGoogle: "Continue with Google",
    withApple: "Continue with Apple",
    providerOff: "This sign-in method is not available right now. Please use your email and password.",
    providerFailed: (detail: string) => `Could not start sign-in: ${detail}`,
    socialNote: "If the address matches an account you already have, you will be signed into that same account.",
    createAccount: "Create an account",
    signInToStart: "Sign in to get started",
    email: "Email address",
    password: "Password",
    passwordPlaceholder: (n: number) => `${n}+ characters, letters and digits`,
    confirmPassword: "Confirm password",
    confirmPlaceholder: "Type it again",
    submitSignUp: "Create account",
    submitSignIn: "Sign in",
    haveAccount: "Already have an account?",
    noAccount: "Don't have an account?",
    bothRequired: "Please enter your email address and password",
    mismatch: "Passwords do not match",
    created: "Account created. Redirecting…",
    genericError: "Something went wrong",
    consentBefore: "By creating an account you agree to the ",
    consentMiddle: " and the ",
    consentAfter: ".",
    disclaimer: "The chart, the signals and the emails are information for reference, not investment advice.",
  },

  settings: {
    title: "Settings",
    saved: "Settings saved",
    planSection: "Plan",
    currentPlan: "Current plan",
    adminNote: "This is an admin account, so every feature is unlimited without a subscription.",
    nextBilling: "Next billing date",
    cancelDate: "Cancellation date",
    cancelPendingUntil: (d: string) => `Cancelling — usable until ${d}`,
    cancelDone: "Cancellation requested",
    cancelPlan: "Cancel plan",
    upgrade: "Upgrade plan",
    pair: "Currency pair",
    cancelTitle: "Cancel your plan?",
    cancelBody: (plan: string) => `This cancels the ${plan} plan. You keep it until the end of the current period.`,
    cancelBody2: "After that the account switches to the Free plan automatically.",
    cancelConfirm: "Cancel plan",
    cancelFailed: "Cancellation failed",
    cancelSucceeded: "Cancellation complete",
    cancelUsableUntil: (d: string) => `Usable until ${d}`,
  },

  pricing: {
    back: "Back to dashboard",
    title: "Pricing",
    subtitle: "The chart is free. Indicators and email alerts for signals come with the Pro plan",
    current: (p: string) => `Current plan: ${p}`,
    adminNote: "This is an admin account — every feature is unlimited, no subscription needed",
    recommended: "Recommended",
    inUse: "Current plan",
    subscribe: "Subscribe",
    perMonth: "/month",
    adminToastTitle: "Admin account",
    adminToastBody: "Every feature is available without a subscription",
    features: {
      free: ["The live chart (17 yen pairs, EUR/USD, AUD/USD, USD/CAD and gold, 15 timeframes from 1-minute to monthly bars)", "GA-style and RSI + SAR signals on the chart"],
      pro: ["Everything in Free", "Indicators (stochastic, Bollinger %b, RCI, SuperTrend, UT Bot, Dow theory and more)", "Email alerts for signals (GA style, RSI + SAR; pick the pairs and timeframes)", "The record of the signals emailed"],
    },
    freeIncluded: "Included when you sign up",
  },

  lp: {
    nav: { features: "Features", pricing: "Pricing", faq: "FAQ" },
    heroBefore: "Signals with their record ",
    heroHighlight: "in plain sight",
    heroAfter: ".",
    heroLine2: "A live chart, and email alerts for buy and sell signals.",
    subtitleBefore: "The chart draws two kinds of signal: ",
    subtitleCount: "GA style and RSI + Parabolic SAR",
    subtitleAfter: ". Both are judged on closed bars only, so they never vanish or move afterwards. Their record on past charts and the real record of the signals emailed are shown as they are, losing ones included.",
    noCard: "Signing up is free, and so is the chart. Indicators and email alerts come with the Pro plan (¥12,800 a month)",
    painTitle: "Sound familiar?",
    pains: ["Too many indicators to watch", "Missing the moment a signal fires", "Nobody checks whether the signals were right"],
    featuresTitle: "What Sextant does",
    features: [
      { title: "A live chart", desc: "17 yen pairs, EUR/USD, AUD/USD, USD/CAD and gold (XAU/USD) on 15 timeframes from 1-minute to monthly bars, the price moving every few seconds. With the Pro plan, the stochastic, Bollinger %b, RCI, SuperTrend, UT Bot, Dow theory and more to switch on" },
      { title: "Email alerts for signals", desc: "Pick the pairs and timeframes: when a GA-style or RSI + SAR signal fires on a closed bar, an email arrives within minutes (Pro plan)" },
      { title: "The record in plain sight", desc: "Every signal emailed is followed to its stop or its target and recorded, beside how the rule did on past charts. Losing numbers are shown as they are" },
    ],
    stepsTitle: "Three steps",
    steps: [
      { title: "Create an account", sub: "Takes 30 seconds" },
      { title: "Open the chart", sub: "Free" },
      { title: "Indicators and email alerts", sub: "Pro plan, ¥12,800 a month" },
    ],
    pricingTitle: "Simple pricing",
    pricingDetails: "See full pricing",
    choosePlan: "Start with this plan",
    honestTitle: "Why we quote no win rate",
    honestBody: "The MACD fade (measured on five pairs) has no stop by design, so it has no break-even win rate and is not compared by one. It was measured on 15-minute and 1-hour bars, and its emails on the five pairs are judged on 1-hour bars; but what was measured is the earlier rule, and the emails' current rule has not been measured yet. Of the app's other signals, none reached the win rate needed to break even on past charts (11 pairs, spread paid). With no stop, some MACD fade trades can stay open at an unrealised loss, and it has not been shown to do better than entering with no signal. On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss. A signal is not an order to trade; it is something to weigh. For the rules whose results are recorded, the real record of the signals emailed is shown in the app, with how many there were. The MACD fade's results are not recorded or shown.",
    faqTitle: "Frequently asked questions",
    faqs: [
      { q: "What is Sextant?", a: "A live FX chart with email alerts for buy and sell signals. Two kinds of signal, GA style and RSI + Parabolic SAR, are judged on closed bars and drawn on the chart." },
      { q: "How is it different from other tools?", a: "It does not hide the record. How each rule did on past charts, and, for the rules whose results are recorded, whether each signal emailed reached its stop or its target first, are shown as they are, losing ones included. The MACD fade states no take-profit or stop price, and its results are not recorded or shown. Trade signals other than the MACD fade are judged on closed bars and never vanish or move afterwards. The MACD fade (the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold, and stocks' 1-hour bars) is emailed, from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), the moment the blue line is seen at the pane's edge during the bar, without waiting for the bar to close (this has not been measured). When the bar closes, the blue line may no longer be at the edge (how often has not been measured)." },
      { q: "What is the win rate?", a: "The MACD fade has no stop by design, so it has no break-even win rate and is not compared by one. Of the other signals measured on past charts (spread paid), none reached the win rate needed to break even. The numbers are in the app's notes. The MACD fade has its own numbers, measured on the five pairs only, on 15-minute and on 1-hour bars, in the settings' notes. Its emails on the five pairs are judged on 1-hour bars, but those numbers are the earlier rule's; the emails' current rule has not been measured yet. With no stop, some trades can stay open at an unrealised loss, and it has not been shown to do better than entering with no signal. On 15-minute bars, its mean a trade was below entering with no signal. On 15-minute bars, its mean a trade was below entering the other way on the same signals. On some of the five pairs its mean a trade was below zero. At the end of the period measured, some trades were still open at an unrealised loss. Having no stop is how this rule is built; it is not advice to hold without a stop. Gold, stocks and the liquidity sweep + EMA cross have not been measured. Please do not take them as a reason to expect to win." },
      { q: "Is this investment advice?", a: "No. The service provides a chart and signals as information, and is not an investment advisory business. Every trading decision and its outcome are your own." },
      { q: "Which currency pairs are covered?", a: "17 yen pairs (USD/JPY, EUR/JPY, GBP/JPY, AUD/JPY and more), EUR/USD, AUD/USD, USD/CAD and gold (XAU/USD). Email alerts can be set for Q-Trend's and ULTRA's signals on every one of them, 5-minute to daily bars (1-hour to daily for those GMO Coin does not carry, and 15-minute too for gold), and for the GA-style and RSI + SAR signals on USD/JPY, EUR/USD, EUR/JPY, GBP/JPY, AUD/USD and AUD/JPY, 15-minute, 1-hour, 4-hour and daily bars, and for the MACD fade signals on the 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold." },
      { q: "Can I use it for free?", a: "Yes. With an account the live chart and its signals are free. The indicators and email alerts for signals come with the Pro plan (¥12,800 a month)." },
      { q: "When do the emails arrive?", a: "It is judged and sent at a read after the bar closes (the MACD fade is apart: from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), it is sent the moment the blue line is seen at the pane's edge during the bar, without waiting for the close; this has not been measured. The 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are looked at by a read every minute, gold's 1-hour bars by the Swissquote prices the server records every minute, and stocks' 1-hour bars by a read every minute of the session. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, gold between 1 and 30 minutes after it, stocks at a read after it). Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come some 15 minutes after the price moved (measured on 2026-11-06, on the 1-hour reads). How long the MACD fade's emails take to arrive has not been measured). RSI + SAR and GA-style signals on 15-minute and 1-hour bars closing 17:00–23:59 UTC are not emailed, as those hours lost most on past charts (they stay in the app's log). Q-Trend, ULTRA, MACD fade and liquidity sweep + EMA cross are emailed at those hours too." },
      { q: "Which technical indicators are used?", a: "Two kinds of signal: GA style (engulfing, a large body, RSI(14), against the close 5 bars back) and RSI(9) with the Parabolic SAR (0.02, 0.2) (RSI back from 25 or 75, the SAR on the same side). Stops and targets use ATR(14). With the Pro plan the chart can also show the stochastic, Bollinger %b, RCI, SuperTrend, UT Bot, Dow theory and more (shown only, no signal uses them)." },
      { q: "Can I cancel anytime?", a: "Yes — cancel from your account page at any time. You keep access until the end of the paid period." },
    ],
    ctaTitle: "Get started",
    ctaBody: "Creating an account takes 30 seconds",
    shareTitle: "Share Sextant",
    shareBody: "Share this tool with friends and followers",
    shareText: "Found an FX chart that shows its signals' record as it is: a free live chart, with email alerts for buy and sell signals. #FX #trading",
    aria: { nav: "Main navigation", hero: "Hero", pain: "Pain points", features: "Features", steps: "Steps", pricing: "Pricing", honest: "Why we quote no win rate", faq: "FAQ", cta: "Sign-up call to action", share: "Share on social media", footerNav: "Footer navigation" },
  },
  landing: {
    login: "Sign in",
    startFree: "Get started",
    terms: "Terms of Service",
    privacy: "Privacy Policy",
    tokushoho: "Commercial Transactions Act notice",
    contact: "Contact",
    footerNote: "This service is not investment advice. FX trading carries risk.",
    // Share strings for the landing page's own SNS buttons. They lived under
    // `blog` until the blog was removed; the buttons are the landing page's,
    // so the keys moved here rather than being deleted with it.
    share: {
      shareX: "Share on X",
      shareLine: "Share on LINE",
      copyLink: "Copy link",
      copied: "Copied",
      copiedToast: "Link copied",
      copyFailed: "Could not copy the link",
    },
  },

  contact: {
    title: "Contact",
    intro: "For questions, requests or bug reports, email us at the address below. We reply within three business days.",
  },

  // #105: email alerts for the RSI + Parabolic SAR signal
  alerts: {
    title: "Email alerts (buy/sell signals)",
    intro: (email: string) =>
      `When the kind chosen below (RSI + SAR, GA style, Q-Trend, ULTRA, MACD fade or Liquidity sweep + EMA cross) fires a BUY or SELL on a chart you tick, we email ${email}. It is judged and sent at a read after the bar closes (the MACD fade is apart: from the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), it is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the close; this has not been measured. The 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are looked at by a read every minute, and gold's 1-hour bars by the Swissquote prices the server records every minute. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, gold between 1 and 30 minutes after it). How long it takes to arrive has not been measured).`,
    introNoEmail: "When the kind chosen below (RSI + SAR, GA style, Q-Trend, ULTRA, MACD fade or Liquidity sweep + EMA cross) fires a BUY or SELL on a chart you tick, we email the address you signed in with.",
    proOnly: "Email alerts are a Pro plan feature (¥12,800 a month).",
    notConfigured: "Email sending is not set up yet. Signals are logged below, but no email can be delivered for now.",
    loading: "Loading…",
    loadFailed: "Could not load your alert settings",
    saveFailed: "Could not save",
    pairHeader: "Pair",
    intervals: { "1min": "1m", "5min": "5m", "15min": "15m", "30min": "30m", "1h": "1h", "4h": "4h", "1day": "1D" } as Record<string, string>,
    ruleTabs: { rsi_sar: "RSI + SAR", gainz: "GA style", qtrend: "Q-Trend", ultra: "ULTRA", macdx: "MACD fade", sweepx: "Liquidity sweep + EMA cross", amdpo3: "AMD Po3", emarm: "EMA cross + return move", stockmacd: "Stock MACD", spike: "Sharp rise / fall" } as Record<string, string>,
    ruleTabsLabel: "Which signal to email",
    gainzIntro:
      "GA style is the GainzAlgo V2 Alpha-style signal (engulfing, large body, RSI 40, against 5 bars ago; stop 1 ATR, target 2× the stop). It is a reproduction of the GainzAlgo Suite settings, its numbers then set in #132 to the ones that won most often on past charts (a 70% body, RSI 40, 5 bars ago); its logic is not published, so the signals may differ.",
    gainzNotes: [
      "On past charts (2025-07 to 2026-09, 11 pairs, spread paid, #132's settings) it won 30.1% with −0.093R per trade on average, short of the 33.3% break-even; its difference from entering at random was within noise.",
      "On 15-minute charts it fires about once every two or three days per pair (with #132's settings, about a sixth as often as before).",
      "On 15-minute and 1-hour charts, signals from bars closing 17:00–23:59 UTC are not emailed (they stay in the log).",
    ],
    ruleTag: { rsi_sar: "", gainz: " (GA)", qtrend: " (Q-Trend)", ultra: " (ULTRA)", macdx: " (MACD ride)", sweepx: " (Liquidity sweep + EMA cross)", amdpo3: " (AMD Po3)", emarm: " (EMA cross + return move)", stockmacd: " (Stock MACD)", spike: " (Sharp rise / fall)" } as Record<string, string>,
    // #397: a row of the MACD emails before the ride (the 95% rule's and older)
    ruleTagEarlier: { macdx: " (MACD, earlier rule)", stockmacd: " (Stock MACD, earlier rule)" } as Record<string, string>,
    // #155
    strongTag: " STRONG",
    indicatorIntro: {
      qtrend: "Q-Trend's BUY, SELL and STRONG signals (tarasenko_'s open-source script, at 200, 14, 1): the same marks the live chart draws.",
      ultra: "ULTRA's Buy ☆ and Sell ☆ signals (built from F-INVEST's video): the same marks the live chart draws, with a stop (13 pips on a currency pair, $13 on gold) and targets 1 to 3 (4, 10, 16 pips on a currency pair; $4, $10, $16 on gold) in the email.",
      // v55 (signal-alerts v55, the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。
      // 足確定してからじゃなくて、すべてそれに変えて。」, not measured first, as CLAUDE.md says): sent during the bar, the
      // moment the blue line is seen at the pane's edge (100%), from the bars that open at 2026-12-20 21:00 UTC
      // (FADE_TOUCH_FROM_MS), the bar before having closed not at that edge; the price in the price when seen
      macdx: "A fade signal from the MACD(12, 26, 9) blue line. When, during a bar, the blue line reaches 100% of the top of the MACD pane of the newest 120 bars (the highest of the blue line, the orange line and the bars), measured from the zero line, and it was below 100% at the close of the bar before, a SELL; when it reaches 100% of the bottom (the lowest) and was below 100% at the close of the bar before, a BUY (the fade side: a SELL at the top, a BUY at the bottom). It is sent the moment that is seen, without waiting for the bar to close (from the bars that open at 21:00 UTC on 20 December 2026, 6:00 on 21 December Japan time; bars that opened before that were judged at their close). When the bar closes, the blue line may no longer be at the edge (how often has not been measured). One email a bar, with the price in (the price when it was seen: on the five pairs the bid then for a SELL and the ask then for a BUY; on gold the price then; when it is sent at a read after the close, the bar's close, on the five pairs its bid or ask close). No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar. A later signal on the same chart and side is sent too, whatever came before it. There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. 1-hour bars of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only (the owner chose the timeframe). This rule is Sextant's own, not a published indicator. 100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe, the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane. No mark is drawn on the chart. The numbers measured on the five pairs on 15-minute and on 1-hour bars (see the notes below) are the earlier 96% rule's (judged at the close); the present rule (100%, sent the moment it is reached during the bar) has not been measured on any pair or timeframe. Not measured on gold.",
      // #291
      // #385
      amdpo3: "The D ▲ (BUY) and D ▼ (SELL) of AMD Po3 with Live Edge Stats (a port of the code WillyAlgoTrader published on TradingView, at its default settings): sent at the bar where the price broke above or below a range that had narrowed and closed back inside it within 6 bars (the manipulation confirmed), when the original's reference trade opens at that bar's close (the original's DIST alert). The same D the chart's \"AMD Po3\" draws; the email carries the original's stop (0.4 × ATR 14 beyond the sweep's tip), target (the 1.5 extension of the sweep) and R:R. This rule's win rate and its profit or loss a trade have not been measured.",
      // #387
      emarm: "An Instagram video's way (GBP/JPY scalping on the 15-minute chart), made into a rule by this app (EMA cross + return move): after EMA 20 crosses above EMA 200, a candle comes back to the 200 EMA, a close breaks the horizontal and diagonal lines drawn from the swing high after it, the price returns to the horizontal from the 3rd bar after the break, and the bar that closes above that bar's body is a BUY (a SELL is the mirror). On the 15-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (XAU/USD) only. The same marks as \"EMA cross + return move\" on the chart; the email carries a stop (the lowest low or highest high from the bar that broke the diagonal), target 1 (the latest high or low) and target 2 (wave 1's height). Measured on the five pairs' 15-minute bars over the last 52 weeks: 22 entries, 11 won and 11 lost with the stop and target 1 (50.0%), +0.7 pips a trade (spread not paid). Gold is not measured.",
      // #395
      spike: "Sent when the 1-hour bar of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD or gold (XAU/USD) moves sharply: a sharp rise when its high has gone 3 times the usual hourly range (the mean high − low of the 120 closed bars before it) above its open, a sharp fall when its low has gone as far below. Sent in the minute it is seen, while the bar is still forming (one email a bar and direction). Not a signal to buy or sell. \"Sharp rise / fall (1 hour)\" on the chart marks bars by the same rule (its bars are made a little differently, so near the line the two may differ; gold's forming bar starts from the first price the screen received, so until it closes its mark may differ from the email).",
      // #391 (signal-alerts v53, the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured
      // first: every share on its 1-hour chart, v40's words for it; signal-alerts v55, the owner, 2026-12-17: 「メールの判断、
      // 足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに変えて。」, not measured first: sent
      // during the 1-hour bar the moment the line is seen at the edge, from the bars of 21 December 2026, local date
      // (FADE_TOUCH_FROM_MS 2026-12-20 21:00 UTC is in the weekend, after New York's 18 December close and before Tokyo's
      // 21 December open), priced at Yahoo's price then)
      stockmacd: "The MACD fade (the same email as on the currency pairs, one a bar) on US and Japanese stocks' 1-hour charts (every stock on its 1-hour chart; the owner chose the timeframe). When, during a 1-hour bar, the MACD(12, 26, 9) blue line reaches 100% of the top of the newest 120 bars' pane and it was below 100% at the close of the bar before, a SELL (a SELL on a stock is a short sale); when it reaches 100% of its bottom and was below 100% at the close of the bar before, a BUY (the fade side). It is sent the moment that is seen, without waiting for the bar to close (on Japanese and US stocks alike, from the bars of the sessions of 21 December 2026, local date; bars before those were judged at their close; Yahoo's Tokyo prices come about 15 minutes late, so Japanese stocks' emails come that much later). The price in is Yahoo's price when it was seen (when it is sent at a read after the close, the bar's close). No email on a bar whose bar before closed at 100% or more. A later signal on the same stock and side is sent too, whatever came before it. There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. Not measured on stocks (sending the moment it is reached during the bar has not been measured, nor has judging every stock on 1-hour bars).",
      sweepx: "A gold trader's Instagram video's way, made into a rule by this app (a liquidity sweep, then the EMA cross): a BUY when EMA 20 crosses above EMA 80 after the last wave's low was taken once, a SELL when it crosses below after the last high was taken. On gold's 1-minute chart only. The same marks the moving averages chart draws; the email carries a stop ($0.10 beyond the last 5 bars' low or high) and targets 1 and 2 ($1.50 and $2.00). This rule's win rate and its profit or loss a trade have not been measured.",
    } as Record<string, string>,
    // #275: shown instead of the table when the server sends no charts for the rule
    macdxUnavailable: "This alert is not available yet (an update may be in progress). Please wait a little and reopen this.",
    // #275: the MACD peak-and-valley rule's notes (its own charts: GMO's currency pairs;
    // #324: on 1 hour, the owner's levels, from signal-alerts v25; #339: each pair's own level, v26;
    // #345: and gold's, v27; #353: from v28 the blue line at 90% of the top or bottom of the newest 120 bars' MACD pane,
    // docs §8.119; #362: 95% from v30, docs §8.122; #384: on 15 minutes from v31, docs §8.127; #386: on 1 hour again from v33,
    // docs §8.129; the MACD fade on 1-hour closes from signal-alerts v40, research/macdfade1h-prod-spec.md section 5; from
    // v41 on each pair's own chart (USD/JPY and AUD/USD on 15-minute closes; EUR/JPY, AUD/JPY, EUR/USD and gold on 1-hour
    // closes), research/macdfade15min-prod-spec.md section 5: its items stay, are rewritten or are added as section 5
    // lists; the two measured paragraphs, [7] (the 15-minute run) and [8] (the 1-hour run), are
    // supabase/functions/_shared/macd-fade-measured.ts's FADE_MEASURED_NOTES["15min"].en and FADE_MEASURED_NOTES["1h"].en
    // written out, pinned to them by src/test/signal-alert-settings.test.tsx; from signal-alerts v43 the five pairs on
    // 5-minute closes and gold on 1-hour closes (the owner, 2026-11-26 and 2026-11-27): [0], [11] and [12] rewritten
    // for it, [7] and [8] with v43's 〔mailedOn〕 (nothing measured on 5-minute bars), the others as they were; from
    // signal-alerts v48 gold on 30-minute closes, Twelve Data's own series (the owner, 2026-12-02, not measured first):
    // [0], [1], [2] and [11] rewritten for it; from signal-alerts v50 gold on 1-hour closes again (the owner,
    // 2026-12-07, not measured first): [1], [2], [11] and [13] v47's words again (at v49's 100%), [0] saying when;
    // from signal-alerts v51 the five pairs on 1-hour closes too, read right after the close and 3 and 5 minutes after
    // (the owner, 2026-12-08: 「FX の通貨の判断を全部1時間足に変更して」, not measured first): [0], [11] and [12]
    // rewritten for it (v42's words for the pairs then on 1-hour bars; [0] saying when), [7] and [8] with v51's
    // 〔mailedOn〕 (all five on 1-hour bars), the others as they were; from signal-alerts v52 gold on 15-minute closes
    // too, its 1-hour kept (the owner, 2026-12-10: 「金の命令の判断15分足も追加して」, not measured first): [0], [1], [2],
    // [11] and [13] rewritten for both charts ([13] with v31's 15-minute facts again, docs §8.127; [0] saying when, the
    // 15-minute window 1 to 15 minutes after the close, twelveCloseDue), and a sentence added to [10] (two mails can come
    // at the full hour), the others as they were; from signal-alerts v53 gold on 1-hour closes only again, its
    // 15-minute chart cancelled (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first, as
    // CLAUDE.md says for a change of the emails' timeframe): [1], [2], [10], [11] and [13] v51's words again, [0] v51's
    // with a sentence added (gold judged on 15-minute bars too from 10 to 11 December 2026 UTC, dropped), the others as
    // they were; from signal-alerts v54 gold on 30-minute closes only again, Twelve Data's own series, its 1-hour emails
    // stopped (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」, not measured first, as CLAUDE.md says for a change
    // of the emails' timeframe): [1], [2] and [13] v49's words again (v48's 30-minute facts at v49's 100%; the app's
    // 30-minute gold chart still made of Twelve Data's 15-minute bars, two to a bar, live-chart TWELVE_BUILT, read on
    // 2026-12-11), [0] v53's for the five pairs and v49's for gold, its 1-hour sentence of 7 December put in the past
    // (to 11 December) and a sentence added (gold on 30-minute bars again from 11 December 2026 UTC), [11] the
    // timeframes and each one's pane (v52's way of writing two), the others as they were; from signal-alerts v55 the
    // email sent DURING the bar, the moment the blue line is seen at the pane's edge (100%: the bar's high so far for
    // the top, its low so far for the bottom), the bar before having closed not at it, without waiting for the close
    // (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。足確定してからじゃ
    // なくて、すべてそれに変えて。」, not measured first, as CLAUDE.md says; _shared/macd-fade-touch.ts, bars that open at
    // or after FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC): [0] the reads (every minute; the reads after the close for a
    // touch between two reads) and a sentence added (from the bars that open at 21:00 UTC on 20 December 2026), [1] and
    // [2] gold's closed bars (Twelve Data, the state) and its forming bar (the minutes recorded from Swissquote), [3] the
    // rule (the high or low so far, both sides at once no mail, the re-arm by the bar before's close, the price when
    // seen), [5] the forming bar in the email's pane at its high or low so far, [11] the owner's choices, [12] the
    // weekend (the last bar before it judged while it forms, the week's first pair bar only after its close: counted
    // from the code), [13] gold's bars with no Swissquote minutes judged after their close; [7] and [8] are
    // FADE_MEASURED_NOTES as before, the others as they were); and, before v55's release, gold on 1-hour closes again
    // (the owner, 2026-12-17: 「金は1時間足で判断して」, not measured first, as CLAUDE.md says; indicators.ts
    // MACDH_INTERVAL_OF): [0] gold's forming 1-hour bar, its 30-minute sentence of 11 December put in the past (to 18
    // December, the week's last bars before the switch) and a sentence added (gold on 1-hour bars again from the bars
    // that open at 21:00 UTC on 20 December 2026), [1] gold's 1-hour bars (Twelve Data's, as the app's 1-hour chart's; the window half an hour; the state
    // fallback's one look at the stored bars past it), [11] the timeframe (1-hour for the five pairs and gold), [13]
    // v53's words on the stored 1-hour bars; [12] the five pairs' first bar of the week judged while it forms (index.ts
    // fadeStateMade, the state fallback); [7] and [8] FADE_MEASURED_NOTES again, word for word, their last sentence
    // saying the earlier rule, judged at the close, judged no weekend-pause bar in any pair's email
    macdxNotes: [
      "Judged on the 1-hour chart only for USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold (the five pairs the owner chose, and gold added since; the owner also chose the timeframe). The email is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (this has not been measured). Every minute, the five pairs' forming bar is read from GMO's newest 1-hour file (bid and ask), and gold's forming 1-hour bar is made of the 1-minute bars the server records from Swissquote's gold prices. When the line gets there between two reads and the bar then closes, it is sent at a read after the close (the five pairs right after the close and 3 and 5 minutes after, at 0, 3 and 5 minutes past each hour; gold between 1 and 30 minutes after the close), going by the closed bar's high and low (how long it takes to arrive has not been measured). The price when it arrives may differ from the price in the email (the difference has not been measured). Before the five pairs were moved to 5-minute bars, USD/JPY and AUD/USD were judged on 15-minute bars (on 1-hour bars from 18 November 2026 to 20 November 2026 UTC) and EUR/JPY, AUD/JPY and EUR/USD on 1-hour bars. EUR/JPY was judged on 15-minute bars from 30 November to 8 December 2026 UTC (on 5-minute bars before that). Gold was judged on 30-minute bars from 2 December to 7 December 2026 UTC (on 1-hour bars before that). On 6 December 2026 (UTC) the email moved from 96% to 100% (the bar where the blue line is itself the edge of the pane); the 100% rule has not been measured. Gold was judged on 1-hour bars again from 7 December to 11 December 2026 UTC; the 100% rule on 1-hour bars has not been measured either. The five pairs are judged on 1-hour bars from 8 December 2026 UTC (USD/JPY, AUD/JPY, EUR/USD and AUD/USD were on 5-minute bars before that); the 100% rule on their 1-hour bars has not been measured either. Gold was judged on 15-minute bars too, besides its 1-hour bars, from 10 December to 11 December 2026 UTC (the 15-minute bars were dropped; the 100% rule on its 15-minute bars has not been measured). Gold was judged on 30-minute bars again from 11 December to 18 December 2026 UTC (its 1-hour emails stopped then; the 100% rule on 30-minute bars has not been measured either). From the bars that open at 21:00 UTC on 20 December 2026 (6:00 on 21 December, Japan time), the five pairs' and gold's emails are sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (bars that opened before that were judged at their close; this has not been measured). From then on gold is judged on 1-hour bars again (its 30-minute emails stopped; the owner chose this on 2026-12-17; this rule on gold's 1-hour bars has not been measured either).",
      "Gold's bars are Twelve Data's (GMO Coin does not carry gold; Twelve Data's daily allowance of reads is shared with the chart and gold's other alerts, and on a day it runs out the bar cannot be read and no gold email may come). The bars are rounded to 2 decimals and MACD is worked out on those. Gold's 1-hour bars are Twelve Data's 1-hour bars, the same bars as the app's 1-hour gold chart. The closed bars MACD is worked out on are read from a minute after the close. The bar is taken from the bars already stored (read and kept by the chart or by the server's earlier checks) if they have it, otherwise it is read from Twelve Data. If the read works but the bar is not there yet, it is read once more about four minutes after the close, and if it is still not there, that bar is not judged after its close. If the read itself fails, it is tried again every one to three minutes until half an hour after the close. Until the closed bar has been read, the next bar (the one forming) is not judged (once it has, the forming bar's high and low from its start are used, so a move in the meantime is seen too). If the closed bar has not been read by half an hour after its close, that bar is not judged after its close; for the next bar, the stored bars (those the chart read from Twelve Data and kept, say) are looked at 31, 41 and 51 minutes after the close, and if they hold every bar up to the one that just closed, the next bar is judged from then on (if not, it is not judged then, and they are looked at again at the next of those times; if they still do not at 51 minutes, the bar is not judged while it forms. The times are fixed to keep the reads from the database down). The forming bar is made of the 1-minute bars (mids) the server records every minute from Swissquote's gold prices (no Twelve Data read is added). When the line gets there between two reads and the bar then closes, it is sent after the close, going by Twelve Data's bar's high and low (not for a bar more than half an hour after its close).",
      "Whether a closed gold bar read soon after its close (a few seconds to a minute) is the same as one read again later has not been checked. How far the forming bar (made of Swissquote's prices) differs in its high, low and price from Twelve Data's closed bar has not been checked either (the minutes are recorded from prices about 3 seconds apart, so a wick's tip can be missed). When the 1-minute record is late or stops, the bar is judged on the minutes recorded, and the price in is the last of them's close (how recent the record is then has not been checked). How many seconds after the line gets there during the bar the email is sent has not been seen in production yet.",
      "Sent when, during a bar, the blue line (MACD) reaches 100% of the top of the MACD pane of the newest 120 bars up to that bar and was below 100% at the close of the bar before (a SELL), or reaches 100% of the pane's bottom and was below 100% at the close of the bar before (a BUY); both are measured from the zero line (the fade side: a SELL at the top, a BUY at the bottom). Whether it has got there is judged on the blue line with the bar's high so far (for the bottom, its low so far) taken as the bar's close (the higher the price, the higher the blue line, so this is the same as whether any price of the bar so far got it there). When the bar's high and low so far reach both the top and the bottom at once (a very wide bar), nothing is sent; if one side was reached and sent first, nothing more is sent when the other is reached later (the first email stands). The pane's top is the highest of those 120 bars' blue line, orange line (signal) and bars (histogram), or 0 if none is above 0; the bottom is the lowest, or 0 if none is below 0 (as the chart's MACD pane decides it). Where the orange line or the bars set the edge, the blue line has to get to 100% of that. Whether it has reached 100% is judged on the blue line alone (the orange line and the bars only set the edge). MACD is worked out from 600 bars: the 599 closed bars before the bar judged and that bar (while it forms, at its high or low so far); the close of the bar before is read within the same 600 bars. A cross with the orange line is not waited for. One email a bar (on one side only). No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar (so the bar after one that got there during the bar and closed below 100% can be sent again). A later signal on the same chart and side is sent too, whatever came before it. The price in is the price when it was seen: on the five pairs the bid then for a SELL and the ask then for a BUY (the bar's in GMO's newest 1-hour file, which can be a few seconds old), on gold the close of the newest 1-minute bar recorded from Swissquote's prices (gold has no separate bid and ask). When it is sent at a read after the close, the price in is, on the five pairs, the bar's bid close or ask close, and on gold the bar's (Twelve Data's) close. No other pair can be chosen.",
      "Zooming the chart in or out changes the height of its MACD pane, but the email always goes by the newest 120 bars. The chart works MACD out from the bars it has read, so it can differ a little from the email's, worked out on 600 bars.",
      "The chart adds a margin of 8% of the pane's height above and below as it draws the MACD pane; the email's edges do not include it, so the blue line on the screen can look inside the email's 100% mark, seen from the drawn edge. The chart also takes the bar still forming (not closed yet) into its pane, at its price then. The email takes the forming bar into its pane at its high so far (for the bottom, its low so far), so an email can come while the blue line on the screen does not look at the edge.",
      "The blue line and the 100% mark are compared unrounded. The chart shows MACD rounded (to 3 decimals on the yen pairs, to 2 on gold), so just short of the mark it can look reached on the chart while nothing is sent.",
      "Measured (five pairs, 15-minute bars that closed from 1 January 2024, 00:00 UTC up to, not including, 10 November 2026, 21:00 UTC, spread paid, docs §8.156). The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each sent the moment the MACD line reaches 100% of the pane's edge during the bar, without waiting for the bar's close. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 15-minute bars, not on 1-hour bars. The 100% rule, sent during the bar, has not been measured yet. The measurement re-reads GMO's past bars; times the email's reads failed and the like are not in it (how often: not measured). Entered by the earlier 96% rule at the bar's close and held with a take profit of +10 pips and no stop (the owner's way of holding; the email states no take-profit price): 6,006 signals, of which 5,926 reached +10 pips. 80 had not reached it by 10 November 2026, 21:00 UTC; their unrealised result was -44,784.5 pips in all (a minus is a loss), the worst -1,913.4 pips, the longest held about 666 days (not followed after that). The mean was +2.41 pips a trade (those not reached counted at their unrealised result then). The largest loss on the way: median 11.9 pips, largest 2,975.8 pips. Time to +10 pips: median about 2 hours, longer than about 4 days one time in ten, longest about 545 days. The entry is at the bar's close, not a limit order, so no order went unfilled (every signal of this rule, but those on bars that closed in the weekend pause (below), is counted as entered, whether or not that pair's email is judged on this timeframe). With no stop, the share reaching +10 pips comes out high by construction. Entering the other way on the same signals (a BUY at the top, a SELL at the bottom) gave +3.19 pips a trade, and entering with no signal at the first minute of every 15-minute bar of the five pairs (bars that closed in the weekend pause left out; a BUY and a SELL) gave +3.32 pips (held the same way, +10 pips and no stop, but entered at the 15-minute bar's first minute, not at its close, so not the same entry). The difference from no signal (this rule less no signal) was -0.91 pips a trade: lower than entering with no signal. The same difference measured on ten made-up price walks with no trend ranged from -0.80 to +2.24 pips, and this one was below that range (on the side of doing worse than no signal). The difference from the other way was -0.78 pips, within the walks' range (-2.25 to +5.70 pips; a range chance alone gives, so it is not shown to do better or worse than the other way). Chance alone puts a gap outside ten walks' range about 2 times in 11, so being outside it is not a test either (the walks' prices are not GMO's). The mean a trade by pair: USD/JPY +2.67 pips (with no signal, +5.69 pips), EUR/JPY +1.29 pips (+3.41 pips), AUD/JPY -0.82 pips (-0.30 pips), EUR/USD +3.86 pips (+2.60 pips), AUD/USD +4.94 pips (+5.18 pips). Each pair's difference from no signal has not been shown to be larger than chance gives (chance alone puts a gap outside the range of ten made-up price walks with no trend about 2 times in 11). Pairs whose mean was below zero: AUD/JPY (-0.82 pips). Besides these, 3 signals fell on bars that closed in the weekend pause; the earlier rule, judged at the bar's close, judged those bars in no pair's email, so they are not in the numbers above.",
      "Measured (five pairs, 1-hour bars that closed from 1 January 2024, 00:00 UTC up to, not including, 10 November 2026, 21:00 UTC, spread paid, docs §8.156). The emails of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD are now judged on 1-hour bars, each sent the moment the MACD line reaches 100% of the pane's edge during the bar, without waiting for the bar's close. Every number in this paragraph, for every pair, was measured on the earlier 96% rule on 1-hour bars. The 100% rule, sent during the bar, has not been measured yet. The measurement re-reads GMO's past bars; times the email's reads failed and the like are not in it (how often: not measured). Entered by the earlier 96% rule at the bar's close and held with a take profit of +10 pips and no stop (the owner's way of holding; the email states no take-profit price): 1,490 signals, of which 1,468 reached +10 pips. 22 had not reached it by 10 November 2026, 21:00 UTC; their unrealised result was -9,820.9 pips in all (a minus is a loss), the worst -1,733.2 pips, the longest held about 617 days (not followed after that). The mean was +3.26 pips a trade (those not reached counted at their unrealised result then). The largest loss on the way: median 10.7 pips, largest 2,243.6 pips. Time to +10 pips: median about 2 hours, longer than about 3 days one time in ten, longest about 477 days. The entry is at the bar's close, not a limit order, so no order went unfilled (every signal of this rule, but those on bars that closed in the weekend pause (below), is counted as entered, whether or not that pair's email is judged on this timeframe). With no stop, the share reaching +10 pips comes out high by construction. Entering the other way on the same signals (a BUY at the top, a SELL at the bottom) gave -2.08 pips a trade, and entering with no signal at the first minute of every 1-hour bar of the five pairs (bars that closed in the weekend pause left out; a BUY and a SELL) gave +3.21 pips (held the same way, +10 pips and no stop, but entered at the 1-hour bar's first minute, not at its close, so not the same entry). The differences from no signal and from the other way were both within the range of the same differences measured on ten made-up price walks with no trend (a range chance alone gives, so it is not shown to do better than either; the walks' prices are not GMO's, and ten walks give a range, not a test). The mean a trade by pair: USD/JPY -0.26 pips (with no signal, +5.74 pips), EUR/JPY +4.30 pips (+3.28 pips), AUD/JPY +4.44 pips (-0.75 pips), EUR/USD +3.11 pips (+2.61 pips), AUD/USD +4.42 pips (+5.16 pips). Each pair's difference from no signal has not been shown to be larger than chance gives (chance alone puts a gap outside the range of ten made-up price walks with no trend about 2 times in 11). Pairs whose mean was below zero: USD/JPY (-0.26 pips). Besides these, 11 signals fell on bars that closed in the weekend pause; the earlier rule, judged at the bar's close, judged those bars in no pair's email, so they are not in the numbers above.",
      "Not measured on gold (its bars are Twelve Data's, with no separate bid and ask). The numbers above (on 15-minute and on 1-hour bars) are the five pairs' and do not apply to gold.",
      "It arrives apart from ULTRA's emails: with both on, two emails can come at the same time.",
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. This rule is Sextant's own, not a published indicator. 100%, sending the moment it is reached during the bar (not waiting for the close), the timeframe (1-hour bars for the five pairs and gold), the fade side and stating no take-profit or stop price are the app owner's choices. The MACD pane is the newest 120 bars of the 1-hour chart (120 × 1 hour = 120 hours), the same as the app's 1-hour chart's pane. An alert is not an instruction to trade. The alerts' results (whether one reached +10 pips included) are not recorded or shown.",
      "The time over the weekend when nothing is judged is drawn wide: nothing is judged from Friday 21:00 UTC (Saturday 6:00 Japan time) to Sunday 22:00 UTC (Monday 7:00 Japan time). The last bar before the weekend (on GMO's bars: on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD and AUD/USD the bar 20:00–21:00 UTC on Friday, the same in US summer and winter time. Gold's bars have not been counted) is judged while it forms (before 21:00 UTC on Friday), but there is no read after its close, so a move after the last read is not sent. The five pairs' first bar of the week (the 1-hour bar that opens at 22:00 UTC on Sunday) is judged while it forms too: the bar closed before it is Friday's last bar, so what it is judged against is made from the closed bars up to that one (at the read at 22:00 UTC on Sunday; when that read and the reads 3 and 5 minutes after all fail, by a read again at the checks 6, 16, 26, 36, 46 and 56 minutes after the hour, the times fixed to keep the reads from the database down). The bar after one whose reads after the close all failed, at any other time, is made ready the same way, by a read again at those times (all counted from the code; not yet seen in production).",
      "On gold, Twelve Data returns a bar that barely moves for the daily break (one hour) and for the hour before the market opens on Sunday (a bar that closes from 22:00 UTC on Sunday), and those bars are judged (a signal is sent if one fires). A bar during which Swissquote's prices are not recorded (the daily break and the like) is not judged while it forms; it is judged at a read after its close, on Twelve Data's bar. The bar after Friday's close and the bars of the hours before Sunday's open (those that close before 22:00 UTC on Sunday) are not judged, but they count in MACD and in the newest 120 bars. This is what the stored 1-hour bars of 16 August to 12 October 2026 (US summer time) show; winter-time bars (from 1 November) and the bars of holidays have not been looked at yet (there is no rule for holidays either). For a bar that closes at the start of the daily break (21:00 UTC, 6:00 Japan time, in US summer time), an email for a line that got there during the bar is sent then, but one sent at a read after its close arrives during the break; whether an order goes through during the break has not been checked.",
    ],
    // #291: the video's way's notes (its own chart: gold, 1 minute)
    sweepxNotes: [
      "Judged on gold's 1-minute chart only, whose bars are made of Swissquote's gold prices recorded by the server every 3 seconds or so (the chart's gold 1-minute bars; the minutes before the recording began are Twelve Data's). A bar's high and low are those of the prices recorded, so a wick's tip can be missed (by how much has not been measured).",
      "Judged and sent from 5 seconds after the bar closes (how many seconds it actually takes to arrive has not been checked yet). A bar closed more than 2 minutes ago is not sent.",
      "On the 1-minute chart several emails a day can arrive (how many a day has not been counted yet). If the mail service (Resend) is on its free plan, those past 100 a day or 3,000 a month, counted with the other alerts, show as failed.",
      "This rule's win rate and its profit or loss a trade have not been measured. The video does not show its author's EMA lengths or timeframe: EMA 20 and EMA 80 are the owner's choice, and the window it is judged on (600 closed bars), where the stop goes and the like are this app's. An alert is not an instruction to trade, and no record of the alerts' outcomes is kept.",
      "Nothing is recorded or judged while gold is shut (its daily hour, and the weekend, taken wide: Friday 21:00 to Sunday 22:00 UTC). The last bar before it shuts is judged from 5 seconds after it closes, as every bar is (before the daily hour and a summer weekend, that email arrives while gold cannot be traded until it reopens). In US winter time (early November to mid-March) gold trades on Fridays until 22:00 UTC, but its hour from 21:00 UTC is neither recorded nor judged.",
    ],
    // #385: AMD Po3's notes (Q-Trend's and ULTRA's charts; docs §8.128)
    amdpo3Notes: [
      "The same symbols and timeframes as Q-Trend and ULTRA. Judged on the live chart's own bars (on GMO Coin's symbols the 600 closed ones, but on the daily chart this year's and last year's only: some 280 in January, some 470 in October; on the others Twelve Data's, as kept: some 700 to 1,400) with the code the chart's \"AMD Po3\" is drawn with.",
      "Whether a range (an accumulation) forms depends on the bars before it. The chart computes over a longer history (up to some 1,500 bars), so its D and the email's could differ. On 80 random walks the D judged on 600 bars was the D computed over all of them all 1,527 times; on 450 bars 4 of 1,595 and on 300 bars 264 of 1,740 were on one side only or had other levels (not yet counted on real bars). On GMO Coin's daily chart they differ more early in the year, when it has fewer bars.",
      "Sent once the D bar has closed (on GMO Coin's symbols some ten seconds after; on the others up to about 30 minutes later). A bar closed too long ago (10 minutes on the 5-minute chart, 20 on the 15-minute, 30 on the longer ones) is not sent.",
      "The original's settings are its defaults (its higher-timeframe bias, killzone, liquidity and depth filters are not used). The original is tuned for the 15-minute chart; the other timeframes are judged too.",
      "The chart table's Target rate and Avg R count the bars that chart could read; they are not this email's win rate. This rule's win rate and its profit or loss a trade have not been measured, nor has holding without a stop. An alert is not an instruction to trade, and no record of the alerts' outcomes is kept.",
      "Nothing is judged while the market is shut (weekends and the like). Every symbol on the 5- and 15-minute charts can pass the mail service's (Resend's) free plan (100 a day, 3,000 a month); the rest show as failed.",
    ],
    // #387: the EMA 20 / 200 way's notes (docs §8.130)
    emarmNotes: [
      "Judged on the 15-minute chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold only (the owner's choice; the video's is GBP/JPY's 15-minute chart), on the same bars as the chart (the mid of GMO Coin's bid and ask for the five pairs, Twelve Data's bars for gold), on the 600 closed bars ending at the bar.",
      "A cross counts from the 401st of those 600 bars only, so a setup taking more than some 200 bars (about 50 hours on 15 minutes) from the cross to the entry is not mailed. Over the five pairs' last 52 weeks, judged on from a longer past there were 30 entries: 21 the same as on 600 bars, 1 on 600 bars only and 9 on the longer past only (7 of them more than 200 bars from their cross).",
      "Sent once the bar has closed (the five pairs judged on the reads 0, 1 and 3 minutes after the close; gold's Twelve Data reads come apart and can be later). A bar closed more than 20 minutes ago is not sent. On the five pairs, a bar none of the three reads could judge is not sent later (by the next bar the 600 bars it is judged on have moved on by one). How many seconds it actually takes has not been checked.",
      "Measured (the five pairs' 15-minute bars, 2025-10-26 to 2026-10-29, GMO's mid, spread not paid): 22 entries. With the stop and target 1, 11 won and 11 lost (50.0%), +18.2 pips a win and −16.7 pips a loss on average, +0.7 pips a trade. Held with no stop until target 1, 20 of the 22 reached it (+21.4 pips on average; 35 bars to it in the middle, 1,894 at most) and 2 have not yet (open at −786.1 and −607.2 pips, held 18,594 and 11,741 bars); counting those at the last close, −964.7 pips in all, −43.9 pips a trade. The price went against the entry 7.7 pips in the middle and 861.2 pips at most. Too few to confirm the video's 60%. Gold is not measured.",
      "The video draws its lines by hand, so the swings (3 bars on each side), the 2 bars not counted, where the stop goes and how target 2 is taken are this app's. An alert is not an order. Whether a signal won or lost is not recorded.",
      "Nothing is judged while the market is closed (weekends and the like).",
    ],
    // #395: a sharp rise or fall's notes (docs §8.138)
    spikeNotes: [
      "Read on the 1-hour chart of USD/JPY, EUR/JPY, AUD/JPY, EUR/USD, AUD/USD and gold only (the owner's choice). The five pairs are the mid of GMO Coin's bid and ask, rounded as the chart is. Gold's usual range is from Twelve Data's 1-hour bars and the hour's prices from Swissquote's, recorded every minute (the chart's forming gold bar starts from the first price that screen received, so until it closes its mark may differ from the email however large the move — none, another multiple, or one the email does not have; its closed bars are Twelve Data's, so near the line they too may differ).",
      "Read every minute: the forming 1-hour bar is read each minute, and once its high (low) has gone 3 times the usual range from its open, the email goes in that minute. A move reached just before the close is mailed within 10 minutes of the close. How many seconds the emails actually take has not been checked.",
      "It is seen while the bar forms, so the price may come back before the close; a bar that got there once is a sharp rise (fall) even so.",
      "How often (the five pairs' 1-hour bars in the database, 2026-07-19 to 2026-11-04, some 15.4 weeks): 36 rises and 116 falls, about 10 a week in all; gold (Twelve Data's 1-hour bars, 2026-09-14 to 2026-11-05, some 7.4 weeks) 2 and 6. What the price did after them (went on or came back, any win rate) has not been measured.",
      "An alert is not an order. Nothing is judged while the market is closed (weekends and the like), nor gold's first hour each day (08:00 JST, 07:00 in summer): the minute prices are recorded from some 5 minutes after it reopens, so that hour's open is not known.",
    ],
    // #391: the MACD email on shares' notes (docs §8.134; v42, research/allstocks-prod-spec.md 6.4: [0] any share
    // Yahoo's search finds, at most 50 for all users together; signal-alerts v53, the owner, 2026-12-11:
    // 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first: every share on its 1-hour chart, its follow still the
    // '15min' column's tick: [0], [1], [2], [3] and [5] rewritten for it, v40's words for the 1-hour chart where they
    // hold, [0] saying when and the charts before, [3] the mail's item 10, [5] v47's 13:00 for every New York share;
    // the others as they were; signal-alerts v55, the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に
    // 届いた時点でメールちょうだい。…すべてそれに変えて。」, not measured first: the email sent during the 1-hour bar the moment
    // the line is seen at the edge (stocks.ts stockTouchDue, stockTouchOf: read every minute of the session and 30
    // minutes after each segment (20 as first built), the newest closed bar caught up while fresh), from the bars of 21 December 2026, local
    // date (FADE_TOUCH_FROM_MS): [0] a sentence added (from when), [1] the rule (the high or low so far, both sides no
    // mail, the re-arm, the price when seen), [2] the reads, [3] the owner's choices and the session's last bar, [5] the
    // 13:00 days read as the code does; the others as they were; before v55's release, the tail after each segment 30
    // minutes, not 20, STOCK_TOUCH_TAIL_MS, so that Tokyo's 11:00 and 15:00 bars, some 15.5 minutes late on Yahoo, get
    // some 15 minutes of reads after their close: [2] and [5] say 30, and [2]'s counted reads a weekday are at most
    // some 390 a Japanese stock and 420 a US stock)
    stockmacdNotes: [
      "Judged on the 1-hour chart of US and Japanese stocks that Yahoo's search finds (what Yahoo lists as equities on US exchanges and the Tokyo Stock Exchange); every stock is judged on its 1-hour chart (the owner's choice, 2026-12-11). The tick in the table's \"15m\" column chooses whether a stock is alerted; its emails are judged on 1-hour bars, whatever the stock. Find one with \"Find a stock to alert\" above and add it. Up to 50 stocks can be alerted for all users together (a stock counts once, however many people tick it). The 22 stocks in the table from the start (8 US, 14 Japanese) are the ones the earlier rule was measured on. The present rule is not measured on stocks. Every stock is judged on 1-hour bars from 11 December 2026 UTC (before that each stock was on a chart of its own: 5-minute, 15-minute, 30-minute or 1-hour bars); the 100% rule on 1-hour bars has not been measured either. On Japanese and US stocks alike, from the bars of the sessions of 21 December 2026 (local date), the email is sent the moment the blue line is seen at 100% of the pane's edge during the bar, without waiting for the bar to close (bars before those were judged at their close; this has not been measured).",
      "The rule is the same as the currency pairs' MACD fade; a stock is looked at during each 1-hour bar (every stock alike). The MACD(12, 26, 9) blue line, computed on the 599 closed bars before the bar and the bar itself (at its high or low so far), reaches 100% of the top of the newest 120 bars' pane and was below 100% at the close of the bar before: a SELL; reaches 100% of its bottom and was below 100% at the close of the bar before: a BUY (the fade side; a SELL on a stock is a short sale, and the email says so). Whether it has got there is judged on the blue line with the bar's high so far (for the bottom, its low so far) taken as the bar's close. When the bar's high and low so far reach both the top and the bottom at once, nothing is sent; if one side was reached and sent first, nothing more is sent when the other is reached later (the first email stands). One email a bar, with Yahoo's price when it was seen (the bar's close so far) as the price in. When the line gets there between two reads and the bar then closes, it is sent at a read after the close, going by the closed bar's high and low, with the bar's close as the price in. No email on a bar whose bar before closed at 100% or more; when the bar before closed below 100%, the next email comes when the line reaches 100% again in that bar. A later signal on the same stock and side is sent too, whatever came before it. The price when it arrives may differ from the price in the email (the difference has not been measured). When the bar closes, the blue line may no longer be at the edge (how often has not been measured).",
      "The bars and the price are Yahoo Finance's public data, the same as the app's stock chart (not an official feed; it may stop). The 1-hour bars are read from Yahoo a year back; a stock with fewer than 600 closed bars (seven a day, some 86 trading days; a stock listed lately, say) is not judged until it has them (counted from the code; which stocks fall short has not been looked at). Yahoo is read every minute through the session (Japanese stocks 9:00–11:30 and 12:30–15:30 Tokyo time, US stocks 9:30–16:00 New York time) and for 30 minutes after each part of it ends, and the bar forming is looked at (a stock at most once in 50 seconds; with many stocks, a read can fall to the next minute). US bars close at 10:30, 11:30, 12:30, 13:30, 14:30, 15:30 and 16:00 New York time (the 15:30 bar ending at 16:00), Japanese ones at 10:00, 11:00, 11:30, 13:00, 14:00, 15:00 and 15:30 Tokyo time (the 11:00 bar ends at the lunch break, 11:30, the bar stamped 12:00 runs from 12:30 to 13:00, and the 15:00 bar ends at the closing auction, 15:30). A bar is looked at as forming while Yahoo's last trade is inside it. When the line gets there between two reads and the bar then closes, it is sent at a read after the close; a bar that closed more than 45 minutes ago is not sent at a read after the close. Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so Japanese stocks' emails are sent some 15 minutes after the price moved (not yet seen with the app as it is now); US stocks' were sent a few seconds after the close when they were judged on 1-hour bars before (the two on 2026-11-05; not yet seen with the app as it is now). How long they take to reach the inbox has not been checked. As stocks are read every minute, Yahoo is read more often than before (on a weekday, at most about 390 times for a Japanese stock and about 420 for a US stock; counted from the code; how long the reads take has not been measured).",
      "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop. This rule is Sextant's own, not a published indicator. 100%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (2026-12-17; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging every stock on 1-hour bars is the app owner's choice too (2026-12-11; not measured). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane. When a session's last bar is sent at a read after its close, its price may not be tradable until the next session opens (not measured). As Yahoo's Tokyo prices come about 15 minutes late, an email for a move in about the last 15 minutes of a Tokyo session arrives after the session has ended.",
      "Not measured on stocks. The numbers measured on the five pairs do not apply to stocks. With no stop, some trades can stay open at an unrealised loss. While nobody has a stock ticked it is not watched.",
      "Not judged at weekends or on a day with no bars (a holiday). On a US half day that ends at 13:00, the last 1-hour bar runs from 12:30 to 13:00. On the early closes the exchange (NYSE) has announced (24 December 2026, 26 November 2027 and 24 November 2028), every US stock is read each minute through the session to 13:00, 13:00 is taken as the last bar's close, and the reads after the close go on for 30 minutes after it. On any other day that ends at 13:00, the stock is read as on any day, to 16:00 (and 30 minutes after); whether that day's last bar (12:30–13:00) is judged at a read after its close has not been checked (both counted from the code; not yet seen on a real half day).",
      "Not an order. No record of the signals' wins and losses is kept.",
    ],
    // v42 (research/allstocks-prod-spec.md 3.3, 6.3, 6.4): the stock MACD tab's search, its count of the shares followed
    // (all users together) against the cap, its refusals, the table's header and "all" row, and a followed share's notes
    stockmacdSearchLabel: "Find a stock to alert",
    stockmacdNoHits:
      "Nothing found. Yahoo's search finds a ticker (AAPL), a four-digit Tokyo code (7203) or an English name (sony); Japanese names are looked for among the 22 stocks in the table from the start only.",
    stockmacdHeader: "Stock",
    stockmacdAllRow: "All stocks in the table",
    stockmacdCount: (n: number, cap: number) => `Stocks alerted (all users together): ${n} of ${cap}`,
    stockmacdCountUnread: "Could not read how many stocks are alerted (all users together) just now.",
    stockmacdFull: (cap: number) => `All users together have reached ${cap} stocks. A stock nobody alerts yet cannot be added.`,
    stockmacdCapRefused: (cap: number) => `Not added: it would take all users together past ${cap} stocks.`,
    stockmacdNotFound: "Yahoo's search did not confirm this stock. Only what Yahoo lists as equities on US exchanges and the Tokyo Stock Exchange can be added.",
    stockmacdCheckFailed: "Could not check this stock (Yahoo did not answer). Please try again in a moment.",
    // (day: the date, in Japan time, of the newest bar the app read, YYYY-MM-DD)
    stockmacdStale: (day: string) => `The newest bar the app could read from Yahoo is from ${day} (Japan time)`,
    // signal-alerts v43: by the share's own chart (iv: its chart, "15min" or "1h"; 4063.T's is "1h"; v53: every
    // share's "1h")
    stockmacdShortBars: (n: number, iv = "15min") => `${n} ${STOCK_CHART_WORD_EN[iv] ?? iv} bars could be read from Yahoo; not judged until there are 600`,
    // signal-alerts v43: beside a share whose emails are judged on another chart than the column's (4063.T: 1-hour bars;
    // its tick in the column is the follow; v53: every share, on 1-hour bars)
    stockmacdChartNote: (iv: string) => `Emails judged on ${STOCK_CHART_WORD_EN[iv] ?? iv} bars`,
    allPairs: "All symbols",
    indicatorHourOnly: "Symbols GMO Coin does not carry are on the 1-hour, 4-hour and daily charts only (gold on the 15-minute too)",
    // v41 per pair (research/macdfade15min-prod-spec.md section 5): the title of the MACD fade's "—" cell (v43:
    // unchanged; the five pairs' "—" under 1h, gold's under 5m; v51: every pair and gold on 1h, the only column, so no
    // "—" is drawn (kept); v52: gold on 15m and 1h, the five pairs' "—" under 15m again, and "the one" dropped (gold has
    // two timeframes); v53: every pair and gold on 1h again (gold's 15m cancelled), the only column, so no "—" is
    // drawn, and "the one" again (kept); v54: gold on 30m only, the five pairs on 1h only, so the "—" is drawn again
    // (gold's under 1h, the five pairs' under 30m), each pair on one timeframe ("the one" kept); v55: every pair and
    // gold on 1h again (gold's 30m cancelled), the only column, so no "—" is drawn (kept)
    macdxOtherChart: "Not judged on this timeframe for this pair (each pair is judged on the one timeframe the owner chose only)",
    indicatorNotes: [
      "Judged on the live chart's own bars with its own code. On GMO Coin's symbols an email is sent some ten seconds after the bar closes (a few minutes later where the first read failed); the symbols GMO Coin does not carry can take up to about 30 minutes (Twelve Data is read a few at a time).",
      "The 7 symbols GMO Coin does not carry (6 pairs such as USD/CAD and HKD/JPY, and gold) are read from Twelve Data's free allowance (800 reads a day, shared with the chart), so on the 1-hour, 4-hour and daily charts only. Gold can be had on the 15-minute chart too (read once or twice every 15 minutes).",
      "Every symbol on the 5- and 15-minute charts can mean hundreds of emails a day. The mail service's (Resend's) free plan sends 100 a day and 3,000 a month; the rest show as failed.",
      "What these levels did on past bars (GMO's FX pairs and gold) is in the emails and the chart's notes (the Twelve Data symbols other than gold were not measured). An alert is not an instruction to trade, and no record of the alerts' outcomes is kept.",
      "Nothing is judged while the market is shut (weekends and the like).",
    ],
    notes: [
      "On 15-minute charts the spread alone costs about 14% of the stop every trade; 4-hour (about 6%) and daily charts cost less.",
      "On 15-minute and 1-hour charts, signals from bars closing 17:00–23:59 UTC are not emailed: past charts lost most in those hours (they stay in the log).",
      "The daily chart was not part of the test on past charts.",
      "Prices are GMO Coin's public rates (bid/ask).",
      "On past charts this rule has not reached the win rate needed to break even (40%). An alert is not an instruction to trade.",
    ],
    test: "Send a test email",
    testSent: "Test email sent",
    testNotConfigured: "Email sending is not set up yet, so no test email was sent",
    testFailed: "Could not send the test email",
    testCooldown: "One test email every 5 minutes",
    recentTitle: "Recent alerts",
    none: "No alerts yet",
    testRow: "Test email",
    status: {
      pending: "Sending",
      sent: "Sent",
      failed: "Failed",
      not_configured: "Not sent (email not set up)",
      skipped: "Not emailed",
    } as Record<string, string>,
    skipReasons: { costly_hours: "Not emailed (costly hours)" } as Record<string, string>,
    sides: { BUY: "Buy", SELL: "Sell" } as Record<string, string>,
    // #395: a sharp rise's or fall's row (not a side to trade)
    spikeUp: "Sharp rise",
    spikeDown: "Sharp fall",
    // #397: the MACD ride's second email and its notice, in the recent list (docs §8.150)
    // v10: the level is the row's own (v9 96%, v10 95%), read from its id
    rideOut: {
      BUY: (pct: number) => `Reached ${pct}% (the BUY side)`,
      SELL: (pct: number) => `Reached ${pct}% (the SELL side)`,
    } as Record<string, (pct: number) => string>,
    rideAt: (pct: number) => `Notice (already at ${pct}%)`,
    ridePrices: (first: string, seen: string) => `first email's price ${first} / price when seen ${seen}`,
    plan: (entry: string, stop: string, target: string) => `Entry ${entry} / Stop ${stop} / Target ${target}`,
    // the MACD fade's row (closes at 96%: v40 on 1-hour bars, research/macdfade1h-prod-spec.md section 5; v41 on each
    // pair's own chart, USD/JPY and AUD/USD on 15-minute bars, EUR/JPY, AUD/JPY, EUR/USD and gold on 1-hour bars, the
    // shares on 15-minute bars, research/macdfade15min-prod-spec.md section 5; v43: the five pairs on 5-minute bars,
    // gold on 1-hour bars): its tag, and the price in
    // only (no take-profit or stop price is written). ruleTag's " (MACD ride)" and " (Stock MACD)" stay for v9's rows
    ruleTagFade: { macdx: " (MACD fade)", stockmacd: " (Stock MACD fade)" } as Record<string, string>,
    fadePlan: (entry: string) => `In ${entry} / no take profit, no stop`,
    // #108: the live record of what each signal did afterwards
    record: {
      title: "How the alerts did (recorded from the prices that followed)",
      titleFor: (rule: string) => `How the ${rule} alerts did (recorded from the prices that followed)`,
      rNoteGainz: "R is the result in units of the stop distance: for GA style, +2R is a win of twice the stop, −1R a loss of the stop.",
      mine: "Alerts sent to you",
      all: "Every signal on the 6 pairs (in the hours alerts are sent)",
      none: "No signal has settled yet",
      line: (n: number, w: number, l: number, e: number) => `${n}: ${w} won, ${l} lost, ${e} expired`,
      stats: (win: string, mean: string) => `Win rate ${win} / average ${mean} a trade`,
      ci: (half: string) => ` (±${half})`,
      open: (n: number) => `${n} still open`,
      backtest: (period: string, win: string, mean: string, be: string) =>
        `What past charts suggested (${period}): win rate ${win}, average ${mean}. Breaking even takes ${be}.`,
      rNote: "R is the result in units of the stop distance: +1.5R is a win of 1.5 times the stop, −1R a loss of the stop.",
      small: "Below 30 signals chance dominates: read nothing into the numbers yet, good or bad.",
      method:
        "Each signal is entered at its bar's close (the ask for a buy, the bid for a sell) and settled by whichever of the emailed stop and target is reached first. After 48 bars it is closed at the market; a bar that reaches both counts as a loss.",
    },
    outcome: {
      win: "Won",
      loss: "Lost",
      ambiguous: "Lost (both in one bar)",
      expired: "Expired",
      no_data: "No data",
    } as Record<string, string>,
    pendingResult: "Open",
  },

  legal: {
    japaneseAuthoritative:
      "This page is a Japanese legal document and is provided in Japanese only. The Japanese text is the authoritative version.",
  },
};
