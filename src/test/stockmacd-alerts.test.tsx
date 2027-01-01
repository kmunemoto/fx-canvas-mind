// #391 (docs §8.134): the MACD email on shares (signal-alerts v35: then the 22 shares' hourly bars) from Yahoo, each
// session's bar closes (Tokyo's lunch break and closing auction, New York's 16:00, daylight saving), when a bar is in,
// the run's steps — and its tab in the settings.
// v42 (research/allstocks-prod-spec.md section 9): any share Yahoo's search finds, at most 50 for all users together —
// the chart guard by the symbol's shape, `set` and `set_many` through the locked call (the cap; Yahoo's search for a
// share nobody follows yet), the status call's stockmacd block, the names in the mail, and the run's paged read, its
// order, its reads' timeout and the one read and one write of signal_alert_stocks; over the fake world below, which
// gains the two functions of the migration (their SQL's logic), signal_alert_stocks, Yahoo's search and the paging.
// #397 (docs §8.150): from v39 to v40 that email was the ride of the pairs' MACD email (its tests went with it).
// v40 (docs §8.155; research/macdfade1h-prod-spec.md): the email is the fade, judged at the share's 1-hour closes.
// v41 (research/macdfade15min-prod-spec.md sections 2.4, 3.3, 3.4, 3.6, 3.7, 4.1, 4.2, 4.4 and 7.1): the same fade on
// the shares' 15-minute bars, the owner's 「メールの判断15分に変更して」 (2026-11-19). Here: the closes every 15 minutes
// of each session (CLOSES, stockCloseDue, stockBarEnd, stockBarBreak: New York's 15:45 bar the session's last, Tokyo's
// 11:15 bar before the lunch break and its 15:15 bar the last), the rule id, what a read of a share's bars gives
// (stockFadeClose: fresh for 45 minutes, the entry at the newest closed bar's close), the signal and its row, the
// share's mail word for word (a US BUY, a US SELL — a short sale — at a session's last bar, Tokyo shares', ja and en),
// the closing-price condition of spec 3.3 item 6, and the "stocks" run of the REAL
// supabase/functions/signal-alerts/index.ts replayed over fake tables (Yahoo's `15m` answers, Supabase's REST, the auth
// lookup and Resend faked, the clock and the sleeps too: nothing waits and nothing reaches the network), each import of
// the module one fresh instance, with the run's time budget (spec 3.3 item 10). Yahoo's real 15-minute answer (the
// yahoo-probe15 run 44535921376, 2026-11-19) is not in the repository: the answers here are made, shaped as that run's
// rows were reported (New York 9:30 … 15:45 and a 16:00 point of volume 0; Tokyo 9:00 … 11:15, an 11:30 row of one price
// with volume, null rows 11:45 … 12:15, 12:30 … 15:15). The rule itself (fadeCloseEntryAt) is checked in
// src/test/macd-fade.test.ts and against the study by research/macdfade-prod-check.ts; the pairs' and gold's fade in
// src/test/macd-fade-alerts.test.ts.
// v53 (the owner, 2026-12-11: 「金の15分足取り消して、あとすべての判断1時間足にして。」, not measured first, as CLAUDE.md
// says for a change of the emails' timeframe): every share judged on its 1-hour bars (stocks.ts stockmacdChartOf:
// STOCKMACD_DEFAULT_CHART "1h", STOCKMACD_CHART_OF empty; v41 to v52: the 15-minute bars, from v43 twelve shares on
// charts of their own). The scenarios that stood on the 15-minute bars of a US share (AAPL) and a Tokyo share (9432.T)
// stand on their 1-hour bars now: the same closes by index, on the 1-hour grid (New York 9:30 … 14:30 and the 15:30 bar
// ending at the close; Tokyo 9:00, 10:00, 11:00 ending at the lunch break, the bar stamped 12:00, 13:00, 14:00, 15:00
// ending at the closing auction), read as `60m` over `1y` at the 1-hour closes (CLOSES_1H), the row '1h' and the '1h'
// id, the mail the 1-hour one with v53's item 10 (every share on 1-hour bars, the owner's choice of 2026-12-11, not
// measured). A signal on the 5-, 15- or 30-minute chart is refused; the bars of those charts are kept (their ends with
// the chart named, stockBarEnd's `chart`) for the code kept for a share given a chart of its own again. The follows stay
// every share's '15min' row. Nothing of v53 is measured.
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach, afterEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { render as rtlRender, screen, fireEvent, waitFor, act, cleanup, type RenderResult } from "@testing-library/react";
import type { ReactElement } from "react";
import { LocaleProvider } from "@/lib/i18n";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), warning: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/supabase", () => ({ supabase: {} }));

import { toast } from "sonner";
import SignalAlertSettings from "../components/SignalAlertSettings";
import StockPicker from "../components/StockPicker";
import { AlertRequestError, normalizeAlertSettings, type AlertSettings } from "../lib/signalAlerts";
import type { StockHit } from "../lib/stocks";
import {
  CLOSES,
  CLOSES_1H,
  CLOSES_5M,
  CLOSES_30M,
  STOCK_POLL_MS,
  STOCK_RUN_BUDGET_MS,
  STOCKMACD_CHART_OF,
  STOCKMACD_CHART_CHOSEN,
  STOCKMACD_DEFAULT_CHART,
  STOCKMACD_DEFAULT_CHOSEN,
  STOCKMACD_NOTES_REDONE_ON,
  STOCKMACD_FADE_VERSION_OF,
  STOCKMACD_INTERVALS,
  STOCKMACD_PAIRS,
  STOCK_FRESH_MS,
  STOCKMACD_CAP,
  type StockBar,
  isListedStock,
  isStockmacdChart,
  isStockmacdJudged,
  localOf,
  renderStockMail,
  stockBarBreak,
  stockBarEnd,
  stockBarFresh,
  stockBarsOf,
  stockCloseDue,
  US_EARLY_CLOSES,
  usEarlyCloseOn,
  stockFadeClose,
  stockNameClean,
  stockNameOf,
  stockNoteDue,
  stockSweepOf,
  stockBarOpenOf,
  stockTouchAt,
  stockTouchDue,
  stockTouchOf,
  STOCK_TOUCH_TAIL_MS,
  stockmacdChartOf,
  stockmacdRuleId,
} from "../../supabase/functions/signal-alerts/stocks";
import { FADE_TOUCH_FROM_MS, touchEntryAt } from "../../supabase/functions/_shared/macd-fade-touch";
import {
  INDICATOR_INTERVALS,
  INDICATOR_PAIRS,
  INDICATOR_RULES,
  fadeSignal,
  indicatorRuleId,
  isIndicatorChartFor,
  isIndicatorRule,
  renderIndicatorMail,
  rideSignalTag,
  signalRow,
  signalRuleId,
  type IndicatorSignal,
} from "../../supabase/functions/signal-alerts/indicators";
import { renderTestMail } from "../../supabase/functions/signal-alerts/logic";
import { FADE_SHARE, fadeCloseEntryAt, fadeRuleId, type FadeEntry } from "../../supabase/functions/_shared/macd-fade";
import { JP_STOCKS, US_STOCKS } from "../lib/stocks";
import { ja as JA } from "../lib/i18n/ja";
import { en as EN } from "../lib/i18n/en";

const render = (ui: ReactElement): RenderResult => rtlRender(<LocaleProvider initial="ja">{ui}</LocaleProvider>);
const MIN = 60_000;
const H = 60 * MIN;
// v41: a bar's length, the 15-minute chart's. v53: the scenarios' shares on their 1-hour bars, an hour a bar (but the
// half bars, stockBarEnd); STEP15 the 15-minute chart's, for the code kept for it
const STEP = H;
const STEP15 = 15 * MIN;
const at = (iso: string) => Date.parse(iso);

// the app's regexes: RIDE_ID as src/lib/signalAlerts.ts has it (v9's rows), FADE_ID as research/macdfade1h-prod-spec.md
// section 5 writes it (unchanged in research/macdfade15min-prod-spec.md section 5; src/test/macd-fade.test.ts holds both
// against their files)
const RIDE_ID = /^(?:macdx|stockmacd)_.*_(?:touch|ride)(\d+)to(\d+)of120_(in|at|out)_/;
const FADE_ID = /^(?:macdx|stockmacd)_.*_fade(\d+)(?:tp[0-9a-z]+)?of120_in_/;
// v43: the fade's ids, one a chart (stocks.ts stockmacdRuleId): v41's on the 15-minute chart (every share but 4063.T),
// v43's on the 1-hour chart (4063.T); pinned in the first test below
const V5_ID = "stockmacd_12_26_9_w600_15min_fade96of120_in_v5";
const V6_ID = "stockmacd_12_26_9_w600_1h_fade96of120_in_v6";
// v44: 7267.T's, on the 5-minute chart
const V7_ID = "stockmacd_12_26_9_w600_5min_fade96of120_in_v7";
// v45: the 30-minute chart (8306.T, 7203.T, MSFT)
const V8_ID = "stockmacd_12_26_9_w600_30min_fade96of120_in_v8";
// v49 (the owner, 2026-12-06: 「メールの判断をやっぱり 96% から 100% に到達したらに変更して」): the ids in force, the
// 100% tag and one version, 9, on every chart. The four 96% ids above are written no more (kept for the rows up to v48)
const S15_ID = "stockmacd_12_26_9_w600_15min_fade100of120_in_v9";
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべてそれに
// 変えて。」, not measured first): the touch rule's id on the 1-hour chart every share is judged on, v10, which no
// 'stockmacd' id held before (_shared/macd-fade-touch.ts: mailed the moment the line reaches 100% during the bar).
// S1H_V9_ID, the close rule's (v49 to v54), is written no more, kept for the rows written under it; the other charts'
// ids stay v9, no chart's
const S1H_ID = "stockmacd_12_26_9_w600_1h_fade100of120_in_v10";
const S1H_V9_ID = "stockmacd_12_26_9_w600_1h_fade100of120_in_v9";
const S5_ID = "stockmacd_12_26_9_w600_5min_fade100of120_in_v9";
const S30_ID = "stockmacd_12_26_9_w600_30min_fade100of120_in_v9";
// v45 (the owner, 2026-11-29): the eleven shares on a chart of their own
const V45_MAP = { "4063.T": "1h", "6861.T": "1h", "7203.T": "30min", "7267.T": "5min", "7974.T": "1h", "8035.T": "1h", "8058.T": "5min", "8306.T": "30min", "9983.T": "5min", META: "1h", MSFT: "30min", TSLA: "1h" };

describe("#391 when a share's bar closes (signal-alerts/stocks.ts; v41: its 15-minute bars)", () => {
  it("is the chart's list of shares, on the 15-minute chart, under its own id: the fade's one, built from its constants", () => {
    expect([...STOCKMACD_PAIRS]).toEqual([...US_STOCKS, ...JP_STOCKS].map((s) => s.symbol));
    expect([...STOCKMACD_INTERVALS]).toEqual(["15min"]);
    // v41 (research/macdfade15min-prod-spec.md 3.7): the fade's one id, every part from a constant, v5 (v40 writes v4).
    // It starts as the app reads the rule back from it, the app reads it as a fade at 96% (FADE_ID), not as v9's ride
    // (RIDE_ID), and it is none of the earlier ids. v43: one id a chart, v5 on the 15-minute chart as before, v6 on the
    // 1-hour chart (4063.T's; v40's v4 on '1h' not used again). v44: v7 on the 5-minute chart (7267.T's)
    // v49: the 100% tag and v9 on every chart (the 96% ids, v5 to v8 above, written no more). v55: v10 on '1h', the
    // touch rule's (S1H_V9_ID, v49 to v54's, written no more)
    expect(STOCKMACD_FADE_VERSION_OF).toEqual({ "5min": 9, "15min": 9, "30min": 9, "1h": 10 });
    expect(stockmacdRuleId("30min")).toBe(S30_ID);
    expect(stockmacdRuleId("15min")).toBe(S15_ID);
    expect(stockmacdRuleId("1h")).toBe(S1H_ID);
    expect(stockmacdRuleId("5min")).toBe(S5_ID);
    for (const [iv, id] of [["30min", S30_ID], ["15min", S15_ID], ["1h", S1H_V9_ID], ["5min", S5_ID]] as const) expect(id).toBe(fadeRuleId("stockmacd", iv, 9));
    expect(S1H_ID).toBe(fadeRuleId("stockmacd", "1h", 10));
    expect(S1H_ID).not.toBe(S1H_V9_ID);
    expect(FADE_ID.exec(S1H_V9_ID)?.[1]).toBe("100");
    expect(S15_ID).toBe(fadeRuleId("stockmacd", STOCKMACD_INTERVALS[0], STOCKMACD_FADE_VERSION_OF["15min"]));
    for (const id of [S15_ID, S1H_ID, S5_ID, S30_ID]) {
      expect(id.startsWith("stockmacd")).toBe(true);
      expect(FADE_ID.exec(id)?.[1]).toBe("100");
      expect(RIDE_ID.test(id)).toBe(false);
    }
    // the 96% ids written up to v48: read back as 96
    for (const id of [V5_ID, V6_ID, V7_ID, V8_ID]) {
      expect(FADE_ID.exec(id)?.[1]).toBe("96");
      expect(RIDE_ID.test(id)).toBe(false);
    }
    expect(new Set([S15_ID, S1H_ID, S5_ID, S30_ID]).size).toBe(4);
    // a chart with no version has no id
    for (const no of ["1min", "2min", "4h", "1day", "", "toString"]) expect(() => stockmacdRuleId(no), no).toThrow(/no version/);
    for (const old of [
      "stockmacd_12_26_9_w600_1h_z95of120_v1",
      "stockmacd_12_26_9_w600_1h_ride90to96of120_in_v2",
      "stockmacd_12_26_9_w600_1h_ride90to96of120_at_v2",
      "stockmacd_12_26_9_w600_1h_ride90to96of120_out_v2",
      "stockmacd_12_26_9_w600_1h_ride90to95of120_in_v3",
      "stockmacd_12_26_9_w600_15min_fade96of120_in_v4",
      // v40's, written from 2026-11-18
      "stockmacd_12_26_9_w600_1h_fade96of120_in_v4",
      V5_ID,
      V6_ID,
      V7_ID,
      V8_ID,
    ]) {
      for (const id of [S15_ID, S1H_ID, S5_ID, S30_ID]) expect(id).not.toBe(old);
    }
    expect(INDICATOR_RULES).toContain("stockmacd");
    expect(isIndicatorRule("stockmacd")).toBe(true);
    // v43: indicatorRuleId has no 'stockmacd' answer (one id a chart); a share's row is written under its signal's
    // chart's id (signalRuleId, signalRow below)
    expect(() => indicatorRuleId("stockmacd")).toThrow(/one id per chart/);
    expect(signalRuleId({ rule: "stockmacd", interval: "15min" })).toBe(S15_ID);
    expect(signalRuleId({ rule: "stockmacd", interval: "1h" })).toBe(S1H_ID);
    expect(() => signalRuleId({ rule: "stockmacd", interval: "4h" })).toThrow(/no version/);
    expect(isIndicatorChartFor("stockmacd", "AAPL", "15min")).toBe(true);
    expect(isIndicatorChartFor("stockmacd", "9432.T", "15min")).toBe(true);
    // v42 (research/allstocks-prod-spec.md 4.1): any share of the symbol's shape, not only the 22; not one of another
    // shape (lowercase, no ".T", a trailing space)
    expect(isIndicatorChartFor("stockmacd", "IBM", "15min")).toBe(true);
    for (const no of ["ibm", "7203", "IBM "]) expect(isIndicatorChartFor("stockmacd", no, "15min"), no).toBe(false);
    // the 1-hour chart is not offered any more (a '1h' row gets a '15min' twin by hand, spec 3.6)
    expect(isIndicatorChartFor("stockmacd", "AAPL", "1h")).toBe(false);
    expect(isIndicatorChartFor("stockmacd", "9432.T", "1h")).toBe(false);
    expect(isIndicatorChartFor("stockmacd", "USD/JPY", "15min")).toBe(false);
    // the FX rules do not take a share
    expect(isIndicatorChartFor("macdx", "AAPL", "15min")).toBe(false);
    expect(isIndicatorChartFor("ultra", "AAPL", "15min")).toBe(false);
  });

  it("closes every 15 minutes of the regular session (spec 3.3 item 3): New York 9:45 to 16:00 (26), Tokyo 9:15 to 11:30 and 12:45 to 15:30 (22)", () => {
    const hm = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
    expect(CLOSES.us.map(hm)).toEqual([
      "9:45", "10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30", "11:45", "12:00", "12:15", "12:30", "12:45",
      "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45", "15:00", "15:15", "15:30", "15:45", "16:00",
    ]);
    expect(CLOSES.jp.map(hm)).toEqual([
      "9:15", "9:30", "9:45", "10:00", "10:15", "10:30", "10:45", "11:00", "11:15", "11:30",
      "12:45", "13:00", "13:15", "13:30", "13:45", "14:00", "14:15", "14:30", "14:45", "15:00", "15:15", "15:30",
    ]);
    expect([CLOSES.us.length, CLOSES.jp.length]).toEqual([26, 22]);
    // unchanged (spec 3.3 item 9): read in the half hour after a close, mailed up to 45 minutes after it
    expect(STOCK_POLL_MS).toBe(30 * MIN);
    expect(STOCK_FRESH_MS).toBe(45 * MIN);
    expect(STOCK_RUN_BUDGET_MS).toBe(30_000);
  });

  it("is due in the half hour after a close, New York's with daylight saving, Tokyo's with the lunch break (v53: every share at its 1-hour closes, CLOSES_1H; v41 to v52: AAPL and 9432.T at their 15-minute closes)", () => {
    // Friday 2026-10-30 (New York on daylight time, UTC−4): 10:30 local = 14:30 UTC, the first close (v41 to v52: 9:45)
    expect(stockCloseDue("AAPL", at("2026-10-30T13:45:20Z"))).toBeNull();
    expect(stockCloseDue("AAPL", at("2026-10-30T14:30:20Z"))).toBe(at("2026-10-30T14:30:00Z"));
    expect(stockCloseDue("AAPL", at("2026-10-30T14:59:00Z"))).toBe(at("2026-10-30T14:30:00Z"));
    // 11:01 local: past the 10:30 close's half hour, before 11:30: nothing due
    expect(stockCloseDue("AAPL", at("2026-10-30T15:01:00Z"))).toBeNull();
    expect(stockCloseDue("AAPL", at("2026-10-30T15:31:00Z"))).toBe(at("2026-10-30T15:30:00Z"));
    // 15:30 local and 16:00 local (the 15:30 bar's end at the close), half an hour on; then nothing
    expect(stockCloseDue("AAPL", at("2026-10-30T19:45:00Z"))).toBe(at("2026-10-30T19:30:00Z"));
    expect(stockCloseDue("AAPL", at("2026-10-30T20:05:00Z"))).toBe(at("2026-10-30T20:00:00Z"));
    expect(stockCloseDue("AAPL", at("2026-10-30T20:30:00Z"))).toBe(at("2026-10-30T20:00:00Z"));
    expect(stockCloseDue("AAPL", at("2026-10-30T20:31:00Z"))).toBeNull();
    // Monday 2026-11-02 (standard time, UTC−5): 10:30 local = 15:30 UTC, not 14:30
    expect(stockCloseDue("AAPL", at("2026-11-02T14:35:00Z"))).toBeNull();
    expect(stockCloseDue("AAPL", at("2026-11-02T14:46:00Z"))).toBeNull();
    expect(stockCloseDue("AAPL", at("2026-11-02T15:31:00Z"))).toBe(at("2026-11-02T15:30:00Z"));
    // Saturday
    expect(stockCloseDue("AAPL", at("2026-10-31T14:31:00Z"))).toBeNull();
    // Tokyo, Monday 2026-11-02: 10:00 JST the first close (01:00 UTC; v41 to v52: 9:15 JST)
    expect(stockCloseDue("9432.T", at("2026-11-02T00:15:30Z"))).toBeNull();
    expect(stockCloseDue("9432.T", at("2026-11-02T01:00:30Z"))).toBe(at("2026-11-02T01:00:00Z"));
    // 11:30 JST (the 11:00 bar's end at the lunch break), and its half hour
    expect(stockCloseDue("9432.T", at("2026-11-02T02:35:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("9432.T", at("2026-11-02T02:45:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    // 12:05 JST: 35 minutes after the morning's end, nothing due; 12:45 neither (the afternoon's first close is 13:00)
    expect(stockCloseDue("9432.T", at("2026-11-02T03:05:00Z"))).toBeNull();
    expect(stockCloseDue("9432.T", at("2026-11-02T03:45:10Z"))).toBeNull();
    expect(stockCloseDue("9432.T", at("2026-11-02T04:00:10Z"))).toBe(at("2026-11-02T04:00:00Z"));
    // 15:30 JST, the last
    expect(stockCloseDue("9432.T", at("2026-11-02T06:45:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockCloseDue("9432.T", at("2026-11-02T07:01:00Z"))).toBeNull();
    // every share alike: a share of each chart of v43 to v52, and shares no list names, due exactly when 4063.T is
    for (let tm = at("2026-11-02T00:00:00Z"); tm < at("2026-11-02T08:00:00Z"); tm += 5 * MIN) {
      for (const sym of ["9432.T", "7267.T", "8306.T", "7203.T", "130A.T"]) expect(stockCloseDue(sym, tm), `${sym} ${iso(tm)}`).toBe(stockCloseDue("4063.T", tm));
    }
    for (let tm = at("2026-11-02T14:00:00Z"); tm < at("2026-11-02T22:00:00Z"); tm += 5 * MIN) {
      for (const sym of ["AAPL", "MSFT", "META", "XYZ", "BRK-B"]) expect(stockCloseDue(sym, tm), `${sym} ${iso(tm)}`).toBe(stockCloseDue("TSLA", tm));
    }
  });

  it("ends each bar 15 minutes after it opens on the 15-minute chart, or at the session's end when that is earlier (spec 3.3 item 4); no half bar (v53: the 15-minute chart named, kept for a share given it again; every share's own chart, the 1-hour one, ends as 4063.T's)", () => {
    // New York's last bar, 15:45 local (daylight time), ends at the close, 16:00
    expect(stockBarEnd("AAPL", at("2026-10-30T19:45:00Z"), null, "15min")).toBe(at("2026-10-30T20:00:00Z"));
    expect(stockBarEnd("AAPL", at("2026-10-30T18:30:00Z"), null, "15min")).toBe(at("2026-10-30T18:45:00Z"));
    // standard time: 15:45 local = 20:45 UTC
    expect(stockBarEnd("AAPL", at("2026-11-02T20:45:00Z"), null, "15min")).toBe(at("2026-11-02T21:00:00Z"));
    // Tokyo: the 11:15 bar ends at the lunch break (11:30), the 15:15 bar at the closing auction (15:30), the
    // afternoon's first bar is stamped 12:30 (Yahoo's answer of 2026-11-19) and ends 12:45
    expect(stockBarEnd("9432.T", at("2026-11-02T02:15:00Z"), null, "15min")).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T06:15:00Z"), null, "15min")).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T03:30:00Z"), null, "15min")).toBe(at("2026-11-02T03:45:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T00:00:00Z"), null, "15min")).toBe(at("2026-11-02T00:15:00Z"));
    // a session that ends at 13:00 local (a US half day): its 12:45 bar ends then; a session's end that is earlier than
    // a bar's 15 minutes cuts it; one later, or a bar opened at or past it, does not
    expect(stockBarEnd("AAPL", at("2026-11-27T17:45:00Z"), at("2026-11-27T18:00:00Z"), "15min")).toBe(at("2026-11-27T18:00:00Z"));
    expect(stockBarEnd("AAPL", at("2026-11-27T17:45:00Z"), at("2026-11-27T17:50:00Z"), "15min")).toBe(at("2026-11-27T17:50:00Z"));
    expect(stockBarEnd("AAPL", at("2026-11-27T17:30:00Z"), at("2026-11-27T18:00:00Z"), "15min")).toBe(at("2026-11-27T17:45:00Z"));
    expect(stockBarEnd("AAPL", at("2026-11-27T18:00:00Z"), at("2026-11-27T18:00:00Z"), "15min")).toBe(at("2026-11-27T18:15:00Z"));
    // v53: by default the share's own chart, the 1-hour one: New York's 15:30 bar ends at the close, 16:00, every other
    // an hour after it opens; Tokyo's 11:00 bar at the lunch break, its 15:00 bar at the closing auction
    expect(stockBarEnd("AAPL", at("2026-10-30T19:30:00Z"))).toBe(at("2026-10-30T20:00:00Z"));
    expect(stockBarEnd("AAPL", at("2026-10-30T18:30:00Z"))).toBe(at("2026-10-30T19:30:00Z"));
    expect(stockBarEnd("AAPL", at("2026-11-02T20:30:00Z"))).toBe(at("2026-11-02T21:00:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T02:00:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T06:00:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T03:00:00Z"))).toBe(at("2026-11-02T04:00:00Z"));
    expect(stockBarEnd("AAPL", at("2026-11-27T17:30:00Z"), at("2026-11-27T18:00:00Z"))).toBe(at("2026-11-27T18:00:00Z"));
  });

  it("says where trading stops (spec 3.3 item 5): v53, on every share's 1-hour bars, New York's 15:30 bar \"close\", Tokyo's 11:00 bar \"lunch\" and its 15:00 bar \"close\"; no other (v41 to v52: New York's 15:45 bar, Tokyo's 11:15 and 15:15 bars, of the 15-minute chart)", () => {
    expect(stockBarBreak("AAPL", at("2026-10-30T19:30:00Z"))).toBe("close");
    expect(stockBarBreak("AAPL", at("2026-11-02T20:30:00Z"))).toBe("close");
    for (const t of ["2026-10-30T19:45:00Z", "2026-10-30T18:30:00Z", "2026-10-30T13:30:00Z", "2026-11-02T19:30:00Z", "2026-11-02T20:45:00Z"]) expect(stockBarBreak("AAPL", at(t)), t).toBeNull();
    expect(stockBarBreak("9432.T", at("2026-11-02T02:00:00Z"))).toBe("lunch");
    expect(stockBarBreak("9432.T", at("2026-11-02T06:00:00Z"))).toBe("close");
    // (v41 to v52's 15-minute breaks, Tokyo's 11:15 and 15:15 bars, are none now)
    for (const t of ["2026-11-02T02:15:00Z", "2026-11-02T06:15:00Z", "2026-11-02T03:00:00Z", "2026-11-02T01:00:00Z"]) expect(stockBarBreak("9432.T", at(t)), t).toBeNull();
    // every share alike (a share of each chart of v43 to v52, a share no list names)
    for (const sym of ["7267.T", "8306.T", "130A.T"]) {
      expect(stockBarBreak(sym, at("2026-11-02T02:00:00Z")), sym).toBe("lunch");
      expect(stockBarBreak(sym, at("2026-11-02T06:00:00Z")), sym).toBe("close");
    }
    for (const sym of ["MSFT", "XYZ"]) expect(stockBarBreak(sym, at("2026-11-02T20:30:00Z")), sym).toBe("close");
  });

  it("a US half day (research/macdfade15min-prod-spec.md 7.1, review finding (2)): the bar opening 12:45 New York gives no break (stockBarBreak reads the regular hours), and it ends at the session's 13:00 end, so its mail says nothing of a session's end", () => {
    // 2026-11-27, the Friday after Thanksgiving, taken as a half day from NYSE's usual calendar (not checked here); the
    // pin needs only a 12:45 bar (17:45 UTC in New York's winter time)
    expect(stockBarBreak("AAPL", at("2026-11-27T17:45:00Z"))).toBeNull();
    expect(stockBarEnd("AAPL", at("2026-11-27T17:45:00Z"), at("2026-11-27T18:00:00Z"))).toBe(at("2026-11-27T18:00:00Z"));
    // 13:00 New York is one of CLOSES (a regular quarter-hour close), read as any other
    expect(CLOSES.us).toContain(13 * 60);
  });

  // Intel's last hour of Friday 2026-10-30 on 15-minute bars, made in the shape of Yahoo's `15m` answer (rows 15:00 …
  // 15:45 New York, then a 16:00 point of volume 0 once the session has ended), Yahoo naming that day's session; and the
  // same hour while it was trading (the last bar forming, no 16:00 point)
  const intc = (marketTime: number, n = 5, end = 1793390400) => ({
    chart: {
      result: [{
        meta: { symbol: "INTC", gmtoffset: -14400, regularMarketPrice: 65.76, regularMarketTime: marketTime, currentTradingPeriod: { regular: { start: 1793367000, end } } },
        timestamp: [1793386800, 1793387700, 1793388600, 1793389500, 1793390400].slice(0, n),
        indicators: {
          quote: [{
            open: [63.875, 64.2, 64.95, 65.5, 65.76].slice(0, n),
            high: [64.3, 65.0, 65.6, 65.88, 65.76].slice(0, n),
            low: [63.58, 64.1, 64.9, 65.4, 65.76].slice(0, n),
            close: [64.2, 64.95, 65.5, 65.88, 65.76].slice(0, n),
            volume: [810000, 920000, 1040000, 2310000, 0].slice(0, n),
          }],
        },
      }],
    },
  });

  it("takes a bar as closed once Yahoo has priced past its end; while Yahoo names the session just ended, its 16:00 point (volume 0) is joined to the 15:45 bar", () => {
    // 16:01 local: the closing point is in and joined to the 15:45 bar; every bar closed
    const after = stockBarsOf("INTC", intc(1793390401), at("2026-10-30T20:01:00Z"))!;
    expect(after.bars).toHaveLength(4);
    expect(after.bars.every((b) => b.closed)).toBe(true);
    expect(after.bars[3]).toMatchObject({ datetime: "2026-10-30 19:45:00", close: 65.76, end: at("2026-10-30T20:00:00Z") });
    // 16:00:30 local, Yahoo's last trade 15:59:58 and no closing point yet: the 15:45 bar is not in
    const before = stockBarsOf("INTC", intc(1793390398, 4), at("2026-10-30T20:00:30Z"))!;
    expect(before.bars).toHaveLength(4);
    expect(before.bars[3].closed).toBe(false);
    expect(before.bars[2].closed).toBe(true);
    expect(before.bars[3].close).toBe(65.88);
    // rounded as the chart's history (2 decimals), each bar 15 minutes
    expect(after.bars[0].open).toBe(63.88);
    expect(after.bars.map((b) => b.end - b.open_ms)).toEqual([STEP15, STEP15, STEP15, STEP15]);
    expect(stockBarsOf("INTC", null, at("2026-10-30T20:01:00Z"))).toBeNull();
  });

  it("judges the newest closed bar once, is done when the bar due is in, and skips a day with no bars", () => {
    const bars = stockBarsOf("INTC", intc(1793390401), at("2026-10-30T20:01:00Z"))!.bars;
    const due = at("2026-10-30T20:00:00Z");
    const first = stockSweepOf("INTC", bars, due, undefined, at("2026-10-30T20:01:00Z"));
    expect(first).toMatchObject({ judge: true, done: true, noSession: false });
    expect(first.newest!.datetime).toBe("2026-10-30 19:45:00");
    // the closed bars are handed on; with fewer than 600 of them there is no entry to mail
    expect(first.closed).toHaveLength(4);
    expect(first.fresh).toBe(true);
    expect(stockFadeClose("INTC", first.closed, at("2026-10-30T20:01:00Z"))).toEqual({ fresh: true, entry: null });
    const again = stockSweepOf("INTC", bars, due, first.newest!.open_ms, at("2026-10-30T20:02:00Z"));
    expect(again.judge).toBe(false);
    // the bar due (16:00) not in yet: judged what is, not done
    const early = stockBarsOf("INTC", intc(1793390398, 4), at("2026-10-30T20:00:30Z"))!.bars;
    const wait = stockSweepOf("INTC", early, due, undefined, at("2026-10-30T20:00:30Z"));
    expect(wait.done).toBe(false);
    expect(wait.newest!.datetime).toBe("2026-10-30 19:30:00");
    // Monday 9:45 New York with the newest bar Friday's (a holiday): nothing to do that close
    const holiday = stockSweepOf("INTC", bars, at("2026-11-02T14:45:00Z"), undefined, at("2026-11-02T14:46:00Z"));
    expect(holiday).toMatchObject({ noSession: true, done: true, judge: false, closed: [], newest: null });
  });
});

// v43 (the owner, 2026-11-27: 「信越化学工業 のメールは1時間足で判断して」): Shin-Etsu Chemical (4063.T) judged on its 1-hour
// bars, every other share on its 15-minute bars; the follow stays the share's '15min' row
describe("v43 one share on the 1-hour chart: 4063.T (stocks.ts STOCKMACD_CHART_OF)", () => {
  it("v53: the map is empty (v43 to v52: 4063.T on '1h', from v44 and v45 eleven more shares on charts of their own, V45_MAP), and every share, the 22 and any other, is judged on '1h' (STOCKMACD_DEFAULT_CHART, chosen 2026-12-11); the follow stays every share's '15min' row", () => {
    // v53 (the owner, 2026-12-11: 「あとすべての判断1時間足にして」, not measured first): no share on a chart of its own
    expect(STOCKMACD_CHART_OF).toEqual({});
    expect(STOCKMACD_CHART_CHOSEN).toEqual({});
    expect(STOCKMACD_DEFAULT_CHART).toBe("1h");
    expect(STOCKMACD_DEFAULT_CHOSEN).toBe("2026-12-11");
    // a share of each chart of v43 to v52 (V45_MAP's: 1h, 30min, 5min) and of the 15-minute one, the 22, and shares no
    // list names (made up, of a share's shape): '1h'
    for (const s of Object.keys(V45_MAP)) expect(stockmacdChartOf(s), s).toBe("1h");
    for (const s of STOCKMACD_PAIRS) expect(stockmacdChartOf(s), s).toBe("1h");
    for (const s of ["9984.T", "6758.T", "AMZN", "GOOGL", "AAPL", "INTC", "NVDA", "9432.T", "6920.T", "6501.T", "IBM", "BRK-B", "130A.T", "4062.T", "XYZ"]) expect(stockmacdChartOf(s), s).toBe("1h");
    // (no name of Object.prototype reads as a share's chart: the default, '1h')
    for (const s of ["toString", "constructor", "__proto__", "hasOwnProperty"]) expect(stockmacdChartOf(s), s).toBe("1h");
    // the follow: every share's '15min' row; never a '1h' (or '5min', '30min') row (set, set_many, the run's rows)
    expect([...STOCKMACD_INTERVALS]).toEqual(["15min"]);
    for (const s of ["4063.T", "7267.T", "8306.T", "MSFT", "AAPL", "9432.T", "130A.T", "XYZ"]) {
      expect(isStockmacdChart(s, "15min"), s).toBe(true);
      expect(isIndicatorChartFor("stockmacd", s, "15min"), s).toBe(true);
      for (const iv of ["1h", "5min", "30min"]) {
        expect(isStockmacdChart(s, iv), `${s} ${iv}`).toBe(false);
        expect(isIndicatorChartFor("stockmacd", s, iv), `${s} ${iv}`).toBe(false);
      }
      // the chart judged on: '1h' only
      expect(isStockmacdJudged(s, "1h"), s).toBe(true);
      for (const iv of ["15min", "5min", "30min"]) expect(isStockmacdJudged(s, iv), `${s} ${iv}`).toBe(false);
    }
    expect(isStockmacdJudged("ibm", "1h")).toBe(false);
    expect(isStockmacdJudged("USD/JPY", "1h")).toBe(false);
    // the id every share's rows are written under (the six 1-hour shares' from v49; v55: the touch rule's v10)
    expect(stockmacdRuleId(stockmacdChartOf("AAPL"))).toBe(S1H_ID);
    expect(new Set([...STOCKMACD_PAIRS, "XYZ", "130A.T"].map((s) => stockmacdRuleId(stockmacdChartOf(s))))).toEqual(new Set([S1H_ID]));
  });

  it("closes on the 1-hour chart (v40's): Tokyo 10:00, 11:00, 11:30 (the lunch break), 13:00, 14:00, 15:00 and 15:30 (the closing auction); New York 10:30 … 15:30 and 16:00", () => {
    const hm = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
    expect(CLOSES_1H.jp.map(hm)).toEqual(["10:00", "11:00", "11:30", "13:00", "14:00", "15:00", "15:30"]);
    expect(CLOSES_1H.us.map(hm)).toEqual(["10:30", "11:30", "12:30", "13:30", "14:30", "15:30", "16:00"]);
    // the 15-minute closes are unchanged (the first test of this file holds them)
    expect([CLOSES.us.length, CLOSES.jp.length]).toEqual([26, 22]);
  });

  it("4063.T is due only in the half hour after one of its own 1-hour closes (Monday 2026-11-02, Tokyo UTC+9); v53: 9432.T too, as every share (v43 to v52: on its 15-minute closes)", () => {
    // 9:59 JST: nothing closed yet today
    expect(stockCloseDue("4063.T", at("2026-11-02T00:59:00Z"))).toBeNull();
    // 10:00 JST, the first close, and its half hour; 10:15 is no close of 4063.T's (v43 to v52: 9432.T's 10:15 was;
    // v53: no share's)
    expect(stockCloseDue("4063.T", at("2026-11-02T01:00:30Z"))).toBe(at("2026-11-02T01:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T01:15:30Z"))).toBe(at("2026-11-02T01:00:00Z"));
    expect(stockCloseDue("9432.T", at("2026-11-02T01:15:30Z"))).toBe(at("2026-11-02T01:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T01:30:00Z"))).toBe(at("2026-11-02T01:00:00Z"));
    // 10:31 JST: past the 10:00 close's half hour, before 11:00: nothing due (v43 to v52: 9432.T's 10:30 was)
    expect(stockCloseDue("4063.T", at("2026-11-02T01:31:00Z"))).toBeNull();
    expect(stockCloseDue("9432.T", at("2026-11-02T01:31:00Z"))).toBeNull();
    // 11:00 JST, then 11:30 JST (the 11:00 bar's end, at the lunch break) up to 12:00 JST; nothing in the rest of the
    // break or at 12:45 JST (the 15-minute chart's first afternoon close)
    expect(stockCloseDue("4063.T", at("2026-11-02T02:10:00Z"))).toBe(at("2026-11-02T02:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T02:30:10Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T02:45:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T03:00:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T03:01:00Z"))).toBeNull();
    expect(stockCloseDue("4063.T", at("2026-11-02T03:45:10Z"))).toBeNull();
    expect(stockCloseDue("9432.T", at("2026-11-02T03:45:10Z"))).toBeNull();
    // 13:00 JST (the bar stamped 12:00, 12:30-13:00), 14:00, 15:00, and 15:30 JST (the closing auction), half an hour on
    expect(stockCloseDue("4063.T", at("2026-11-02T04:00:20Z"))).toBe(at("2026-11-02T04:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T05:20:00Z"))).toBe(at("2026-11-02T05:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T06:15:00Z"))).toBe(at("2026-11-02T06:00:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T06:45:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T07:00:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockCloseDue("4063.T", at("2026-11-02T07:01:00Z"))).toBeNull();
    // Saturday
    expect(stockCloseDue("4063.T", at("2026-10-31T01:05:00Z"))).toBeNull();
    // (the minutes of the day a share is due, 9:00 to 17:00 JST: 4063.T's seven closes and the half hour after each, the
    // windows of 11:00 and 11:30, and of 15:00 and 15:30, running into each other: 31 + 61 + 31 + 31 + 61 = 215; v43 to
    // v52: 9432.T's 9:15 to 12:00 and 12:45 to 16:00 JST, 166 + 196 = 362; v53: 215, as every Tokyo share's)
    const minutes = (sym: string) => {
      let n = 0;
      for (let t = at("2026-11-02T00:00:00Z"); t < at("2026-11-02T08:00:00Z"); t += MIN) if (stockCloseDue(sym, t) !== null) n++;
      return n;
    };
    expect(minutes("4063.T")).toBe(215);
    for (const sym of ["9432.T", "7267.T", "8306.T", "130A.T"]) expect(minutes(sym), sym).toBe(215);
  });

  it("ends 4063.T's bars as v40 did: the 11:00 bar at the lunch break (11:30), the bar stamped 12:00 (12:30-13:00) at 13:00, the 15:00 bar at the closing auction (15:30), every other an hour after it opens; its breaks are the 11:00 bar's and the 15:00 bar's (v53: every Tokyo share's, 9432.T's too)", () => {
    expect(stockBarEnd("4063.T", at("2026-11-02T00:00:00Z"))).toBe(at("2026-11-02T01:00:00Z"));
    expect(stockBarEnd("4063.T", at("2026-11-02T01:00:00Z"))).toBe(at("2026-11-02T02:00:00Z"));
    expect(stockBarEnd("4063.T", at("2026-11-02T02:00:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockBarEnd("4063.T", at("2026-11-02T03:00:00Z"))).toBe(at("2026-11-02T04:00:00Z"));
    expect(stockBarEnd("4063.T", at("2026-11-02T05:00:00Z"))).toBe(at("2026-11-02T06:00:00Z"));
    expect(stockBarEnd("4063.T", at("2026-11-02T06:00:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    // a session that ends earlier cuts it, as on the 15-minute chart
    expect(stockBarEnd("4063.T", at("2026-11-02T05:00:00Z"), at("2026-11-02T05:30:00Z"))).toBe(at("2026-11-02T05:30:00Z"));
    expect(stockBarBreak("4063.T", at("2026-11-02T02:00:00Z"))).toBe("lunch");
    expect(stockBarBreak("4063.T", at("2026-11-02T06:00:00Z"))).toBe("close");
    for (const t of ["2026-11-02T00:00:00Z", "2026-11-02T01:00:00Z", "2026-11-02T03:00:00Z", "2026-11-02T05:00:00Z", "2026-11-02T02:15:00Z", "2026-11-02T06:15:00Z"]) {
      expect(stockBarBreak("4063.T", at(t)), t).toBeNull();
    }
    // v53: 9432.T on its 1-hour bars as 4063.T (v43 to v52: on its 15-minute bars, 15 minutes a bar, the 11:15 and 15:15
    // bars its breaks; the 15-minute chart named still ends them so)
    expect(stockBarEnd("9432.T", at("2026-11-02T02:00:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T06:00:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-02T02:00:00Z"), null, "15min")).toBe(at("2026-11-02T02:15:00Z"));
    expect(stockBarBreak("9432.T", at("2026-11-02T02:00:00Z"))).toBe("lunch");
    expect(stockBarBreak("9432.T", at("2026-11-02T06:00:00Z"))).toBe("close");
    expect(stockBarBreak("9432.T", at("2026-11-02T02:15:00Z"))).toBeNull();
  });

  // A made 1-hour answer of 4063.T in the shape docs §8.141 reports of Yahoo's 1-hour Tokyo answers of 2026-11-06 (rows
  // stamped 9:00, 10:00, 11:00, 12:00 for 12:30-13:00, 13:00, 14:00 and 15:00 JST, and after the close a 15:30 point of
  // volume 0). The prices are made up (about 100 yen, no real price); no real Yahoo answer is in the repository
  const t = (iso: string) => Date.parse(iso) / 1000;
  // (nextDay: Yahoo already naming the next day's session, as after Tokyo's close, docs §8.141)
  const shinEtsu = (rows: number, market: string, closingPoint = false, nextDay = false) => {
    const day = nextDay ? "2026-11-17" : "2026-11-16";
    const ts = ["00", "01", "02", "03", "04", "05", "06"].slice(0, rows).map((h) => t(`2026-11-16T${h}:00:00Z`));
    const close = [100.1, 100.4, 100.2, 100.6, 100.9, 101.3, 101.0].slice(0, rows);
    const volume: number[] = Array(rows).fill(20000);
    if (closingPoint) {
      ts.push(t("2026-11-16T06:30:00Z"));
      close.push(101.2);
      volume.push(0);
    }
    return {
      chart: {
        result: [{
          meta: { symbol: "4063.T", gmtoffset: 32400, regularMarketPrice: close[close.length - 1], regularMarketTime: t(market), currentTradingPeriod: { regular: { start: t(`${day}T00:00:00Z`), end: t(`${day}T06:30:00Z`) } } },
          timestamp: ts,
          indicators: { quote: [{ open: close.map((c) => c - 0.1), high: close.map((c) => c + 0.2), low: close.map((c) => c - 0.3), close, volume }] },
        }],
      },
    };
  };

  it("reads 4063.T's answer on its 1-hour chart (parseYahooChart's \"1h\"): the 11:00 bar ends at the lunch break and is closed once Yahoo's last trade is 11:30:00 JST (docs §8.141: 02:30:00 UTC, read at 11:45 JST); the 11:30 close is then done", () => {
    // 11:44 JST, Yahoo's last trade 11:29 JST (15 minutes behind): the 11:00 bar not closed yet, the 11:30 close not done
    const early = stockBarsOf("4063.T", shinEtsu(3, "2026-11-16T02:29:00Z"), at("2026-11-16T02:44:00Z"), "1h")!;
    expect(early.bars.map((b) => [b.datetime, b.end - b.open_ms, b.closed])).toEqual([
      ["2026-11-16 00:00:00", H, true],
      ["2026-11-16 01:00:00", H, true],
      ["2026-11-16 02:00:00", 30 * MIN, false],
    ]);
    const due = stockCloseDue("4063.T", at("2026-11-16T02:44:00Z"))!;
    expect(due).toBe(at("2026-11-16T02:30:00Z"));
    expect(stockSweepOf("4063.T", early.bars, due, undefined, at("2026-11-16T02:44:00Z"))).toMatchObject({ judge: true, done: false, noSession: false });
    // 11:45:30 JST, the last trade at 11:30:00 JST: closed, judged, the close due done; trading stops at its end
    const lunch = stockBarsOf("4063.T", shinEtsu(3, "2026-11-16T02:30:00Z"), at("2026-11-16T02:45:30Z"), "1h")!;
    const s = stockSweepOf("4063.T", lunch.bars, due, undefined, at("2026-11-16T02:45:30Z"));
    expect(s).toMatchObject({ judge: true, done: true, fresh: true });
    expect(s.newest!.datetime).toBe("2026-11-16 02:00:00");
    expect(s.newest!.end).toBe(at("2026-11-16T02:30:00Z"));
    expect(stockBarBreak("4063.T", s.newest!.open_ms)).toBe("lunch");
    // rounded as the chart's history, a tenth of a yen
    expect(lunch.bars[0].open).toBe(100);
  });

  it("the afternoon: the bar stamped 12:00 ends at 13:00; after the close Yahoo's 15:30 point (volume 0) is joined to the 15:00 bar, which ends at the closing auction and is judged on that price", () => {
    const after = stockBarsOf("4063.T", shinEtsu(7, "2026-11-16T06:30:00Z", true), at("2026-11-16T06:45:30Z"), "1h")!;
    expect(after.bars).toHaveLength(7);
    expect(after.bars.every((b) => b.closed)).toBe(true);
    expect(after.bars[3]).toMatchObject({ datetime: "2026-11-16 03:00:00", end: at("2026-11-16T04:00:00Z") });
    expect(after.bars[6]).toMatchObject({ datetime: "2026-11-16 06:00:00", close: 101.2, end: at("2026-11-16T06:30:00Z") });
    const due = stockCloseDue("4063.T", at("2026-11-16T06:45:30Z"))!;
    expect(due).toBe(at("2026-11-16T06:30:00Z"));
    const s = stockSweepOf("4063.T", after.bars, due, undefined, at("2026-11-16T06:45:30Z"));
    expect(s).toMatchObject({ judge: true, done: true, fresh: true });
    expect(stockBarBreak("4063.T", s.newest!.open_ms)).toBe("close");
    // with fewer than 600 closed bars there is no entry
    expect(stockFadeClose("4063.T", s.closed, at("2026-11-16T06:45:30Z"))).toEqual({ fresh: true, entry: null });
    // with Yahoo already naming the next day's session the 15:30 point is joined all the same (on 1-hour bars it falls
    // inside the 15:00 bar), and the 15:00 bar still ends at 15:30
    const next = stockBarsOf("4063.T", shinEtsu(7, "2026-11-16T06:30:00Z", true, true), at("2026-11-16T07:20:00Z"), "1h")!;
    expect(next.bars).toHaveLength(7);
    expect(next.bars[6]).toMatchObject({ close: 101.2, end: at("2026-11-16T06:30:00Z"), closed: true });
  });

  it("stockBarsOf parses the chart it is given: by default a `15m` answer, so 4063.T's `15m` bars (as research/allstocks-scan reads every share) end 15 minutes after they open, as any other Tokyo share's; the run passes the share's own chart, so 4063.T's `60m` answer is parsed on \"1h\"", () => {
    // a made 15-minute Tokyo morning, 9:00 to 11:15 JST, made-up prices about 100 yen, Yahoo's last trade 11:30 JST
    const rows = 10;
    const ts = Array.from({ length: rows }, (_, k) => t(new Date(Date.UTC(2026, 10, 16, 0, 15 * k)).toISOString()));
    const close = Array.from({ length: rows }, (_, k) => Number((100 + k / 10).toFixed(1)));
    const quarter = (sym: string) => ({
      chart: {
        result: [{
          meta: { symbol: sym, gmtoffset: 32400, regularMarketPrice: close[rows - 1], regularMarketTime: t("2026-11-16T02:30:00Z"), currentTradingPeriod: { regular: { start: t("2026-11-16T00:00:00Z"), end: t("2026-11-16T06:30:00Z") } } },
          timestamp: ts,
          indicators: { quote: [{ open: close.map((c) => c - 0.1), high: close.map((c) => c + 0.2), low: close.map((c) => c - 0.3), close, volume: Array(rows).fill(20000) }] },
        }],
      },
    });
    const now = at("2026-11-16T02:45:30Z");
    const shin = stockBarsOf("4063.T", quarter("4063.T"), now)!;
    const toyo = stockBarsOf("9432.T", quarter("9432.T"), now)!;
    expect(shin.bars).toHaveLength(rows);
    expect(shin.bars.every((b) => b.end - b.open_ms === 15 * MIN && b.closed)).toBe(true);
    expect(shin.bars.map((b) => [b.datetime, b.end, b.closed])).toEqual(toyo.bars.map((b) => [b.datetime, b.end, b.closed]));
    // the same with the chart named; stockBarEnd on a named chart, whatever the share's own
    expect(stockBarsOf("4063.T", quarter("4063.T"), now, "15min")).toEqual(shin);
    expect(stockBarEnd("4063.T", at("2026-11-16T02:00:00Z"), null, "15min")).toBe(at("2026-11-16T02:15:00Z"));
    expect(stockBarEnd("9432.T", at("2026-11-16T02:00:00Z"), null, "1h")).toBe(at("2026-11-16T02:30:00Z"));
    // the same `15m` answer taken as 1-hour bars would be ended on the 1-hour grid (60, 45, 30 or 15 minutes a bar)
    const asHour = stockBarsOf("4063.T", quarter("4063.T"), now, "1h")!;
    expect(asHour.bars[0].end - asHour.bars[0].open_ms).toBe(H);
    // the run reads each share on its own chart and parses the answer on that same chart
    const code = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
    expect(code).toMatch(/const chart = stockmacdChartOf\(sym\);\s+try \{\s+const r = await fetch\(yahooChartUrl\(sym, chart\), [\s\S]{0,1500}const got = stockBarsOf\(sym, body, nowMs, chart\);/);
  });
});

describe("docs §8.140: a bar forming while the session trades is not closed (v41: on 15-minute bars)", () => {
  const t = (iso: string) => Date.parse(iso) / 1000;
  // Apple's 15-minute answer in the shape Yahoo gave its hourly one on 2026-11-05 (.github/workflows/yahoo-probe.yml):
  // yesterday's last two bars (15:30 and 15:45 New York), today's 9:30, 9:45 and 10:00 bars, the 10:15 bar forming, and
  // one point at the last price, volume 0
  const apple = (last: string, lastVolume = 0, rows = 7) => ({
    chart: {
      result: [{
        meta: { symbol: "AAPL", gmtoffset: -18000, regularMarketPrice: 346.48, regularMarketTime: t(last), currentTradingPeriod: { regular: { start: t("2026-11-05T14:30:00Z"), end: t("2026-11-05T21:00:00Z") } } },
        timestamp: [t("2026-11-04T20:30:00Z"), t("2026-11-04T20:45:00Z"), t("2026-11-05T14:30:00Z"), t("2026-11-05T14:45:00Z"), t("2026-11-05T15:00:00Z"), t("2026-11-05T15:15:00Z"), t(last)].slice(0, rows),
        indicators: {
          quote: [{
            open: [352.17, 350.9, 353.9, 351.2, 349.82, 347.1, 346.48].slice(0, rows),
            high: [352.83, 351.0, 355.38, 351.9, 350.33, 347.5, 346.48].slice(0, rows),
            low: [350.5, 349.4, 350.6, 349.6, 346.9, 345.5, 346.48].slice(0, rows),
            close: [350.9, 349.62, 351.2, 349.82, 347.1, 346.05, 346.48].slice(0, rows),
            volume: [5090501, 11375216, 35192996, 20333617, 18333617, 9333617, lastVolume].slice(0, rows),
          }],
        },
      }],
    },
  });

  it("at 15:20 UTC judges the 15:00 bar, not the 15:15 one still forming (its last point inside it is joined to it)", () => {
    const now = at("2026-11-05T15:20:41Z");
    const got = stockBarsOf("AAPL", apple("2026-11-05T15:20:39Z"), now)!;
    expect(got.bars.map((b) => [b.datetime, b.closed])).toEqual([
      ["2026-11-04 20:30:00", true],
      ["2026-11-04 20:45:00", true],
      ["2026-11-05 14:30:00", true],
      ["2026-11-05 14:45:00", true],
      ["2026-11-05 15:00:00", true],
      ["2026-11-05 15:15:00", false],
    ]);
    const step = stockSweepOf("AAPL", got.bars, at("2026-11-05T15:15:00Z"), undefined, now);
    expect(step.newest!.datetime).toBe("2026-11-05 15:00:00");
    expect(step.done).toBe(true);
    // a later point that traded (parseYahooChart joins only one of volume 0) does not close the bar either: its end has
    // not come. v56: it is that bar's too, by the bar it falls in; up to v55 it was a bar of its own, opened at 15:20:39
    const traded = stockBarsOf("AAPL", apple("2026-11-05T15:20:39Z", 5), now)!;
    expect(traded.bars).toHaveLength(6);
    expect(traded.bars[5]).toMatchObject({ datetime: "2026-11-05 15:15:00", high: 347.5, low: 345.5, close: 346.48, closed: false });
  });

  it("at 15:30 UTC, once Yahoo has priced past it, judges the 15:15 bar (it was not marked judged while it formed)", () => {
    const now = at("2026-11-05T15:30:05Z");
    const got = stockBarsOf("AAPL", apple("2026-11-05T15:30:03Z"), now)!;
    // the point at 15:30:03 opens the next bar (v56: at the bar's own open, 15:30:00; up to v55 at the point's time)
    expect(got.bars.map((b) => [b.datetime, b.closed]).slice(-2)).toEqual([["2026-11-05 15:15:00", true], ["2026-11-05 15:30:00", false]]);
    const before = stockSweepOf("AAPL", stockBarsOf("AAPL", apple("2026-11-05T15:20:39Z"), at("2026-11-05T15:20:41Z"))!.bars, at("2026-11-05T15:15:00Z"), undefined, at("2026-11-05T15:20:41Z"));
    const step = stockSweepOf("AAPL", got.bars, at("2026-11-05T15:30:00Z"), before.newest!.open_ms, now);
    expect(step).toMatchObject({ judge: true, done: true, noSession: false });
    expect(step.newest!.datetime).toBe("2026-11-05 15:15:00");
    // before Yahoo has priced past 15:30 (its last trade 15:29:58, no later point): not in yet, not done
    const early = stockBarsOf("AAPL", apple("2026-11-05T15:29:58Z", 0, 6), at("2026-11-05T15:30:01Z"))!;
    expect(early.bars[5].closed).toBe(false);
    expect(stockSweepOf("AAPL", early.bars, at("2026-11-05T15:30:00Z"), before.newest!.open_ms, at("2026-11-05T15:30:01Z")).done).toBe(false);
    // a later point inside the bar that traded does not close it once its end has come either: only a bar that opens at
    // or after its end does (v56: the point is the bar's; up to v55 a bar of its own, opened at 15:29:58)
    const inside = stockBarsOf("AAPL", apple("2026-11-05T15:29:58Z", 5), at("2026-11-05T15:30:05Z"))!;
    expect(inside.bars.map((b) => [b.datetime, b.closed]).slice(-2)).toEqual([["2026-11-05 15:00:00", true], ["2026-11-05 15:15:00", false]]);
  });
});

// v56 (2026-12-22): the newest row of Yahoo's answer read as the bar it falls in (stocks.ts stockBarOpenOf, stockBarsOf)
describe("v56 the newest bar opens where its bar does on the share's chart, whatever time Yahoo's last price is stamped with", () => {
  // made-up prices about 100: a row is [its stamp (UTC), open, high, low, close, volume]
  type YahooRow = readonly [string, number | null, number | null, number | null, number | null, number | null];
  const answer = (sym: string, rows: ReadonlyArray<YahooRow>, market: string) => ({
    chart: {
      result: [{
        meta: { symbol: sym, gmtoffset: sym.endsWith(".T") ? 32400 : -18000, regularMarketPrice: 100, regularMarketTime: at(market) / 1000 },
        timestamp: rows.map((r) => at(r[0]) / 1000),
        indicators: { quote: [{ open: rows.map((r) => r[1]), high: rows.map((r) => r[2]), low: rows.map((r) => r[3]), close: rows.map((r) => r[4]), volume: rows.map((r) => r[5]) }] },
      }],
    },
  });
  const FRIDAY: YahooRow[] = [
    ["2026-12-18T19:30:00Z", 100, 101, 99, 100.5, 1000],
    ["2026-12-18T20:30:00Z", 100.5, 101.5, 100, 101, 1000],
  ];
  const shape = (sym: string, rows: ReadonlyArray<YahooRow>, market: string, now: string) =>
    stockBarsOf(sym, answer(sym, rows, market), at(now), "1h")!.bars.map((b) => [b.datetime, iso(b.open_ms), iso(b.end), b.closed, b.open, b.high, b.low, b.close]);
  const iso = (ms: number) => new Date(ms).toISOString();

  it("stockBarOpenOf: New York's hours from 9:30, with daylight saving and without; Tokyo's from 9:00, the afternoon's first bar stamped 12:00; the other charts' bars from the same opens", () => {
    const open = (sym: string, when: string, chart?: "5min" | "15min" | "30min" | "1h") => iso(stockBarOpenOf(sym, at(when), chart)).slice(11, 19);
    // 2026-12-21, EST (UTC-5)
    for (const [when, want] of [["14:30:00", "14:30:00"], ["14:30:41", "14:30:00"], ["15:29:59", "14:30:00"], ["15:30:00", "15:30:00"], ["19:45:10", "19:30:00"], ["20:59:59", "20:30:00"]]) {
      expect(open("AMZN", `2026-12-21T${when}Z`), when).toBe(want);
    }
    // 2026-07-15, EDT (UTC-4)
    for (const [when, want] of [["13:30:02", "13:30:00"], ["14:29:59", "13:30:00"], ["19:30:41", "19:30:00"]]) expect(open("AAPL", `2026-07-15T${when}Z`), when).toBe(want);
    // Tokyo (UTC+9): 9:00:05, 10:59:59, 11:29:58, 12:30:15, 13:00:00 and 15:29:59 JST
    for (const [when, want] of [["00:00:05", "00:00:00"], ["01:59:59", "01:00:00"], ["02:29:58", "02:00:00"], ["03:30:15", "03:00:00"], ["04:00:00", "04:00:00"], ["06:29:59", "06:00:00"]]) {
      expect(open("7974.T", `2026-12-21T${when}Z`), when).toBe(want);
    }
    for (const [chart, us, jp] of [["5min", "14:50:00", "03:45:00"], ["15min", "14:45:00", "03:45:00"], ["30min", "14:30:00", "03:30:00"]] as const) {
      expect(open("AMZN", "2026-12-21T14:50:12Z", chart), chart).toBe(us);
      expect(open("7974.T", "2026-12-21T03:49:59Z", chart), chart).toBe(jp);
    }
  });

  it("the last price alone, 41 seconds into New York's first bar (2026-12-21, Amazon): a bar of 14:30:00 to 15:30:00 UTC, forming, at that one price; a bar with no price in its own row is the same", () => {
    const point: YahooRow = ["2026-12-21T14:30:41Z", 103, 103, 103, 103, 0];
    const want = [
      ["2026-12-18 19:30:00", "2026-12-18T19:30:00.000Z", "2026-12-18T20:30:00.000Z", true, 100, 101, 99, 100.5],
      ["2026-12-18 20:30:00", "2026-12-18T20:30:00.000Z", "2026-12-18T21:00:00.000Z", true, 100.5, 101.5, 100, 101],
      ["2026-12-21 14:30:00", "2026-12-21T14:30:00.000Z", "2026-12-21T15:30:00.000Z", false, 103, 103, 103, 103],
    ];
    expect(shape("AMZN", [...FRIDAY, point], "2026-12-21T14:30:41Z", "2026-12-21T14:31:00Z")).toEqual(want);
    expect(shape("AMZN", [...FRIDAY, ["2026-12-21T14:30:00Z", null, null, null, null, null], point], "2026-12-21T14:30:41Z", "2026-12-21T14:31:00Z")).toEqual(want);
    // and it is the bar forming, judged against Friday's bars
    const got = stockBarsOf("AMZN", answer("AMZN", [...FRIDAY, point], "2026-12-21T14:30:41Z"), at("2026-12-21T14:31:00Z"), "1h")!;
    const step = stockTouchOf("AMZN", got.bars, got.marketMs, at("2026-12-21T14:31:00Z"), undefined, at("2026-12-21T14:31:00Z"));
    expect(step.forming?.open_ms).toBe(at("2026-12-21T14:30:00Z"));
    expect(step.closed).toHaveLength(2);
    // a later bar's first minute: the hour's bar ends at its own end, not 41 seconds after it, and the bar before is closed
    const hour: YahooRow = ["2026-12-21T14:30:00Z", 103, 104, 102, 103.5, 1000];
    expect(shape("AMZN", [...FRIDAY, hour, ["2026-12-21T15:30:12Z", 105, 105, 105, 105, 0]], "2026-12-21T15:30:12Z", "2026-12-21T15:30:20Z").slice(2)).toEqual([
      ["2026-12-21 14:30:00", "2026-12-21T14:30:00.000Z", "2026-12-21T15:30:00.000Z", true, 103, 104, 102, 103.5],
      ["2026-12-21 15:30:00", "2026-12-21T15:30:00.000Z", "2026-12-21T16:30:00.000Z", false, 105, 105, 105, 105],
    ]);
  });

  it("with the bar's own row there, the row and the last price are one bar: its high and low with the price in them, its close the price (a point of volume 0 joined as before v56, one with a volume too)", () => {
    const hour: YahooRow = ["2026-12-21T14:30:00Z", 103, 104, 102, 103.5, 1000];
    for (const volume of [0, 500, null]) {
      // a last price above the row's high, and one below its low
      for (const [price, high, low] of [[104.5, 104.5, 102], [101.5, 104, 101.5]]) {
        const bars = shape("AMZN", [...FRIDAY, hour, ["2026-12-21T14:42:10Z", price, price, price, price, volume]], "2026-12-21T14:42:10Z", "2026-12-21T14:42:20Z");
        expect(bars, `volume ${volume}, ${price}`).toHaveLength(3);
        expect(bars[2], `volume ${volume}, ${price}`).toEqual(["2026-12-21 14:30:00", "2026-12-21T14:30:00.000Z", "2026-12-21T15:30:00.000Z", false, 103, high, low, price]);
      }
      // a last price stamped at the bar's very first second, beside the bar's own row, is that bar's too
      const first: YahooRow = ["2026-12-21T14:30:00Z", 103, 103, 103, 103, 1000];
      const opening = shape("AMZN", [...FRIDAY, first, ["2026-12-21T14:30:00Z", 103.5, 103.5, 103.5, 103.5, volume]], "2026-12-21T14:30:00Z", "2026-12-21T14:30:05Z");
      expect(opening.slice(2), `volume ${volume}, at the open`).toEqual([["2026-12-21 14:30:00", "2026-12-21T14:30:00.000Z", "2026-12-21T15:30:00.000Z", false, 103, 103.5, 103, 103.5]]);
    }
  });

  it("Tokyo after the lunch break: a last price at 12:30:15 JST with no row of its bar is the bar stamped 12:00, ending at 13:00, and the 11:00 bar is closed", () => {
    const morning: YahooRow[] = [
      ["2026-12-21T00:00:00Z", 100, 101, 99, 100, 1000],
      ["2026-12-21T01:00:00Z", 100, 101, 99, 100, 1000],
      ["2026-12-21T02:00:00Z", 100, 101, 99, 100, 1000],
    ];
    const bars = shape("7974.T", [...morning, ["2026-12-21T03:30:15Z", 102, 102, 102, 102, 0]], "2026-12-21T03:30:15Z", "2026-12-21T03:45:30Z");
    expect(bars.slice(2)).toEqual([
      ["2026-12-21 02:00:00", "2026-12-21T02:00:00.000Z", "2026-12-21T02:30:00.000Z", true, 100, 101, 99, 100],
      ["2026-12-21 03:00:00", "2026-12-21T03:00:00.000Z", "2026-12-21T04:00:00.000Z", false, 102, 102, 102, 102],
    ]);
  });

  it("only the newest row is looked at: an older row off the hours stays as Yahoo gave it, and an answer whose newest row is on its hour is read as before", () => {
    const odd: YahooRow = ["2026-12-18T19:47:00Z", 100, 101, 99, 100, 1000];
    const bars = shape("AMZN", [FRIDAY[0], odd, ["2026-12-18T20:30:00Z", 100, 101, 99, 100, 1000]], "2026-12-18T20:40:00Z", "2026-12-18T20:40:05Z");
    expect(bars.map((b) => b[0])).toEqual(["2026-12-18 19:30:00", "2026-12-18 19:47:00", "2026-12-18 20:30:00"]);
    expect(stockBarsOf("AMZN", answer("AMZN", [], "2026-12-18T20:40:00Z"), at("2026-12-18T20:40:05Z"), "1h")!.bars).toEqual([]);
  });
});

// ---- research/macdfade15min-prod-spec.md 3.3 item 6: the closing-price condition --------------------------------------
//
// A session's last bar (Tokyo's 11:15 and 15:15, New York's 15:45) is judged on its closing point only if
// live-chart/stocks.ts parseYahooChart joins that point to it. That join is not fitted to 15-minute bars yet (item 6,
// left to a later build, a probe at the market closes being run for it). On Yahoo's answer as the first probe (run
// 44535921376, 2026-11-19) reported it, Tokyo's morning ends with an 11:30 row of one price WITH volume (the closing
// auction), then null rows to 12:15: today's parser keeps that row as a bar of its own, so the 11:15 bar is judged on its
// close before the auction. So the condition does not hold today, and the sentences that say a session's last bar is
// judged on its closing price are left out of the mail (4.4 item 11) and of the notes (stockmacdNotes [2]'s 〔closing〕),
// ja and en. (The answer here is made in that shape; the real one is not in the repository.)
describe("spec 3.3 item 6, the closing-price condition: not held by today's parser on Yahoo's reported 15-minute shape, so its sentences are absent", () => {
  const t = (iso: string) => Date.parse(iso) / 1000;
  // Toyota's morning of Monday 2026-11-16 as the probe reported Tokyo's rows: 9:00 … 11:15 JST (00:00 … 02:15 UTC), an
  // 11:30 row of one price with volume, null rows 11:45 … 12:15, then 12:30 and 12:45 (the afternoon, still trading)
  const toyota = () => {
    const ts: number[] = [];
    const q = { open: [] as Array<number | null>, high: [] as Array<number | null>, low: [] as Array<number | null>, close: [] as Array<number | null>, volume: [] as Array<number | null> };
    const row = (iso: string, o: number | null, c: number | null, v: number | null) => {
      ts.push(t(iso));
      q.open.push(o);
      q.high.push(o === null || c === null ? null : Math.max(o, c) + 1);
      q.low.push(o === null || c === null ? null : Math.min(o, c) - 1);
      q.close.push(c);
      q.volume.push(v);
    };
    for (let k = 0; k < 10; k++) row(new Date(Date.UTC(2026, 10, 16, 0, 15 * k)).toISOString(), 2900 + k, 2901 + k, 50_000);
    // the morning's closing auction: one price, with volume
    ts.push(t("2026-11-16T02:30:00Z"));
    q.open.push(2925);
    q.high.push(2925);
    q.low.push(2925);
    q.close.push(2925);
    q.volume.push(410_000);
    for (const iso of ["2026-11-16T02:45:00Z", "2026-11-16T03:00:00Z", "2026-11-16T03:15:00Z"]) row(iso, null, null, null);
    row("2026-11-16T03:30:00Z", 2924, 2926, 60_000);
    row("2026-11-16T03:45:00Z", 2926, 2927, 40_000);
    return {
      chart: {
        result: [{
          meta: { symbol: "9432.T", gmtoffset: 32400, regularMarketPrice: 2927, regularMarketTime: t("2026-11-16T03:46:00Z"), currentTradingPeriod: { regular: { start: t("2026-11-16T00:00:00Z"), end: t("2026-11-16T06:30:00Z") } } },
          timestamp: ts,
          indicators: { quote: [q] },
        }],
      },
    };
  };

  it("the 11:15 bar is not judged on the 11:30 closing auction's price: that row stays a bar of its own (so the condition does not hold today)", () => {
    const got = stockBarsOf("7203.T", toyota(), at("2026-11-16T04:01:00Z"))!;
    const lunch = got.bars.find((b) => b.datetime === "2026-11-16 02:15:00")!;
    // (v41 to v52: the 15-minute chart's "lunch" bar; v53: every share on its 1-hour bars, whose lunch bar is the 11:00
    // one, so the 11:15 bar of a `15m` answer is no break)
    expect(stockBarBreak("9432.T", lunch.open_ms)).toBeNull();
    expect(stockBarBreak("9432.T", at("2026-11-16T02:00:00Z"))).toBe("lunch");
    expect(lunch.close).toBe(2910);
    // the auction's row, 2925, is a bar of its own stamped 11:30 JST, and the null rows are left out
    expect(got.bars.map((b) => b.datetime)).toContain("2026-11-16 02:30:00");
    expect(got.bars.find((b) => b.datetime === "2026-11-16 02:30:00")!.close).toBe(2925);
    expect(got.bars.map((b) => b.datetime)).not.toContain("2026-11-16 02:45:00");
    // the afternoon's first bar is stamped 12:30 JST
    expect(got.bars.map((b) => b.datetime)).toContain("2026-11-16 03:30:00");
  });

  // research/macdfade15min-prod-spec.md 2.4 "Never judged" and 7.1 "A share" (added at its fourth review): Tokyo's 11:30
  // bar (the morning's closing-auction row, a one-price bar of its own from 11:30 to 11:45 JST) is never mailed. The
  // answers below are made in the probe's shapes (the 11:30 row of one price with volume, null rows 11:45 to 12:15,
  // then the afternoon's rows), with made-up prices; Yahoo's real answer in the lunch break is not yet seen (3.3)
  const tokyoAt = (o: { until: string; market: string }) => {
    const body = toyota();
    const r = body.chart.result[0];
    const keep = r.timestamp.map((x) => x <= t(o.until));
    const q = r.indicators.quote[0];
    const cut = <T,>(xs: T[]) => xs.filter((_, k) => keep[k]);
    r.timestamp = cut(r.timestamp);
    r.indicators.quote[0] = { open: cut(q.open), high: cut(q.high), low: cut(q.low), close: cut(q.close), volume: cut(q.volume) };
    r.meta.regularMarketTime = t(o.market);
    return body;
  };

  it("Tokyo's 11:30 bar is never mailed: a read of the 11:30 close up to 12:00 JST with Yahoo's last trade at the auction does not take it as closed; a read of the 12:45 close once the 12:30 row is in takes it as the newest closed bar, not fresh: no entry, no mail", () => {
    const auction = at("2026-11-16T02:30:00Z");
    // 11:50 JST, in the 11:30 close's half hour: the answer holds the auction row and the null rows to 11:45, Yahoo's
    // last trade the auction's (11:30)
    const now1 = at("2026-11-16T02:50:00Z");
    expect(stockCloseDue("9432.T", now1)).toBe(auction);
    const got1 = stockBarsOf("9432.T", tokyoAt({ until: "2026-11-16T02:45:00Z", market: "2026-11-16T02:30:00Z" }), now1)!;
    const bar1130 = got1.bars.find((b) => b.open_ms === auction)!;
    expect(bar1130.end).toBe(at("2026-11-16T02:45:00Z"));
    expect(bar1130.closed).toBe(false);
    const s1 = stockSweepOf("9432.T", got1.bars, auction, undefined, now1);
    // the newest closed bar is the 11:15 one (it ends at the lunch break, 11:30), and that close is done
    expect(s1.newest!.open_ms).toBe(at("2026-11-16T02:15:00Z"));
    expect(s1.done).toBe(true);
    // up to 12:00 JST the same (the 11:30 close's reads end there)
    const now2 = at("2026-11-16T03:00:00Z");
    expect(stockCloseDue("9432.T", now2)).toBe(auction);
    const s2 = stockSweepOf("9432.T", stockBarsOf("9432.T", tokyoAt({ until: "2026-11-16T03:00:00Z", market: "2026-11-16T02:30:00Z" }), now2)!.bars, auction, undefined, now2);
    expect(s2.newest!.open_ms).toBe(at("2026-11-16T02:15:00Z"));
    // 12:46 JST, the 12:45 close's read: the 12:30 row is in (Yahoo about 15 minutes behind, its last trade 12:31), so
    // the 11:30 bar is closed and the newest closed one, an hour past its end: not fresh, no entry, no mail. (v53: 12:45
    // is no close of the 1-hour chart every share is on, so no run reads then; the 15-minute chart's sweep is held here
    // with its close given, for the code kept for that chart)
    const due = at("2026-11-16T03:45:00Z");
    const now3 = at("2026-11-16T03:46:00Z");
    expect(stockCloseDue("9432.T", now3)).toBeNull();
    const got3 = stockBarsOf("9432.T", tokyoAt({ until: "2026-11-16T03:30:00Z", market: "2026-11-16T03:31:00Z" }), now3)!;
    const s3 = stockSweepOf("9432.T", got3.bars, due, at("2026-11-16T02:15:00Z"), now3);
    expect(s3.newest!.open_ms).toBe(auction);
    expect(s3.judge).toBe(true);
    expect(s3.fresh).toBe(false);
    expect(s3.done).toBe(false);
    expect(stockFadeClose("9432.T", s3.closed, now3)).toEqual({ fresh: false, entry: null });
    // the run mails only a fresh entry (v41 to v54: index.ts stockFade returned before the price and the mail on a bar
    // not fresh; v55: stocks.ts stockTouchOf gives the run no catch-up of a closed bar not fresh, stockBarFresh)
    const src = readFileSync("supabase/functions/signal-alerts/stocks.ts", "utf8");
    expect(src).toContain("const catchUp = judged && newest !== null && stockBarFresh(newest, nowMs) && newest.open_ms !== judgedOpen &&");
    expect(stockTouchOf("9432.T", got3.bars, got3.marketMs, due, undefined, now3).catchUp).toBeNull();
  });

  it("so the mail says nothing of a session's last bar being judged on its closing price (4.4 item 11), ja and en", () => {
    for (const sig of [usSig(I_LAST), usSig(I_BUY), tokyoSig(T_LUNCH), tokyoSig(T_LAST)]) {
      const ja = renderStockMail(sig, "ja").text;
      const en = renderStockMail(sig, "en").text;
      expect(ja).not.toContain("引けの値段");
      expect(ja).not.toContain("取引時間の最後の足は、引けの値段で判定します");
      expect(en).not.toContain("closing price");
      expect(en).not.toContain("judged on its closing price");
    }
  });

  it("and the notes' 〔closing〕 (stockmacdNotes [2]) is empty, ja and en (v55: the notes say how the forming bar and the closed bar are read, the 45 minutes the catch-up's)", () => {
    // (v53 and v54: 「Yahoo の最後の約定の時刻がそれを過ぎたら判定します。確定から45分を過ぎた足は送りません。」 / "a bar is judged
    // once Yahoo's last trade is past its close. A bar that closed more than 45 minutes ago is not mailed.")
    expect(JA.alerts.stockmacdNotes[2]).toContain("Yahoo の最後の約定の時刻がその足の中にある間を、作られている途中の足として見ます。読み込みと読み込みの間に届いて、そのまま確定した足は、確定の後の読み込みで送ります。確定から45分を過ぎた足は、確定の後の読み込みでは送りません。");
    expect(EN.alerts.stockmacdNotes[2]).toContain("A bar is looked at as forming while Yahoo's last trade is inside it. When the line gets there between two reads and the bar then closes, it is sent at a read after the close; a bar that closed more than 45 minutes ago is not sent at a read after the close.");
    expect(JA.alerts.stockmacdNotes[2]).not.toContain("Yahoo の最後の約定の時刻がそれを過ぎたら判定します。");
    expect(EN.alerts.stockmacdNotes[2]).not.toContain("a bar is judged once Yahoo's last trade is past its close.");
    for (const n of JA.alerts.stockmacdNotes) expect(n).not.toContain("引けの値段が出てから判定します");
    for (const n of EN.alerts.stockmacdNotes) expect(n).not.toContain("once the closing price is out");
  });
});

// ---- v41: the bars the fade's tests stand on -------------------------------------------------------------------------
//
// 2,200 15-minute bars of a US share on New York's sessions (9:30 … 15:45 local, 26 a weekday, daylight saving kept:
// the first opens 13:30 UTC in summer and 14:30 in winter), a slow wave, quicker ones and a drift, rounded to the cent
// as the chart draws a US share. A bar opens at the close before it and has no wick. A Tokyo share's bars are the same
// wave in yen (a tenth of a yen, as the chart draws a Tokyo share), 22 a weekday stamped 9:00 … 11:15 and 12:30 … 15:15
// JST (00:00 … 02:15 and 03:30 … 06:15 UTC; the 11:15 bar ends at the lunch break, the 15:15 one at 15:30). Under the
// fade's rule each holds 24 entries, found below with the shared code.
// v53 (every share on its 1-hour bars): the same closes by index on the 1-hour grid, as Yahoo's `60m` answer gives them
// (docs §8.141; the US rows v40's): New York 9:30, 10:30 … 14:30 and 15:30 (ending at the close, 16:00), seven a
// weekday; Tokyo stamped 9:00, 10:00, 11:00 (ending at the lunch break, 11:30), 12:00 (12:30-13:00), 13:00, 14:00 and
// 15:00 (ending at the closing auction, 15:30) JST, seven a weekday. The first day starts part way (New York at its
// 12:30 bar, Tokyo at its 10:00 bar), so that the bars v41 to v52's scenarios stood on, the same entries by index, fall
// where those scenarios need them (a BUY and a SELL inside New York's session, a SELL at its last bar; a BUY before
// Tokyo's lunch break, a SELL inside its session, a BUY at its last bar)
const SYM = "AAPL";
const N = 2200;
// the bars of a weekday on the 1-hour grid, from slot `from` of the first day (New York's opens are minutes after 9:30
// local, found by the time of day there as the 15-minute bars' were, localOf; Tokyo's after 9:00 JST, 00:00 UTC)
const hourGrid = (sym: string, opens: readonly number[], from: number): number[] => {
  const out: number[] = [];
  for (let day = Date.UTC(2025, 5, 2), first = true; out.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const open0 = sym.endsWith(".T") ? day : localOf(sym, day + 13.5 * H).min === 9 * 60 + 30 ? day + 13.5 * H : day + 14.5 * H;
    for (const m of opens.slice(first ? from : 0)) if (out.length < N) out.push(open0 + m * MIN);
    first = false;
  }
  return out;
};
const US_OPENS = [0, 60, 120, 180, 240, 300, 360];
const JP_OPENS = [0, 60, 120, 180, 240, 300, 360];
const times: number[] = hourGrid(SYM, US_OPENS, 3);
const ends = times.map((t) => stockBarEnd(SYM, t));
const wave = (i: number) => 0.9 * Math.sin(i / 90) + 0.35 * Math.sin(i / 23) + 0.12 * Math.sin(i / 7) + 0.03 * Math.sin(i * 1.9) + 0.0004 * i;
const closes = Array.from({ length: N }, (_, i) => Number((200 + 10 * wave(i)).toFixed(2)));
const openOf = (k: number) => (k > 0 ? closes[k - 1] : closes[k]);
const iso = (ms: number) => new Date(ms).toISOString();
const dt = (ms: number) => iso(ms).slice(0, 19).replace("T", " ");
// (v43) a time in Japan, "YYYY-MM-DD HH:MM"
const jst = (ms: number) => iso(ms + 9 * H).slice(0, 16).replace("T", " ");
const closeOf = (k: number) => ends[k];
// (v53) a bar's end in UTC, "YYYY-MM-DD HH:MM"
const utcEnd = (k: number) => iso(ends[k]).slice(0, 16).replace("T", " ");
const shareBar = (k: number, over: Partial<StockBar> = {}): StockBar => ({
  datetime: dt(times[k]), open: openOf(k), high: Math.max(openOf(k), closes[k]), low: Math.min(openOf(k), closes[k]), close: closes[k],
  open_ms: times[k], end: ends[k], closed: true, ...over,
});
// the closed bars up to bar n, as a read brings them
const closedTo = (n: number): StockBar[] => Array.from({ length: n + 1 }, (_, k) => shareBar(k));
const entryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(closes.slice(i - 599, i + 1));
const TOKYO = (() => {
  const sym = "9432.T";
  const t = hourGrid(sym, JP_OPENS, 1);
  return { sym, times: t, ends: t.map((x) => stockBarEnd(sym, x)), closes: Array.from({ length: N }, (_, i) => Number((3000 + 100 * wave(i)).toFixed(1))) };
})();
const tEntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(TOKYO.closes.slice(i - 599, i + 1));
// v49: TOKYO's bars with the wave one bar on (each close TOKYO's next one), for the session's last bar at 100%: TOKYO's
// own closes gave no entry at a 15:15 bar at 100%. v53: on the 1-hour grid TOKYO's own closes hold a BUY at a 15:00 bar
// (T_LAST); TOKYO1 is kept for the 15-minute bars' record
const TOKYO1 = { ...TOKYO, closes: Array.from({ length: N }, (_, i) => Number((3000 + 100 * wave(i + 1)).toFixed(1))) };
const t1EntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(TOKYO1.closes.slice(i - 599, i + 1));

// the bars the scenarios stand on (each checked below; v41 to v52 on the 15-minute grid, v53 on the 1-hour one, the same
// indices but T_LAST)
const I_BUY = 952; // a BUY (the pane's bottom) inside New York's session (v53: the 12:30 bar of 2025-12-09, ending 13:30)
const I_SELL = 1149; // a SELL (the top) inside the session (v53: the 13:30 bar of 2026-01-16, ending 14:30)
const I_LAST = 1585; // a SELL at a session's last bar (v53: the 15:30 bar of 2026-04-14, ending at 16:00)
const T_LUNCH = 1527; // Tokyo: a BUY at the bar before the lunch break (v53: the 11:00 JST bar of 2026-04-02, ending 11:30)
const T_LAST = 1223; // Tokyo: a BUY at the session's last bar (v53: the 15:00 JST bar of 2026-01-30, ending 15:30; v49 to v52: 1253 on TOKYO1)
const T_MID = 1459; // Tokyo: a SELL inside the session (v53: the 13:00 JST bar of 2026-03-19, ending 14:00)
const T_OPEN = 1903; // Tokyo: a session's first bar whose first price alone reaches the top (v56: the 9:00 JST bar of 2026-06-17, a SELL)
// v43: 4063.T's 1-hour bars, made as TOKYO's on the same wave (about 100 yen, no real price): Tokyo's seven bars a
// weekday, stamped 9:00, 10:00, 11:00 (ending at the lunch break, 11:30), 12:00 (12:30-13:00), 13:00, 14:00 and 15:00
// (ending at the closing auction, 15:30) JST, as docs §8.141 reports Yahoo's 1-hour answer
const HOURLY = (() => {
  const sym = "4063.T";
  const t: number[] = [];
  for (let day = Date.UTC(2025, 5, 2); t.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    for (let k = 0; k < 7 && t.length < N; k++) t.push(day + k * H);
  }
  return { sym, times: t, ends: t.map((x) => stockBarEnd(sym, x)), closes: Array.from({ length: N }, (_, i) => Number((100 + 3 * wave(i)).toFixed(1))) };
})();
const hEntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(HOURLY.closes.slice(i - 599, i + 1));
const H_MID = 1149; // 4063.T: a SELL at the 10:00 JST bar (ending 11:00), 2026-01-16
const H_NOON = 1459; // 4063.T: a SELL at the bar stamped 12:00 JST (12:30-13:00), 2026-03-19
// (v49, at 100%: H_LUNCH and H_LAST new bars; v43 to v48's, at 96%, 1822 on 2026-06-01 and 1329 on 2026-02-20, are no
// entry at 100%)
const H_LUNCH = 1353; // 4063.T: a BUY at the 11:00 JST bar (ending at the lunch break, 11:30), 2026-02-26
const H_LAST = 1462; // 4063.T: a SELL at the 15:00 JST bar (ending at the closing auction, 15:30), 2026-03-19
// v44: 7267.T's 5-minute bars, made on the same wave (about 100 yen, no real price): Tokyo's bars a weekday as Yahoo's
// 5-minute answer of 2026-11-29 was seen (its rows' times only): 9:05 … 11:25, the 11:30 bar (the morning's closing
// auction), 12:30 … 15:20 JST, 65 a day, each ending 5 minutes after it opens (the 15:20 bar at 15:30, stockBarEnd)
const FIVE = (() => {
  const sym = "7267.T";
  const t: number[] = [];
  for (let day = Date.UTC(2026, 8, 1); t.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    for (let k = 0; k < 30 && t.length < N; k++) t.push(day + 5 * MIN + k * 5 * MIN);
    for (let k = 0; k < 35 && t.length < N; k++) t.push(day + 3.5 * H + k * 5 * MIN);
  }
  // (v49: the wave one bar on, each close the next bar's of v44 to v48, so that the bars below are entries at 100%)
  // (v53: ended as 5-minute bars, the chart named: 7267.T is on its 1-hour bars now)
  return { sym, times: t, ends: t.map((x) => stockBarEnd(sym, x, null, "5min")), closes: Array.from({ length: N }, (_, i) => Number((100 + 3 * wave(i + 1)).toFixed(1))) };
})();
const fEntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(FIVE.closes.slice(i - 599, i + 1));
const F_BUY = 952; // 7267.T: a BUY at the 13:30 JST bar (ending 13:35), 2026-09-21
const F_SELL = 885; // 7267.T: a SELL at the 13:20 JST bar (ending 13:25), 2026-09-18 (v44 to v48: 886, the 13:25 bar)
const F_AUCTION = 809; // 7267.T: a BUY at the 11:30 JST bar (the morning's closing auction, ending 11:35), 2026-09-17
// v45: 8306.T's 30-minute bars, made on the same wave (about 100 yen, no real price): Tokyo's bars a weekday as Yahoo's
// 30-minute answer of 2026-11-29 was seen (its rows' times only): 9:00 … 11:00, the 11:30 bar (the morning's closing
// auction), 12:30 … 15:00 JST, 12 a day, each ending 30 minutes after it opens
const THIRTY = (() => {
  const sym = "8306.T";
  const t: number[] = [];
  const opens = [0, 30, 60, 90, 120, 150, 210, 240, 270, 300, 330, 360];
  for (let day = Date.UTC(2025, 9, 1); t.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    for (const m of opens) if (t.length < N) t.push(day + m * MIN);
  }
  // (v53: ended as 30-minute bars, the chart named)
  return { sym, times: t, ends: t.map((x) => stockBarEnd(sym, x, null, "30min")), closes: Array.from({ length: N }, (_, i) => Number((100 + 3 * wave(i)).toFixed(1))) };
})();
const mEntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(THIRTY.closes.slice(i - 599, i + 1));
// v45 (the review of 2026-11-29): the US shares' own charts, made on the same wave (about 100 dollars, no real price):
// MSFT's 30-minute bars, New York 9:30 … 15:30, 13 a weekday, and TSLA's 1-hour bars, 9:30 … 14:30 and the 15:30 bar
// ending at the close (16:00), 7 a weekday, the open found by the time of day in New York as the 15-minute bars' is
// (localOf). Not Yahoo's answer: the 30-minute rows' times of MSFT were looked at on 2026-11-29 (9:30 … 15:30); the
// 1-hour US rows' are v40's (docs §8.141)
const usChart = (sym: string, opens: readonly number[], chart: "30min" | "1h") => {
  const t: number[] = [];
  for (let day = Date.UTC(2025, 9, 1); t.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const first = localOf(sym, day + 13.5 * H).min === 9 * 60 + 30 ? day + 13.5 * H : day + 14.5 * H;
    for (const m of opens) if (t.length < N) t.push(first + m * MIN);
  }
  // (v53: ended as the chart named's bars: MSFT is on its 1-hour bars now)
  return { sym, times: t, ends: t.map((x) => stockBarEnd(sym, x, null, chart)), closes: Array.from({ length: N }, (_, i) => Number((100 + 3 * wave(i)).toFixed(2))) };
};
const US30 = usChart("MSFT", Array.from({ length: 13 }, (_, k) => k * 30), "30min");
const US60 = usChart("TSLA", Array.from({ length: 7 }, (_, k) => k * 60), "1h");
// v41 to v52's 15-minute bars of the scenarios' shares (New York 9:30 … 15:45, 26 a weekday; Tokyo 9:00 … 11:15 and
// 12:30 … 15:15 JST, 22 a weekday), the same closes, ended as 15-minute bars (the chart named): what a `15m` answer
// gives, kept for the code kept for the 15-minute chart (no share is judged on it from v53)
const FIFTEEN = (() => {
  const us: number[] = [];
  const jp: number[] = [];
  for (let day = Date.UTC(2025, 5, 2); us.length < N; day += 24 * H) {
    const wd = new Date(day).getUTCDay();
    if (wd === 0 || wd === 6) continue;
    const first = localOf(SYM, day + 13.5 * H).min === 9 * 60 + 30 ? day + 13.5 * H : day + 14.5 * H;
    for (let k = 0; k < 26 && us.length < N; k++) us.push(first + k * STEP15);
    for (let k = 0; k < 10 && jp.length < N; k++) jp.push(day + k * STEP15);
    for (let k = 0; k < 12 && jp.length < N; k++) jp.push(day + 3.5 * H + k * STEP15);
  }
  return {
    us: { times: us, ends: us.map((x) => stockBarEnd(SYM, x, null, "15min")), closes },
    jp: { times: jp, ends: jp.map((x) => stockBarEnd(TOKYO.sym, x, null, "15min")), closes: TOKYO.closes },
  };
})();
const u30EntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(US30.closes.slice(i - 599, i + 1));
const u60EntryAt = (i: number): FadeEntry | null => fadeCloseEntryAt(US60.closes.slice(i - 599, i + 1));

// v44 (the owner, 2026-11-29: 「ホンダは5分足で判断してメール。」): Honda Motor (7267.T) judged on its 5-minute bars; its
// follow stays its '15min' row
describe("v44 one more share on its own chart: 7267.T on the 5-minute chart (stocks.ts STOCKMACD_CHART_OF)", () => {
  const hm = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;

  it("closes on the 5-minute chart: Tokyo every 5 minutes 9:05 to 11:30 and 12:35 to 15:30 (66), New York 9:35 to 16:00 (78); the 15-minute and 1-hour closes unchanged", () => {
    const every5 = (from: string, to: string) => {
      const [fh, fm] = from.split(":").map(Number);
      const [th, tm] = to.split(":").map(Number);
      const out: string[] = [];
      for (let v = fh * 60 + fm; v <= th * 60 + tm; v += 5) out.push(hm(v));
      return out;
    };
    expect(CLOSES_5M.jp.map(hm)).toEqual([...every5("9:05", "11:30"), ...every5("12:35", "15:30")]);
    expect(CLOSES_5M.jp.length).toBe(30 + 36);
    expect(CLOSES_5M.us.map(hm)).toEqual(every5("9:35", "16:00"));
    expect(CLOSES_5M.us.length).toBe(78);
    expect([CLOSES.us.length, CLOSES.jp.length, CLOSES_1H.us.length, CLOSES_1H.jp.length]).toEqual([26, 22, 7, 7]);
  });

  it("v53: 7267.T (and 8058.T, 9983.T), on the 5-minute chart from v44 (and v45) to v52, is due at its 1-hour closes and the half hour after each, as 4063.T and every share (Monday 2026-11-02, Tokyo UTC+9); no longer at the 5-minute closes", () => {
    // (v44 to v52: 9:05 JST its first close, and every 5 minutes; 382 minutes of the day due)
    expect(stockCloseDue("7267.T", at("2026-11-02T00:05:30Z"))).toBeNull();
    expect(stockCloseDue("7267.T", at("2026-11-02T00:17:00Z"))).toBeNull();
    expect(stockCloseDue("7267.T", at("2026-11-02T01:00:30Z"))).toBe(at("2026-11-02T01:00:00Z"));
    // the 11:30 JST close (the 11:00 bar's end at the lunch break) and its half hour; nothing in the rest of the lunch
    // break, nor at 12:35 JST (v44 to v52: the afternoon's first 5-minute close)
    expect(stockCloseDue("7267.T", at("2026-11-02T02:45:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("7267.T", at("2026-11-02T03:01:00Z"))).toBeNull();
    expect(stockCloseDue("7267.T", at("2026-11-02T03:35:10Z"))).toBeNull();
    expect(stockCloseDue("7267.T", at("2026-11-02T04:00:10Z"))).toBe(at("2026-11-02T04:00:00Z"));
    // 15:30 JST, the closing auction, and its half hour
    expect(stockCloseDue("7267.T", at("2026-11-02T06:31:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockCloseDue("7267.T", at("2026-11-02T07:01:00Z"))).toBeNull();
    // the minutes of the day it is due, 9:00 to 17:00 JST: 4063.T's 215 (v44 to v52: 382)
    for (const sym of ["7267.T", "8058.T", "9983.T"]) {
      let n = 0;
      for (let t = at("2026-11-02T00:00:00Z"); t < at("2026-11-02T08:00:00Z"); t += MIN) {
        expect(stockCloseDue(sym, t), `${sym} ${iso(t)}`).toBe(stockCloseDue("4063.T", t));
        if (stockCloseDue(sym, t) !== null) n++;
      }
      expect(n, sym).toBe(215);
    }
  });

  it("ends 7267.T's bars 5 minutes after they open on the 5-minute chart (the 11:30 auction bar at 11:35) but the 15:20 bar at the closing auction (15:30), or at an earlier session end (v53: the 5-minute chart named, kept for a share given it again); by default its own chart's, the 1-hour one, as 4063.T's; its breaks the 1-hour chart's (v44 to v52: the 11:25 bar's and the 15:20 bar's)", () => {
    for (const [open, end] of [
      ["2026-11-02T00:05:00Z", "2026-11-02T00:10:00Z"],
      ["2026-11-02T02:25:00Z", "2026-11-02T02:30:00Z"],
      ["2026-11-02T02:30:00Z", "2026-11-02T02:35:00Z"],
      ["2026-11-02T03:30:00Z", "2026-11-02T03:35:00Z"],
      ["2026-11-02T06:15:00Z", "2026-11-02T06:20:00Z"],
      // the session's last bar runs to the closing auction (Yahoo's 15:25 row is empty)
      ["2026-11-02T06:20:00Z", "2026-11-02T06:30:00Z"],
    ]) expect(stockBarEnd("7267.T", at(open), null, "5min"), open).toBe(at(end));
    expect(stockBarEnd("8058.T", at("2026-11-02T06:20:00Z"), null, "5min")).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockBarEnd("7267.T", at("2026-11-02T06:20:00Z"), at("2026-11-02T06:22:00Z"), "5min")).toBe(at("2026-11-02T06:22:00Z"));
    // the chart given wins: 7267.T's bars of a `15m` answer end 15 minutes after they open
    expect(stockBarEnd("7267.T", at("2026-11-02T02:15:00Z"), null, "15min")).toBe(at("2026-11-02T02:30:00Z"));
    // v53: its own chart's, the 1-hour one, as 4063.T's
    for (const open of ["2026-11-02T00:00:00Z", "2026-11-02T02:00:00Z", "2026-11-02T03:00:00Z", "2026-11-02T06:00:00Z"]) {
      expect(stockBarEnd("7267.T", at(open)), open).toBe(stockBarEnd("4063.T", at(open)));
      expect(stockBarBreak("7267.T", at(open)), open).toBe(stockBarBreak("4063.T", at(open)));
    }
    expect(stockBarBreak("7267.T", at("2026-11-02T02:00:00Z"))).toBe("lunch");
    expect(stockBarBreak("7267.T", at("2026-11-02T06:00:00Z"))).toBe("close");
    for (const t of ["2026-11-02T00:05:00Z", "2026-11-02T02:15:00Z", "2026-11-02T02:25:00Z", "2026-11-02T02:30:00Z", "2026-11-02T03:30:00Z", "2026-11-02T06:15:00Z", "2026-11-02T06:20:00Z"]) {
      expect(stockBarBreak("7267.T", at(t)), t).toBeNull();
    }
  });

  // A made 5-minute answer of 7267.T in the shape Yahoo's 5-minute answer of 2026-11-29 was seen in (its rows' times and
  // whether a row had a price or volume, no price kept): Tokyo's rows 9:00 … 15:30 every 5 minutes, the 9:00 row empty,
  // an 11:30 row with a price and volume, empty rows 11:35 … 12:25, rows 12:30 … 15:20, an empty 15:25 row and, on the
  // latest session, a 15:30 point of volume 0 (the closing auction). The prices are made up (about 100 yen)
  const honda = (marketIso: string, closingPoint: boolean) => {
    const ts: number[] = [];
    const q = { open: [] as (number | null)[], high: [] as (number | null)[], low: [] as (number | null)[], close: [] as (number | null)[], volume: [] as (number | null)[] };
    let k = 0;
    for (let m = 0; m <= 390; m += 5) {
      const ms = at("2026-11-16T00:00:00Z") + m * MIN;
      const local = 9 * 60 + m;
      const empty = local === 9 * 60 || (local > 11 * 60 + 30 && local < 12 * 60 + 30) || local === 15 * 60 + 25;
      if (local === 15 * 60 + 30) {
        if (!closingPoint) continue;
        ts.push(ms / 1000);
        q.open.push(101.9); q.high.push(101.9); q.low.push(101.9); q.close.push(101.9); q.volume.push(0);
        continue;
      }
      ts.push(ms / 1000);
      if (empty) {
        q.open.push(null); q.high.push(null); q.low.push(null); q.close.push(null); q.volume.push(null);
        continue;
      }
      const c = Number((100 + 0.1 * (k % 17)).toFixed(1));
      k++;
      q.open.push(c - 0.1); q.high.push(c + 0.2); q.low.push(c - 0.2); q.close.push(c); q.volume.push(1000);
    }
    return {
      chart: {
        result: [{
          meta: {
            symbol: "7267.T", gmtoffset: 32400, regularMarketTime: at(marketIso) / 1000,
            currentTradingPeriod: { regular: { start: at("2026-11-16T00:00:00Z") / 1000, end: at("2026-11-16T06:30:00Z") / 1000 } },
          },
          timestamp: ts,
          indicators: { quote: [q] },
        }],
      },
    };
  };

  it("stockBarsOf on 7267.T's `5m` answer: 65 bars (9:05 … 11:30, 12:30 … 15:20), no 9:00, lunch or 15:25 bar, the 15:30 closing point joined to the 15:20 bar; each bar closed once Yahoo has priced at or past its end", () => {
    const got = stockBarsOf("7267.T", honda("2026-11-16T06:30:00Z", true), at("2026-11-16T06:45:00Z"), "5min")!;
    const bars = got.bars;
    expect(bars).toHaveLength(65);
    const jstOfBar = (b: { open_ms: number }) => hm(Math.round(((b.open_ms - at("2026-11-16T00:00:00Z")) / MIN) + 9 * 60));
    expect(jstOfBar(bars[0])).toBe("9:05");
    expect(bars.slice(0, 30).map(jstOfBar).at(-1)).toBe("11:30");
    expect(jstOfBar(bars[30])).toBe("12:30");
    expect(jstOfBar(bars[64])).toBe("15:20");
    for (const b of bars.slice(0, 64)) expect(b.end - b.open_ms, jstOfBar(b)).toBe(5 * MIN);
    expect(bars[64].end - bars[64].open_ms).toBe(10 * MIN);
    // the closing point (volume 0, at the session's end) is the 15:20 bar's close; its high and low take it in
    expect(bars[64].close).toBe(101.9);
    expect(bars[64].high).toBeGreaterThanOrEqual(101.9);
    expect(bars[64].low).toBeLessThanOrEqual(101.9);
    expect(bars.every((b) => b.closed)).toBe(true);
    // at 15:24:59 JST (Yahoo's last trade then: no trade from 15:25 to the auction), the 15:20 bar is not closed: its
    // end, 15:30, has not been priced
    const before = stockBarsOf("7267.T", honda("2026-11-16T06:24:59Z", false), at("2026-11-16T06:40:00Z"), "5min")!;
    expect(before.bars).toHaveLength(65);
    expect(before.bars[64].closed).toBe(false);
    expect(before.bars[63].closed).toBe(true);
    // the close due at 15:30 is done once the 15:20 bar (ending 15:30) is in, so the share is not read again until 16:00;
    // not done while that bar has not closed
    expect(stockSweepOf("7267.T", bars, at("2026-11-16T06:30:00Z"), undefined, at("2026-11-16T06:45:00Z"))).toMatchObject({ done: true, judge: true, fresh: true });
    expect(stockSweepOf("7267.T", before.bars, at("2026-11-16T06:30:00Z"), undefined, at("2026-11-16T06:40:00Z"))).toMatchObject({ done: false });
    // the same answer read as 15-minute bars (the default) would end them on the 15-minute grid: the run passes "5min"
    expect(stockBarsOf("7267.T", honda("2026-11-16T06:30:00Z", true), at("2026-11-16T06:45:00Z"))!.bars[0].end - at("2026-11-16T00:05:00Z")).toBe(15 * MIN);
  });

  it("the made 5-minute bars the run's scenarios stand on (found with the shared code): a BUY at 13:30, a SELL at 13:20 (v49; 13:25 up to v48) and a BUY at the 11:30 auction bar, each with no entry at the bar after", () => {
    expect(FIVE.times).toHaveLength(N);
    expect(jst(FIVE.times[0])).toBe("2026-09-01 09:05");
    for (const [i, side, open] of [[F_BUY, "BUY", "2026-09-21 13:30"], [F_SELL, "SELL", "2026-09-18 13:20"], [F_AUCTION, "BUY", "2026-09-17 11:30"]] as const) {
      expect(fEntryAt(i)?.side, `${i}`).toBe(side);
      expect(jst(FIVE.times[i]), `${i}`).toBe(open);
      expect(FIVE.ends[i] - FIVE.times[i]).toBe(5 * MIN);
      expect(fEntryAt(i + 1), `${i + 1}`).toBeNull();
    }
    expect(stockBarBreak(FIVE.sym, FIVE.times[F_BUY])).toBeNull();
  });
});

describe("v45 the 30-minute chart: 8306.T, 7203.T and MSFT (stocks.ts STOCKMACD_CHART_OF), and the other new shares' charts", () => {
  const hm = (v: number) => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
  const every30 = (from: string, to: string) => {
    const [fh, fm] = from.split(":").map(Number);
    const [th, tm] = to.split(":").map(Number);
    const out: string[] = [];
    for (let v = fh * 60 + fm; v <= th * 60 + tm; v += 30) out.push(hm(v));
    return out;
  };

  it("closes on the 30-minute chart: Tokyo 9:30 to 11:30 and 13:00 to 15:30 (11), New York 10:00 to 16:00 (13); the other charts' closes unchanged", () => {
    expect(CLOSES_30M.jp.map(hm)).toEqual([...every30("9:30", "11:30"), ...every30("13:00", "15:30")]);
    expect(CLOSES_30M.jp.length).toBe(11);
    expect(CLOSES_30M.us.map(hm)).toEqual(every30("10:00", "16:00"));
    expect(CLOSES_30M.us.length).toBe(13);
    expect([CLOSES.us.length, CLOSES.jp.length, CLOSES_1H.us.length, CLOSES_1H.jp.length, CLOSES_5M.us.length, CLOSES_5M.jp.length]).toEqual([26, 22, 7, 7, 78, 66]);
  });

  it("v53: 8306.T and 7203.T (on the 30-minute chart from v45 to v52) are due at their 1-hour closes as 4063.T, MSFT at New York's 1-hour closes as TSLA (Monday 2026-11-02, Tokyo UTC+9, New York UTC-5); no longer at the 30-minute closes", () => {
    // (v45 to v52: 8306.T's first close 9:30 JST, MSFT's 10:00 New York)
    expect(stockCloseDue("8306.T", at("2026-11-02T00:30:10Z"))).toBeNull();
    expect(stockCloseDue("8306.T", at("2026-11-02T01:00:10Z"))).toBe(at("2026-11-02T01:00:00Z"));
    expect(stockCloseDue("8306.T", at("2026-11-02T03:00:00Z"))).toBe(at("2026-11-02T02:30:00Z"));
    expect(stockCloseDue("8306.T", at("2026-11-02T03:01:00Z"))).toBeNull();
    expect(stockCloseDue("8306.T", at("2026-11-02T04:00:10Z"))).toBe(at("2026-11-02T04:00:00Z"));
    expect(stockCloseDue("7203.T", at("2026-11-02T06:31:00Z"))).toBe(at("2026-11-02T06:30:00Z"));
    expect(stockCloseDue("7203.T", at("2026-11-02T07:01:00Z"))).toBeNull();
    // New York 10:30 (15:30 UTC) the first close, 16:00 (21:00 UTC) the last; 10:00 no close now
    expect(stockCloseDue("MSFT", at("2026-11-02T15:00:30Z"))).toBeNull();
    expect(stockCloseDue("MSFT", at("2026-11-02T15:30:30Z"))).toBe(at("2026-11-02T15:30:00Z"));
    expect(stockCloseDue("MSFT", at("2026-11-02T21:30:00Z"))).toBe(at("2026-11-02T21:00:00Z"));
    expect(stockCloseDue("MSFT", at("2026-11-02T21:31:00Z"))).toBeNull();
    for (let t = at("2026-11-02T00:00:00Z"); t < at("2026-11-02T22:00:00Z"); t += 5 * MIN) {
      for (const sym of ["8306.T", "7203.T"]) expect(stockCloseDue(sym, t), `${sym} ${iso(t)}`).toBe(stockCloseDue("4063.T", t));
      expect(stockCloseDue("MSFT", t), `MSFT ${iso(t)}`).toBe(stockCloseDue("TSLA", t));
    }
    // Saturday
    expect(stockCloseDue("8306.T", at("2026-10-31T01:00:00Z"))).toBeNull();
  });

  it("ends the 30-minute bars 30 minutes after they open (Tokyo's 11:30 auction bar at 12:00, its 15:00 bar at the closing auction, New York's 15:30 bar at its close), or at an earlier session end (v53: the 30-minute chart named, kept for a share given it again); the breaks are Tokyo's 11:00 bar (lunch) and 15:00 bar (close), New York's 15:30 bar (close), the 1-hour chart's too", () => {
    for (const [sym, open, end] of [
      ["8306.T", "2026-11-02T00:00:00Z", "2026-11-02T00:30:00Z"],
      ["8306.T", "2026-11-02T02:00:00Z", "2026-11-02T02:30:00Z"],
      ["8306.T", "2026-11-02T02:30:00Z", "2026-11-02T03:00:00Z"],
      ["8306.T", "2026-11-02T03:30:00Z", "2026-11-02T04:00:00Z"],
      ["7203.T", "2026-11-02T06:00:00Z", "2026-11-02T06:30:00Z"],
      ["MSFT", "2026-11-02T14:30:00Z", "2026-11-02T15:00:00Z"],
      ["MSFT", "2026-11-02T20:30:00Z", "2026-11-02T21:00:00Z"],
    ] as const) expect(stockBarEnd(sym, at(open), null, "30min"), `${sym} ${open}`).toBe(at(end));
    // a day that ends early (New York at 13:00 on 2026-11-27, taken as a half day from NYSE's usual calendar): the last
    // 30-minute bar, 12:30, ends at the session's end, which is its own end, and 13:00 is one of the 30-minute closes
    expect(stockBarEnd("MSFT", at("2026-11-27T17:30:00Z"), at("2026-11-27T18:00:00Z"), "30min")).toBe(at("2026-11-27T18:00:00Z"));
    expect(stockBarEnd("MSFT", at("2026-11-27T17:30:00Z"), null, "30min")).toBe(at("2026-11-27T18:00:00Z"));
    expect(CLOSES_30M.us).toContain(13 * 60);
    // v53: MSFT on its 1-hour bars: the 12:30 bar ends an hour on, or at the session's end; 13:00 due on that listed
    // early close all the same (v47's, now every New York share's: the test below)
    expect(stockBarEnd("MSFT", at("2026-11-27T17:30:00Z"))).toBe(at("2026-11-27T18:30:00Z"));
    expect(stockBarEnd("MSFT", at("2026-11-27T17:30:00Z"), at("2026-11-27T18:00:00Z"))).toBe(at("2026-11-27T18:00:00Z"));
    expect(stockCloseDue("MSFT", at("2026-11-27T18:00:30Z"))).toBe(at("2026-11-27T18:00:00Z"));
    expect(stockBarBreak("8306.T", at("2026-11-02T02:00:00Z"))).toBe("lunch");
    expect(stockBarBreak("8306.T", at("2026-11-02T06:00:00Z"))).toBe("close");
    expect(stockBarBreak("MSFT", at("2026-11-02T20:30:00Z"))).toBe("close");
    for (const t of ["2026-11-02T00:00:00Z", "2026-11-02T01:30:00Z", "2026-11-02T02:30:00Z", "2026-11-02T03:30:00Z", "2026-11-02T05:30:00Z"]) {
      expect(stockBarBreak("8306.T", at(t)), t).toBeNull();
    }
    expect(stockBarBreak("MSFT", at("2026-11-02T20:00:00Z"))).toBeNull();
  });

  it("a US half day on the 1-hour chart (Tesla, Meta; v53: every New York share, Apple and NVIDIA on 15-minute bars in v41 to v52, Microsoft on 30-minute bars in v45 to v52, and a searched share in no list): the last bar, 12:30 to 13:00, ends at the session's end; v47: on an early close of US_EARLY_CLOSES 13:00 is due too and the bar is judged at the 13:00 read; on a day that ends at 13:00 but is not listed it is judged at the 13:30 read, some 30 minutes after its close, still fresh (the review of 2026-11-29; the stock notes [5] say so)", () => {
    // v47: NYSE Group's early closes of 2026 to 2028 as a web search quoted them on 2026-11-30 (the release itself not read)
    expect([...US_EARLY_CLOSES]).toEqual(["2026-11-27", "2026-12-24", "2027-11-26", "2028-11-24"]);
    // New York's date, not UTC's: 2026-12-24 runs from 05:00 UTC that day to 05:00 UTC the next (EST)
    expect(usEarlyCloseOn(at("2026-12-24T05:00:00Z"))).toBe(true);
    expect(usEarlyCloseOn(at("2026-12-24T04:59:59Z"))).toBe(false);
    expect(usEarlyCloseOn(at("2026-12-25T04:59:59Z"))).toBe(true);
    expect(usEarlyCloseOn(at("2026-12-23T18:00:00Z"))).toBe(false);
    expect(CLOSES_1H.us.includes(13 * 60)).toBe(false);
    const bar = (o: string, e: string): StockBar => ({ datetime: o, open: 1, high: 1, low: 1, close: 1, open_ms: at(o), end: at(e), closed: true });
    // v53: every New York share is on the 1-hour chart, so every one of them is due at 13:00 on these days: those on it
    // before (TSLA, META), those on other charts in v52 (AAPL and NVDA on 15-minute bars, MSFT on 30-minute bars) and a
    // searched share in no list (XYZ, made up)
    const NY = ["TSLA", "META", "AAPL", "NVDA", "MSFT", "XYZ"];
    // a listed early close (Christmas Eve 2026, New York 13:00 = 18:00 UTC), and 2026-11-27 (listed, the Friday after
    // Thanksgiving)
    for (const day of ["2026-12-24", "2026-11-27"]) {
      const open = at(`${day}T17:30:00Z`);
      const end = at(`${day}T18:00:00Z`);
      for (const sym of NY) {
        expect(stockmacdChartOf(sym), sym).toBe("1h");
        // cut at the session's end (an hour after it opens on a full day)
        expect(stockBarEnd(sym, open, end), sym).toBe(end);
        expect(stockBarEnd(sym, open), sym).toBe(at(`${day}T18:30:00Z`));
        // 13:00 is due (v47), through the half hour after it
        expect(stockCloseDue(sym, end), `${sym} ${day}`).toBe(end);
        for (const t of ["18:00:10", "18:15:00", "18:29:59", "18:30:00"]) expect(stockCloseDue(sym, at(`${day}T${t}Z`)), `${sym} ${day} ${t}`).toBe(t === "18:30:00" ? at(`${day}T18:30:00Z`) : end);
        // the 13:00 read: the 12:30 bar, ended at the session's end, is the newest closed one, judged, fresh, and the close
        // due is done (its end is at the due)
        const bars = [bar(`${day}T16:30:00Z`, `${day}T17:30:00Z`), bar(`${day}T17:30:00Z`, `${day}T18:00:00Z`)];
        const sweep = stockSweepOf(sym, bars, end, at(`${day}T16:30:00Z`), at(`${day}T18:00:10Z`));
        expect(sweep.newest!.open_ms, sym).toBe(open);
        expect(sweep.judge, sym).toBe(true);
        expect(sweep.fresh, sym).toBe(true);
        expect(sweep.done, sym).toBe(true);
        // a read before Yahoo's closing point is in: the 12:30 bar not yet closed, the close due not done (read again)
        const early = stockSweepOf(sym, [bars[0], { ...bars[1], closed: false }], end, at(`${day}T16:30:00Z`), at(`${day}T18:00:05Z`));
        expect(early.done, sym).toBe(false);
        expect(early.judge, sym).toBe(false);
      }
      // (v45 to v52: the 15-minute and 30-minute closes had 13:00 already; v53: AAPL and MSFT are due at 13:00 by v47's
      // list, in the loop above, as every New York share)
      // a Tokyo share on the 1-hour chart is not touched by a US date
      expect(stockmacdChartOf("4063.T")).toBe("1h");
    }
    // a full day: 13:00 is not due on the 1-hour chart (the 12:30 bar ends at 13:30): at 13:00 the due is still the 12:30
    // close, then none until 13:30
    for (const sym of NY) {
      expect(stockCloseDue(sym, at("2026-12-23T18:00:10Z")), sym).toBe(at("2026-12-23T17:30:00Z"));
      expect(stockCloseDue(sym, at("2026-12-23T18:01:00Z")), sym).toBeNull();
      expect(stockCloseDue(sym, at("2026-12-23T18:30:10Z")), sym).toBe(at("2026-12-23T18:30:00Z"));
    }
    // a day that ends at 13:00 but is not listed (2029-11-23, the Friday after Thanksgiving 2029, outside the calendar
    // read): as before v47, the due is still the 12:30 close at 13:00, then none until 13:30, and the 13:30 read judges
    // the 12:30 bar some 30 minutes after its end, still fresh
    const day = "2029-11-23";
    expect(usEarlyCloseOn(at(`${day}T18:00:00Z`))).toBe(false);
    const open = at(`${day}T17:30:00Z`);
    const end = at(`${day}T18:00:00Z`);
    for (const sym of NY) {
      expect(stockBarEnd(sym, open, end), sym).toBe(end);
      expect(stockCloseDue(sym, end), sym).toBe(at(`${day}T17:30:00Z`));
      for (const t of ["18:01:00", "18:15:00", "18:29:59"]) expect(stockCloseDue(sym, at(`${day}T${t}Z`)), `${sym} ${t}`).toBeNull();
      expect(stockCloseDue(sym, at(`${day}T18:30:10Z`)), sym).toBe(at(`${day}T18:30:00Z`));
      const bars = [bar(`${day}T16:30:00Z`, `${day}T17:30:00Z`), bar(`${day}T17:30:00Z`, `${day}T18:00:00Z`)];
      const sweep = stockSweepOf(sym, bars, at(`${day}T18:30:00Z`), at(`${day}T16:30:00Z`), at(`${day}T18:30:10Z`));
      expect(sweep.newest!.open_ms, sym).toBe(open);
      expect(sweep.judge, sym).toBe(true);
      expect(sweep.fresh, sym).toBe(true);
      expect(stockBarFresh({ end }, at(`${day}T18:30:10Z`)), sym).toBe(true);
      expect(stockBarFresh({ end }, end + STOCK_FRESH_MS + 1000), sym).toBe(false);
    }
  });

  // A made 30-minute answer of 8306.T in the shape Yahoo's 30-minute answer of 2026-11-29 was seen in (its rows' times and
  // whether a row had a price or volume, no price kept): Tokyo's rows 9:00 … 11:00, an 11:30 row with a price (the
  // morning's closing auction), an empty 12:00 row, rows 12:30 … 15:00 and, on the latest session, a 15:30 point of
  // volume 0 (the closing auction). The prices are made up (about 100 yen)
  const mufg = (marketIso: string, closingPoint: boolean, upTo = "15:30") => {
    const ts: number[] = [];
    const q = { open: [] as (number | null)[], high: [] as (number | null)[], low: [] as (number | null)[], close: [] as (number | null)[], volume: [] as (number | null)[] };
    const [uh, um] = upTo.split(":").map(Number);
    let k = 0;
    for (let m = 0; m <= 390; m += 30) {
      const local = 9 * 60 + m;
      if (local > uh * 60 + um) break;
      const ms = at("2026-11-16T00:00:00Z") + m * MIN;
      if (local === 15 * 60 + 30) {
        if (!closingPoint) continue;
        ts.push(ms / 1000);
        q.open.push(101.9); q.high.push(101.9); q.low.push(101.9); q.close.push(101.9); q.volume.push(0);
        continue;
      }
      ts.push(ms / 1000);
      if (local === 12 * 60) {
        q.open.push(null); q.high.push(null); q.low.push(null); q.close.push(null); q.volume.push(null);
        continue;
      }
      const c = Number((100 + 0.1 * (k % 7)).toFixed(1));
      k++;
      q.open.push(c - 0.1); q.high.push(c + 0.2); q.low.push(c - 0.2); q.close.push(c); q.volume.push(1000);
    }
    return {
      chart: {
        result: [{
          meta: {
            symbol: "8306.T", gmtoffset: 32400, regularMarketTime: at(marketIso) / 1000,
            currentTradingPeriod: { regular: { start: at("2026-11-16T00:00:00Z") / 1000, end: at("2026-11-16T06:30:00Z") / 1000 } },
          },
          timestamp: ts,
          indicators: { quote: [q] },
        }],
      },
    };
  };

  it("stockBarsOf on 8306.T's `30m` answer: 12 bars (9:00 … 11:00, the 11:30 auction bar, 12:30 … 15:00), no 12:00 bar, the 15:30 closing point joined to the 15:00 bar; the 11:30 auction bar closes only once a later bar is in (Yahoo's last trade stays at 11:30 through lunch), and is then past 45 minutes: never mailed", () => {
    const jstOfBar = (b: { open_ms: number }) => hm(Math.round((b.open_ms - at("2026-11-16T00:00:00Z")) / MIN) + 9 * 60);
    const got = stockBarsOf("8306.T", mufg("2026-11-16T06:30:00Z", true), at("2026-11-16T06:45:00Z"), "30min")!;
    const bars = got.bars;
    expect(bars.map(jstOfBar)).toEqual([...every30("9:00", "11:30"), ...every30("12:30", "15:00")]);
    for (const b of bars) expect(b.end - b.open_ms, jstOfBar(b)).toBe(30 * MIN);
    expect(bars[11].close).toBe(101.9);
    expect(bars.every((b) => b.closed)).toBe(true);
    // the 11:30 close's reads: once the 11:00 bar (ending 11:30) is in, the close is done; the auction bar is not closed
    // (its end, 12:00, not priced: Yahoo's last trade at 11:30 assumed through lunch, not seen) while no later bar is in
    const lunch = stockBarsOf("8306.T", mufg("2026-11-16T02:30:00Z", false, "12:00"), at("2026-11-16T02:59:00Z"), "30min")!;
    expect(lunch.bars.map(jstOfBar)).toEqual([...every30("9:00", "11:30")]);
    expect(lunch.bars.map((b) => b.closed)).toEqual([true, true, true, true, true, false]);
    expect(stockSweepOf("8306.T", lunch.bars, at("2026-11-16T02:30:00Z"), undefined, at("2026-11-16T02:59:00Z"))).toMatchObject({ done: true, judge: true, fresh: true, newest: { open_ms: at("2026-11-16T02:00:00Z") } });
    // the 13:00 close's first reads (Yahoo some 15 minutes behind: its last trade 12:45): the 12:30 bar not closed yet,
    // so the newest closed bar is the auction bar, ended at 12:00 an hour before: judged, not fresh, so no mail
    const after = stockBarsOf("8306.T", mufg("2026-11-16T03:45:00Z", false, "12:30"), at("2026-11-16T04:00:30Z"), "30min")!;
    const sweep = stockSweepOf("8306.T", after.bars, at("2026-11-16T04:00:00Z"), undefined, at("2026-11-16T04:00:30Z"));
    expect(sweep).toMatchObject({ judge: true, fresh: false, done: false });
    expect(jstOfBar(sweep.newest!)).toBe("11:30");
    expect(stockFadeClose("8306.T", sweep.closed, at("2026-11-16T04:00:30Z"))).toEqual({ fresh: false, entry: null });
  });

  it("the rule ids on the 30-minute and 5-minute charts still build (v8 and v7 up to v48, v9 from v49, for the rows written under them); v53: every share of v43 to v52's own charts on '1h' (V45_MAP's), the follow its '15min' row, a 5-, 15- or 30-minute signal refused (v55: the '1h' id the touch rule's v10)", () => {
    expect(signalRuleId({ rule: "stockmacd", interval: "30min" })).toBe(S30_ID);
    expect(signalRuleId({ rule: "stockmacd", interval: "5min" })).toBe(S5_ID);
    expect(signalRuleId({ rule: "stockmacd", interval: "1h" })).toBe(S1H_ID);
    // (v45 to v52: ["1h", "1h", "1h", "5min", "30min", "30min", "30min"])
    expect([...["8035.T", "6861.T", "TSLA"].map(stockmacdChartOf), stockmacdChartOf("9983.T"), ...["8306.T", "7203.T", "MSFT"].map(stockmacdChartOf)]).toEqual(["1h", "1h", "1h", "1h", "1h", "1h", "1h"]);
    for (const [sym, was] of Object.entries(V45_MAP)) {
      expect(isStockmacdJudged(sym, "1h"), sym).toBe(true);
      expect(isStockmacdJudged(sym, was === "1h" ? "15min" : was), sym).toBe(false);
      expect(signalRuleId({ rule: "stockmacd", interval: stockmacdChartOf(sym) }), sym).toBe(S1H_ID);
    }
    expect(isStockmacdJudged("8306.T", "30min")).toBe(false);
    expect(isStockmacdJudged("8306.T", "15min")).toBe(false);
    expect(isStockmacdJudged("9432.T", "30min")).toBe(false);
    // the follow stays the '15min' row
    expect(isStockmacdChart("8306.T", "15min")).toBe(true);
    expect(isStockmacdChart("8306.T", "30min")).toBe(false);
    expect(isStockmacdChart("8306.T", "1h")).toBe(false);
  });

  it("v53: 8306.T's and MSFT's mails on the 1-hour chart (v45 to v52: on their 30-minute chart, 「30分足」 / \"30-minute\", item 10 the share's own chart chosen on 2026-11-29): 「1時間足」 / \"1-hour\", item 8 Tokyo's 1-hour sentence and the US sentence, item 10 every share on 1-hour bars (2026-12-11, not measured; v55: and sending during the bar, 2026-12-17, not measured); their 30-minute signals, and 9983.T's 5-minute one, refused", () => {
    const sig = (sym: string, iv: string, openIso: string, len: number) =>
      fadeSignal("stockmacd", sym, iv, fEntryAt(F_BUY)!, { openMs: at(openIso), closeMs: at(openIso) + len, close: 100.5, price: 100.5 });
    const ja = renderStockMail(sig("8306.T", "1h", "2026-11-16T04:00:00Z", H), "ja");
    // (v49 to v54: 「…100%で確定（株の MACD）」 and 「判定した足: 2026-11-16 14:00（日本時間）に確定した1時間足」)
    expect(ja.subject).toBe("【Sextant】三菱UFJフィナンシャル・グループ（8306.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(ja.text).toContain("足: 2026-11-16 13:00〜14:00（日本時間）の1時間足。見た時: 2026-11-16 14:00（日本時間）");
    expect(ja.text).toContain(ITEM8_TOKYO_1H_JA);
    expect(ja.text).toContain(ITEM10_1H_JA);
    for (const no of [ITEM8_TOKYO_1H_V54_JA, ITEM10_1H_V54_JA, "判定した足:"]) expect(ja.text, no).not.toContain(no);
    for (const no of ["30分足", "2026-11-29", "ほかの株は", "15分足"]) expect(ja.text, no).not.toContain(no);
    const en = renderStockMail(sig("8306.T", "1h", "2026-11-16T04:00:00Z", H), "en");
    expect(en.subject).toBe("[Sextant] Mitsubishi UFJ Financial Group (8306.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(en.text).toContain(ITEM8_TOKYO_1H_EN);
    expect(en.text).toContain(ITEM10_1H_EN);
    for (const no of [ITEM8_TOKYO_1H_V54_EN, ITEM10_1H_V54_EN, "Bar judged:"]) expect(en.text, no).not.toContain(no);
    for (const no of ["30-minute", "2026-11-29", "the other shares", "15-minute"]) expect(en.text, no).not.toContain(no);
    const us = renderStockMail(sig("MSFT", "1h", "2026-11-16T18:30:00Z", H), "ja");
    expect(us.subject).toBe("【Sextant】マイクロソフト（MSFT）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    // (v53 and v54: 「このメールは、足の確定の後の読み込みで判定して送ります（…）。」)
    expect(us.text).toContain(`\n\n${ITEM8_US_JA}\n\n`);
    expect(us.text).not.toContain("このメールは、足の確定の後の読み込みで判定して送ります");
    expect(us.text).toContain(ITEM10_1H_JA);
    // Tesla on its 1-hour chart as before; Fast Retailing on its 1-hour chart now
    expect(renderStockMail(sig("TSLA", "1h", "2026-11-16T15:30:00Z", H), "ja").subject).toBe("【Sextant】テスラ（TSLA）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(renderStockMail(sig("9983.T", "1h", "2026-11-16T04:00:00Z", H), "en").subject).toBe("[Sextant] Fast Retailing (9983.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    // a share's signal off its chart is refused: the 30-minute signals of 8306.T and MSFT, 9983.T's 5-minute one,
    // 9432.T's 30-minute and 8306.T's 15-minute ones
    for (const [sym, iv, len] of [["8306.T", "30min", 30], ["MSFT", "30min", 30], ["9983.T", "5min", 5], ["9432.T", "30min", 30], ["8306.T", "15min", 15]] as const) {
      for (const lang of ["ja", "en"] as const) expect(() => renderStockMail(sig(sym, iv, "2026-11-16T04:30:00Z", len * MIN), lang), `${sym} ${iv}`).toThrow(`the stock MACD email: ${sym} is not judged on "${iv}" (its chart is 1h)`);
    }
  });

  // v54 (the owner, 2026-12-11: 「やっぱり金は30分足で判断して」): only gold's fade moved (to its 30-minute bars); the
  // shares' mails were v53's byte for byte. The digests (sha-256 of the subject, a newline and the text, the first 16
  // hex digits) were taken from v53's code (f0ee979's indicators.ts and stocks.ts) on these same signals: eight shares
  // (four Tokyo ones, one at the lunch break, one at the closing auction; four US ones, one at New York's last bar), a
  // BUY and a SELL each, ja and en, on their 1-hour bars (the made wave's entries, no real price).
  // v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。」, not
  // measured first): every share's mail is rewritten for the touch rule (the subject's 「…100%に届きました」 / "reached
  // 100%", item 2 the bar by its open and end and the moment seen, items 3 to 5, 8, 9 and 10; stockTextJa / stockTextEn
  // above write them out), so none of these 32 mails is v53's any more. V53_SHARE_MAILS is kept as the record of v53's
  // and v54's mails; V55_SHARE_MAILS are the digests of v55's code on the same signals (each seen at its bar's end, as
  // a read right at the close catches the bar up)
  it("v55: the shares' mails are rewritten for the touch rule, none v53's or v54's (the digests of v55's code; v54's were v53's byte for byte, kept as the record)", () => {
    const V53_SHARE_MAILS: Record<string, string> = {
      "4063.T BUY ja": "3fcaf71d69e90db5", "4063.T BUY en": "4a6a709c91b0b0d2", "4063.T SELL ja": "958f3d8823a58aa4", "4063.T SELL en": "a75ef0f2815c5618",
      "7203.T BUY ja": "f6dc00f65c6ddc33", "7203.T BUY en": "f5ec521698fb6f52", "7203.T SELL ja": "c7c3fbf0b7141c40", "7203.T SELL en": "062976ee3bb5d077",
      "8306.T BUY ja": "0865ae26c6081bee", "8306.T BUY en": "efd340eededf162f", "8306.T SELL ja": "c6ff16f218fa5e7d", "8306.T SELL en": "86ddcaa31f683b48",
      "9983.T BUY ja": "ac1e7e87143b90f1", "9983.T BUY en": "40e8d160b440621f", "9983.T SELL ja": "30e9ae4530f70c1b", "9983.T SELL en": "1f24816923ac6f55",
      "AAPL BUY ja": "292af8796f424fb6", "AAPL BUY en": "e1c0b5afd40d0a44", "AAPL SELL ja": "763ceb66ac5e1f59", "AAPL SELL en": "d2ace3a9ed7eed75",
      "TSLA BUY ja": "0ac802cde1af75a8", "TSLA BUY en": "9e01107179b89a07", "TSLA SELL ja": "67eccacf142301c3", "TSLA SELL en": "de021fe64923b9c5",
      "MSFT BUY ja": "05dc90def4bfb1da", "MSFT BUY en": "461e4b63785c182a", "MSFT SELL ja": "c89e41391c8cb1aa", "MSFT SELL en": "ee7d433a428df483",
      "NVDA BUY ja": "c47502f0590cb476", "NVDA BUY en": "84368dc1a1bff243", "NVDA SELL ja": "2adde922e27dbc8c", "NVDA SELL en": "35762ca711883211",
    };
    const V55_SHARE_MAILS: Record<string, string> = {
      "4063.T BUY ja": "5194d728261f4e8f", "4063.T BUY en": "58195d46e9a12121", "4063.T SELL ja": "fa88080dc487309a", "4063.T SELL en": "e48f9e6c3ce4a8fe",
      "7203.T BUY ja": "3cdb8d72fd4835e8", "7203.T BUY en": "82e7f293500ed20a", "7203.T SELL ja": "521c4a5071ae7427", "7203.T SELL en": "07930a703dbdb6a5",
      "8306.T BUY ja": "e2427d0412af1139", "8306.T BUY en": "81c812914e4e2fee", "8306.T SELL ja": "e5646f03734df5a1", "8306.T SELL en": "bfece91b5671c6a5",
      "9983.T BUY ja": "0e3c458a39c2d501", "9983.T BUY en": "8df3e66f09a5722b", "9983.T SELL ja": "9cfe9758df92c192", "9983.T SELL en": "61021094635a6b11",
      "AAPL BUY ja": "e6c9c87b88ca4a13", "AAPL BUY en": "d0e96dce022c6079", "AAPL SELL ja": "9e556a885db5a7f8", "AAPL SELL en": "2e7f5571ffc6c11c",
      "TSLA BUY ja": "3aa20a41985132ed", "TSLA BUY en": "2f4e5f927003589e", "TSLA SELL ja": "f4ccf6fdabb93438", "TSLA SELL en": "f41a87123837d243",
      "MSFT BUY ja": "51de8510d9976a18", "MSFT BUY en": "b4d13293c98ca3e7", "MSFT SELL ja": "3f377e3a8eefaefb", "MSFT SELL en": "c5d5acb50dd0c074",
      "NVDA BUY ja": "a9d183b5fb47916c", "NVDA BUY en": "9553d2b2e7faefa7", "NVDA SELL ja": "bf381456d0c5cd76", "NVDA SELL en": "fe9f1c36d4d64d74",
    };
    const digest = (m: { subject: string; text: string }) => createHash("sha256").update(`${m.subject}\n${m.text}`).digest("hex").slice(0, 16);
    const cases: Array<[string, string]> = [
      ["4063.T", "2026-11-16T04:00:00Z"],
      ["7203.T", "2026-11-16T02:00:00Z"],
      ["8306.T", "2026-11-16T06:00:00Z"],
      ["9983.T", "2026-11-16T00:00:00Z"],
      ["AAPL", "2026-11-16T18:30:00Z"],
      ["TSLA", "2026-11-16T20:30:00Z"],
      ["MSFT", "2026-11-16T14:30:00Z"],
      ["NVDA", "2026-11-16T16:30:00Z"],
    ];
    const got: Record<string, string> = {};
    for (const [sym, open] of cases) {
      const o = at(open);
      for (const i of [F_BUY, F_SELL]) {
        const sig = fadeSignal("stockmacd", sym, "1h", fEntryAt(i)!, { openMs: o, closeMs: stockBarEnd(sym, o, null, "1h"), close: 100.5, price: 100.5 });
        for (const lang of ["ja", "en"] as const) got[`${sym} ${sig.side} ${lang}`] = digest(renderStockMail(sig, lang));
        // the words, as stockTextJa / stockTextEn write them out (4063.T and AAPL, whose names the tests above give)
        const md = mdOf(sig.side === "SELL" ? sig.fade!.top : sig.fade!.bottom);
        if (sym === "4063.T") {
          expect(renderStockMail(sig, "ja").text).toBe(stockTextJa(sig, "信越化学工業（4063.T、東証）", md, yenJa));
          expect(renderStockMail(sig, "en").text).toBe(stockTextEn(sig, "Shin-Etsu Chemical (4063.T, Tokyo)", md, yenEn));
        }
        if (sym === "AAPL") {
          expect(renderStockMail(sig, "ja").text).toBe(stockTextJa(sig, "アップル（AAPL、米国）", Math.max(2, md), usdJa));
          expect(renderStockMail(sig, "en").text).toBe(stockTextEn(sig, "Apple (AAPL, US)", Math.max(2, md), usdEn));
        }
      }
    }
    expect(got).toEqual(V55_SHARE_MAILS);
    // (the signals are a BUY and a SELL, so the 32 digests are all there)
    expect(Object.keys(got)).toHaveLength(32);
    // none of them is v53's (and v54's) mail
    for (const k of Object.keys(V53_SHARE_MAILS)) expect(got[k], k).not.toBe(V53_SHARE_MAILS[k]);
  });
});

describe("v41 the share bars the fade's tests stand on (found with the shared code)", () => {
  it("v53: are New York's seven 1-hour bars a weekday and Tokyo's seven (v41 to v52: their 26 and 22 15-minute bars, FIFTEEN), each ending as stockBarEnd says, and hold SELLs and BUYs inside a session, at a session's last bar and before Tokyo's lunch", () => {
    expect(times.every((t) => {
      const l = localOf(SYM, t);
      return l.wd >= 1 && l.wd <= 5 && l.min >= 9 * 60 + 30 && l.min <= 15 * 60 + 30 && (l.min - 30) % 60 === 0;
    })).toBe(true);
    expect(TOKYO.times.every((t) => {
      const l = localOf(TOKYO.sym, t);
      return l.wd >= 1 && l.wd <= 5 && l.min % 60 === 0 && l.min >= 9 * 60 && l.min <= 15 * 60;
    })).toBe(true);
    // an hour a bar, but New York's 15:30 bar (ending at 16:00) and Tokyo's 11:00 and 15:00 bars (ending at 11:30 and
    // 15:30), half an hour (the first day starts at New York's 12:30 bar and Tokyo's 10:00 bar)
    expect(ends.map((e, k) => (e - times[k]) / MIN).slice(4, 11)).toEqual([60, 60, 60, 60, 60, 60, 30]);
    expect(TOKYO.ends.map((e, k) => (e - TOKYO.times[k]) / MIN).slice(6, 13)).toEqual([60, 60, 30, 60, 60, 60, 30]);
    // (the 15-minute bars kept: 15 minutes a bar, as v41 to v52's scenarios stood on)
    expect(FIFTEEN.us.ends.every((e, k) => e - FIFTEEN.us.times[k] === STEP15)).toBe(true);
    expect(FIFTEEN.jp.ends.every((e, k) => e - FIFTEEN.jp.times[k] === STEP15)).toBe(true);
    const found = (cl: number[]) => {
      const out: string[] = [];
      for (let i = 599; i < N; i++) {
        const e = fadeCloseEntryAt(cl.slice(i - 599, i + 1));
        if (e) out.push(`${i}:${e.side}`);
      }
      return out;
    };
    const us = found(closes);
    // v49, at 100%: 31 entries, 13 SELLs (up to v48, at 96%: 24 and 11; more at 100%: a line that is the edge, then one
    // close not, then the edge again enters again)
    expect(us).toHaveLength(31);
    expect(us.filter((x) => x.endsWith(":SELL"))).toHaveLength(13);
    // the yen wave is the dollar wave scaled: the same entries
    expect(found(TOKYO.closes)).toEqual(us);
    for (const [i, side, zside] of [[I_BUY, "BUY", "bottom"], [I_SELL, "SELL", "top"], [I_LAST, "SELL", "top"]] as const) {
      expect(entryAt(i), `bar ${i}`).toMatchObject({ side, zside });
      // the bar before is not at 100% on that side, the bar after no entry (no entry while the line stays at 100%)
      expect(entryAt(i - 1), `bar ${i - 1}`).toBeNull();
      expect(entryAt(i + 1), `bar ${i + 1}`).toBeNull();
    }
    for (const [i, side] of [[T_LUNCH, "BUY"], [T_MID, "SELL"], [T_LAST, "BUY"]] as const) {
      expect(tEntryAt(i), `Tokyo bar ${i}`).toMatchObject({ side });
      expect(tEntryAt(i - 1), `Tokyo bar ${i - 1}`).toBeNull();
    }
    // (v49 to v52: T_LAST 1253 on TOKYO1, the wave one bar on, TOKYO's own closes giving no entry at a 15:15 bar)
    expect(t1EntryAt(1253)).toMatchObject({ side: "BUY", zside: "bottom" });
    expect(TOKYO1.closes.slice(0, N - 1)).toEqual(TOKYO.closes.slice(1));
    // where they are in the session: inside it, a session's last bar, Tokyo's
    expect([I_BUY, I_SELL, I_LAST].map((k) => dt(times[k]))).toEqual(["2025-12-09 17:30:00", "2026-01-16 18:30:00", "2026-04-14 19:30:00"]);
    expect([I_BUY, I_SELL, I_LAST].map((k) => stockBarBreak(SYM, times[k]))).toEqual([null, null, "close"]);
    expect([I_BUY, I_SELL, I_LAST].map((k) => utcEnd(k))).toEqual(["2025-12-09 18:30", "2026-01-16 19:30", "2026-04-14 20:00"]);
    expect([T_LUNCH, T_LAST, T_MID].map((k) => dt(TOKYO.times[k]))).toEqual(["2026-04-02 02:00:00", "2026-01-30 06:00:00", "2026-03-19 04:00:00"]);
    expect([T_LUNCH, T_LAST, T_MID].map((k) => jst(TOKYO.ends[k]))).toEqual(["2026-04-02 11:30", "2026-01-30 15:30", "2026-03-19 14:00"]);
    expect([T_LUNCH, T_LAST, T_MID].map((k) => stockBarBreak(TOKYO.sym, TOKYO.times[k]))).toEqual(["lunch", "close", null]);
  });

  it("v43: 4063.T's 1-hour bars are Tokyo's seven a weekday, each ending as stockBarEnd says, and hold SELLs and BUYs inside a session, at the bar stamped 12:00, before the lunch break and at the session's last bar", () => {
    expect(HOURLY.times.every((t) => {
      const l = localOf(HOURLY.sym, t);
      return l.wd >= 1 && l.wd <= 5 && l.min % 60 === 0 && l.min >= 9 * 60 && l.min <= 15 * 60;
    })).toBe(true);
    // 60 minutes a bar but the 11:00 and the 15:00 JST bars, 30
    expect(HOURLY.ends.map((e, k) => (e - HOURLY.times[k]) / MIN).slice(0, 7)).toEqual([60, 60, 30, 60, 60, 60, 30]);
    for (const [i, side, zside] of [[H_MID, "SELL", "top"], [H_NOON, "SELL", "top"], [H_LUNCH, "BUY", "bottom"], [H_LAST, "SELL", "top"]] as const) {
      expect(hEntryAt(i), `bar ${i}`).toMatchObject({ side, zside });
      expect(hEntryAt(i - 1), `bar ${i - 1}`).toBeNull();
    }
    expect([H_MID, H_NOON, H_LUNCH, H_LAST].map((k) => dt(HOURLY.times[k]))).toEqual(["2026-01-16 01:00:00", "2026-03-19 03:00:00", "2026-02-26 02:00:00", "2026-03-19 06:00:00"]);
    expect([H_MID, H_NOON, H_LUNCH, H_LAST].map((k) => jst(HOURLY.ends[k]))).toEqual(["2026-01-16 11:00", "2026-03-19 13:00", "2026-02-26 11:30", "2026-03-19 15:30"]);
    expect([H_MID, H_NOON, H_LUNCH, H_LAST].map((k) => stockBarBreak(HOURLY.sym, HOURLY.times[k]))).toEqual([null, null, "lunch", "close"]);
  });
});

describe("v41 the fade on a share, judged at closes (stocks.ts stockFadeClose; spec 3.3)", () => {
  it("the entry at the newest closed bar's close while the bar ended at most 45 minutes ago; an older bar, or one not ended, is not judged", () => {
    expect(STOCK_FRESH_MS).toBe(45 * MIN);
    const closed = closedTo(I_BUY);
    const e = entryAt(I_BUY)!;
    expect(e).toMatchObject({ side: "BUY", zside: "bottom" });
    // a minute after it ended: the shared code's entry on the 600 closed bars ending at the bar (older bars not read)
    expect(stockFadeClose(SYM, closed, closeOf(I_BUY) + MIN)).toEqual({ fresh: true, entry: e });
    expect(stockFadeClose(SYM, closed.slice(-600), closeOf(I_BUY) + MIN)).toEqual({ fresh: true, entry: e });
    // 45 minutes after it ended still; a millisecond later not, and not before it ended
    expect(stockFadeClose(SYM, closed, closeOf(I_BUY) + 45 * MIN)).toEqual({ fresh: true, entry: e });
    expect(stockFadeClose(SYM, closed, closeOf(I_BUY) + 45 * MIN + 1)).toEqual({ fresh: false, entry: null });
    expect(stockFadeClose(SYM, closed, closeOf(I_BUY) - 1)).toEqual({ fresh: false, entry: null });
    expect(stockBarFresh(shareBar(I_BUY), closeOf(I_BUY))).toBe(true);
    expect(stockBarFresh(shareBar(I_BUY), closeOf(I_BUY) + 45 * MIN + 1)).toBe(false);
    // a close with no entry; a SELL at the top
    expect(stockFadeClose(SYM, closedTo(I_BUY + 1), closeOf(I_BUY + 1) + MIN)).toEqual({ fresh: true, entry: null });
    expect(stockFadeClose(SYM, closedTo(I_SELL), closeOf(I_SELL) + MIN)).toEqual({ fresh: true, entry: entryAt(I_SELL) });
    // fewer than 600 closed bars: no entry
    expect(stockFadeClose(SYM, closed.slice(-599), closeOf(I_BUY) + MIN)).toEqual({ fresh: true, entry: null });
    // a symbol the rule is not offered on (v42: not of a share's shape; IBM is one now), or no closed bar: nothing
    expect(stockFadeClose("ibm", closed, closeOf(I_BUY) + MIN)).toEqual({ fresh: false, entry: null });
    expect(stockFadeClose(SYM, [], closeOf(I_BUY) + MIN)).toEqual({ fresh: false, entry: null });
    // a session's last bar is judged by its own end (16:00 New York), half an hour after it opened on the 1-hour chart
    // (v41 to v52: 15 minutes, on the 15-minute chart)
    expect(closeOf(I_LAST)).toBe(times[I_LAST] + 30 * MIN);
    expect(stockFadeClose(SYM, closedTo(I_LAST), closeOf(I_LAST) + MIN)).toEqual({ fresh: true, entry: entryAt(I_LAST) });
    expect(stockFadeClose(SYM, closedTo(I_LAST), closeOf(I_LAST) + 45 * MIN + 1).fresh).toBe(false);
  });
});

// ---- v41: the signal, its row, the mail (spec 3.4, 4.1, 4.2 and 4.4) ------------------------------------------------

// a share's fade signal as the run makes it (index.ts stockFade): the bar's open and end, its close, the price in its
// close, on the rule's chart (STOCKMACD_INTERVALS: the 15-minute one). v53: on the share's own chart, the 1-hour one
// for every share (stockmacdChartOf); `iv` another chart, for a signal the mail refuses
const usSig = (i: number, iv: string = stockmacdChartOf(SYM)): IndicatorSignal =>
  fadeSignal("stockmacd", SYM, iv, entryAt(i)!, { openMs: times[i], closeMs: closeOf(i), close: closes[i], price: closes[i] });
// (v49: T_LAST's on TOKYO1, `S`; v53: on TOKYO's own 1-hour bars)
const tokyoSig = (i: number, S: typeof TOKYO = TOKYO, iv: string = stockmacdChartOf(S.sym)): IndicatorSignal =>
  fadeSignal("stockmacd", S.sym, iv, fadeCloseEntryAt(S.closes.slice(i - 599, i + 1))!, { openMs: S.times[i], closeMs: S.ends[i], close: S.closes[i], price: S.closes[i] });

describe("v41 the share's signal and its row (spec 3.4)", () => {
  it("the signal: the bar's open and end, its close, the line and the pane's edges unrounded, the price in its close, no stop, no target", () => {
    const e = entryAt(I_BUY)!;
    const s = usSig(I_BUY);
    expect(s).toMatchObject({
      rule: "stockmacd", pair: SYM, interval: "1h", side: "BUY", barTime: iso(times[I_BUY]), closedAt: iso(times[I_BUY] + STEP), close: closes[I_BUY], sl: null, tps: null,
    });
    expect(s.fade).toEqual({ zside: "bottom", m: e.z.m, top: e.z.top, bottom: e.z.bottom, share0: e.share0, price: closes[I_BUY] });
    expect(s.fade!.share0).toBeGreaterThanOrEqual(FADE_SHARE);
    expect(usSig(I_SELL).fade).toMatchObject({ zside: "top", price: closes[I_SELL] });
  });

  it("the row: the bar's open, its end, the side, the price in (the bar's close), no stop and no target, the fade's id; the record's tag", () => {
    // (v53: on the 1-hour chart, under its id, v9; v41 to v52: the 15-minute chart's)
    expect(signalRow(usSig(I_BUY))).toEqual({
      bar_time: iso(times[I_BUY]), closed_at: iso(closeOf(I_BUY)), side: "BUY", entry: closes[I_BUY], stop: null, target: null, rule: S1H_ID,
    });
    // a session's last bar and Tokyo's bar before lunch close half an hour after they open on the 1-hour chart (v41 to
    // v52: 15 minutes, as every bar of the 15-minute chart): the row's closed_at is the bar's own end (stockBarEnd)
    expect(signalRow(usSig(I_LAST))).toEqual({
      bar_time: iso(times[I_LAST]), closed_at: iso(times[I_LAST] + 30 * MIN), side: "SELL", entry: closes[I_LAST], stop: null, target: null, rule: S1H_ID,
    });
    expect(signalRow(tokyoSig(T_LUNCH))).toEqual({
      bar_time: iso(TOKYO.times[T_LUNCH]), closed_at: iso(TOKYO.times[T_LUNCH] + 30 * MIN), side: "BUY", entry: TOKYO.closes[T_LUNCH], stop: null, target: null, rule: S1H_ID,
    });
    // (a '15min' signal's row, which no run writes now, under the 15-minute chart's id)
    expect(signalRow(usSig(I_BUY, "15min")).rule).toBe(S15_ID);
    expect([usSig(I_BUY), usSig(I_SELL)].map(rideSignalTag)).toEqual(["stockmacd:BUY", "stockmacd:SELL"]);
  });
});

// The spec's sentences (research/macdfade15min-prod-spec.md 4.4; those it keeps from research/macdfade1h-prod-spec.md
// 4.4), as written there
const ITEM6_JA = "利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。";
const ITEM6_EN = "There is no take-profit price and no stop price. That is how this rule is built; it is not advice to hold without a stop.";
const ITEM7_JA = "メールはこの1通だけです。このあと、この合図について知らせは送りません。同じチャート・同じ向きに前の合図があっても、次の合図は送ります。";
const ITEM7_EN = "This is the only email: nothing more is sent about this signal. A later signal on the same chart and side is sent too, whatever came before it.";
const ITEM8_US_V54_JA = "このメールは、足の確定の後の読み込みで判定して送ります（読み込みで判定するのは、その時に確定している一番新しい足だけです。確定から45分を過ぎた足は送りません。実際に何分で届くかは測っていません）。";
const ITEM8_US_V54_EN = "This email is judged and sent at a read after the bar closes (a read judges only the newest bar closed by then; a bar more than 45 minutes past its close is not sent; how long it takes to arrive has not been measured).";
const ITEM8_TOKYO_JA = "東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、このメールは足が確定してから15分ほど後に判定して送ります（15分足で実際に何分後になるかは、まだ測っていません）。";
const ITEM8_TOKYO_EN = "Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so this email is judged and sent some 15 minutes after the bar closed (how many minutes on 15-minute bars has not been measured yet).";
const ITEM8_ARRIVE_V54_JA = "届いた時の値段は、上の終値と違うことがあります（その差は測っていません）。";
const ITEM8_ARRIVE_V54_EN = "The price when it arrives may differ from the close above (the difference has not been measured).";
const ITEM9_JA = "株では測っていません。";
const ITEM9_EN = "Not measured on shares.";
const ITEM10_JA =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・株を15分足で判定すること・MACD の枠を15分足の新しい120本にすること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この枠は、アプリの15分足のチャートの枠と同じです。";
const ITEM10_EN =
  "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, judging shares on 15-minute bars, the MACD pane of the newest 120 15-minute bars, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. That pane is the same as the app's 15-minute chart's.";
const BREAK_V54_JA = "この足の終値では、次に市場が開くまで売買できません。";
const BREAK_V54_EN = "At this bar's close nothing can be traded until the market opens again.";
// item 11 (stocks.ts's Yahoo source line, the app link, how to stop, the disclaimer), without the closing-price
// sentence (「取引時間の最後の足は、引けの値段で判定します。」 / "; a session's last bar is judged on its closing price"):
// spec 3.3 item 6's closing-price condition does not hold today (its describe above)
const ITEM11_JA = "足と値段は Yahoo Finance の公開データ（公式の配信ではないため、止まることがあります）で、アプリの株のチャートと同じです。注文の前にアプリで最新の状態を確認してください。\nhttps://fx-tactical.jp/";
const ITEM11_EN = "The bars and the price are Yahoo Finance's public data (not an official feed; it may stop), the same as the app's stock chart. Check the latest state in the app before you place an order:\nhttps://fx-tactical.jp/";
const STOP_JA = "この通知を止めるには、アプリの「設定」→「メール通知」の「株の MACD」でチェックを外してください。\n本メールは参考情報であり、投資助言ではありません。取引の最終判断はご自身の責任で行ってください。";
const STOP_EN = "To stop these emails, open Settings → Email alerts in the app and untick the share under Stock MACD.\nThis is reference information, not investment advice. Every trading decision is your own.";
// research/macdfade96-spec.md 6.1's two patterns: no text asserts that a price recovers (spec 4.1)
const COME_BACK_JA = /(必ず|いずれ|きっと|そのうち|やがて)[^。]{0,8}戻|戻ってく|戻ってき|戻るはず|戻ります/;
const COME_BACK_EN =
  /\b(always|will|surely|certainly|eventually)\s+(come|comes|go|goes)\s+back\b|\b(always|will|surely|certainly|eventually)\s+(return|returns|recover|recovers)\b|\bcomes?\s+back\s+(eventually|in\s+the\s+end)\b/i;

// how the mail writes the MACD numbers: `md` decimals, the chart's minus (U+2212)
const num = (v: number, md: number) => v.toFixed(md).replace(/^-/, "−");
const jstOf = (ms: number) => iso(ms + 9 * H).slice(0, 16).replace("T", " ");
const utcOf = (ms: number) => iso(ms).slice(0, 16).replace("T", " ");

describe("v41 the share's email, word for word (spec 4.2 and 4.4; v53: every share's on the 1-hour chart; v55: the touch rule's words, sent the moment the line reaches 100% during the bar)", () => {
  // v55: a signal seen while its bar formed (`minute` minutes into the bar; its end the bar's own, stockBarEnd), the price
  // the latest as read; usSig and tokyoSig are seen at the bar's end (closedAt the end, no barEnd: the mail takes the
  // moment seen as the end), as a read right at the close catches the bar up
  const formingOf = (s: IndicatorSignal, minute: number, price: number): IndicatorSignal => {
    const open = Date.parse(s.barTime);
    return { ...s, closedAt: iso(open + minute * MIN), fade: { ...s.fade!, price, barEnd: iso(stockBarEnd(s.pair, open)) } };
  };
  it("a US share's BUY in Japanese: the share and its market, the 1-hour bar by its open and end and when it was seen, the line reaching 100% of the BOTTOM (by the bar's low, so far while it formed) with the bar before not, the numbers, the price when seen, no take-profit and no stop price, one email, its own timing (every minute of the session and 30 minutes after), not measured, whose choices (sending during the bar, 2026-12-17; every share on 1-hour bars, 2026-12-11; neither measured), the source, how to stop", () => {
    const s = usSig(I_BUY);
    const f = s.fade!;
    expect(s.interval).toBe("1h");
    const mail = renderIndicatorMail(s, "ja");
    expect(mail).toEqual(renderStockMail(s, "ja"));
    // (v49 to v54: 「…100%で確定（株の MACD）」)
    expect(mail.subject).toBe("【Sextant】アップル（AAPL）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    // the bar opened 2025-12-09 17:30 UTC (12:30 in New York) and closed 18:30 UTC, 03:30 the next day in Japan
    expect(jstOf(closeOf(I_BUY))).toBe("2025-12-10 03:30");
    expect(mail.text).toBe(stockTextJa(s, "アップル（AAPL、米国）", 2, usdJa));
    // item 2, 3 and 5 written out (v40 to v54: 「判定した足: …に確定した1時間足」, 「この足の終わりで…100%以上…でした」,
    // 「この足の終値: …」)
    expect(mail.text).toContain("\n\n足: 2025-12-10 02:30〜03:30（日本時間）の1時間足。見た時: 2025-12-10 03:30（日本時間）\n");
    expect(mail.text).toContain("\nこの足の安値（足の途中ではその時までの安値）で、青い線（MACD）が、新しい120本（1時間足）の MACD の枠の下の端（青い線・オレンジの線・棒の一番低い所）の100%（0の線から測って）に届きました。一つ前の足の終わりでは、100%に届いていませんでした。下の端なので、逆張りの買い（BUY）の合図です。足の確定を待たずに、届いたのを最初に見た読み込みで送っています（足の途中の読み込みで見なかった時は、足の確定の後に、確定した安値で見ます）。足の終わりでは、青い線がもう100%にないことがあります（どれくらいあるかは測っていません）。\n");
    expect(mail.text).toContain(`\nMACD = ${num(f.m, 2)}、枠の下の端 = ${num(f.bottom, 2)}（その100% = ${num(FADE_SHARE * f.bottom, 2)}）\n見た時の値段: ${closes[I_BUY].toFixed(2)}ドル（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です）\n\n`);
    for (const no of ["判定した足:", "この足の終値:", "100%以上", "で確定（株の MACD）", ITEM8_US_V54_JA, ITEM10_1H_V54_JA]) expect(mail.text, no).not.toContain(no);
    // below zero the minus is the chart's
    expect(f.bottom).toBeLessThan(0);
    expect(mail.text).toMatch(/\nMACD = −\d/);
    expect(mail.text).not.toContain("= -");
    // a BUY on a share is no short sale, and a bar inside the session says nothing of the market shutting
    for (const no of ["空売り", "東証", "市場が開くまで", "次に開くまで"]) expect(mail.text, no).not.toContain(no);
    expect(mail.html).toContain("株の MACD");
    expect(mail.html).toContain('<a href="https://fx-tactical.jp/">https://fx-tactical.jp/</a>');
    // v55: seen while the bar formed (20 minutes in), its price the latest then
    const fm = formingOf(s, 20, 230.12);
    expect(renderStockMail(fm, "ja").text).toBe(stockTextJa(fm, "アップル（AAPL、米国）", 2, usdJa));
    expect(renderStockMail(fm, "ja").text).toContain("\n\n足: 2025-12-10 02:30〜03:30（日本時間）の1時間足。見た時: 2025-12-10 02:50（日本時間）\n");
    expect(renderStockMail(fm, "ja").text).toContain("\n見た時の値段: 230.12ドル（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です）\n");
    // v41 to v52's mail of this share, on the 15-minute chart, is refused (the run neither reads nor judges it there)
    expect(() => renderStockMail(usSig(I_BUY, "15min"), "ja")).toThrow('the stock MACD email: AAPL is not judged on "15min" (its chart is 1h)');
    expect(() => renderIndicatorMail(usSig(I_BUY, "15min"), "en")).toThrow('the stock MACD email: AAPL is not judged on "15min" (its chart is 1h)');
  });

  it("a US share's BUY in English", () => {
    const s = usSig(I_BUY);
    const f = s.fade!;
    const mail = renderIndicatorMail(s, "en");
    // (v49 to v54: "the MACD line closed at 100% of the bottom")
    expect(mail.subject).toBe("[Sextant] Apple (AAPL) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(utcOf(closeOf(I_BUY))).toBe("2025-12-09 18:30");
    expect(mail.text).toBe(stockTextEn(s, "Apple (AAPL, US)", 2, usdEn));
    expect(mail.text).toContain("\nBar: the 1-hour bar from 2025-12-09 17:30 to 18:30 UTC (2025-12-10 02:30 to 03:30 JST); seen at 2025-12-09 18:30 UTC (2025-12-10 03:30 JST)\n");
    expect(mail.text).toContain(`\nMACD = ${num(f.m, 2)}, the pane's bottom = ${num(f.bottom, 2)} (100% of it = ${num(FADE_SHARE * f.bottom, 2)})\nPrice when seen: $${closes[I_BUY].toFixed(2)} (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then)\n\n`);
    for (const no of ["short sale", "Tokyo", "opens again", "Bar judged:", "This bar's close:", "closed at 100%", ITEM8_US_V54_EN, ITEM10_1H_V54_EN]) expect(mail.text, no).not.toContain(no);
    const fm = formingOf(s, 20, 230.12);
    expect(renderStockMail(fm, "en").text).toBe(stockTextEn(fm, "Apple (AAPL, US)", 2, usdEn));
  });

  it("a US share's SELL at a session's last bar, Japanese and English: the TOP, a short sale (subject and first line), the price when seen, and that nothing can be traded after it until the market opens again (v55: seen after its end, or, seen while it formed, that trading stops at its end)", () => {
    const s = usSig(I_LAST);
    const f = s.fade!;
    expect(f.top).toBeGreaterThan(0);
    // the bar opened 2026-04-14 15:30 New York and closed at 16:00 (20:00 UTC, 05:00 the next day in Japan)
    expect(utcOf(closeOf(I_LAST))).toBe("2026-04-14 20:00");
    const ja = renderIndicatorMail(s, "ja");
    expect(ja.subject).toBe("【Sextant】アップル（AAPL）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
    expect(ja.text).toBe(stockTextJa(s, "アップル（AAPL、米国）", 2, usdJa));
    expect(ja.text).toContain(`\n見た時の値段: ${closes[I_LAST].toFixed(2)}ドル（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です）\n${BREAK_JA}\n\n`);
    expect(ja.text.startsWith("アップル（AAPL、米国）の1時間足で、MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。\n\n足: 2026-04-15 04:30〜05:00（日本時間）の1時間足。")).toBe(true);
    const en = renderIndicatorMail(s, "en");
    expect(en.subject).toBe("[Sextant] Apple (AAPL) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)");
    expect(en.text).toBe(stockTextEn(s, "Apple (AAPL, US)", 2, usdEn));
    expect(en.text).toContain(`\nPrice when seen: $${closes[I_LAST].toFixed(2)} (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then)\n${BREAK_EN}\n\n`);
    for (const no of [BREAK_V54_JA, BREAK_ON_JA]) expect(ja.text, no).not.toContain(no);
    for (const no of [BREAK_V54_EN, BREAK_ON_EN]) expect(en.text, no).not.toContain(no);
    // seen while the last bar formed: trading stops at its end
    const fm = formingOf(s, 10, 101.5);
    expect(renderStockMail(fm, "ja").text).toContain(`\n見た時の値段: 101.50ドル（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です）\n${BREAK_ON_JA}\n\n`);
    expect(renderStockMail(fm, "en").text).toContain(`\nPrice when seen: $101.50 (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then)\n${BREAK_ON_EN}\n\n`);
    expect(renderStockMail(fm, "ja").text).toBe(stockTextJa(fm, "アップル（AAPL、米国）", 2, usdJa));
    expect(renderStockMail(fm, "en").text).toBe(stockTextEn(fm, "Apple (AAPL, US)", 2, usdEn));
    // a SELL inside the session: the short sale, and no line of the market shutting
    const mid = usSig(I_SELL);
    const midJa = renderIndicatorMail(mid, "ja");
    expect(midJa.subject).toBe("【Sextant】アップル（AAPL）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
    expect(midJa.text).toContain("MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。\n\n");
    expect(midJa.text).toContain(`\n見た時の値段: ${closes[I_SELL].toFixed(2)}ドル（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です）\n\n${ITEM6_JA}`);
    for (const no of [BREAK_JA, BREAK_ON_JA, BREAK_V54_JA]) expect(midJa.text, no).not.toContain(no);
    for (const no of [BREAK_EN, BREAK_ON_EN, BREAK_V54_EN]) expect(renderIndicatorMail(mid, "en").text, no).not.toContain(no);
  });

  it("a Tokyo share's BUY at the 11:00 bar, before the lunch break, Japanese and English: yen, its market, the bar by its open and end (11:30), the lunch break as a break, Yahoo's delay measured on the 1-hour reads (a touch seen some 15 minutes after the price got there) in place of the US sentence", () => {
    const s = tokyoSig(T_LUNCH);
    const f = s.fade!;
    const md = mdOf(f.bottom);
    expect(s.interval).toBe("1h");
    // a Tokyo share in a tenth of a yen: the edge has more than two significant digits in one decimal
    expect(Math.abs(f.bottom)).toBeGreaterThan(1);
    expect(md).toBe(1);
    expect(jstOf(TOKYO.ends[T_LUNCH])).toBe("2026-04-02 11:30");
    const ja = renderIndicatorMail(s, "ja");
    expect(ja.subject).toBe("【Sextant】NTT（9432.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(ja.text).toBe(stockTextJa(s, "NTT（9432.T、東証）", md, yenJa));
    expect(ja.text).toContain("\n\n足: 2026-04-02 11:00〜11:30（日本時間）の1時間足。見た時: 2026-04-02 11:30（日本時間）\n");
    expect(ja.text).toContain(`\n見た時の値段: ${TOKYO.closes[T_LUNCH].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n`);
    expect(ja.text).toContain(`\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
    const en = renderIndicatorMail(s, "en");
    expect(en.subject).toBe("[Sextant] NTT (9432.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(en.text).toBe(stockTextEn(s, "NTT (9432.T, Tokyo)", md, yenEn));
    expect(en.text).toContain(`\nPrice when seen: ${TOKYO.closes[T_LUNCH].toFixed(1)} yen (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then; Tokyo's prices come about 15 minutes late)\n${BREAK_EN}\n\n`);
    // v41 to v52's mail of this share, on the 15-minute chart, is refused
    expect(() => renderStockMail(tokyoSig(T_LUNCH, TOKYO, "15min"), "ja")).toThrow('the stock MACD email: 9432.T is not judged on "15min" (its chart is 1h)');
  });

  it("a Tokyo share's BUY at the session's last bar (15:00, ending 15:30) and a SELL at a bar inside the session (13:00, ending 14:00): the break only where trading stops; a SELL a short sale", () => {
    const last = renderIndicatorMail(tokyoSig(T_LAST), "ja");
    expect(last.subject).toBe("【Sextant】NTT（9432.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(last.text.startsWith("NTT（9432.T、東証）の1時間足で、MACD の逆張りの買い（BUY）の合図が出ました。\n\n足: 2026-01-30 15:00〜15:30（日本時間）の1時間足。見た時: 2026-01-30 15:30（日本時間）\n")).toBe(true);
    expect(last.text).toContain(`\n見た時の値段: ${TOKYO.closes[T_LAST].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n${ITEM6_JA}\n\n${ITEM7_JA}\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
    const lastEn = renderIndicatorMail(tokyoSig(T_LAST), "en");
    expect(lastEn.subject).toBe("[Sextant] NTT (9432.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(lastEn.text).toContain(`\nPrice when seen: ${TOKYO.closes[T_LAST].toFixed(1)} yen (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then; Tokyo's prices come about 15 minutes late)\n${BREAK_EN}\n\n${ITEM6_EN}`);
    // the 13:00 bar ends at 14:00: trading goes on; a SELL is a short sale
    const mid = renderIndicatorMail(tokyoSig(T_MID), "ja");
    expect(mid.subject).toBe("【Sextant】NTT（9432.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
    expect(mid.text).toContain("MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。\n\n足: 2026-03-19 13:00〜14:00（日本時間）の1時間足。見た時: 2026-03-19 14:00（日本時間）\n");
    expect(mid.text).toContain(`\n見た時の値段: ${TOKYO.closes[T_MID].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n\n${ITEM6_JA}`);
    for (const no of [BREAK_JA, BREAK_ON_JA, BREAK_V54_JA]) expect(mid.text, no).not.toContain(no);
    for (const no of [BREAK_EN, BREAK_ON_EN, BREAK_V54_EN]) expect(renderIndicatorMail(tokyoSig(T_MID), "en").text, no).not.toContain(no);
  });

  it("item 8, each kind's timing (v55): a US share read about once a minute through its session and 30 minutes after it, a Tokyo share likewise through both parts of its session with Yahoo's delay (a touch seen some 15 minutes after the price got there); each read judging the bar forming and the newest closed bar (45 minutes); how long the mail takes not measured; the arrival price; none says 「数分後」 / \"a few minutes\" or a pair's reads; item 9 the touch rule not measured anywhere; item 10 names sending during the bar (2026-12-17) and every share on 1-hour bars (2026-12-11), neither measured", () => {
    const us = [usSig(I_BUY), usSig(I_SELL), usSig(I_LAST)];
    const jp = [tokyoSig(T_LUNCH), tokyoSig(T_LAST), tokyoSig(T_MID)];
    expect(STOCK_TOUCH_TAIL_MS).toBe(30 * MIN);
    expect(STOCK_FRESH_MS).toBe(45 * MIN);
    for (const s of us) {
      const ja = renderIndicatorMail(s, "ja").text;
      const en = renderIndicatorMail(s, "en").text;
      expect(ja).toContain(`\n\n${ITEM8_US_JA}\n\n`);
      expect(en).toContain(`\n\n${ITEM8_US_EN}\n\n`);
      expect(ja).toContain("実際に何分で届くかは測っていません");
      expect(en).toContain("How long the email takes to arrive has not been measured");
      expect(ja).not.toContain(ITEM8_TOKYO_1H_JA);
      expect(en).not.toContain(ITEM8_TOKYO_1H_EN);
    }
    for (const s of jp) {
      const ja = renderIndicatorMail(s, "ja").text;
      const en = renderIndicatorMail(s, "en").text;
      expect(ja).toContain(`\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
      expect(en).toContain(`\n\n${ITEM8_TOKYO_1H_EN}\n\n`);
      expect(ja).not.toContain(ITEM8_US_JA);
      expect(en).not.toContain(ITEM8_US_EN);
      // v41 to v52's 15-minute sentence (its minutes on 15-minute bars not measured yet) is in no mail
      expect(ja).not.toContain(ITEM8_TOKYO_JA);
      expect(en).not.toContain(ITEM8_TOKYO_EN);
    }
    for (const s of [...us, ...jp]) {
      const ja = renderIndicatorMail(s, "ja").text;
      const en = renderIndicatorMail(s, "en").text;
      for (const no of ["数分後", "3分後", "直後・1分後・3分後", "週末の止まっている時間", "約15分後に送っています"]) expect(ja, no).not.toContain(no);
      for (const no of ["a few minutes", "1 and 3 minutes", "weekend pause", "sent about 15 minutes after"]) expect(en, no).not.toContain(no);
      // v53 and v54's items 8 (judged at the reads after the close) in none
      for (const no of [ITEM8_US_V54_JA, ITEM8_TOKYO_1H_V54_JA, ITEM8_ARRIVE_V54_JA]) expect(ja, no).not.toContain(no);
      for (const no of [ITEM8_US_V54_EN, ITEM8_TOKYO_1H_V54_EN, ITEM8_ARRIVE_V54_EN]) expect(en, no).not.toContain(no);
      // item 9: not measured, the touch rule not measured anywhere, and no number of any study
      expect(ja).toContain(`\n\n${ITEM9_V55_JA}\n\n`);
      expect(en).toContain(`\n\n${ITEM9_V55_EN}\n\n`);
      // item 10 (v55): the owner is named for 100%, sending during the bar (2026-12-17, not measured), the fade side
      // (shares included) and no take-profit or stop price; then for judging every share on 1-hour bars (2026-12-11,
      // not measured); the pane the newest 120 bars of the 1-hour chart. Not v53 and v54's (judging at the close), nor
      // v41 to v52's (the shares' 15-minute bars and pane), nor v43 to v52's of a share on a chart of its own
      expect(ja).toContain(`\n\n${ITEM10_1H_JA}\n\n`);
      expect(en).toContain(`\n\n${ITEM10_1H_EN}\n\n`);
      for (const no of [ITEM10_1H_V54_JA, ITEM10_JA, ITEM10_1H_V43_JA]) expect(ja, no.slice(0, 30)).not.toContain(no);
      for (const no of [ITEM10_1H_V54_EN, ITEM10_EN, ITEM10_1H_V43_EN]) expect(en, no.slice(0, 30)).not.toContain(no);
      for (const no of ["ほかの株は", "株を15分足で判定すること", "15分足の新しい120本", "足の確定で判定すること"]) expect(ja, no).not.toContain(no);
      for (const no of ["the other shares are judged", "judging shares on 15-minute bars", "120 15-minute bars", "judging at the bar's close"]) expect(en, no).not.toContain(no);
      // item 11: Yahoo's source line, the app link, how to stop under 「株の MACD」 / "Stock MACD", the disclaimer
      expect(ja.endsWith(`\n\n${ITEM11_JA}\n\n${STOP_JA}`)).toBe(true);
      expect(en.endsWith(`\n\n${ITEM11_EN}\n\n${STOP_EN}`)).toBe(true);
      // no 「15分足」 / "15-minute" left in a share's mail (v53)
      expect(ja).not.toContain("15分足");
      expect(en).not.toContain("15-minute");
    }
    // v55's item 10: the touch rule's day and that it was not measured, then v53's sentence of the chart every share is
    // judged on, its day and that it was not measured
    expect(ITEM10_1H_JA).toContain("100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・");
    expect(ITEM10_1H_JA).toContain("すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。");
    expect(ITEM10_1H_EN).toContain("Judging every share on 1-hour bars is the app owner's choice too (2026-12-11; not measured).");
    expect(ITEM10_1H_JA).toBe(ITEM10_1H_V54_JA.replace("100%・足の確定で判定すること・", "100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・"));
    expect(ITEM10_1H_EN).toBe(ITEM10_1H_V54_EN.replace("100%, judging at the bar's close, ", "100%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (2026-12-17; not measured), "));
    expect(STOCKMACD_DEFAULT_CHART).toBe("1h");
    expect(STOCKMACD_DEFAULT_CHOSEN).toBe("2026-12-11");
    // v41 to v52's item 10, kept as the record of research/macdfade15min-prod-spec.md 4.4 item 10 (corrected at its
    // third review): no 「も」 / "too" (under per pair four of the fade's six charts were 1-hour); the item as the spec
    // writes it, its lines joined
    expect(ITEM10_JA.split("アプリのオーナーが決めたものです。")[0]).toContain("・株を15分足で判定すること・MACD の枠を15分足の新しい120本にすること・");
    expect(ITEM10_JA).not.toContain("株も");
    expect(ITEM10_EN).not.toContain(" too,");
    const spec44 = readFileSync("research/macdfade15min-prod-spec.md", "utf8").split("\n");
    const i10 = spec44.findIndex((l) => l.startsWith("10. (rewritten; :326 / en :302) 「"));
    expect(i10).toBeGreaterThan(0);
    const item10 = spec44.slice(i10, i10 + 6).map((l) => l.trim());
    // (v49: the spec's 96%, the item's 100%)
    expect(item10.join("")).toContain(`「${ITEM10_JA.replace("100%・", "96%・")}」`);
    expect(item10.join(" ")).toContain(`"${ITEM10_EN.replace("100%, ", "96%, ")}"`);
    expect(ITEM10_JA.split("アプリのオーナーが決めたものです。")[1]).toBe("この枠は、アプリの15分足のチャートの枠と同じです。");
    expect(ITEM10_EN.split("are the app owner's choices.")[0]).toContain(", judging shares on 15-minute bars, the MACD pane of the newest 120 15-minute bars,");
    expect(ITEM10_EN.split("are the app owner's choices.")[1]).toBe(" That pane is the same as the app's 15-minute chart's.");
    // not the pairs' and gold's item 10 (which names judging the email on 15-minute bars as the owner's)
    for (const t of [ITEM10_JA, ITEM10_1H_V54_JA, ITEM10_1H_JA]) expect(t).not.toContain("メールを15分足で判定すること");
    for (const t of [ITEM10_EN, ITEM10_1H_V54_EN, ITEM10_1H_EN]) expect(t).not.toContain("judging the email on 15-minute bars");
  });

  it("4.1's guards: 「利確」 / \"take profit\" only in item 6 and item 10; 「利確の目安」, \"take-profit level\" never; no price labelled a target or a stop; no text asserts that a price recovers; no number but 100% and the bar's own (v55: the mails seen at the close and while the bar formed alike)", () => {
    // (the patterns are the spec's, character for character; that they catch such a sentence in a share's mail was
    // checked by planting one in stocks.ts: this test failed)
    const spec96 = readFileSync("research/macdfade96-spec.md", "utf8");
    expect(spec96).toContain(`\`/${COME_BACK_JA.source}/\``);
    expect(spec96).toContain(`\`/${COME_BACK_EN.source}/i\``);
    const strip = (t: string, allowed: string[]) =>
      allowed.reduce((x, a) => {
        expect(x, a.slice(0, 30)).toContain(a);
        return x.split(a).join("");
      }, t);
    const sigs = [usSig(I_BUY), usSig(I_SELL), usSig(I_LAST), tokyoSig(T_LUNCH), tokyoSig(T_LAST), tokyoSig(T_MID)];
    for (const s of [...sigs, ...sigs.map((x) => formingOf(x, 12, x.close))]) {
      const ja = renderIndicatorMail(s, "ja");
      const en = renderIndicatorMail(s, "en");
      for (const t of [ja.subject, ja.text, ja.html]) {
        expect(t).not.toContain("利確の目安");
        expect(t).not.toMatch(COME_BACK_JA);
        expect(t).not.toContain("必ず");
        expect(t).not.toContain("戻");
        expect(t).not.toMatch(/(利確|損切り|目標)[^。\n]{0,6}[0-9]/);
      }
      for (const t of [en.subject, en.text, en.html]) {
        expect(t.toLowerCase()).not.toContain("take-profit level");
        expect(t).not.toMatch(COME_BACK_EN);
        expect(t).not.toMatch(/\b(take profit|take-profit|stop|target|TP\d)\s*(price)?\s*[:=]?\s*[0-9]/i);
      }
      expect(strip(ja.text, [ITEM6_JA, ITEM10_1H_JA])).not.toContain("利確");
      const enLeft = strip(en.text, [ITEM6_EN, ITEM10_1H_EN]).toLowerCase();
      expect(enLeft).not.toContain("take profit");
      expect(enLeft).not.toContain("take-profit");
      // no study's numbers (the pairs' measured paragraph is not in a share's mail): every percent is the rule's 100%
      for (const t of [ja.text, en.text]) {
        expect(t.match(/[0-9.,]+%/g)!.every((p) => p === "100%"), t.match(/[0-9.,]+%/g)!.join(" ")).toBe(true);
        for (const no of ["pips", "1,490", "§8.133", "§8.150", "§8.155", "1,696", "99.36", "1,837.40", "22銘柄", "22 shares", "z95of120", "95%", "90%", "2通目", "email 2", "MACD の流れ", "MACD ride"]) {
          expect(t, no).not.toContain(no);
        }
      }
    }
  });

  it("a tiny edge is written to two significant digits, the numbers of a mail alike, from the edge on the fade's side; a signal with no facts is written with dashes", () => {
    const e = entryAt(I_BUY)!;
    const withZ = (zside: "top" | "bottom", z: { m: number; top: number; bottom: number }) =>
      fadeSignal("stockmacd", SYM, stockmacdChartOf(SYM), { ...e, zside, side: zside === "top" ? "SELL" : "BUY", z }, { openMs: times[I_BUY], closeMs: closeOf(I_BUY), close: closes[I_BUY], price: closes[I_BUY] });
    // a top of 0.0126: in a US share's 2 decimals it would read 0.01 three times
    expect(renderStockMail(withZ("top", { m: 0.0126, top: 0.0126, bottom: -2.2 }), "ja").text).toContain("\nMACD = 0.013、枠の上の端 = 0.013（その100% = 0.013）\n");
    // the decimals follow the edge on the fade's side: a SELL's tiny BOTTOM changes nothing, a BUY's does
    expect(renderStockMail(withZ("top", { m: 0.19, top: 0.2, bottom: -1e-9 }), "en").text).toContain("\nMACD = 0.19, the pane's top = 0.20 (100% of it = 0.20)\n");
    expect(renderStockMail(withZ("bottom", { m: -0.0095, top: 0.2, bottom: -0.0097 }), "en").text).toContain("\nMACD = −0.0095, the pane's bottom = −0.0097 (100% of it = −0.0097)\n");
    const bare: IndicatorSignal = { ...usSig(I_SELL), fade: undefined };
    expect(renderStockMail(bare, "ja").text).toContain("\nMACD = —、枠の上の端 = —（その100% = —）\n");
    // (v55: the price when seen, the signal's close where it has no facts; v40 to v54: 「この足の終値: …」)
    expect(renderStockMail(bare, "ja").text).toContain(`\n見た時の値段: ${closes[I_SELL].toFixed(2)}ドル（`);
  });
});

// ---- v43: 4063.T's signal, its row and its mail on the 1-hour chart -------------------------------------------------

// 4063.T's fade signal as the run makes it (index.ts stockFade: the share's own chart, stockmacdChartOf)
const hourSig = (i: number): IndicatorSignal =>
  fadeSignal("stockmacd", HOURLY.sym, stockmacdChartOf(HOURLY.sym), hEntryAt(i)!, { openMs: HOURLY.times[i], closeMs: HOURLY.ends[i], close: HOURLY.closes[i], price: HOURLY.closes[i] });
// its items 8 and 10 (stocks.ts renderStockMail, v43): Yahoo's delay measured on the 1-hour reads, with no "not measured
// yet" clause; the owner's choices with this share's 1-hour bars named as the owner's (2026-11-27) beside the other
// shares' 15-minute ones, and the pane stated as the newest 120 bars of the 1-hour chart
const ITEM8_TOKYO_1H_V54_JA = "東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、このメールは足が確定してから15分ほど後に判定して送ります。";
const ITEM8_TOKYO_1H_V54_EN = "Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so this email is judged and sent some 15 minutes after the bar closed.";
// v43 to v52's (a share on a chart of its own: 4063.T's, chosen 2026-11-27), kept to show no mail carries it now
const ITEM10_1H_V43_JA =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この銘柄を1時間足で判定すること（ほかの株は、銘柄ごとに別の時間足にしたものを除いて、15分足で判定します）も、アプリのオーナーが決めたものです（2026-11-27）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。";
const ITEM10_1H_V43_EN =
  "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging this share on 1-hour bars (the other shares are judged on 15-minute bars, except those given a chart of their own) is the app owner's choice too (2026-11-27). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane.";
// v53 (the owner, 2026-12-11: 「あとすべての判断1時間足にして」): every share on 1-hour bars, the owner's choice of
// 2026-12-11, not measured (stocks.ts STOCKMACD_DEFAULT_CHART, STOCKMACD_DEFAULT_CHOSEN), the pane the 1-hour chart's
const ITEM10_1H_V54_JA =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。";
const ITEM10_1H_V54_EN =
  "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging every share on 1-hour bars is the app owner's choice too (2026-12-11; not measured). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane.";
// v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべて
// それに変えて。」, not measured first; stocks.ts renderStockMail, the touch rule): every share's mail rewritten, the item
// layout kept. Items 8 to 10 written out here, ja and en: item 8 the reads (every minute of the session and 30 minutes
// after each part, the bar forming and the catch-up of the newest closed bar each read; Tokyo's prices about 15 minutes
// late), then the sentences every share's shares; item 9 the touch rule not measured anywhere; item 10 the owner's
// choices, sending during the bar among them (2026-12-17; not measured). The v53 and v54 words above (ITEM8_US_V54_*,
// ITEM8_TOKYO_1H_V54_*, ITEM8_ARRIVE_V54_*, ITEM10_1H_V54_*, BREAK_V54_*) are in no mail from v55
const ITEM8_BOTH_JA = "読み込みのたびに、途中の足（その時までの高値・安値）と、一番新しい確定した足（確定した高値・安値。足の途中で見なかった届きの分。確定から45分を過ぎた足は送りません）を判定します。読み込みと読み込みの間に届いた時は、次の読み込みで見ます（その時までの高値・安値を使うため）。実際に何分で届くかは測っていません。届いた時の値段は、上の値段と違うことがあります（その差は測っていません）。";
const ITEM8_BOTH_EN = "Each read judges the bar forming (its high and low so far) and, once more, the newest closed bar with its final high and low (for a touch no read saw while it formed; a bar more than 45 minutes past its close is not sent). A touch between two reads is seen at the next one, as the bar's high and low so far are used. How long the email takes to arrive has not been measured. The price when it arrives may differ from the price above (the difference has not been measured).";
const ITEM8_US_JA = `この銘柄は、取引の時間（ニューヨークの時刻で 9:30〜16:00。早く終わる日は 13:00 まで）の間と、終わった後の30分間、約1分ごとに読みます。${ITEM8_BOTH_JA}`;
const ITEM8_US_EN = `This share is read about once a minute through its session (New York time 9:30 to 16:00; 13:00 on the days the exchanges close early) and for 30 minutes after it ends. ${ITEM8_BOTH_EN}`;
const ITEM8_TOKYO_1H_JA = `この銘柄は、取引の時間（東京の時刻で 9:00〜11:30・12:30〜15:30）の間と、それぞれ終わった後の30分間、約1分ごとに読みます。東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、届いたのを見るのは、値段がそこに来てから15分ほど後です。${ITEM8_BOTH_JA}`;
const ITEM8_TOKYO_1H_EN = `This share is read about once a minute through its session (Tokyo time 9:00 to 11:30 and 12:30 to 15:30) and for 30 minutes after each part ends. Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so a touch is seen some 15 minutes after the price got there. ${ITEM8_BOTH_EN}`;
const ITEM9_V55_JA = "株では測っていません。足の途中で青い線が端の100%に届いた時点で送るこの決まりは、どこでもまだ測っていません。";
const ITEM9_V55_EN = "Not measured on shares. This rule, sent the moment the MACD line reaches 100% of the pane's edge during the bar, has not been measured anywhere yet.";
const ITEM10_1H_JA =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定を待たずに、足の途中で届いた時点でメールを送ること（2026-12-17。測っていません）・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。すべての株を1時間足で判定することも、アプリのオーナーが決めたものです（2026-12-11。測っていません）。MACD の枠は1時間足の新しい120本で、アプリの1時間足のチャートの枠と同じです。";
const ITEM10_1H_EN =
  "This rule is Sextant's own, not a published indicator. 100%, sending the email the moment the line reaches it during the bar rather than waiting for the bar's close (2026-12-17; not measured), the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging every share on 1-hour bars is the app owner's choice too (2026-12-11; not measured). The MACD pane is the newest 120 bars of the 1-hour chart, the same as the app's 1-hour chart's pane.";
// item 5's sentence at a bar where trading stops (a session's last bar, Tokyo's bar before lunch): seen after its end
// (the catch-up, or Tokyo's late prices), or while it formed
const BREAK_JA = "見た時には、この足はもう終わっていて、次に市場が開くまで売買できません。";
const BREAK_EN = "By the time it was seen this bar had ended, and nothing can be traded until the market opens again.";
const BREAK_ON_JA = "この足の終わりで市場が閉まり、次に開くまで売買できません。";
const BREAK_ON_EN = "Trading stops at this bar's end until the market opens again.";
// v55: a share's whole mail as the code words it, from the signal (its bar's open; its end, fade.barEnd, else the moment
// seen; the moment seen, closedAt; the price when seen), the share as the first line names it (`on`), the MACD numbers'
// decimals (`md`) and the price as the mail writes it (`money`)
const stockTextJa = (s: IndicatorSignal, on: string, md: number, money: (v: number) => string) => {
  const f = s.fade!;
  const sell = s.side === "SELL";
  const jp = s.pair.endsWith(".T");
  const open = Date.parse(s.barTime);
  const seen = Date.parse(s.closedAt);
  const end = f.barEnd !== undefined ? Date.parse(f.barEnd) : seen;
  const edge = sell ? f.top : f.bottom;
  const e = sell ? "上" : "下";
  const ex = sell ? "高値" : "安値";
  const sideJ = sell ? "売り（SELL）" : "買い（BUY）";
  const brk = stockBarBreak(s.pair, open) !== null;
  return [
    `${on}の1時間足で、MACD の逆張りの${sideJ}の合図が出ました。${sell ? "株の売りは空売りです。" : ""}`,
    [
      `足: ${jstOf(open)}〜${jstOf(end).slice(11)}（日本時間）の1時間足。見た時: ${jstOf(seen)}（日本時間）`,
      `この足の${ex}（足の途中ではその時までの${ex}）で、青い線（MACD）が、新しい120本（1時間足）の MACD の枠の${e}の端（青い線・オレンジの線・棒の${sell ? "一番高い" : "一番低い"}所）の100%（0の線から測って）に届きました。一つ前の足の終わりでは、100%に届いていませんでした。${e}の端なので、逆張りの${sideJ}の合図です。足の確定を待たずに、届いたのを最初に見た読み込みで送っています（足の途中の読み込みで見なかった時は、足の確定の後に、確定した${ex}で見ます）。足の終わりでは、青い線がもう100%にないことがあります（どれくらいあるかは測っていません）。`,
      `MACD = ${num(f.m, md)}、枠の${e}の端 = ${num(edge, md)}（その100% = ${num(FADE_SHARE * edge, md)}）`,
      `見た時の値段: ${money(f.price)}（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です${jp ? "。東証の値段は約15分遅れです" : ""}）`,
      ...(brk ? [seen >= end ? BREAK_JA : BREAK_ON_JA] : []),
    ].join("\n"),
    ITEM6_JA,
    ITEM7_JA,
    jp ? ITEM8_TOKYO_1H_JA : ITEM8_US_JA,
    ITEM9_V55_JA,
    ITEM10_1H_JA,
    ITEM11_JA,
    STOP_JA,
  ].join("\n\n");
};
const stockTextEn = (s: IndicatorSignal, on: string, md: number, money: (v: number) => string) => {
  const f = s.fade!;
  const sell = s.side === "SELL";
  const jp = s.pair.endsWith(".T");
  const open = Date.parse(s.barTime);
  const seen = Date.parse(s.closedAt);
  const end = f.barEnd !== undefined ? Date.parse(f.barEnd) : seen;
  const edge = sell ? f.top : f.bottom;
  const e = sell ? "top" : "bottom";
  const ex = sell ? "high" : "low";
  const side = sell ? "SELL" : "BUY";
  const brk = stockBarBreak(s.pair, open) !== null;
  return [
    `A MACD fade ${side} signal on ${on}, 1-hour chart.${sell ? " A SELL on a share is a short sale." : ""}`,
    [
      `Bar: the 1-hour bar from ${utcOf(open)} to ${utcOf(end).slice(11)} UTC (${jstOf(open)} to ${jstOf(end).slice(11)} JST); seen at ${utcOf(seen)} UTC (${jstOf(seen)} JST)`,
      `During this bar the MACD line (blue) reached 100% of the ${e} of the MACD pane of the newest 120 bars (1-hour) (the ${sell ? "highest" : "lowest"} of the blue line, the orange line and the bars), measured from the zero line, with the bar's ${ex} (so far, while it formed) as its price. At the close of the bar before, it was below 100%. It is the ${e}, so this is a fade ${side} signal. This email is sent at the first read that sees it, without waiting for the bar to close (a touch no read saw while the bar formed is seen after its close, by its final ${ex}); at the bar's close the line may no longer be at 100% (how often has not been measured).`,
      `MACD = ${num(f.m, md)}, the pane's ${e} = ${num(edge, md)} (100% of it = ${num(FADE_SHARE * edge, md)})`,
      `Price when seen: ${money(f.price)} (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then${jp ? "; Tokyo's prices come about 15 minutes late" : ""})`,
      ...(brk ? [seen >= end ? BREAK_EN : BREAK_ON_EN] : []),
    ].join("\n"),
    ITEM6_EN,
    ITEM7_EN,
    jp ? ITEM8_TOKYO_1H_EN : ITEM8_US_EN,
    ITEM9_V55_EN,
    ITEM10_1H_EN,
    ITEM11_EN,
    STOP_EN,
  ].join("\n\n");
};
// the price as the mails write it: a US share's in dollars (2 decimals), a Tokyo share's in yen (a tenth)
const usdJa = (v: number) => `${v.toFixed(2)}ドル`;
const usdEn = (v: number) => `$${v.toFixed(2)}`;
const yenJa = (v: number) => `${v.toFixed(1)}円`;
const yenEn = (v: number) => `${v.toFixed(1)} yen`;
// the MACD numbers' decimals as the mail writes them (stocks.ts macdText: a tenth of a yen, or more for a small edge)
const mdOf = (edge: number) => Math.min(20, Math.max(1, 1 - Math.floor(Math.log10(Math.abs(edge)))));

describe("v43 4063.T on the 1-hour chart: its signal, its row and its mail, word for word, ja and en", () => {
  it("the signal is on '1h' and its row carries '1h' and the v6 id; the bar's own end; the price in its close; no stop and no target", () => {
    const s = hourSig(H_MID);
    expect(s).toMatchObject({ rule: "stockmacd", pair: "4063.T", interval: "1h", side: "SELL", barTime: iso(HOURLY.times[H_MID]), closedAt: iso(HOURLY.times[H_MID] + H), close: HOURLY.closes[H_MID], sl: null, tps: null });
    expect(signalRow(s)).toEqual({
      bar_time: iso(HOURLY.times[H_MID]), closed_at: iso(HOURLY.ends[H_MID]), side: "SELL", entry: HOURLY.closes[H_MID], stop: null, target: null, rule: S1H_ID,
    });
    // the lunch bar and the session's last bar end half an hour after they open
    expect(signalRow(hourSig(H_LUNCH))).toMatchObject({ closed_at: iso(HOURLY.times[H_LUNCH] + 30 * MIN), side: "BUY", rule: S1H_ID });
    expect(signalRow(hourSig(H_LAST))).toMatchObject({ closed_at: iso(HOURLY.times[H_LAST] + 30 * MIN), side: "SELL", rule: S1H_ID });
    expect(rideSignalTag(s)).toBe("stockmacd:SELL");
    // another share's row (v43 to v52: the 15-minute chart's id) is the same '1h' id now, every share on its 1-hour bars;
    // a '15min' signal's id still builds (S15_ID), for the rows written under it
    expect(signalRow(tokyoSig(T_MID)).rule).toBe(S1H_ID);
    expect(signalRow(usSig(I_BUY)).rule).toBe(S1H_ID);
    expect(signalRow(usSig(I_BUY, "15min")).rule).toBe(S15_ID);
  });

  it("a BUY at the 11:00 JST bar, before the lunch break, Japanese and English: 「1時間足」 / \"1-hour\", the bar by its open and end (11:00 to 11:30) and the moment seen, the break, Yahoo's delay measured on the 1-hour reads, every share on 1-hour bars and sending during the bar as the owner's choices (v55: the touch rule's words)", () => {
    const s = hourSig(H_LUNCH);
    const f = s.fade!;
    const md = mdOf(f.bottom);
    const ja = renderIndicatorMail(s, "ja");
    expect(ja).toEqual(renderStockMail(s, "ja"));
    // (v43 to v54: 「…100%で確定（株の MACD）」)
    expect(ja.subject).toBe("【Sextant】信越化学工業（4063.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(ja.text).toBe(stockTextJa(s, "信越化学工業（4063.T、東証）", md, yenJa));
    expect(ja.text.startsWith("信越化学工業（4063.T、東証）の1時間足で、MACD の逆張りの買い（BUY）の合図が出ました。\n\n足: 2026-02-26 11:00〜11:30（日本時間）の1時間足。見た時: 2026-02-26 11:30（日本時間）\n")).toBe(true);
    expect(ja.text).toContain(`\n見た時の値段: ${HOURLY.closes[H_LUNCH].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n${ITEM6_JA}\n\n${ITEM7_JA}\n\n${ITEM8_TOKYO_1H_JA}\n\n${ITEM9_V55_JA}\n\n${ITEM10_1H_JA}\n\n`);
    const en = renderIndicatorMail(s, "en");
    expect(en.subject).toBe("[Sextant] Shin-Etsu Chemical (4063.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(en.text).toBe(stockTextEn(s, "Shin-Etsu Chemical (4063.T, Tokyo)", md, yenEn));
    expect(en.text).toContain("\nBar: the 1-hour bar from 2026-02-26 02:00 to 02:30 UTC (2026-02-26 11:00 to 11:30 JST); seen at 2026-02-26 02:30 UTC (2026-02-26 11:30 JST)\n");
    expect(en.text).toContain(`\n${BREAK_EN}\n\n${ITEM6_EN}\n\n${ITEM7_EN}\n\n${ITEM8_TOKYO_1H_EN}\n\n${ITEM9_V55_EN}\n\n${ITEM10_1H_EN}\n\n`);
    // 「株では測っていません」 / "Not measured on shares." stays, and the touch rule is said not measured anywhere; nothing of
    // the 15-minute chart's own sentences, nor of v53's and v54's (the bar judged at its close)
    for (const t of [ja.text, en.text]) {
      expect(t).not.toContain("株を15分足で判定すること");
      expect(t).not.toContain("judging shares on 15-minute bars");
      for (const no of [ITEM8_TOKYO_1H_V54_JA, ITEM8_TOKYO_1H_V54_EN, ITEM10_1H_V54_JA, ITEM10_1H_V54_EN, BREAK_V54_JA, BREAK_V54_EN, ITEM8_ARRIVE_V54_JA, ITEM8_ARRIVE_V54_EN]) expect(t, no).not.toContain(no);
      expect(t).not.toMatch(COME_BACK_JA);
      expect(t).not.toMatch(COME_BACK_EN);
    }
    expect(ja.text).toContain("株では測っていません。");
    expect(en.text).toContain("Not measured on shares.");
  });

  it("a SELL at the session's last bar (15:00 JST, ending at the closing auction, 15:30), one inside the session (10:00 JST) and one at the bar stamped 12:00 (12:30-13:00; v55: written by its stamp, 12:00 to 13:00): the break only at the last (v55: seen after its end, or, seen while it formed, that trading stops at its end); a SELL a short sale", () => {
    const last = renderIndicatorMail(hourSig(H_LAST), "ja");
    expect(last.subject).toBe("【Sextant】信越化学工業（4063.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
    expect(last.text.startsWith("信越化学工業（4063.T、東証）の1時間足で、MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。\n\n足: 2026-03-19 15:00〜15:30（日本時間）の1時間足。見た時: 2026-03-19 15:30（日本時間）\n")).toBe(true);
    expect(last.text).toContain(`\n見た時の値段: ${HOURLY.closes[H_LAST].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n${ITEM6_JA}\n\n${ITEM7_JA}\n\n${ITEM8_TOKYO_1H_JA}\n\n${ITEM9_V55_JA}\n\n${ITEM10_1H_JA}\n\n`);
    expect(renderIndicatorMail(hourSig(H_LAST), "en").text).toContain(`\nPrice when seen: ${HOURLY.closes[H_LAST].toFixed(1)} yen (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then; Tokyo's prices come about 15 minutes late)\n${BREAK_EN}\n\n`);
    // seen while the last bar formed (15:10 JST, its end the bar's own): trading stops at its end
    const s = hourSig(H_LAST);
    const fm: IndicatorSignal = { ...s, closedAt: iso(HOURLY.times[H_LAST] + 10 * MIN), fade: { ...s.fade!, price: 101.2, barEnd: iso(HOURLY.ends[H_LAST]) } };
    expect(renderStockMail(fm, "ja").text).toContain("\n\n足: 2026-03-19 15:00〜15:30（日本時間）の1時間足。見た時: 2026-03-19 15:10（日本時間）\n");
    expect(renderStockMail(fm, "ja").text).toContain(`\n見た時の値段: 101.2円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_ON_JA}\n\n`);
    expect(renderStockMail(fm, "en").text).toContain(`\n${BREAK_ON_EN}\n\n`);
    for (const [k, from, to] of [[H_MID, "2026-01-16 10:00", "11:00"], [H_NOON, "2026-03-19 12:00", "13:00"]] as const) {
      const ja = renderIndicatorMail(hourSig(k), "ja");
      expect(ja.subject).toBe("【Sextant】信越化学工業（4063.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
      expect(ja.text).toContain(`\n\n足: ${from}〜${to}（日本時間）の1時間足。見た時: ${from.slice(0, 11)}${to}（日本時間）\n`);
      for (const no of [BREAK_JA, BREAK_ON_JA, BREAK_V54_JA]) expect(ja.text, no).not.toContain(no);
      expect(ja.text).toContain(`\n\n${ITEM10_1H_JA}\n\n`);
      const en = renderIndicatorMail(hourSig(k), "en");
      for (const no of [BREAK_EN, BREAK_ON_EN, BREAK_V54_EN]) expect(en.text, no).not.toContain(no);
      expect(en.text).toContain(`\n\n${ITEM10_1H_EN}\n\n`);
    }
  });

  it("v53: another share's mail is on the 1-hour chart too, with the same items 8 (Tokyo's) and 10 as 4063.T's (v43 to v52: on the 15-minute chart, v42's word for word, ITEM10_JA; v55: the touch rule's items 8 to 10); a signal off its share's chart is refused", () => {
    for (const s of [usSig(I_BUY), tokyoSig(T_MID), tokyoSig(T_LUNCH), hourSig(H_MID)]) {
      for (const lang of ["ja", "en"] as const) {
        const t = renderStockMail(s, lang).text;
        expect(t).toContain(lang === "ja" ? ITEM10_1H_JA : ITEM10_1H_EN);
        expect(t).toContain(lang === "ja" ? ITEM9_V55_JA : ITEM9_V55_EN);
        expect(t).not.toContain(lang === "ja" ? ITEM10_1H_V54_JA : ITEM10_1H_V54_EN);
        expect(t).not.toContain(lang === "ja" ? ITEM10_JA : ITEM10_EN);
        expect(t).not.toContain(lang === "ja" ? ITEM10_1H_V43_JA : ITEM10_1H_V43_EN);
        expect(t).not.toContain("2026-11-27");
      }
    }
    expect(renderStockMail(tokyoSig(T_MID), "ja").text).toContain(ITEM8_TOKYO_1H_JA);
    expect(renderStockMail(tokyoSig(T_MID), "en").text).toContain(ITEM8_TOKYO_1H_EN);
    expect(renderStockMail(tokyoSig(T_MID), "ja").text).not.toContain(ITEM8_TOKYO_1H_V54_JA);
    expect(renderStockMail(tokyoSig(T_MID), "ja").text).not.toContain(ITEM8_TOKYO_JA);
    // 4063.T on '15min', another share on '15min', a symbol of no share's shape: refused (v43 to v52: another share on
    // '1h' was refused; v53: every share's chart is '1h')
    expect(() => renderStockMail({ ...hourSig(H_MID), interval: "15min" }, "ja")).toThrow(/not judged on "15min"/);
    expect(() => renderStockMail(tokyoSig(T_MID, TOKYO, "15min"), "en")).toThrow(/not judged on "15min"/);
    expect(() => renderStockMail({ ...usSig(I_BUY), pair: "aapl" }, "en")).toThrow(/not judged/);
    expect(() => renderStockMail(tokyoSig(T_MID), "en")).not.toThrow();
  });
});

describe("#391 the shares' run and the database", () => {
  it("runs every minute as its own mode, reads only its own subscriptions, and the database takes the shares and the rule", () => {
    const fn = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
    // (v40: the MACD email, the shares' too, is the fade; v41 on 15-minute bars; v42 on any share, up to 50; v43 moved
    // the five pairs' fade to 5-minute bars, the shares' as v42)
    // (v55: every fade, the shares' too, mailed the moment the line reaches 100% during the bar, the touch rule)
    expect(fn).toContain('const FUNCTION_VERSION = "signal-alerts-v56-2026-12-22";');
    // v42 (research/allstocks-prod-spec.md 4.2): the '15min' rows, paged by key
    expect(fn).toContain(
      "`signal_alert_subscriptions?rule=eq.stockmacd&interval=eq.15min&select=id,user_id,pair,interval,lang,rule&order=id.asc&limit=1000${after === null ? \"\" : `&id=gt.${encodeURIComponent(after)}`}`",
    );
    // the other rules' run does not take them
    expect(fn).toContain('readRows("signal_alert_subscriptions?rule=in.(qtrend,ultra,macdx,amdpo3,emarm,spike)&select=user_id,pair,interval,lang,rule")');
    expect(fn).toContain('if (body.mode === "stocks") {');
    // (v43: and the shares judged on another chart, `charts`; v53: every share of `pairs` with its chart, "1h" for
    // every share, the 22 and the user's own)
    expect(fn).not.toContain("charts: STOCKMACD_CHART_OF,");
    expect(fn).toMatch(
      /stockmacd: \{\s+pairs,\s+intervals: STOCKMACD_INTERVALS,\s+charts: Object\.fromEntries\(pairs\.map\(\(p\) => \[p, stockmacdChartOf\(p\)\]\)\),\s+cap: STOCKMACD_CAP,\s+followed,\s+shares,\s+\},/,
    );
    // (v41 to v52: a '15min' row's test mail line said 「15分足」; v53: the run hands it the share's chart, "1h")
    expect(renderTestMail([{ pair: "AAPL", interval: "15min", rule: "stockmacd" }], "ja").text).toContain("AAPL 15分足（株の MACD）");
    // v43: the test mail names a share's '15min' row by the chart its email is judged on (v53: every share's '1h')
    expect(fn).toContain('interval: s.rule === "stockmacd" ? stockmacdChartOf(String(s.pair)) : String(s.interval),');
    for (const sym of ["4063.T", "AAPL", "9432.T", "7267.T", "8306.T", "MSFT", "XYZ"]) {
      expect(renderTestMail([{ pair: sym, interval: stockmacdChartOf(sym), rule: "stockmacd" }], "ja").text).toContain(`${sym} 1時間足（株の MACD）`);
      expect(renderTestMail([{ pair: sym, interval: stockmacdChartOf(sym), rule: "stockmacd" }], "en").text).not.toContain("15-minute");
    }
    const mig = readFileSync("supabase/migrations/20261031160000_signal_alert_stockmacd.sql", "utf8");
    expect(mig).toContain("'emarm', 'stockmacd']));");
    for (const s of STOCKMACD_PAIRS) expect(mig).toContain(`'${s}'`);
    const cron = readFileSync("supabase/migrations/20261031160100_stockmacd_sweep.sql", "utf8");
    expect(cron).toContain("'signal-alerts-stocks',\n  '* * * * *',");
    expect(cron).toContain(`body := '{"mode":"stocks"}'::jsonb,`);
  });

  it("v40/v41: the fade on a share is judged in its own try / catch, priced at the bar's close and mailed by mailRide, on the share's own chart (v43: stockmacdChartOf, no \"1h\" written in the run or the bars' reading); nothing of v39's ride, no state row; the 95% decision is called nowhere (v55: the touch rule, the bar forming and the catch-up of the newest closed bar, each in its own try / catch, priced at the bar's close as read, read every minute of the session)", () => {
    const fn = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
    const run = fn.slice(fn.indexOf("const stockSweep = async"), fn.indexOf("const goldTicks = async"));
    // the code without its comment lines (the history in the comments names v39's ride)
    const code = run.split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");
    // spec 3.3 (v55: the touch rule, stocks.ts stockTouchAt): the entry by the bar's high and low (so far, while it
    // forms), the price the bar's close as read, the signal of the bar's open, seen at the run's clock, its end the
    // bar's; mailRide to the share's followers; settled only with no error and no follower left unsent. (v41 to v54:
    // stockFadeClose and fadeCloseEntryAt at the close, the signal's closedAt the bar's end)
    expect(code).not.toContain("stockFadeClose(");
    expect(code).toContain("const touch = stockTouchAt(before, bar);");
    expect(code).toContain("const price = bar.close;");
    expect(code).toContain('const sig = fadeSignal("stockmacd", sym, chart, entry, { openMs: bar.open_ms, closeMs: nowMs, barEndMs: bar.end, close: bar.close, price });');
    expect(code).toContain("const got = await mailRide(sig, subs, counts);");
    expect(code).toContain("if (got.otherSide) out.fade.other_side = true;");
    expect(code).toContain("return out.unsent.length === 0;");
    // the bar forming, in its own try / catch, against every closed bar
    expect(code).toMatch(/try \{\s+await stockTouch\(sym, step\.closed, step\.forming, formingSaid\);\s+\} catch \(err\) \{\s+console\.error\("stockmacd touch failed:", sym, errText\(err\)\);\s+formingSaid\.fade\.error = "failed";\s+\}/);
    // the newest closed bar's catch-up, in its own try / catch, against the closed bars before it; held judged by the
    // instance once settled (stockDone gone)
    expect(code).toMatch(
      /try \{\s+settled = await stockTouch\(sym, step\.closed\.slice\(0, -1\), step\.catchUp, said\);\s+\} catch \(err\) \{\s+console\.error\("stockmacd failed:", sym, errText\(err\)\);\s+said\.fade\.error = "failed";\s+settled = false;\s+\}/,
    );
    expect(code).toContain("if (settled) stockJudged.set(sym, step.catchUp.open_ms);");
    expect(code).not.toContain("stockDone");
    // the bars read are the rule's chart's (spec 3.3 item 2: Yahoo's `15m` over `60d`; v43: the share's own chart,
    // `60m` over `1y` for 4063.T), at the reads as they were (v42, research/allstocks-prod-spec.md 4.2: the read's
    // timeout the smaller of 5 s and the budget left)
    expect(code).toContain("const cut = AbortSignal.timeout(Math.min(5_000, STOCK_RUN_BUDGET_MS - (Date.now() - nowMs)));");
    expect(code).toContain("const chart = stockmacdChartOf(sym);");
    expect(code).toContain("const r = await fetch(yahooChartUrl(sym, chart), { headers: YAHOO_HEADERS, signal: cut });");
    // v43: each follower's '15min' row carries the chart its share is judged on, so mailRide hands it that chart's signal
    expect(code).toContain("interval: stockmacdChartOf(r.pair as string),");
    // (v55: every minute of the session and 30 minutes after each part, stockTouchDue; v41 to v54: stockCloseDue)
    expect(code).toContain("const due = stockTouchDue(sym, nowMs);");
    expect(code).not.toContain("stockCloseDue(");
    expect(code).toContain("if (nowMs - (stockReadAt.get(sym) ?? 0) < 50_000) continue;");
    // v43: the answer is parsed on the chart it was read on (the same local `chart`)
    expect(code).toContain("const got = stockBarsOf(sym, body, nowMs, chart);");
    expect(code).toContain("const step = stockTouchOf(sym, got.bars, got.marketMs, due, stockJudged.get(sym), nowMs);");
    expect(code).not.toContain("stockSweepOf(");
    // what is logged of a failure holds no address (a lookup's URL holds a follower's id)
    for (const line of code.split("\n").filter((l) => l.includes("console.error"))) expect(line, line).not.toMatch(/user_id|email|\bid\b/);
    // shares keep no state rows, read no minute and nothing of v39's ride
    for (const gone of ["macd_ride", "select=*", "readRides", "reachRide", "openRide", "rideMailThere", "rideOutSignal", "rideCloseSignal", "rideRowOf", "RIDE_CATCHUP_BARS", "MacdRide", "shareOf", "stockRide", "sendRide", "said.ride"]) {
      expect(code, gone).not.toContain(gone);
    }
    const src = readFileSync("supabase/functions/signal-alerts/stocks.ts", "utf8");
    const srcCode = src.split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");
    expect(src.split("\n").filter((l) => l.includes("z95of120") && !l.trimStart().startsWith("//"))).toEqual([]);
    for (const gone of ["decideZoneOnWindow(", "ZONE_PCT", "export const stockmacdSignals", "macdh"]) expect(src, gone).not.toContain(gone);
    for (const gone of ["macd-ride", "rideHeldText", "RIDE_", "Ride", "stockRidesReached", "stockRideClose", "stockRidePnl", "STOCKMACD_AT_RULE_ID", "STOCKMACD_OUT_RULE_ID", "s.ride"]) {
      expect(srcCode, gone).not.toContain(gone);
    }
    // the one shared function, and the guard of the chart the rule is offered on (spec 3.3)
    expect(src).toContain('import { FADE_PCT, FADE_SHARE, fadeCloseEntryAt, fadeRuleId, type FadeEntry } from "../_shared/macd-fade.ts";');
    expect(src).toContain("const newest = isStockmacdJudged(sym, stockmacdChartOf(sym)) && closed.length > 0 ? closed[closed.length - 1] : null;");
    expect(src).toContain("return { fresh: true, entry: fadeCloseEntryAt(closed.map((b) => b.close)) };");
    // v41 (spec 3.3 items 1 and 2, 7.1): every "1h" of the share functions takes the constant, which is "15min". v43:
    // the follow's chart stays the constant; the share's own chart is stockmacdChartOf's (one map), its id the chart's
    expect(src).toContain('export const STOCKMACD_INTERVALS = ["15min"] as const;');
    // v45: the map over three lines (its entries were held by V45_MAP above); v53: empty, every share on
    // STOCKMACD_DEFAULT_CHART ("1h"), chosen 2026-12-11
    expect(src).toContain("export const STOCKMACD_CHART_OF: Readonly<Record<string, StockmacdChart>> = {};");
    expect(src).toContain("export const STOCKMACD_CHART_CHOSEN: Readonly<Record<string, string>> = {};");
    expect(src).toContain('export const STOCKMACD_DEFAULT_CHART: StockmacdChart = "1h";');
    expect(src).toContain('export const STOCKMACD_DEFAULT_CHOSEN = "2026-12-11";');
    // (v55: '1h' v10, the touch rule's; v49 to v54: v9 on every chart)
    expect(src).toContain('export const STOCKMACD_FADE_VERSION_OF: Readonly<Record<StockmacdChart, number>> = { "5min": 9, "15min": 9, "30min": 9, "1h": 10 };');
    // v43: stockBarsOf parses and ends the bars on the chart of the answer it is given (the run passes the share's own)
    expect(src).toContain("const got = parseYahooChart(sym, body, chart, nowMs);");
    expect(src).toContain("const end = stockBarEnd(sym, open, sessionEnd, chart);");
    expect(src).toContain("judge: newest !== null && isStockmacdJudged(sym, stockmacdChartOf(sym)) && newest.open_ms !== judgedOpen,");
    const body = (from: string, to: string) => {
      const i = srcCode.indexOf(from);
      return srcCode.slice(i, srcCode.indexOf(to, i));
    };
    for (const [name, part] of [
      ["stockBarsOf", body("export const stockBarsOf = ", "export const stockBarFresh = ")],
      ["stockFadeClose", body("export const stockFadeClose = ", "export const stockSweepOf = ")],
      ["stockSweepOf", body("export const stockSweepOf = ", "export const stockBarBreak = ")],
      // (v55: the run's judging of a bar the touch rule's, stockTouch; v41 to v54: stockFade, at the close; stocks.ts's
      // stockTouchOf and stockTouchAt beside stockSweepOf and stockFadeClose, which stay for that chart's code)
      ["stockTouch", code.slice(code.indexOf("const stockTouch = async ("), code.indexOf("const followed = "))],
      ["stockTouchOf", body("export const stockTouchOf = ", "export const stockTouchAt = ")],
      ["the share read", code.slice(code.indexOf("const followed = "), code.indexOf("const got = stockBarsOf("))],
    ] as const) {
      expect(part.length, name).toBeGreaterThan(100);
      expect(part, name).not.toContain('"1h"');
    }
    // the mail's bar word is the signal's own (tfLabel), no 1-hour word written in it (spec 3.3 item 7; v43: 4063.T's
    // 「1時間足」 / "1-hour" is tfLabel's too)
    const mail = body("export const renderStockMail = ", "\n};\n");
    expect(mail).toContain("const tf = tfLabel(lang, s.interval);");
    expect(mail.split("2026-11-06 に、1時間足の読み込みで測りました").join("").split("on the 1-hour reads").join("")).not.toMatch(/1時間足|1-hour/);
  });

  // spec 7.1: "nothing read or written each minute, no state row", held as code text over the whole of index.ts (the
  // calls are read, not the comments, which may still name the tables), and no file under supabase/functions imports
  // _shared/macd-ride.ts (it stays as main's v9 file for the v9 bench, v9's replay and a rollback)
  it("no rest( or readRows( call in index.ts names macd_rides or macd_ride_state, and no file under supabase/functions imports _shared/macd-ride.ts", () => {
    const fn = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
    const code = fn.split("\n").filter((l) => !l.trimStart().startsWith("//")).join("\n");
    // every call of rest( and readRows(, as far as its closing parenthesis (strings taken whole)
    const callsOf = (name: string): string[] => {
      const out: string[] = [];
      const re = new RegExp(`(?<![\\w.])${name}\\(`, "g");
      for (let m = re.exec(code); m; m = re.exec(code)) {
        let depth = 1;
        let quote: string | null = null;
        let i = m.index + m[0].length;
        for (; i < code.length && depth > 0; i++) {
          const c = code[i];
          if (quote) {
            if (c === "\\") i++;
            else if (c === quote) quote = null;
          } else if (c === '"' || c === "'" || c === "`") quote = c;
          else if (c === "(") depth++;
          else if (c === ")") depth--;
        }
        out.push(code.slice(m.index, i));
      }
      return out;
    };
    const calls = [...callsOf("rest"), ...callsOf("readRows")];
    expect(calls.length).toBeGreaterThan(20);
    // (v42: the shares' paged read is rest()'s, research/allstocks-prod-spec.md 4.2)
    expect(calls).toContain(
      "rest(\n            `signal_alert_subscriptions?rule=eq.stockmacd&interval=eq.15min&select=id,user_id,pair,interval,lang,rule&order=id.asc&limit=1000${after === null ? \"\" : `&id=gt.${encodeURIComponent(after)}`}`,\n          )",
    );
    for (const c of calls) expect(c, c).not.toMatch(/macd_ride/);
    // stricter still: no code line of index.ts names either table
    expect(code).not.toContain("macd_ride");
    // no file under supabase/functions imports macd-ride.ts (the shares' stocks.ts included)
    const importers: string[] = [];
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = `${dir}/${f}`;
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.(ts|tsx|js|mjs)$/.test(p) && /(from|import)\s*\(?\s*["'][^"']*macd-ride(\.ts)?["']/.test(readFileSync(p, "utf8"))) importers.push(p);
      }
    };
    walk("supabase/functions");
    // v55 (design section 1): the touch rule's module alone, which takes the ride's pure parts (the line at a price from
    // a state, the state of 599 closes, the share test); nothing of v9's ride (its tables, its mails) comes with it, and
    // the shares' stocks.ts takes it through the touch rule's module, not the ride's
    expect(importers).toEqual(["supabase/functions/_shared/macd-fade-touch.ts"]);
    // (the file itself is still there, and the check can fail: an import of it is found)
    expect(statSync("supabase/functions/_shared/macd-ride.ts").isFile()).toBe(true);
    expect(/(from|import)\s*\(?\s*["'][^"']*macd-ride(\.ts)?["']/.test('import { rideEntryAt } from "../_shared/macd-ride.ts";')).toBe(true);
  });
});

describe("#391 the MACD email on shares in the settings", () => {
  // v42 (research/allstocks-prod-spec.md 4.2, 6.3): the status's block as a v42 server sends it — the 22, then this
  // user's own share beyond them (a made-up symbol of the US shape), the cap, the count of all users' shares and the
  // own share's stored name (made up)
  const OWN = "XYZ";
  const payload = (over: Record<string, unknown> = {}) => ({
    ok: true,
    allowed: true,
    email_configured: true,
    email: "me@example.com",
    pairs: ["USD/JPY"],
    intervals: ["15min", "1h", "4h", "1day"],
    subscriptions: [{ pair: OWN, interval: "15min", rule: "stockmacd" }],
    alerts: [],
    indicator: {
      rules: INDICATOR_RULES,
      pairs: INDICATOR_PAIRS,
      intervals: INDICATOR_INTERVALS,
      limited: {},
      stockmacd: {
        pairs: [...STOCKMACD_PAIRS, OWN],
        intervals: STOCKMACD_INTERVALS,
        // v43: as the function sends it (v53: every share of `pairs` with its chart, "1h" for each)
        charts: Object.fromEntries([...STOCKMACD_PAIRS, OWN].map((p) => [p, stockmacdChartOf(p)])),
        cap: STOCKMACD_CAP,
        followed: 23,
        shares: { [OWN]: { name: "Example Holdings", last_bar_at: "2026-11-20T20:45:00.000Z", bars: 812, stale: false } },
      },
    },
    ...over,
  });

  // v42 (section 9, "Tests to change" :1097-1133): the rows are the 22, then the user's own shares beyond them, and the
  // row for all of them; a share beyond the 22 named by its stored name (`shares`), the 22 by the app's names
  it("has its own tab with the 22 shares (v53: each on the 1-hour chart), then the user's own (named from `shares`), its notes, and saves a tick under its own rule", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) =>
      normalizeAlertSettings(
        body.action === "set"
          ? payload({ subscriptions: [{ pair: OWN, interval: "15min", rule: "stockmacd" }, { pair: "9432.T", interval: "15min", rule: "stockmacd" }] })
          : payload(),
      )!
    );
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    expect(screen.getByTestId("signal-alerts-rule-stockmacd").textContent).toBe("株の MACD");
    // v41: the tab describes the fade on 15-minute bars (the screen's text is src/lib/i18n's; spec section 5); v43 to
    // v52: with the shares on a chart of their own named. v53: every share on 1-hour bars, the owner's choice, not
    // measured; no other chart's word in it. v55 (the owner, 2026-12-17: 「…足が 100% に届いた時点でメールちょうだい。…」,
    // not measured first): sent the moment the line reaches 100% during the bar, from the bars of 21 December 2026
    const intro = screen.getByTestId("signal-alerts-indicator-intro").textContent!;
    expect(intro).toContain("米国株と日本株の1時間足で（どの銘柄も1時間足です。時間足は、オーナーが選びました）、FX と同じ「MACD の逆張り」のメールを送ります（1つの足で1通だけ）。1時間足の途中で、");
    expect(intro).toContain("足の確定を待たず、届いたのを見た時点で送ります（日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から。");
    expect(intro).toContain("株では測っていません（足の途中で届いた時点で送ることも、すべての株を1時間足で判定することも、測っていません）。");
    expect(intro).not.toContain("1時間足が確定した時に、");
    expect(intro).not.toMatch(/(?<!1)5分足|15分足|30分足/);
    for (const no of ["信越化学工業", "ホンダ", "マイクロソフト", "テスラ"]) expect(intro, no).not.toContain(no);
    expect(intro).toContain("株の売りは空売りです");
    const rows = screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr");
    // the row for all of them, the 22, and the user's own share
    expect(rows.length).toBe(1 + STOCKMACD_PAIRS.length + 1);
    expect([...rows].map((r) => r.querySelector("td")!.firstChild!.textContent)).toEqual(["表の銘柄すべて", ...STOCKMACD_PAIRS, OWN]);
    expect(screen.getByTestId("signal-alerts-grid").textContent).toContain("7203.Tトヨタ自動車");
    expect(rows[rows.length - 1].querySelector("td")!.textContent).toBe("XYZExample Holdingsメールは1時間足で判定します");
    expect((screen.getByTestId(`signal-alert-stockmacd-${OWN}-15min`) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByTestId("signal-alert-stockmacd-AAPL-15min")).toBeTruthy();
    expect(screen.queryByTestId("signal-alert-stockmacd-AAPL-1h")).toBeNull();
    // v43: 4063.T's row: its tick is its '15min' follow, and beside its name, that its emails are judged on 1-hour bars.
    // v53: every share's row, the 22 (whatever chart each was on in v52) and the user's own, in the table's order; its
    // tick its '15min' follow, no box of another chart drawn
    for (const [sym, text] of [["4063.T", "4063.T信越化学工業"], ["7267.T", "7267.Tホンダ"], ["8306.T", "8306.T三菱UFJフィナンシャル・グループ"], ["9432.T", "9432.TNTT"], ["AAPL", "AAPLアップル"]] as const) {
      expect(screen.getByTestId(`stockmacd-chart-${sym}`).textContent, sym).toBe("メールは1時間足で判定します");
      expect(screen.getByTestId(`stockmacd-chart-${sym}`).closest("tr")!.querySelector("td")!.textContent, sym).toBe(`${text}メールは1時間足で判定します`);
      expect(screen.getByTestId(`signal-alert-stockmacd-${sym}-15min`), sym).toBeTruthy();
      for (const iv of ["5min", "30min", "1h"]) expect(screen.queryByTestId(`signal-alert-stockmacd-${sym}-${iv}`), `${sym} ${iv}`).toBeNull();
    }
    expect(screen.getAllByTestId(/^stockmacd-chart-/).map((e) => e.dataset.testid)).toEqual([...STOCKMACD_PAIRS, OWN].map((p) => `stockmacd-chart-${p}`));
    for (const e of screen.getAllByTestId(/^stockmacd-chart-/)) expect(e.textContent, e.dataset.testid).toBe("メールは1時間足で判定します");
    const notes = screen.getByTestId("signal-alerts-notes").textContent!;
    expect(notes).toContain("利確の値段も損切りの値段もありません。これはこの決まりの作りで、損切りをしないことを勧めるものではありません。");
    // 4.4 item 10 (section 5's stockmacdNotes [3]), v53: the mail's item 10 (every share on 1-hour bars, 2026-12-11, not
    // measured; the pane the newest 120 bars of the 1-hour chart); v55: with sending during the bar (2026-12-17, not
    // measured) among the owner's choices, word for word the mail's
    expect(notes).toContain(ITEM10_1H_JA);
    expect(notes).not.toContain(ITEM10_1H_V54_JA);
    // (v53 and v54: 「…見るのは1時間足の確定ごとです（どの銘柄も同じです）。」)
    expect(notes).toContain("決まりは FX の「MACD の逆張り」と同じで、1時間足の途中で見ます（どの銘柄も同じです）。");
    expect(notes).not.toContain("見るのは1時間足の確定ごとです");
    expect(notes).toContain("株は、2026年12月11日〈UTC〉から、どの銘柄も1時間足で判定しています（それまでは銘柄ごとに5分足・15分足・30分足・1時間足でした。1時間足に変えた後の100%の決まりも測っていません）。");
    // v55: from the bars of the sessions of 2026-12-21 (local date), sent the moment it is reached during the bar, not
    // measured; the reads every minute of the session and 30 minutes after; both sides at once not sent
    expect(notes).toContain("日本株・米国株とも、2026年12月21日〈現地の日付〉の取引の足から、足の確定を待たず、足の途中で青い線が端の100%に届いた時点でメールを送ります（それより前の足は、足の確定で判定していました。この形は測っていません）。");
    expect(notes).toContain("取引時間の間（日本株は東京の 9:00〜11:30 と 12:30〜15:30、米国株はニューヨークの 9:30〜16:00）と、それぞれが終わってから30分の間、毎分 Yahoo を読んで、作られている途中の足を見ます");
    expect(notes).toContain("その時までの高値と安値で、上と下の両方に同時に届いていた時は、送りません。");
    // v53: the 1-hour closes of both markets, and Yahoo's delay on the 1-hour reads with no "not measured yet" clause
    // (v55: a Tokyo share's mail some 15 minutes after the price moved, not yet seen under the touch rule)
    expect(notes).toContain("米国株はニューヨークの 10:30・11:30・12:30・13:30・14:30・15:30・16:00 に足が確定し（15:30 の足は 16:00 までです）、日本株は東京の 10:00・11:00・11:30・13:00・14:00・15:00・15:30 に足が確定し");
    expect(notes).toContain("東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、日本株のメールは、値段が動いてから15分ほど後に送ります（今の作りでは、まだ見ていません）。");
    expect(notes).not.toContain("日本株のメールは足が確定してから15分ほど後に判定して送ります");
    // v44's and v45's 5-minute and 30-minute paragraphs are gone, and no share is named for a chart of its own
    for (const no of ["5分足のホンダ・三菱商事・ファーストリテイリングは", "11:30〜11:35 の足", "11:30〜12:00 の足", "足3本ほど", "信越化学工業は1時間足", "は30分足", "は5分足", "15分足で実際に何分後"]) {
      expect(notes, no).not.toContain(no);
    }
    expect(notes).toContain("株では測っていません。5ペアで測った数字は、株には当てはまりません。");
    // none of docs §8.133's numbers (the 95% rule's), nor that a price always comes back
    for (const no of ["1,696回", "99.36%", "−1,837.40%", "95%", "必ず戻"]) expect(`${intro}\n${notes}`, no).not.toContain(no);
    fireEvent.click(screen.getByTestId("signal-alert-stockmacd-9432.T-15min"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "9432.T", interval: "15min", on: true, rule: "stockmacd", lang: "ja" }));
    await waitFor(() => expect((screen.getByTestId("signal-alert-stockmacd-9432.T-15min") as HTMLInputElement).checked).toBe(true));
    // v43: a tick of 4063.T saves its '15min' row, as every share's
    fireEvent.click(screen.getByTestId("signal-alert-stockmacd-4063.T-15min"));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: "4063.T", interval: "15min", on: true, rule: "stockmacd", lang: "ja" }));
  });

  it("v43: in English, a share's note says \"Emails judged on 1-hour bars\" (v53: every share's, the user's own too); a v42 server (no `charts`) draws no note", async () => {
    rtlRender(<LocaleProvider initial="en"><SignalAlertSettings call={async () => normalizeAlertSettings(payload())!} /></LocaleProvider>);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    for (const sym of ["4063.T", "7267.T", "8306.T", "9432.T", "AAPL", "XYZ"]) expect(screen.getByTestId(`stockmacd-chart-${sym}`).textContent, sym).toBe("Emails judged on 1-hour bars");
    expect(screen.getAllByTestId(/^stockmacd-chart-/)).toHaveLength(STOCKMACD_PAIRS.length + 1);
    const intro = screen.getByTestId("signal-alerts-indicator-intro").textContent!;
    // (v55: sent the moment the line reaches 100% during the bar; v53 and v54: "When a 1-hour bar closes with")
    expect(intro).toContain("on US and Japanese stocks' 1-hour charts (every stock on its 1-hour chart; the owner chose the timeframe). When, during a 1-hour bar, the MACD(12, 26, 9) blue line reaches 100% of the top");
    expect(intro).toContain("It is sent the moment that is seen, without waiting for the bar to close (on Japanese and US stocks alike, from the bars of the sessions of 21 December 2026, local date;");
    expect(intro).toContain("Not measured on stocks (sending the moment it is reached during the bar has not been measured, nor has judging every stock on 1-hour bars).");
    expect(intro).not.toContain("When a 1-hour bar closes with");
    expect(intro).not.toMatch(/\b(5|15|30)-minute/);
    cleanup();
    const v42 = payload();
    delete (v42.indicator.stockmacd as Record<string, unknown>).charts;
    render(<SignalAlertSettings call={async () => normalizeAlertSettings(v42)!} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    expect(screen.getByTestId("signal-alert-stockmacd-4063.T-15min")).toBeTruthy();
    expect(screen.queryAllByTestId(/^stockmacd-chart-/)).toEqual([]);
  });

  it("from a server that does not send its charts: says it is not available yet", async () => {
    const call = vi.fn(async () => normalizeAlertSettings(payload({ indicator: { rules: INDICATOR_RULES, pairs: INDICATOR_PAIRS, intervals: INDICATOR_INTERVALS, limited: {} } }))!);
    render(<SignalAlertSettings call={call} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
    expect(screen.getByTestId("signal-alerts-stockmacd-unavailable")).toBeTruthy();
  });
});

// ---- v42: the screen (research/allstocks-prod-spec.md 6.1, 6.2, 6.3; section 9 "The screen") -------------------------
//
// The stock MACD tab over hand-made statuses in the shape the function sends (its real answer is read through the same
// normalizer in "v42 the status call's stockmacd block" below). The shares beyond the 22 are made-up symbols (XYZ,
// BRK-B as a shape) with made-up names ("Example Holdings"); the search is a fake (no Yahoo answer is in the repository).
describe("v42 the stock MACD tab: the count, the search, the refusals and the own shares' rows (spec 6.1-6.3)", () => {
  const OWN = "XYZ";
  const share = (over: Record<string, unknown> = {}) => ({ name: "Example Holdings", last_bar_at: "2026-11-20T20:45:00.000Z", bars: 812, stale: false, ...over });
  // the stock MACD block as a v42 server sends it (snake_case), the 22 first
  const block = (over: Record<string, unknown> = {}) => ({ pairs: [...STOCKMACD_PAIRS], intervals: STOCKMACD_INTERVALS, cap: STOCKMACD_CAP, followed: 23, shares: {}, ...over });
  // a status with that block (null: none, as from a server older than v35), the user's own stock MACD rows `own`
  const status = (stock: Record<string, unknown> | null, own: string[] = [], over: Record<string, unknown> = {}): AlertSettings =>
    normalizeAlertSettings({
      ok: true, allowed: true, email_configured: true, email: "me@example.com", pairs: ["USD/JPY"], intervals: ["15min", "1h", "4h", "1day"],
      subscriptions: own.map((pair) => ({ pair, interval: "15min", rule: "stockmacd" })), alerts: [],
      indicator: { rules: INDICATOR_RULES, pairs: INDICATOR_PAIRS, intervals: INDICATOR_INTERVALS, limited: {}, ...(stock ? { stockmacd: stock } : {}) },
      ...over,
    })!;
  const withOwn = (followed = 24, shares: Record<string, unknown> = { [OWN]: share() }) =>
    status(block({ pairs: [...STOCKMACD_PAIRS, ...Object.keys(shares).filter((p) => !(STOCKMACD_PAIRS as readonly string[]).includes(p))], followed, shares }), Object.keys(shares));
  const open = async () => fireEvent.click(await screen.findByTestId("signal-alerts-rule-stockmacd"));
  const errors = () => vi.mocked(toast.error).mock.calls.map((c) => c[0]);
  const box = (id: string) => screen.getByTestId(id) as HTMLInputElement;
  const statusCalls = (call: { mock: { calls: unknown[][] } }) => call.mock.calls.filter((c) => (c[0] as Record<string, unknown>).action === "status").length;
  const A = JA.alerts;
  beforeEach(() => vi.mocked(toast.error).mockClear());
  afterEach(() => vi.useRealTimers());

  it("the normalizer (6.1): the block from snake_case, keyed by the symbol; malformed entries and fields dropped; a v41 block: cap and followed null, shares empty", () => {
    // (as JSON.parse gives it: "__proto__" an own key, which must not become the object's prototype)
    const shares = JSON.parse(
      `{"${OWN}":${JSON.stringify(share())},"BRK-B":{"name":"","last_bar_at":"not a time","bars":12.5,"stale":"yes"},` +
        `"130A.T":{"name":null,"last_bar_at":null,"bars":null,"stale":true},"not a share":${JSON.stringify(share())},` +
        `"__proto__":${JSON.stringify(share({ stale: true }))},"AAPL":"not an object","9432.T":null}`,
    );
    expect(Object.keys(shares)).toContain("__proto__");
    const s = status(block({ followed: 31, shares }));
    expect(s.indicator!.stockmacd).toEqual({
      pairs: [...STOCKMACD_PAIRS],
      intervals: ["15min"],
      // (v43: a v42 block sends no `charts`)
      charts: {},
      cap: 50,
      followed: 31,
      shares: {
        [OWN]: { name: "Example Holdings", lastBarAt: "2026-11-20T20:45:00.000Z", bars: 812, stale: false },
        "BRK-B": { name: null, lastBarAt: null, bars: null, stale: false },
        "130A.T": { name: null, lastBarAt: null, bars: null, stale: true },
      },
    });
    expect(Object.getPrototypeOf(s.indicator!.stockmacd!.shares)).toBe(Object.prototype);
    for (const bad of [null, "50", -1, 2.5, 0]) {
      const b = status(block({ cap: bad, followed: bad })).indicator!.stockmacd!;
      expect([b.cap, b.followed], String(bad)).toEqual([null, bad === 0 ? 0 : null]);
    }
    expect(status({ pairs: STOCKMACD_PAIRS, intervals: STOCKMACD_INTERVALS }).indicator!.stockmacd).toEqual({
      pairs: [...STOCKMACD_PAIRS], intervals: ["15min"], charts: {}, cap: null, followed: null, shares: {},
    });
    // v43: `charts`, the shares judged on another chart, keyed by the symbol: kept for a share symbol and a chart a share
    // may be judged on ("15min", "1h"); any other key or value dropped ("__proto__" an own key never the prototype)
    const charts = JSON.parse('{"4063.T":"1h","AAPL":"15min","IBM":"4h","not a share":"1h","__proto__":"1h","9432.T":null,"9984.T":1}');
    const c = status(block({ charts })).indicator!.stockmacd!.charts;
    expect(c).toEqual({ "4063.T": "1h", AAPL: "15min" });
    expect(Object.getPrototypeOf(c)).toBe(Object.prototype);
    for (const bad of [null, "1h", ["4063.T"], 3]) expect(status(block({ charts: bad })).indicator!.stockmacd!.charts, String(bad)).toEqual({});
  });

  it("the picker (6.2, fake timers): one search 400 ms after the typing stops; Japanese words find the listed only and Yahoo is never asked; the listed finds first, then Yahoo's less those; a pick gives the hit and the words typed", async () => {
    vi.useFakeTimers();
    const loadSearch = vi.fn(async (q: string): Promise<StockHit[]> =>
      q === "sony"
        ? [{ symbol: "6758.T", name: "Example Name", market: "jp" }, { symbol: OWN, name: "Example Holdings", market: "us" }]
        : q === "ibm"
        ? Promise.reject(new Error("feed_unavailable"))
        : [],
    );
    const onPick = vi.fn();
    render(<StockPicker onPick={onPick} loadSearch={loadSearch} />);
    expect(screen.getByTestId("stockmacd-search").textContent).toContain("通知する株を探す");
    const q = box("stockmacd-q");
    expect(q.placeholder).toBe(JA.live.stockSearchPlaceholder);
    // Japanese: the listed only, at once, and no search however long one waits
    fireEvent.change(q, { target: { value: "トヨタ" } });
    expect(screen.getByTestId("stockmacd-hit-7203.T").textContent).toBe("7203.Tトヨタ自動車東証");
    expect(screen.queryByTestId("stockmacd-searching")).toBeNull();
    act(() => void vi.advanceTimersByTime(5_000));
    expect(loadSearch).not.toHaveBeenCalled();
    // typing: nothing is asked until 400 ms after the last change, then once, for the words then
    fireEvent.change(q, { target: { value: "so" } });
    act(() => void vi.advanceTimersByTime(300));
    fireEvent.change(q, { target: { value: "sony" } });
    expect(screen.getByTestId("stockmacd-searching").textContent).toBe(JA.live.stockSearching);
    act(() => void vi.advanceTimersByTime(399));
    expect(loadSearch).not.toHaveBeenCalled();
    await act(async () => void vi.advanceTimersByTime(1));
    expect(loadSearch.mock.calls).toEqual([["sony"]]);
    expect(screen.queryByTestId("stockmacd-searching")).toBeNull();
    // the listed Sony first (its name in the app's language), then Yahoo's other find; the listed one once
    const hits = [...screen.getByTestId("stockmacd-search").querySelectorAll("button")].map((b) => b.getAttribute("data-testid"));
    expect(hits).toEqual(["stockmacd-hit-6758.T", `stockmacd-hit-${OWN}`]);
    expect(screen.getByTestId("stockmacd-hit-6758.T").textContent).toBe("6758.Tソニーグループ東証");
    expect(screen.getByTestId(`stockmacd-hit-${OWN}`).textContent).toBe("XYZExample Holdings米国");
    fireEvent.click(screen.getByTestId(`stockmacd-hit-${OWN}`));
    expect(onPick.mock.calls).toEqual([[{ symbol: OWN, name: "Example Holdings", market: "us" }, "sony"]]);
    expect(q.value).toBe("");
    // nothing found says how to search (its own words, not the chart's 「上の一覧」); a search that fails says so
    fireEvent.change(q, { target: { value: "zzzz" } });
    await act(async () => void vi.advanceTimersByTime(400));
    expect(screen.getByTestId("stockmacd-no-hits").textContent).toBe(A.stockmacdNoHits);
    expect(A.stockmacdNoHits).not.toContain("上の一覧");
    fireEvent.change(q, { target: { value: "ibm" } });
    await act(async () => void vi.advanceTimersByTime(400));
    expect(screen.getByTestId("stockmacd-search-error").textContent).toBe(JA.live.stockSearchError);
    expect(screen.queryByTestId("stockmacd-no-hits")).toBeNull();
    expect(loadSearch.mock.calls.map((c) => c[0])).toEqual(["sony", "zzzz", "ibm"]);
  });

  it("the picker (6.2, fake timers): an ASCII word isStockQuery refuses is never sent to Yahoo, however long one waits; while a search is out with no listed find, it says it is searching and not that nothing was found", async () => {
    vi.useFakeTimers();
    const loadSearch = vi.fn(async (): Promise<StockHit[]> => []);
    render(<StockPicker onPick={() => {}} loadSearch={loadSearch} />);
    const q = box("stockmacd-q");
    for (const word of ["<b>", "AAPL!"]) {
      fireEvent.change(q, { target: { value: word } });
      expect(screen.queryByTestId("stockmacd-searching"), word).toBeNull();
      act(() => void vi.advanceTimersByTime(5_000));
      expect(screen.queryByTestId("stockmacd-searching"), word).toBeNull();
    }
    expect(loadSearch).not.toHaveBeenCalled();
    // an ASCII word no listed share holds: searching until Yahoo answers, then nothing found
    fireEvent.change(q, { target: { value: "qqqq" } });
    expect(screen.getByTestId("stockmacd-searching").textContent).toBe(JA.live.stockSearching);
    expect(screen.queryByTestId("stockmacd-no-hits")).toBeNull();
    act(() => void vi.advanceTimersByTime(399));
    expect(screen.getByTestId("stockmacd-searching")).toBeTruthy();
    expect(screen.queryByTestId("stockmacd-no-hits")).toBeNull();
    await act(async () => void vi.advanceTimersByTime(1));
    expect(loadSearch.mock.calls).toEqual([["qqqq"]]);
    expect(screen.queryByTestId("stockmacd-searching")).toBeNull();
    expect(screen.getByTestId("stockmacd-no-hits").textContent).toBe(A.stockmacdNoHits);
  });

  it("the picker in English (6.2): a listed share by its English name and its market; the pick gives that hit", () => {
    const onPick = vi.fn();
    rtlRender(<LocaleProvider initial="en"><StockPicker onPick={onPick} loadSearch={async () => []} /></LocaleProvider>);
    fireEvent.change(box("stockmacd-q"), { target: { value: "toyota" } });
    expect(screen.getByTestId("stockmacd-hit-7203.T").textContent).toBe("7203.TToyota MotorTokyo");
    fireEvent.click(screen.getByTestId("stockmacd-hit-7203.T"));
    expect(onPick.mock.calls).toEqual([[{ symbol: "7203.T", name: "Toyota Motor", market: "jp" }, "toyota"]]);
  });

  it("the picker disabled: its box and its hits are disabled, and a hit gives no pick", async () => {
    const onPick = vi.fn();
    render(<StockPicker onPick={onPick} disabled loadSearch={async () => []} />);
    expect(box("stockmacd-q").disabled).toBe(true);
    fireEvent.change(box("stockmacd-q"), { target: { value: "トヨタ" } });
    expect((screen.getByTestId("stockmacd-hit-7203.T") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId("stockmacd-hit-7203.T"));
    expect(onPick).not.toHaveBeenCalled();
  });

  it("a pick sends set with the share, its one chart, the rule, the language and the words typed; the share's row and the count follow the answer", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) => (body.action === "set" ? withOwn(24) : status(block())));
    const loadSearch = vi.fn(async (q: string): Promise<StockHit[]> => (q === "example" ? [{ symbol: OWN, name: "Example Holdings", market: "us" }] : []));
    render(<SignalAlertSettings call={call} loadSearch={loadSearch} />);
    await open();
    expect(screen.getByTestId("stockmacd-count").textContent).toBe("通知している株（使う人全員の合計）: 23/50銘柄");
    expect(screen.queryByTestId(`signal-alert-stockmacd-${OWN}-15min`)).toBeNull();
    fireEvent.change(box("stockmacd-q"), { target: { value: "example" } });
    fireEvent.click(await screen.findByTestId(`stockmacd-hit-${OWN}`));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: OWN, interval: "15min", on: true, rule: "stockmacd", lang: "ja", q: "example" }));
    await waitFor(() => expect(box(`signal-alert-stockmacd-${OWN}-15min`).checked).toBe(true));
    expect(screen.getByTestId("stockmacd-count").textContent).toBe("通知している株（使う人全員の合計）: 24/50銘柄");
    const rows = screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr");
    expect(rows[rows.length - 1].querySelector("td")!.textContent).toBe("XYZExample Holdings");
    expect(errors()).toEqual([]);
  });

  it("a pick in English sends lang \"en\" (the share's mails are then in English)", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) => (body.action === "set" ? withOwn(24) : status(block())));
    const loadSearch = vi.fn(async (q: string): Promise<StockHit[]> => (q === "example" ? [{ symbol: OWN, name: "Example Holdings", market: "us" }] : []));
    rtlRender(<LocaleProvider initial="en"><SignalAlertSettings call={call} loadSearch={loadSearch} /></LocaleProvider>);
    await open();
    fireEvent.change(box("stockmacd-q"), { target: { value: "example" } });
    fireEvent.click(await screen.findByTestId(`stockmacd-hit-${OWN}`));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: OWN, interval: "15min", on: true, rule: "stockmacd", lang: "en", q: "example" }));
    await waitFor(() => expect(box(`signal-alert-stockmacd-${OWN}-15min`).checked).toBe(true));
    expect(errors()).toEqual([]);
  });

  it("while the save is out the picker and the boxes are disabled; with no plan the picker is disabled (unticking stays)", async () => {
    let answer: (s: AlertSettings) => void = () => {};
    const call = vi.fn((body: Record<string, unknown>) =>
      body.action === "set" ? new Promise<AlertSettings>((res) => (answer = res)) : Promise.resolve(withOwn(24)),
    );
    render(<SignalAlertSettings call={call} loadSearch={async () => []} />);
    await open();
    expect(box("stockmacd-q").disabled).toBe(false);
    fireEvent.change(box("stockmacd-q"), { target: { value: "トヨタ" } });
    fireEvent.click(screen.getByTestId("stockmacd-hit-7203.T"));
    await waitFor(() => expect(box("stockmacd-q").disabled).toBe(true));
    expect(box("signal-alert-stockmacd-AAPL-15min").disabled).toBe(true);
    await act(async () => answer(withOwn(24)));
    await waitFor(() => expect(box("stockmacd-q").disabled).toBe(false));
    expect(call).toHaveBeenCalledWith({ action: "set", pair: "7203.T", interval: "15min", on: true, rule: "stockmacd", lang: "ja", q: "トヨタ" });
    cleanup();
    const lapsed = { ...withOwn(24), allowed: false };
    render(<SignalAlertSettings call={async () => lapsed} loadSearch={async () => []} />);
    await open();
    expect(box("stockmacd-q").disabled).toBe(true);
    expect(box("signal-alert-stockmacd-AAPL-15min").disabled).toBe(true);
    expect(box(`signal-alert-stockmacd-${OWN}-15min`).disabled).toBe(false);
  });

  it("the count line, and at the cap (or past it) the full message; ja and en", async () => {
    for (const [followed, full] of [[0, false], [49, false], [50, true], [51, true]] as const) {
      render(<SignalAlertSettings call={async () => status(block({ followed }))} loadSearch={async () => []} />);
      await open();
      expect(screen.getByTestId("stockmacd-count").textContent, String(followed)).toBe(`通知している株（使う人全員の合計）: ${followed}/50銘柄`);
      expect(screen.queryByTestId("stockmacd-full")?.textContent ?? null, String(followed)).toBe(full ? "全員の合計が50銘柄に達しています。まだだれも通知していない株は、足せません。" : null);
      expect(screen.queryByTestId("stockmacd-count-unread")).toBeNull();
      // the search stays at the cap: a share someone follows can still be added
      expect(box("stockmacd-q").disabled).toBe(false);
      cleanup();
    }
    rtlRender(<LocaleProvider initial="en"><SignalAlertSettings call={async () => status(block({ followed: 50 }))} loadSearch={async () => []} /></LocaleProvider>);
    await open();
    expect(screen.getByTestId("stockmacd-count").textContent).toBe("Stocks alerted (all users together): 50 of 50");
    expect(screen.getByTestId("stockmacd-full").textContent).toBe("All users together have reached 50 stocks. A stock nobody alerts yet cannot be added.");
    expect(screen.getByTestId("stockmacd-search").textContent).toContain("Find a stock to alert");
    expect([...screen.getByTestId("signal-alerts-grid").querySelectorAll("thead th")].map((e) => e.textContent)).toEqual(["Stock", EN.alerts.intervals["15min"]]);
    expect(screen.getByTestId("signal-alerts-all-row").querySelector("td")!.textContent).toBe("All stocks in the table");
  });

  it("followed null (the count could not be read): its own line, no count and no full message, the picker kept", async () => {
    render(<SignalAlertSettings call={async () => status(block({ followed: null }))} loadSearch={async () => []} />);
    await open();
    expect(screen.getByTestId("stockmacd-count-unread").textContent).toBe("通知している株の数（使う人全員の合計）を、いま読めませんでした。");
    expect(screen.queryByTestId("stockmacd-count")).toBeNull();
    expect(screen.queryByTestId("stockmacd-full")).toBeNull();
    expect(screen.getByTestId("stockmacd-head").textContent).not.toMatch(/\d+\/50/);
    expect(box("stockmacd-q").disabled).toBe(false);
  });

  it("each refusal's own toast, from a pick and from a tick: stock_cap_full, stock_not_found, stock_check_unavailable; any other code saveFailed; another rule's tick saveFailed whatever the code", async () => {
    const said: Record<string, string> = {
      stock_cap_full: "足すと全員の合計が50銘柄を超えるため、足せませんでした。",
      stock_not_found: "Yahoo の検索で、この株を確かめられませんでした。足せるのは、Yahoo が株として出す、米国の取引所と東証の銘柄だけです。",
      stock_check_unavailable: "Yahoo が答えなかったため、この株を確かめられませんでした。少し後にもう一度お試しください。",
      save_failed: A.saveFailed,
      invalid_request: A.saveFailed,
      http_500: A.saveFailed,
    };
    for (const [code, text] of Object.entries(said)) {
      const call = vi.fn(async (body: Record<string, unknown>) => {
        if (body.action === "set") throw new AlertRequestError(code);
        return status(block());
      });
      render(<SignalAlertSettings call={call} loadSearch={async () => []} />);
      await open();
      fireEvent.change(box("stockmacd-q"), { target: { value: "トヨタ" } });
      fireEvent.click(screen.getByTestId("stockmacd-hit-7203.T"));
      await waitFor(() => expect(errors(), code).toEqual([text]));
      fireEvent.click(box("signal-alert-stockmacd-AAPL-15min"));
      await waitFor(() => expect(errors(), code).toEqual([text, text]));
      // nothing was saved: the box stays unticked
      expect(box("signal-alert-stockmacd-AAPL-15min").checked).toBe(false);
      cleanup();
      vi.mocked(toast.error).mockClear();
    }
    // a thrown error that is not the function's code
    const broken = vi.fn(async (body: Record<string, unknown>) => {
      if (body.action === "set") throw new Error("network");
      return status(block());
    });
    render(<SignalAlertSettings call={broken} loadSearch={async () => []} />);
    await open();
    fireEvent.click(box("signal-alert-stockmacd-AAPL-15min"));
    await waitFor(() => expect(errors()).toEqual([A.saveFailed]));
    cleanup();
    vi.mocked(toast.error).mockClear();
    // the other rules as before: saveFailed for every error, and no second read of the status
    const other = vi.fn(async (body: Record<string, unknown>) => {
      if (body.action === "set") throw new AlertRequestError("stock_cap_full");
      return status(block());
    });
    render(<SignalAlertSettings call={other} loadSearch={async () => []} />);
    fireEvent.click(await screen.findByTestId("signal-alerts-rule-qtrend"));
    fireEvent.click(box(`signal-alert-qtrend-${INDICATOR_PAIRS[0]}-15min`));
    await waitFor(() => expect(errors()).toEqual([A.saveFailed]));
    expect(statusCalls(other)).toBe(1);
  });

  it("after stock_cap_full the status is read again and the count line and the full message follow it: from a pick (set) and from the \"all\" row (set_many)", async () => {
    for (const how of ["pick", "all"] as const) {
      let reads = 0;
      const call = vi.fn(async (body: Record<string, unknown>) => {
        if (body.action === "status") return status(block({ followed: ++reads === 1 ? 49 : 50 }));
        throw new AlertRequestError("stock_cap_full");
      });
      render(<SignalAlertSettings call={call} loadSearch={async () => []} />);
      await open();
      expect(screen.getByTestId("stockmacd-count").textContent).toBe("通知している株（使う人全員の合計）: 49/50銘柄");
      expect(screen.queryByTestId("stockmacd-full")).toBeNull();
      if (how === "pick") {
        fireEvent.change(box("stockmacd-q"), { target: { value: "トヨタ" } });
        fireEvent.click(screen.getByTestId("stockmacd-hit-7203.T"));
      } else {
        fireEvent.click(box("signal-alert-stockmacd-all-15min"));
        await waitFor(() =>
          expect(call).toHaveBeenCalledWith({ action: "set_many", rule: "stockmacd", on: true, lang: "ja", charts: STOCKMACD_PAIRS.map((pair) => ({ pair, interval: "15min" })) }),
        );
      }
      await waitFor(() => expect(screen.getByTestId("stockmacd-count").textContent, how).toBe("通知している株（使う人全員の合計）: 50/50銘柄"));
      expect(screen.getByTestId("stockmacd-full").textContent).toBe("全員の合計が50銘柄に達しています。まだだれも通知していない株は、足せません。");
      expect(errors(), how).toEqual(["足すと全員の合計が50銘柄を超えるため、足せませんでした。"]);
      expect(statusCalls(call), how).toBe(2);
      cleanup();
      vi.mocked(toast.error).mockClear();
    }
    // the "all" row ticks the rows shown: the 22 and the user's own (its label the table's own)
    const call = vi.fn(async (body: Record<string, unknown>) => (body.action === "status" ? withOwn(24) : withOwn(24)));
    render(<SignalAlertSettings call={call} loadSearch={async () => []} />);
    await open();
    expect(screen.getByTestId("signal-alerts-all-row").querySelector("td")!.textContent).toBe("表の銘柄すべて");
    fireEvent.click(box("signal-alert-stockmacd-all-15min"));
    await waitFor(() =>
      expect(call).toHaveBeenCalledWith({ action: "set_many", rule: "stockmacd", on: true, lang: "ja", charts: [...STOCKMACD_PAIRS, OWN].map((pair) => ({ pair, interval: "15min" })) }),
    );
  });

  it("the own share's row: its stored name, and under it the stale note (the bar's date in Japan time) and the short-bars note; one of the 22 by the app's name; a share with no name by its code alone; no note for a share fresh with 600 bars or more; ja and en", async () => {
    const shares = {
      // 15:30 UTC is 00:30 the next day in Japan
      [OWN]: share({ last_bar_at: "2026-11-10T15:30:00.000Z", bars: 412, stale: true }),
      "9432.T": share({ name: null, last_bar_at: "2026-11-21T06:15:00.000Z", bars: 600, stale: false }),
      "BRK-B": share({ name: null, last_bar_at: null, bars: null, stale: false }),
      "130A.T": share({ name: "Example Works", last_bar_at: null, bars: 599, stale: true }),
    };
    render(<SignalAlertSettings call={async () => withOwn(26, shares)} loadSearch={async () => []} />);
    await open();
    const cell = (p: string) => box(`signal-alert-stockmacd-${p}-15min`).closest("tr")!.querySelector("td")!;
    expect(screen.getByTestId(`stockmacd-stale-${OWN}`).textContent).toBe("アプリが Yahoo から読めた一番新しい足は 2026-11-11（日本時間）のものです");
    expect(screen.getByTestId(`stockmacd-short-${OWN}`).textContent).toBe("Yahoo から読めた15分足が412本で、600本に届くまで判定しません");
    expect(cell(OWN).textContent).toBe("XYZExample Holdingsアプリが Yahoo から読めた一番新しい足は 2026-11-11（日本時間）のものですYahoo から読めた15分足が412本で、600本に届くまで判定しません");
    expect(cell("7203.T").textContent).toBe("7203.Tトヨタ自動車");
    expect(cell("BRK-B").textContent).toBe("BRK-B");
    // stale with no bar time: no date to say; 599 bars: the short note
    expect(screen.queryByTestId("stockmacd-stale-130A.T")).toBeNull();
    expect(cell("130A.T").textContent).toBe("130A.TExample WorksYahoo から読めた15分足が599本で、600本に届くまで判定しません");
    expect([...screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr")].map((r) => r.querySelector("td")!.firstChild!.textContent).slice(-3)).toEqual([OWN, "BRK-B", "130A.T"]);
    cleanup();
    rtlRender(<LocaleProvider initial="en"><SignalAlertSettings call={async () => withOwn(26, shares)} loadSearch={async () => []} /></LocaleProvider>);
    await open();
    expect(screen.getByTestId(`stockmacd-stale-${OWN}`).textContent).toBe("The newest bar the app could read from Yahoo is from 2026-11-11 (Japan time)");
    expect(screen.getByTestId(`stockmacd-short-${OWN}`).textContent).toBe("412 15-minute bars could be read from Yahoo; not judged until there are 600");
    expect(cell("7203.T").textContent).toBe("7203.TToyota Motor");
    // (the 15分足 / 15-minute pins above are a block with no `charts`, as a v42 server sent it.) v53: the block as the
    // function sends it, every share of `pairs` with its chart ("1h"): the short-bars note names the 1-hour bars
    cleanup();
    const v53 = () =>
      status(
        block({ pairs: [...STOCKMACD_PAIRS, OWN], charts: Object.fromEntries([...STOCKMACD_PAIRS, OWN].map((p) => [p, stockmacdChartOf(p)])), followed: 24, shares: { [OWN]: share({ bars: 412 }) } }),
        [OWN],
      );
    render(<SignalAlertSettings call={async () => v53()} loadSearch={async () => []} />);
    await open();
    expect(screen.getByTestId(`stockmacd-short-${OWN}`).textContent).toBe("Yahoo から読めた1時間足が412本で、600本に届くまで判定しません");
    cleanup();
    rtlRender(<LocaleProvider initial="en"><SignalAlertSettings call={async () => v53()} loadSearch={async () => []} /></LocaleProvider>);
    await open();
    expect(screen.getByTestId(`stockmacd-short-${OWN}`).textContent).toBe("412 1-hour bars could be read from Yahoo; not judged until there are 600");
  });

  it("untick: the own share's box sends set off; the answer no longer has it, so its row leaves the table", async () => {
    const call = vi.fn(async (body: Record<string, unknown>) => (body.action === "set" ? status(block({ followed: 23 })) : withOwn(24)));
    render(<SignalAlertSettings call={call} loadSearch={async () => []} />);
    await open();
    expect(box(`signal-alert-stockmacd-${OWN}-15min`).checked).toBe(true);
    fireEvent.click(box(`signal-alert-stockmacd-${OWN}-15min`));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ action: "set", pair: OWN, interval: "15min", on: false, rule: "stockmacd", lang: "ja" }));
    await waitFor(() => expect(screen.queryByTestId(`signal-alert-stockmacd-${OWN}-15min`)).toBeNull());
    expect(screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr")).toHaveLength(1 + STOCKMACD_PAIRS.length);
    expect(screen.getByTestId("stockmacd-count").textContent).toBe("通知している株（使う人全員の合計）: 23/50銘柄");
    expect(errors()).toEqual([]);
  });

  it("a v41 status (no cap): no count and no picker, the grid as before (the 22 and the \"all\" row); no block: not available", async () => {
    render(<SignalAlertSettings call={async () => status({ pairs: STOCKMACD_PAIRS, intervals: STOCKMACD_INTERVALS })} loadSearch={async () => []} />);
    await open();
    for (const id of ["stockmacd-head", "stockmacd-search", "stockmacd-q", "stockmacd-count", "stockmacd-count-unread", "stockmacd-full"]) expect(screen.queryByTestId(id), id).toBeNull();
    expect(screen.getByTestId("signal-alerts-grid").querySelectorAll("tbody tr")).toHaveLength(1 + STOCKMACD_PAIRS.length);
    expect(box("signal-alert-stockmacd-AAPL-15min").tagName).toBe("INPUT");
    cleanup();
    render(<SignalAlertSettings call={async () => status(null)} loadSearch={async () => []} />);
    await open();
    expect(screen.getByTestId("signal-alerts-stockmacd-unavailable")).toBeTruthy();
    expect(screen.queryByTestId("stockmacd-search")).toBeNull();
  });
});

// ---- v42: the migration file (research/allstocks-prod-spec.md section 5; section 9 "The migration file") ------------
//
// Read as text. Its run on a PostgreSQL is scripts/stockmacd-v42/db-check.sh (section 9 "Local PostgreSQL").
describe("v42 the migration file (supabase/migrations/20261122010000_stockmacd_any_share.sql)", () => {
  const FILE = "supabase/migrations/20261122010000_stockmacd_any_share.sql";
  const mig = readFileSync(FILE, "utf8");

  it("is the spec's SQL byte for byte, and sorts after every earlier migration file", () => {
    const spec = readFileSync("research/allstocks-prod-spec.md", "utf8");
    const from = spec.indexOf("```sql\n-- v42 (research/allstocks-prod-spec.md)") + "```sql\n".length;
    expect(from).toBeGreaterThan(100);
    expect(mig).toBe(spec.slice(from, spec.indexOf("```\n", from)));
    const names = readdirSync("supabase/migrations").filter((f) => f.endsWith(".sql")).sort();
    // (v43's index of the kept 5-minute files is the one file after it; v48's interval check, gold's '30min', the next;
    // v55's table of the forming bars' states, public.macd_fade_state, the next; the morning check v23's three, read-only
    // functions of the schema mc; and three of the watched positions, their fills and the push notices, docs §8.178)
    const at = names.indexOf("20261122010000_stockmacd_any_share.sql");
    expect(names.slice(at + 1)).toEqual(["20261128130000_gmo_kline_index.sql", "20261202090000_gold_macd_30min.sql", "20261217120000_macd_fade_state.sql",
      "20261219062344_profit_watch.sql", "20261224120000_morning_check_v23_pairs.sql", "20261224120100_morning_check_v23_gold.sql",
      "20261224120200_morning_check_v23_morning.sql", "20261229110000_fill_ingest.sql", "20261231090000_web_push.sql"]);
    expect(names[at - 1]).toBe("20261113140000_morning_check_v9_fix.sql");
  });

  it("the pair check: 20261031160000's 21 FX and gold literals, unchanged and in order, its 22 share literals gone, and the two shapes; each pattern equal to live-chart/stocks.ts's (its [.] read as \\.), with no backslash", () => {
    const old = readFileSync("supabase/migrations/20261031160000_signal_alert_stockmacd.sql", "utf8");
    const oldList = [...old.slice(old.indexOf("add constraint signal_alert_subscriptions_pair_check")).matchAll(/'([^']*)'/g)].map((m) => m[1]);
    const fx = oldList.filter((p) => p.includes("/"));
    expect(fx).toHaveLength(21);
    expect(oldList.filter((p) => !p.includes("/"))).toEqual([...STOCKMACD_PAIRS]);
    const check = mig.slice(mig.indexOf("add constraint signal_alert_subscriptions_pair_check"), mig.indexOf("create table if not exists public.signal_alert_stocks"));
    expect([...check.matchAll(/'([A-Z]{3}\/[A-Z]{3})'/g)].map((m) => m[1])).toEqual(fx);
    for (const s of STOCKMACD_PAIRS) expect(check, s).not.toContain(`'${s}'`);
    const lc = readFileSync("supabase/functions/live-chart/stocks.ts", "utf8");
    const us = lc.match(/^const US_SYMBOL = \/(.*)\/;$/m)![1];
    const jp = lc.match(/^const JP_SYMBOL = \/(.*)\/;$/m)![1];
    expect([us, jp]).toEqual(["^[A-Z]{1,5}(-[A-Z]{1,2})?$", "^[0-9][0-9A-Z]{3}\\.T$"]);
    // every pattern of the file: the subscriptions' check, signal_alert_stocks's check, the function's argument check
    const pats = [...mig.matchAll(/pair ~ '([^']*)'/g)].map((m) => m[1]);
    expect(pats).toHaveLength(6);
    for (const p of pats) expect(p, p).not.toContain("\\");
    expect(pats.map((p) => p.replace("[.]", "\\."))).toEqual([us, jp, us, jp, us, jp]);
    // ([.] and \. are the same in a regex: both take the same made-up inputs)
    for (const v of ["9432.T", "130A.T", "7203xT", "9432.TT", "AAPL", "BRK-B"]) expect(new RegExp(pats[1]).test(v), v).toBe(new RegExp(jp).test(v));
  });

  it("each revoke right after its create; the grants; the table's rights and row level security, no policy; both functions security definer on search_path public", () => {
    expect(mig).toContain(
      "  noted_at timestamptz\n);\nalter table public.signal_alert_stocks enable row level security;\nrevoke all on public.signal_alert_stocks from anon, authenticated;\ngrant all on public.signal_alert_stocks to service_role;\n",
    );
    expect(mig).toContain(
      "$$;\nrevoke all on function public.stockmacd_followed_count() from public, anon, authenticated;\ngrant execute on function public.stockmacd_followed_count() to service_role;\n\ncreate or replace function public.stockmacd_follow(",
    );
    expect(mig.endsWith(
      "$$;\nrevoke all on function public.stockmacd_follow(uuid, jsonb, text, timestamptz, integer) from public, anon, authenticated;\ngrant execute on function public.stockmacd_follow(uuid, jsonb, text, timestamptz, integer) to service_role;\n",
    )).toBe(true);
    expect(mig).toContain("create or replace function public.stockmacd_follow(p_user uuid, p_pairs jsonb, p_lang text, p_at timestamptz, p_cap integer)\nreturns boolean\n");
    expect(mig.match(/\nsecurity definer\nset search_path = public\nas \$\$\n/g)).toHaveLength(2);
    expect(mig).not.toMatch(/create policy/i);
    expect(mig).not.toMatch(/grant [a-z ,]+ to (anon|authenticated|public)\b/i);
    // the conflict target is the subscriptions' unique key (20260925180000)
    expect(readFileSync("supabase/migrations/20260925180000_signal_alert_rules.sql", "utf8")).toContain("unique (user_id, pair, interval, rule)");
    expect(mig).toContain('on conflict (user_id, pair, "interval", rule) do update set lang = excluded.lang, created_at = excluded.created_at;');
  });

  it("the isolation guard before the lock (read committed only), the lock key used by no other migration, the count after the lock; the note cleared only for a share nobody followed", () => {
    const guard = mig.indexOf("if current_setting('transaction_isolation') <> 'read committed' then\n    raise exception 'stockmacd_follow: needs read committed';");
    const lock = mig.indexOf("perform pg_advisory_xact_lock(391042);");
    const count = mig.indexOf("select count(*) into n from (");
    expect(guard).toBeGreaterThan(0);
    expect(lock).toBeGreaterThan(guard);
    expect(count).toBeGreaterThan(lock);
    expect(mig.indexOf("update public.signal_alert_stocks s set last_bar_at = null, bars = null, noted_at = null")).toBeGreaterThan(mig.indexOf("return false;"));
    // (two later ones take a lock of their own, by a hash of their own names: the watched positions', the push notices' keys')
    const own: Record<string, string[]> = {
      "20261229110000_fill_ingest.sql": ["(hashtext('watched_positions:' || p_user::text))", "(hashtext('watched_positions:' || p_user::text))"],
      "20261231090000_web_push.sql": ["(hashtext('web_push_vapid_keys'))"],
    };
    for (const f of readdirSync("supabase/migrations").filter((x) => x.endsWith(".sql") && x !== "20261122010000_stockmacd_any_share.sql")) {
      const text = readFileSync(`supabase/migrations/${f}`, "utf8");
      expect(text, f).not.toContain("391042");
      expect([...text.matchAll(/pg_(?:try_)?advisory\w*(\(.*\));/g)].map((m) => m[1]), f).toEqual(own[f] ?? []);
      if (!own[f]) expect(text, f).not.toContain("pg_advisory");
    }
  });
});

// ---- v41: the "stocks" run of the real index.ts over fake tables (spec 2.4, 2.5, 3.3, 3.4 and 7.1) -------------------
//
// (Last in this file: it stubs the clock, the timers and fetch, and puts them back when it is done.)

type Row = Record<string, unknown>;
const SB = "https://sb.test";
const TIME_COLS = new Set(["bar_time", "closed_at", "created_at"]);
const world = {
  subs: [] as Row[],
  alerts: [] as Row[],
  sent: [] as Array<{ to: string; subject: string; text: string }>,
  // how far behind the clock Yahoo's answer is (its newest bar and its last trade)
  yahooLag: 0,
  yahooStatus: 200,
  // Yahoo's reads, as "symbol interval range"
  yahoo: [] as string[],
  // v41: how long each Yahoo read takes (the clock moved on by it), for the run's time budget
  yahooDelayMs: 0,
  // followers whose plan lookup fails (a 503)
  failPlanFor: new Set<string>(),
  // followers whose address lookup answers this status (503: the lookup failed)
  failAuthFor: new Map<string, number>(),
  // shares whose read of signal_alerts cannot be sent at all (fetch throws): the fade's work on them fails
  alertsThrowFor: new Set<string>(),
  // shares whose read of signal_alerts is answered with a 503 (its inserts still work)
  alertsFailFor: new Set<string>(),
  // every REST read as "table select", every request that no route took, every request to v39's ride tables
  reads: [] as string[],
  unrouted: [] as string[],
  rideTables: [] as string[],
  ids: 0,
  // ---- v42 (research/allstocks-prod-spec.md section 9, "the fake world gains") ----
  // every request in order, as "METHOD what" (what: the table, "rpc/…", "yahoo chart", "yahoo search")
  log: [] as string[],
  // the subscriptions' reads as their query strings; the n-th of them (1-based) answering 503, or a body that is no list
  subsQueries: [] as string[],
  subsFailAt: 0,
  subsNotListAt: 0,
  // run after the n-th subscriptions read is answered (an untick between two pages)
  afterSubsRead: null as null | ((n: number) => void),
  // public.signal_alert_stocks: a row a share, no user id; what each write sent; a read's or a write's failing status
  stocks: [] as Row[],
  stockWrites: [] as unknown[],
  // each write's query and Prefer header, as "?query prefer"
  stockWriteAsks: [] as string[],
  stocksReadStatus: 200,
  stocksWriteStatus: 200,
  // the rpcs called, as "name body"; an rpc's answer put in place of its logic ({ status, text })
  rpcs: [] as string[],
  followAnswer: null as null | { status: number; text: string },
  countAnswer: null as null | { status: number; text: string },
  // Yahoo's search: the quotes it gives a query (made-up), its status, a search that cannot be sent; each query
  searchQuotes: ((_q: string) => []) as (q: string) => unknown[],
  searchStatus: 200,
  searchThrows: false,
  searches: [] as string[],
  // the app's callers ("Bearer tok-<user>"), each user's plan (light unless set; null: no profile row)
  plans: new Map<string, string | null>(),
  // Yahoo's chart reads that hang until their timeout (the ms given to AbortSignal.timeout, recorded), and a read's
  // time by symbol in place of yahooDelayMs
  hangFor: new Set<string>(),
  // Yahoo's chart reads whose answer comes (200) but whose body is cut by the timeout: its read takes the timeout's ms,
  // the read's signal is aborted (when the test's AbortSignal.timeout gives one that can be: its cutNow) and the body's
  // read fails as the timeout's
  cutInBodyFor: new Set<string>(),
  delayFor: new Map<string, number>(),
  timeouts: [] as number[],
  // how many bars back a chart answer reaches (0: the 60 days a `60d` read brings)
  yahooBars: 0,
  // v55 (_shared/macd-fade-touch.ts, the touch rule): the switch time each instance is given (FADE_TOUCH_FROM_MS, the
  // module's constant set for the scenarios): TOUCH_FROM_ALL, before every bar of the scenarios' bars (2025 and 2026),
  // so that they are judged by the touch rule; the real one, 2026-12-20 21:00 UTC, in the switch time's own scenario
  touchFrom: 0,
  // v55: shares whose forming bar Yahoo gives three times its open as its high so far and a quarter of it as its low so far
  // (its close still 0.7 above the open), for a bar whose line reaches both edges of the pane at once
  wideFor: new Set<string>(),
  // v56: shares whose answer has no row (a "point") or a row (a "row") of the bar forming at the trade given, and after it
  // Yahoo's point at its last price, stamped with that trade's time (ms), open = high = low = close, volume `volume`
  pointFor: new Map<string, { at: number; row?: boolean; volume?: number | null }>(),
};
// (v55: the start of 2024, before every bar the scenarios read)
const TOUCH_FROM_ALL = Date.UTC(2024, 0, 1);
const resetWorld = () => {
  Object.assign(world, { subs: [], alerts: [], sent: [], yahooLag: 0, yahooStatus: 200, yahoo: [], yahooDelayMs: 0, reads: [], unrouted: [], rideTables: [], ids: 0 });
  world.failPlanFor.clear();
  world.failAuthFor.clear();
  world.alertsThrowFor.clear();
  world.alertsFailFor.clear();
  Object.assign(world, {
    log: [], subsQueries: [], subsFailAt: 0, subsNotListAt: 0, afterSubsRead: null, stocks: [], stockWrites: [], stockWriteAsks: [], stocksReadStatus: 200, stocksWriteStatus: 200,
    rpcs: [], followAnswer: null, countAnswer: null, searchQuotes: () => [], searchStatus: 200, searchThrows: false, searches: [], timeouts: [], yahooBars: 0, touchFrom: TOUCH_FROM_ALL,
  });
  world.plans.clear();
  world.hangFor.clear();
  world.wideFor.clear();
  world.pointFor.clear();
  world.cutInBodyFor.clear();
  world.delayFor.clear();
};
// v42: a subscription row's made-up id (a uuid's shape; ids sort as their text, as PostgreSQL's uuids do)
let subIds = 0;
const nextSubId = () => `00000000-0000-4000-8000-${(++subIds).toString(16).padStart(12, "0")}`;
let clock = 0;

// Yahoo's 15-minute answer at the clock (less its lag): the bars of the 60 days before it (`range=60d`), each bar opened
// by then, the one still forming 0.7 above its open (so that a price taken from the forming bar, or from Yahoo's last
// trade, is not the judged bar's close and the price tests catch it), and Yahoo's last trade then. Every US share is
// given the same bars, a Tokyo share TOKYO's. v43: a read of `60m` (4063.T's chart) is given HOURLY's 1-hour bars, of
// the year before (`range=1y`). v44: a read of `5m` (7267.T's chart) is given FIVE's 5-minute bars, of the month before
// (`range=1mo`, 31 days here), and through Tokyo's lunch break Yahoo's last trade is the morning's closing auction
// (11:30 JST): an assumption of the code's (stocks.ts: the 11:30 auction bar closed only once the afternoon's first bar is
// in), not seen in a real answer during the break
const yahooAnswer = (sym: string, interval: string | null = "15m") => {
  const seen = clock - world.yahooLag;
  const hourly = interval === "60m";
  const five = interval === "5m";
  // v45: a Tokyo share's `30m` answer, THIRTY's bars (Yahoo's `60d` is sixty trading days, some 88 calendar days); a US
  // share's `30m` answer US30's, its `60m` answer US60's (the review of 2026-11-29: MSFT and TSLA read to the mail)
  const thirty = interval === "30m";
  const us = !sym.endsWith(".T");
  // v53: every share's read is `60m`: TSLA's answer US60's and 4063.T's HOURLY's (their scenarios of v43 and v45), any
  // other US share's the scenarios' 1-hour bars ({ times, ends, closes }) and any other Tokyo share's TOKYO's, as v41
  // to v52 gave them their 15-minute ones; a `15m` answer (asked for by no run now) the 15-minute bars of v41 to v52's
  // shape, made on the same closes (FIFTEEN)
  const S = hourly
    ? us
      ? sym === US60.sym
        ? US60
        : { times, ends, closes }
      : sym === HOURLY.sym
        ? HOURLY
        : TOKYO
    : five
      ? FIVE
      : thirty
        ? us
          ? US30
          : THIRTY
        : sym.endsWith(".T")
          ? FIFTEEN.jp
          : FIFTEEN.us;
  const back = (hourly ? 365 : five ? 31 : thirty ? 88 : 60) * 24 * H;
  let last = -1;
  let from = 0;
  for (let k = 0; k < N && S.times[k] <= seen; k++) {
    last = k;
    if (S.times[k] < seen - back) from = k + 1;
  }
  const ts: number[] = [];
  const q = { open: [] as number[], high: [] as number[], low: [] as number[], close: [] as number[], volume: [] as number[] };
  if (world.yahooBars > 0) from = Math.max(from, last - world.yahooBars + 1);
  for (let k = from; k <= last; k++) {
    const open = k > 0 ? S.closes[k - 1] : S.closes[k];
    const close = S.ends[k] <= seen ? S.closes[k] : Number((open + 0.7).toFixed(2));
    const wide = S.ends[k] > seen && world.wideFor.has(sym);
    ts.push(S.times[k] / 1000);
    q.open.push(open);
    q.high.push(wide ? Number((open * 3).toFixed(2)) : Math.max(open, close));
    q.low.push(wide ? Number((open * 0.25).toFixed(2)) : Math.min(open, close));
    q.close.push(close);
    q.volume.push(1000);
  }
  // v56: the point at Yahoo's last price, in the place of the forming bar's row or after it (world.pointFor)
  const point = world.pointFor.get(sym);
  if (point && ts.length > 0) {
    const price = q.close[q.close.length - 1];
    if (!point.row) for (const a of [ts, q.open, q.high, q.low, q.close, q.volume]) a.pop();
    ts.push(point.at / 1000);
    for (const a of [q.open, q.high, q.low, q.close]) a.push(price);
    (q.volume as Array<number | null>).push(point.volume === undefined ? 0 : point.volume);
    return { chart: { result: [{ meta: { symbol: sym, gmtoffset: -14400, regularMarketPrice: price, regularMarketTime: Math.floor(point.at / 1000) }, timestamp: ts, indicators: { quote: [q] } }] } };
  }
  // (v44: the lunch break on the 5-minute answer, above)
  const local = (((seen + 9 * H) % (24 * H)) + 24 * H) % (24 * H);
  const lunch = (five || thirty) && !us && local > (11 * 60 + 30) * MIN && local < (12 * 60 + 30) * MIN;
  const market = lunch ? seen - (local - (11 * 60 + 30) * MIN) : seen;
  return { chart: { result: [{ meta: { symbol: sym, gmtoffset: -14400, regularMarketPrice: q.close[q.close.length - 1], regularMarketTime: Math.floor(market / 1000) }, timestamp: ts, indicators: { quote: [q] } }] } };
};

// PostgREST's filters, as far as the run uses them
const unquote = (v: string) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v);
const same = (col: string, a: unknown, b: string) => (TIME_COLS.has(col) ? Date.parse(String(a)) === Date.parse(b) : String(a) === b);
const condOf = (col: string, expr: string): ((r: Row) => boolean) => {
  const dot = expr.indexOf(".");
  const op = expr.slice(0, dot);
  // v42: in.("A","B") (the shares, quoted as set_many quotes them)
  if (op === "in") {
    const list = new Set(expr.slice(dot + 1).replace(/^\(|\)$/g, "").split(",").map(unquote));
    return (r) => r[col] !== null && r[col] !== undefined && list.has(String(r[col]));
  }
  const val = unquote(expr.slice(dot + 1));
  if (op === "eq") return (r) => r[col] !== null && r[col] !== undefined && same(col, r[col], val);
  // v42: gt. (the paging by key: ids compared as their text) and gte. (times)
  const cmp = (a: unknown) => (TIME_COLS.has(col) ? Math.sign(Date.parse(String(a)) - Date.parse(val)) : String(a) < val ? -1 : String(a) > val ? 1 : 0);
  if (op === "gt") return (r) => r[col] !== null && r[col] !== undefined && cmp(r[col]) > 0;
  if (op === "gte") return (r) => r[col] !== null && r[col] !== undefined && cmp(r[col]) >= 0;
  throw new Error(`a filter the fake does not know: ${col}=${expr}`);
};
const META = new Set(["select", "order", "limit", "on_conflict"]);
const whereOf = (u: URL): ((r: Row) => boolean) => {
  const conds: Array<(r: Row) => boolean> = [];
  for (const [k, v] of u.searchParams) if (!META.has(k)) conds.push(condOf(k, v));
  return (r) => conds.every((c) => c(r));
};
const pick = (r: Row, select: string | null): Row => (select === null || select === "*" ? { ...r } : Object.fromEntries(select.split(",").map((c) => [c, r[c] ?? null])));
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const empty = (status: number) => new Response(null, { status });

const fakeFetch = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  const method = init?.method ?? "GET";
  const body = typeof init?.body === "string" ? JSON.parse(init.body) : null;
  if (url.startsWith("https://query1.finance.yahoo.com/v8/finance/chart/")) {
    const u = new URL(url);
    const sym = decodeURIComponent(u.pathname.split("/").pop()!);
    world.yahoo.push(`${sym} ${u.searchParams.get("interval")} ${u.searchParams.get("range")}`);
    world.log.push("GET yahoo chart");
    // v42: a read that hangs is cut at the timeout it was given (AbortSignal.timeout's ms, recorded by the test)
    const cutAfter = (init?.signal as (AbortSignal & { cutAfterMs?: number }) | undefined)?.cutAfterMs;
    if (world.hangFor.has(sym)) {
      clock += cutAfter ?? 0;
      throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    }
    // v42: the answer's head comes, then its body is cut at the timeout (r.json() rejects, the signal aborted)
    if (world.cutInBodyFor.has(sym)) {
      const signal = init?.signal as (AbortSignal & { cutNow?: () => void }) | undefined;
      const cutBody = async (): Promise<never> => {
        clock += cutAfter ?? 0;
        signal?.cutNow?.();
        throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
      };
      return { ok: true, status: 200, body: null, json: cutBody, text: cutBody } as unknown as Response;
    }
    // (a slow read: the clock moves on by it before the answer comes)
    clock += world.delayFor.get(sym) ?? world.yahooDelayMs;
    return world.yahooStatus === 200 ? reply(yahooAnswer(sym, u.searchParams.get("interval"))) : reply({}, world.yahooStatus);
  }
  // v42: Yahoo's search (the made-up quotes the test gives a query)
  if (url.startsWith("https://query2.finance.yahoo.com/v1/finance/search?")) {
    const q = new URL(url).searchParams.get("q") ?? "";
    world.searches.push(q);
    world.log.push("GET yahoo search");
    if (world.searchThrows) throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
    return world.searchStatus === 200 ? reply({ quotes: world.searchQuotes(q) }) : reply({}, world.searchStatus);
  }
  // v42: the app's caller ("Bearer tok-<user>")
  if (url === `${SB}/auth/v1/user`) {
    const auth = new Headers(init?.headers).get("Authorization") ?? "";
    const user = auth.startsWith("Bearer tok-") ? auth.slice("Bearer tok-".length) : null;
    return user ? reply({ id: user, email: `${user}@example.test` }) : reply({ message: "no" }, 401);
  }
  if (url === "https://api.resend.com/emails") {
    world.sent.push({ to: body.to[0], subject: body.subject, text: body.text });
    return reply({ id: `re_${world.sent.length}` });
  }
  if (url.startsWith(`${SB}/auth/v1/admin/users/`)) {
    const uid = decodeURIComponent(url.split("/").pop()!);
    const failed = world.failAuthFor.get(uid);
    if (failed !== undefined) return reply({ message: "boom" }, failed);
    return reply({ id: uid, email: `${uid}@example.test` });
  }
  if (!url.startsWith(`${SB}/rest/v1/`)) {
    world.unrouted.push(`${method} ${url.slice(0, 90)}`);
    return new Response("not found", { status: 404 });
  }
  const u = new URL(url);
  const table = u.pathname.slice("/rest/v1/".length);
  const select = u.searchParams.get("select");
  // v39's ride tables: any request to them is noted (spec 7.1: a shares run makes none), and answered as a table
  // that is not there
  if (table.startsWith("macd_ride")) {
    world.rideTables.push(`${method} ${table}`);
    return reply({ message: `relation "public.${table}" does not exist` }, 404);
  }
  if (method === "GET") world.reads.push(`${table} ${select ?? "*"}`);
  world.log.push(`${method} ${table}`);
  if (table === "rpc/track_outcomes_sweep_token") return reply("tok");
  const where = whereOf(u);
  if (table === "signal_alert_subscriptions" && method === "GET") {
    // v42: rows get their made-up ids; ordered (id.asc, created_at.asc) and limited as PostgREST would; a page that fails
    for (const r of world.subs) if (r.id === undefined) r.id = nextSubId();
    world.subsQueries.push(u.searchParams.toString());
    const n = world.subsQueries.length;
    if (world.subsFailAt === n) return reply({ message: "boom" }, 503);
    if (world.subsNotListAt === n) return reply({ rows: [] });
    let rows = world.subs.filter(where);
    const order = u.searchParams.get("order");
    if (order === "id.asc") rows = [...rows].sort((a, b) => (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0));
    if (order === "created_at.asc") rows = [...rows].sort((a, b) => Date.parse(String(a.created_at)) - Date.parse(String(b.created_at)));
    const limit = u.searchParams.get("limit");
    if (limit !== null) rows = rows.slice(0, Number(limit));
    const out = reply(rows.map((r) => pick(r, select)));
    world.afterSubsRead?.(n);
    return out;
  }
  if (table === "signal_alert_subscriptions" && method === "DELETE") {
    world.subs = world.subs.filter((r) => !where(r));
    return empty(204);
  }
  if (table === "profiles" && method === "GET") {
    const uid = u.searchParams.get("id")!.slice(3);
    if (world.failPlanFor.has(uid)) return reply({ message: "boom" }, 503);
    const plan = world.plans.has(uid) ? world.plans.get(uid)! : "light";
    return reply(plan === null ? [] : [{ plan }]);
  }
  if (table === "signal_events" && method === "GET") return reply([]);
  // v42: public.signal_alert_stocks, its checks as the migration's (the pair's shape, a name of 1 to 100 code points)
  if (table === "signal_alert_stocks") {
    if (method === "GET") return world.stocksReadStatus === 200 ? reply(world.stocks.filter(where).map((r) => pick(r, select))) : reply({ message: "boom" }, world.stocksReadStatus);
    if (method === "POST") {
      world.stockWrites.push(body);
      // (what each write asked for: its query and its Prefer header)
      const prefer = new Headers(init?.headers).get("Prefer") ?? "";
      world.stockWriteAsks.push(`${u.search} ${prefer}`);
      if (world.stocksWriteStatus !== 200) return reply({ message: "boom" }, world.stocksWriteStatus);
      const items = (Array.isArray(body) ? body : [body]) as Row[];
      const shape = (p: unknown) => typeof p === "string" && (/^[A-Z]{1,5}(-[A-Z]{1,2})?$/.test(p) || /^[0-9][0-9A-Z]{3}\.T$/.test(p));
      const nameOk = (v: unknown) => v === null || v === undefined || (typeof v === "string" && [...v].length >= 1 && [...v].length <= 100);
      if (!items.every((x) => shape(x.pair) && nameOk(x.name))) return reply({ message: "check" }, 400);
      // as PostgREST: a POST is a plain INSERT unless Prefer asks for a resolution (merge-duplicates: ON CONFLICT DO
      // UPDATE of the body's columns; ignore-duplicates: DO NOTHING) on on_conflict's columns (the primary key, pair,
      // when none is given); so a pair already there, with no resolution, fails the whole request (409, 23505) and
      // nothing of it is written
      const resolution = prefer.split(",").map((x) => x.trim()).find((x) => x.startsWith("resolution="))?.slice("resolution=".length) ?? null;
      const target = u.searchParams.get("on_conflict");
      if (resolution !== null && target !== null && target !== "pair") return reply({ code: "42P10", message: "there is no unique or exclusion constraint matching the ON CONFLICT specification" }, 400);
      if (resolution === null && items.some((x) => world.stocks.some((r) => r.pair === x.pair))) {
        return reply({ code: "23505", message: 'duplicate key value violates unique constraint "signal_alert_stocks_pkey"' }, 409);
      }
      for (const x of items) {
        const there = world.stocks.find((r) => r.pair === x.pair);
        if (there && resolution === "merge-duplicates") Object.assign(there, x);
        else if (!there) world.stocks.push({ name: null, checked_at: null, last_bar_at: null, bars: null, noted_at: null, ...x });
      }
      return empty(201);
    }
  }
  // v42: the two functions of the migration, with its logic (the count; the locked call, which clears the note of a
  // share nobody followed when it saves it)
  if (table === "rpc/stockmacd_followed_count") {
    world.rpcs.push("stockmacd_followed_count");
    if (world.countAnswer) return new Response(world.countAnswer.text, { status: world.countAnswer.status });
    return reply(new Set(world.subs.filter((r) => r.rule === "stockmacd" && r.interval === "15min").map((r) => r.pair)).size);
  }
  if (table === "rpc/stockmacd_follow") {
    world.rpcs.push(`stockmacd_follow ${JSON.stringify(body.p_pairs)}`);
    if (world.followAnswer) return new Response(world.followAnswer.text, { status: world.followAnswer.status });
    const asked: string[] = Array.isArray(body.p_pairs) ? [...new Set<string>(body.p_pairs.map(String))] : [];
    const shape = (p: string) => /^[A-Z]{1,5}(-[A-Z]{1,2})?$/.test(p) || /^[0-9][0-9A-Z]{3}\.T$/.test(p);
    if (typeof body.p_user !== "string" || asked.length === 0 || !["ja", "en"].includes(body.p_lang) || !asked.every(shape)) {
      return reply({ message: "stockmacd_follow: bad arguments" }, 400);
    }
    const followedNow = new Set(world.subs.filter((r) => r.rule === "stockmacd" && r.interval === "15min").map((r) => String(r.pair)));
    if (new Set([...followedNow, ...asked]).size > body.p_cap && asked.some((p) => !followedNow.has(p))) return reply(false);
    for (const r of world.stocks) if (asked.includes(String(r.pair)) && !followedNow.has(String(r.pair))) Object.assign(r, { last_bar_at: null, bars: null, noted_at: null });
    for (const pair of asked) {
      const there = world.subs.find((r) => r.user_id === body.p_user && r.pair === pair && r.interval === "15min" && r.rule === "stockmacd");
      if (there) Object.assign(there, { lang: body.p_lang, created_at: body.p_at });
      else world.subs.push({ id: nextSubId(), user_id: body.p_user, pair, interval: "15min", rule: "stockmacd", lang: body.p_lang, created_at: body.p_at });
    }
    return reply(true);
  }
  if (table === "signal_alerts") {
    if (method === "GET") {
      // (as Deno says a request it could not send: its URL in the message)
      if (world.alertsThrowFor.has((u.searchParams.get("pair") ?? "").slice(3))) throw new TypeError(`error sending request for url (${url})`);
      if (world.alertsFailFor.has((u.searchParams.get("pair") ?? "").slice(3))) return reply({ message: "boom" }, 503);
      return reply(world.alerts.filter(where).map((r) => pick(r, select)));
    }
    if (method === "POST") {
      const key = (r: Row) => [r.user_id, r.kind, r.pair, r.interval, Date.parse(String(r.bar_time)), r.side, r.rule].join("|");
      if (world.alerts.some((r) => key(r) === key(body))) return reply([], 201);
      const row = { ...body, id: `alert-${++world.ids}` };
      world.alerts.push(row);
      return reply([{ id: row.id }], 201);
    }
    if (method === "PATCH") {
      for (const r of world.alerts.filter(where)) Object.assign(r, body);
      return empty(204);
    }
  }
  world.unrouted.push(`${method} ${table}?${u.searchParams.toString().slice(0, 90)}`);
  return reply([], 200);
};

type Handler = (req: Request) => Promise<Response>;
type Read = Record<string, unknown> & { pair?: string; signals?: string[]; fade?: Record<string, unknown> };
type Summary = Record<string, unknown> & { reads?: Read[] };

// ---- v44: 7267.T's signal, its row and its mail on the 5-minute chart -------------------------------------------------

// 7267.T's fade signal as v44 to v52's run made it (index.ts stockFade on its 5-minute chart, the chart named: v53 judges
// it on its 1-hour chart, stockmacdChartOf); `openAt`, when given, puts the same entry on another bar of FIVE
const fiveSig = (i: number, openAt = i): IndicatorSignal =>
  fadeSignal("stockmacd", FIVE.sym, "5min", fEntryAt(i)!, { openMs: FIVE.times[openAt], closeMs: FIVE.ends[openAt], close: FIVE.closes[openAt], price: FIVE.closes[openAt] });
// v53: 7267.T's signal on its 1-hour chart as the run makes it (stockmacdChartOf), on TOKYO's 1-hour bars and closes
// (made, no real price), the entry at bar i, `openAt` another bar of TOKYO
const hondaSig = (i: number, openAt = i): IndicatorSignal =>
  fadeSignal("stockmacd", "7267.T", stockmacdChartOf("7267.T"), tEntryAt(i)!, { openMs: TOKYO.times[openAt], closeMs: stockBarEnd("7267.T", TOKYO.times[openAt]), close: TOKYO.closes[openAt], price: TOKYO.closes[openAt] });
// its items 8 and 10 (stocks.ts renderStockMail, v44): Yahoo's delay measured on the 1-hour reads, with the "not
// measured yet" clause of the 5-minute chart; the owner's choices with this share's 5-minute bars named as the owner's
// (2026-11-29) beside the other shares' 15-minute ones (save those given a chart of their own), and the pane stated as
// the newest 120 bars of the 5-minute chart
const ITEM8_TOKYO_5M_JA = "東証の値段は Yahoo では約15分遅れて届きます（2026-11-06 に、1時間足の読み込みで測りました）。そのため、このメールは足が確定してから15分ほど後に判定して送ります（5分足で実際に何分後になるかは、まだ測っていません。読み込みで判定するのは、その時に確定している一番新しい足だけです）。";
const ITEM8_TOKYO_5M_EN = "Yahoo's Tokyo prices come about 15 minutes late (measured on 2026-11-06, on the 1-hour reads), so this email is judged and sent some 15 minutes after the bar closed (how many minutes on 5-minute bars has not been measured yet; a read judges only the newest bar closed by then).";
const ITEM10_5M_JA =
  "この決まりは Sextant 独自のもので、公開されているインジケーターではありません。100%・足の確定で判定すること・逆張りの向き（株にも当てはめること）・利確と損切りの値段を書かないことは、アプリのオーナーが決めたものです。この銘柄を5分足で判定すること（ほかの株は、銘柄ごとに別の時間足にしたものを除いて、15分足で判定します）も、アプリのオーナーが決めたものです（2026-11-29）。MACD の枠は5分足の新しい120本で、アプリの5分足のチャートの枠と同じです。";
const ITEM10_5M_EN =
  "This rule is Sextant's own, not a published indicator. 100%, judging at the bar's close, the fade side (shares included) and stating no take-profit or stop price are the app owner's choices. Judging this share on 5-minute bars (the other shares are judged on 15-minute bars, except those given a chart of their own) is the app owner's choice too (2026-11-29). The MACD pane is the newest 120 bars of the 5-minute chart, the same as the app's 5-minute chart's pane.";

describe("v44 7267.T on the 5-minute chart (v44 to v52; v53: cancelled, 7267.T on its 1-hour chart as every share)", () => {
  it("v53: 7267.T is judged on '1h'; its signal on '1h' carries the v9 1-hour id; v44 to v52's '5min' signal still builds its row's id (the record's) but is no chart it is judged on; the other shares' rows the 1-hour id", () => {
    expect(stockmacdChartOf("7267.T")).toBe("1h");
    expect(isStockmacdJudged("7267.T", "1h")).toBe(true);
    for (const iv of ["5min", "15min", "30min"]) expect(isStockmacdJudged("7267.T", iv), iv).toBe(false);
    const s = hondaSig(T_LUNCH);
    expect(s).toMatchObject({ rule: "stockmacd", pair: "7267.T", interval: "1h", side: "BUY", barTime: iso(TOKYO.times[T_LUNCH]), closedAt: iso(TOKYO.ends[T_LUNCH]), close: TOKYO.closes[T_LUNCH], sl: null, tps: null });
    expect(signalRow(s)).toEqual({
      bar_time: iso(TOKYO.times[T_LUNCH]), closed_at: iso(TOKYO.ends[T_LUNCH]), side: "BUY", entry: TOKYO.closes[T_LUNCH], stop: null, target: null, rule: S1H_ID,
    });
    expect(rideSignalTag(s)).toBe("stockmacd:BUY");
    // v44 to v52's 5-minute signal: its row's id is still built (the rows written then keep it)
    const old = fiveSig(F_BUY);
    expect(old).toMatchObject({ pair: "7267.T", interval: "5min", side: "BUY", closedAt: iso(FIVE.times[F_BUY] + 5 * MIN) });
    expect(signalRow(old)).toMatchObject({ side: "BUY", rule: S5_ID });
    expect(signalRow(fiveSig(F_SELL))).toMatchObject({ side: "SELL", rule: S5_ID });
    // the other shares' rows: the 1-hour id
    expect(signalRow(hourSig(H_MID)).rule).toBe(S1H_ID);
    expect(signalRow(tokyoSig(T_MID)).rule).toBe(S1H_ID);
    expect(signalRow(usSig(I_SELL)).rule).toBe(S1H_ID);
  });

  it("v53: a BUY at 7267.T's 11:00 bar, Japanese and English: 「1時間足」 / \"1-hour\", the bar by its end (11:30), the break, Yahoo's delay as every Tokyo share's on 1-hour bars, item 10 every share's (v55: the touch rule's words, the bar by its open and end and the moment seen); v44 to v52's 5-minute mail is refused and its sentences are in no mail", () => {
    const s = hondaSig(T_LUNCH);
    const f = s.fade!;
    const md = mdOf(f.bottom);
    const ja = renderIndicatorMail(s, "ja");
    expect(ja).toEqual(renderStockMail(s, "ja"));
    // (v53 and v54: 「…100%で確定」, the bar judged by its end, the close; v55: the touch rule's words, stockTextJa)
    expect(ja.subject).toBe("【Sextant】ホンダ（7267.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
    expect(ja.text).toBe(stockTextJa(s, "ホンダ（7267.T、東証）", md, yenJa));
    expect(ja.text).toContain("\n\n足: 2026-04-02 11:00〜11:30（日本時間）の1時間足。見た時: 2026-04-02 11:30（日本時間）\n");
    expect(ja.text).toContain(`\n見た時の値段: ${TOKYO.closes[T_LUNCH].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n${ITEM6_JA}\n\n${ITEM7_JA}\n\n${ITEM8_TOKYO_1H_JA}\n\n${ITEM9_V55_JA}\n\n${ITEM10_1H_JA}\n\n`);
    const en = renderIndicatorMail(s, "en");
    expect(en.subject).toBe("[Sextant] Honda Motor (7267.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
    expect(en.text).toBe(stockTextEn(s, "Honda Motor (7267.T, Tokyo)", md, yenEn));
    expect(en.text).toContain("\nBar: the 1-hour bar from 2026-04-02 02:00 to 02:30 UTC (2026-04-02 11:00 to 11:30 JST); seen at 2026-04-02 02:30 UTC (2026-04-02 11:30 JST)\n");
    // v44 to v52's 5-minute mail of 7267.T is refused
    expect(() => renderStockMail(fiveSig(F_BUY), "ja")).toThrow('the stock MACD email: 7267.T is not judged on "5min" (its chart is 1h)');
    expect(() => renderIndicatorMail(fiveSig(F_SELL), "en")).toThrow('the stock MACD email: 7267.T is not judged on "5min" (its chart is 1h)');
    // none of the 5-minute chart's sentences, nor its day (2026-11-29), in any share's mail
    for (const sig of [s, hondaSig(T_LAST), hourSig(H_MID), tokyoSig(T_MID), usSig(I_BUY)]) {
      const mj = renderStockMail(sig, "ja").text;
      const me = renderStockMail(sig, "en").text;
      for (const no of [ITEM8_TOKYO_5M_JA, ITEM10_5M_JA, "5分足", "2026-11-29", "2026-11-27", "必ず戻"]) expect(mj, `${sig.pair} ${no}`).not.toContain(no);
      for (const no of [ITEM8_TOKYO_5M_EN, ITEM10_5M_EN, "5-minute", "2026-11-29", "2026-11-27"]) expect(me, `${sig.pair} ${no}`).not.toContain(no);
    }
  });

  it("v53: the break on 7267.T's 1-hour chart: at the 11:00 bar (ending at the lunch break, 11:30) and the 15:00 bar (ending at the closing auction, 15:30), not at the 13:00 bar inside the session; a SELL a short sale (v44 to v52: the 11:25 and 15:20 5-minute bars)", () => {
    expect(jst(TOKYO.times[T_LUNCH])).toBe("2026-04-02 11:00");
    expect(jst(TOKYO.times[T_LAST])).toBe("2026-01-30 15:00");
    expect(jst(TOKYO.times[T_MID])).toBe("2026-03-19 13:00");
    expect(stockBarBreak("7267.T", TOKYO.times[T_LUNCH])).not.toBeNull();
    expect(stockBarBreak("7267.T", TOKYO.times[T_LAST])).not.toBeNull();
    expect(stockBarBreak("7267.T", TOKYO.times[T_MID])).toBeNull();
    // (v53 and v54: 「この足の終値: …」 and BREAK_V54_*; v55: the price when seen, then, seen at or after the bar's end,
    // BREAK_*)
    const withBreak = renderStockMail(hondaSig(T_LUNCH), "ja").text;
    expect(withBreak).toContain(`\n見た時の値段: ${TOKYO.closes[T_LUNCH].toFixed(1)}円（読んだ時の Yahoo のこの足の最新の値段。足が確定していれば、その終値です。東証の値段は約15分遅れです）\n${BREAK_JA}\n\n${ITEM6_JA}`);
    expect(renderStockMail(hondaSig(T_LAST), "en").text).toContain(`\nPrice when seen: ${TOKYO.closes[T_LAST].toFixed(1)} yen (Yahoo's latest price of this bar when it was read; its close if the bar had closed by then; Tokyo's prices come about 15 minutes late)\n${BREAK_EN}\n\n${ITEM6_EN}`);
    for (const no of [BREAK_JA, BREAK_ON_JA, BREAK_V54_JA]) expect(renderStockMail(hondaSig(T_MID), "ja").text, no).not.toContain(no);
    for (const no of [BREAK_V54_JA]) expect(withBreak, no).not.toContain(no);
    const sell = renderStockMail(hondaSig(T_MID), "ja");
    expect(sell.subject).toBe("【Sextant】ホンダ（7267.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
    expect(sell.text).toContain("ホンダ（7267.T、東証）の1時間足で、MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。");
  });

  it("a signal off its share's chart is refused (v53: every share's chart is '1h'): 7267.T's on '5min', '15min' or '30min', 4063.T's, 9432.T's, 8306.T's, AAPL's, MSFT's and a searched share's on '5min', '15min' or '30min'; each on '1h' is mailed", () => {
    const s = hondaSig(T_LUNCH);
    for (const pair of ["7267.T", "4063.T", "9432.T", "8306.T", "AAPL", "MSFT", "XYZ"]) {
      for (const interval of ["5min", "15min", "30min"]) {
        expect(() => renderStockMail({ ...s, pair, interval }, "ja"), `${pair} ${interval}`).toThrow(`the stock MACD email: ${pair} is not judged on "${interval}" (its chart is 1h)`);
      }
      expect(renderStockMail({ ...s, pair, interval: "1h" }, "ja").subject, pair).toContain("1時間足");
    }
  });

  it("v53: every share's mail carries the same item 10 (every share on 1-hour bars, 2026-12-11, not measured; v55: and sending during the bar, 2026-12-17, not measured), none v43 to v52's \"the other shares are judged on 15-minute bars, except those given a chart of their own\"", () => {
    for (const sig of [hourSig(H_MID), tokyoSig(T_MID), hondaSig(T_LUNCH), usSig(I_SELL)]) {
      expect(renderStockMail(sig, "ja").text, sig.pair).toContain(ITEM10_1H_JA);
      expect(renderStockMail(sig, "en").text, sig.pair).toContain(ITEM10_1H_EN);
      expect(renderStockMail(sig, "ja").text, sig.pair).not.toContain(ITEM10_1H_V54_JA);
      expect(renderStockMail(sig, "en").text, sig.pair).not.toContain(ITEM10_1H_V54_EN);
      expect(renderStockMail(sig, "ja").text, sig.pair).not.toContain("銘柄ごとに別の時間足");
      expect(renderStockMail(sig, "en").text, sig.pair).not.toContain("except those given a chart of their own");
    }
  });
});

describe("v41 the shares' run: the real index.ts replayed over fake tables (spec 2.4, 2.5, 3.3, 3.4 and 7.1)", () => {
  let captured: Handler | null = null;
  const realSetTimeout = globalThis.setTimeout;
  beforeAll(() => {
    vi.stubGlobal("Deno", {
      env: { get: (k: string) => ({ SUPABASE_URL: SB, SUPABASE_ANON_KEY: "anon", SUPABASE_SERVICE_ROLE_KEY: "svc", RESEND_API_KEY: "re_test" } as Record<string, string>)[k] },
      serve: (h: Handler) => {
        captured = h;
      },
    });
    vi.stubGlobal("fetch", fakeFetch);
    // the function's sleeps (Resend two a second) pass at once, the clock moved on by them
    vi.stubGlobal("setTimeout", (fn: () => void, ms?: number) => {
      clock += Math.max(0, ms ?? 0);
      return realSetTimeout(fn, 0);
    });
    vi.spyOn(Date, "now").mockImplementation(() => clock);
    // (absent in the test DOM, always there in Deno)
    const signal = AbortSignal as unknown as { timeout?: (ms: number) => AbortSignal };
    if (typeof signal.timeout !== "function") signal.timeout = () => new AbortController().signal;
  });
  afterAll(() => {
    vi.doUnmock("../../supabase/functions/_shared/macd-fade-touch.ts");
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  beforeEach(() => resetWorld());

  // one import of the module is one instance: nothing of an earlier one's memory is in it
  const INDEX = "../../supabase/functions/signal-alerts/index.ts";
  // v55: the touch rule's module, whose switch time each instance is given (world.touchFrom)
  const TOUCH = "../../supabase/functions/_shared/macd-fade-touch.ts";
  const instance = async (): Promise<Handler> => {
    vi.resetModules();
    const from = world.touchFrom;
    vi.doMock(TOUCH, async (importOriginal) => ({ ...(await importOriginal<Record<string, unknown>>()), FADE_TOUCH_FROM_MS: from }));
    captured = null;
    await import(/* @vite-ignore */ INDEX);
    if (!captured) throw new Error("the function did not start");
    return captured;
  };
  // a run of the "stocks" mode at `when`
  const run = async (h: Handler, when: number): Promise<Summary> => {
    clock = when;
    const res = await h(new Request("https://fn.test/signal-alerts", { method: "POST", headers: { "x-sweep-token": "tok", "Content-Type": "application/json" }, body: JSON.stringify({ mode: "stocks" }) }));
    expect(res.status).toBe(200);
    const text = await res.text();
    // no run's record holds a follower, an address or a row id
    for (const no of ["userA", "userB", "userC", "example.test", "alert-", "user_id"]) expect(text, no).not.toContain(no);
    return JSON.parse(text) as Summary;
  };
  const fresh = async (when: number) => run(await instance(), when);
  // `minute` minutes and a second after bar i closed
  const after = (i: number, minute: number) => closeOf(i) + minute * MIN + 1_000;
  const follow = (user: string, pair = SYM, lang = "ja", interval = "15min") => ({ user_id: user, pair, interval, lang, rule: "stockmacd" });
  const readOf = (s: Summary, pair = SYM): Read | undefined => (s.reads ?? []).find((r) => r.pair === pair);
  const mails = () => world.sent.map((m) => `${m.to.split("@")[0]}: ${m.subject}`);
  // (v53: every share's mail on its 1-hour chart; v55: 「…100%に届きました」 / "reached 100%", v49 to v54 「…100%で確定」)
  const BUY_SUBJECT = "【Sextant】アップル（AAPL）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）";
  const SELL_SUBJECT = "【Sextant】アップル（AAPL）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）";
  // v55 (the touch rule): the scenarios' bars as the fake Yahoo gives them (yahooAnswer): bar k of S closed (its open the
  // close before, its high and low the larger and the smaller of the two) or still forming (0.7 above its open: its high
  // and its close so far, its low the open); the closed bars up to bar n
  type Bars = { times: number[]; ends: number[]; closes: number[] };
  const US_BARS: Bars = { times, ends, closes };
  const barOf = (S: Bars, k: number, forming = false): StockBar => {
    const open = k > 0 ? S.closes[k - 1] : S.closes[k];
    const close = forming ? Number((open + 0.7).toFixed(2)) : S.closes[k];
    return { datetime: dt(S.times[k]), open, high: Math.max(open, close), low: Math.min(open, close), close, open_ms: S.times[k], end: S.ends[k], closed: !forming };
  };
  const barsTo = (S: Bars, n: number): StockBar[] => Array.from({ length: n + 1 }, (_, k) => barOf(S, k));
  // the touch rule at bar k (stocks.ts stockTouchAt), caught up after its close (its final high and low) or forming
  const touchOf = (S: Bars, k: number, forming = false) => stockTouchAt(barsTo(S, k - 1), barOf(S, k, forming));
  // a bar's record as the run writes it (index.ts stockTouch: `fade` for the catch-up, `touch` for the bar forming):
  // the side, the price (the bar's close as read) and the high and low it was judged on, then what the run adds
  const recOf = (S: Bars, k: number, forming = false, more: Record<string, unknown> = {}) => {
    const b = barOf(S, k, forming);
    const e = touchOf(S, k, forming).entry;
    return { entry: e ? e.side : null, price: e ? b.close : null, high: b.high, low: b.low, ...more };
  };
  // the signal the run mails for bar k of `sym` (on S's bars), seen at `when` (its closedAt; its barEnd the bar's end)
  const seenSig = (S: Bars, sym: string, k: number, when: number, forming = false): IndicatorSignal => {
    const b = barOf(S, k, forming);
    return fadeSignal("stockmacd", sym, "1h", touchOf(S, k, forming).entry!, { openMs: S.times[k], closeMs: when, barEndMs: S.ends[k], close: b.close, price: b.close });
  };
  // the minute a run at `when` reads for (stocks.ts stockTouchDue)
  const minuteOf = (when: number) => iso(Math.floor(when / MIN) * MIN);

  // nothing the run asked for went unanswered; no read took every column or an alert's error; the bar's rows are
  // read whatever their side (one side a bar); Yahoo is read for the share's chart (v41 to v52 the 15-minute bars,
  // `15m` over `60d`, spec 3.3 item 2; v53 every share's 1-hour bars, `60m` over `1y`); and, spec 7.1, a shares run
  // makes no request to v39's ride tables (public.macd_rides, macd_ride_state)
  const clean = () => {
    expect(world.unrouted).toEqual([]);
    expect(world.rideTables).toEqual([]);
    for (const r of world.reads) {
      expect(r, r).not.toMatch(/ \*$/);
      expect(r, r).not.toContain("error");
      if (r.startsWith("signal_alerts ")) expect(r).toBe("signal_alerts user_id,side");
    }
    // (v42: a share of any shape, BRK-B's dash too)
    // (v43: 4063.T's on its 1-hour chart, `60m` over `1y`, the live chart's read of that chart; v44: 7267.T's on its
    // 5-minute chart, `5m` over `1mo`, the live chart's read of that chart)
    // (v45: every share on its own chart's read, the map's: `60m` over `1y`, `30m` over `60d`, `5m` over `1mo`, else `15m`
    // over `60d`; v53: every share's `60m` over `1y`)
    const READ: Record<string, string> = { "1h": "60m 1y", "30min": "30m 60d", "5min": "5m 1mo", "15min": "15m 60d" };
    for (const y of world.yahoo) {
      expect(y).toMatch(/^[A-Z0-9.-]+ [0-9]+m [0-9a-z]+$/);
      expect(y.slice(y.indexOf(" ") + 1), y).toBe(READ[stockmacdChartOf(y.split(" ")[0])]);
      expect(y.slice(y.indexOf(" ") + 1), y).toBe("60m 1y");
    }
  };

  it("a US share's BUY caught up at its close (v55: the touch rule, by the bar's final low): one email a follower, the price the bar's close, closed_at the moment seen; read again each minute by fresh instances while the bar is fresh, nobody is mailed twice and a follower whose plan lookup failed is mailed then; the row; the next bar caught up at its close; nothing asked of v39's ride tables", async () => {
    world.subs = [follow("userA"), follow("userB")];
    world.failPlanFor.add("userB");
    // (the bar's final low reaches the bottom; while it formed, as the fake gives it, it did not)
    expect(touchOf(US_BARS, I_BUY).entry?.side).toBe("BUY");
    expect(touchOf(US_BARS, I_BUY, true).entry).toBeNull();
    expect(touchOf(US_BARS, I_BUY + 1, true).entry).toBeNull();
    const w0 = after(I_BUY, 0);
    const s0 = await fresh(w0);
    expect(s0).toMatchObject({ ok: true, mode: "stocks", subscriptions: 2, sent: 1, not_allowed: 1 });
    expect(String(s0.version)).toMatch(/^signal-alerts-v56-/);
    // (the follower whose lookup failed got no row: said, with no name); the bar forming after it (I_BUY + 1, opened
    // at the close) judged too, no touch
    expect(readOf(s0)).toMatchObject({
      pair: SYM, due: iso(closeOf(I_BUY)), bars: I_BUY + 1, newest: dt(times[I_BUY]), close: closes[I_BUY], market_time: iso(w0), forming: dt(times[I_BUY + 1]), judged: true, signals: ["stockmacd:BUY"],
    });
    expect(readOf(s0)!.judged_after_ms).toBe(1_000);
    // (at least 600 closed bars in what a read brings: v53 a year of 1-hour bars)
    expect(Number(readOf(s0)!.bars)).toBeGreaterThanOrEqual(600);
    // (v40 to v54: { fresh: true, entry: "BUY", price: closes[I_BUY], unsent: ["not_allowed"] })
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { unsent: ["not_allowed"] }));
    expect(readOf(s0)!.fade).toMatchObject({ entry: "BUY", price: closes[I_BUY] });
    expect(readOf(s0)!.touch).toEqual(recOf(US_BARS, I_BUY + 1, true));
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`]);
    // the mail is the share's (renderStockMail), on the bar caught up, seen at the run's moment
    expect(world.sent[0].text).toBe(renderStockMail(seenSig(US_BARS, SYM, I_BUY, w0), "ja").text);
    // the row (spec 3.4): v53 interval '1h' (the follow stays the '15min' row), the bar's open, v55 closed_at the moment
    // seen (v40 to v54: the bar's end), the price in its close, no stop, no target, the 1-hour chart's id (v10)
    expect(world.alerts).toHaveLength(1);
    expect(world.alerts[0]).toMatchObject({
      user_id: "userA", kind: "signal", pair: SYM, interval: "1h", bar_time: iso(times[I_BUY]), closed_at: iso(w0), side: "BUY",
      entry: closes[I_BUY], stop: null, target: null, rule: S1H_ID, event_id: null, status: "sent",
    });
    // read again each minute while the bar is fresh, a fresh instance each time, the lookup working: the same bar caught up
    // again, userB mailed once (seen then)
    world.failPlanFor.clear();
    for (const m of [1, 2, 3, 4, 5, 10, 14, 30, 44]) {
      const s = await fresh(after(I_BUY, m));
      expect(readOf(s), `minute ${m}`).toMatchObject({ due: iso(closeOf(I_BUY) + m * MIN), judged: true, newest: dt(times[I_BUY]), signals: ["stockmacd:BUY"], forming: dt(times[I_BUY + 1]) });
      expect(readOf(s)!.fade, `minute ${m}`).toEqual(recOf(US_BARS, I_BUY));
      expect(s.sent ?? 0, `minute ${m}`).toBe(m === 1 ? 1 : 0);
    }
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`, `userB: ${BUY_SUBJECT}`]);
    expect(world.sent[1].text).toBe(renderStockMail(seenSig(US_BARS, SYM, I_BUY, after(I_BUY, 1)), "ja").text);
    expect(world.alerts.map((r) => `${r.user_id} ${r.rule} ${r.entry} ${r.closed_at}`)).toEqual([`userA ${S1H_ID} ${closes[I_BUY]} ${iso(w0)}`, `userB ${S1H_ID} ${closes[I_BUY]} ${iso(after(I_BUY, 1))}`]);
    // 45 minutes and a second after the close the bar is no longer fresh (STOCK_FRESH_MS): not caught up (the bar
    // forming still judged)
    const s46 = await fresh(after(I_BUY, 45));
    expect(readOf(s46)).toMatchObject({ newest: dt(times[I_BUY]), judged: false, signals: [], judged_after_ms: null, forming: dt(times[I_BUY + 1]) });
    expect(readOf(s46)).not.toHaveProperty("fade");
    // Yahoo was read once a run, a year of 1-hour bars (v41 to v52: 60 days of 15-minute bars)
    expect(world.yahoo).toEqual(Array(11).fill("AAPL 60m 1y"));
    // the next close (an hour on): its bar caught up, no touch, nothing mailed
    const s9 = await fresh(after(I_BUY + 1, 0));
    expect(readOf(s9)).toMatchObject({ due: iso(closeOf(I_BUY + 1)), judged: true, newest: dt(times[I_BUY + 1]), signals: [] });
    expect(readOf(s9)!.fade).toEqual(recOf(US_BARS, I_BUY + 1));
    expect(readOf(s9)!.fade).toMatchObject({ entry: null, price: null });
    expect(world.sent).toHaveLength(2);
    expect(typeof s9.took_ms).toBe("number");
    clean();
  });

  it("v55: a US share's SELL seen while its bar forms (the bar's high so far reaches the top): mailed at once, the price Yahoo's latest, closed_at the moment seen, barEnd the bar's end; one mail a bar a side, so the catch-up at its close mails nobody again; a share is read every minute of its session", async () => {
    world.subs = [follow("userA"), follow("userB", SYM, "en")];
    // (the forming bar the fake gives, its high 0.7 above its open, reaches the top; its final high too)
    expect(touchOf(US_BARS, I_SELL, true).entry?.side).toBe("SELL");
    expect(touchOf(US_BARS, I_SELL).entry?.side).toBe("SELL");
    // ten minutes into the bar (13:40 New York)
    const w = times[I_SELL] + 10 * MIN + 1_000;
    const s0 = await fresh(w);
    expect(readOf(s0)).toMatchObject({ due: minuteOf(w), newest: dt(times[I_SELL - 1]), forming: dt(times[I_SELL]), signals: ["stockmacd:SELL"] });
    // the bar before, closed ten minutes ago, caught up too: no touch
    expect(readOf(s0)).toMatchObject({ judged: true });
    // (taken after the forming bar's mails, the clock moved on by Resend's pauses)
    expect(readOf(s0)!.judged_after_ms).toBeGreaterThanOrEqual(10 * MIN + 1_000);
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_SELL - 1));
    expect(readOf(s0)!.fade).toMatchObject({ entry: null });
    expect(readOf(s0)!.touch).toEqual(recOf(US_BARS, I_SELL, true));
    expect(readOf(s0)!.touch).toMatchObject({ entry: "SELL", price: barOf(US_BARS, I_SELL, true).close });
    expect(mails()).toEqual([`userA: ${SELL_SUBJECT}`, "userB: [Sextant] Apple (AAPL) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)"]);
    const sig = seenSig(US_BARS, SYM, I_SELL, w, true);
    expect(sig.fade!.barEnd).toBe(iso(ends[I_SELL]));
    expect(world.sent[0].text).toBe(renderStockMail(sig, "ja").text);
    expect(world.sent[1].text).toBe(renderStockMail(sig, "en").text);
    // the price when seen: Yahoo's latest, the forming bar's close so far (not the bar's final close)
    expect(world.sent[0].text).toContain(`\n見た時の値段: ${barOf(US_BARS, I_SELL, true).close.toFixed(2)}ドル（`);
    expect(world.alerts.map((r) => [r.side, r.interval, r.bar_time, r.closed_at, r.entry, r.rule])).toEqual(
      Array(2).fill(["SELL", "1h", iso(times[I_SELL]), iso(w), barOf(US_BARS, I_SELL, true).close, S1H_ID]),
    );
    // each minute after, through the bar and at its close: judged again, nobody mailed twice
    for (const m of [11, 12, 30, 59]) {
      const s = await fresh(times[I_SELL] + m * MIN + 1_000);
      expect(readOf(s), `minute ${m}`).toMatchObject({ forming: dt(times[I_SELL]), signals: ["stockmacd:SELL"] });
      expect(s.sent ?? 0, `minute ${m}`).toBe(0);
    }
    const sc = await fresh(after(I_SELL, 0));
    expect(readOf(sc)).toMatchObject({ newest: dt(times[I_SELL]), judged: true, signals: ["stockmacd:SELL"] });
    expect(readOf(sc)!.fade).toEqual(recOf(US_BARS, I_SELL));
    expect(sc.sent ?? 0).toBe(0);
    expect(world.sent).toHaveLength(2);
    expect(world.alerts).toHaveLength(2);
    clean();
  });

  it("a US share's SELL at a session's last bar (v53: the 15:30 bar, ending 16:00 New York): seen while it forms, the mail says trading stops at its end; read a second after the close it is caught up with no bar forming; past the session's half hour nothing is read", async () => {
    world.subs = [follow("userA"), follow("userB", SYM, "en")];
    expect(touchOf(US_BARS, I_LAST, true).entry?.side).toBe("SELL");
    // (v53: the 15:30 bar ends at the close, half an hour after it opens)
    expect(closeOf(I_LAST) - times[I_LAST]).toBe(30 * MIN);
    // 15:40 New York: seen while it forms
    const w = times[I_LAST] + 10 * MIN + 1_000;
    const s0 = await fresh(w);
    expect(readOf(s0)).toMatchObject({ forming: dt(times[I_LAST]), signals: ["stockmacd:SELL"], judged: true });
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_LAST - 1));
    expect(readOf(s0)!.touch).toEqual(recOf(US_BARS, I_LAST, true));
    expect(mails()).toEqual([`userA: ${SELL_SUBJECT}`, "userB: [Sextant] Apple (AAPL) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)"]);
    expect(world.sent[0].text).toBe(renderStockMail(seenSig(US_BARS, SYM, I_LAST, w, true), "ja").text);
    expect(world.sent[1].text).toBe(renderStockMail(seenSig(US_BARS, SYM, I_LAST, w, true), "en").text);
    expect(world.sent[0].text).toContain(`\n${BREAK_ON_JA}\n\n`);
    expect(world.sent[1].text).toContain(`\n${BREAK_ON_EN}\n\n`);
    expect(world.alerts.map((r) => [r.side, r.interval, r.bar_time, r.closed_at, r.stop, r.target, r.rule])).toEqual(
      Array(2).fill(["SELL", "1h", iso(times[I_LAST]), iso(w), null, null, S1H_ID]),
    );
    // a second after the close: no bar forming (the next opens tomorrow), the bar caught up, nobody mailed twice
    resetWorld();
    world.subs = [follow("userA"), follow("userB", SYM, "en")];
    const s1 = await fresh(after(I_LAST, 0));
    expect(readOf(s1)).toMatchObject({
      due: iso(closeOf(I_LAST)), newest: dt(times[I_LAST]), close: closes[I_LAST], forming: null, judged: true, signals: ["stockmacd:SELL"],
    });
    expect(readOf(s1)).not.toHaveProperty("touch");
    expect(readOf(s1)!.fade).toEqual(recOf(US_BARS, I_LAST));
    // (no one was mailed while it formed in this world: the catch-up mails them, seen after the end: the break)
    expect(world.sent[0].text).toBe(renderStockMail(seenSig(US_BARS, SYM, I_LAST, after(I_LAST, 0)), "ja").text);
    expect(world.sent[0].text).toContain(`\n${BREAK_JA}\n\n`);
    expect(world.sent[1].text).toContain(`\n${BREAK_EN}\n\n`);
    // 16:29 New York: still the session's half hour, read; 16:30: nothing due, nothing read
    expect(readOf(await fresh(after(I_LAST, 29)))).toMatchObject({ due: iso(closeOf(I_LAST) + 29 * MIN) });
    const n = world.yahoo.length;
    expect((await fresh(after(I_LAST, 30))).reads).toEqual([]);
    expect(world.yahoo).toHaveLength(n);
    expect(world.sent).toHaveLength(2);
    clean();
  });

  it("a Tokyo share, Yahoo fifteen minutes behind (docs §8.141): at the close the bar is still forming in Yahoo's answer (judged, no touch); fifteen minutes on it is caught up and mailed, some 15 minutes after its close; a bar caught up 45 minutes after its close is still mailed, a second later it is not (v53: on the 1-hour chart)", async () => {
    const T = TOKYO;
    world.subs = [follow("userA", T.sym)];
    world.yahooLag = 15 * MIN;
    expect(jst(T.ends[T_MID])).toBe("2026-03-19 14:00");
    expect(touchOf(T, T_MID, true).entry).toBeNull();
    expect(touchOf(T, T_MID).entry?.side).toBe("SELL");
    // at the close itself Yahoo's newest closed bar is the one before (the bar stamped 12:00, 12:30-13:00), ended an hour
    // ago: not fresh, not caught up; the bar itself forming in the answer, no touch
    const s0 = await fresh(T.ends[T_MID] + 1_000);
    expect(readOf(s0, T.sym)).toMatchObject({ due: iso(T.ends[T_MID]), newest: dt(T.times[T_MID - 1]), forming: dt(T.times[T_MID]), judged: false, signals: [] });
    expect(readOf(s0, T.sym)!.touch).toEqual(recOf(T, T_MID, true));
    expect(world.sent).toEqual([]);
    // fifteen minutes on Yahoo has priced past the bar's end: caught up, 15 minutes old, mailed
    const w1 = T.ends[T_MID] + 15 * MIN + 1_000;
    const s1 = await fresh(w1);
    expect(readOf(s1, T.sym)).toMatchObject({
      due: minuteOf(w1), newest: dt(T.times[T_MID]), close: T.closes[T_MID], judged: true, signals: ["stockmacd:SELL"], market_time: iso(T.ends[T_MID] + 1_000),
    });
    expect(readOf(s1, T.sym)!.fade).toEqual(recOf(T, T_MID));
    expect(readOf(s1, T.sym)!.judged_after_ms).toBeGreaterThanOrEqual(15 * MIN);
    expect(mails()).toEqual(["userA: 【Sextant】NTT（9432.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）"]);
    expect(world.sent[0].text).toBe(renderStockMail(seenSig(T, T.sym, T_MID, w1), "ja").text);
    expect(world.sent[0].text).toContain(`\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
    expect(world.alerts[0]).toMatchObject({
      pair: T.sym, interval: "1h", bar_time: iso(T.times[T_MID]), closed_at: iso(w1), side: "SELL", entry: T.closes[T_MID], stop: null, target: null, rule: S1H_ID,
    });
    clean();
    // 45 minutes behind: a bar that ends at 15:00 JST, caught up at 15:45 (in the session's half hour), 45 minutes old:
    // still mailed (STOCK_FRESH_MS)
    const T45 = 1012;
    expect(jst(T.times[T45])).toBe("2025-12-19 14:00");
    expect(jst(T.ends[T45])).toBe("2025-12-19 15:00");
    expect(touchOf(T, T45).entry?.side).toBe("SELL");
    resetWorld();
    world.subs = [follow("userA", T.sym)];
    world.yahooLag = 45 * MIN;
    const s2 = await fresh(T.ends[T45] + 45 * MIN);
    expect(readOf(s2, T.sym)).toMatchObject({ due: iso(T.ends[T45] + 45 * MIN), newest: dt(T.times[T45]), judged: true, signals: ["stockmacd:SELL"] });
    expect(readOf(s2, T.sym)!.fade).toMatchObject({ entry: "SELL" });
    expect(world.sent).toHaveLength(1);
    // a second more: not fresh, not caught up, not mailed
    resetWorld();
    world.subs = [follow("userA", T.sym)];
    world.yahooLag = 45 * MIN + 1_000;
    const s3 = await fresh(T.ends[T45] + 45 * MIN + 1_000);
    expect(readOf(s3, T.sym)).toMatchObject({ newest: dt(T.times[T45]), judged: false, signals: [] });
    expect(readOf(s3, T.sym)).not.toHaveProperty("fade");
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    clean();
  });

  it("Tokyo's first bar of the day (v53: the 9:00 bar, ending 10:00), Yahoo over an hour behind: no bar of the day in yet, so each read is taken as no session (harmless, spec 3.3 item 9; v55: read again each minute); once the 9:00 bar is in it is judged while it forms in the answer", async () => {
    const T = TOKYO;
    // the day of T_MID: its 9:00 JST bar (the session's first 1-hour bar, ending 10:00)
    const first = T_MID - 4;
    expect(dt(T.times[first])).toBe("2026-03-19 00:00:00");
    expect(jst(T.ends[first])).toBe("2026-03-19 10:00");
    world.subs = [follow("userA", T.sym)];
    // (Yahoo 62 minutes behind, so that at 10:01 its newest bar is the day before's)
    world.yahooLag = 62 * MIN;
    const h = await instance();
    const s0 = await run(h, T.ends[first] + MIN);
    // (v42: with the read's milliseconds, none in the fake unless a delay is set)
    expect(s0.reads).toEqual([{ pair: T.sym, due: iso(T.ends[first] + MIN), skipped: "no_session", ms: 0 }]);
    // (v41 to v54: the close done, not read again in its half hour; v55: read every minute of the session)
    expect((await run(h, T.ends[first] + MIN + 30_000)).reads).toEqual([]);
    const s1 = await run(h, T.ends[first] + 2 * MIN + 1_000);
    expect(readOf(s1, T.sym)).toMatchObject({ forming: dt(T.times[first]), judged: false, signals: [] });
    expect(readOf(s1, T.sym)!.touch).toEqual(recOf(T, first, true));
    expect(world.yahoo).toHaveLength(2);
    clean();
  });

  it("not fresh: Yahoo fifty minutes behind, an hour after the entry bar's close the entry bar is the newest closed one but ended over 45 minutes before — not caught up, not mailed; Yahoo 44 minutes behind, read 44 minutes after the close, it is", async () => {
    world.subs = [follow("userA")];
    world.yahooLag = 50 * MIN;
    const s0 = await fresh(after(I_BUY, 60));
    expect(readOf(s0)).toMatchObject({ due: iso(closeOf(I_BUY) + H), newest: dt(times[I_BUY]), judged: false, signals: [] });
    expect(readOf(s0)).not.toHaveProperty("fade");
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    const s1 = await fresh(after(I_BUY, 50));
    expect(readOf(s1)).toMatchObject({ newest: dt(times[I_BUY]), judged: false, signals: [] });
    expect(world.sent).toEqual([]);
    world.yahooLag = 44 * MIN;
    const s2 = await fresh(after(I_BUY, 44));
    expect(readOf(s2)).toMatchObject({ newest: dt(times[I_BUY]), judged: true, signals: ["stockmacd:BUY"] });
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`]);
    clean();
  });

  it("a bar overtaken by the next closed bar before any read caught it up is not caught up (only the newest closed bar is), so its touch after its last read is never mailed", async () => {
    world.subs = [follow("userA")];
    // no run read the share between the BUY bar's close and the next bar's (as if the cron stopped for an hour)
    const s0 = await fresh(after(I_BUY + 1, 1));
    expect(readOf(s0)).toMatchObject({ newest: dt(times[I_BUY + 1]), judged: true, signals: [] });
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_BUY + 1));
    const s1 = await fresh(after(I_BUY + 1, 2));
    expect(readOf(s1)).toMatchObject({ newest: dt(times[I_BUY + 1]), signals: [] });
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    clean();
  });

  it("one side a bar (spec 2.5): a row of the other side at the bar under the fade's id — nothing mailed, the record says other_side, the bar caught up; another rule's row of the other side is no such row", async () => {
    world.subs = [follow("userA"), follow("userB")];
    // (v53: the fade's id on the 1-hour chart, the row's interval '1h'; v55: v10)
    world.alerts = [{ id: "alert-x", user_id: "userC", kind: "signal", pair: SYM, interval: "1h", bar_time: iso(times[I_BUY]), side: "SELL", rule: S1H_ID, status: "sent" }];
    const h = await instance();
    const s0 = await run(h, after(I_BUY, 0));
    expect(readOf(s0)).toMatchObject({ judged: true, signals: [] });
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { other_side: true }));
    expect(world.sent).toEqual([]);
    expect(world.alerts).toHaveLength(1);
    // caught up: the same instance reads the share a minute on (v55: every minute) but does not catch the bar up again
    const s1 = await run(h, after(I_BUY, 1));
    expect(readOf(s1)).toMatchObject({ judged: false, signals: [], forming: dt(times[I_BUY + 1]) });
    expect(readOf(s1)).not.toHaveProperty("fade");
    expect(world.yahoo).toHaveLength(2);
    clean();
    // v40's 1-hour row of the other side at the same bar (another id), v53 and v54's (the close rule's, v9), and v41 to
    // v52's 15-minute one (S15_ID), do not stop the fade's mail
    resetWorld();
    world.subs = [follow("userA")];
    world.alerts = [
      { id: "alert-y", user_id: "userC", kind: "signal", pair: SYM, interval: "1h", bar_time: iso(times[I_BUY]), side: "SELL", rule: "stockmacd_12_26_9_w600_1h_fade96of120_in_v4", status: "sent" },
      { id: "alert-v", user_id: "userC", kind: "signal", pair: SYM, interval: "1h", bar_time: iso(times[I_BUY]), side: "SELL", rule: S1H_V9_ID, status: "sent" },
      { id: "alert-w", user_id: "userC", kind: "signal", pair: SYM, interval: "15min", bar_time: iso(times[I_BUY]), side: "SELL", rule: S15_ID, status: "sent" },
    ];
    const s2 = await fresh(after(I_BUY, 0));
    expect(readOf(s2)).toMatchObject({ signals: ["stockmacd:BUY"] });
    expect(readOf(s2)!.fade).not.toHaveProperty("other_side");
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`]);
    clean();
  });

  it("one side a bar holds when the bar's rows cannot be read (a 503): nothing mailed, an error, the bar not settled; the next read catches it up again, other_side, settled", async () => {
    world.subs = [follow("userA")];
    world.alerts = [{ id: "alert-x", user_id: "userC", kind: "signal", pair: SYM, interval: "1h", bar_time: iso(times[I_BUY]), side: "SELL", rule: S1H_ID, status: "sent" }];
    world.alertsFailFor.add(SYM);
    const h = await instance();
    const s0 = await run(h, after(I_BUY, 0));
    // (an unread table is not "no row of either side": the read throws before anything is mailed or claimed)
    expect(readOf(s0)).toMatchObject({ judged: true, signals: [] });
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { error: "failed" }));
    expect(world.sent).toEqual([]);
    expect(world.alerts.map((r) => r.side)).toEqual(["SELL"]);
    // the same instance, a minute on, the table read again: the bar was not settled, so it is caught up again and the
    // row of the other side is seen; settled then, it is not caught up again
    world.alertsFailFor.clear();
    const s1 = await run(h, after(I_BUY, 1));
    expect(readOf(s1)).toMatchObject({ judged: true, signals: [] });
    expect(readOf(s1)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { other_side: true }));
    expect(readOf(await run(h, after(I_BUY, 2)))).toMatchObject({ judged: false });
    expect(world.yahoo).toHaveLength(3);
    expect(world.sent).toEqual([]);
    expect(world.alerts.map((r) => r.side)).toEqual(["SELL"]);
    clean();
    // with no row of the other side: the unread table mails nothing; the next run mails the follower once
    resetWorld();
    world.subs = [follow("userA")];
    world.alertsFailFor.add(SYM);
    const g = await instance();
    const t0 = await run(g, after(I_BUY, 0));
    expect(readOf(t0)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { error: "failed" }));
    expect(world.sent).toEqual([]);
    expect(world.alerts).toEqual([]);
    world.alertsFailFor.clear();
    const t1 = await run(g, after(I_BUY, 1));
    expect(readOf(t1)).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
    expect(readOf(t1)!.fade).toEqual(recOf(US_BARS, I_BUY));
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`]);
    expect(world.alerts.map((r) => [r.user_id, r.side, r.entry])).toEqual([["userA", "BUY", closes[I_BUY]]]);
    clean();
  });

  it("an instance kept warm: a follower whose address lookup failed has no row and the bar stays unsettled, so the next run mails them; settled then, the bar is not caught up again (v55: the share still read each minute); the next close is caught up", async () => {
    world.subs = [follow("userA"), follow("userB")];
    world.failAuthFor.set("userB", 503);
    const h = await instance();
    const s0 = await run(h, after(I_BUY, 0));
    expect(readOf(s0)).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
    expect(readOf(s0)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { unsent: ["lookup_failed"] }));
    expect(s0).toMatchObject({ sent: 1, lookup_failed: 1 });
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`]);
    expect(world.alerts.map((r) => `${r.user_id} ${r.status}`)).toEqual(["userA sent"]);
    world.failAuthFor.clear();
    const s1 = await run(h, after(I_BUY, 1));
    expect(readOf(s1)).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
    expect(readOf(s1)!.fade).toEqual(recOf(US_BARS, I_BUY));
    expect(mails()).toEqual([`userA: ${BUY_SUBJECT}`, `userB: ${BUY_SUBJECT}`]);
    for (const m of [2, 10, 14]) expect(readOf(await run(h, after(I_BUY, m))), `minute ${m}`).toMatchObject({ judged: false, signals: [] });
    expect(world.yahoo).toHaveLength(5);
    const s5 = await run(h, after(I_BUY + 1, 0));
    expect(readOf(s5)).toMatchObject({ judged: true, newest: dt(times[I_BUY + 1]), signals: [] });
    expect(readOf(s5)!.fade).toEqual(recOf(US_BARS, I_BUY + 1));
    expect(world.yahoo).toHaveLength(6);
    expect(world.sent).toHaveLength(2);
    clean();
  });

  it("one share's failure does not cost another its judgment: the failed one is not held caught up and is mailed by the next run; what is logged holds no address; Yahoo failing is said", async () => {
    const logged: string[] = [];
    const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
      logged.push(args.map(String).join(" "));
    });
    try {
      world.subs = [follow("userA"), follow("userA", "AMZN")];
      world.alertsThrowFor.add(SYM);
      const h = await instance();
      const s0 = await run(h, after(I_BUY, 0));
      expect(readOf(s0, SYM)).toMatchObject({ judged: true, signals: [] });
      expect(readOf(s0, SYM)!.fade).toEqual(recOf(US_BARS, I_BUY, false, { error: "failed" }));
      expect(readOf(s0, "AMZN")).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
      expect(readOf(s0, "AMZN")!.fade).toEqual(recOf(US_BARS, I_BUY));
      expect(mails()).toEqual(["userA: 【Sextant】アマゾン（AMZN）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）"]);
      const failed = logged.filter((l) => l.startsWith("stockmacd failed:"));
      expect(failed).toHaveLength(1);
      expect(failed[0]).toContain("AAPL");
      expect(failed[0]).toContain("(url)");
      for (const no of ["sb.test", "userA", "example.test"]) expect(failed[0], no).not.toContain(no);
      // the same instance, a minute on: both read (v55: every minute), AAPL caught up again and mailed, AMZN's bar settled
      world.alertsThrowFor.clear();
      const s1 = await run(h, after(I_BUY, 1));
      expect(s1.reads!.map((r) => r.pair).sort()).toEqual(["AAPL", "AMZN"]);
      expect(readOf(s1, SYM)).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
      expect(readOf(s1, SYM)!.fade).toEqual(recOf(US_BARS, I_BUY));
      expect(readOf(s1, "AMZN")).toMatchObject({ judged: false, signals: [] });
      expect(mails()).toEqual(["userA: 【Sextant】アマゾン（AMZN）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）", `userA: ${BUY_SUBJECT}`]);
      clean();
      // Yahoo failing for a read: said, nothing judged
      resetWorld();
      world.subs = [follow("userA")];
      world.yahooStatus = 429;
      expect((await fresh(after(I_BUY, 0))).reads).toEqual([{ pair: SYM, error: "yahoo_429", ms: 0 }]);
      expect(world.sent).toEqual([]);
    } finally {
      spy.mockRestore();
    }
  });

  it("nobody follows a share under 'stockmacd': nothing is read; a '1h' row (v40's, left until spec 3.6's later delete) is read as no follower", async () => {
    const s0 = await fresh(after(I_BUY, 0));
    expect(s0).toMatchObject({ ok: true, mode: "stocks", subscriptions: 0 });
    expect(s0.reads).toBeUndefined();
    expect(world.yahoo).toEqual([]);
    // (v42: one page, empty, of the '15min' rows read by key)
    expect(world.reads).toEqual(["signal_alert_subscriptions id,user_id,pair,interval,lang,rule"]);
    world.subs = [follow("userA", SYM, "ja", "1h")];
    const s1 = await fresh(after(I_BUY, 0));
    expect(s1).toMatchObject({ subscriptions: 0 });
    expect(world.yahoo).toEqual([]);
    expect(world.sent).toEqual([]);
    // with a '15min' twin beside it, the share is read and mailed once, under the '15min' row (v53: the alert's row
    // '1h', the chart it is judged on)
    world.subs = [follow("userA", SYM, "ja", "1h"), follow("userA")];
    const s2 = await fresh(after(I_BUY, 0));
    expect(s2).toMatchObject({ subscriptions: 1, sent: 1 });
    expect(world.alerts.map((r) => r.interval)).toEqual(["1h"]);
    clean();
  });

  it("v43: 4063.T, followed by its '15min' rows, is read on its 1-hour chart (`60m` over `1y`), Yahoo 15 minutes behind (v55: every minute of the session, the touch rule): its 10:00 bar's touch seen while it forms in Yahoo's answer and mailed at once to each '15min' follower, the '1h' signal, its row '1h' and v10; caught up after its close, nobody mailed twice; a '1h' row is no follower; 9432.T in the same run, its own touch at its 11:00 bar mailed while it forms (v53: on its 1-hour chart too)", async () => {
    const S = HOURLY;
    const end = S.ends[H_MID];
    expect(jst(end)).toBe("2026-01-16 11:00");
    // the touch is there while the bar forms (as the fake gives it) and at its close; the bar after it has none
    expect(touchOf(S, H_MID, true).entry?.side).toBe("SELL");
    expect(touchOf(S, H_MID).entry?.side).toBe("SELL");
    expect(touchOf(S, H_MID + 1, true).entry).toBeNull();
    expect(touchOf(S, H_MID + 1).entry).toBeNull();
    world.subs = [follow("userA", S.sym), follow("userB", S.sym, "en"), follow("userD", S.sym, "ja", "1h"), follow("userC", TOKYO.sym)];
    world.yahooLag = 15 * MIN;
    // at the bar's end (11:00 JST) Yahoo's answer reaches 10:45: the bar still forming, its high so far at the top:
    // mailed at once; the bar before ended an hour ago, not caught up
    const w0 = end + 1_000;
    const s0 = await fresh(w0);
    expect(s0).toMatchObject({ subscriptions: 3, shares: 2, sent: 2 });
    expect(readOf(s0, S.sym)).toMatchObject({ due: iso(end), newest: dt(S.times[H_MID - 1]), forming: dt(S.times[H_MID]), judged: false, signals: ["stockmacd:SELL"] });
    expect(readOf(s0, S.sym)!.touch).toEqual(recOf(S, H_MID, true));
    expect(Number(readOf(s0, S.sym)!.bars)).toBeGreaterThanOrEqual(600);
    expect(mails()).toEqual([
      "userA: 【Sextant】信越化学工業（4063.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）",
      "userB: [Sextant] Shin-Etsu Chemical (4063.T) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)",
    ]);
    expect(world.sent[0].text).toBe(renderStockMail(seenSig(S, S.sym, H_MID, w0, true), "ja").text);
    expect(world.sent[1].text).toBe(renderStockMail(seenSig(S, S.sym, H_MID, w0, true), "en").text);
    expect(world.sent[0].text).toContain(`\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
    // the rows: interval '1h' and the 1-hour chart's id, though the follow is the '15min' row; closed_at the moment seen,
    // the entry Yahoo's latest price then
    const rows = () => world.alerts.filter((r) => r.pair === S.sym).map((r) => [r.user_id, r.pair, r.interval, r.rule, r.bar_time, r.closed_at, r.side, r.entry, r.stop, r.target]);
    expect(rows()).toEqual(["userA", "userB"].map((u) => [u, S.sym, "1h", S1H_ID, iso(S.times[H_MID]), iso(w0), "SELL", barOf(S, H_MID, true).close, null, null]));
    // 9432.T then: its 10:00 bar forming in the answer, no touch
    expect(readOf(s0, TOKYO.sym)).toMatchObject({ forming: dt(TOKYO.times[I_SELL - 1]), judged: false, signals: [] });
    // fifteen minutes on Yahoo has priced past the bar's end: caught up (its final high), nobody mailed twice; 9432.T's
    // 11:00 bar (ending at the lunch break) forming, its touch mailed to userC at once
    expect(jst(TOKYO.ends[I_SELL])).toBe("2026-01-16 11:30");
    expect(touchOf(TOKYO, I_SELL, true).entry?.side).toBe("SELL");
    const w1 = end + 15 * MIN + 1_000;
    const s1 = await fresh(w1);
    expect(readOf(s1, S.sym)).toMatchObject({ newest: dt(S.times[H_MID]), close: S.closes[H_MID], forming: dt(S.times[H_MID + 1]), judged: true, signals: ["stockmacd:SELL"] });
    expect(readOf(s1, S.sym)!.fade).toEqual(recOf(S, H_MID));
    expect(readOf(s1, S.sym)!.judged_after_ms).toBeGreaterThanOrEqual(15 * MIN);
    expect(readOf(s1, TOKYO.sym)).toMatchObject({ forming: dt(TOKYO.times[I_SELL]), judged: true, signals: ["stockmacd:SELL"] });
    expect(readOf(s1, TOKYO.sym)).not.toHaveProperty("skipped");
    expect(s1).toMatchObject({ sent: 1 });
    expect(mails().slice(2)).toEqual(["userC: 【Sextant】NTT（9432.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）"]);
    expect(world.sent[2].text).toBe(renderStockMail(seenSig(TOKYO, TOKYO.sym, I_SELL, w1, true), "ja").text);
    // seen while it formed: trading stops at its end (the lunch break)
    expect(world.sent[2].text).toContain(`\n${BREAK_ON_JA}\n\n`);
    expect(world.alerts.filter((r) => r.pair === TOKYO.sym).map((r) => [r.user_id, r.interval, r.rule, r.closed_at])).toEqual([["userC", "1h", S1H_ID, iso(w1)]]);
    // read again each minute, fresh instances each: the same bars judged again, nobody mailed twice
    for (const m of [16, 20, 29, 30, 31]) {
      const s = await fresh(end + m * MIN + 1_000);
      expect(readOf(s, S.sym), `minute ${m}`).toMatchObject({ newest: dt(S.times[H_MID]), judged: true, signals: ["stockmacd:SELL"] });
      expect(s.sent ?? 0, `minute ${m}`).toBe(0);
    }
    expect(world.sent).toHaveLength(3);
    // 11:45 JST: 4063.T's 11:00 bar is in (it ended at the lunch break), caught up, no touch; 9432.T's caught up, no mail
    const s2 = await fresh(end + 45 * MIN + 1_000);
    expect(readOf(s2, S.sym)).toMatchObject({ newest: dt(S.times[H_MID + 1]), forming: null, judged: true, signals: [] });
    expect(readOf(s2, S.sym)!.fade).toEqual(recOf(S, H_MID + 1));
    expect(readOf(s2, TOKYO.sym)).toMatchObject({ newest: dt(TOKYO.times[I_SELL]), judged: true, signals: ["stockmacd:SELL"] });
    expect(world.sent).toHaveLength(3);
    // 12:01 JST: past the morning's half hour, before the afternoon: nothing due for either share, nothing read
    const n = world.yahoo.length;
    expect((await fresh(end + 61 * MIN)).reads).toEqual([]);
    expect(world.yahoo).toHaveLength(n);
    // 4063.T and 9432.T read on `60m` over `1y`
    expect([...new Set(world.yahoo)].sort()).toEqual(["4063.T 60m 1y", "9432.T 60m 1y"]);
    clean();
  });

  it("v43: one side a bar and the claim's key on 4063.T's '1h' rows: a row of the other side at the bar under the 1-hour id (v55: v10) — nothing mailed; a row under v5, v9 (v53 and v54's) or on '15min' at the same time is another chart's or rule's and blocks nothing", async () => {
    const S = HOURLY;
    const end = S.ends[H_MID];
    world.subs = [follow("userA", S.sym)];
    world.yahooLag = 15 * MIN;
    world.alerts = [{ id: "alert-x", user_id: "userC", kind: "signal", pair: S.sym, interval: "1h", bar_time: iso(S.times[H_MID]), side: "BUY", rule: S1H_ID, status: "sent" }];
    const s0 = await fresh(end + 15 * MIN + 1_000);
    expect(readOf(s0, S.sym)!.fade).toEqual(recOf(S, H_MID, false, { other_side: true }));
    expect(world.sent).toEqual([]);
    resetWorld();
    world.subs = [follow("userA", S.sym)];
    world.yahooLag = 15 * MIN;
    world.alerts = [
      { id: "alert-y", user_id: "userC", kind: "signal", pair: S.sym, interval: "15min", bar_time: iso(S.times[H_MID]), side: "BUY", rule: S15_ID, status: "sent" },
      { id: "alert-v", user_id: "userC", kind: "signal", pair: S.sym, interval: "1h", bar_time: iso(S.times[H_MID]), side: "BUY", rule: S1H_V9_ID, status: "sent" },
      { id: "alert-z", user_id: "userA", kind: "signal", pair: S.sym, interval: "1h", bar_time: iso(S.times[H_MID]), side: "SELL", rule: "stockmacd_12_26_9_w600_1h_fade96of120_in_v4", status: "sent" },
    ];
    const s1 = await fresh(end + 15 * MIN + 1_000);
    expect(readOf(s1, S.sym)!.fade).toEqual(recOf(S, H_MID));
    expect(world.sent).toHaveLength(1);
    expect(world.alerts.filter((r) => r.rule === S1H_ID).map((r) => [r.user_id, r.interval, r.side])).toEqual([["userA", "1h", "SELL"]]);
    clean();
  });

  it("v44: 7267.T, followed by its '15min' rows, was read on its 5-minute chart (v44 to v52); v53: it is read on its 1-hour chart (`60m` over `1y`, no `5m` read), Yahoo 15 minutes behind (v55: every minute, the touch rule): its 11:00 bar (ending at the lunch break) has no touch while it forms and is caught up some 15 minutes after its close, each follower mailed once with the '1h' signal, its row '1h' and the 1-hour id; a '5min' row is no follower; 9432.T in the same run on its 1-hour chart too", async () => {
    // (7267.T and 9432.T are both given TOKYO's made 1-hour bars: the same BUY at the 11:00 JST bar, ending at the lunch
    // break, 11:30)
    const T = TOKYO;
    const end = T.ends[T_LUNCH];
    expect(jst(end)).toBe("2026-04-02 11:30");
    expect(stockBarEnd("7267.T", T.times[T_LUNCH])).toBe(end);
    expect(touchOf(T, T_LUNCH, true).entry).toBeNull();
    expect(touchOf(T, T_LUNCH).entry?.side).toBe("BUY");
    world.subs = [follow("userA", "7267.T"), follow("userB", "7267.T", "en"), follow("userD", "7267.T", "ja", "5min"), follow("userC", T.sym)];
    world.yahooLag = 15 * MIN;
    // at the bar's end: in Yahoo's answer the bar still forms (no touch) and the one before (the 10:00 bar, ended at
    // 11:00) is caught up, no touch
    const s0 = await fresh(end + 1_000);
    expect(s0).toMatchObject({ subscriptions: 3, shares: 2 });
    expect(readOf(s0, "7267.T")).toMatchObject({ due: iso(end), newest: dt(T.times[T_LUNCH - 1]), forming: dt(T.times[T_LUNCH]), judged: true, signals: [] });
    expect(readOf(s0, "7267.T")!.fade).toEqual(recOf(T, T_LUNCH - 1));
    expect(readOf(s0, "7267.T")!.touch).toEqual(recOf(T, T_LUNCH, true));
    expect(world.sent).toEqual([]);
    // fifteen minutes on Yahoo has priced past the bar's end: caught up, the BUY, mailed to each '15min' follower once
    // (no bar forming: the afternoon's first is not in yet)
    const w1 = end + 15 * MIN + 1_000;
    const s1 = await fresh(w1);
    expect(readOf(s1, "7267.T")).toMatchObject({ newest: dt(T.times[T_LUNCH]), close: T.closes[T_LUNCH], forming: null, judged: true, signals: ["stockmacd:BUY"] });
    expect(readOf(s1, "7267.T")!.fade).toEqual(recOf(T, T_LUNCH));
    expect(Number(readOf(s1, "7267.T")!.bars)).toBeGreaterThanOrEqual(600);
    expect(readOf(s1, "7267.T")!.judged_after_ms).toBeGreaterThanOrEqual(15 * MIN);
    expect(s1).toMatchObject({ sent: 3 });
    expect([...mails()].sort()).toEqual([
      "userA: 【Sextant】ホンダ（7267.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
      "userB: [Sextant] Honda Motor (7267.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)",
      "userC: 【Sextant】NTT（9432.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
    ]);
    const to = (u: string) => world.sent.find((m) => m.to.startsWith(`${u}@`))!.text;
    expect(to("userA")).toBe(renderStockMail(seenSig(T, "7267.T", T_LUNCH, w1), "ja").text);
    expect(to("userB")).toBe(renderStockMail(seenSig(T, "7267.T", T_LUNCH, w1), "en").text);
    expect(to("userA")).toContain(`\n\n${ITEM8_TOKYO_1H_JA}\n\n`);
    expect(to("userA")).toContain(`\n${BREAK_JA}\n\n`);
    expect(to("userA")).not.toContain(ITEM8_TOKYO_5M_JA);
    // the rows: interval '1h' and the 1-hour chart's id, though the follow is the '15min' row
    const rows = () => world.alerts.filter((r) => r.pair === "7267.T").map((r) => [r.user_id, r.pair, r.interval, r.rule, r.bar_time, r.closed_at, r.side, r.entry, r.stop, r.target]);
    expect(rows().sort()).toEqual(["userA", "userB"].map((u) => [u, "7267.T", "1h", S1H_ID, iso(T.times[T_LUNCH]), iso(w1), "BUY", T.closes[T_LUNCH], null, null]));
    // read again in the morning's half hour, fresh instances each: the same bar caught up again, nobody mailed twice
    for (const m of [16, 20, 29]) {
      const s = await fresh(end + m * MIN + 1_000);
      expect(readOf(s, "7267.T"), `minute ${m}`).toMatchObject({ newest: dt(T.times[T_LUNCH]), judged: true, signals: ["stockmacd:BUY"] });
      expect(s.sent ?? 0, `minute ${m}`).toBe(0);
    }
    // 12:00 to 12:29 JST: past the morning's half hour, before the afternoon: nothing read
    const n = world.yahoo.length;
    expect((await fresh(end + 50 * MIN)).reads).toEqual([]);
    expect(world.yahoo).toHaveLength(n);
    expect(world.sent).toHaveLength(3);
    // 7267.T and 9432.T read on `60m` over `1y` (v44 to v52: 7267.T on `5m` over `1mo`, 9432.T on `15m` over `60d`)
    expect([...new Set(world.yahoo)].sort()).toEqual(["7267.T 60m 1y", "9432.T 60m 1y"]);
    clean();
  });


  it("v45: 8306.T, followed by its '15min' rows, was read on its 30-minute chart (v45 to v52); v53: it is read on its 1-hour chart (`60m` over `1y`, no `30m` read), Yahoo 15 minutes behind (v55: the touch rule): its 13:00 bar caught up some 15 minutes after its close, each follower mailed once with the '1h' signal, its row '1h' and the 1-hour id", async () => {
    // (8306.T is given TOKYO's made 1-hour bars: the SELL at the 13:00 JST bar, ending 14:00)
    const T = TOKYO;
    const end = T.ends[T_MID];
    expect(stockmacdChartOf("8306.T")).toBe("1h");
    expect(stockBarEnd("8306.T", T.times[T_MID])).toBe(end);
    world.subs = [follow("userA", "8306.T"), follow("userB", "8306.T", "en")];
    world.yahooLag = 15 * MIN;
    const w1 = end + 15 * MIN + 1_000;
    const s1 = await fresh(w1);
    expect(readOf(s1, "8306.T")).toMatchObject({ due: minuteOf(w1), newest: dt(T.times[T_MID]), close: T.closes[T_MID], forming: dt(T.times[T_MID + 1]), judged: true, signals: ["stockmacd:SELL"] });
    expect(readOf(s1, "8306.T")!.fade).toEqual(recOf(T, T_MID));
    expect(Number(readOf(s1, "8306.T")!.bars)).toBeGreaterThanOrEqual(600);
    expect(s1).toMatchObject({ sent: 2 });
    expect([...new Set(world.yahoo)]).toEqual(["8306.T 60m 1y"]);
    expect(mails()).toEqual([
      "userA: 【Sextant】三菱UFJフィナンシャル・グループ（8306.T）1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）",
      "userB: [Sextant] Mitsubishi UFJ Financial Group (8306.T) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)",
    ]);
    // the rows: interval '1h' and the 1-hour chart's id, though the follow is the '15min' row
    const rows = () => world.alerts.map((r) => [r.user_id, r.pair, r.interval, r.rule, r.bar_time, r.closed_at, r.side, r.entry, r.stop, r.target]);
    expect(rows()).toEqual(["userA", "userB"].map((u) => [u, "8306.T", "1h", S1H_ID, iso(T.times[T_MID]), iso(w1), "SELL", T.closes[T_MID], null, null]));
    // read again each minute while it is fresh, fresh instances each: the same bar, nobody mailed twice
    for (const m of [16, 20, 29, 44]) expect((await fresh(end + m * MIN + 1_000)).sent ?? 0, `minute ${m}`).toBe(0);
    clean();
  });
  // the review of 2026-11-29: the US shares on their own charts read to the mail, MSFT on `30m` and TSLA on `60m` (each
  // given the US bars of its chart, US30 and US60), Yahoo's US prices not behind. v53: MSFT on `60m` too (given the
  // scenarios' US 1-hour bars), and NVDA (on the 15-minute chart in v45 to v52) and a searched share in no list (XYZ)
  // alike. v55: the bar is the first inside the session whose final high or low touches (caught up at its close) with no
  // touch while it formed, nor at the bar after it while that forms
  const US1H = (sym: string) => ({ sym, times, ends, closes });
  for (const c of [
    { S: US1H("MSFT"), chart: "1h", read: "MSFT 60m 1y", id: S1H_ID, len: 60 * MIN, ja: "マイクロソフト（MSFT）1時間足", en: "Microsoft (MSFT) 1-hour" },
    { S: US60, chart: "1h", read: "TSLA 60m 1y", id: S1H_ID, len: 60 * MIN, ja: "テスラ（TSLA）1時間足", en: "Tesla (TSLA) 1-hour" },
    { S: US1H("NVDA"), chart: "1h", read: "NVDA 60m 1y", id: S1H_ID, len: 60 * MIN, ja: "エヌビディア（NVDA）1時間足", en: "NVIDIA (NVDA) 1-hour" },
    { S: US1H("XYZ"), chart: "1h", read: "XYZ 60m 1y", id: S1H_ID, len: 60 * MIN, ja: "XYZ 1時間足", en: "XYZ 1-hour" },
  ] as const) {
    it(`v45: ${c.S.sym}, followed by its '15min' rows, is read on its own chart (${c.read.split(" ").slice(1).join(" over ")}) and its ${c.chart} bars judged (v55: the touch rule, a bar caught up at its close): each follower mailed once with the '${c.chart}' signal, its row '${c.chart}' and its chart's id`, async () => {
      const S = c.S;
      expect(stockmacdChartOf(S.sym)).toBe(c.chart);
      let i = -1;
      for (let k = 700; k < N - 2 && i < 0; k++) {
        const m = localOf(S.sym, S.times[k]).min;
        if (m >= 9 * 60 + 30 && m <= 14 * 60 && touchOf(S, k).entry !== null && touchOf(S, k, true).entry === null && touchOf(S, k + 1, true).entry === null) i = k;
      }
      expect(i).toBeGreaterThan(0);
      const end = S.ends[i];
      expect(end - S.times[i]).toBe(c.len);
      // the minute after its end is read (stocks.ts stockTouchDue: every minute of the session)
      expect(stockTouchDue(S.sym, end + 30_000)).toBe(end);
      const side = touchOf(S, i).entry!.side;
      world.subs = [follow("userA", S.sym), follow("userB", S.sym, "en")];
      const w1 = end + 1 * MIN + 1_000;
      const s1 = await fresh(w1);
      expect(readOf(s1, S.sym)).toMatchObject({ due: iso(end + MIN), newest: dt(S.times[i]), close: S.closes[i], forming: dt(S.times[i + 1]), judged: true, signals: [`stockmacd:${side}`] });
      expect(readOf(s1, S.sym)!.fade).toEqual(recOf(S, i));
      expect(Number(readOf(s1, S.sym)!.bars)).toBeGreaterThanOrEqual(600);
      expect(s1).toMatchObject({ sent: 2 });
      expect([...new Set(world.yahoo)]).toEqual([c.read]);
      const buy = side === "BUY";
      expect(mails()).toEqual([
        `userA: 【Sextant】${c.ja} ${buy ? "買い（BUY）" : "売り（SELL・空売り）"}: 青い線が${buy ? "下" : "上"}の端の100%に届きました（株の MACD）`,
        `userB: [Sextant] ${c.en} ${buy ? "BUY" : "SELL (short sale)"}: the MACD line reached 100% of the ${buy ? "bottom" : "top"} (Stock MACD)`,
      ]);
      const rows = () => world.alerts.map((r) => [r.user_id, r.pair, r.interval, r.rule, r.bar_time, r.closed_at, r.side, r.entry, r.stop, r.target]);
      expect(rows()).toEqual(["userA", "userB"].map((u) => [u, S.sym, c.chart, c.id, iso(S.times[i]), iso(w1), side, S.closes[i], null, null]));
      // read again each minute while it is fresh, fresh instances each: the same bar, nobody mailed twice
      for (const m of [2, 10, 29, 44]) expect((await fresh(end + m * MIN + 1_000)).sent ?? 0, `minute ${m}`).toBe(0);
      clean();
    });
  }

  it("v44 to v52's 11:30 auction bar of 7267.T (5-minute) is no bar now; v53: on 7267.T's 1-hour chart the morning's last bar is the 11:00 bar, ending at the lunch break (11:30), caught up and mailed at 11:45 (Yahoo 15 minutes behind; v55: read each minute); nothing is read from 12:00 (the morning's half hour over) to 12:30; the bar stamped 12:00 (12:30-13:00) is caught up after 13:00", async () => {
    const i = T_LUNCH;
    const T = TOKYO;
    expect(jst(T.times[i])).toBe("2026-04-02 11:00");
    expect(touchOf(T, i).entry?.side).toBe("BUY");
    for (const k of [i - 1, i + 1]) expect(touchOf(T, k).entry, `${k}`).toBeNull();
    world.subs = [follow("userA", "7267.T")];
    world.yahooLag = 15 * MIN;
    const day = T.times[i] - 11 * H + 9 * H; // 00:00 JST of the day, in ms
    const t = (h: number, m: number) => day - 9 * H + (h * 60 + m) * MIN + 1_000;
    // 11:31 JST: Yahoo has priced to 11:16: the 10:00 bar (ended 11:00) caught up, no touch; the 11:00 bar forming
    const s0 = await fresh(t(11, 31));
    expect(readOf(s0, "7267.T")).toMatchObject({ due: iso(t(11, 31) - 1_000), newest: dt(T.times[i - 1]), forming: dt(T.times[i]), judged: true, signals: [] });
    expect(readOf(s0, "7267.T")!.fade).toMatchObject({ entry: null });
    // 11:45 JST: the 11:00 bar is in, caught up, its BUY mailed (seen after its end: the lunch break's sentence)
    const s1 = await fresh(t(11, 45));
    expect(readOf(s1, "7267.T")).toMatchObject({ newest: dt(T.times[i]), judged: true, signals: ["stockmacd:BUY"] });
    expect(readOf(s1, "7267.T")!.fade).toMatchObject({ entry: "BUY" });
    expect(mails()).toEqual(["userA: 【Sextant】ホンダ（7267.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）"]);
    expect(world.sent[0].text).toContain(`\n${BREAK_JA}\n\n`);
    // 11:59 JST: still the morning's half hour, read; 12:00 to 12:29 JST: nothing due, nothing read; 12:30: read again
    expect(readOf(await fresh(t(11, 59)), "7267.T")).toMatchObject({ newest: dt(T.times[i]) });
    const n = world.yahoo.length;
    for (const [h, m] of [[12, 0], [12, 1], [12, 20], [12, 29]]) expect((await fresh(t(h, m))).reads, `${h}:${m}`).toEqual([]);
    expect(world.yahoo).toHaveLength(n);
    expect(readOf(await fresh(t(12, 30)), "7267.T")).toMatchObject({ due: iso(t(12, 30) - 1_000) });
    // 13:16 JST: the bar stamped 12:00 (12:30-13:00) is in, caught up, no touch
    expect(jst(T.ends[i + 1])).toBe("2026-04-02 13:00");
    const s3 = await fresh(t(13, 16));
    expect(readOf(s3, "7267.T")).toMatchObject({ newest: dt(T.times[i + 1]), judged: true, signals: [] });
    expect(readOf(s3, "7267.T")!.fade).toEqual(recOf(T, i + 1));
    expect(world.sent).toHaveLength(1);
    expect(world.alerts.map((r) => [r.interval, r.rule, r.side])).toEqual([["1h", S1H_ID, "BUY"]]);
    clean();
  });

  it("v44: one side a bar and the claim's key on 7267.T's rows (v53: its '1h' rows): a row of the other side at the bar under the 1-hour id (v55: v10) — nothing mailed; a row under v44 to v52's 5-minute id on '5min', or the 15-minute id on '15min', at the same time is another chart's and blocks nothing", async () => {
    const end = TOKYO.ends[T_LUNCH];
    world.subs = [follow("userA", "7267.T")];
    world.yahooLag = 15 * MIN;
    world.alerts = [{ id: "alert-x", user_id: "userC", kind: "signal", pair: "7267.T", interval: "1h", bar_time: iso(TOKYO.times[T_LUNCH]), side: "SELL", rule: S1H_ID, status: "sent" }];
    const s0 = await fresh(end + 15 * MIN + 1_000);
    expect(readOf(s0, "7267.T")!.fade).toEqual(recOf(TOKYO, T_LUNCH, false, { other_side: true }));
    expect(world.sent).toEqual([]);
    resetWorld();
    world.subs = [follow("userA", "7267.T")];
    world.yahooLag = 15 * MIN;
    world.alerts = [
      { id: "alert-y", user_id: "userC", kind: "signal", pair: "7267.T", interval: "5min", bar_time: iso(TOKYO.times[T_LUNCH]), side: "SELL", rule: S5_ID, status: "sent" },
      { id: "alert-z", user_id: "userA", kind: "signal", pair: "7267.T", interval: "15min", bar_time: iso(TOKYO.times[T_LUNCH]), side: "BUY", rule: S15_ID, status: "sent" },
    ];
    const s1 = await fresh(end + 15 * MIN + 1_000);
    expect(readOf(s1, "7267.T")!.fade).toEqual(recOf(TOKYO, T_LUNCH));
    expect(world.sent).toHaveLength(1);
    expect(world.alerts.filter((r) => r.rule === S1H_ID).map((r) => [r.user_id, r.interval, r.side])).toEqual([["userA", "1h", "BUY"]]);
    clean();
  });

  // ---- v55 (the owner, 2026-12-17: 「メールの判断、足確定してからじゃなくて、足が 100% に届いた時点でメールちょうだい。…すべて
  // それに変えて。」, not measured first): the shares under the touch rule, read every minute of the session and 30 minutes
  // after each part (stocks.ts stockTouchDue), each read judging the bar forming and catching up the newest closed bar
  // (stockTouchOf), only bars opened at or after FADE_TOUCH_FROM_MS ----
  describe("v55 the shares under the touch rule", () => {
    it("stockTouchDue: every minute of each part of the session and 30 minutes after it (Tokyo 9:00-12:00 and 12:30-16:00, New York 9:30-16:30; on a day the exchanges close early 9:30-13:30), on the minute; none on a weekend", () => {
      expect(STOCK_TOUCH_TAIL_MS).toBe(30 * MIN);
      // Tokyo, 2026-04-02 (a Thursday), in JST
      const jp = (h: number, m: number, sec = 0) => Date.UTC(2026, 3, 2, h - 9, m, sec);
      for (const [h, m, due] of [[8, 59, false], [9, 0, true], [11, 29, true], [11, 59, true], [12, 0, false], [12, 29, false], [12, 30, true], [15, 29, true], [15, 59, true], [16, 0, false]] as const) {
        expect(stockTouchDue("9432.T", jp(h, m, 30)), `${h}:${m}`).toBe(due ? jp(h, m) : null);
      }
      // New York, 2026-04-14 (a Tuesday, EDT), in New York time
      const ny = (h: number, m: number) => Date.UTC(2026, 3, 14, h + 4, m, 10);
      for (const [h, m, due] of [[9, 29, false], [9, 30, true], [15, 59, true], [16, 29, true], [16, 30, false]] as const) {
        expect(stockTouchDue("AAPL", ny(h, m)), `${h}:${m}`).toBe(due ? ny(h, m) - 10_000 : null);
      }
      // 2026-12-24, a day the exchanges close at 13:00 (EST): read to 13:29
      const xmas = (h: number, m: number) => Date.UTC(2026, 11, 24, h + 5, m);
      expect(stockTouchDue("AAPL", xmas(13, 29))).toBe(xmas(13, 29));
      expect(stockTouchDue("AAPL", xmas(13, 30))).toBeNull();
      expect(stockTouchDue("AAPL", xmas(15, 0))).toBeNull();
      // a Saturday: none
      expect(stockTouchDue("9432.T", Date.UTC(2026, 3, 4, 1, 0))).toBeNull();
      expect(stockTouchDue("AAPL", Date.UTC(2026, 3, 18, 15, 0))).toBeNull();
    });

    it("the real switch (FADE_TOUCH_FROM_MS, 2026-12-20 21:00 UTC, the owner's choice of 2026-12-18) is in the weekend for the shares: no share is read between the last read of Friday 18 December (Tokyo to 16:00 JST, New York to 16:30 EST) and Monday 21 December's open (Tokyo 9:00 JST, New York 9:30 EST), both after the switch, so the shares are judged from the bars of the 21 December sessions (local date)", () => {
      const dues = (sym: string) => {
        const out: number[] = [];
        for (let t = Date.UTC(2026, 11, 18, 0, 0); t <= Date.UTC(2026, 11, 21, 15, 0); t += MIN) {
          const d = stockTouchDue(sym, t);
          if (d !== null) out.push(d);
        }
        return out;
      };
      for (const [sym, lastBefore, firstAfter] of [
        // Tokyo: Friday 15:59 JST is the tail's last minute; Monday 9:00 JST is 00:00 UTC
        ["9432.T", Date.UTC(2026, 11, 18, 6, 59), Date.UTC(2026, 11, 21, 0, 0)],
        // New York (EST, UTC-5): Friday 16:29 is the tail's last minute; Monday 9:30 is 14:30 UTC
        ["AAPL", Date.UTC(2026, 11, 18, 21, 29), Date.UTC(2026, 11, 21, 14, 30)],
      ] as const) {
        const d = dues(sym);
        const before = d.filter((t) => t < FADE_TOUCH_FROM_MS);
        const after = d.filter((t) => t >= FADE_TOUCH_FROM_MS);
        expect(before[before.length - 1], sym).toBe(lastBefore);
        expect(after[0], sym).toBe(firstAfter);
        // nothing on the Saturday or the Sunday
        for (const t of d) expect([0, 6], `${sym} ${iso(t)}`).not.toContain(new Date(t + (sym === "AAPL" ? -5 : 9) * H).getUTCDay());
      }
      // the shares' bars of Friday 18 December opened before the switch (v54 judged them at their close)
      expect(Date.UTC(2026, 11, 18, 20, 30)).toBeLessThan(FADE_TOUCH_FROM_MS);
    });

    it("stockTouchOf: the bar forming while Yahoo's last trade is inside it (the bar before closed); the newest closed bar caught up while fresh and not yet caught up by the instance; no bar of either kind opened before FADE_TOUCH_FROM_MS; no session when no bar is from the six hours before", () => {
      // the US bars to I_BUY closed and I_BUY + 1 forming, as Yahoo gives them a minute after I_BUY's close
      const bars = [...barsTo(US_BARS, I_BUY), barOf(US_BARS, I_BUY + 1, true)];
      const now = closeOf(I_BUY) + MIN;
      const due = Math.floor(now / MIN) * MIN;
      // (FADE_TOUCH_FROM_MS is the real switch, after every scenario bar: through vi.doMock only the run's instances see
      // TOUCH_FROM_ALL; this module sees the real one, so the pure function is tried on bars made after it below)
      expect(FADE_TOUCH_FROM_MS).toBe(Date.UTC(2026, 11, 20, 21, 0, 0));
      expect(times[I_BUY + 1]).toBeLessThan(FADE_TOUCH_FROM_MS);
      const before = stockTouchOf(SYM, bars, now, due, undefined, now);
      expect(before).toMatchObject({ forming: null, catchUp: null, noSession: false });
      expect(before.closed).toHaveLength(I_BUY + 1);
      // the same bars moved on to after the switch (a year and a half on, by whole weeks, so the weekdays stay)
      const SHIFT = 79 * 7 * 24 * H;
      const moved = bars.map((b) => ({ ...b, open_ms: b.open_ms + SHIFT, end: b.end + SHIFT }));
      expect(moved[moved.length - 1].open_ms).toBeGreaterThan(FADE_TOUCH_FROM_MS);
      expect(moved[moved.length - 2].open_ms).toBeGreaterThan(FADE_TOUCH_FROM_MS);
      const n2 = now + SHIFT;
      const d2 = due + SHIFT;
      const step = stockTouchOf(SYM, moved, n2, d2, undefined, n2);
      expect(step.forming).toEqual(moved[moved.length - 1]);
      expect(step.catchUp).toEqual(moved[moved.length - 2]);
      // caught up already by this instance: not again; the last trade outside the forming bar (a bar left standing): no
      // forming bar; 45 minutes and a second after the close: not fresh
      expect(stockTouchOf(SYM, moved, n2, d2, moved[moved.length - 2].open_ms, n2).catchUp).toBeNull();
      expect(stockTouchOf(SYM, moved, moved[moved.length - 1].end, d2, undefined, n2).forming).toBeNull();
      expect(stockTouchOf(SYM, moved, null, d2, undefined, n2).forming).toBeNull();
      const late = moved[moved.length - 2].end + 45 * MIN + 1_000;
      expect(stockTouchOf(SYM, moved, n2, d2, undefined, late).catchUp).toBeNull();
      // no bar from the six hours before the minute: no session, nothing else
      expect(stockTouchOf(SYM, moved, n2, d2 + 7 * H, undefined, n2 + 7 * H)).toEqual({ closed: [], forming: null, catchUp: null, noSession: true });
    });

    it("bars opened before the switch (FADE_TOUCH_FROM_MS, the real one: 2026-12-20 21:00 UTC) are judged by no read: Yahoo is read each minute, nothing forming judged, nothing caught up, nothing mailed (v54 judged them at their close)", async () => {
      world.touchFrom = FADE_TOUCH_FROM_MS;
      world.subs = [follow("userA")];
      for (const w of [times[I_SELL] + 10 * MIN + 1_000, after(I_SELL, 0), after(I_BUY, 0)]) {
        const s = await fresh(w);
        expect(readOf(s), iso(w)).toMatchObject({ pair: SYM, due: minuteOf(w), forming: null, judged: false, signals: [], judged_after_ms: null });
        expect(readOf(s), iso(w)).not.toHaveProperty("fade");
        expect(readOf(s), iso(w)).not.toHaveProperty("touch");
      }
      expect(world.yahoo).toHaveLength(3);
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });

    it("both sides at once: a forming bar whose high so far reaches the top and whose low so far reaches the bottom is said (both) and mailed to nobody; read again, the same", async () => {
      // (the first bar after I_BUY where such a bar reaches both: one whose bar before closed at neither edge)
      const wideOf = (k: number) => ({ ...barOf(US_BARS, k, true), high: Number((closes[k - 1] * 3).toFixed(2)), low: Number((closes[k - 1] * 0.25).toFixed(2)) });
      let k = I_BUY + 1;
      while (!stockTouchAt(barsTo(US_BARS, k - 1), wideOf(k)).both && k < I_BUY + 100) k++;
      const wide = wideOf(k);
      expect(stockTouchAt(barsTo(US_BARS, k - 1), wide)).toEqual({ entry: null, both: true });
      world.subs = [follow("userA")];
      world.wideFor.add(SYM);
      const w = times[k] + 20 * MIN + 1_000;
      for (const m of [0, 1]) {
        const s = await fresh(w + m * MIN);
        expect(readOf(s), `${m}`).toMatchObject({ forming: dt(times[k]), signals: [] });
        expect(readOf(s)!.touch, `${m}`).toEqual({ entry: null, price: null, high: wide.high, low: wide.low, both: true });
      }
      expect(world.sent).toEqual([]);
      expect(world.alerts).toEqual([]);
      clean();
    });

    it("a Tokyo share's touch while its session's last bar forms (the 15:00 bar, ending at the closing auction), Yahoo 15 minutes behind: mailed at the first read that sees it, trading stopping at the bar's end; the same instance a minute on says it done and asks no table; caught up after the close, nobody mailed twice; read to 16:00 (the half hour after the session), not after", async () => {
      const T = TOKYO;
      expect(jst(T.times[T_LAST])).toBe("2026-01-30 15:00");
      expect(touchOf(T, T_LAST, true).entry?.side).toBe("BUY");
      expect(touchOf(T, T_LAST).entry?.side).toBe("BUY");
      world.subs = [follow("userA", T.sym), follow("userB", T.sym, "en")];
      world.yahooLag = 15 * MIN;
      const at = (h: number, m: number) => Date.UTC(2026, 0, 30, h - 9, m, 1);
      // 15:14 JST: Yahoo's answer reaches 14:59, the 14:00 bar still forming in it, no touch
      const s0 = await fresh(at(15, 14));
      expect(readOf(s0, T.sym)).toMatchObject({ forming: dt(T.times[T_LAST - 1]), signals: [] });
      expect(world.sent).toEqual([]);
      // 15:16 JST: the 15:00 bar forming in the answer, its low so far at the bottom: mailed at once
      const h = await instance();
      const w1 = at(15, 16);
      const s1 = await run(h, w1);
      expect(readOf(s1, T.sym)).toMatchObject({ due: minuteOf(w1), forming: dt(T.times[T_LAST]), signals: ["stockmacd:BUY"] });
      expect(readOf(s1, T.sym)!.touch).toEqual(recOf(T, T_LAST, true));
      expect(mails()).toEqual([
        "userA: 【Sextant】NTT（9432.T）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
        "userB: [Sextant] NTT (9432.T) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)",
      ]);
      expect(world.sent[0].text).toBe(renderStockMail(seenSig(T, T.sym, T_LAST, w1, true), "ja").text);
      expect(world.sent[1].text).toBe(renderStockMail(seenSig(T, T.sym, T_LAST, w1, true), "en").text);
      expect(world.sent[0].text).toContain("\n\n足: 2026-01-30 15:00〜15:30（日本時間）の1時間足。見た時: 2026-01-30 15:16（日本時間）\n");
      expect(world.sent[0].text).toContain(`\n${BREAK_ON_JA}\n\n`);
      expect(world.alerts.map((r) => [r.user_id, r.side, r.bar_time, r.closed_at, r.entry, r.rule])).toEqual(
        ["userA", "userB"].map((u) => [u, "BUY", iso(T.times[T_LAST]), iso(w1), barOf(T, T_LAST, true).close, S1H_ID]),
      );
      // the same instance a minute on: the touch is done (fadeTouchDone), said so, no table asked for it
      const asked = world.reads.length;
      const s2 = await run(h, w1 + MIN);
      expect(readOf(s2, T.sym)).toMatchObject({ forming: dt(T.times[T_LAST]), signals: ["stockmacd:BUY"] });
      expect(readOf(s2, T.sym)!.touch).toEqual(recOf(T, T_LAST, true, { done: true }));
      expect(world.reads.slice(asked).filter((r) => r.startsWith("signal_alerts "))).toEqual([]);
      // 15:46 JST, a fresh instance: the bar closed in the answer, caught up by its final low, nobody mailed twice
      const s3 = await fresh(at(15, 46));
      expect(readOf(s3, T.sym)).toMatchObject({ newest: dt(T.times[T_LAST]), forming: null, judged: true, signals: ["stockmacd:BUY"] });
      expect(readOf(s3, T.sym)!.fade).toEqual(recOf(T, T_LAST));
      expect(s3.sent ?? 0).toBe(0);
      // 15:59 JST read, 16:00 not
      expect(readOf(await fresh(at(15, 59)), T.sym)).toMatchObject({ due: minuteOf(at(15, 59)) });
      const n = world.yahoo.length;
      expect((await fresh(at(16, 0))).reads).toEqual([]);
      expect(world.yahoo).toHaveLength(n);
      expect(world.sent).toHaveLength(2);
      clean();
    });
  });

  // v56 (2026-12-22): on 2026-12-21 one bar of Amazon was mailed twice: its rows of signal_alerts say the bar opened
  // 14:30:00 UTC (seen 14:30:01.248) and 14:30:41 UTC (seen 14:31:00.535). In a bar's first minutes Yahoo's answer can hold
  // no row of it, only the point at its last price, stamped with that trade's time; it is read as the bar it falls in
  describe("v56 one bar, one mail: a bar told by Yahoo's last price alone opens where the bar does", () => {
    it("the first reads of a bar give its last trade alone (at its open, then 41 seconds into it, then with the bar's row): one mail, the row's bar_time the bar's open; nobody mailed again at the close", async () => {
      world.subs = [follow("userA")];
      const open = times[I_SELL];
      // 14:30:01.248: the last trade at the open itself
      world.pointFor.set(SYM, { at: open });
      const s0 = await fresh(open + 1_248);
      expect(readOf(s0)).toMatchObject({ forming: dt(open), signals: ["stockmacd:SELL"] });
      // 14:31:00.535: the last trade 41 seconds into the bar, still no row of it
      world.pointFor.set(SYM, { at: open + 41_000 });
      const s1 = await fresh(open + 60_535);
      expect(s1.sent ?? 0).toBe(0);
      expect(readOf(s1)).toMatchObject({ forming: dt(open), market_time: iso(open + 41_000), signals: ["stockmacd:SELL"] });
      // the bar's row in, the point after it; then the row alone; then the bar closed and caught up
      world.pointFor.set(SYM, { at: open + 118_000, row: true });
      expect(readOf(await fresh(open + 2 * MIN + 1_000))).toMatchObject({ forming: dt(open), signals: ["stockmacd:SELL"] });
      world.pointFor.clear();
      expect(readOf(await fresh(open + 3 * MIN + 1_000))).toMatchObject({ forming: dt(open), signals: ["stockmacd:SELL"] });
      expect(readOf(await fresh(after(I_SELL, 0)))).toMatchObject({ newest: dt(open), judged: true, signals: ["stockmacd:SELL"] });
      expect(mails()).toEqual([`userA: ${SELL_SUBJECT}`]);
      expect(world.alerts.map((r) => [r.side, r.interval, r.bar_time, r.closed_at])).toEqual([["SELL", "1h", iso(open), iso(open + 1_248)]]);
      clean();
    });

    it("first seen by a last price 41 seconds into the bar: the row and the mail carry the bar's own open and end", async () => {
      world.subs = [follow("userA")];
      const open = times[I_SELL];
      const w = open + 60_535;
      world.pointFor.set(SYM, { at: open + 41_000 });
      const s0 = await fresh(w);
      expect(readOf(s0)).toMatchObject({ forming: dt(open), signals: ["stockmacd:SELL"] });
      expect(world.alerts.map((r) => [r.bar_time, r.closed_at, r.entry])).toEqual([[iso(open), iso(w), barOf(US_BARS, I_SELL, true).close]]);
      expect(world.sent.map((m) => m.text)).toEqual([renderStockMail(seenSig(US_BARS, SYM, I_SELL, w, true), "ja").text]);
      // the bar's row in: nobody mailed again
      world.pointFor.clear();
      expect((await fresh(open + 2 * MIN + 1_000)).sent ?? 0).toBe(0);
      expect(world.sent).toHaveLength(1);
      clean();
    });

    it("Tokyo, Yahoo fifteen minutes behind, the session's first bar told by the last price alone for six reads: one mail, under the bar's open (Toyota's 9:00 bar of 2026-12-22 was mailed seven times by v55, once a read)", async () => {
      const sym = TOKYO.sym;
      world.subs = [follow("userA", sym)];
      world.yahooLag = 15 * MIN;
      const open = TOKYO.times[T_OPEN];
      expect(iso(open)).toBe("2026-06-17T00:00:00.000Z");
      // the seven rows of 7203.T for its bar of 2026-12-22 00:00 UTC: when each was seen and the bar_time it carries (the
      // last trade's time, some fifteen minutes before; the seventh the open: the bar's own row was in), from the open, ms
      const TOYOTA = [[903_198, 3_000], [960_561, 61_000], [1_021_350, 122_000], [1_081_024, 180_000], [1_141_893, 242_000], [1_200_506, 300_000]] as const;
      for (const [seen, trade] of TOYOTA) {
        world.pointFor.set(sym, { at: open + trade });
        expect(readOf(await fresh(open + seen), sym)).toMatchObject({ forming: dt(open), market_time: iso(open + trade), signals: ["stockmacd:SELL"] });
      }
      world.pointFor.set(sym, { at: open + 360_000, row: true });
      expect(readOf(await fresh(open + 1_261_293), sym)).toMatchObject({ forming: dt(open), signals: ["stockmacd:SELL"] });
      expect(world.alerts.map((r) => [r.pair, r.side, r.bar_time, r.closed_at])).toEqual([[sym, "SELL", iso(open), iso(open + TOYOTA[0][0])]]);
      expect(world.sent).toHaveLength(1);
      clean();
    });

    it("a New York session, each of its seven bars read at its first second and minutes with its last price alone, then with its row, then at its close, a fresh instance each time: a row's bar_time is always a bar's open, and a bar has one row a side", async () => {
      world.subs = [follow("userA")];
      const first = I_SELL - 4;
      expect(dt(times[first]).slice(11)).toBe("14:30:00");
      expect(dt(times[first + 6]).slice(0, 10)).toBe(dt(times[first]).slice(0, 10));
      for (let k = first; k < first + 7; k++) {
        for (const [when, point] of [[1_200, 0], [60_500, 41_000], [120_500, 101_000]] as const) {
          world.pointFor.set(SYM, { at: times[k] + point });
          await fresh(times[k] + when);
        }
        world.pointFor.set(SYM, { at: times[k] + 170_000, row: true });
        await fresh(times[k] + 180_500);
        world.pointFor.clear();
        await fresh(after(k, 0));
      }
      const opens = new Set(times.map(iso));
      for (const r of world.alerts) expect(opens.has(String(r.bar_time)), String(r.bar_time)).toBe(true);
      const keys = world.alerts.map((r) => `${r.bar_time} ${r.side}`);
      expect(new Set(keys).size).toBe(keys.length);
      expect(world.sent).toHaveLength(keys.length);
      expect(keys).toContain(`${iso(times[I_SELL])} SELL`);
      clean();
    }, 20_000);
  });

  describe("the run's time budget (spec 3.3 item 10)", () => {
    // v45: Microsoft is judged on 30-minute bars and Meta and Tesla on 1-hour bars, due at other minutes; in their places
    // three US shares on the 15-minute chart that no map names (IBM, CSCO, ORCL), so the eight are due together as before
    const SUB: Record<string, string> = { MSFT: "IBM", META: "CSCO", TSLA: "ORCL" };
    const US = STOCKMACD_PAIRS.filter((p) => !p.endsWith(".T")).map((p) => SUB[p] ?? p);

    it("with slow Yahoo reads (10 seconds each) no read is started once 30 seconds have passed; the shares left are said as skipped: \"budget\" and are read first by the next run; took_ms says how long the run took", async () => {
      expect(US).toEqual(["NVDA", "INTC", "AAPL", "IBM", "GOOGL", "AMZN", "CSCO", "ORCL"]);
      world.subs = US.map((p) => follow("userA", p));
      world.yahooDelayMs = 10_000;
      // (Yahoo sixteen minutes behind: the bar due is not in, so no close is done and every share stays to be read)
      world.yahooLag = 16 * MIN;
      const h = await instance();
      const s0 = await run(h, after(I_BUY + 1, 0));
      // reads start at 0, 10 and 20 seconds; at 30 seconds the budget is reached: none started after
      expect(s0.reads!.map((r) => [r.pair, r.skipped ?? "read"])).toEqual([
        ["NVDA", "read"], ["INTC", "read"], ["AAPL", "read"],
        ["IBM", "budget"], ["GOOGL", "budget"], ["AMZN", "budget"], ["CSCO", "budget"], ["ORCL", "budget"],
      ]);
      expect(s0.reads!.filter((r) => r.skipped === "budget").every((r) => Object.keys(r).sort().join() === "pair,skipped")).toBe(true);
      expect(world.yahoo.map((y) => y.split(" ")[0])).toEqual(["NVDA", "INTC", "AAPL"]);
      expect(s0.took_ms).toBe(30_000);
      // v42 (research/allstocks-prod-spec.md 4.2): the ties among the shares never read in this instance (and among
      // those read in the same run) follow the subscriptions' order on an even UTC minute, the reverse on an odd one.
      // The first run is at 18:00:01 UTC (an even minute), the next at 18:01:01 (odd), the one after at 18:02:01 (even)
      expect([0, 1, 2].map((m) => Math.floor(after(I_BUY + 1, m) / MIN) % 2)).toEqual([0, 1, 0]);
      // the next run, a minute on: the shares left first (never read; the minute odd, so in reverse), then the ones read
      // a minute ago (in reverse too)
      const s1 = await run(h, after(I_BUY + 1, 1));
      expect(s1.reads!.map((r) => [r.pair, r.skipped ?? "read"])).toEqual([
        ["ORCL", "read"], ["CSCO", "read"], ["AMZN", "read"],
        ["GOOGL", "budget"], ["IBM", "budget"], ["AAPL", "budget"], ["INTC", "budget"], ["NVDA", "budget"],
      ]);
      expect(world.yahoo.map((y) => y.split(" ")[0]).slice(3)).toEqual(["ORCL", "CSCO", "AMZN"]);
      // and the one after (even): IBM and GOOGL, never read, first, in the subscriptions' order; then the oldest read
      const s2 = await run(h, after(I_BUY + 1, 2));
      expect(s2.reads!.map((r) => [r.pair, r.skipped ?? "read"]).slice(0, 3)).toEqual([["IBM", "read"], ["GOOGL", "read"], ["NVDA", "read"]]);
      clean();
    });

    it("with fast reads every followed share is read as before, none skipped; took_ms is said", async () => {
      world.subs = US.map((p) => follow("userA", p));
      const s0 = await fresh(after(I_BUY + 1, 0));
      expect(s0.reads!.map((r) => r.pair)).toEqual(US);
      expect(s0.reads!.some((r) => r.skipped === "budget")).toBe(false);
      expect(world.yahoo).toHaveLength(US.length);
      expect(s0.took_ms).toBe(0);
      clean();
    });

    it("is written as the spec says: the shares oldest read first (v42: the ties turned with the minute's parity), no read started with under 1 s of the budget left, the share left with its read time not set, each read's timeout the smaller of 5 s and the budget left, took_ms", () => {
      const fn = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
      const runCode = fn.slice(fn.indexOf("const stockSweep = async"), fn.indexOf("const goldTicks = async"));
      expect(runCode).toContain(".sort((a, b) => a.at - b.at || a.k - b.k)");
      // v42 (research/allstocks-prod-spec.md 4.2), as the spec writes it
      expect(runCode).toContain(
        [
          "const uniq = [...new Set(subs.map((x) => x.pair))];",
          "      const back = Math.floor(nowMs / 60_000) % 2 === 1;",
          "      const followed = uniq",
          "        .map((sym, k) => ({ sym, k: back ? uniq.length - 1 - k : k, at: stockReadAt.get(sym) ?? Number.NEGATIVE_INFINITY }))",
          "        .sort((a, b) => a.at - b.at || a.k - b.k)",
          "        .map((x) => x.sym);",
        ].join("\n"),
      );
      expect(runCode).toMatch(/if \(Date\.now\(\) - nowMs >= STOCK_RUN_BUDGET_MS - 1_000\) \{\s+reads\.push\(\{ pair: sym, skipped: "budget" \}\);\s+continue;\s+\}\s+stockReadAt\.set\(sym, nowMs\);/);
      expect(runCode).toContain("AbortSignal.timeout(Math.min(5_000, STOCK_RUN_BUDGET_MS - (Date.now() - nowMs)))");
      expect(runCode).not.toContain("AbortSignal.timeout(10_000)");
      expect(runCode).toContain("return { ...summary, reads, ...counts, took_ms: Date.now() - nowMs };");
      // the 50-second spacing stays
      expect(runCode).toContain("if (nowMs - (stockReadAt.get(sym) ?? 0) < 50_000) continue;");
    });
  });

  // ---- v42 (research/allstocks-prod-spec.md section 9, "Tests to add"): the app's calls and the run ----------------
  //
  // The app's calls of the same real index.ts over the same fake world: a caller "Bearer tok-<user>" (plan light unless
  // world.plans says otherwise), the migration's two functions with its SQL's logic, signal_alert_stocks, Yahoo's search
  // with made-up quotes and made-up names ("Example Holdings"). No Yahoo answer is in the repository.
  type Answer = { status: number; body: Record<string, unknown> & { indicator?: { stockmacd?: Record<string, unknown> } }; text: string };
  const call = async (h: Handler, user: string, body: Record<string, unknown>): Promise<Answer> => {
    const res = await h(new Request("https://fn.test/signal-alerts", { method: "POST", headers: { Authorization: `Bearer tok-${user}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }));
    const text = await res.text();
    return { status: res.status, body: JSON.parse(text), text };
  };
  const tick = (h: Handler, user: string, pair: unknown, over: Record<string, unknown> = {}) =>
    call(h, user, { action: "set", pair, interval: "15min", on: true, rule: "stockmacd", lang: "ja", ...over });
  const tickMany = (h: Handler, user: string, pairs: string[], on = true) =>
    call(h, user, { action: "set_many", rule: "stockmacd", on, lang: "ja", charts: pairs.map((pair) => ({ pair, interval: "15min" })) });
  // a made-up share symbol of the US shape, none of the 22 (QAA, QAB, …)
  const madeUp = (k: number) => `Q${String.fromCharCode(65 + Math.floor(k / 26))}${String.fromCharCode(65 + (k % 26))}`;
  // n distinct shares followed on '15min' by another user
  const fill = (n: number, user = "userZ") => {
    for (let k = 0; k < n; k++) world.subs.push(follow(user, madeUp(k)));
  };
  const followedCount = () => new Set(world.subs.filter((r) => r.rule === "stockmacd" && r.interval === "15min").map((r) => r.pair)).size;
  const rowsOf = (user: string) => world.subs.filter((r) => r.user_id === user && r.rule === "stockmacd").map((r) => `${r.pair} ${r.interval}`);
  // a quote of Yahoo's search as parseYahooSearch takes it: an equity on an allowed exchange, a made-up name
  const quote = (symbol: string, over: Record<string, unknown> = {}) => ({
    symbol, quoteType: "EQUITY", exchange: symbol.endsWith(".T") ? "JPX" : "NMS", longname: "Example Holdings", shortname: "Example", ...over,
  });
  const CAP_FULL = { ok: false, error: "stock_cap_full", cap: 50 };
  const SAVE_FAILED = { ok: false, error: "save_failed" };

  describe("v42 the cap of 50 (spec 3.2, 3.3, 4.2 set and set_many)", () => {
    it("49 followed, a new share: confirmed by the search and saved, 50; then at 50 a new share: 409 stock_cap_full, no search, no row", async () => {
      fill(49);
      world.searchQuotes = (q) => (q === "NEWA" ? [quote("NEWA")] : []);
      const h = await instance();
      const a = await tick(h, "userA", "NEWA");
      expect(a.status).toBe(200);
      expect(a.body.indicator!.stockmacd).toMatchObject({ cap: 50, followed: 50 });
      expect(rowsOf("userA")).toEqual(["NEWA 15min"]);
      expect(world.stocks).toEqual([expect.objectContaining({ pair: "NEWA", name: "Example Holdings", checked_at: iso(clock) })]);
      expect(world.searches).toEqual(["NEWA"]);
      const b = await tick(h, "userB", "NEWB");
      expect([b.status, b.body]).toEqual([409, CAP_FULL]);
      expect(rowsOf("userB")).toEqual([]);
      expect(world.searches).toEqual(["NEWA"]);
      expect(world.stocks.map((r) => r.pair)).toEqual(["NEWA"]);
      expect(world.rpcs.filter((r) => r.startsWith("stockmacd_follow "))).toEqual(['stockmacd_follow ["NEWA"]']);
      expect(followedCount()).toBe(50);
      expect(world.unrouted).toEqual([]);
    });

    it("at 50: a share another user follows is saved with no search and no count (still 50); one of the 22 nobody follows is refused by the locked call (409)", async () => {
      fill(50);
      const h = await instance();
      const a = await tick(h, "userA", madeUp(7));
      expect(a.status).toBe(200);
      expect(rowsOf("userA")).toEqual([`${madeUp(7)} 15min`]);
      expect(followedCount()).toBe(50);
      const b = await tick(h, "userA", "AAPL");
      expect([b.status, b.body]).toEqual([409, CAP_FULL]);
      expect(rowsOf("userA")).toEqual([`${madeUp(7)} 15min`]);
      expect(world.searches).toEqual([]);
      // (no early count for a share someone follows: the save, then the status's count; then the 22's refusal)
      expect(world.rpcs).toEqual([`stockmacd_follow ["${madeUp(7)}"]`, "stockmacd_followed_count", 'stockmacd_follow ["AAPL"]']);
    });

    it("set_many: a batch that would take the total past 50 is refused (409) and nothing of it is saved; at 45, ten of the 22 nobody follows: refused at 45", async () => {
      fill(48);
      const h = await instance();
      const a = await tickMany(h, "userA", ["AAPL", "MSFT", "NVDA"]);
      expect([a.status, a.body]).toEqual([409, CAP_FULL]);
      expect(rowsOf("userA")).toEqual([]);
      const b = await tickMany(h, "userA", ["AAPL", "MSFT"]);
      expect(b.status).toBe(200);
      expect(rowsOf("userA")).toEqual(["AAPL 15min", "MSFT 15min"]);
      expect(followedCount()).toBe(50);
      resetWorld();
      fill(45);
      const c = await tickMany(h, "userA", STOCKMACD_PAIRS.slice(0, 10) as string[]);
      expect([c.status, c.body]).toEqual([409, CAP_FULL]);
      expect(rowsOf("userA")).toEqual([]);
      expect(followedCount()).toBe(45);
      expect(world.searches).toEqual([]);
      expect(world.rpcs).toEqual([`stockmacd_follow ${JSON.stringify(STOCKMACD_PAIRS.slice(0, 10))}`]);
    });

    it("51 rows put in by hand (a statement sent by hand, or v41's set during a rollback): a re-tick of a followed share is saved; a new share is refused at once, with no search", async () => {
      fill(51);
      world.subs.push(follow("userA", madeUp(3)));
      world.searchQuotes = () => [quote("NEWA")];
      const h = await instance();
      const a = await tick(h, "userA", madeUp(3), { lang: "en" });
      expect(a.status).toBe(200);
      expect(world.subs.filter((r) => r.user_id === "userA").map((r) => [r.pair, r.lang, r.created_at])).toEqual([[madeUp(3), "en", iso(clock)]]);
      expect(followedCount()).toBe(51);
      const b = await tick(h, "userB", "NEWA");
      expect([b.status, b.body]).toEqual([409, CAP_FULL]);
      const c = await tick(h, "userB", "AAPL");
      expect([c.status, c.body]).toEqual([409, CAP_FULL]);
      expect(world.searches).toEqual([]);
      expect(rowsOf("userB")).toEqual([]);
    });

    it("the locked call's answer is read as exactly true or exactly false: null, a string, a number, a list, nothing, or any answer that is not ok gives 500 save_failed and nothing is saved", async () => {
      const h = await instance();
      for (const ans of [
        { status: 200, text: "null" }, { status: 200, text: '"true"' }, { status: 200, text: "1" }, { status: 200, text: "[true]" },
        { status: 200, text: "" }, { status: 500, text: '{"message":"boom"}' }, { status: 500, text: "true" }, { status: 400, text: "false" },
      ]) {
        resetWorld();
        world.followAnswer = ans;
        const a = await tick(h, "userA", "AAPL");
        expect([a.status, a.body], JSON.stringify(ans)).toEqual([500, SAVE_FAILED]);
        const b = await tickMany(h, "userA", ["AAPL", "MSFT"]);
        expect([b.status, b.body], JSON.stringify(ans)).toEqual([500, SAVE_FAILED]);
        expect(rowsOf("userA")).toEqual([]);
      }
      resetWorld();
      world.followAnswer = { status: 200, text: "false" };
      expect((await tick(h, "userA", "AAPL")).body).toEqual(CAP_FULL);
    });
  });

  describe("v42 the refusals (spec 4.2)", () => {
    it("set: lowercase, no .T, a trailing space, the 1-hour chart, a pair that is not a string: 400 invalid_request, nothing read, searched or saved", async () => {
      const h = await instance();
      for (const [pair, interval] of [["aapl", "15min"], ["7203", "15min"], ["IBM ", "15min"], ["7203.t", "15min"], ["AAPL", "1h"], ["9432.T", "1h"], [123, "15min"], [null, "15min"]]) {
        const a = await call(h, "userA", { action: "set", pair, interval, on: true, rule: "stockmacd", lang: "ja" });
        expect([a.status, a.body], String(pair)).toEqual([400, { ok: false, error: "invalid_request" }]);
        const b = await call(h, "userA", { action: "set", pair, interval, on: false, rule: "stockmacd", lang: "ja" });
        expect(b.status, String(pair)).toBe(400);
      }
      expect(world.searches).toEqual([]);
      expect(world.rpcs).toEqual([]);
      expect(world.subsQueries).toEqual([]);
    });

    it("set_many on: a share neither of the 22 nor the user's own is refused (400) and nothing is saved; the 22 and the user's own are saved; a malformed one is refused", async () => {
      world.subs = [follow("userA", "NEWA"), follow("userB", "NEWB")];
      const h = await instance();
      const a = await tickMany(h, "userA", ["AAPL", "NEWB"]);
      expect([a.status, a.body]).toEqual([400, { ok: false, error: "invalid_request" }]);
      expect(rowsOf("userA")).toEqual(["NEWA 15min"]);
      const b = await tickMany(h, "userA", ["aapl"]);
      expect(b.status).toBe(400);
      const c = await tickMany(h, "userA", ["AAPL", "NEWA"]);
      expect(c.status).toBe(200);
      expect(rowsOf("userA").sort()).toEqual(["AAPL 15min", "NEWA 15min"]);
      expect(world.searches).toEqual([]);
      // the user's rows read once for it (by user, rule and chart)
      expect(world.subsQueries.filter((x) => x.startsWith("user_id=eq.userA&rule=eq.stockmacd"))).toEqual([
        "user_id=eq.userA&rule=eq.stockmacd&interval=eq.15min&select=pair",
        "user_id=eq.userA&rule=eq.stockmacd&interval=eq.15min&select=pair",
      ]);
    });

    it("no plan: 403 plan_required before any count, search or read of the share's followers; unticking any share, plan or not, deletes the row", async () => {
      world.plans.set("userA", null);
      world.searchQuotes = () => [quote("NEWA")];
      const h = await instance();
      for (const r of [await tick(h, "userA", "NEWA"), await tick(h, "userA", "AAPL"), await tickMany(h, "userA", ["AAPL"])]) {
        expect([r.status, r.body]).toEqual([403, { ok: false, error: "plan_required" }]);
      }
      expect(world.searches).toEqual([]);
      expect(world.rpcs).toEqual([]);
      expect(world.subsQueries).toEqual([]);
      world.subs = [follow("userA", "NEWA"), follow("userA", "AAPL"), follow("userA", "BRK-B"), follow("userB", "NEWA")];
      const off = await tick(h, "userA", "NEWA", { on: false });
      expect(off.status).toBe(200);
      expect(rowsOf("userA")).toEqual(["AAPL 15min", "BRK-B 15min"]);
      expect(rowsOf("userB")).toEqual(["NEWA 15min"]);
      const offMany = await tickMany(h, "userA", ["AAPL", "BRK-B"], false);
      expect(offMany.status).toBe(200);
      expect(rowsOf("userA")).toEqual([]);
      world.plans.set("userB", "light");
      expect((await tick(h, "userB", "NEWA", { on: false })).status).toBe(200);
      expect(world.subs).toEqual([]);
    });
  });

  describe("v42 Yahoo's search when a share nobody follows is first added (spec 2.2, 4.2 set step 2)", () => {
    it("a quote with the symbol, an equity on an allowed exchange: saved, its name stored cleaned (a name in the request body ignored); a Tokyo share on JPX too", async () => {
      world.searchQuotes = (q) => (q === "example" ? [quote("NEWB"), quote("NEWA", { longname: "  Example\nHoldings  ", shortname: "Ex" })] : q === "130A.T" ? [quote("130A.T")] : []);
      const h = await instance();
      const a = await tick(h, "userA", "NEWA", { q: "example", name: "Not Yahoo's" });
      expect(a.status).toBe(200);
      expect(world.stocks).toEqual([{ pair: "NEWA", name: "Example Holdings", checked_at: iso(clock), last_bar_at: null, bars: null, noted_at: null }]);
      expect(a.text).not.toContain("Not Yahoo's");
      expect(world.searches).toEqual(["example"]);
      const b = await tick(h, "userA", "130A.T");
      expect(b.status).toBe(200);
      expect(world.stocks.map((r) => [r.pair, r.name])).toEqual([["NEWA", "Example Holdings"], ["130A.T", "Example Holdings"]]);
      expect(world.searches).toEqual(["example", "130A.T"]);
      expect(rowsOf("userA")).toEqual(["NEWA 15min", "130A.T 15min"]);
      // each name is kept by spec 4.2 set step 2(c)'s upsert
      expect(world.stockWriteAsks).toEqual(Array(2).fill("?on_conflict=pair resolution=merge-duplicates,return=minimal"));
    });

    it("as an ETF, over the counter (PNK), a Tokyo symbol off JPX, or absent: 422 stock_not_found; nothing stored, no row, no locked call", async () => {
      const h = await instance();
      for (const [sym, quotes] of [
        ["NEWA", [quote("NEWA", { quoteType: "ETF" })]],
        ["NEWA", [quote("NEWA", { exchange: "PNK" })]],
        ["130A.T", [quote("130A.T", { exchange: "OSA" })]],
        ["NEWA", [quote("NEWB"), quote("NEWAB")]],
        ["NEWA", []],
      ] as const) {
        resetWorld();
        world.searchQuotes = () => [...quotes];
        const a = await tick(h, "userA", sym);
        expect([a.status, a.body], JSON.stringify(quotes)).toEqual([422, { ok: false, error: "stock_not_found" }]);
        expect(world.stocks).toEqual([]);
        expect(world.subs).toEqual([]);
        expect(world.rpcs).toEqual(["stockmacd_followed_count"]);
        expect(world.searches).toEqual([sym]);
      }
    });

    it("Yahoo answering 5xx, or not answering in time: 503 stock_check_unavailable, nothing saved; a 400 (a word Yahoo will not search for) finds nothing, as the chart reads it", async () => {
      const h = await instance();
      for (const [status, throws] of [[503, false], [500, false], [429, false], [200, true]] as const) {
        resetWorld();
        world.searchQuotes = () => [quote("NEWA")];
        world.searchStatus = status;
        world.searchThrows = throws;
        const a = await tick(h, "userA", "NEWA", { q: "example" });
        expect([a.status, a.body], `${status} ${throws}`).toEqual([503, { ok: false, error: "stock_check_unavailable" }]);
        // (an error is not "no hit": the symbol is not searched after it)
        expect(world.searches).toEqual(["example"]);
        expect(world.stocks).toEqual([]);
        expect(world.subs).toEqual([]);
      }
      resetWorld();
      world.searchStatus = 400;
      const b = await tick(h, "userA", "NEWA");
      expect([b.status, b.body]).toEqual([422, { ok: false, error: "stock_not_found" }]);
    });

    it("never searched for one of the 22 or a share someone already follows (no count either)", async () => {
      world.subs = [follow("userB", "NEWA")];
      world.searchQuotes = () => [quote("NEWA")];
      const h = await instance();
      expect((await tick(h, "userA", "NEWA", { q: "example" })).status).toBe(200);
      expect((await tick(h, "userA", "7203.T", { q: "toyota" })).status).toBe(200);
      expect(world.searches).toEqual([]);
      expect(world.stocks).toEqual([]);
      expect(world.rpcs.filter((r) => r === "stockmacd_followed_count")).toHaveLength(2);
      // (both counts are the status's, after each save)
    });

    it("q not ASCII or not isStockQuery: the symbol is searched; a q search without the symbol, then a symbol search with it: saved, two searches; q equal to the symbol: one search", async () => {
      const h = await instance();
      for (const q of ["ソニー", "<b>", "a".repeat(41), 42, ""]) {
        resetWorld();
        world.searchQuotes = (x) => (x === "NEWA" ? [quote("NEWA")] : [quote("OTHR")]);
        expect((await tick(h, "userA", "NEWA", { q })).status, String(q)).toBe(200);
        expect(world.searches, String(q)).toEqual(["NEWA"]);
      }
      resetWorld();
      world.searchQuotes = (x) => (x === "NEWA" ? [quote("NEWA")] : [quote("OTHR")]);
      expect((await tick(h, "userA", "NEWA", { q: " example " })).status).toBe(200);
      expect(world.searches).toEqual(["example", "NEWA"]);
      resetWorld();
      world.searchQuotes = () => [quote("OTHR")];
      const c = await tick(h, "userA", "NEWA", { q: "NEWA" });
      expect([c.status, c.body]).toEqual([422, { ok: false, error: "stock_not_found" }]);
      expect(world.searches).toEqual(["NEWA"]);
    });

    it("the signal_alert_stocks upsert failing: 500 save_failed, no locked call, no subscription; the followers' read failing: 500 save_failed before any search", async () => {
      world.searchQuotes = () => [quote("NEWA")];
      world.stocksWriteStatus = 500;
      const h = await instance();
      const a = await tick(h, "userA", "NEWA");
      expect([a.status, a.body]).toEqual([500, SAVE_FAILED]);
      expect(world.rpcs).toEqual(["stockmacd_followed_count"]);
      expect(world.subs).toEqual([]);
      resetWorld();
      world.searchQuotes = () => [quote("NEWA")];
      world.subsFailAt = 1;
      const b = await tick(h, "userA", "NEWA");
      expect([b.status, b.body]).toEqual([500, SAVE_FAILED]);
      expect(world.searches).toEqual([]);
      expect(world.subs).toEqual([]);
    });
  });

  describe("v42 the share's name in its mail (spec 4.1, 7)", () => {
    const named = (sym: string, s: IndicatorSignal, name: string | null | undefined): IndicatorSignal => ({ ...s, pair: sym, stockName: name });
    const SOURCE_NAMED_JA = "足と値段と銘柄の名前は Yahoo Finance の公開データ（公式の配信ではないため、止まることがあります）で、アプリの株のチャートと同じです。注文の前にアプリで最新の状態を確認してください。\nhttps://fx-tactical.jp/";
    const SOURCE_NAMED_EN = "The bars, the price and the stock's name are Yahoo Finance's public data (not an official feed; it may stop), the same as the app's stock chart. Check the latest state in the app before you place an order:\nhttps://fx-tactical.jp/";

    // (v53: every share's mail on the 1-hour chart; v55: 「…100%に届きました」 / "reached 100%", v49 to v54 「…100%で確定」 / "closed
    // at 100%")
    it("a stored name (Example Holdings) in the ja and en subject and first line, and the source line naming it Yahoo's; everything else as a listed share's mail on the same bar", () => {
      const s = named("XYZ", usSig(I_BUY), "Example Holdings");
      const ja = renderStockMail(s, "ja");
      expect(ja.subject).toBe("【Sextant】Example Holdings（XYZ）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
      expect(ja.text.split("\n\n")[0]).toBe("Example Holdings（XYZ、米国）の1時間足で、MACD の逆張りの買い（BUY）の合図が出ました。");
      expect(ja.text).toContain(`\n\n${SOURCE_NAMED_JA}\n\n${STOP_JA}`);
      expect(ja.text).not.toContain(ITEM11_JA);
      expect(ja.text).toBe(renderStockMail(usSig(I_BUY), "ja").text.replace("アップル（AAPL、", "Example Holdings（XYZ、").replace(ITEM11_JA, SOURCE_NAMED_JA));
      const en = renderStockMail(s, "en");
      expect(en.subject).toBe("[Sextant] Example Holdings (XYZ) 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
      expect(en.text.split("\n\n")[0]).toBe("A MACD fade BUY signal on Example Holdings (XYZ, US), 1-hour chart.");
      expect(en.text).toBe(renderStockMail(usSig(I_BUY), "en").text.replace("Apple (AAPL, ", "Example Holdings (XYZ, ").replace(ITEM11_EN, SOURCE_NAMED_EN));
      // a Tokyo share's stored name serves the English mail too (one string, as Yahoo's search gave it)
      const t = named("130A.T", tokyoSig(T_MID), "Example Holdings");
      expect(renderStockMail(t, "en").subject).toBe("[Sextant] Example Holdings (130A.T) 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)");
      expect(renderStockMail(t, "ja").text.split("\n\n")[0]).toBe("Example Holdings（130A.T、東証）の1時間足で、MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。");
    });

    it("no stored name (none, null, or the symbol itself): the code once, never 「XYZ（XYZ）」; the source line today's", () => {
      for (const name of [undefined, null, "XYZ"]) {
        const ja = renderStockMail(named("XYZ", usSig(I_BUY), name), "ja");
        expect(ja.subject, String(name)).toBe("【Sextant】XYZ 1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）");
        expect(ja.text.split("\n\n")[0]).toBe("XYZ（米国）の1時間足で、MACD の逆張りの買い（BUY）の合図が出ました。");
        expect(ja.text).toContain(`\n\n${ITEM11_JA}\n\n${STOP_JA}`);
        expect(ja.text).not.toContain("XYZ（XYZ");
        const en = renderStockMail(named("XYZ", usSig(I_BUY), name), "en");
        expect(en.subject).toBe("[Sextant] XYZ 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)");
        expect(en.text.split("\n\n")[0]).toBe("A MACD fade BUY signal on XYZ (US), 1-hour chart.");
        expect(en.text).toContain(`\n\n${ITEM11_EN}\n\n${STOP_EN}`);
        expect(en.text).not.toContain("XYZ (XYZ");
      }
      const sell = renderStockMail(named("BRK-B", usSig(I_SELL), null), "ja");
      expect(sell.subject).toBe("【Sextant】BRK-B 1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）");
      expect(sell.text.split("\n\n")[0]).toBe("BRK-B（米国）の1時間足で、MACD の逆張りの売り（SELL）の合図が出ました。株の売りは空売りです。");
      const tokyo = renderStockMail(named("130A.T", tokyoSig(T_MID), null), "en");
      expect(tokyo.subject).toBe("[Sextant] 130A.T 1-hour SELL (short sale): the MACD line reached 100% of the top (Stock MACD)");
      expect(tokyo.text.split("\n\n")[0]).toBe("A MACD fade SELL signal on 130A.T (Tokyo), 1-hour chart. A SELL on a share is a short sale.");
    });

    it("the 22's mails: their own names whatever is stored, so byte for byte the mails pinned above (v41's texts)", () => {
      for (const s of [usSig(I_BUY), usSig(I_LAST), tokyoSig(T_LUNCH), tokyoSig(T_MID)]) {
        for (const lang of ["ja", "en"] as const) {
          expect(renderStockMail({ ...s, stockName: "Example Holdings" }, lang)).toEqual(renderStockMail(s, lang));
          expect(renderStockMail({ ...s, stockName: null }, lang)).toEqual(renderStockMail(s, lang));
        }
      }
      expect(stockNameOf("AAPL", "ja", "Example Holdings")).toBe("アップル");
      expect(stockNameOf("7203.T", "en", null)).toBe("Toyota Motor");
      expect(stockNameOf("XYZ", "ja", "Example Holdings")).toBe("Example Holdings");
      expect(stockNameOf("XYZ", "en")).toBeNull();
      expect(stockNameOf("XYZ", "ja", "XYZ")).toBeNull();
      expect(isListedStock("AAPL")).toBe(true);
      expect(isListedStock("XYZ")).toBe(false);
      expect(STOCKMACD_CAP).toBe(50);
    });

    it("stockNameClean: control characters made spaces, runs of spaces one, trimmed, cut to 100 code points (no half of a surrogate pair left); null when empty, not a string, or the symbol", () => {
      expect(stockNameClean("Example\nHoldings\t\t Co\u007f", "XYZ")).toBe("Example Holdings Co");
      expect(stockNameClean("\u0000Example   Holdings\r\n", "XYZ")).toBe("Example Holdings");
      expect(stockNameClean("E".repeat(150), "XYZ")).toBe("E".repeat(100));
      // the 100th UTF-16 unit is the first half of a surrogate pair: a cut by units would leave it alone
      const long = "a".repeat(99) + "😀" + "tail";
      expect(long.slice(0, 100).charCodeAt(99)).toBeGreaterThanOrEqual(0xd800);
      expect(JSON.stringify(long.slice(0, 100))).toContain("\\ud83d");
      const cut = stockNameClean(long, "XYZ")!;
      expect(cut).toBe("a".repeat(99) + "😀");
      expect([...cut]).toHaveLength(100);
      expect(cut).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
      expect(JSON.stringify(cut)).not.toMatch(/\\ud[89a-f]/i);
      for (const v of ["", "   ", "\n\t", 42, null, undefined, {}, "XYZ", " XYZ\n"]) expect(stockNameClean(v, "XYZ"), JSON.stringify(v)).toBeNull();
    });

    it("through the run: a stored name in the follower's mail; a quote with no longname or shortname is stored with no name, and its mail writes the code once", async () => {
      world.searchQuotes = (q) => (q === "BRK-B" ? [quote("BRK-B", { longname: undefined, shortname: "  " })] : []);
      world.stocks = [{ pair: "XYZ", name: "Example Holdings", checked_at: null, last_bar_at: null, bars: null, noted_at: null }];
      world.subs = [follow("userA", "XYZ")];
      const h = await instance();
      expect((await tick(h, "userB", "BRK-B", { lang: "en" })).status).toBe(200);
      expect(world.stocks.find((r) => r.pair === "BRK-B")).toMatchObject({ name: null });
      const s0 = await run(h, after(I_BUY, 0));
      expect(readOf(s0, "XYZ")).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
      expect(readOf(s0, "BRK-B")).toMatchObject({ judged: true, signals: ["stockmacd:BUY"] });
      expect(mails().sort()).toEqual([
        "userA: 【Sextant】Example Holdings（XYZ）1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
        "userB: [Sextant] BRK-B 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)",
      ]);
      // (v55: the bar caught up at its close, seen at the run's moment)
      expect(world.sent.find((m) => m.to.startsWith("userA"))!.text).toBe(renderStockMail(named("XYZ", seenSig(US_BARS, "XYZ", I_BUY, after(I_BUY, 0)), "Example Holdings"), "ja").text);
      expect(world.sent.find((m) => m.to.startsWith("userB"))!.text).toBe(renderStockMail(named("BRK-B", seenSig(US_BARS, "BRK-B", I_BUY, after(I_BUY, 0)), null), "en").text);
      // the name goes into no row (signalRow and the claim's body list their fields)
      for (const r of world.alerts) expect(JSON.stringify(r)).not.toContain("Example");
    });
  });

  describe("v42 the status call's stockmacd block (spec 4.2)", () => {
    const T0 = Date.parse("2026-11-22T12:00:00Z");
    // v53: the block's `charts`, every share of `pairs` with its chart, "1h" for each (v43 to v52: stocks.ts
    // STOCKMACD_CHART_OF, the shares on a chart of their own, V45_MAP from v45)
    const ALL_1H = (pairs: readonly string[]) => Object.fromEntries(pairs.map((p) => [p, "1h"]));
    it("v43: the block's `charts` was 4063.T's 1-hour chart (v44 and v45: the shares on a chart of their own); v53: every share of `pairs` on '1h', whoever follows what; the rows stay '15min' in pairs and subscriptions; the test mail names every share's row by its 1-hour chart", async () => {
      world.subs = [
        { ...follow("userA", "4063.T"), created_at: "2026-11-22T09:00:00.000Z" },
        { ...follow("userA", "9432.T"), created_at: "2026-11-22T10:00:00.000Z" },
        { ...follow("userA", "7267.T"), created_at: "2026-11-22T10:30:00.000Z" },
        { ...follow("userA", "NEWA"), created_at: "2026-11-22T11:00:00.000Z" },
      ];
      const h = await instance();
      clock = T0;
      const a = await call(h, "userA", { action: "status" });
      expect(a.status).toBe(200);
      expect(a.body.indicator!.stockmacd).toMatchObject({ pairs: [...STOCKMACD_PAIRS, "NEWA"], intervals: ["15min"], charts: ALL_1H([...STOCKMACD_PAIRS, "NEWA"]) });
      expect(Object.values(a.body.indicator!.stockmacd!.charts as Record<string, string>).every((c) => c === "1h")).toBe(true);
      expect((a.body.subscriptions as Array<Record<string, unknown>>).filter((x) => x.rule === "stockmacd")).toEqual([
        { pair: "4063.T", interval: "15min", rule: "stockmacd" },
        { pair: "9432.T", interval: "15min", rule: "stockmacd" },
        { pair: "7267.T", interval: "15min", rule: "stockmacd" },
        { pair: "NEWA", interval: "15min", rule: "stockmacd" },
      ]);
      // read by the screen: the tick is the '15min' row, and the note beside every share says its emails' chart
      const n = normalizeAlertSettings(a.body)!;
      expect(n.indicator!.stockmacd!.charts).toEqual(ALL_1H([...STOCKMACD_PAIRS, "NEWA"]));
      // a user with no row is sent the 22 on '1h'
      expect((await call(h, "userB", { action: "status" })).body.indicator!.stockmacd).toMatchObject({ pairs: [...STOCKMACD_PAIRS], charts: ALL_1H(STOCKMACD_PAIRS) });
      const t = await call(h, "userA", { action: "test", lang: "ja" });
      expect(t.status).toBe(200);
      expect(world.sent).toHaveLength(1);
      expect(world.sent[0].text).toBe(
        renderTestMail(["4063.T", "9432.T", "7267.T", "NEWA"].map((pair) => ({ pair, interval: "1h", rule: "stockmacd" })), "ja").text,
      );
      expect(world.sent[0].text).toContain("4063.T 1時間足（株の MACD）、9432.T 1時間足（株の MACD）、7267.T 1時間足（株の MACD）、NEWA 1時間足（株の MACD）");
      expect(world.sent[0].text).not.toMatch(/(15|30|5)分足（株の MACD）/);
    });
    it("pairs: the 22, then the user's own '15min' shares in their rows' order; shares keyed by the symbol; followed counts every user's; another user's share never in pairs or shares; no user id anywhere in the answer", async () => {
      world.subs = [
        { ...follow("userA", "NEWB"), created_at: "2026-11-22T10:00:00.000Z" },
        { ...follow("userA", "9432.T"), created_at: "2026-11-22T09:00:00.000Z" },
        { ...follow("userA", "NEWA"), created_at: "2026-11-22T11:00:00.000Z" },
        { ...follow("userA", "OLDX", "ja", "1h"), created_at: "2026-11-22T08:00:00.000Z" },
        { user_id: "userA", pair: "USD/JPY", interval: "1h", rule: "macdx", lang: "ja", created_at: "2026-11-22T07:00:00.000Z" },
        { ...follow("userB", "SECRT"), created_at: "2026-11-22T06:00:00.000Z" },
      ];
      world.stocks = [
        { pair: "NEWB", name: "Example\nTrading", checked_at: null, last_bar_at: "2026-11-21T20:45:00+00:00", bars: 812, noted_at: "2026-11-22T00:20:00+00:00" },
        { pair: "9432.T", name: "a stored name of one of the 22", checked_at: null, last_bar_at: "2026-11-21T06:15:00+00:00", bars: 590, noted_at: "2026-11-22T00:20:00+00:00" },
        { pair: "SECRT", name: "Example Secret", checked_at: null, last_bar_at: null, bars: null, noted_at: null },
      ];
      const h = await instance();
      clock = T0;
      const a = await call(h, "userA", { action: "status" });
      expect(a.status).toBe(200);
      const b = a.body.indicator!.stockmacd!;
      expect(b).toEqual({
        pairs: [...STOCKMACD_PAIRS, "NEWB", "NEWA"],
        intervals: ["15min"],
        // v43: the shares judged on another chart than the column's: 4063.T on '1h' (whoever follows it); v44: and 7267.T on
        // '5min'. v53: every share of `pairs`, the 22 and the user's own, on '1h'
        charts: ALL_1H([...STOCKMACD_PAIRS, "NEWB", "NEWA"]),
        cap: 50,
        followed: 4,
        shares: {
          NEWB: { name: "Example Trading", last_bar_at: "2026-11-21T20:45:00.000Z", bars: 812, stale: false },
          "9432.T": { name: null, last_bar_at: "2026-11-21T06:15:00.000Z", bars: 590, stale: false },
          NEWA: { name: null, last_bar_at: null, bars: null, stale: false },
        },
      });
      // the user's own rows as today, in their created_at order
      expect(a.body.subscriptions).toEqual([
        { pair: "USD/JPY", interval: "1h", rule: "macdx" },
        { pair: "OLDX", interval: "1h", rule: "stockmacd" },
        { pair: "9432.T", interval: "15min", rule: "stockmacd" },
        { pair: "NEWB", interval: "15min", rule: "stockmacd" },
        { pair: "NEWA", interval: "15min", rule: "stockmacd" },
      ]);
      for (const no of ["SECRT", "Example Secret", "userB", "00000000-0000-4000-8000-", "OLDX\":{"]) expect(a.text, no).not.toContain(no);
      // the user's own address is in the answer as today (email); the user's id nowhere else
      expect(a.body.email).toBe("userA@example.test");
      expect(a.text.split('"email":"userA@example.test"').join("")).not.toContain("userA");
      // the shares' read: one, of the user's own shares only
      expect(world.reads.filter((r) => r.startsWith("signal_alert_stocks"))).toEqual(["signal_alert_stocks pair,name,last_bar_at,bars"]);
    });

    it("stale: the newest bar the run read more than 7 days ago (7 days exactly is not); no note: not stale", async () => {
      world.subs = [follow("userA", "NEWA"), follow("userA", "NEWB"), follow("userA", "NEWC")];
      world.stocks = [
        { pair: "NEWA", name: null, last_bar_at: new Date(T0 - 7 * 24 * H).toISOString(), bars: 700, noted_at: null },
        { pair: "NEWB", name: null, last_bar_at: new Date(T0 - 7 * 24 * H - 1).toISOString(), bars: 700, noted_at: null },
      ];
      const h = await instance();
      clock = T0;
      const shares = (await call(h, "userA", { action: "status" })).body.indicator!.stockmacd!.shares as Record<string, { stale: boolean }>;
      expect([shares.NEWA.stale, shares.NEWB.stale, shares.NEWC.stale]).toEqual([false, true, false]);
    });

    it("followed is null when the count cannot be read (an error, a string, a negative or a fraction); the block stays; the shares' read failing leaves nulls", async () => {
      world.subs = [follow("userA", "NEWA")];
      world.stocks = [{ pair: "NEWA", name: "Example Holdings", last_bar_at: null, bars: null, noted_at: null }];
      const h = await instance();
      for (const ans of [{ status: 500, text: "{}" }, { status: 200, text: '"12"' }, { status: 200, text: "-1" }, { status: 200, text: "12.5" }, { status: 200, text: "null" }]) {
        world.countAnswer = ans;
        expect((await call(h, "userA", { action: "status" })).body.indicator!.stockmacd, JSON.stringify(ans)).toMatchObject({ cap: 50, followed: null });
      }
      world.countAnswer = null;
      world.stocksReadStatus = 503;
      expect((await call(h, "userA", { action: "status" })).body.indicator!.stockmacd).toMatchObject({
        followed: 1, shares: { NEWA: { name: null, last_bar_at: null, bars: null, stale: false } },
      });
    });

    it("a share followed again after a gap (one of the 22 too) shows no old note: the locked call clears it when it saves a share nobody followed; a share someone still follows keeps its note", async () => {
      const old = new Date(T0 - 30 * 24 * H).toISOString();
      world.stocks = [
        { pair: "NEWA", name: "Example Holdings", checked_at: old, last_bar_at: old, bars: 700, noted_at: old },
        { pair: "AAPL", name: null, checked_at: null, last_bar_at: old, bars: 650, noted_at: old },
        { pair: "NEWC", name: "Example Works", checked_at: old, last_bar_at: old, bars: 610, noted_at: old },
      ];
      world.subs = [follow("userB", "NEWC")];
      world.searchQuotes = (q) => (q === "NEWA" ? [quote("NEWA", { longname: "Example Holdings Renamed" })] : []);
      const h = await instance();
      clock = T0;
      await tick(h, "userA", "NEWA");
      await tick(h, "userA", "AAPL");
      const s = await tick(h, "userA", "NEWC");
      expect(s.body.indicator!.stockmacd!.shares).toEqual({
        NEWA: { name: "Example Holdings Renamed", last_bar_at: null, bars: null, stale: false },
        AAPL: { name: null, last_bar_at: null, bars: null, stale: false },
        NEWC: { name: "Example Works", last_bar_at: new Date(Date.parse(old)).toISOString(), bars: 610, stale: true },
      });
      expect(world.searches).toEqual(["NEWA"]);
    });

    // v42 (spec 6.1): the screen's normalizer reads this block as the function sends it, so the screen's rows, names and
    // notes rest on the real answer, not only on the hand-made statuses of "v42 the stock MACD tab" above
    it("the screen's normalizer (src/lib/signalAlerts.ts) reads the real answer's block: the pairs, the cap, the count, each own share's name and note", async () => {
      world.subs = [
        { ...follow("userA", "NEWB"), created_at: "2026-11-22T10:00:00.000Z" },
        { ...follow("userA", "9432.T"), created_at: "2026-11-22T09:00:00.000Z" },
        { ...follow("userB", "SECRT"), created_at: "2026-11-22T06:00:00.000Z" },
      ];
      world.stocks = [
        { pair: "NEWB", name: "Example Holdings", checked_at: null, last_bar_at: new Date(T0 - 8 * 24 * H).toISOString(), bars: 412, noted_at: null },
        { pair: "9432.T", name: null, checked_at: null, last_bar_at: "2026-11-21T06:15:00+00:00", bars: 812, noted_at: null },
      ];
      const h = await instance();
      clock = T0;
      const a = await call(h, "userA", { action: "status" });
      expect(a.status).toBe(200);
      expect(normalizeAlertSettings(a.body)!.indicator!.stockmacd).toEqual({
        pairs: [...STOCKMACD_PAIRS, "NEWB"],
        intervals: ["15min"],
        charts: ALL_1H([...STOCKMACD_PAIRS, "NEWB"]),
        cap: 50,
        followed: 3,
        shares: {
          NEWB: { name: "Example Holdings", lastBarAt: new Date(T0 - 8 * 24 * H).toISOString(), bars: 412, stale: true },
          "9432.T": { name: null, lastBarAt: "2026-11-21T06:15:00.000Z", bars: 812, stale: false },
        },
      });
      // a refusal reads as its code, as callSignalAlerts throws it (it keeps the code only)
      fill(50, "userZ");
      const refused = await tick(h, "userA", "NEWC");
      expect([refused.status, refused.body]).toEqual([409, CAP_FULL]);
      expect(normalizeAlertSettings(refused.body)).toBeNull();
    });
  });

  describe("v42 the run (spec 4.2; section 9 \"The run\")", () => {
    const ROW_ID = "00000000-0000-4000-8000-";
    it("any shape is read and judged: made-up XYZ and BRK-B on the US bars, 130A.T on Tokyo's", async () => {
      world.subs = [follow("userA", "XYZ"), follow("userA", "BRK-B")];
      const s0 = await fresh(after(I_BUY, 0));
      for (const sym of ["XYZ", "BRK-B"]) {
        expect(readOf(s0, sym), sym).toMatchObject({ judged: true, newest: dt(times[I_BUY]), signals: ["stockmacd:BUY"] });
        expect(readOf(s0, sym)!.fade, sym).toEqual(recOf(US_BARS, I_BUY));
      }
      expect(s0).toMatchObject({ subscriptions: 2, shares: 2, sent: 2 });
      // (v53: on their 1-hour charts, read on `60m` over `1y` as every share)
      expect(mails().sort()).toEqual([
        "userA: 【Sextant】BRK-B 1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
        "userA: 【Sextant】XYZ 1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
      ]);
      expect(world.alerts.map((r) => `${r.pair} ${r.interval} ${r.rule}`).sort()).toEqual([`BRK-B 1h ${S1H_ID}`, `XYZ 1h ${S1H_ID}`]);
      expect([...new Set(world.yahoo)].sort()).toEqual(["BRK-B 60m 1y", "XYZ 60m 1y"]);
      clean();
      resetWorld();
      world.subs = [follow("userA", "130A.T")];
      world.yahooLag = 15 * MIN;
      const s1 = await fresh(TOKYO.ends[T_MID] + 15 * MIN + 1_000);
      expect(readOf(s1, "130A.T")).toMatchObject({ judged: true, newest: dt(TOKYO.times[T_MID]), signals: ["stockmacd:SELL"] });
      expect(readOf(s1, "130A.T")!.fade).toEqual(recOf(TOKYO, T_MID));
      expect(mails()).toEqual(["userA: 【Sextant】130A.T 1時間足 売り（SELL・空売り）: 青い線が上の端の100%に届きました（株の MACD）"]);
      expect(world.yahoo).toEqual(["130A.T 60m 1y"]);
      expect(world.alerts.map((r) => `${r.pair} ${r.interval} ${r.rule}`)).toEqual([`130A.T 1h ${S1H_ID}`]);
      clean();
    });

    it("1,500 rows over two pages, read by key (the second from the first's last id, then an empty page); the ids go into no record", async () => {
      const shares = ["XYZ", "BRK-B", "NVDA"];
      for (let k = 0; k < 1500; k++) world.subs.push(follow(`u${k}`, shares[k % 3]));
      const s0 = await fresh(after(I_BUY + 1, 0));
      expect(s0).toMatchObject({ ok: true, subscriptions: 1500, shares: 3 });
      const ids = world.subs.map((r) => String(r.id)).sort();
      expect(world.subsQueries).toEqual([
        "rule=eq.stockmacd&interval=eq.15min&select=id%2Cuser_id%2Cpair%2Cinterval%2Clang%2Crule&order=id.asc&limit=1000",
        `rule=eq.stockmacd&interval=eq.15min&select=id%2Cuser_id%2Cpair%2Cinterval%2Clang%2Crule&order=id.asc&limit=1000&id=gt.${ids[999]}`,
        `rule=eq.stockmacd&interval=eq.15min&select=id%2Cuser_id%2Cpair%2Cinterval%2Clang%2Crule&order=id.asc&limit=1000&id=gt.${ids[1499]}`,
      ]);
      expect(JSON.stringify(s0)).not.toContain(ROW_ID);
      expect(world.sent).toEqual([]);
      clean();
    });

    it("an untick between two pages leaves no other row unread (by key; an offset would skip one)", async () => {
      const shares = ["XYZ", "BRK-B", "NVDA"];
      for (let k = 0; k < 1500; k++) world.subs.push(follow(`u${k}`, shares[k % 3]));
      // the last row's share is one nobody else follows, so a row skipped would show in the record
      world.subs.push(follow("u1500", "AMZN"));
      world.afterSubsRead = (n) => {
        if (n === 1) world.subs.splice(10, 1);
      };
      const s0 = await fresh(after(I_BUY + 1, 0));
      expect(s0).toMatchObject({ subscriptions: 1501, shares: 4 });
      expect(s0.reads!.map((r) => r.pair).sort()).toEqual(["AMZN", "BRK-B", "NVDA", "XYZ"]);
      // (an offset paging would have read 1,499 rows past the untick: the 1,001st row moves back into the first page)
      clean();
    });

    it("a failed page (a 503, or a body that is not a list) ends the run: subscriptions_unread, no Yahoo read, no read of signal_alert_stocks", async () => {
      for (const [failAt, notListAt] of [[2, 0], [1, 0], [0, 2], [0, 1]]) {
        resetWorld();
        for (let k = 0; k < 1500; k++) world.subs.push(follow(`u${k}`, "XYZ"));
        world.subsFailAt = failAt;
        world.subsNotListAt = notListAt;
        const s = await fresh(after(I_BUY, 0));
        expect(s, `${failAt} ${notListAt}`).toEqual({ ok: false, mode: "stocks", version: "signal-alerts-v56-2026-12-22", email_configured: true, error: "subscriptions_unread", took_ms: 0 });
        expect(world.yahoo).toEqual([]);
        expect(world.log.filter((x) => x.includes("signal_alert_stocks"))).toEqual([]);
        expect(world.sent).toEqual([]);
      }
    });

    it("'1h' rows are not read: the read asks for the '15min' rows only", async () => {
      world.subs = [follow("userA", "XYZ", "ja", "1h"), follow("userA", "AAPL", "ja", "1h")];
      const s0 = await fresh(after(I_BUY, 0));
      expect(s0).toMatchObject({ ok: true, subscriptions: 0, shares: 0 });
      expect(world.subsQueries.every((x) => x.startsWith("rule=eq.stockmacd&interval=eq.15min&"))).toBe(true);
      expect(world.yahoo).toEqual([]);
    });

    it("one daily note a share a UTC day across new instances, in one request after the loop (the newest bar's open, the closed bars' count); the next UTC day a new one", async () => {
      world.subs = [follow("userA", "XYZ"), follow("userA", "AAPL")];
      world.stocks = [{ pair: "XYZ", name: "Example Holdings", checked_at: null, last_bar_at: null, bars: null, noted_at: "2026-01-01T00:00:00+00:00" }];
      const t0 = after(I_BUY + 1, 0);
      clock = t0;
      // (v53: the run's read, `60m`, parsed on the 1-hour chart)
      const want = stockBarsOf("XYZ", yahooAnswer("XYZ", "60m"), t0, "1h")!.bars;
      for (const m of [0, 1, 2, 3, 5, 14]) await fresh(after(I_BUY + 1, m));
      expect(world.stockWrites).toHaveLength(1);
      const note = { last_bar_at: iso(want[want.length - 1].open_ms), bars: want.filter((b) => b.closed).length, noted_at: iso(t0) };
      expect(world.stockWrites[0]).toEqual([{ pair: "XYZ", ...note }, { pair: "AAPL", ...note }]);
      expect(note.bars).toBeGreaterThanOrEqual(600);
      // the name is left as it was (not in the note)
      expect(world.stocks).toEqual([
        { pair: "XYZ", name: "Example Holdings", checked_at: null, ...note },
        { pair: "AAPL", name: null, checked_at: null, ...note },
      ]);
      // the first run's requests: the two pages, the stored rows, the two Yahoo reads, then the one write
      const first = world.log.slice(0, world.log.indexOf("POST signal_alert_stocks") + 1).filter((x) => !x.includes("track_outcomes_sweep_token"));
      expect(first).toEqual(["GET signal_alert_subscriptions", "GET signal_alert_subscriptions", "GET signal_alert_stocks", "GET yahoo chart", "GET yahoo chart", "POST signal_alert_stocks"]);
      // the next weekday's session (the next UTC day; v53: seven 1-hour bars a day on): one more
      expect(iso(closeOf(I_BUY + 1 + 7)).slice(0, 10)).not.toBe(iso(t0).slice(0, 10));
      await fresh(after(I_BUY + 1 + 7, 0));
      await fresh(after(I_BUY + 1 + 7, 1));
      expect(world.stockWrites).toHaveLength(2);
      expect((world.stockWrites[1] as Row[]).map((r) => r.pair).sort()).toEqual(["AAPL", "XYZ"]);
      // each is spec 4.2's upsert (a plain insert would fail on the rows already there: the fake answers 409 as
      // PostgREST does)
      expect(world.stockWriteAsks).toEqual(Array(2).fill("?on_conflict=pair resolution=merge-duplicates,return=minimal"));
      clean();
    });

    it("v53 stockNoteDue: none stored or another UTC day, a note; the same UTC day, none; on STOCKMACD_NOTES_REDONE_ON (the day v53 starts), a note at every read, even over one written that day", () => {
      expect(STOCKMACD_NOTES_REDONE_ON).toBe("2026-12-11");
      expect(STOCKMACD_NOTES_REDONE_ON).toBe(STOCKMACD_DEFAULT_CHOSEN);
      const at = (s: string) => Date.parse(s);
      // an ordinary day: once
      expect(stockNoteDue(null, at("2026-12-10T04:00:30Z"))).toBe(true);
      expect(stockNoteDue("2026-12-09T00:15:30.000Z", at("2026-12-10T04:00:30Z"))).toBe(true);
      expect(stockNoteDue("2026-12-10T00:15:30.000Z", at("2026-12-10T04:00:30Z"))).toBe(false);
      expect(stockNoteDue("2026-12-14T01:00:30.000Z", at("2026-12-14T06:30:30Z"))).toBe(false);
      // the day v53 starts: a note v52 wrote at 00:15 UTC on a share's 15-minute bars is written again on the 1-hour
      // ones, and every later read that day writes it again
      expect(stockNoteDue("2026-12-11T00:15:30.000Z", at("2026-12-11T04:00:30Z"))).toBe(true);
      expect(stockNoteDue("2026-12-11T04:00:30.000Z", at("2026-12-11T05:00:30Z"))).toBe(true);
      expect(stockNoteDue(null, at("2026-12-11T05:00:30Z"))).toBe(true);
      // the run keeps noted_at as epoch ms (index.ts readStored): the same answers
      expect(stockNoteDue(at("2026-12-10T00:15:30Z"), at("2026-12-10T04:00:30Z"))).toBe(false);
      expect(stockNoteDue(at("2026-12-11T00:15:30Z"), at("2026-12-11T04:00:30Z"))).toBe(true);
      // the UTC day is the note's and the read's (00:00 UTC on 12-12 is another day)
      expect(stockNoteDue("2026-12-11T20:00:30.000Z", at("2026-12-12T00:00:30Z"))).toBe(true);
      expect(stockNoteDue("2026-12-12T00:00:30.000Z", at("2026-12-12T00:30:30Z"))).toBe(false);
      // the run decides by it (index.ts: no day of its own)
      const run = readFileSync("supabase/functions/signal-alerts/index.ts", "utf8");
      expect(run).toContain("if (stockNoteDue(notedAt, nowMs)) {");
      expect(run).not.toContain("noteDay");
    });

    it("a failing note write leaves the judgment as it was (logged without its URL); a failing read of signal_alert_stocks: the code alone in the mail, no note, the judgment as it was", async () => {
      const logged: string[] = [];
      const spy = vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
        logged.push(args.map(String).join(" "));
      });
      try {
        const base = async (setup: () => void) => {
          resetWorld();
          world.subs = [follow("userA", "XYZ"), follow("userB", "XYZ", "en")];
          world.stocks = [{ pair: "XYZ", name: "Example Holdings", checked_at: null, last_bar_at: null, bars: null, noted_at: null }];
          setup();
          const s = await fresh(after(I_BUY, 0));
          return { reads: s.reads, sent: s.sent, mails: mails(), alerts: world.alerts.map((r) => `${r.user_id} ${r.side} ${r.entry}`) };
        };
        const ok = await base(() => {});
        expect(ok.mails[0]).toContain("Example Holdings（XYZ）");
        const writeFails = await base(() => {
          world.stocksWriteStatus = 500;
        });
        expect(writeFails).toEqual(ok);
        expect(world.stockWrites).toHaveLength(1);
        const failed = logged.filter((l) => l.startsWith("stockmacd notes not written:"));
        expect(failed).toHaveLength(1);
        for (const no of ["sb.test", "http", "userA"]) expect(failed[0], no).not.toContain(no);
        const readFails = await base(() => {
          world.stocksReadStatus = 503;
        });
        expect(readFails.reads).toEqual(ok.reads);
        expect(readFails.alerts).toEqual(ok.alerts);
        expect(readFails.mails).toEqual([
          "userA: 【Sextant】XYZ 1時間足 買い（BUY）: 青い線が下の端の100%に届きました（株の MACD）",
          "userB: [Sextant] XYZ 1-hour BUY: the MACD line reached 100% of the bottom (Stock MACD)",
        ]);
        expect(world.stockWrites).toEqual([]);
        expect(logged.filter((l) => l.startsWith("signal_alert_stocks unread:"))).toEqual(["signal_alert_stocks unread: 503"]);
      } finally {
        spy.mockRestore();
      }
    });

    // 50 made-up Tokyo shares (9A00.T … 9E90.T), Yahoo 15 minutes behind, read at a close whose bar has no entry
    const TOKYO50 = Array.from({ length: 50 }, (_, k) => `9${String.fromCharCode(65 + Math.floor(k / 10))}${k % 10}0.T`);
    const tokyoAt = (m: number) => TOKYO.ends[T_MID - 1] + 15 * MIN + m * MIN + 1_000;

    it("50 Tokyo shares at 530 ms a read (production's figure, docs §8.156): every one read, none left, took_ms 26,500; each read's ms in its entry", async () => {
      world.subs = TOKYO50.map((p) => follow("userA", p));
      world.yahooLag = 15 * MIN;
      world.yahooDelayMs = 530;
      const s0 = await fresh(tokyoAt(0));
      expect(s0.reads!.filter((r) => r.skipped === "budget")).toEqual([]);
      expect(s0.reads!.map((r) => r.pair).sort()).toEqual([...TOKYO50].sort());
      expect(s0.reads!.every((r) => r.ms === 530 && r.judged === true)).toBe(true);
      expect(s0).toMatchObject({ subscriptions: 50, shares: 50, took_ms: 26_500, sent: 0 });
      clean();
    });

    it("at 700 ms a read: 42 read and the rest skipped: \"budget\"; on a new instance each minute no share is left in two runs in a row", async () => {
      world.subs = TOKYO50.map((p) => follow("userA", p));
      world.yahooLag = 15 * MIN;
      world.yahooDelayMs = 700;
      const left: string[][] = [];
      for (let m = 0; m < 6; m++) {
        const s = await fresh(tokyoAt(m));
        const out = s.reads!.filter((r) => r.skipped === "budget").map((r) => String(r.pair));
        expect(out, `minute ${m}`).toHaveLength(8);
        expect(s.reads!.filter((r) => r.skipped === undefined), `minute ${m}`).toHaveLength(42);
        // reads start at 0, 0.7, …, 28.7 s; the next would start at 29.4 s, with under 1 s left
        expect(s.took_ms).toBe(29_400);
        left.push(out);
      }
      for (let m = 1; m < left.length; m++) expect(left[m].filter((p) => left[m - 1].includes(p)), `minutes ${m - 1} and ${m}`).toEqual([]);
      // the leftovers are the last eight of the subscriptions' order, then the first eight, by the minute's parity
      expect(new Set(left.flat())).toEqual(new Set([...TOKYO50.slice(0, 8), ...TOKYO50.slice(42)]));
    });

    it("a read that hangs is cut at the smaller of 5 s and the budget left; none is started with under 1 s of the budget left; each read's ms in its entry", async () => {
      // v45: Meta is judged on 1-hour bars (the made 1-hour answer is a Tokyo share's); in its place a US share on the
      // 15-minute chart that no map names (CSCO), so its read is the 15-minute one, as Meta's was
      const US8 = STOCKMACD_PAIRS.filter((p) => !p.endsWith(".T")).map((p) => (p === "META" ? "CSCO" : p));
      const spy = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms: number) => {
        world.timeouts.push(ms);
        const signal = new AbortController().signal as AbortSignal & { cutAfterMs?: number };
        signal.cutAfterMs = ms;
        return signal;
      });
      try {
        // (18:00:01 UTC, an even minute: the subscriptions' order, NVDA … TSLA)
        const when = after(I_BUY + 1, 0);
        expect(Math.floor(when / MIN) % 2).toBe(0);
        const scene = async (cscoHangs: boolean) => {
          resetWorld();
          world.subs = US8.map((p) => follow("userA", p));
          world.yahooLag = 16 * MIN;
          for (const p of ["NVDA", "INTC", "AAPL", "MSFT", "GOOGL"]) world.hangFor.add(p);
          world.delayFor.set("AMZN", 2_500);
          if (cscoHangs) world.hangFor.add("CSCO");
          else world.delayFor.set("CSCO", 1_700);
          return await fresh(when);
        };
        // five reads hang to their 5 s (25 s), AMZN takes 2.5 s (27.5 s), CSCO hangs and is cut at the 2.5 s left
        const a = await scene(true);
        expect(world.timeouts).toEqual([5_000, 5_000, 5_000, 5_000, 5_000, 5_000, 2_500]);
        expect(a.reads!.map((r) => [r.pair, r.error ?? r.skipped ?? "read", r.ms ?? null])).toEqual([
          ["NVDA", "yahoo_unavailable", 5_000], ["INTC", "yahoo_unavailable", 5_000], ["AAPL", "yahoo_unavailable", 5_000],
          ["MSFT", "yahoo_unavailable", 5_000], ["GOOGL", "yahoo_unavailable", 5_000], ["AMZN", "read", 2_500],
          ["CSCO", "yahoo_unavailable", 2_500], ["TSLA", "budget", null],
        ]);
        expect(a.took_ms).toBe(30_000);
        // CSCO takes 1.7 s (29.2 s): TSLA is not started with 0.8 s left (v41 would have, with its 10 s)
        const b = await scene(false);
        expect(world.timeouts).toEqual([5_000, 5_000, 5_000, 5_000, 5_000, 5_000, 2_500]);
        expect(b.reads!.map((r) => [r.pair, r.error ?? r.skipped ?? "read", r.ms ?? null]).slice(5)).toEqual([["AMZN", "read", 2_500], ["CSCO", "read", 1_700], ["TSLA", "budget", null]]);
        expect(b.took_ms).toBe(29_200);
      } finally {
        spy.mockRestore();
      }
    });

    it("a read whose answer comes but whose body is cut by its timeout is yahoo_unavailable (not yahoo_no_bars), its ms the timeout's; the next share is read", async () => {
      const spy = vi.spyOn(AbortSignal, "timeout").mockImplementation((ms: number) => {
        world.timeouts.push(ms);
        const c = new AbortController();
        const signal = c.signal as AbortSignal & { cutAfterMs?: number; cutNow?: () => void };
        signal.cutAfterMs = ms;
        signal.cutNow = () => c.abort(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
        return signal;
      });
      try {
        // (an even minute: the subscriptions' order, XYZ then AAPL)
        world.subs = [follow("userA", "XYZ"), follow("userA", "AAPL")];
        world.cutInBodyFor.add("XYZ");
        world.yahooDelayMs = 400;
        const s = await fresh(after(I_BUY + 1, 0));
        expect(world.timeouts).toEqual([5_000, 5_000]);
        expect(readOf(s, "XYZ")).toEqual({ pair: "XYZ", error: "yahoo_unavailable", ms: 5_000 });
        expect(readOf(s, "AAPL")).toMatchObject({ judged: true, ms: 400 });
        expect(s.took_ms).toBe(5_400);
        // (no daily note for the share whose body was cut: only AAPL's)
        expect((world.stockWrites as Row[][]).map((w) => w.map((x) => x.pair))).toEqual([["AAPL"]]);
        clean();
      } finally {
        spy.mockRestore();
      }
    });

    it("a run with nothing due makes no request to signal_alert_stocks (spec 4.2: it is read before the run's first Yahoo read, and only then): past the session's half hour; on a warm instance 10 s after a read (v55: a minute later each share is due again, read, and the table asked again)", async () => {
      world.subs = [follow("userA", "XYZ"), follow("userB", "AAPL")];
      world.stocks = [{ pair: "XYZ", name: "Example Holdings", checked_at: null, last_bar_at: null, bars: null, noted_at: null }];
      const stockReads = () => world.log.filter((x) => x === "GET signal_alert_stocks").length;
      // a fresh instance with followers and nothing due (v55: 16:31 New York, past the session's half hour)
      const s0 = await fresh(after(I_LAST, 31));
      expect(s0).toMatchObject({ ok: true, subscriptions: 2, shares: 2, reads: [] });
      expect([stockReads(), world.yahoo.length]).toEqual([0, 0]);
      // a warm instance: its first run reads the stored rows once, then Yahoo for each share
      const h = await instance();
      const t1 = after(I_BUY + 1, 0);
      const s1 = await run(h, t1);
      expect(s1.reads!.map((r) => r.pair).sort()).toEqual(["AAPL", "XYZ"]);
      expect([stockReads(), world.yahoo.length]).toEqual([1, 2]);
      // 10 s later (inside each share's 50 s): nothing read, the table not asked
      const s2 = await run(h, t1 + 10_000);
      expect(s2.reads).toEqual([]);
      expect([stockReads(), world.yahoo.length]).toEqual([1, 2]);
      // (v41 to v54: a minute later, each close done, nothing read either; v55: every minute of the session is due, so a
      // minute later each share is read again, after one more read of the stored rows)
      const s3 = await run(h, after(I_BUY + 1, 1));
      expect(s3.reads!.map((r) => r.pair).sort()).toEqual(["AAPL", "XYZ"]);
      expect([stockReads(), world.yahoo.length]).toEqual([2, 4]);
      clean();
    });
  });
});
